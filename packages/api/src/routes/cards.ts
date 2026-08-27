import { Elysia, t } from 'elysia';
import { db, cards, isDbHealthy } from '../db';
import { eq, ilike, or, sql, desc, asc, and } from 'drizzle-orm';
import type { Card } from '@mao/shared';
import fs from 'fs';
import path from 'path';

let cachedSeedCards: Card[] | null = null;

export function loadLocalSeedCards(): Card[] {
  if (cachedSeedCards && cachedSeedCards.length > 0) return cachedSeedCards;
  const list: Card[] = [];
  const seedDir = path.resolve(__dirname, '../../../../data/seed');
  let currentId = 1;

  if (fs.existsSync(seedDir)) {
    for (let lvl = 1; lvl <= 6; lvl++) {
      const file = path.join(seedDir, `hsk${lvl}.json`);
      if (fs.existsSync(file)) {
        try {
          const rawItems: any[] = JSON.parse(fs.readFileSync(file, 'utf-8'));
          for (const raw of rawItems) {
            const card: Card = {
              id: raw.id || currentId++,
              hsk_level: raw.hsk_level || lvl,
              character: raw.character,
              pinyin: raw.pinyin,
              pinyin_clean: raw.pinyin_clean || raw.character,
              meaning_en: raw.meaning_en,
              meaning_id: raw.meaning_id,
              category: raw.category || 'General',
              example_sentences: raw.example_sentences || [],
              grammar_notes: raw.grammar_notes || [],
              created_at: raw.created_at || new Date().toISOString(),
            };
            list.push(card);
          }
        } catch {
          // ignore error
        }
      }
    }
  }
  cachedSeedCards = list;
  return list;
}

