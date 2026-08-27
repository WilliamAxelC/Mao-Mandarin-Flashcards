import { SM2_CONFIG, RATING_SCORES, type SRSState } from '@mao/shared';

export interface CurrentSRSState {
  state: SRSState;
  easiness_factor: number;
  repetitions: number;
  interval_days: number;
  step_index: number;
  lapses: number;
  total_reviews: number;
  correct_reviews: number;
}

export interface NextSRSState {
  state: SRSState;
  easiness_factor: number;
  repetitions: number;
  interval_days: number;
  step_index: number;
  next_review: Date;
  last_reviewed: Date;
  lapses: number;
  total_reviews: number;
  correct_reviews: number;
}

/**
 * Calculate the next SM-2 state based on current progress and user rating.
 */
export function calculateNextSRS(
  current: CurrentSRSState,
  rating: number,
  now: Date = new Date()
): NextSRSState {
  const {
    DEFAULT_EASINESS_FACTOR,
    MIN_EASINESS_FACTOR,
    MAX_EASINESS_FACTOR,
    LEARNING_STEPS_MINUTES,
    GRADUATING_INTERVAL_DAYS,
    EASY_BONUS_INTERVAL_DAYS,
    EASY_BONUS_FACTOR,
  } = SM2_CONFIG;

  let ef = current.easiness_factor || DEFAULT_EASINESS_FACTOR;
  let state = current.state || 'new';
  let reps = current.repetitions || 0;
  let interval = current.interval_days || 0;
  let stepIndex = current.step_index || 0;
  let lapses = current.lapses || 0;
  const totalReviews = (current.total_reviews || 0) + 1;
  const isCorrect = rating >= RATING_SCORES.HARD; // Hard, Good, Easy count as correct attempt
  const correctReviews = (current.correct_reviews || 0) + (isCorrect ? 1 : 0);

  let nextReviewDate = new Date(now.getTime());

  // Intra-day helper (add minutes)
  const addMinutes = (mins: number) => new Date(now.getTime() + mins * 60 * 1000);
  // Interval helper (add days)
  const addDays = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  if (state === 'new' || state === 'learning') {
    if (rating === RATING_SCORES.AGAIN) {
      // Failed in learning: reset to step 0
      state = 'learning';
      stepIndex = 0;
      interval = 0;
      reps = 0;
      nextReviewDate = addMinutes(LEARNING_STEPS_MINUTES[0]); // 1 min
    } else if (rating === RATING_SCORES.HARD) {
      // Hard in learning: repeat current step with slight delay
      state = 'learning';
      interval = 0;
      const delay = stepIndex === 0 ? 5 : LEARNING_STEPS_MINUTES[stepIndex];
      nextReviewDate = addMinutes(delay);
    } else if (rating === RATING_SCORES.GOOD) {
      // Good in learning: advance step or graduate
      if (stepIndex < LEARNING_STEPS_MINUTES.length - 1) {
        state = 'learning';
        stepIndex += 1;
        interval = 0;
        nextReviewDate = addMinutes(LEARNING_STEPS_MINUTES[stepIndex]); // 10 min
      } else {
        // Graduate
        state = 'review';
        stepIndex = 0;
        reps = 1;
        interval = GRADUATING_INTERVAL_DAYS; // 1 day
        nextReviewDate = addDays(interval);
      }
    } else if (rating === RATING_SCORES.EASY) {
      // Easy on new/learning: immediate graduation with easy bonus
      state = 'review';
      stepIndex = 0;
      reps = 1;
      interval = EASY_BONUS_INTERVAL_DAYS; // 3 days
      ef = Math.min(MAX_EASINESS_FACTOR, ef + 0.15);
      nextReviewDate = addDays(interval);
    }
  } else if (state === 'review') {
    if (rating === RATING_SCORES.AGAIN) {
      // Lapse: move to relearning
      state = 'relearning';
      lapses += 1;
      reps = 0;
      stepIndex = 0;
      interval = 0;
      ef = Math.max(MIN_EASINESS_FACTOR, ef - 0.20);
      nextReviewDate = addMinutes(LEARNING_STEPS_MINUTES[0]); // 1 min
    } else if (rating === RATING_SCORES.HARD) {
      // Hard: slight interval increase, decrease EF
      state = 'review';
      reps += 1;
      interval = Math.max(1, Math.round((interval || 1) * 1.2));
      ef = Math.max(MIN_EASINESS_FACTOR, ef - 0.15);
      nextReviewDate = addDays(interval);
    } else if (rating === RATING_SCORES.GOOD) {
      // Good: standard SM-2 progression
      state = 'review';
      reps += 1;
      if (reps === 1) {
        interval = 1;
      } else if (reps === 2) {
        interval = 6;
      } else {
        interval = Math.max(1, Math.round(interval * ef));
      }
      // Standard SM-2 EF update formula
      const efDelta = 0.1 - (5 - rating) * (0.08 + (5 - rating) * 0.02);
      ef = Math.min(MAX_EASINESS_FACTOR, Math.max(MIN_EASINESS_FACTOR, ef + efDelta));
      nextReviewDate = addDays(interval);
    } else if (rating === RATING_SCORES.EASY) {
      // Easy: boosted interval, increase EF
      state = 'review';
      reps += 1;
      if (reps === 1) {
        interval = Math.round(1 * EASY_BONUS_FACTOR);
      } else if (reps === 2) {
        interval = Math.round(6 * EASY_BONUS_FACTOR);
      } else {
        interval = Math.max(1, Math.round(interval * ef * EASY_BONUS_FACTOR));
      }
      ef = Math.min(MAX_EASINESS_FACTOR, ef + 0.15);
      nextReviewDate = addDays(interval);
    }
  } else if (state === 'relearning') {
    if (rating === RATING_SCORES.AGAIN) {
      state = 'relearning';
      stepIndex = 0;
      interval = 0;
      nextReviewDate = addMinutes(LEARNING_STEPS_MINUTES[0]); // 1 min
    } else if (rating === RATING_SCORES.HARD) {
      state = 'relearning';
      nextReviewDate = addMinutes(5);
    } else if (rating === RATING_SCORES.GOOD) {
      if (stepIndex < LEARNING_STEPS_MINUTES.length - 1) {
        state = 'relearning';
        stepIndex += 1;
        nextReviewDate = addMinutes(LEARNING_STEPS_MINUTES[stepIndex]); // 10 min
      } else {
        // Regraduate to review
        state = 'review';
        stepIndex = 0;
        reps = 1;
        interval = 1;
        nextReviewDate = addDays(interval);
      }
    } else if (rating === RATING_SCORES.EASY) {
      state = 'review';
      stepIndex = 0;
      reps = 1;
      interval = 2;
      nextReviewDate = addDays(interval);
    }
  }

  // Ensure EF is rounded to 2 decimal places and bounded
  ef = Math.round(Math.min(MAX_EASINESS_FACTOR, Math.max(MIN_EASINESS_FACTOR, ef)) * 100) / 100;

  return {
    state,
    easiness_factor: ef,
    repetitions: reps,
    interval_days: interval,
    step_index: stepIndex,
    next_review: nextReviewDate,
    last_reviewed: now,
    lapses,
    total_reviews: totalReviews,
    correct_reviews: correctReviews,
  };
}
