import { Elysia, t } from 'elysia';
import { db, cards, user_card_progress, review_logs, isDbHealthy } from '../db';
import { eq, and, or, ilike, asc, lte, sql, desc, inArray, notInArray } from 'drizzle-orm';
import { authPlugin } from '../middleware/auth';
import { calculateNextSRS, type CurrentSRSState } from '../services/srs';
import { loadLocalSeedCards } from './cards';
import type {
  Card,
  UserCardProgress,
  ReviewQueueItem,
  DashboardStats,
  HSKLevel,
} from '@mao/shared';

interface MemoryProgressItem {
  id: string;
  user_id: string;
  card_id: number;
  direction: 'cn_to_target' | 'target_to_cn';
  state: 'new' | 'learning' | 'review' | 'relearning';
  easiness_factor: number;
  repetitions: number;
  interval_days: number;
  step_index: number;
  next_review: string;
  last_reviewed: string | null;
  lapses: number;
  total_reviews: number;
  correct_reviews: number;
}

interface MemoryLogItem {
  id: string;
  user_id: string;
  card_id: number;
  direction: 'cn_to_target' | 'target_to_cn';
  rating: number;
  review_duration_ms: number | null;
  state_before: string;
  state_after: string;
  interval_before: number;
  interval_after: number;
  easiness_factor_before: number;
  easiness_factor_after: number;
  step_index_before: number;
  step_index_after: number;
  reviewed_at: string;
}

const memoryProgress = new Map<string, MemoryProgressItem>();
const memoryLogs: MemoryLogItem[] = [];