export const cardsRoutes = new Elysia({ prefix: '/api/cards' })
  .get(
    '/',
    async ({ query }) => {
      const page = Math.max(1, parseInt(query.page || '1', 10));
      const limit = Math.min(100, Math.max(1, parseInt(query.limit || '20', 10)));
      const offset = (page - 1) * limit;
      const hskLevel = query.hsk_level ? parseInt(query.hsk_level, 10) : undefined;
      const category = query.category;
      const search = query.search?.trim();
      const order = query.order === 'desc' ? desc(cards.id) : asc(cards.id);

      try {
        if (!(await isDbHealthy())) throw new Error('DB offline');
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

        // Count total
        const [countResult] = await db
          .select({ total: sql<number>`cast(count(*) as int)` })
          .from(cards)
          .where(whereClause);

        const total = countResult?.total || 0;

        // Fetch items
        const results = await db
          .select()
          .from(cards)
          .where(whereClause)
          .orderBy(order)
          .limit(limit)
          .offset(offset);

        const formattedCards: Card[] = results.map((r) => ({
          id: r.id,
          hsk_level: r.hsk_level as any,
          character: r.character,
          pinyin: r.pinyin,
          pinyin_clean: r.pinyin_clean,
          meaning_en: r.meaning_en,
          meaning_id: r.meaning_id,
          category: r.category,
          example_sentences: r.example_sentences || [],
          grammar_notes: r.grammar_notes || [],
          created_at: r.created_at.toISOString(),
        }));

        return {
          data: formattedCards,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        };
      } catch {
        // Fallback to local 5,084 seed cards when DB is not reachable
        let all = loadLocalSeedCards();
        if (hskLevel) {
          all = all.filter((c) => c.hsk_level === hskLevel);
        }
        if (category) {
          all = all.filter((c) => c.category === category);
        }
        if (search) {
          const q = search.toLowerCase();
          all = all.filter(
            (c) =>
              c.character.includes(q) ||
              c.pinyin.toLowerCase().includes(q) ||
              c.pinyin_clean.toLowerCase().includes(q) ||
              c.meaning_en.toLowerCase().includes(q) ||
              c.meaning_id.toLowerCase().includes(q)
          );
        }
        const total = all.length;
        const paged = all.slice(offset, offset + limit);
        return {
          data: paged,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        };
      }
    },
    {
      query: t.Object({
        page: t.Optional(t.String()),
        limit: t.Optional(t.String()),
        hsk_level: t.Optional(t.String()),
        category: t.Optional(t.String()),
        search: t.Optional(t.String()),
        order: t.Optional(t.String()),
      }),
    }
  )
  .get(
    '/lookup',
    async ({ query }) => {
      const text = query.text?.trim();
      if (!text) return { card: null };

      try {
        if (!(await isDbHealthy())) throw new Error('DB offline');

        // 1. Exact match by character
        let [match] = await db
          .select()
          .from(cards)
          .where(eq(cards.character, text))
          .limit(1);

        // 2. If not exact, look for word containing the character ordered by lowest HSK level
        if (!match) {
          const searchPattern = `%${text}%`;
          [match] = await db
            .select()
            .from(cards)
            .where(ilike(cards.character, searchPattern))
            .orderBy(asc(cards.hsk_level))
            .limit(1);
        }

        if (match) {
          return {
            card: {
              id: match.id,
              hsk_level: match.hsk_level,
              character: match.character,
              pinyin: match.pinyin,
              pinyin_clean: match.pinyin_clean,
              meaning_en: match.meaning_en,
              meaning_id: match.meaning_id,
              category: match.category,
            },
          };
        }
      } catch {
        // DB fallback
      }

      const seedList = loadLocalSeedCards();
      const exact = seedList.find((c) => c.character === text);
      if (exact) {
        return {
          card: {
            id: exact.id,
            hsk_level: exact.hsk_level,
            character: exact.character,
            pinyin: exact.pinyin,
            pinyin_clean: exact.pinyin_clean,
            meaning_en: exact.meaning_en,
            meaning_id: exact.meaning_id,
            category: exact.category,
          },
        };
      }

      const partial = seedList.find((c) => c.character.includes(text));
      if (partial) {
        return {
          card: {
            id: partial.id,
            hsk_level: partial.hsk_level,
            character: partial.character,
            pinyin: partial.pinyin,
            pinyin_clean: partial.pinyin_clean,
            meaning_en: partial.meaning_en,
            meaning_id: partial.meaning_id,
            category: partial.category,
          },
        };
      }

      // 3. Multi-character compound fallback: compose definition from sub-words or sub-characters
      if (text.length > 1) {
        let subUnits: string[] = [];
        if (typeof Intl !== 'undefined' && (Intl as any).Segmenter) {
          try {
            const segmenter = new (Intl as any).Segmenter('zh-CN', { granularity: 'word' });
            subUnits = Array.from(segmenter.segment(text))
              .map((s: any) => s.segment)
              .filter((s: string) => /[\u4e00-\u9fa5]/.test(s));
          } catch {
            // fallback
          }
        }
        if (subUnits.length <= 1) {
          subUnits = Array.from(text);
        }

        const matchedSubs = subUnits
          .map((unit) => seedList.find((c) => c.character === unit))
          .filter(Boolean) as Card[];

        if (matchedSubs.length === subUnits.length && matchedSubs.length > 0) {
          const combinedPinyin = matchedSubs.map((c) => c.pinyin).join(' ');
          const combinedPinyinClean = matchedSubs.map((c) => c.pinyin_clean).join('');
          const combinedEn = matchedSubs.map((c) => `${c.character} (${c.meaning_en})`).join(' · ');
          const combinedId = matchedSubs.map((c) => `${c.character} (${c.meaning_id})`).join(' · ');
          const maxLevel = Math.max(...matchedSubs.map((c) => c.hsk_level)) as any;

          return {
            card: {
              id: 999999,
              hsk_level: maxLevel,
              character: text,
              pinyin: combinedPinyin,
              pinyin_clean: combinedPinyinClean,
              meaning_en: combinedEn,
              meaning_id: combinedId,
              category: 'Compound Phrase',
            },
          };
        }
      }

      return { card: null };
    },
    {
      query: t.Object({
        text: t.String(),
      }),
    }
  )
  .get(
    '/:id',
    async ({ params, set }) => {
      const id = parseInt(params.id, 10);
      if (isNaN(id)) {
        set.status = 400;
        return { message: 'Invalid card ID' };
      }

      try {
        if (!(await isDbHealthy())) throw new Error('DB offline');
        const [card] = await db
          .select()
          .from(cards)
          .where(eq(cards.id, id))
          .limit(1);

        if (!card) {
          set.status = 404;
          return { message: 'Card not found' };
        }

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

        return { card: formattedCard };
      } catch {
        const all = loadLocalSeedCards();
        const found = all.find((c) => c.id === id);
        if (found) {
          return { card: found };
        }
        set.status = 404;
        return { message: 'Card not found' };
      }
    },
    {
      params: t.Object({
        id: t.String(),
      }),
    }
  );
