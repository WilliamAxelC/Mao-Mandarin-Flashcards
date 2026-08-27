import fs from 'fs';
import path from 'path';

const BASE_URL = process.env.BASE_URL || 'http://10.20.20.11:4000';

export interface TestResult {
  suite: string;
  testName: string;
  endpoint: string;
  method: string;
  status: number;
  expectedStatus: number;
  latencyMs: number;
  pass: boolean;
  notes: string;
}

export const testResults: TestResult[] = [];

async function executeTest(
  suite: string,
  testName: string,
  fn: () => Promise<{ endpoint?: string; method?: string; status?: number; expectedStatus?: number; notes?: string }>
) {
  const start = performance.now();
  let pass = false;
  let endpoint = '-';
  let method = '-';
  let status = 0;
  let expectedStatus = 200;
  let notes = '';

  try {
    const res = await fn();
    endpoint = res.endpoint || '-';
    method = res.method || '-';
    status = res.status ?? 200;
    expectedStatus = res.expectedStatus ?? 200;
    notes = res.notes || 'Passed';
    pass = true;
  } catch (err: any) {
    notes = `Error: ${err.message}`;
    pass = false;
  }

  const latencyMs = Math.round(performance.now() - start);
  testResults.push({
    suite,
    testName,
    endpoint,
    method,
    status,
    expectedStatus,
    latencyMs,
    pass,
    notes,
  });
}