export const reviewRoutes = new Elysia({ prefix: '/api/review' })
  .use(authPlugin)
  .get(
    '/queue',
    async ({ user, query }) => {
      const direction = (query.direction === 'target_to_cn'
        ? 'target_to_cn'
        : 'cn_to_target') as 'cn_to_target' | 'target_to_cn';
      const hskLevel = query.hsk_level ? parseInt(query.hsk_level, 10) : undefined;
      const reviewLimit = user?.daily_review_limit || 100;
      const newLimit = user?.daily_new_cards_limit || 20;

      const now = new Date();

      try {
        if (!(await isDbHealthy())) throw new Error('DB offline');
        const queueItems: ReviewQueueItem[] = [];
        const seenCardIds = new Set<number>();

        // 1. Fetch due cards for review (only if user is logged in)
        if (user) {
          const dueConditions = [
            eq(user_card_progress.user_id, user.id),
            eq(user_card_progress.direction, direction),
            inArray(user_card_progress.state, ['learning', 'review', 'relearning']),
            lte(user_card_progress.next_review, now),
          ];

          if (hskLevel) {
            dueConditions.push(eq(cards.hsk_level, hskLevel));
          }

          const dueProgressRecords = await db
            .select({
              progress: user_card_progress,
              card: cards,
            })
            .from(user_card_progress)
            .innerJoin(cards, eq(user_card_progress.card_id, cards.id))
            .where(and(...dueConditions))
            .orderBy(user_card_progress.next_review)
            .limit(reviewLimit);

          for (const item of dueProgressRecords) {
            if (seenCardIds.has(item.card.id)) continue;
            seenCardIds.add(item.card.id);

            const formattedCard: Card = {
              id: item.card.id,
              hsk_level: item.card.hsk_level as any,
              character: item.card.character,
              pinyin: item.card.pinyin,
              pinyin_clean: item.card.pinyin_clean,
              meaning_en: item.card.meaning_en,
              meaning_id: item.card.meaning_id,
              category: item.card.category,
              example_sentences: item.card.example_sentences || [],
              grammar_notes: item.card.grammar_notes || [],
              created_at: item.card.created_at.toISOString(),
            };

            const formattedProgress: UserCardProgress = {
              id: item.progress.id,
              user_id: item.progress.user_id,
              card_id: item.progress.card_id,
              direction: item.progress.direction as any,
              state: item.progress.state as any,
              easiness_factor: item.progress.easiness_factor,
              repetitions: item.progress.repetitions,
              interval_days: item.progress.interval_days,
              step_index: item.progress.step_index,
              next_review: item.progress.next_review.toISOString(),
              last_reviewed: item.progress.last_reviewed?.toISOString() || null,
              lapses: item.progress.lapses,
              total_reviews: item.progress.total_reviews,
              correct_reviews: item.progress.correct_reviews,
            };

            queueItems.push({
              card: formattedCard,
              progress: formattedProgress,
              direction,
              isNew: false,
            });
          }
        }

        // 2. Fetch new unlearned cards
        const existingCardIds = new Set<number>();
        if (user) {
          const existingUserCards = await db
            .select({ card_id: user_card_progress.card_id })
            .from(user_card_progress)
            .where(
              and(
                eq(user_card_progress.user_id, user.id),
                eq(user_card_progress.direction, direction)
              )
            );
          for (const r of existingUserCards) {
            existingCardIds.add(r.card_id);
          }
        }

        const newCardConditions = [];
        if (hskLevel) {
          newCardConditions.push(eq(cards.hsk_level, hskLevel));
        }
        if (existingCardIds.size > 0) {
          newCardConditions.push(notInArray(cards.id, Array.from(existingCardIds)));
        }

        const newCards = await db
          .select()
          .from(cards)
          .where(newCardConditions.length > 0 ? and(...newCardConditions) : undefined)
          .orderBy(cards.id)
          .limit(newLimit);

        for (const card of newCards) {
          if (seenCardIds.has(card.id)) continue;
          seenCardIds.add(card.id);

          const formattedCard: Card = {
            id: card.id,
            hsk_level: card.hsk_level as any,
            character: card.character,
            pinyin: card.pinyin,
            pinyin_clean: card.pinyin_clean,
            meaning_en: card.meaning_en,
            meaning_id: card.meaning_id,
            category: card.category,
            example_sentences: card.example_sentences || [],
            grammar_notes: card.grammar_notes || [],
            created_at: card.created_at.toISOString(),
          };

          queueItems.push({
            card: formattedCard,
            progress: null,
            direction,
            isNew: true,
          });
        }

        const totalDue = queueItems.filter((q) => !q.isNew).length;
        const totalNew = queueItems.filter((q) => q.isNew).length;

        return {
          queue: queueItems,
          totalDue,
          totalNew,
        };
      } catch {
        // Fallback to local memory SRS queue when DB is offline
        const allCards = loadLocalSeedCards();
        const levelCards = hskLevel ? allCards.filter((c) => c.hsk_level === hskLevel) : allCards;

        const queueItems: ReviewQueueItem[] = [];
        let dueCount = 0;
        let newCount = 0;

        for (const card of levelCards) {
          const userId = user ? user.id : 'guest';
          const key = `${userId}:${card.id}:${direction}`;
          const prog = memoryProgress.get(key);

          if (prog) {
            const isDue = new Date(prog.next_review) <= now;
            if (isDue && dueCount < reviewLimit) {
              queueItems.push({
                card,
                progress: prog as any,
                direction,
                isNew: false,
              });
              dueCount++;
            }
          } else if (newCount < newLimit) {
            queueItems.push({
              card,
              progress: null,
              direction,
              isNew: true,
            });
            newCount++;
          }

          if (dueCount >= reviewLimit && newCount >= newLimit) break;
        }

        return {
          queue: queueItems,
          totalDue: dueCount,
          totalNew: newCount,
        };
      }
    },
    {
      query: t.Object({
        direction: t.Optional(t.String()),
        hsk_level: t.Optional(t.String()),
      }),
    }
  )
  .post(
    '/submit',
    async ({ user, body, set }) => {
      const { card_id, direction, rating, review_duration_ms } = body;

      if (![0, 2, 4, 5].includes(rating)) {
        set.status = 400;
        return { message: 'Invalid rating. Allowed: 0, 2, 4, 5' };
      }

      const dir = (direction === 'target_to_cn' ? 'target_to_cn' : 'cn_to_target') as
        | 'cn_to_target'
        | 'target_to_cn';
      const now = new Date();

      if (!user) {
        const currentState: CurrentSRSState = {
          state: 'new',
          easiness_factor: 2.5,
          repetitions: 0,
          interval_days: 0,
          step_index: 0,
          lapses: 0,
          total_reviews: 0,
          correct_reviews: 0,
        };
        const nextSRS = calculateNextSRS(currentState, rating, now);
        return {
          success: true,
          log_id: 'guest_session',
          logId: 'guest_session',
          progress: {
            id: 'guest_progress',
            user_id: 'guest',
            card_id,
            direction: dir,
            state: nextSRS.state,
            easiness_factor: nextSRS.easiness_factor,
            repetitions: nextSRS.repetitions,
            interval_days: nextSRS.interval_days,
            step_index: nextSRS.step_index,
            next_review: nextSRS.next_review.toISOString(),
            last_reviewed: nextSRS.last_reviewed.toISOString(),
            lapses: nextSRS.lapses,
            total_reviews: nextSRS.total_reviews,
            correct_reviews: nextSRS.correct_reviews,
          },
          srs: nextSRS,
        };
      }

      const key = `${user.id}:${card_id}:${dir}`;

      try {
        if (!(await isDbHealthy())) throw new Error('DB offline');
        // Check if card exists
        const [card] = await db
          .select()
          .from(cards)
          .where(eq(cards.id, card_id))
          .limit(1);

        if (!card) {
          set.status = 404;
          return { message: 'Card not found' };
        }

        // Check existing progress
        const [existingProgress] = await db
          .select()
          .from(user_card_progress)
          .where(
            and(
              eq(user_card_progress.user_id, user.id),
              eq(user_card_progress.card_id, card_id),
              eq(user_card_progress.direction, dir)
            )
          )
          .limit(1);

        const currentState: CurrentSRSState = existingProgress
          ? {
              state: existingProgress.state as any,
              easiness_factor: existingProgress.easiness_factor,
              repetitions: existingProgress.repetitions,
              interval_days: existingProgress.interval_days,
              step_index: existingProgress.step_index,
              lapses: existingProgress.lapses,
              total_reviews: existingProgress.total_reviews,
              correct_reviews: existingProgress.correct_reviews,
            }
          : {
              state: 'new',
              easiness_factor: 2.5,
              repetitions: 0,
              interval_days: 0,
              step_index: 0,
              lapses: 0,
              total_reviews: 0,
              correct_reviews: 0,
            };

        const nextSRS = calculateNextSRS(currentState, rating, now);

        // 1. Record review log
        const [log] = await db
          .insert(review_logs)
          .values({
            user_id: user.id,
            card_id,
            direction: dir,
            rating,
            review_duration_ms: review_duration_ms || null,
            state_before: currentState.state,
            state_after: nextSRS.state,
            interval_before: currentState.interval_days,
            interval_after: nextSRS.interval_days,
            easiness_factor_before: currentState.easiness_factor,
            easiness_factor_after: nextSRS.easiness_factor,
            step_index_before: currentState.step_index,
            step_index_after: nextSRS.step_index,
            reviewed_at: now,
          })
          .returning();

        // 2. Upsert user_card_progress
        let updatedProgressRecord;
        if (existingProgress) {
          const [updated] = await db
            .update(user_card_progress)
            .set({
              state: nextSRS.state,
              easiness_factor: nextSRS.easiness_factor,
              repetitions: nextSRS.repetitions,
              interval_days: nextSRS.interval_days,
              step_index: nextSRS.step_index,
              next_review: nextSRS.next_review,
              last_reviewed: nextSRS.last_reviewed,
              lapses: nextSRS.lapses,
              total_reviews: nextSRS.total_reviews,
              correct_reviews: nextSRS.correct_reviews,
            })
            .where(eq(user_card_progress.id, existingProgress.id))
            .returning();
          updatedProgressRecord = updated;
        } else {
          const [inserted] = await db
            .insert(user_card_progress)
            .values({
              user_id: user.id,
              card_id,
              direction: dir,
              state: nextSRS.state,
              easiness_factor: nextSRS.easiness_factor,
              repetitions: nextSRS.repetitions,
              interval_days: nextSRS.interval_days,
              step_index: nextSRS.step_index,
              next_review: nextSRS.next_review,
              last_reviewed: nextSRS.last_reviewed,
              lapses: nextSRS.lapses,
              total_reviews: nextSRS.total_reviews,
              correct_reviews: nextSRS.correct_reviews,
            })
            .returning();
          updatedProgressRecord = inserted;
        }

        const formattedProgress: UserCardProgress = {
          id: updatedProgressRecord.id,
          user_id: updatedProgressRecord.user_id,
          card_id: updatedProgressRecord.card_id,
          direction: updatedProgressRecord.direction as any,
          state: updatedProgressRecord.state as any,
          easiness_factor: updatedProgressRecord.easiness_factor,
          repetitions: updatedProgressRecord.repetitions,
          interval_days: updatedProgressRecord.interval_days,
          step_index: updatedProgressRecord.step_index,
          next_review: updatedProgressRecord.next_review.toISOString(),
          last_reviewed: updatedProgressRecord.last_reviewed?.toISOString() || null,
          lapses: updatedProgressRecord.lapses,
          total_reviews: updatedProgressRecord.total_reviews,
          correct_reviews: updatedProgressRecord.correct_reviews,
        };

        return {
          success: true,
          progress: formattedProgress,
          log_id: log.id,
        };
      } catch {
        // In-memory calculation and recording when DB is offline
        const existingProg = memoryProgress.get(key);
        const currentState: CurrentSRSState = existingProg
          ? {
              state: existingProg.state,
              easiness_factor: existingProg.easiness_factor,
              repetitions: existingProg.repetitions,
              interval_days: existingProg.interval_days,
              step_index: existingProg.step_index,
              lapses: existingProg.lapses,
              total_reviews: existingProg.total_reviews,
              correct_reviews: existingProg.correct_reviews,
            }
          : {
              state: 'new',
              easiness_factor: 2.5,
              repetitions: 0,
              interval_days: 0,
              step_index: 0,
              lapses: 0,
              total_reviews: 0,
              correct_reviews: 0,
            };

        const nextSRS = calculateNextSRS(currentState, rating, now);
        const logId = `mem_log_${Date.now()}_${Math.random().toString(36).substring(7)}`;

        const logItem: MemoryLogItem = {
          id: logId,
          user_id: user.id,
          card_id,
          direction: dir,
          rating,
          review_duration_ms: review_duration_ms || null,
          state_before: currentState.state,
          state_after: nextSRS.state,
          interval_before: currentState.interval_days,
          interval_after: nextSRS.interval_days,
          easiness_factor_before: currentState.easiness_factor,
          easiness_factor_after: nextSRS.easiness_factor,
          step_index_before: currentState.step_index,
          step_index_after: nextSRS.step_index,
          reviewed_at: now.toISOString(),
        };
        memoryLogs.push(logItem);

        const progItem: MemoryProgressItem = {
          id: existingProg?.id || `mem_prog_${card_id}_${dir}`,
          user_id: user.id,
          card_id,
          direction: dir,
          state: nextSRS.state,
          easiness_factor: nextSRS.easiness_factor,
          repetitions: nextSRS.repetitions,
          interval_days: nextSRS.interval_days,
          step_index: nextSRS.step_index,
          next_review: nextSRS.next_review.toISOString(),
          last_reviewed: nextSRS.last_reviewed?.toISOString() || null,
          lapses: nextSRS.lapses,
          total_reviews: nextSRS.total_reviews,
          correct_reviews: nextSRS.correct_reviews,
        };
        memoryProgress.set(key, progItem);

        return {
          success: true,
          progress: progItem as any,
          log_id: logId,
        };
      }
    },
    {
      body: t.Object({
        card_id: t.Number(),
        direction: t.String(),
        rating: t.Number(),
        review_duration_ms: t.Optional(t.Number()),
      }),
    }
  )
  .post(
    '/undo',
    async ({ user, body, set }) => {
      if (!user) {
        return {
          success: true,
          undone_log_id: 'guest_undo',
          undoneLogId: 'guest_undo',
          progress: null,
        };
      }

      const { card_id, log_id } = body;

      try {
        if (!(await isDbHealthy())) throw new Error('DB offline');
        const conditions = [eq(review_logs.user_id, user.id)];
        if (log_id) {
          conditions.push(eq(review_logs.id, log_id));
        }
        if (card_id) {
          conditions.push(eq(review_logs.card_id, card_id));
        }

        // Find latest log to undo
        const [lastLog] = await db
          .select()
          .from(review_logs)
          .where(and(...conditions))
          .orderBy(desc(review_logs.reviewed_at))
          .limit(1);

        if (!lastLog) {
          throw new Error('No DB log found');
        }

        // Revert user_card_progress
        const [progress] = await db
          .select()
          .from(user_card_progress)
          .where(
            and(
              eq(user_card_progress.user_id, user.id),
              eq(user_card_progress.card_id, lastLog.card_id),
              eq(user_card_progress.direction, lastLog.direction)
            )
          )
          .limit(1);

        if (progress) {
          const wasLapse =
            lastLog.state_before === 'review' && lastLog.state_after === 'relearning';
          const wasCorrect = lastLog.rating >= 2;

          const [reverted] = await db
            .update(user_card_progress)
            .set({
              state: lastLog.state_before,
              easiness_factor: lastLog.easiness_factor_before,
              interval_days: lastLog.interval_before,
              step_index: lastLog.step_index_before,
              next_review: new Date(), // Set ready for review again
              lapses: Math.max(0, progress.lapses - (wasLapse ? 1 : 0)),
              total_reviews: Math.max(0, progress.total_reviews - 1),
              correct_reviews: Math.max(0, progress.correct_reviews - (wasCorrect ? 1 : 0)),
            })
            .where(eq(user_card_progress.id, progress.id))
            .returning();

          // Delete the review log
          await db.delete(review_logs).where(eq(review_logs.id, lastLog.id));

          return {
            success: true,
            undone_log_id: lastLog.id,
            undoneLogId: lastLog.id,
            progress: {
              id: reverted.id,
              user_id: reverted.user_id,
              card_id: reverted.card_id,
              direction: reverted.direction as any,
              state: reverted.state as any,
              easiness_factor: reverted.easiness_factor,
              repetitions: reverted.repetitions,
              interval_days: reverted.interval_days,
              step_index: reverted.step_index,
              next_review: reverted.next_review.toISOString(),
              last_reviewed: reverted.last_reviewed?.toISOString() || null,
              lapses: reverted.lapses,
              total_reviews: reverted.total_reviews,
              correct_reviews: reverted.correct_reviews,
            },
          };
        }

        await db.delete(review_logs).where(eq(review_logs.id, lastLog.id));

        return {
          success: true,
          undone_log_id: lastLog.id,
          undoneLogId: lastLog.id,
          progress: null,
        };
      } catch {
        // Fallback memory undo
        if (memoryLogs.length > 0) {
          const lastLog = memoryLogs.pop()!;
          const key = `${user.id}:${lastLog.card_id}:${lastLog.direction}`;
          const current = memoryProgress.get(key);

          if (current) {
            current.state = lastLog.state_before as any;
            current.easiness_factor = lastLog.easiness_factor_before;
            current.interval_days = lastLog.interval_before;
            current.step_index = lastLog.step_index_before;
            current.next_review = new Date().toISOString();
            current.total_reviews = Math.max(0, current.total_reviews - 1);
            if (lastLog.rating >= 2) {
              current.correct_reviews = Math.max(0, current.correct_reviews - 1);
            }
            memoryProgress.set(key, current);
          }

          return {
            success: true,
            undone_log_id: lastLog.id,
            undoneLogId: lastLog.id,
            progress: current as any,
          };
        }

        set.status = 404;
        return { message: 'No review log found to undo.' };
      }
    },
    {
      body: t.Object({
        card_id: t.Optional(t.Number()),
        log_id: t.Optional(t.String()),
        logId: t.Optional(t.String()),
      }),
    }
  )
  .get('/stats', async ({ user }) => {
    if (!user) {
      return {
        totalCards: 5084,
        learnedCards: 0,
        totalLearned: 0,
        masteredCards: 0,
        totalMastered: 0,
        learningCards: 0,
        totalLearning: 0,
        cardsDueToday: 0,
        dueToday: 0,
        reviewsToday: 0,
        currentStreak: 0,
        streakDays: 0,
        retentionRate: 100,
        accuracyRate: 100,
        masteryPercentage: 0,
        levelMastery: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
        todayLogCount: 0,
      };
    }

    try {
      if (!(await isDbHealthy())) throw new Error('DB offline');
      // 1. Total learned (state in learning, review, relearning)
      const [learnedRes] = await db
        .select({ count: sql<number>`cast(count(distinct card_id) as int)` })
        .from(user_card_progress)
        .where(
          and(
            eq(user_card_progress.user_id, user.id),
            inArray(user_card_progress.state, ['learning', 'review', 'relearning'])
          )
        );
      const totalLearned = learnedRes?.count || 0;

      // 2. Total mastered (state == 'review' and interval_days >= 21)
      const [masteredRes] = await db
        .select({ count: sql<number>`cast(count(distinct card_id) as int)` })
        .from(user_card_progress)
        .where(
          and(
            eq(user_card_progress.user_id, user.id),
            eq(user_card_progress.state, 'review'),
            sql`${user_card_progress.interval_days} >= 21`
          )
        );
      const totalMastered = masteredRes?.count || 0;

      // 3. Retention rate from review logs
      const [reviewsAgg] = await db
        .select({
          totalReviews: sql<number>`cast(count(*) as int)`,
          correctReviews: sql<number>`cast(count(*) filter (where ${review_logs.rating} >= 2) as int)`,
        })
        .from(review_logs)
        .where(eq(review_logs.user_id, user.id));

      const totalReviews = reviewsAgg?.totalReviews || 0;
      const correctReviews = reviewsAgg?.correctReviews || 0;
      const retentionRate =
        totalReviews > 0 ? Math.round((correctReviews / totalReviews) * 100) : 100;

      const reviewDays = await db
        .select({
          day: sql<string>`to_char(${review_logs.reviewed_at}, 'YYYY-MM-DD')`,
        })
        .from(review_logs)
        .where(eq(review_logs.user_id, user.id))
        .groupBy(sql`to_char(${review_logs.reviewed_at}, 'YYYY-MM-DD')`)
        .orderBy(desc(sql`to_char(${review_logs.reviewed_at}, 'YYYY-MM-DD')`));

      let currentStreak = 0;
      const todayStr = new Date().toISOString().split('T')[0];
      const yesterdayDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const yesterdayStr = yesterdayDate.toISOString().split('T')[0];

      const uniqueDays = new Set(reviewDays.map((r) => r.day));

      let checkDate = new Date();
      if (!uniqueDays.has(todayStr) && uniqueDays.has(yesterdayStr)) {
        checkDate = yesterdayDate;
      }

      while (true) {
        const dateStr = checkDate.toISOString().split('T')[0];
        if (uniqueDays.has(dateStr)) {
          currentStreak++;
          checkDate = new Date(checkDate.getTime() - 24 * 60 * 60 * 1000);
        } else {
          break;
        }
      }

      // 4. Cards due today
      const [dueRes] = await db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(user_card_progress)
        .where(
          and(
            eq(user_card_progress.user_id, user.id),
            inArray(user_card_progress.state, ['learning', 'review', 'relearning']),
            lte(user_card_progress.next_review, new Date())
          )
        );
      const cardsDueToday = dueRes?.count || 0;

      // 5. Level mastery breakdown (HSK 1..6)
      const allCards = await db
        .select({
          id: cards.id,
          hsk_level: cards.hsk_level,
        })
        .from(cards);

      const userProgress = await db
        .select({
          card_id: user_card_progress.card_id,
          state: user_card_progress.state,
          interval_days: user_card_progress.interval_days,
        })
        .from(user_card_progress)
        .where(eq(user_card_progress.user_id, user.id));

      const progressMap = new Map<number, { state: string; interval_days: number }>();
      for (const p of userProgress) {
        progressMap.set(p.card_id, { state: p.state, interval_days: p.interval_days });
      }

      const levelCounts: Record<HSKLevel, { total: number; learned: number; mastered: number }> = {
        1: { total: 0, learned: 0, mastered: 0 },
        2: { total: 0, learned: 0, mastered: 0 },
        3: { total: 0, learned: 0, mastered: 0 },
        4: { total: 0, learned: 0, mastered: 0 },
        5: { total: 0, learned: 0, mastered: 0 },
        6: { total: 0, learned: 0, mastered: 0 },
      };

      for (const c of allCards) {
        const lvl = c.hsk_level as HSKLevel;
        if (levelCounts[lvl]) {
          levelCounts[lvl].total++;
          const prog = progressMap.get(c.id);
          if (prog && ['learning', 'review', 'relearning'].includes(prog.state)) {
            levelCounts[lvl].learned++;
            if (prog.state === 'review' && prog.interval_days >= 21) {
              levelCounts[lvl].mastered++;
            }
          }
        }
      }

      const stats: DashboardStats = {
        totalLearned,
        totalMastered,
        retentionRate,
        currentStreak,
        cardsDueToday,
        levelCounts,
      };

      return stats;
    } catch {
      // Memory stats calculation
      const progressList = Array.from(memoryProgress.values()).filter((p) => p.user_id === user.id);
      const learnedCount = progressList.filter((p) => p.repetitions > 0 || ['learning', 'review', 'relearning'].includes(p.state)).length;
      const masteredCount = progressList.filter(
        (p) => p.state === 'review' && p.interval_days >= 21
      ).length;

      const totalReviews = memoryLogs.length;
      const correctReviews = memoryLogs.filter((l) => l.rating >= 2).length;
      const retentionRate = totalReviews > 0 ? Math.round((correctReviews / totalReviews) * 100) : 100;

      const levelCounts: Record<HSKLevel, { total: number; learned: number; mastered: number }> = {
        1: { total: 150, learned: learnedCount, mastered: masteredCount },
        2: { total: 150, learned: 0, mastered: 0 },
        3: { total: 300, learned: 0, mastered: 0 },
        4: { total: 600, learned: 0, mastered: 0 },
        5: { total: 1300, learned: 0, mastered: 0 },
        6: { total: 2584, learned: 0, mastered: 0 },
      };

      const now = new Date();
      const dueCount = progressList.filter((p) => new Date(p.next_review) <= now).length;

      return {
        totalLearned: learnedCount,
        totalMastered: masteredCount,
        retentionRate,
        currentStreak: totalReviews > 0 ? 1 : 0,
        cardsDueToday: dueCount,
        levelCounts,
      };
    }
  })
  .get(
    '/vocab',
    async ({ user, query }) => {
      const page = Math.max(1, parseInt(query.page || '1', 10));
      const limit = Math.min(200, Math.max(1, parseInt(query.limit || '50', 10)));
      const hskLevel = query.hsk_level ? parseInt(query.hsk_level, 10) : undefined;
      const statusFilter = query.status || 'all';
      const search = query.search?.trim().toLowerCase();
      const category = query.category?.trim();

      const now = new Date();

      try {
        if (!(await isDbHealthy())) throw new Error('DB offline');

        // 1. Fetch user progress records
        const progressMap = new Map<number, UserCardProgress>();
        if (user) {
          const userProgressList = await db
            .select()
            .from(user_card_progress)
            .where(
              and(
                eq(user_card_progress.user_id, user.id),
                eq(user_card_progress.direction, 'cn_to_target')
              )
            );

          for (const p of userProgressList) {
            progressMap.set(p.card_id, p as unknown as UserCardProgress);
          }
        }

        // 2. Fetch all cards matching hskLevel, category, search
        const conditions = [];
        if (hskLevel !== undefined && !isNaN(hskLevel)) {
          conditions.push(eq(cards.hsk_level, hskLevel));
        }
        if (category) {
          conditions.push(eq(cards.category, category));
        }
        if (search) {
          const searchPattern = `%${search}%`;
          conditions.push(
            or(
              ilike(cards.character, searchPattern),
              ilike(cards.pinyin, searchPattern),
              ilike(cards.pinyin_clean, searchPattern),
              ilike(cards.meaning_en, searchPattern),
              ilike(cards.meaning_id, searchPattern)
            )
          );
        }

        const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
        const matchedCards = await db
          .select()
          .from(cards)
          .where(whereClause)
          .orderBy(asc(cards.id));

        // 3. Categorize status and calculate counts
        let masteredCount = 0;
        let reviewCount = 0;
        let learningCount = 0;
        let newCount = 0;

        const enrichedList = [];

        for (const c of matchedCards) {
          const prog = progressMap.get(c.id) || null;
          let status: 'new' | 'learning' | 'review' | 'mastered' = 'new';
          let dueInMs: number | null = null;
          let isDue = false;

          if (prog) {
            if (prog.next_review) {
              const reviewTime = new Date(prog.next_review).getTime();
              dueInMs = reviewTime - now.getTime();
              isDue = dueInMs <= 0;
            }

            if (prog.state === 'review' && prog.interval_days >= 21) {
              status = 'mastered';
              masteredCount++;
            } else if (prog.state === 'review') {
              status = 'review';
              reviewCount++;
            } else if (['learning', 'relearning'].includes(prog.state)) {
              status = 'learning';
              learningCount++;
            } else {
              status = 'new';
              newCount++;
            }
          } else {
            status = 'new';
            newCount++;
          }

          enrichedList.push({
            card: c as unknown as Card,
            progress: prog,
            status,
            dueInMs,
            isDue,
          });
        }

        // 4. Filter by status if specified
        let filtered = enrichedList;
        if (statusFilter === 'mastered') {
          filtered = enrichedList.filter((item) => item.status === 'mastered');
        } else if (statusFilter === 'review') {
          filtered = enrichedList.filter((item) => item.status === 'review');
        } else if (statusFilter === 'learning') {
          filtered = enrichedList.filter((item) => item.status === 'learning');
        } else if (statusFilter === 'new') {
          filtered = enrichedList.filter((item) => item.status === 'new');
        }

        // 5. Paging
        const total = filtered.length;
        const totalPages = Math.ceil(total / limit) || 1;
        const startIndex = (page - 1) * limit;
        const paginatedWords = filtered.slice(startIndex, startIndex + limit);

        return {
          words: paginatedWords,
          total,
          counts: {
            total: matchedCards.length,
            mastered: masteredCount,
            review: reviewCount,
            learning: learningCount,
            new: newCount,
          },
          page,
          limit,
          totalPages,
        };
      } catch {
        // Fallback for memory / seed
        const seedCards = loadLocalSeedCards();
        let filteredCards = seedCards;
        if (hskLevel !== undefined) {
          filteredCards = filteredCards.filter((c) => c.hsk_level === hskLevel);
        }
        if (category) {
          filteredCards = filteredCards.filter((c) => c.category === category);
        }
        if (search) {
          filteredCards = filteredCards.filter(
            (c) =>
              c.character.includes(search) ||
              c.pinyin.toLowerCase().includes(search) ||
              c.meaning_en.toLowerCase().includes(search) ||
              c.meaning_id.toLowerCase().includes(search)
          );
        }

        const enrichedList = [];
        let masteredCount = 0;
        let reviewCount = 0;
        let learningCount = 0;
        let newCount = 0;

        for (const c of filteredCards) {
          const userId = user ? user.id : 'guest';
          const prog = memoryProgress.get(`${userId}:${c.id}:cn_to_target`) || null;
          let status: 'new' | 'learning' | 'review' | 'mastered' = 'new';
          let dueInMs: number | null = null;
          let isDue = false;

          if (prog) {
            if (prog.next_review) {
              const reviewTime = new Date(prog.next_review).getTime();
              dueInMs = reviewTime - now.getTime();
              isDue = dueInMs <= 0;
            }

            if (prog.state === 'review' && prog.interval_days >= 21) {
              status = 'mastered';
              masteredCount++;
            } else if (prog.state === 'review') {
              status = 'review';
              reviewCount++;
            } else if (['learning', 'relearning'].includes(prog.state)) {
              status = 'learning';
              learningCount++;
            } else {
              status = 'new';
              newCount++;
            }
          } else {
            status = 'new';
            newCount++;
          }

          enrichedList.push({
            card: c as Card,
            progress: prog as any,
            status,
            dueInMs,
            isDue,
          });
        }

        let filtered = enrichedList;
        if (statusFilter === 'mastered') filtered = enrichedList.filter((item) => item.status === 'mastered');
        else if (statusFilter === 'review') filtered = enrichedList.filter((item) => item.status === 'review');
        else if (statusFilter === 'learning') filtered = enrichedList.filter((item) => item.status === 'learning');
        else if (statusFilter === 'new') filtered = enrichedList.filter((item) => item.status === 'new');

        const total = filtered.length;
        const totalPages = Math.ceil(total / limit) || 1;
        const startIndex = (page - 1) * limit;

        return {
          words: filtered.slice(startIndex, startIndex + limit),
          total,
          counts: {
            total: filteredCards.length,
            mastered: masteredCount,
            review: reviewCount,
            learning: learningCount,
            new: newCount,
          },
          page,
          limit,
          totalPages,
        };
      }
    },
    {
      query: t.Object({
        hsk_level: t.Optional(t.String()),
        status: t.Optional(t.String()),
        search: t.Optional(t.String()),
        category: t.Optional(t.String()),
        page: t.Optional(t.String()),
        limit: t.Optional(t.String()),
      }),
    }
  );
