import { describe, it, expect } from 'bun:test';
import { calculateNextSRS, type CurrentSRSState } from '../src/services/srs';
import { RATING_SCORES, SM2_CONFIG } from '@mao/shared';

describe('SM-2 SRS Algorithm with Intra-day Learning Steps', () => {
  it('should handle initial AGAIN (0) on new card: resets to learning step 0 (1 min)', () => {
    const initial: CurrentSRSState = {
      state: 'new',
      easiness_factor: 2.5,
      repetitions: 0,
      interval_days: 0,
      step_index: 0,
      lapses: 0,
      total_reviews: 0,
      correct_reviews: 0,
    };

    const now = new Date('2026-08-26T12:00:00Z');
    const result = calculateNextSRS(initial, RATING_SCORES.AGAIN, now);

    expect(result.state).toBe('learning');
    expect(result.step_index).toBe(0);
    expect(result.interval_days).toBe(0);
    expect(result.repetitions).toBe(0);
    expect(result.total_reviews).toBe(1);
    expect(result.correct_reviews).toBe(0);
    // 1 minute later
    expect(result.next_review.getTime()).toBe(now.getTime() + 1 * 60 * 1000);
  });

  it('should advance to learning step 1 (10 min) on GOOD (4) at step 0', () => {
    const learningStep0: CurrentSRSState = {
      state: 'learning',
      easiness_factor: 2.5,
      repetitions: 0,
      interval_days: 0,
      step_index: 0,
      lapses: 0,
      total_reviews: 1,
      correct_reviews: 1,
    };

    const now = new Date('2026-08-26T12:01:00Z');
    const result = calculateNextSRS(learningStep0, RATING_SCORES.GOOD, now);

    expect(result.state).toBe('learning');
    expect(result.step_index).toBe(1);
    expect(result.interval_days).toBe(0);
    // 10 minutes later
    expect(result.next_review.getTime()).toBe(now.getTime() + 10 * 60 * 1000);
  });

  it('should graduate to review state (1 day interval) on GOOD (4) at final learning step 1', () => {
    const learningStep1: CurrentSRSState = {
      state: 'learning',
      easiness_factor: 2.5,
      repetitions: 0,
      interval_days: 0,
      step_index: 1,
      lapses: 0,
      total_reviews: 2,
      correct_reviews: 2,
    };

    const now = new Date('2026-08-26T12:11:00Z');
    const result = calculateNextSRS(learningStep1, RATING_SCORES.GOOD, now);

    expect(result.state).toBe('review');
    expect(result.repetitions).toBe(1);
    expect(result.interval_days).toBe(SM2_CONFIG.GRADUATING_INTERVAL_DAYS); // 1 day
    expect(result.next_review.getTime()).toBe(now.getTime() + 24 * 60 * 60 * 1000);
  });

  it('should immediately graduate with EASY BONUS on EASY (5) on a new/learning card', () => {
    const newCard: CurrentSRSState = {
      state: 'new',
      easiness_factor: 2.5,
      repetitions: 0,
      interval_days: 0,
      step_index: 0,
      lapses: 0,
      total_reviews: 0,
      correct_reviews: 0,
    };

    const now = new Date('2026-08-26T12:00:00Z');
    const result = calculateNextSRS(newCard, RATING_SCORES.EASY, now);

    expect(result.state).toBe('review');
    expect(result.repetitions).toBe(1);
    expect(result.interval_days).toBe(SM2_CONFIG.EASY_BONUS_INTERVAL_DAYS); // 3 days
    expect(result.easiness_factor).toBe(2.65);
    expect(result.next_review.getTime()).toBe(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  });

  it('should handle lapse (AGAIN 0) during review: transition to relearning and reduce EF', () => {
    const reviewCard: CurrentSRSState = {
      state: 'review',
      easiness_factor: 2.5,
      repetitions: 3,
      interval_days: 15,
      step_index: 0,
      lapses: 0,
      total_reviews: 5,
      correct_reviews: 5,
    };

    const now = new Date('2026-08-26T12:00:00Z');
    const result = calculateNextSRS(reviewCard, RATING_SCORES.AGAIN, now);

    expect(result.state).toBe('relearning');
    expect(result.lapses).toBe(1);
    expect(result.repetitions).toBe(0);
    expect(result.interval_days).toBe(0);
    expect(result.easiness_factor).toBe(2.3); // 2.5 - 0.20
    expect(result.next_review.getTime()).toBe(now.getTime() + 1 * 60 * 1000);
  });

  it('should scale interval and update EF on consecutive GOOD (4) ratings during review', () => {
    const reviewCardReps1: CurrentSRSState = {
      state: 'review',
      easiness_factor: 2.5,
      repetitions: 1,
      interval_days: 1,
      step_index: 0,
      lapses: 0,
      total_reviews: 3,
      correct_reviews: 3,
    };

    const now = new Date('2026-08-26T12:00:00Z');
    const result1 = calculateNextSRS(reviewCardReps1, RATING_SCORES.GOOD, now);

    expect(result1.state).toBe('review');
    expect(result1.repetitions).toBe(2);
    expect(result1.interval_days).toBe(6); // Second rep gives 6 days
    expect(result1.easiness_factor).toBe(2.5);

    // Third rep
    const result2 = calculateNextSRS(
      {
        state: 'review',
        easiness_factor: result1.easiness_factor,
        repetitions: result1.repetitions,
        interval_days: result1.interval_days,
        step_index: 0,
        lapses: 0,
        total_reviews: result1.total_reviews,
        correct_reviews: result1.correct_reviews,
      },
      RATING_SCORES.GOOD,
      now
    );

    expect(result2.repetitions).toBe(3);
    expect(result2.interval_days).toBe(Math.round(6 * 2.5)); // 15 days
  });

  it('should bound EF within MIN (1.3) and MAX (3.0)', () => {
    const lowEFCard: CurrentSRSState = {
      state: 'review',
      easiness_factor: 1.35,
      repetitions: 1,
      interval_days: 1,
      step_index: 0,
      lapses: 2,
      total_reviews: 5,
      correct_reviews: 3,
    };

    const now = new Date();
    const resultLow = calculateNextSRS(lowEFCard, RATING_SCORES.AGAIN, now);
    expect(resultLow.easiness_factor).toBe(SM2_CONFIG.MIN_EASINESS_FACTOR); // Clamped at 1.3

    const highEFCard: CurrentSRSState = {
      state: 'review',
      easiness_factor: 2.95,
      repetitions: 5,
      interval_days: 30,
      step_index: 0,
      lapses: 0,
      total_reviews: 6,
      correct_reviews: 6,
    };

    const resultHigh = calculateNextSRS(highEFCard, RATING_SCORES.EASY, now);
    expect(resultHigh.easiness_factor).toBe(SM2_CONFIG.MAX_EASINESS_FACTOR); // Clamped at 3.0
  });
});
