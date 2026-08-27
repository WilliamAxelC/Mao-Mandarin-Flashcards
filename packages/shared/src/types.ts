import { HSKLevel, SRSState, TargetLanguage, TTSProvider } from './constants';

export interface ExampleSentence {
  cn: string;
  pinyin: string;
  en: string;
  id: string;
}

export interface GrammarNote {
  title: string;
  structure: string;
  explanation_en: string;
  explanation_id: string;
  examples?: ExampleSentence[];
}

export interface Card {
  id: number;
  hsk_level: HSKLevel;
  character: string;
  pinyin: string;
  pinyin_clean: string;
  meaning_en: string;
  meaning_id: string;
  category?: string | null;
  example_sentences: ExampleSentence[];
  grammar_notes: GrammarNote[];
  created_at: string;
}

export interface User {
  id: string;
  email: string;
  name?: string | null;
  avatar_url?: string | null;
  oauth_provider: string;
  oauth_id: string;
  preferred_language: TargetLanguage;
  tts_provider: TTSProvider;
  daily_new_cards_limit: number;
  daily_review_limit: number;
  timezone: string;
  has_custom_llm: boolean;
  created_at: string;
  updated_at: string;
}

export interface LLMConfig {
  provider: 'openai' | 'mistral' | 'ollama' | 'custom';
  baseUrl: string;
  apiKey?: string;
  model: string;
}

export interface UserCardProgress {
  id: string;
  user_id: string;
  card_id: number;
  direction: 'cn_to_target' | 'target_to_cn';
  state: SRSState;
  easiness_factor: number;
  repetitions: number;
  interval_days: number;
  step_index: number;
  next_review: string;
  last_reviewed?: string | null;
  lapses: number;
  total_reviews: number;
  correct_reviews: number;
  card?: Card;
}

export interface ReviewLog {
  id: string;
  user_id: string;
  card_id: number;
  direction: 'cn_to_target' | 'target_to_cn';
  rating: number;
  review_duration_ms?: number | null;
  state_before: SRSState;
  state_after: SRSState;
  interval_before: number;
  interval_after: number;
  easiness_factor_before: number;
  easiness_factor_after: number;
  reviewed_at: string;
}

export interface ReviewQueueItem {
  card: Card;
  progress?: UserCardProgress | null;
  direction: 'cn_to_target' | 'target_to_cn';
  isNew: boolean;
}

export interface ReviewSubmitPayload {
  card_id: number;
  direction: 'cn_to_target' | 'target_to_cn';
  rating: number; // 0 (Again), 2 (Hard), 4 (Good), 5 (Easy)
  review_duration_ms?: number;
}

export interface AIChatSession {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface AIChatMessage {
  id: string;
  session_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  referenced_card_ids?: number[] | null;
  created_at: string;
}

export interface AIQuizQuestion {
  id: string;
  type: 'multiple_choice' | 'fill_blank' | 'tone_match' | 'translate';
  question: string;
  pinyin?: string;
  options?: string[];
  correct_answer: string;
  explanation: string;
  card_id?: number;
}

export interface DashboardStats {
  totalLearned: number;
  totalMastered: number;
  retentionRate: number;
  currentStreak: number;
  cardsDueToday: number;
  levelCounts: Record<HSKLevel, { total: number; learned: number; mastered: number }>;
}

export interface VocabWordItem {
  card: Card;
  progress: UserCardProgress | null;
  status: 'new' | 'learning' | 'review' | 'mastered';
  dueInMs: number | null;
  isDue: boolean;
}

export interface VocabDirectoryResponse {
  words: VocabWordItem[];
  total: number;
  counts: {
    total: number;
    mastered: number;
    review: number;
    learning: number;
    new: number;
  };
  page: number;
  limit: number;
  totalPages: number;
}

