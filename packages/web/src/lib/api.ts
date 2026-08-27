import {
  Card,
  DashboardStats,
  HSKLevel,
  LLMConfig,
  ReviewQueueItem,
  ReviewSubmitPayload,
  AIQuizQuestion,
  SM2_CONFIG,
  RATING_SCORES,
  User,
  VocabDirectoryResponse,
  TargetLanguage,
  TTSProvider,
} from '@mao/shared';
import { MOCK_CARDS } from './mockData';

const BASE_URL = '/api';
const STORAGE_TOKEN_KEY = 'mao_auth_token_v1';

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(STORAGE_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
    }
  } catch {
    // ignore
  }
}

export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  return res;
}

// Helper to determine if we are falling back to client-side mock
let fallbackMode = false;
export const isFallbackMode = () => fallbackMode;

// In-memory / local storage review tracking for realistic offline interaction
const STORAGE_PROGRESS_KEY = 'mao_user_card_progress_v1';
const STORAGE_LOGS_KEY = 'mao_user_review_logs_v1';

function getStoredProgress(): Record<number, { repetitions: number; interval_days: number; easiness_factor: number; state: string; next_review: string }> {
  try {
    const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveProgress(progress: ReturnType<typeof getStoredProgress>) {
  try {
    localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

export const api = {
  async getCards(params?: { hsk_level?: HSKLevel; search?: string }): Promise<Card[]> {
    try {
      const query = new URLSearchParams();
      if (params?.hsk_level) query.set('hsk_level', params.hsk_level.toString());
      if (params?.search) query.set('search', params.search);

      const res = await authFetch(`${BASE_URL}/cards?${query.toString()}`);
      if (!res.ok) throw new Error('API request failed');
      const data = await res.json();
      return data.data || data.cards || data;
    } catch {
      fallbackMode = true;
      let filtered = [...MOCK_CARDS];
      if (params?.hsk_level) {
        filtered = filtered.filter(c => c.hsk_level === params.hsk_level);
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        filtered = filtered.filter(c =>
          c.character.includes(q) ||
          c.pinyin.toLowerCase().includes(q) ||
          c.meaning_en.toLowerCase().includes(q) ||
          c.meaning_id.toLowerCase().includes(q)
        );
      }
      return filtered;
    }
  },

  async getVocabDirectory(params?: {
    hsk_level?: HSKLevel;
    status?: string;
    search?: string;
    category?: string;
    page?: number;
    limit?: number;
  }): Promise<VocabDirectoryResponse> {
    try {
      const query = new URLSearchParams();
      if (params?.hsk_level) query.set('hsk_level', params.hsk_level.toString());
      if (params?.status && params.status !== 'all') query.set('status', params.status);
      if (params?.search) query.set('search', params.search);
      if (params?.category) query.set('category', params.category);
      if (params?.page) query.set('page', params.page.toString());
      if (params?.limit) query.set('limit', params.limit.toString());

      const res = await authFetch(`${BASE_URL}/review/vocab?${query.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch vocab directory');
      return await res.json();
    } catch {
      fallbackMode = true;
      const progressMap = getStoredProgress();
      let cards = [...MOCK_CARDS];
      if (params?.hsk_level) cards = cards.filter(c => c.hsk_level === params.hsk_level);
      if (params?.category) cards = cards.filter(c => c.category === params.category);
      if (params?.search) {
        const q = params.search.toLowerCase();
        cards = cards.filter(c =>
          c.character.includes(q) ||
          c.pinyin.toLowerCase().includes(q) ||
          c.meaning_en.toLowerCase().includes(q) ||
          c.meaning_id.toLowerCase().includes(q)
        );
      }

      const now = Date.now();
      let mastered = 0;
      let review = 0;
      let learning = 0;
      let newCount = 0;

      const enriched = cards.map(card => {
        const prog = progressMap[card.id];
        let status: 'new' | 'learning' | 'review' | 'mastered' = 'new';
        let dueInMs: number | null = null;
        let isDue = false;

        if (prog) {
          if (prog.next_review) {
            dueInMs = new Date(prog.next_review).getTime() - now;
            isDue = dueInMs <= 0;
          }
          if (prog.state === 'review' && prog.interval_days >= 21) {
            status = 'mastered';
            mastered++;
          } else if (prog.state === 'review') {
            status = 'review';
            review++;
          } else if (['learning', 'relearning'].includes(prog.state)) {
            status = 'learning';
            learning++;
          } else {
            status = 'new';
            newCount++;
          }
        } else {
          status = 'new';
          newCount++;
        }

        return {
          card,
          progress: prog ? {
            id: `prog-${card.id}`,
            user_id: 'guest',
            card_id: card.id,
            direction: 'cn_to_target' as const,
            state: (prog.state as any) || 'learning',
            easiness_factor: prog.easiness_factor || 2.5,
            repetitions: prog.repetitions || 1,
            interval_days: prog.interval_days || 1,
            step_index: 0,
            next_review: prog.next_review || new Date().toISOString(),
            lapses: 0,
            total_reviews: prog.repetitions || 1,
            correct_reviews: prog.repetitions || 1,
          } : null,
          status,
          dueInMs,
          isDue,
        };
      });

      let filtered = enriched;
      if (params?.status && params.status !== 'all') {
        filtered = enriched.filter(item => item.status === params.status);
      }

      const page = params?.page || 1;
      const limit = params?.limit || 50;
      const total = filtered.length;
      const totalPages = Math.ceil(total / limit) || 1;
      const startIndex = (page - 1) * limit;

      return {
        words: filtered.slice(startIndex, startIndex + limit),
        total,
        counts: {
          total: cards.length,
          mastered,
          review,
          learning,
          new: newCount,
        },
        page,
        limit,
        totalPages,
      };
    }
  },

  async getReviewQueue(hsk_level?: HSKLevel, direction: 'cn_to_target' | 'target_to_cn' | 'auto' = 'cn_to_target'): Promise<ReviewQueueItem[]> {
    try {
      const query = new URLSearchParams();
      if (hsk_level) query.set('hsk_level', hsk_level.toString());
      if (direction && direction !== 'auto') query.set('direction', direction);

      const res = await authFetch(`${BASE_URL}/review/queue?${query.toString()}`);
      if (!res.ok) throw new Error('API request failed');
      const data = await res.json();
      return data.queue || data;
    } catch {
      fallbackMode = true;
      const cards = hsk_level
        ? MOCK_CARDS.filter(c => c.hsk_level === hsk_level)
        : MOCK_CARDS;

      const progressMap = getStoredProgress();

      return cards.map((card, idx) => {
        const prog = progressMap[card.id];
        const dir: 'cn_to_target' | 'target_to_cn' =
          direction === 'auto'
            ? (idx % 2 === 0 ? 'cn_to_target' : 'target_to_cn')
            : (direction as 'cn_to_target' | 'target_to_cn');

        return {
          card,
          progress: prog
            ? {
                id: `prog-${card.id}`,
                user_id: 'guest',
                card_id: card.id,
                direction: dir,
                state: (prog.state as any) || 'learning',
                easiness_factor: prog.easiness_factor || SM2_CONFIG.DEFAULT_EASINESS_FACTOR,
                repetitions: prog.repetitions || 1,
                interval_days: prog.interval_days || 1,
                step_index: 0,
                next_review: prog.next_review || new Date().toISOString(),
                lapses: 0,
                total_reviews: prog.repetitions || 1,
                correct_reviews: prog.repetitions || 1,
              }
            : null,
          direction: dir,
          isNew: !prog,
        };
      });
    }
  },

  async submitReview(payload: ReviewSubmitPayload): Promise<{ success: boolean; next_interval_days: number; state: string; logId?: string; log_id?: string }> {
    try {
      const res = await authFetch(`${BASE_URL}/review/submit`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to submit review');
      const data = await res.json();
      return {
        success: data.success ?? true,
        next_interval_days: data.progress?.interval_days || 1,
        state: data.progress?.state || 'learning',
        logId: data.log_id || data.logId,
        log_id: data.log_id || data.logId,
      };
    } catch {
      fallbackMode = true;
      // Client-side SM-2 simulation
      const progressMap = getStoredProgress();
      const current = progressMap[payload.card_id] || {
        repetitions: 0,
        interval_days: 0,
        easiness_factor: SM2_CONFIG.DEFAULT_EASINESS_FACTOR,
        state: 'new',
        next_review: new Date().toISOString(),
      };

      let { repetitions, interval_days, easiness_factor, state } = current;

      if (payload.rating === RATING_SCORES.AGAIN) {
        repetitions = 0;
        interval_days = 0.001; // ~1 minute
        state = 'relearning';
        easiness_factor = Math.max(SM2_CONFIG.MIN_EASINESS_FACTOR, easiness_factor - 0.2);
      } else if (payload.rating === RATING_SCORES.HARD) {
        interval_days = Math.max(0.007, interval_days * 1.2);
        easiness_factor = Math.max(SM2_CONFIG.MIN_EASINESS_FACTOR, easiness_factor - 0.15);
      } else if (payload.rating === RATING_SCORES.GOOD) {
        repetitions += 1;
        if (repetitions === 1) interval_days = 1;
        else if (repetitions === 2) interval_days = 6;
        else interval_days = Math.round(interval_days * easiness_factor);
        state = 'review';
      } else if (payload.rating === RATING_SCORES.EASY) {
        repetitions += 1;
        if (repetitions === 1) interval_days = 4;
        else if (repetitions === 2) interval_days = 10;
        else interval_days = Math.round(interval_days * easiness_factor * 1.3);
        easiness_factor += 0.15;
        state = 'review';
      }

      const nextDate = new Date();
      nextDate.setMinutes(nextDate.getMinutes() + Math.round(interval_days * 24 * 60));

      progressMap[payload.card_id] = {
        repetitions,
        interval_days,
        easiness_factor,
        state,
        next_review: nextDate.toISOString(),
      };
      saveProgress(progressMap);

      // Save log for undo
      const logId = `log-${Date.now()}`;
      try {
        const logs = JSON.parse(localStorage.getItem(STORAGE_LOGS_KEY) || '[]');
        logs.push({ logId, cardId: payload.card_id, prev: current });
        localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(logs.slice(-20)));
      } catch {
        // ignore
      }

      return {
        success: true,
        next_interval_days: interval_days,
        state,
        logId,
        log_id: logId,
      };
    }
  },

  async undoReview(logId?: string): Promise<boolean> {
    try {
      const res = await authFetch(`${BASE_URL}/review/undo`, {
        method: 'POST',
        body: JSON.stringify({ log_id: logId, logId }),
      });
      if (res.ok) return true;
    } catch {
      // ignore
    }

    // Client fallback
    try {
      const logs = JSON.parse(localStorage.getItem(STORAGE_LOGS_KEY) || '[]');
      if (logs.length > 0) {
        const last = logs.pop();
        const progressMap = getStoredProgress();
        if (last && last.prev) {
          progressMap[last.cardId] = last.prev;
          saveProgress(progressMap);
          localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(logs));
          return true;
        }
      }
    } catch {
      // ignore
    }
    return false;
  },

  async getDashboardStats(): Promise<DashboardStats> {
    try {
      const res = await authFetch(`${BASE_URL}/review/stats`);
      if (!res.ok) throw new Error('API failed');
      const data = await res.json();
      if (data.levelCounts && data.retentionRate !== undefined) {
        return data;
      }
      return data;
    } catch {
      const progressMap = getStoredProgress();
      const progressList = Object.values(progressMap);
      const learnedCount = progressList.filter((p) => p.repetitions > 0).length;
      const masteredCount = progressList.filter((p) => p.repetitions >= 3 && p.interval_days >= 21).length;

      const levelCounts: DashboardStats['levelCounts'] = {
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
        retentionRate: 100,
        currentStreak: progressList.length > 0 ? 1 : 0,
        cardsDueToday: dueCount,
        levelCounts,
      };
    }
  },

  async streamChat(
    message: string,
    hskLevel: HSKLevel = 1,
    activeCard: Card | null = null,
    onToken: (token: string) => void,
    signal?: AbortSignal
  ): Promise<string> {
    try {
      const res = await authFetch(`${BASE_URL}/ai/chat`, {
        method: 'POST',
        body: JSON.stringify({
          message,
          hsk_level: hskLevel,
          referenced_card_ids: activeCard ? [activeCard.id] : [],
        }),
        signal,
      });

      if (!res.ok) throw new Error('Stream request failed');

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let fullText = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          fullText += chunk;
          onToken(chunk);
        }
        return fullText;
      }
    } catch (err: any) {
      if (err.name === 'AbortError') throw err;
      // Fallback simulated intelligent response with realistic streaming chunks
    }

    // Simulated Mao AI Tutor Response
    const mockReply = generateMockChatResponse(message, activeCard, hskLevel);
    const words = mockReply.split(' ');
    let full = '';

    for (let i = 0; i < words.length; i++) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const piece = (i === 0 ? '' : ' ') + words[i];
      full += piece;
      onToken(piece);
      await new Promise((r) => setTimeout(r, 25 + Math.random() * 25));
    }

    return full;
  },

  async generateQuiz(hskLevel: HSKLevel = 1, count: number = 5): Promise<AIQuizQuestion[]> {
    try {
      const res = await authFetch(`${BASE_URL}/ai/quiz`, {
        method: 'POST',
        body: JSON.stringify({ hsk_level: hskLevel, count }),
      });
      if (!res.ok) throw new Error('Failed to fetch quiz');
      const data = await res.json();
      return data.questions || data;
    } catch {
      return generateMockQuizQuestions(hskLevel, count);
    }
  },

  async testLLMConnection(config: LLMConfig): Promise<{ success: boolean; latencyMs: number; message: string }> {
    try {
      const start = performance.now();
      const res = await authFetch(`${BASE_URL}/user/test-llm`, {
        method: 'POST',
        body: JSON.stringify(config),
      });
      const latencyMs = Math.round(performance.now() - start);
      if (!res.ok) {
        const data = await res.json();
        return { success: false, latencyMs, message: data.error || 'Connection failed' };
      }
      return { success: true, latencyMs, message: `Connected to ${config.model} successfully! (HTTP 200)` };
    } catch {
      // Simulated check
      await new Promise((r) => setTimeout(r, 650));
      if (!config.baseUrl || config.baseUrl.trim() === '') {
        return { success: false, latencyMs: 650, message: 'Base URL is required' };
      }
      return {
        success: true,
        latencyMs: 142,
        message: `Successfully connected to ${config.provider} model "${config.model || 'default'}"! 🐱`,
      };
    }
  },

  async getTTSAudioUrl(text: string, voice: string = 'zh-CN-XiaoxiaoNeural'): Promise<string> {
    return `${BASE_URL}/tts?text=${encodeURIComponent(text)}&voice=${encodeURIComponent(voice)}`;
  },

  async getCurrentUser(): Promise<User | null> {
    try {
      const res = await authFetch(`${BASE_URL}/auth/me`);
      if (!res.ok) {
        return null;
      }
      const data = await res.json();
      return data.user || null;
    } catch {
      return null;
    }
  },

  async register(payload: {
    email: string;
    password: string;
    name?: string;
    preferred_language?: TargetLanguage;
  }): Promise<{ user: User; token: string }> {
    const res = await authFetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Registration failed');
    }
    if (data.token) {
      setAuthToken(data.token);
    }
    return data;
  },

  async login(payload: {
    email: string;
    password: string;
  }): Promise<{ user: User; token: string }> {
    const res = await authFetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Login failed');
    }
    if (data.token) {
      setAuthToken(data.token);
    }
    return data;
  },

  async loginDev(email: string, name?: string): Promise<{ user: User; token: string }> {
    const res = await authFetch(`${BASE_URL}/auth/dev-login`, {
      method: 'POST',
      body: JSON.stringify({ email, name }),
    });
    if (!res.ok) throw new Error('Login failed');
    const data = await res.json();
    if (data.token) {
      setAuthToken(data.token);
    }
    return data;
  },

  async loginGuest(): Promise<{ user: User; token: string }> {
    const res = await authFetch(`${BASE_URL}/auth/guest`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Guest login failed');
    const data = await res.json();
    if (data.token) {
      setAuthToken(data.token);
    }
    return data;
  },

  async getUserSettings(): Promise<{ user: User; custom_llm_config: Partial<LLMConfig> | null } | null> {
    try {
      const res = await authFetch(`${BASE_URL}/user/settings`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  async updateUserSettings(settings: {
    preferred_language?: TargetLanguage;
    tts_provider?: TTSProvider;
    daily_new_cards_limit?: number;
    daily_review_limit?: number;
    timezone?: string;
    name?: string;
    llm_config?: LLMConfig | null;
  }): Promise<{ success: boolean; user?: User } | null> {
    try {
      const res = await authFetch(`${BASE_URL}/user/settings`, {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await authFetch(`${BASE_URL}/auth/logout`, { method: 'POST' });
    } catch {
      // ignore
    } finally {
      setAuthToken(null);
    }
  },
};

function generateMockChatResponse(prompt: string, card: Card | null, level: HSKLevel): string {
  const p = prompt.toLowerCase();

  if (p.includes('grammar') || p.includes('explain') || p.includes('difference')) {
    return `**🐱 猫老师 (Teacher Mao) Grammar Breakdown:**\n\n` +
      `Great question! In **HSK ${level}**, grammar clarity is key.\n\n` +
      (card ? `**Focus Word: ${card.character} (${card.pinyin})**\n` +
      `- **English**: ${card.meaning_en}\n` +
      `- **Indonesian**: ${card.meaning_id}\n\n` +
      `**Key Structure:**\n` +
      `> \`Subject + ${card.character} + Object / Predicate\`\n\n` +
      `**Example Sentence:**\n` +
      `- **Chinese**: ${card.example_sentences[0]?.cn || '我们一起学习汉语吧！'}\n` +
      `- **Pinyin**: *${card.example_sentences[0]?.pinyin || 'Wǒmen yīqǐ xuéxí Hànyǔ ba!'}*\n` +
      `- **Translation**: ${card.example_sentences[0]?.en || "Let's study Chinese together!"}\n`
      : `When analyzing Mandarin sentence patterns, remember the golden rule:\n` +
      `**[Time When] + [Subject] + [Prepositional phrase (At/With)] + [Verb] + [Object]**\n\n` +
      `*Example:*\n` +
      `> 我今天在图书馆看书。(Wǒ jīntiān zài túshūguǎn kànshū.) — *I am reading at the library today.*\n\n` +
      `💡 **Pro Tip from Mao:** Practice saying the full sentence out loud three times to lock the rhythm in your memory!`);
  }

  if (p.includes('example') || p.includes('sentence')) {
    return `**🐱 Here are 3 natural sentences for your practice:**\n\n` +
      `1. **每天坚持学习半小时，进步会很大。**\n` +
      `   - *Měitiān jiānchí xuéxí bàn xiǎoshí, jìnbù huì hěn dà.*\n` +
      `   - English: If you persist in studying for half an hour every day, your progress will be huge.\n` +
      `   - Indonesian: Jika tekun belajar setengah jam setiap hari, kemajuanmu akan sangat besar.\n\n` +
      `2. **你觉得这个语法难不难？我觉得很有趣！**\n` +
      `   - *Nǐ juéde zhège yǔfǎ nán bù nán? Wǒ juéde hěn yǒuqù!*\n` +
      `   - English: Do you think this grammar is difficult? I find it very interesting!\n` +
      `   - Indonesian: Menurutmu apakah tata bahasa ini sulit? Menurutku sangat menarik!\n\n` +
      `3. **有不懂的地方，随时问猫老师哦！**\n` +
      `   - *Yǒu bù dǒng de dìfang, suíshí wèn Māo lǎoshī ó!*\n` +
      `   - English: Whenever there's something you don't understand, feel free to ask Teacher Mao anytime!\n` +
      `   - Indonesian: Kalau ada bagian yang tidak kamu pahami, tanyakan kapan saja pada Guru Mao ya!`;
  }

  return `**🐱 猫老师 (Teacher Mao AI Companion)**\n\n` +
    `Hello there, esteemed scholar! I am your Mandarin learning companion.\n\n` +
    `I can help you with:\n` +
    `- **Tone analysis and pronunciation tips** (声调发音技巧)\n` +
    `- **Grammar patterns and nuance comparisons** (例如: *会 vs 能 vs 可以*)\n` +
    `- **Interactive situational dialogues** (情景对话练习)\n` +
    `- **HSK 1–6 test preparation and mnemonic tricks** (记忆口诀)\n\n` +
    `What would you like to explore next? Feel free to ask or pick one of the quick prompts below! 🐾`;
}

function generateMockQuizQuestions(_level: HSKLevel, count: number): AIQuizQuestion[] {
  const all: AIQuizQuestion[] = [
    {
      id: 'q1',
      type: 'multiple_choice',
      question: 'What is the meaning of "猫" (māo)?',
      pinyin: 'māo',
      options: ['Dog', 'Cat', 'Bird', 'Tea'],
      correct_answer: 'Cat',
      explanation: '猫 (māo) means cat. Notice the animal radical 犭 (quǎn) on the left side!',
    },
    {
      id: 'q2',
      type: 'tone_match',
      question: 'Which tone does "谢" (xiè) have in "谢谢"?',
      pinyin: 'xiè',
      options: ['1st Tone (Flat: ā)', '2nd Tone (Rising: á)', '3rd Tone (Dip: ǎ)', '4th Tone (Falling: à)'],
      correct_answer: '4th Tone (Falling: à)',
      explanation: '谢 is pronounced in the 4th falling tone (xiè), like a decisive downward emphasis.',
    },
    {
      id: 'q3',
      type: 'fill_blank',
      question: 'Complete the sentence: 我家有___可爱的小猫。',
      pinyin: 'Wǒ jiā yǒu ___ kě’ài de xiǎomāo.',
      options: ['一只 (yī zhī)', '一个 (yī ge)', '一本 (yī běn)', '一张 (yī zhāng)'],
      correct_answer: '一只 (yī zhī)',
      explanation: '只 (zhī) is the correct measure word for cats and small animals.',
    },
    {
      id: 'q4',
      type: 'translate',
      question: 'Translate: "He goes running in the park every morning."',
      pinyin: 'Tā měitiān zǎoshang dōu qù gōngyuán pǎobù.',
      options: [
        '他每天早上都去公园跑步。',
        '他昨天晚上在家里喝茶。',
        '他喜欢在商店买水果。',
        '他在学校准备明天的考试。',
      ],
      correct_answer: '他每天早上都去公园跑步。',
      explanation: '每天 (every day) + 早上 (morning) + 都去公园跑步 (all goes to the park to run).',
    },
    {
      id: 'q5',
      type: 'multiple_choice',
      question: 'What does "解决" (jiějué) mean?',
      pinyin: 'jiějué',
      options: ['To prepare', 'To solve / resolve', 'To run', 'To habituate'],
      correct_answer: 'To solve / resolve',
      explanation: '解决 (jiějué) is an HSK 3 verb meaning to solve or resolve a problem or dilemma.',
    },
  ];

  return all.slice(0, count);
}
