import { Elysia, t } from 'elysia';
import {
  db,
  cards,
  ai_chat_sessions,
  ai_chat_messages,
  user_card_progress,
  users,
} from '../db';
import { eq, and, desc, asc, inArray, notInArray } from 'drizzle-orm';
import { authPlugin } from '../middleware/auth';
import {
  streamChatCompletions,
  generateQuizQuestions,
  generateContextualSentence,
  fetchAvailableLLMModelsService,
  type ChatMessageParam,
} from '../services/llm';
import { decryptData } from '../services/crypto';
import { loadLocalSeedCards } from './cards';
import type { AIChatMessage, LLMConfig } from '@mao/shared';

export const aiRoutes = new Elysia({ prefix: '/api/ai' })
  .use(authPlugin)
  .get('/chat/sessions', async ({ user }) => {
    if (!user) {
      return { sessions: [] };
    }
    try {
      const sessions = await db
        .select()
        .from(ai_chat_sessions)
        .where(eq(ai_chat_sessions.user_id, user.id))
        .orderBy(desc(ai_chat_sessions.updated_at))
        .limit(20);

      const formatted = sessions.map((s) => ({
        id: s.id,
        user_id: s.user_id,
        title: s.title,
        created_at: s.created_at.toISOString(),
        updated_at: s.updated_at.toISOString(),
      }));

      return { sessions: formatted };
    } catch {
      return { sessions: [] };
    }
  })
  .get(
    '/chat/sessions/:id',
    async ({ user, params, set }) => {
      if (!user) {
        set.status = 404;
        return { message: 'Chat session not found' };
      }
      const sessionId = params.id;

      try {
        const [session] = await db
          .select()
          .from(ai_chat_sessions)
          .where(
            and(
              eq(ai_chat_sessions.id, sessionId),
              eq(ai_chat_sessions.user_id, user.id)
            )
          )
          .limit(1);

        if (!session) {
          set.status = 404;
          return { message: 'Chat session not found' };
        }

        const messages = await db
          .select()
          .from(ai_chat_messages)
          .where(eq(ai_chat_messages.session_id, sessionId))
          .orderBy(asc(ai_chat_messages.created_at));

        const formattedMessages: AIChatMessage[] = messages.map((m) => ({
          id: m.id,
          session_id: m.session_id,
          role: m.role as any,
          content: m.content,
          referenced_card_ids: m.referenced_card_ids,
          created_at: m.created_at.toISOString(),
        }));

        return {
          session: {
            id: session.id,
            user_id: session.user_id,
            title: session.title,
            created_at: session.created_at.toISOString(),
            updated_at: session.updated_at.toISOString(),
          },
          messages: formattedMessages,
        };
      } catch {
        set.status = 404;
        return { message: 'Chat session not found' };
      }
    },
    {
      params: t.Object({
        id: t.String(),
      }),
    }
  )
  .post(
    '/chat',
    async ({ user, body, set }) => {
      const { message, session_id, card_id } = body;

      // 1. Get or create session
      let currentSessionId = session_id || `session_${Date.now()}`;
      try {
        if (!session_id && user) {
          const titleSnippet = message.slice(0, 30);
          const [newSession] = await db
            .insert(ai_chat_sessions)
            .values({
              user_id: user.id,
              title: titleSnippet.length > 0 ? titleSnippet : 'New Mandarin Practice',
            })
            .returning();
          if (newSession) currentSessionId = newSession.id;
        } else if (session_id) {
          await db
            .update(ai_chat_sessions)
            .set({ updated_at: new Date() })
            .where(eq(ai_chat_sessions.id, currentSessionId));
        }

        // 2. Insert user message
        await db.insert(ai_chat_messages).values({
          session_id: currentSessionId,
          role: 'user',
          content: message,
          referenced_card_ids: card_id ? [card_id] : null,
        });
      } catch {
        // Continue with memory session
      }

      // 3. Load history
      let history: any[] = [];
      try {
        history = await db
          .select()
          .from(ai_chat_messages)
          .where(eq(ai_chat_messages.session_id, currentSessionId))
          .orderBy(asc(ai_chat_messages.created_at))
          .limit(20);
      } catch {
        history = [];
      }

      // 4. Build prompt context
      let cardContext = '';
      if (card_id) {
        let card: any = null;
        try {
          const [found] = await db
            .select()
            .from(cards)
            .where(eq(cards.id, card_id))
            .limit(1);
          card = found;
        } catch {
          const all = loadLocalSeedCards();
          card = all.find((c) => c.id === card_id);
        }

        if (card) {
          cardContext = `\nCurrent focus card: "${card.character}" (${card.pinyin}) - Meaning (EN): ${card.meaning_en}, Meaning (ID): ${card.meaning_id}. HSK Level: ${card.hsk_level}.`;
        }
      }

      const targetLang = user?.preferred_language === 'id' ? 'id' : 'en';
      const systemPrompt =
        `You are Mao Lao Shi (猫老师), an encouraging, deeply knowledgeable, and grounded Mandarin Chinese teacher.\n` +
        `The student's preferred explanation language is ${targetLang === 'id' ? 'Indonesian (Bahasa Indonesia)' : 'English'}.\n` +
        `Pedagogical Rules:\n` +
        `1. Ground all explanations in standard HSK 1–6 vocabulary and grammar.\n` +
        `2. Always provide Unicode Pinyin with accurate tone marks (ā, á, ǎ, à, etc.) whenever Chinese characters are introduced.\n` +
        `3. When explaining characters, break them down into components/radicals (部首) and explain their memory logic.\n` +
        `4. Give clear practical examples with Chinese, Pinyin, and translations in ${targetLang === 'id' ? 'Indonesian' : 'English'}.\n` +
        `5. FORMATTING REQUIREMENT: DO NOT use markdown headings (#, ##, ###, ####). Instead, use bold text (**Title**), blockquotes (>), bullet points (-), and clean line breaks.\n` +
        `6. Maintain a supportive, scholarly, yet warm tone with occasional cat emojis 🐱🐾.${cardContext}`;

      const llmMessages: ChatMessageParam[] = [
        { role: 'system', content: systemPrompt },
        ...history.map((m) => ({
          role: m.role as 'system' | 'user' | 'assistant',
          content: m.content,
        })),
      ];

      // If history didn't include the current message yet (e.g. offline DB)
      if (!history.some((m) => m.content === message)) {
        llmMessages.push({ role: 'user', content: message });
      }

      // 5. Decrypt custom LLM config if user has one or use client-provided config
      let llmConfig: LLMConfig | null = (body.llm_config as LLMConfig) || null;
      if (!llmConfig && user?.has_custom_llm) {
        try {
          const [dbUser] = await db
            .select({ encrypted_llm_config: users.encrypted_llm_config })
            .from(users)
            .where(eq(users.id, user.id))
            .limit(1);

          if (dbUser?.encrypted_llm_config) {
            llmConfig = decryptData<LLMConfig>(dbUser.encrypted_llm_config);
          }
        } catch {
          llmConfig = null;
        }
      }

      // 6. Setup SSE response stream
      set.headers['Content-Type'] = 'text/event-stream';
      set.headers['Cache-Control'] = 'no-cache';
      set.headers['Connection'] = 'keep-alive';
      set.headers['X-Accel-Buffering'] = 'no';

      const stream = new ReadableStream({
        async start(controller) {
          const encoder = new TextEncoder();
          let fullResponseText = '';

          // Send session info event
          controller.enqueue(
            encoder.encode(`event: session\ndata: ${JSON.stringify({ session_id: currentSessionId })}\n\n`)
          );

          try {
            for await (const chunk of streamChatCompletions(llmMessages, llmConfig)) {
              fullResponseText += chunk;
              controller.enqueue(
                encoder.encode(`event: message\ndata: ${JSON.stringify({ content: chunk })}\n\n`)
              );
            }

            // Save assistant message to DB
            if (user) {
              await db.insert(ai_chat_messages).values({
                session_id: currentSessionId,
                role: 'assistant',
                content: fullResponseText,
                referenced_card_ids: card_id ? [card_id] : null,
              });
            }

            controller.enqueue(
              encoder.encode(`event: done\ndata: ${JSON.stringify({ done: true })}\n\n`)
            );
            controller.close();
          } catch (err: any) {
            controller.enqueue(
              encoder.encode(
                `event: error\ndata: ${JSON.stringify({ error: err.message || 'Stream error' })}\n\n`
              )
            );
            controller.close();
          }
        },
      });

      return stream;
    },
    {
      body: t.Object({
        message: t.String(),
        session_id: t.Optional(t.String()),
        card_id: t.Optional(t.Number()),
        llm_config: t.Optional(
          t.Nullable(
            t.Object({
              provider: t.String(),
              baseUrl: t.String(),
              apiKey: t.Optional(t.String()),
              model: t.String(),
            })
          )
        ),
      }),
    }
  )
  .post(
    '/quiz',
    async ({ user, body }) => {
      const { hsk_level, card_ids, count = 5 } = body;
      const hskLevel = hsk_level ? (hsk_level as any) : undefined;

      let targetCards: any[] = [];

      try {
        if (card_ids && card_ids.length > 0) {
          const fetched = await db
            .select()
            .from(cards)
            .where(inArray(cards.id, card_ids))
            .limit(count);
          targetCards = fetched;
        } else {
          let weakProgress: any[] = [];
          if (user) {
            weakProgress = await db
              .select({
                card: cards,
                progress: user_card_progress,
              })
              .from(user_card_progress)
              .innerJoin(cards, eq(user_card_progress.card_id, cards.id))
              .where(
                and(
                  eq(user_card_progress.user_id, user.id),
                  hskLevel ? eq(cards.hsk_level, hskLevel) : undefined
                )
              )
              .orderBy(asc(user_card_progress.easiness_factor))
              .limit(count);
          }

          if (weakProgress.length > 0) {
            targetCards = weakProgress.map((wp) => wp.card);
            if (targetCards.length < count) {
              const existingIds = targetCards.map((c) => c.id);
              const needed = count - targetCards.length;
              const additionalCards = await db
                .select()
                .from(cards)
                .where(
                  and(
                    hskLevel ? eq(cards.hsk_level, hskLevel) : undefined,
                    notInArray(cards.id, existingIds)
                  )
                )
                .limit(needed);
              targetCards = [...targetCards, ...additionalCards];
            }
          } else {
            // Pick standard cards for level
            targetCards = await db
              .select()
              .from(cards)
              .where(hskLevel ? eq(cards.hsk_level, hskLevel) : undefined)
              .limit(count);
          }
        }
      } catch {
        const all = loadLocalSeedCards();
        const filtered = hskLevel ? all.filter((c) => c.hsk_level === hskLevel) : all;
        targetCards = filtered.slice(0, count);
      }

      if (targetCards.length < count) {
        const all = loadLocalSeedCards();
        const filtered = hskLevel ? all.filter((c) => c.hsk_level === hskLevel) : all;
        const existingIds = new Set(targetCards.map((c) => c.id));
        const remaining = filtered.filter((c) => !existingIds.has(c.id));
        targetCards = [...targetCards, ...remaining.slice(0, count - targetCards.length)];
      }

      const questions = await generateQuizQuestions(
        targetCards,
        user?.preferred_language === 'id' ? 'id' : 'en',
        count
      );

      return { questions };
    },
    {
      body: t.Object({
        hsk_level: t.Optional(t.Number()),
        card_ids: t.Optional(t.Array(t.Number())),
        count: t.Optional(t.Number()),
      }),
    }
  )
  .post(
    '/sentence',
    async ({ user, body, set }) => {
      const { card_id, hsk_level } = body;

      let card: any = null;
      try {
        const [found] = await db
          .select()
          .from(cards)
          .where(eq(cards.id, card_id))
          .limit(1);
        card = found;
      } catch {
        const all = loadLocalSeedCards();
        card = all.find((c) => c.id === card_id);
      }

      if (!card) {
        set.status = 404;
        return { message: 'Card not found' };
      }

      let llmConfig: LLMConfig | null = null;
      if (user?.has_custom_llm) {
        try {
          const [dbUser] = await db
            .select({ encrypted_llm_config: users.encrypted_llm_config })
            .from(users)
            .where(eq(users.id, user.id))
            .limit(1);

          if (dbUser?.encrypted_llm_config) {
            llmConfig = decryptData<LLMConfig>(dbUser.encrypted_llm_config);
          }
        } catch {
          llmConfig = null;
        }
      }

      const sentence = await generateContextualSentence(
        card.character,
        card.pinyin,
        user?.preferred_language === 'id' ? card.meaning_id : card.meaning_en,
        hsk_level || card.hsk_level,
        llmConfig
      );

      return { sentence };
    },
    {
      body: t.Object({
        card_id: t.Number(),
        hsk_level: t.Optional(t.Number()),
      }),
    }
  )
  .post(
    '/models',
    async ({ user, body }) => {
      const config: LLMConfig = {
        provider: (body.provider as any) || 'openai',
        baseUrl: body.baseUrl || '',
        apiKey: body.apiKey || '',
        model: body.model || 'gpt-4o-mini',
      };

      // If no API key supplied in body, check user's saved DB config
      if (!config.apiKey && user?.has_custom_llm) {
        try {
          const [dbUser] = await db
            .select({ encrypted_llm_config: users.encrypted_llm_config })
            .from(users)
            .where(eq(users.id, user.id))
            .limit(1);

          if (dbUser?.encrypted_llm_config) {
            const saved = decryptData<LLMConfig>(dbUser.encrypted_llm_config);
            if (saved?.apiKey) config.apiKey = saved.apiKey;
            if (!config.baseUrl && saved?.baseUrl) config.baseUrl = saved.baseUrl;
          }
        } catch {
          // ignore
        }
      }

      const result = await fetchAvailableLLMModelsService(config);
      return result;
    },
    {
      body: t.Object({
        provider: t.Optional(t.String()),
        baseUrl: t.Optional(t.String()),
        apiKey: t.Optional(t.String()),
        model: t.Optional(t.String()),
      }),
    }
  );
