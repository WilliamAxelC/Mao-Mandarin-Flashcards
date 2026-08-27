import React, { useState, useEffect, useCallback, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Card, CardDirection, HSKLevel, RatingScore, RATING_SCORES, ReviewQueueItem } from '@mao/shared';
import { FlashCard } from './FlashCard';
import { MaoMascot } from './MaoMascot';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { useAudio } from '../hooks/useAudio';
import {
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Brain,
  MessageSquare,
  Repeat,
  Flame,
  Award,
} from 'lucide-react';

interface ReviewSessionProps {
  hskLevel: HSKLevel;
  direction: CardDirection;
  onNavigateToQuiz?: () => void;
  onNavigateToChat?: (card?: Card) => void;
}

interface ReviewHistoryStep {
  item: ReviewQueueItem;
  index: number;
  logId?: string;
  rating: RatingScore;
}

export const ReviewSession: React.FC<ReviewSessionProps> = ({
  hskLevel,
  direction,
  onNavigateToQuiz,
  onNavigateToChat,
}) => {
  const { addXP, showToast, settings, refreshUser } = useApp();
  const { play } = useAudio();

  const [queue, setQueue] = useState<ReviewQueueItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const isSubmittingRef = useRef<boolean>(false);
  const [sessionCompleted, setSessionCompleted] = useState<boolean>(false);
  const [sessionStats, setSessionStats] = useState({
    reviewedCount: 0,
    correctCount: 0,
    xpGained: 0,
    startTime: Date.now(),
  });

  const [history, setHistory] = useState<ReviewHistoryStep[]>([]);
  const cardStartTimeRef = useRef<number>(Date.now());

  // Load queue on level/direction change
  const loadQueue = useCallback(async () => {
    setLoading(true);
    setSessionCompleted(false);
    setCurrentIndex(0);
    setIsFlipped(false);
    isSubmittingRef.current = false;
    setIsSubmitting(false);
    setHistory([]);
    setSessionStats({
      reviewedCount: 0,
      correctCount: 0,
      xpGained: 0,
      startTime: Date.now(),
    });
    try {
      const items = await api.getReviewQueue(hskLevel, direction);
      setQueue(items);
    } catch {
      showToast('Failed to load review deck', 'error');
    } finally {
      setLoading(false);
      cardStartTimeRef.current = Date.now();
    }
  }, [hskLevel, direction]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const currentItem = queue[currentIndex];

  // Auto-play audio on reveal if enabled
  useEffect(() => {
    if (isFlipped && settings.autoPlayAudio && currentItem?.card) {
      play(currentItem.card.character);
    }
  }, [isFlipped, settings.autoPlayAudio, currentItem, play]);

  // Handle Confetti on session completion
  const triggerCelebrationConfetti = useCallback(() => {
    try {
      const count = 200;
      const defaults = { origin: { y: 0.7 } };

      function fire(particleRatio: number, opts: confetti.Options) {
        confetti({
          ...defaults,
          ...opts,
          particleCount: Math.floor(count * particleRatio),
        });
      }

      fire(0.25, {
        spread: 26,
        startVelocity: 55,
      });
      fire(0.2, {
        spread: 60,
      });
      fire(0.35, {
        spread: 100,
        decay: 0.91,
        scalar: 0.8,
      });
      fire(0.1, {
        spread: 120,
        startVelocity: 25,
        decay: 0.92,
        scalar: 1.2,
      });
      fire(0.1, {
        spread: 120,
        startVelocity: 45,
      });
    } catch {
      // ignore
    }
  }, []);

  // Handle rating submission with strict lock to eliminate double serving
  const handleRating = async (rating: RatingScore) => {
    if (!currentItem || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    const duration = Date.now() - cardStartTimeRef.current;
    const isCorrect = rating >= RATING_SCORES.GOOD;
    const xpEarned = isCorrect ? 15 : 5;
    addXP(xpEarned);

    try {
      const result = await api.submitReview({
        card_id: currentItem.card.id,
        direction: currentItem.direction,
        rating,
        review_duration_ms: duration,
      });

      // Save to undo history
      setHistory(prev => [
        ...prev,
        {
          item: currentItem,
          index: currentIndex,
          logId: result.logId || result.log_id,
          rating,
        },
      ]);

      // Update session statistics
      setSessionStats(prev => ({
        ...prev,
        reviewedCount: prev.reviewedCount + 1,
        correctCount: prev.correctCount + (isCorrect ? 1 : 0),
        xpGained: prev.xpGained + xpEarned,
      }));

      // Re-queue card if failed (Again - rating 0) so scholar masters it in this session
      let nextQueueLength = queue.length;
      if (rating === RATING_SCORES.AGAIN) {
        setQueue(prev => {
          const updated = [...prev, { ...currentItem, isNew: false }];
          nextQueueLength = updated.length;
          return updated;
        });
      }

      // Next card or complete
      if (currentIndex + 1 < (rating === RATING_SCORES.AGAIN ? nextQueueLength : queue.length)) {
        setIsTransitioning(true);
        setTimeout(() => {
          setCurrentIndex(prev => prev + 1);
          setIsFlipped(false);
          setIsTransitioning(false);
          cardStartTimeRef.current = Date.now();
        }, 120);
      } else {
        setSessionCompleted(true);
        triggerCelebrationConfetti();
        refreshUser();
      }
    } catch {
      showToast('Error submitting review', 'error');
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  // Undo action
  const handleUndo = async () => {
    if (history.length === 0 || isSubmittingRef.current) {
      if (history.length === 0) showToast('No actions to undo', 'warning');
      return;
    }
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    const lastStep = history[history.length - 1];
    try {
      await api.undoReview(lastStep.logId);
      const isCorrect = lastStep.rating >= RATING_SCORES.GOOD;
      const xpToSubtract = isCorrect ? 15 : 5;

      setHistory(prev => prev.slice(0, -1));
      setSessionStats(prev => ({
        ...prev,
        reviewedCount: Math.max(0, prev.reviewedCount - 1),
        correctCount: Math.max(0, prev.correctCount - (isCorrect ? 1 : 0)),
        xpGained: Math.max(0, prev.xpGained - xpToSubtract),
      }));

      // If last rating was AGAIN, remove the duplicate appended card from the tail of queue
      if (lastStep.rating === RATING_SCORES.AGAIN) {
        setQueue(prev => {
          const next = [...prev];
          const lastIdx = next.map(q => q.card.id).lastIndexOf(lastStep.item.card.id);
          if (lastIdx > lastStep.index) {
            next.splice(lastIdx, 1);
          }
          return next;
        });
      }

      setCurrentIndex(lastStep.index);
      setIsFlipped(true); // Return to flipped state
      setSessionCompleted(false);
      cardStartTimeRef.current = Date.now();
      showToast('Review undone! 🐾', 'info');
      refreshUser();
    } catch {
      showToast('Failed to undo review', 'error');
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  // Hotkeys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore when typing in inputs/textareas
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      if (isSubmittingRef.current) {
        return;
      }

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        setIsFlipped(prev => !prev);
      } else if (e.key === 'z' || (e.ctrlKey && e.key === 'z')) {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'r' && currentItem?.card) {
        e.preventDefault();
        play(currentItem.card.character);
      } else if (isFlipped) {
        if (e.key === '1') {
          e.preventDefault();
          handleRating(RATING_SCORES.AGAIN);
        } else if (e.key === '2') {
          e.preventDefault();
          handleRating(RATING_SCORES.HARD);
        } else if (e.key === '3') {
          e.preventDefault();
          handleRating(RATING_SCORES.GOOD);
        } else if (e.key === '4') {
          e.preventDefault();
          handleRating(RATING_SCORES.EASY);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFlipped, currentItem, history]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <MaoMascot mood="studying" size="lg" message="Loading your flashcard deck..." />
      </div>
    );
  }

  // Session Completed State
  if (sessionCompleted || queue.length === 0) {
    const accuracy =
      sessionStats.reviewedCount > 0
        ? Math.round((sessionStats.correctCount / sessionStats.reviewedCount) * 100)
        : 100;

    return (
      <div className="max-w-xl mx-auto py-6 sm:py-8 px-3 sm:px-4 animate-fadeIn">
        <div className="temple-card rounded-3xl p-6 sm:p-8 text-center space-y-6">
          <div className="flex justify-center">
            <MaoMascot mood="celebrating" size="xl" message="太棒了！ Deck Scroll Complete!" />
          </div>

          <div className="space-y-1">
            <div className="inline-block seal-stamp text-xs px-2.5 py-0.5 mb-2">
              功德圆满 · Scroll Mastered
            </div>
            <h2 className="text-2xl sm:text-3xl font-black font-chinese text-temple-paper-950 dark:text-temple-night-50">
              Sanctuary Study Complete!
            </h2>
            <p className="text-temple-paper-600 dark:text-temple-night-400 text-xs sm:text-sm font-serif">
              You reviewed all due cards in HSK {hskLevel}. Your character retention is deepening! 📜✨
            </p>
          </div>

          {/* Session Summary Grid */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 p-3.5 sm:p-4 rounded-2xl bg-temple-paper-50 dark:bg-temple-night-800 border border-temple-gold-500/30 dark:border-temple-gold-500/20">
            <div className="space-y-1">
              <div className="text-[11px] sm:text-xs font-semibold text-temple-paper-500 dark:text-temple-night-400 flex items-center justify-center gap-1 font-chinese">
                <CheckCircle2 size={13} className="text-temple-jade-500" />
                <span>Reviewed</span>
              </div>
              <div className="text-xl sm:text-2xl font-bold text-temple-paper-950 dark:text-temple-night-50">
                {sessionStats.reviewedCount || queue.length}
              </div>
            </div>

            <div className="space-y-1 border-x border-temple-paper-200 dark:border-temple-night-700">
              <div className="text-[11px] sm:text-xs font-semibold text-temple-paper-500 dark:text-temple-night-400 flex items-center justify-center gap-1 font-chinese">
                <Award size={13} className="text-temple-gold-500" />
                <span>Accuracy</span>
              </div>
              <div className="text-xl sm:text-2xl font-bold text-temple-gold-700 dark:text-temple-gold-400">
                {accuracy}%
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] sm:text-xs font-semibold text-temple-paper-500 dark:text-temple-night-400 flex items-center justify-center gap-1 font-chinese">
                <Flame size={13} className="text-temple-red-500" />
                <span>XP Gained</span>
              </div>
              <div className="text-xl sm:text-2xl font-bold text-temple-red-600 dark:text-temple-red-400">
                +{sessionStats.xpGained || 75}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3 pt-2">
            <button
              onClick={loadQueue}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-temple-paper-100 hover:bg-temple-paper-200 dark:bg-temple-night-800 dark:hover:bg-temple-night-700 text-temple-paper-900 dark:text-temple-night-100 font-semibold text-xs sm:text-sm border border-temple-paper-200 dark:border-temple-night-700 flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <Repeat size={16} />
              <span>Review Again</span>
            </button>

            {onNavigateToQuiz && (
              <button
                onClick={onNavigateToQuiz}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-temple-jade-600 to-temple-jade-700 hover:from-temple-jade-700 hover:to-temple-jade-800 text-white font-semibold text-xs sm:text-sm shadow-temple-md shadow-temple-jade-600/20 flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <Brain size={16} />
                <span>Take AI Quiz</span>
              </button>
            )}

            {onNavigateToChat && (
              <button
                onClick={() => onNavigateToChat()}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-temple-red-600 to-temple-red-700 hover:from-temple-red-700 hover:to-temple-red-800 text-white font-semibold text-xs sm:text-sm shadow-temple-md shadow-temple-red-600/20 flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <MessageSquare size={16} />
                <span>Chat Tutor</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round(((currentIndex + 1) / queue.length) * 100);

  return (
    <div className="w-full max-w-xl mx-auto space-y-4 sm:space-y-6 animate-fadeIn">
      {/* Top Session Progress Bar */}
      <div className="bg-temple-paper-100/90 dark:bg-temple-night-900/90 backdrop-blur-md rounded-2xl p-3.5 sm:p-4 border border-temple-paper-200 dark:border-temple-night-800 shadow-temple-sm space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-temple-paper-600 dark:text-temple-night-400">
          <div className="flex items-center gap-2">
            <span className="text-temple-red-600 dark:text-temple-red-400 font-bold font-chinese">
              Card {currentIndex + 1} of {queue.length} · 卷卡
            </span>
            {currentItem.isNew && (
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-temple-gold-500/20 text-temple-gold-700 dark:text-temple-gold-300 font-bold">
                NEW · 新
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {history.length > 0 && (
              <button
                type="button"
                onClick={handleUndo}
                className="flex items-center gap-1 min-h-[32px] px-2 py-1 rounded-lg text-temple-paper-600 hover:text-temple-gold-600 dark:text-temple-night-300 dark:hover:text-temple-gold-400 text-xs font-medium transition-colors hover:bg-temple-paper-200/60 dark:hover:bg-temple-night-800"
                title="Undo last rating (z)"
                aria-label="Undo last rating (z)"
              >
                <RotateCcw size={13} />
                <span>Undo (z)</span>
              </button>
            )}
            <span className="font-mono">{progressPercent}%</span>
          </div>
        </div>

        {/* Progress Bar Line */}
        <div
          role="progressbar"
          aria-valuenow={currentIndex + 1}
          aria-valuemin={1}
          aria-valuemax={queue.length}
          aria-label={`Deck review progress: card ${currentIndex + 1} of ${queue.length}`}
          className="w-full h-2 rounded-full bg-temple-paper-200 dark:bg-temple-night-800 overflow-hidden"
        >
          <div
            className="h-full bg-gradient-to-r from-temple-red-600 via-temple-gold-500 to-temple-jade-600 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* The 3D Flashcard */}
      <div className={`transition-all duration-200 ${isTransitioning ? 'opacity-0 scale-95' : 'opacity-100 scale-100 card-slide-enter'}`}>
        <FlashCard
          key={currentItem.card.id}
          card={currentItem.card}
          direction={currentItem.direction}
          isFlipped={isFlipped}
          onFlip={() => setIsFlipped(prev => !prev)}
        />
      </div>

      {/* SM-2 Action Buttons or Flip Prompt */}
      <div className="min-h-[80px] flex items-center justify-center">
        {!isFlipped ? (
          <button
            type="button"
            onClick={() => setIsFlipped(true)}
            aria-label="Show Answer. Press Space to flip."
            className="w-full min-h-[52px] py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-temple-red-600 via-temple-red-500 to-temple-gold-600 text-white font-bold text-sm sm:text-base shadow-temple-md shadow-temple-red-600/30 hover:shadow-temple-lg active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-temple-gold-400 focus-visible:outline-none transition-all flex items-center justify-center gap-2"
          >
            <Sparkles size={18} />
            <span className="font-chinese font-bold">揭晓答案 · Show Answer</span>
            <kbd className="hidden sm:inline-block ml-2 px-2 py-0.5 rounded bg-black/20 text-xs font-mono font-normal">
              Space
            </kbd>
          </button>
        ) : (
          /* 4 Rating Buttons in 2x2 Grid on Mobile, 4-col on Tablet/Desktop */
          <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 animate-fadeIn">
            {/* AGAIN [1] */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleRating(RATING_SCORES.AGAIN)}
              aria-label="Rate Again. Review in less than 1 minute. Hotkey 1."
              className="flex flex-col items-center justify-center min-h-[52px] py-2.5 sm:py-3 px-2 rounded-2xl bg-temple-red-50 hover:bg-temple-red-100 dark:bg-temple-red-950/40 dark:hover:bg-temple-red-900/60 border-2 border-temple-red-300 dark:border-temple-red-800 text-temple-red-700 dark:text-temple-red-300 font-bold transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-temple-red-500 focus-visible:outline-none shadow-sm group disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="text-[11px] font-semibold text-temple-red-500/90">&lt; 1 min</span>
              <span className="text-xs sm:text-sm font-extrabold group-hover:scale-105 transition-transform font-chinese">
                重来 · Again
              </span>
              <kbd className="mt-0.5 text-[9px] sm:text-[10px] font-mono px-1.5 py-0.2 rounded bg-temple-red-200/70 dark:bg-temple-red-900/60 text-temple-red-800 dark:text-temple-red-200">
                1
              </kbd>
            </button>

            {/* HARD [2] */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleRating(RATING_SCORES.HARD)}
              aria-label="Rate Hard. Review in less than 10 minutes. Hotkey 2."
              className="flex flex-col items-center justify-center min-h-[52px] py-2.5 sm:py-3 px-2 rounded-2xl bg-temple-gold-50 hover:bg-temple-gold-100 dark:bg-temple-gold-950/40 dark:hover:bg-temple-gold-900/60 border-2 border-temple-gold-400 dark:border-temple-gold-800 text-temple-gold-800 dark:text-temple-gold-300 font-bold transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-temple-gold-500 focus-visible:outline-none shadow-sm group disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="text-[11px] font-semibold text-temple-gold-600/90">&lt; 10 min</span>
              <span className="text-xs sm:text-sm font-extrabold group-hover:scale-105 transition-transform font-chinese">
                生疏 · Hard
              </span>
              <kbd className="mt-0.5 text-[9px] sm:text-[10px] font-mono px-1.5 py-0.2 rounded bg-temple-gold-200/70 dark:bg-temple-gold-900/60 text-temple-gold-800 dark:text-temple-gold-200">
                2
              </kbd>
            </button>

            {/* GOOD [3] */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleRating(RATING_SCORES.GOOD)}
              aria-label="Rate Good. Review in 1 day. Hotkey 3."
              className="flex flex-col items-center justify-center min-h-[52px] py-2.5 sm:py-3 px-2 rounded-2xl bg-temple-jade-50 hover:bg-temple-jade-100 dark:bg-temple-jade-950/40 dark:hover:bg-temple-jade-900/60 border-2 border-temple-jade-300 dark:border-temple-jade-800 text-temple-jade-700 dark:text-temple-jade-300 font-bold transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-temple-jade-500 focus-visible:outline-none shadow-sm group disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="text-[11px] font-semibold text-temple-jade-600/90">1 day</span>
              <span className="text-xs sm:text-sm font-extrabold group-hover:scale-105 transition-transform font-chinese">
                熟悉 · Good
              </span>
              <kbd className="mt-0.5 text-[9px] sm:text-[10px] font-mono px-1.5 py-0.2 rounded bg-temple-jade-200/70 dark:bg-temple-jade-900/60 text-temple-jade-800 dark:text-temple-jade-200">
                3
              </kbd>
            </button>

            {/* EASY [4] */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleRating(RATING_SCORES.EASY)}
              aria-label="Rate Easy. Review in 3 or more days. Hotkey 4."
              className="flex flex-col items-center justify-center min-h-[52px] py-2.5 sm:py-3 px-2 rounded-2xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/60 border-2 border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none shadow-sm group disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="text-[11px] font-semibold text-indigo-500/90">3 days</span>
              <span className="text-xs sm:text-sm font-extrabold group-hover:scale-105 transition-transform font-chinese">
                掌握 · Easy
              </span>
              <kbd className="mt-0.5 text-[9px] sm:text-[10px] font-mono px-1.5 py-0.2 rounded bg-indigo-200/70 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200">
                4
              </kbd>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Quick Card Actions */}
      {isFlipped && onNavigateToChat && (
        <div className="flex items-center justify-center pt-1">
          <button
            type="button"
            onClick={() => onNavigateToChat(currentItem.card)}
            className="flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-temple-paper-100/90 hover:bg-temple-paper-200 dark:bg-temple-night-800 dark:hover:bg-temple-night-700 text-temple-paper-800 dark:text-temple-night-200 text-xs font-semibold transition-all border border-temple-paper-200 dark:border-temple-night-700 shadow-sm active:scale-95"
          >
            <MessageSquare size={13} className="text-temple-gold-500" />
            <span>Consult Teacher Mao regarding &ldquo;{currentItem.card.character}&rdquo;</span>
          </button>
        </div>
      )}
    </div>
  );
};