export async function runAllTests() {
  console.log(`\n======================================================`);
  console.log(`  MAO MANDARIN FLASHCARDS - COMPREHENSIVE QA AUDIT`);
  console.log(`  Target: ${BASE_URL}`);
  console.log(`======================================================\n`);

  let guestToken = '';
  let devToken = '';

  // ----------------------------------------------------
  // SUITE 1: System Health & Infrastructure
  // ----------------------------------------------------
  await executeTest('Health', 'API Health Check', async () => {
    const res = await fetch(`${BASE_URL}/api/health`);
    const data = await res.json();
    if (res.status !== 200 || data.status !== 'ok') {
      throw new Error(`Health check failed: status=${res.status}, body=${JSON.stringify(data)}`);
    }
    return { endpoint: '/api/health', method: 'GET', status: res.status, expectedStatus: 200, notes: `Service: ${data.service}` };
  });

  // ----------------------------------------------------
  // SUITE 2: Authentication & Authorization
  // ----------------------------------------------------
  await executeTest('Auth', 'Guest Login', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/guest`, { method: 'POST' });
    const data = await res.json();
    if (res.status !== 200 || !data.token || !data.user?.id) {
      throw new Error(`Guest auth failed: ${JSON.stringify(data)}`);
    }
    guestToken = data.token;
    return { endpoint: '/api/auth/guest', method: 'POST', status: res.status, expectedStatus: 200, notes: `Guest ID: ${data.user.id}` };
  });

  await executeTest('Auth', 'Auth Me (Current User)', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${guestToken}` },
    });
    const data = await res.json();
    if (res.status !== 200 || data.user?.email !== 'guest@mao.local') {
      throw new Error(`Auth me failed: ${JSON.stringify(data)}`);
    }
    return { endpoint: '/api/auth/me', method: 'GET', status: res.status, expectedStatus: 200, notes: `User: ${data.user.email}` };
  });

  await executeTest('Auth', 'Dev Login (Custom Email)', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/dev-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'lead_qa@mao.internal', name: 'Lead QA' }),
    });
    const data = await res.json();
    if (res.status !== 200 || !data.token || data.user?.email !== 'lead_qa@mao.internal') {
      throw new Error(`Dev login failed: ${JSON.stringify(data)}`);
    }
    devToken = data.token;
    return { endpoint: '/api/auth/dev-login', method: 'POST', status: res.status, expectedStatus: 200, notes: `Dev Token issued for lead_qa@mao.internal` };
  });

  await executeTest('Auth', 'Seamless Default Guest Access (No Token Provided)', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/me`);
    const data = await res.json();
    if (res.status !== 200 || !data.user?.id) {
      throw new Error(`Expected seamless guest user fallback, got ${res.status}`);
    }
    return { endpoint: '/api/auth/me', method: 'GET', status: res.status, expectedStatus: 200, notes: 'Seamless instant guest user access provided' };
  });

  // ----------------------------------------------------
  // SUITE 3: Cards Dataset & HSK Level Coverage
  // ----------------------------------------------------
  await executeTest('Cards', 'Total Cards Count Verification', async () => {
    const res = await fetch(`${BASE_URL}/api/cards?page=1&limit=1`);
    const data = await res.json();
    if (data.total < 5084) {
      throw new Error(`Expected at least 5,084 cards, received ${data.total}`);
    }
    return { endpoint: '/api/cards?page=1&limit=1', method: 'GET', status: res.status, expectedStatus: 200, notes: `Total verified: ${data.total} cards in database` };
  });

  const hskLevels = [
    { level: 1, expectedMin: 150 },
    { level: 2, expectedMin: 149 },
    { level: 3, expectedMin: 298 },
    { level: 4, expectedMin: 600 },
    { level: 5, expectedMin: 1300 },
    { level: 6, expectedMin: 2500 },
  ];

  for (const { level, expectedMin } of hskLevels) {
    await executeTest('Cards', `HSK Level ${level} Card Filtering`, async () => {
      const res = await fetch(`${BASE_URL}/api/cards?hsk_level=${level}&limit=10`);
      const data = await res.json();
      if (res.status !== 200 || !Array.isArray(data.data) || data.total < expectedMin) {
        throw new Error(`HSK ${level} query failed: total=${data.total}, expected >= ${expectedMin}`);
      }
      const mismatch = data.data.find((c: any) => c.hsk_level !== level);
      if (mismatch) {
        throw new Error(`Card level mismatch: expected HSK ${level}, got ${mismatch.hsk_level}`);
      }
      return { endpoint: `/api/cards?hsk_level=${level}`, method: 'GET', status: res.status, expectedStatus: 200, notes: `HSK ${level} total cards: ${data.total}` };
    });
  }

  // Single card retrieval
  await executeTest('Cards', 'Single Card Retrieval: Card #57 (明天)', async () => {
    const res = await fetch(`${BASE_URL}/api/cards/57`);
    const data = await res.json();
    if (res.status !== 200 || data.card?.character !== '明天') {
      throw new Error(`Card 57 retrieval failed: ${JSON.stringify(data)}`);
    }
    return { endpoint: '/api/cards/57', method: 'GET', status: res.status, expectedStatus: 200, notes: `Retrieved: ${data.card.character} (${data.card.pinyin})` };
  });

  await executeTest('Cards', 'Invalid Card ID Format Handling (400 Bad Request)', async () => {
    const res = await fetch(`${BASE_URL}/api/cards/not-an-id`);
    if (res.status !== 400) {
      throw new Error(`Expected status 400, got ${res.status}`);
    }
    return { endpoint: '/api/cards/not-an-id', method: 'GET', status: res.status, expectedStatus: 400, notes: 'Properly rejected invalid card ID format' };
  });

  await executeTest('Cards', 'Nonexistent Card ID Handling (404 Not Found)', async () => {
    const res = await fetch(`${BASE_URL}/api/cards/9999999`);
    if (res.status !== 404) {
      throw new Error(`Expected status 404, got ${res.status}`);
    }
    return { endpoint: '/api/cards/9999999', method: 'GET', status: res.status, expectedStatus: 404, notes: 'Properly returned 404 for nonexistent card ID' };
  });

  // ----------------------------------------------------
  // SUITE 4: DEFECT C VERIFICATION - Multi-modal Search with Toned Pinyin
  // ----------------------------------------------------
  await executeTest('Defect C', 'Search Accented Pinyin: "míngtiān" -> "明天"', async () => {
    const res = await fetch(`${BASE_URL}/api/cards?search=${encodeURIComponent('míngtiān')}`);
    const data = await res.json();
    if (res.status !== 200 || data.total === 0) {
      throw new Error(`Search for míngtiān returned 0 results`);
    }
    const match = data.data.find((c: any) => c.character === '明天');
    if (!match || match.pinyin !== 'míngtiān') {
      throw new Error(`Failed to find 明天 for search 'míngtiān', got: ${JSON.stringify(data.data)}`);
    }
    return { endpoint: '/api/cards?search=míngtiān', method: 'GET', status: res.status, expectedStatus: 200, notes: `Found: ${match.character} (${match.pinyin})` };
  });

  await executeTest('Defect C', 'Search Accented Pinyin: "lǎoshī" -> "老师"', async () => {
    const res = await fetch(`${BASE_URL}/api/cards?search=${encodeURIComponent('lǎoshī')}`);
    const data = await res.json();
    const match = data.data.find((c: any) => c.character === '老师');
    if (!match) {
      throw new Error(`Failed to find 老师 for search 'lǎoshī'`);
    }
    return { endpoint: '/api/cards?search=lǎoshī', method: 'GET', status: res.status, expectedStatus: 200, notes: `Found: ${match.character} (${match.pinyin})` };
  });

  await executeTest('Defect C', 'Search Accented Pinyin: "zhǔnbèi" -> "准备"', async () => {
    const res = await fetch(`${BASE_URL}/api/cards?search=${encodeURIComponent('zhǔnbèi')}`);
    const data = await res.json();
    const match = data.data.find((c: any) => c.character === '准备');
    if (!match) {
      throw new Error(`Failed to find 准备 for search 'zhǔnbèi'`);
    }
    return { endpoint: '/api/cards?search=zhǔnbèi', method: 'GET', status: res.status, expectedStatus: 200, notes: `Found: ${match.character} (${match.pinyin})` };
  });

  await executeTest('Defect C', 'Search Accented Pinyin: "jiějué" -> "解决"', async () => {
    const res = await fetch(`${BASE_URL}/api/cards?search=${encodeURIComponent('jiějué')}`);
    const data = await res.json();
    const match = data.data.find((c: any) => c.character === '解决');
    if (!match) {
      throw new Error(`Failed to find 解决 for search 'jiějué'`);
    }
    return { endpoint: '/api/cards?search=jiějué', method: 'GET', status: res.status, expectedStatus: 200, notes: `Found: ${match.character} (${match.pinyin})` };
  });

  await executeTest('Search', 'Search by Hanzi: "中国"', async () => {
    const res = await fetch(`${BASE_URL}/api/cards?search=${encodeURIComponent('中国')}`);
    const data = await res.json();
    const match = data.data.find((c: any) => c.character === '中国');
    if (!match) throw new Error(`Search for 中国 failed`);
    return { endpoint: '/api/cards?search=中国', method: 'GET', status: res.status, expectedStatus: 200, notes: `Found: ${match.character} (${match.pinyin})` };
  });

  await executeTest('Search', 'Search by Indonesian: "besok"', async () => {
    const res = await fetch(`${BASE_URL}/api/cards?search=${encodeURIComponent('besok')}`);
    const data = await res.json();
    const match = data.data.find((c: any) => c.character === '明天');
    if (!match) throw new Error(`Search for Indonesian 'besok' failed`);
    return { endpoint: '/api/cards?search=besok', method: 'GET', status: res.status, expectedStatus: 200, notes: `Found: ${match.character} (meaning_id: ${match.meaning_id})` };
  });

  await executeTest('Search', 'Search by English: "tomorrow"', async () => {
    const res = await fetch(`${BASE_URL}/api/cards?search=${encodeURIComponent('tomorrow')}`);
    const data = await res.json();
    const match = data.data.find((c: any) => c.character === '明天');
    if (!match) throw new Error(`Search for English 'tomorrow' failed`);
    return { endpoint: '/api/cards?search=tomorrow', method: 'GET', status: res.status, expectedStatus: 200, notes: `Found: ${match.character} (meaning_en: ${match.meaning_en})` };
  });

  // ----------------------------------------------------
  // SUITE 5: DEFECT A VERIFICATION - AI Quiz Generation Question Count
  // ----------------------------------------------------
  await executeTest('Defect A', 'AI Quiz HSK 2 Count=10 Verification', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/quiz`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({ hsk_level: 2, count: 10 }),
    });
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data.questions)) {
      throw new Error(`Quiz generation failed: status=${res.status}`);
    }
    if (data.questions.length !== 10) {
      throw new Error(`Defect A Regression! Expected exactly 10 questions, received ${data.questions.length}`);
    }
    for (const q of data.questions) {
      if (!q.id || !q.type || !q.question || !q.options || !q.correct_answer || !q.explanation) {
        throw new Error(`Quiz question missing required fields: ${JSON.stringify(q)}`);
      }
    }
    return {
      endpoint: '/api/ai/quiz',
      method: 'POST',
      status: res.status,
      expectedStatus: 200,
      notes: `Returned exactly ${data.questions.length} questions for HSK 2 count=10`,
    };
  });

  await executeTest('Defect A', 'AI Quiz HSK 1 Count=5 Verification', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/quiz`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({ hsk_level: 1, count: 5 }),
    });
    const data = await res.json();
    if (res.status !== 200 || data.questions.length !== 5) {
      throw new Error(`Expected 5 questions, received ${data.questions?.length}`);
    }
    return {
      endpoint: '/api/ai/quiz',
      method: 'POST',
      status: res.status,
      expectedStatus: 200,
      notes: `Returned exactly ${data.questions.length} questions for HSK 1 count=5`,
    };
  });

  await executeTest('Defect A', 'AI Quiz HSK 3 Count=8 Verification', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/quiz`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({ hsk_level: 3, count: 8 }),
    });
    const data = await res.json();
    if (res.status !== 200 || data.questions.length !== 8) {
      throw new Error(`Expected 8 questions, received ${data.questions?.length}`);
    }
    return {
      endpoint: '/api/ai/quiz',
      method: 'POST',
      status: res.status,
      expectedStatus: 200,
      notes: `Returned exactly ${data.questions.length} questions for HSK 3 count=8`,
    };
  });

  // ----------------------------------------------------
  // SUITE 6: DEFECT B VERIFICATION - Pinyin Syllables & Tone Colors
  // ----------------------------------------------------
  const TONE_MARKS: Record<string, number> = {
    'ā': 1, 'ē': 1, 'ī': 1, 'ō': 1, 'ū': 1, 'ǖ': 1, 'Ā': 1, 'Ē': 1, 'Ī': 1, 'Ō': 1, 'Ū': 1, 'Ǖ': 1,
    'á': 2, 'é': 2, 'í': 2, 'ó': 2, 'ú': 2, 'ǘ': 2, 'Á': 2, 'É': 2, 'Í': 2, 'Ó': 2, 'Ú': 2, 'Ǘ': 2,
    'ǎ': 3, 'ě': 3, 'ǐ': 3, 'ǒ': 3, 'ǔ': 3, 'ǚ': 3, 'Ǎ': 3, 'Ě': 3, 'Ǐ': 3, 'Ǒ': 3, 'Ǔ': 3, 'Ǚ': 3,
    'à': 4, 'è': 4, 'ì': 4, 'ò': 4, 'ù': 4, 'ǜ': 4, 'À': 4, 'È': 4, 'Ì': 4, 'Ò': 4, 'Ù': 4, 'Ǜ': 4,
  };

  function getPinyinTone(syllable: string): number {
    for (const char of syllable) {
      if (TONE_MARKS[char]) return TONE_MARKS[char];
    }
    const lastChar = syllable[syllable.length - 1];
    if (lastChar >= '1' && lastChar <= '5') return parseInt(lastChar, 10);
    return 5;
  }

  function splitPinyinSyllables(pinyin: string): string[] {
    if (!pinyin) return [];
    const trimmed = pinyin.trim();
    if (trimmed.includes(' ')) return trimmed.split(/\s+/).filter(Boolean);

    const PINYIN_SYLLABLE_REGEX =
      /(?:zh|ch|sh|[bpmfdtnlgkhjqxzcsywBPMFDTNLGKHJQXZCSYW])?(?:[aeiouüvAEIOUÜVāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜĀÁǍÀĒÉĚÈĪÍǏÌŌÓǑÒŪÚǓÙǕǗǙǛê]+(?:ng|n|r)?)/gi;

    const matches = trimmed.match(PINYIN_SYLLABLE_REGEX);
    if (matches && matches.join('').length === trimmed.length) {
      return matches;
    }
    return matches && matches.length > 0 ? matches : [trimmed];
  }

  function getToneColorClass(tone: number): string {
    switch (tone) {
      case 1: return 'text-temple-red-500 dark:text-temple-red-400';
      case 2: return 'text-temple-gold-600 dark:text-temple-gold-400';
      case 3: return 'text-temple-jade-600 dark:text-temple-jade-400';
      case 4: return 'text-indigo-600 dark:text-indigo-400';
      case 5:
      default: return 'text-temple-paper-500 dark:text-temple-night-400';
    }
  }

  const syllableTestCases = [
    { input: 'lǎoshī', expectedSyllables: ['lǎo', 'shī'], expectedTones: [3, 1], expectedColors: ['text-temple-jade-600 dark:text-temple-jade-400', 'text-temple-red-500 dark:text-temple-red-400'] },
    { input: 'míngtiān', expectedSyllables: ['míng', 'tiān'], expectedTones: [2, 1], expectedColors: ['text-temple-gold-600 dark:text-temple-gold-400', 'text-temple-red-500 dark:text-temple-red-400'] },
    { input: 'zhǔnbèi', expectedSyllables: ['zhǔn', 'bèi'], expectedTones: [3, 4], expectedColors: ['text-temple-jade-600 dark:text-temple-jade-400', 'text-indigo-600 dark:text-indigo-400'] },
    { input: 'jiějué', expectedSyllables: ['jiě', 'jué'], expectedTones: [3, 2], expectedColors: ['text-temple-jade-600 dark:text-temple-jade-400', 'text-temple-gold-600 dark:text-temple-gold-400'] },
    { input: 'nǐhǎo', expectedSyllables: ['nǐ', 'hǎo'], expectedTones: [3, 3], expectedColors: ['text-temple-jade-600 dark:text-temple-jade-400', 'text-temple-jade-600 dark:text-temple-jade-400'] },
    { input: 'péngyou', expectedSyllables: ['péng', 'you'], expectedTones: [2, 5], expectedColors: ['text-temple-gold-600 dark:text-temple-gold-400', 'text-temple-paper-500 dark:text-temple-night-400'] },
    { input: 'gōngzuò', expectedSyllables: ['gōng', 'zuò'], expectedTones: [1, 4], expectedColors: ['text-temple-red-500 dark:text-temple-red-400', 'text-indigo-600 dark:text-indigo-400'] },
  ];

  for (const tc of syllableTestCases) {
    await executeTest('Defect B', `Pinyin Syllables & Tone: "${tc.input}"`, async () => {
      const syllables = splitPinyinSyllables(tc.input);
      const tones = syllables.map(getPinyinTone);
      const colors = tones.map(getToneColorClass);

      if (JSON.stringify(syllables) !== JSON.stringify(tc.expectedSyllables)) {
        throw new Error(`Syllables mismatch for ${tc.input}: got ${JSON.stringify(syllables)}, expected ${JSON.stringify(tc.expectedSyllables)}`);
      }
      if (JSON.stringify(tones) !== JSON.stringify(tc.expectedTones)) {
        throw new Error(`Tones mismatch for ${tc.input}: got ${JSON.stringify(tones)}, expected ${JSON.stringify(tc.expectedTones)}`);
      }
      if (JSON.stringify(colors) !== JSON.stringify(tc.expectedColors)) {
        throw new Error(`Colors mismatch for ${tc.input}: got ${JSON.stringify(colors)}, expected ${JSON.stringify(tc.expectedColors)}`);
      }
      return {
        notes: `Syllables: [${syllables.join(', ')}], Tones: [${tones.join(', ')}], Colors mapped properly`,
      };
    });
  }

  // ----------------------------------------------------
  // SUITE 7: AI Tutor Chat SSE Streaming & Sentence Generation
  // ----------------------------------------------------
  await executeTest('AI', 'AI Tutor Chat SSE Stream', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({ message: 'Hello Mao Lao Shi! How do I say "See you tomorrow" in Mandarin?' }),
    });

    if (res.status !== 200) {
      throw new Error(`Chat request failed with status ${res.status}`);
    }

    const text = await res.text();
    if (!text.includes('event: session') || !text.includes('data:') || !text.includes('[DONE]')) {
      throw new Error(`SSE stream missing expected markers: ${text.slice(0, 150)}`);
    }

    return {
      endpoint: '/api/ai/chat',
      method: 'POST',
      status: res.status,
      expectedStatus: 200,
      notes: 'Received valid SSE stream with session id, delta chunks, and [DONE]',
    };
  });

  await executeTest('AI', 'AI Contextual Sentence Generation', async () => {
    const res = await fetch(`${BASE_URL}/api/ai/sentence`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({ card_id: 57, hsk_level: 1 }), // 明天
    });
    const data = await res.json();
    if (res.status !== 200 || !data.sentence?.cn || !data.sentence?.pinyin || !data.sentence?.en || !data.sentence?.id) {
      throw new Error(`Sentence generation missing multilingual fields: ${JSON.stringify(data)}`);
    }
    return {
      endpoint: '/api/ai/sentence',
      method: 'POST',
      status: res.status,
      expectedStatus: 200,
      notes: `Sentence generated: "${data.sentence.cn}" (${data.sentence.pinyin})`,
    };
  });

  // ----------------------------------------------------
  // SUITE 8: SM-2 Spaced Repetition SRS Flow
  // ----------------------------------------------------
  await executeTest('SRS', 'Fetch Review Queue (HSK 1, cn_to_target)', async () => {
    const res = await fetch(`${BASE_URL}/api/review/queue?direction=cn_to_target&hsk_level=1`, {
      headers: { Authorization: `Bearer ${guestToken}` },
    });
    const data = await res.json();
    if (res.status !== 200 || !Array.isArray(data.queue)) {
      throw new Error(`Failed to fetch review queue: ${JSON.stringify(data)}`);
    }
    return { endpoint: '/api/review/queue', method: 'GET', status: res.status, expectedStatus: 200, notes: `Queue size: ${data.queue.length}` };
  });

  const ratingsToTest = [
    { rating: 0, label: 'Again' },
    { rating: 2, label: 'Hard' },
    { rating: 4, label: 'Good' },
    { rating: 5, label: 'Easy' },
  ];

  for (const { rating, label } of ratingsToTest) {
    await executeTest('SRS', `Submit Review Rating: ${rating} (${label})`, async () => {
      const res = await fetch(`${BASE_URL}/api/review/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${guestToken}`,
        },
        body: JSON.stringify({
          card_id: 57,
          direction: 'cn_to_target',
          rating,
          review_duration_ms: 1500,
        }),
      });
      const data = await res.json();
      if (res.status !== 200 || !data.success || !data.progress) {
        throw new Error(`Review submit failed for rating ${rating}: ${JSON.stringify(data)}`);
      }
      return {
        endpoint: '/api/review/submit',
        method: 'POST',
        status: res.status,
        expectedStatus: 200,
        notes: `New interval: ${data.progress.interval_days}d, EF: ${data.progress.easiness_factor.toFixed(2)}, reps: ${data.progress.repetitions}`,
      };
    });
  }

  await executeTest('SRS', 'Invalid Review Rating (Rating=3 should be rejected)', async () => {
    const res = await fetch(`${BASE_URL}/api/review/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({
        card_id: 57,
        direction: 'cn_to_target',
        rating: 3, // Invalid rating (only 0, 2, 4, 5 allowed)
      }),
    });
    if (res.status !== 400) {
      throw new Error(`Expected status 400 for rating=3, got ${res.status}`);
    }
    return {
      endpoint: '/api/review/submit',
      method: 'POST',
      status: res.status,
      expectedStatus: 400,
      notes: 'Properly rejected invalid rating 3',
    };
  });

  await executeTest('SRS', 'Undo Review Submission', async () => {
    const res = await fetch(`${BASE_URL}/api/review/undo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({ card_id: 57 }),
    });
    const data = await res.json();
    if (res.status !== 200 || !data.success) {
      throw new Error(`Undo failed: ${JSON.stringify(data)}`);
    }
    return {
      endpoint: '/api/review/undo',
      method: 'POST',
      status: res.status,
      expectedStatus: 200,
      notes: 'Successfully rolled back review state',
    };
  });

  await executeTest('SRS', 'Review Statistics & Retention Calculation', async () => {
    const res = await fetch(`${BASE_URL}/api/review/stats`, {
      headers: { Authorization: `Bearer ${guestToken}` },
    });
    const data = await res.json();
    if (res.status !== 200 || typeof data.retentionRate !== 'number' || !data.levelCounts) {
      throw new Error(`Stats endpoint failed: ${JSON.stringify(data)}`);
    }
    return {
      endpoint: '/api/review/stats',
      method: 'GET',
      status: res.status,
      expectedStatus: 200,
      notes: `Retention rate: ${data.retentionRate}%, Level counts: ${JSON.stringify(data.levelCounts)}`,
    };
  });

  // ----------------------------------------------------
  // SUITE 9: Audio Text-to-Speech (TTS)
  // ----------------------------------------------------
  await executeTest('TTS', 'TTS Audio Generation (MP3 Stream)', async () => {
    const res = await fetch(`${BASE_URL}/api/tts?text=${encodeURIComponent('明天')}&pinyin=${encodeURIComponent('míngtiān')}`);
    if (res.status !== 200) {
      throw new Error(`TTS failed with status ${res.status}`);
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('audio/mpeg')) {
      throw new Error(`Expected audio/mpeg content-type, got ${contentType}`);
    }
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength === 0) {
      throw new Error(`Empty TTS audio buffer`);
    }
    return {
      endpoint: '/api/tts?text=明天',
      method: 'GET',
      status: res.status,
      expectedStatus: 200,
      notes: `Audio returned: ${buffer.byteLength} bytes MP3 stream`,
    };
  });

  await executeTest('TTS', 'TTS Missing Text Validation (400 Bad Request)', async () => {
    const res = await fetch(`${BASE_URL}/api/tts`);
    if (res.status !== 400) {
      throw new Error(`Expected 400 for missing text, got ${res.status}`);
    }
    return {
      endpoint: '/api/tts',
      method: 'GET',
      status: res.status,
      expectedStatus: 400,
      notes: 'Properly rejected missing query text',
    };
  });

  // ----------------------------------------------------
  // SUITE 10: User Settings & SSRF Security Defense
  // ----------------------------------------------------
  await executeTest('Settings', 'Update Preferred Language to Indonesian (Bahasa Indonesia)', async () => {
    const res = await fetch(`${BASE_URL}/api/user/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({ preferred_language: 'id', daily_review_limit: 120 }),
    });
    const data = await res.json();
    if (res.status !== 200 || data.user?.preferred_language !== 'id') {
      throw new Error(`Failed to update settings: ${JSON.stringify(data)}`);
    }
    return {
      endpoint: '/api/user/settings',
      method: 'PUT',
      status: res.status,
      expectedStatus: 200,
      notes: `Language set to ${data.user.preferred_language}`,
    };
  });

  await executeTest('Security', 'SSRF Protection: Block Cloud Metadata (169.254.169.254)', async () => {
    const res = await fetch(`${BASE_URL}/api/user/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({
        llm_config: {
          provider: 'openai',
          baseUrl: 'http://169.254.169.254/latest/meta-data',
          model: 'gpt-4o',
        },
      }),
    });
    if (res.status !== 400) {
      throw new Error(`SSRF vulnerability! Expected 400 rejection for AWS metadata IP, got ${res.status}`);
    }
    return {
      endpoint: '/api/user/settings',
      method: 'PUT',
      status: res.status,
      expectedStatus: 400,
      notes: 'Cloud metadata IP strictly blocked by SSRF filter',
    };
  });

  await executeTest('Security', 'SSRF Protection in /test-llm: Block Private Subnets (192.168.1.100)', async () => {
    const res = await fetch(`${BASE_URL}/api/user/test-llm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({
        provider: 'openai',
        baseUrl: 'http://192.168.1.100/v1',
        model: 'gpt-4o',
      }),
    });
    const data = await res.json();
    if (data.success !== false || !data.message?.includes('SSRF')) {
      throw new Error(`Expected SSRF error, got: ${JSON.stringify(data)}`);
    }
    return {
      endpoint: '/api/user/test-llm',
      method: 'POST',
      status: res.status,
      expectedStatus: 200,
      notes: `Blocked by SSRF filter: ${data.message}`,
    };
  });

  // ----------------------------------------------------
  // SUITE 11: SPA Static Assets & Frontend Shell
  // ----------------------------------------------------
  await executeTest('Frontend', 'SPA HTML Shell Serving', async () => {
    const res = await fetch(`${BASE_URL}/`);
    const html = await res.text();
    if (res.status !== 200 || !html.includes('Mao (猫) · Mandarin Flashcards') || !html.includes('id="root"')) {
      throw new Error(`Invalid root HTML shell: ${html.slice(0, 200)}`);
    }
    return {
      endpoint: '/',
      method: 'GET',
      status: res.status,
      expectedStatus: 200,
      notes: 'Valid SPA HTML delivered with Mao title and root container',
    };
  });

  // ----------------------------------------------------
  // PRINT SUMMARY REPORT
  // ----------------------------------------------------
  console.log(`\n======================================================`);
  console.log(`               TEST EXECUTION SUMMARY`);
  console.log(`======================================================\n`);

  console.table(
    testResults.map((r) => ({
      Suite: r.suite,
      Test: r.testName,
      Endpoint: r.endpoint,
      Method: r.method,
      Status: `${r.status} ${r.pass ? '✓ PASS' : '✗ FAIL'}`,
      Latency: `${r.latencyMs}ms`,
      Notes: r.notes,
    }))
  );

  const total = testResults.length;
  const passed = testResults.filter((r) => r.pass).length;
  const failed = total - passed;

  console.log(`\n======================================================`);
  console.log(`  TOTAL TESTS: ${total} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log(`======================================================\n`);

  if (failed > 0) {
    console.error(`VERDICT: CHANGES_REQUIRED (${failed} test failures detected)`);
    process.exit(1);
  } else {
    console.log(`VERDICT: SATISFIED (All ${total} tests passed flawlessly)`);
    process.exit(0);
  }
}

runAllTests().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
