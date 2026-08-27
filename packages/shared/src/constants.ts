export const HSK_LEVELS = [1, 2, 3, 4, 5, 6] as const;
export type HSKLevel = typeof HSK_LEVELS[number];

export const CARD_DIRECTIONS = ['cn_to_target', 'target_to_cn', 'auto'] as const;
export type CardDirection = typeof CARD_DIRECTIONS[number];

export const SRS_STATES = ['new', 'learning', 'review', 'relearning'] as const;
export type SRSState = typeof SRS_STATES[number];

export const TARGET_LANGUAGES = ['en', 'id'] as const;
export type TargetLanguage = typeof TARGET_LANGUAGES[number];

export const TTS_PROVIDERS = ['web_speech', 'edge_tts'] as const;
export type TTSProvider = typeof TTS_PROVIDERS[number];

// SM-2 Spaced Repetition Parameters
export const SM2_CONFIG = {
  DEFAULT_EASINESS_FACTOR: 2.5,
  MIN_EASINESS_FACTOR: 1.3,
  MAX_EASINESS_FACTOR: 3.0,
  LEARNING_STEPS_MINUTES: [1, 10], // Intra-day learning steps
  GRADUATING_INTERVAL_DAYS: 1,     // Good rating on last learning step
  EASY_BONUS_INTERVAL_DAYS: 3,     // Easy rating on new/learning card
  EASY_BONUS_FACTOR: 1.3,          // Multiplier for Easy rating in review state
} as const;

export const RATING_SCORES = {
  AGAIN: 0,
  HARD: 2,
  GOOD: 4,
  EASY: 5,
} as const;
export type RatingScore = typeof RATING_SCORES[keyof typeof RATING_SCORES];

export const HANZI_SIZES = ['standard', 'large', 'huge'] as const;
export type HanziSize = typeof HANZI_SIZES[number];

