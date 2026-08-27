import { describe, it, expect, beforeAll } from 'bun:test';
import { app } from '../src/index';
import { runMigrations } from '../src/db/migrate';
import { runSeed } from '../src/db/seed';

describe('Mao Mandarin API Endpoints', () => {
  beforeAll(async () => {
    try {
      await runMigrations();
      await runSeed();
    } catch {
      // Offline fallback
    }
  });

  it('GET /health should return 200 OK', async () => {
    const res = await app.handle(new Request('http://localhost/health'));
    expect(res.status).toBe(200);
    const json = (await res.json()) as any;
    expect(json.status).toBe('ok');
    expect(json.service).toBe('Mao Mandarin Flashcards API');
  });

  describe('Auth Routes', () => {
    it('GET /api/auth/me should return default guest user', async () => {
      const res = await app.handle(new Request('http://localhost/api/auth/me'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.user).toBeDefined();
      expect(json.user.email).toBe('guest@mao.local');
    });

    it('POST /api/auth/guest should set session cookie and return token', async () => {
      const res = await app.handle(
        new Request('http://localhost/api/auth/guest', {
          method: 'POST',
        })
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.token).toBeDefined();
      expect(json.user.email).toBe('guest@mao.local');

      const setCookie = res.headers.get('set-cookie');
      expect(setCookie).toContain('mao_session=');
    });

    it('POST /api/auth/dev-login should login or create user with email', async () => {
      const res = await app.handle(
        new Request('http://localhost/api/auth/dev-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'test_dev_user@mao.local',
            name: 'Dev Tester',
          }),
        })
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.user.email).toBe('test_dev_user@mao.local');
      expect(json.token).toBeDefined();
    });
  });

  describe('Cards Routes', () => {
    it('GET /api/cards should return paginated card list', async () => {
      const res = await app.handle(new Request('http://localhost/api/cards?page=1&limit=5'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.data.length).toBeGreaterThan(0);
      expect(json.data.length).toBeLessThanOrEqual(5);
      expect(json.total).toBeGreaterThan(0);
      expect(json.page).toBe(1);
    });

    it('GET /api/cards?hsk_level=1 should filter cards by level', async () => {
      const res = await app.handle(new Request('http://localhost/api/cards?hsk_level=1'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      for (const card of json.data) {
        expect(card.hsk_level).toBe(1);
      }
    });

    it('GET /api/cards?search=ni should search cards by pinyin or character', async () => {
      const res = await app.handle(new Request('http://localhost/api/cards?search=ni'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.data.length).toBeGreaterThan(0);
    });

    it('GET /api/cards/:id should return single card with grammar notes and examples', async () => {
      const listRes = await app.handle(new Request('http://localhost/api/cards?limit=1'));
      const listJson = (await listRes.json()) as any;
      const firstCardId = listJson.data[0].id;

      const res = await app.handle(new Request(`http://localhost/api/cards/${firstCardId}`));
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.card.id).toBe(firstCardId);
      expect(json.card.character).toBeDefined();
      expect(json.card.pinyin).toBeDefined();
      expect(json.card.example_sentences).toBeDefined();
      expect(json.card.grammar_notes).toBeDefined();
    });
  });

  describe('Review SRS Flow', () => {
    it('GET /api/review/queue should fetch due and new cards', async () => {
      const res = await app.handle(
        new Request('http://localhost/api/review/queue?direction=cn_to_target')
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.queue).toBeDefined();
      expect(Array.isArray(json.queue)).toBe(true);
      expect(json.queue.length).toBeGreaterThan(0);
    });

    it('POST /api/review/submit should record review, update SRS, and write review log', async () => {
      const listRes = await app.handle(new Request('http://localhost/api/cards?limit=1'));
      const listJson = (await listRes.json()) as any;
      const card = listJson.data[0];

      const submitRes = await app.handle(
        new Request('http://localhost/api/review/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            card_id: card.id,
            direction: 'cn_to_target',
            rating: 4, // Good
            review_duration_ms: 1500,
          }),
        })
      );

      expect(submitRes.status).toBe(200);
      const json = (await submitRes.json()) as any;
      expect(json.success).toBe(true);
      expect(json.log_id).toBeDefined();
      expect(json.progress).toBeDefined();
      expect(json.progress.card_id).toBe(card.id);
      expect(json.progress.total_reviews).toBeGreaterThanOrEqual(1);
    });

    it('POST /api/review/undo should revert previous review', async () => {
      const listRes = await app.handle(new Request('http://localhost/api/cards?limit=1'));
      const listJson = (await listRes.json()) as any;
      const card = listJson.data[0];

      // Submit rating
      const submitRes = await app.handle(
        new Request('http://localhost/api/review/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            card_id: card.id,
            direction: 'cn_to_target',
            rating: 5, // Easy
          }),
        })
      );
      const submitJson = (await submitRes.json()) as any;
      const logId = submitJson.log_id;

      // Undo rating
      const undoRes = await app.handle(
        new Request('http://localhost/api/review/undo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            log_id: logId,
          }),
        })
      );

      expect(undoRes.status).toBe(200);
      const undoJson = (await undoRes.json()) as any;
      expect(undoJson.success).toBe(true);
      expect(undoJson.undone_log_id).toBe(logId);
    });

    it('GET /api/review/stats should return dashboard retention metrics and level counts', async () => {
      const res = await app.handle(new Request('http://localhost/api/review/stats'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.retentionRate).toBeDefined();
      expect(json.levelCounts).toBeDefined();
      expect(json.levelCounts['1']).toBeDefined();
      expect(json.levelCounts['1'].total).toBeGreaterThan(0);
    });
  });

  describe('AI Endpoints', () => {
    it('POST /api/ai/quiz should generate adaptive questions', async () => {
      const res = await app.handle(
        new Request('http://localhost/api/ai/quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            hsk_level: 1,
            count: 3,
          }),
        })
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.questions).toBeDefined();
      expect(json.questions.length).toBe(3);
    });

    it('POST /api/ai/sentence should generate contextual sentences', async () => {
      const listRes = await app.handle(new Request('http://localhost/api/cards?limit=1'));
      const listJson = (await listRes.json()) as any;
      const card = listJson.data[0];

      const res = await app.handle(
        new Request('http://localhost/api/ai/sentence', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            card_id: card.id,
          }),
        })
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.sentence).toBeDefined();
      expect(json.sentence.cn).toBeDefined();
      expect(json.sentence.pinyin).toBeDefined();
      expect(json.sentence.en).toBeDefined();
      expect(json.sentence.id).toBeDefined();
    });
  });

  describe('TTS Endpoint', () => {
    it('GET /api/tts should stream audio with proper headers and caching', async () => {
      const res = await app.handle(
        new Request('http://localhost/api/tts?text=你好&pinyin=nǐhǎo')
      );
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toBe('audio/mpeg');
      expect(res.headers.get('cache-control')).toContain('max-age=');

      const arrayBuffer = await res.arrayBuffer();
      expect(arrayBuffer.byteLength).toBeGreaterThan(0);
    });
  });

  describe('User Settings Routes & LLM Connection Testing', () => {
    it('GET /api/user/settings should return settings', async () => {
      const res = await app.handle(new Request('http://localhost/api/user/settings'));
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.user).toBeDefined();
      expect(json.user.preferred_language).toBeDefined();
    });

    it('PUT /api/user/settings should update language and custom LLM config securely', async () => {
      const res = await app.handle(
        new Request('http://localhost/api/user/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            preferred_language: 'id',
            tts_provider: 'edge_tts',
            daily_new_cards_limit: 25,
            llm_config: {
              provider: 'openai',
              baseUrl: 'https://api.openai.com/v1',
              apiKey: 'sk-proj-test-1234567890',
              model: 'gpt-4o-mini',
            },
          }),
        })
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.success).toBe(true);
      expect(json.user.preferred_language).toBe('id');
      expect(json.user.daily_new_cards_limit).toBe(25);
      expect(json.user.has_custom_llm).toBe(true);

      // Verify masked retrieval
      const getRes = await app.handle(new Request('http://localhost/api/user/settings'));
      const getJson = (await getRes.json()) as any;
      expect(getJson.custom_llm_config).toBeDefined();
      expect(getJson.custom_llm_config.apiKey).toContain('...');
      expect(getJson.custom_llm_config.apiKey).not.toBe('sk-proj-test-1234567890');
    });

    it('POST /api/user/test-llm should validate and test connection metrics', async () => {
      const res = await app.handle(
        new Request('http://localhost/api/user/test-llm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'mock',
            baseUrl: 'https://api.mock.local',
            model: 'mock-model',
          }),
        })
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.success).toBe(true);
      expect(json.latencyMs).toBeGreaterThanOrEqual(0);
      expect(json.message).toContain('Simulated');
    });
  });
});
