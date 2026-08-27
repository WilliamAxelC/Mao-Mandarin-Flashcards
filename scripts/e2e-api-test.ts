import { HSK_LEVELS } from '@mao/shared';

const BASE_URL = 'http://localhost:4000';

interface TestResult {
  name: string;
  category: string;
  passed: boolean;
  error?: string;
  details?: any;
}

const results: TestResult[] = [];

async function runTest(category: string, name: string, fn: () => Promise<void>) {
  try {
    await fn();
    results.push({ name, category, passed: true });
    console.log(`✅ [${category}] ${name}`);
  } catch (err: any) {
    results.push({ name, category, passed: false, error: err.message || String(err) });
    console.error(`❌ [${category}] ${name}:`, err.message || err);
  }
}

async function main() {
  console.log('🚀 Starting Mao Mandarin Flashcards API & Backend E2E Test Suite...\n');

  let sessionCookie = '';

  // 1. Health Check
  await runTest('API: Health', 'GET /health', async () => {
    const res = await fetch(`${BASE_URL}/health`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (data.status !== 'ok' || !data.service) throw new Error(`Unexpected payload: ${JSON.stringify(data)}`);
  });

  // 2. Auth Endpoints
  await runTest('API: Auth', 'GET /api/auth/me (Default/Guest)', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/me`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!data.user || !data.user.id) throw new Error(`User missing in payload: ${JSON.stringify(data)}`);
  });

  await runTest('API: Auth', 'POST /api/auth/guest', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/guest`, { method: 'POST' });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      sessionCookie = setCookie.split(';')[0];
    }
    const data = await res.json();
    if (!data.user || !data.token) throw new Error(`Token or user missing in guest response`);
  });

  await runTest('API: Auth', 'POST /api/auth/dev-login', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/dev-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'qa-tester@mao.local', name: 'QA Principal' }),
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      sessionCookie = setCookie.split(';')[0];
    }
    const data = await res.json();
    if (data.user.email !== 'qa-tester@mao.local') throw new Error(`Dev login user mismatch: ${data.user.email}`);
  });

  const authHeaders = sessionCookie ? { Cookie: sessionCookie } : {};

  // 3. Cards Endpoints
  await runTest('API: Cards', 'GET /api/cards pagination', async () => {
    const res = await fetch(`${BASE_URL}/api/cards?page=1&limit=20`, { headers: authHeaders });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.data) || data.data.length !== 20) {
      throw new Error(`Expected 20 cards, got ${data.data?.length}`);
    }
    if (data.total !== 5084) {
      console.warn(`⚠️ Card total is ${data.total} (expected 5084)`);
    }
  });

  await runTest('API: Cards', 'GET /api/cards?hsk_level=1 filtering', async () => {
    const res = await fetch(`${BASE_URL}/api/cards?hsk_level=1&limit=200`, { headers: authHeaders });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (data.total !== 150) {
      throw new Error(`Expected 150 cards for HSK 1, got ${data.total}`);
    }
    const wrongLevel = data.data.find((c: any) => c.hsk_level !== 1);
    if (wrongLevel) throw new Error(`Found card with non-HSK 1 level: ${JSON.stringify(wrongLevel)}`);
  });

  await runTest('API: Cards', 'GET /api/cards?search=diacritic and clean pinyin', async () => {
    // Search with clean pinyin "nihao" or "xiexie"
    const res1 = await fetch(`${BASE_URL}/api/cards?search=nihao`, { headers: authHeaders });
    const data1 = await res1.json();
    if (data1.total === 0) throw new Error(`Clean pinyin search 'nihao' returned 0 results`);

    // Search with tone diacritics "nǐ"
    const res2 = await fetch(`${BASE_URL}/api/cards?search=${encodeURIComponent('nǐ')}`, { headers: authHeaders });
    const data2 = await res2.json();
    if (data2.total === 0) throw new Error(`Tone diacritic search 'nǐ' returned 0 results`);

    // Search with Hanzi "猫"
    const res3 = await fetch(`${BASE_URL}/api/cards?search=${encodeURIComponent('猫')}`, { headers: authHeaders });
    const data3 = await res3.json();
    if (data3.total === 0) throw new Error(`Hanzi search '猫' returned 0 results`);

    // Search with Indonesian meaning
    const res4 = await fetch(`${BASE_URL}/api/cards?search=${encodeURIComponent('terima kasih')}`, { headers: authHeaders });
    const data4 = await res4.json();
    if (data4.total === 0) throw new Error(`Indonesian search 'terima kasih' returned 0 results`);
  });

  await runTest('API: Cards', 'GET /api/cards/:id', async () => {
    const res = await fetch(`${BASE_URL}/api/cards/1`, { headers: authHeaders });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!data.card || data.card.id !== 1) throw new Error(`Card 1 not returned properly: ${JSON.stringify(data)}`);
    if (!data.card.pinyin || !data.card.meaning_en || !data.card.meaning_id) {
      throw new Error(`Missing fields in Card 1: ${JSON.stringify(data.card)}`);
    }
  });

  // 4. Review Queue & SRS Flow
  let targetCardId = 1;
  await runTest('API: Review', 'GET /api/review/queue (cn_to_target)', async () => {
    const res = await fetch(`${BASE_URL}/api/review/queue?direction=cn_to_target&hsk_level=1`, { headers: authHeaders });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.queue) || data.queue.length === 0) {
      throw new Error(`Queue is empty or invalid: ${JSON.stringify(data)}`);
    }
    targetCardId = data.queue[0].card.id;
  });

  await runTest('API: Review', 'GET /api/review/queue (target_to_cn)', async () => {
    const res = await fetch(`${BASE_URL}/api/review/queue?direction=target_to_cn&hsk_level=1`, { headers: authHeaders });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.queue) || data.queue.length === 0) {
      throw new Error(`Queue target_to_cn is empty: ${JSON.stringify(data)}`);
    }
  });

  let submittedLogId: string | null = null;
  await runTest('API: Review', 'POST /api/review/submit (Rating 4 - Good)', async () => {
    const res = await fetch(`${BASE_URL}/api/review/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({
        card_id: targetCardId,
        direction: 'cn_to_target',
        rating: 4,
        review_duration_ms: 1250,
      }),
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!data.success || !data.progress || !data.log_id) {
      throw new Error(`Invalid submit response: ${JSON.stringify(data)}`);
    }
    submittedLogId = data.log_id;
  });

  await runTest('API: Review', 'POST /api/review/undo', async () => {
    if (!submittedLogId) throw new Error('No log_id to undo');
    const res = await fetch(`${BASE_URL}/api/review/undo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({
        card_id: targetCardId,
        log_id: submittedLogId,
      }),
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!data.success || data.undone_log_id !== submittedLogId) {
      throw new Error(`Undo failed: ${JSON.stringify(data)}`);
    }
  });

  await runTest('API: Review', 'GET /api/review/stats', async () => {
    const res = await fetch(`${BASE_URL}/api/review/stats`, { headers: authHeaders });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (
      typeof data.totalLearned !== 'number' ||
      typeof data.totalMastered !== 'number' ||
      typeof data.retentionRate !== 'number' ||
      !data.levelCounts
    ) {
      throw new Error(`Invalid stats response: ${JSON.stringify(data)}`);
    }
  });

  // 5. AI Endpoints
  await runTest('API: AI', 'POST /api/ai/quiz generation', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ hsk_level: 1, count: 5 }),
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.questions) || data.questions.length !== 5) {
      throw new Error(`Expected 5 questions, got ${data.questions?.length}`);
    }
    const q = data.questions[0];
    if (!q.question || !q.options || !q.correct_answer || !q.explanation) {
      throw new Error(`Malformed question format: ${JSON.stringify(q)}`);
    }
  });

  await runTest('API: AI', 'POST /api/ai/chat (SSE Stream)', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({
        message: 'Hello Mao Lao Shi, can you explain the word 猫?',
        card_id: 1,
      }),
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('text/event-stream')) {
      throw new Error(`Expected text/event-stream, got ${contentType}`);
    }
    const text = await res.text();
    if (!text.includes('data:')) {
      throw new Error(`SSE output missing data frames: ${text.slice(0, 200)}`);
    }
  });

  await runTest('API: AI', 'POST /api/ai/sentence', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/sentence`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ card_id: 1 }),
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!data.sentence || !data.sentence.cn || !data.sentence.pinyin) {
      throw new Error(`Malformed sentence response: ${JSON.stringify(data)}`);
    }
  });

  // 6. TTS Endpoint
  await runTest('API: TTS', 'GET /api/tts audio synthesis and headers', async () => {
    const res = await fetch(`${BASE_URL}/api/tts?text=${encodeURIComponent('你好猫咪')}&pinyin=${encodeURIComponent('nǐ hǎo māomī')}`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const contentType = res.headers.get('content-type');
    if (contentType !== 'audio/mpeg') throw new Error(`Expected audio/mpeg, got ${contentType}`);
    const arrayBuffer = await res.arrayBuffer();
    if (arrayBuffer.byteLength === 0) throw new Error(`Received empty audio buffer`);
  });

  // 7. User Settings Endpoints
  await runTest('API: User', 'GET /api/user/settings', async () => {
    const res = await fetch(`${BASE_URL}/api/user/settings`, { headers: authHeaders });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!data.user) throw new Error(`Missing user settings: ${JSON.stringify(data)}`);
  });

  await runTest('API: User', 'PUT /api/user/settings', async () => {
    const res = await fetch(`${BASE_URL}/api/user/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({
        preferred_language: 'id',
        daily_new_cards_limit: 25,
        daily_review_limit: 120,
      }),
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (!data.success || data.user.preferred_language !== 'id') {
      throw new Error(`Update settings failed: ${JSON.stringify(data)}`);
    }
  });

  // 8. Test POST /api/user/test-llm
  await runTest('API: User', 'POST /api/user/test-llm', async () => {
    const res = await fetch(`${BASE_URL}/api/user/test-llm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({
        provider: 'openai',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: 'sk-test-key-1234567890',
        model: 'gpt-4o-mini',
      }),
    });
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const data = await res.json();
    if (data.success !== true) {
      throw new Error(`Expected success: true, got ${JSON.stringify(data)}`);
    }
  });

  console.log('\n--- Test Summary ---');
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`Total: ${total} | Passed: ${passed} | Failed: ${failed}`);
}

main().catch(console.error);
