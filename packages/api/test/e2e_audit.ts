import { describe, test, expect } from 'bun:test';

const BASE_URL = 'http://localhost:4000';

interface ApiResult {
  endpoint: string;
  method: string;
  status: number;
  expectedStatus: number;
  latencyMs: number;
  pass: boolean;
  notes: string;
}

const results: ApiResult[] = [];

async function recordRequest(
  method: string,
  endpoint: string,
  expectedStatus: number,
  options?: RequestInit,
  validator?: (data: any, res: Response) => void
): Promise<any> {
  const start = performance.now();
  let pass = false;
  let status = 0;
  let notes = '';
  let data: any = null;

  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      method,
      ...options,
    });
    status = res.status;
    const contentType = res.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      data = await res.json();
    } else if (contentType.includes('text/event-stream')) {
      data = await res.text();
    } else if (contentType.includes('audio/mpeg')) {
      data = await res.arrayBuffer();
    } else {
      data = await res.text();
    }

    if (status === expectedStatus) {
      if (validator) {
        validator(data, res);
      }
      pass = true;
      notes = 'Success';
    } else {
      notes = `Expected status ${expectedStatus}, received ${status}`;
    }
  } catch (err: any) {
    notes = `Exception: ${err.message}`;
  }

  const latencyMs = Math.round(performance.now() - start);
  results.push({
    endpoint,
    method,
    status,
    expectedStatus,
    latencyMs,
    pass,
    notes,
  });

  return data;
}

console.log('Starting End-to-End API Audit on', BASE_URL);

// 1. Health check
await recordRequest('GET', '/health', 200, undefined, (d) => {
  if (d.status !== 'ok') throw new Error('Status not ok');
  if (!d.service.includes('Mao Mandarin')) throw new Error('Invalid service string');
});

// 2. Auth routes
const guestData = await recordRequest('POST', '/api/auth/guest', 200, undefined, (d) => {
  if (!d.token || !d.user?.id) throw new Error('No token or user in guest auth');
});

const token = guestData?.token;
const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

await recordRequest('GET', '/api/auth/me', 200, { headers: authHeader }, (d) => {
  if (!d.user?.id) throw new Error('No user returned from /api/auth/me');
});

await recordRequest(
  'POST',
  '/api/auth/dev-login',
  200,
  {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'qa_auditor@mao.internal', name: 'QA Auditor' }),
  },
  (d) => {
    if (d.user?.email !== 'qa_auditor@mao.internal') throw new Error('Dev login user mismatch');
  }
);

// 3. Cards Routes
await recordRequest('GET', '/api/cards?page=1&limit=20', 200, undefined, (d) => {
  if (d.total !== 5084) throw new Error(`Expected 5084 total cards, got ${d.total}`);
  if (d.data.length !== 20) throw new Error(`Expected 20 cards per page, got ${d.data.length}`);
});

// Level filters 1..6
for (let lvl = 1; lvl <= 6; lvl++) {
  await recordRequest('GET', `/api/cards?hsk_level=${lvl}&limit=5`, 200, undefined, (d) => {
    if (d.data.some((c: any) => c.hsk_level !== lvl)) throw new Error(`Card level mismatch for HSK ${lvl}`);
  });
}

// Search by character, pinyin, and English
await recordRequest('GET', '/api/cards?search=%E4%BD%A0', 200, undefined, (d) => {
  if (!d.data.some((c: any) => c.character === '你')) throw new Error('Search for 你 failed');
});

await recordRequest('GET', '/api/cards?search=%E8%80%81%E5%B8%88', 200, undefined, (d) => {
  if (!d.data.some((c: any) => c.character === '老师')) throw new Error('Search for 老师 failed');
});

await recordRequest('GET', '/api/cards?search=pengyou', 200, undefined, (d) => {
  if (d.data.length === 0) throw new Error('Search for pengyou failed');
});

await recordRequest('GET', '/api/cards?search=friend', 200, undefined, (d) => {
  if (d.data.length === 0) throw new Error('Search for English friend failed');
});

// Single card details
await recordRequest('GET', '/api/cards/1', 200, undefined, (d) => {
  if (!d.card?.character || d.card.id !== 1) throw new Error('Card 1 missing or invalid');
});

await recordRequest('GET', '/api/cards/150', 200, undefined, (d) => {
  if (!d.card?.character || d.card.id !== 150) throw new Error('Card 150 missing or invalid');
});

await recordRequest('GET', '/api/cards/5000', 200, undefined, (d) => {
  if (!d.card?.character || d.card.id !== 5000) throw new Error('Card 5000 missing or invalid');
});

// Card error states
await recordRequest('GET', '/api/cards/999999', 404, undefined);
await recordRequest('GET', '/api/cards/not-a-number', 400, undefined);

// 4. Review SRS Flow
await recordRequest('GET', '/api/review/queue?direction=cn_to_target&hsk_level=1', 200, { headers: authHeader }, (d) => {
  if (!Array.isArray(d.queue)) throw new Error('Queue is not an array');
});

await recordRequest('GET', '/api/review/queue?direction=target_to_cn&hsk_level=2', 200, { headers: authHeader }, (d) => {
  if (!Array.isArray(d.queue)) throw new Error('Queue is not an array');
});

// Review submissions: ratings 0, 2, 4, 5
let lastLogId = '';
for (const rating of [0, 2, 4, 5]) {
  const subRes = await recordRequest(
    'POST',
    '/api/review/submit',
    200,
    {
      headers: { ...authHeader, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        card_id: 1,
        direction: 'cn_to_target',
        rating,
        review_duration_ms: 1250,
      }),
    },
    (d) => {
      if (!d.success || !d.progress) throw new Error('Review submit failed');
    }
  );
  if (subRes?.log_id) lastLogId = subRes.log_id;
}

// Review invalid rating
await recordRequest(
  'POST',
  '/api/review/submit',
  400,
  {
    headers: { ...authHeader, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      card_id: 1,
      direction: 'cn_to_target',
      rating: 3, // Invalid rating
    }),
  }
);

// Review Undo
await recordRequest(
  'POST',
  '/api/review/undo',
  200,
  {
    headers: { ...authHeader, 'Content-Type': 'application/json' },
    body: JSON.stringify({ card_id: 1 }),
  },
  (d) => {
    if (!d.success) throw new Error('Undo failed');
  }
);

// Review Stats
await recordRequest('GET', '/api/review/stats', 200, { headers: authHeader }, (d) => {
  if (typeof d.retentionRate !== 'number' || !d.levelCounts) throw new Error('Invalid stats format');
});

// 5. AI Endpoints
// Quiz generation
await recordRequest(
  'POST',
  '/api/ai/quiz',
  200,
  {
    headers: { ...authHeader, 'Content-Type': 'application/json' },
    body: JSON.stringify({ hsk_level: 1, count: 4 }),
  },
  (d) => {
    if (!Array.isArray(d.questions) || d.questions.length < 1) throw new Error('Quiz questions empty');
  }
);

// Sentence generation
await recordRequest(
  'POST',
  '/api/ai/sentence',
  200,
  {
    headers: { ...authHeader, 'Content-Type': 'application/json' },
    body: JSON.stringify({ card_id: 1, hsk_level: 1 }),
  },
  (d) => {
    if (!d.sentence?.cn || !d.sentence?.pinyin || !d.sentence?.en || !d.sentence?.id) {
      throw new Error('Sentence generation missing required multilingual fields');
    }
  }
);

// Chat SSE streaming
const chatStart = performance.now();
let chatPass = false;
let chatNotes = '';
try {
  const chatRes = await fetch(`${BASE_URL}/api/ai/chat`, {
    method: 'POST',
    headers: { ...authHeader, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Hello Mao, teach me how to say thank you in Chinese!' }),
  });
  if (chatRes.status === 200) {
    const text = await chatRes.text();
    if (text.includes('event: session') && text.includes('data:') && text.includes('[DONE]')) {
      chatPass = true;
      chatNotes = 'SSE stream properly structured with session and [DONE] termination';
    } else {
      chatNotes = `SSE stream missing expected markers: ${text.slice(0, 100)}`;
    }
  } else {
    chatNotes = `Status ${chatRes.status}`;
  }
} catch (e: any) {
  chatNotes = e.message;
}
results.push({
  endpoint: '/api/ai/chat',
  method: 'POST',
  status: 200,
  expectedStatus: 200,
  latencyMs: Math.round(performance.now() - chatStart),
  pass: chatPass,
  notes: chatNotes,
});

// 6. TTS Endpoint
await recordRequest('GET', '/api/tts?text=%E4%BD%A0%E5%A5%BD&pinyin=n%C7%90%20h%C7%8Eo', 200, undefined, (d, res) => {
  if (!(d instanceof ArrayBuffer) || d.byteLength === 0) throw new Error('Empty TTS buffer');
  if (res.headers.get('content-type') !== 'audio/mpeg') throw new Error('TTS content-type mismatch');
});

await recordRequest('GET', '/api/tts', 400, undefined); // Missing text

// 7. User Settings & LLM Testing
await recordRequest('GET', '/api/user/settings', 200, { headers: authHeader }, (d) => {
  if (!d.user) throw new Error('No user in settings');
});

// Update preferred language to 'id'
await recordRequest(
  'PUT',
  '/api/user/settings',
  200,
  {
    headers: { ...authHeader, 'Content-Type': 'application/json' },
    body: JSON.stringify({ preferred_language: 'id', daily_review_limit: 150 }),
  },
  (d) => {
    if (d.user?.preferred_language !== 'id') throw new Error('Failed to update preferred language to id');
  }
);

// SSRF Protection in PUT settings
await recordRequest(
  'PUT',
  '/api/user/settings',
  400,
  {
    headers: { ...authHeader, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      llm_config: {
        provider: 'openai',
        baseUrl: 'http://169.254.169.254/latest/meta-data',
        model: 'gpt-4o',
      },
    }),
  },
  undefined
);

// Test LLM endpoint - Mock Provider
await recordRequest(
  'POST',
  '/api/user/test-llm',
  200,
  {
    headers: { ...authHeader, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: 'mock',
      baseUrl: 'http://mock.local',
      model: 'simulated-tutor',
    }),
  },
  (d) => {
    if (!d.success || typeof d.latencyMs !== 'number') throw new Error('Test LLM mock failed');
  }
);

// Test LLM endpoint - SSRF Protection
await recordRequest(
  'POST',
  '/api/user/test-llm',
  200,
  {
    headers: { ...authHeader, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: 'openai',
      baseUrl: 'http://192.168.1.50/v1',
      model: 'gpt-4o',
    }),
  },
  (d) => {
    if (d.success !== false || !d.message.includes('SSRF')) throw new Error('SSRF failed to block private IP');
  }
);

// 8. SPA HTML Serving
await recordRequest('GET', '/', 200, undefined, (d) => {
  if (!d.includes('<!DOCTYPE html>') || !d.includes('Mao (猫) · Mandarin Flashcards') || !d.includes('id="root"')) {
    throw new Error('Root SPA HTML missing essential markup');
  }
});

// Print Results Table
console.log('\n--- API AUDIT SUMMARY TABLE ---');
console.table(
  results.map((r) => ({
    Endpoint: r.endpoint,
    Method: r.method,
    Status: `${r.status} (${r.pass ? 'PASS' : 'FAIL'})`,
    Latency: `${r.latencyMs}ms`,
    Notes: r.notes,
  }))
);

const total = results.length;
const passed = results.filter((r) => r.pass).length;
console.log(`\nTOTAL: ${total} | PASSED: ${passed} | FAILED: ${total - passed}`);

if (passed !== total) {
  process.exit(1);
}
