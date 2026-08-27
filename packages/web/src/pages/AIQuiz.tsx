import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { AIQuizQuestion, HSK_LEVELS, HSKLevel } from '@mao/shared';
import { api } from '../lib/api';
import { MaoMascot } from '../components/MaoMascot';
import { AudioButton } from '../components/AudioButton';
import { HanziText } from '../components/HanziTooltip';
import { useApp } from '../context/AppContext';
import {
  Brain,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Flame,
  RotateCcw,
  Trophy,
  HelpCircle,
} from 'lucide-react';

interface AIQuizProps {
  initialLevel?: HSKLevel;
  onFinish?: () => void;
  onNavigateToStudy?: () => void;
}

export const AIQuiz: React.FC<AIQuizProps> = ({
  initialLevel = 1,
  onNavigateToStudy,
}) => {
  const { addXP, showToast, showPinyin } = useApp();
  const [selectedLevel, setSelectedLevel] = useState<HSKLevel>(initialLevel);
  const [questions, setQuestions] = useState<AIQuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [comboStreak, setComboStreak] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [quizFinished, setQuizFinished] = useState<boolean>(false);

  const loadQuiz = async (level: HSKLevel) => {
    setLoading(true);
    setQuizFinished(false);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswerSubmitted(false);
    setScore(0);
    setComboStreak(0);
    setMaxCombo(0);

    try {
      const qList = await api.generateQuiz(level, 5);
      setQuestions(qList);
    } catch {
      showToast('Failed to load quiz questions', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuiz(selectedLevel);
  }, [selectedLevel]);

  const currentQ = questions[currentIndex];

  const handleSelectOption = (option: string) => {
    if (isAnswerSubmitted) return;
    setSelectedOption(option);
  };

  const handleSubmitAnswer = () => {
    if (!selectedOption || !currentQ || isAnswerSubmitted) return;

    setIsAnswerSubmitted(true);
    const isCorrect = selectedOption.trim() === currentQ.correct_answer.trim();

    if (isCorrect) {
      const newCombo = comboStreak + 1;
      setComboStreak(newCombo);
      setMaxCombo(prev => Math.max(prev, newCombo));
      setScore(prev => prev + 20 + newCombo * 5);
      addXP(25);
    } else {
      setComboStreak(0);
      addXP(5);
    }
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswerSubmitted(false);
    } else {
      setQuizFinished(true);
      try {
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
        });
      } catch {
        // ignore
      }
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <MaoMascot mood="studying" size="lg" message="Composing adaptive temple quiz scrolls..." />
      </div>
    );
  }

  // Quiz Finished Screen
  if (quizFinished) {
    const accuracy = questions.length > 0 ? Math.round((score / (questions.length * 25)) * 100) : 100;

    return (
      <div className="max-w-xl mx-auto py-6 sm:py-10 px-3 sm:px-4 animate-fadeIn">
        <div className="temple-card rounded-3xl p-6 sm:p-8 text-center space-y-6">
          <div className="flex justify-center">
            <MaoMascot mood="celebrating" size="xl" message="Quiz Complete! 殿试及格!" />
          </div>

          <div className="space-y-1">
            <div className="inline-block seal-stamp text-xs px-2.5 py-0.5 mb-2">
              金榜题名 · Exam Passed
            </div>
            <h2 className="text-2xl sm:text-3xl font-black font-chinese text-temple-paper-950 dark:text-temple-night-50">
              Sanctuary Examination Results
            </h2>
            <p className="text-temple-paper-600 dark:text-temple-night-400 text-xs sm:text-sm">
              HSK {selectedLevel} Adaptive Mastery Assessment
            </p>
          </div>

          {/* Results stats */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 p-3.5 sm:p-4 rounded-2xl bg-temple-paper-50 dark:bg-temple-night-800 border border-temple-gold-500/30 dark:border-temple-gold-500/20">
            <div>
              <div className="text-[11px] sm:text-xs font-semibold text-temple-paper-500 dark:text-temple-night-400 flex items-center justify-center gap-1 font-chinese">
                <Trophy size={13} className="text-temple-gold-500" />
                <span>Score</span>
              </div>
              <div className="text-xl sm:text-2xl font-bold text-temple-gold-700 dark:text-temple-gold-400">
                {score} pts
              </div>
            </div>

            <div className="border-x border-temple-paper-200 dark:border-temple-night-700">
              <div className="text-[11px] sm:text-xs font-semibold text-temple-paper-500 dark:text-temple-night-400 flex items-center justify-center gap-1 font-chinese">
                <Flame size={13} className="text-temple-red-500" />
                <span>Max Combo</span>
              </div>
              <div className="text-xl sm:text-2xl font-bold text-temple-red-600 dark:text-temple-red-400">
                {maxCombo}x
              </div>
            </div>

            <div>
              <div className="text-[11px] sm:text-xs font-semibold text-temple-paper-500 dark:text-temple-night-400 flex items-center justify-center gap-1 font-chinese">
                <CheckCircle2 size={13} className="text-temple-jade-500" />
                <span>Accuracy</span>
              </div>
              <div className="text-xl sm:text-2xl font-bold text-temple-jade-700 dark:text-temple-jade-400">
                {Math.min(100, Math.max(20, accuracy))}%
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3 pt-2">
            <button
              onClick={() => loadQuiz(selectedLevel)}
              className="w-full sm:w-auto min-h-[44px] px-5 py-3 rounded-xl bg-gradient-to-r from-temple-red-600 to-temple-red-700 hover:from-temple-red-700 hover:to-temple-red-800 text-white font-semibold text-xs sm:text-sm shadow-temple-md shadow-temple-red-600/20 flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <RotateCcw size={16} />
              <span>Retry Quiz</span>
            </button>

            {onNavigateToStudy && (
              <button
                onClick={onNavigateToStudy}
                className="w-full sm:w-auto min-h-[44px] px-5 py-3 rounded-xl bg-temple-paper-100 hover:bg-temple-paper-200 dark:bg-temple-night-800 dark:hover:bg-temple-night-700 text-temple-paper-900 dark:text-temple-night-100 font-semibold text-xs sm:text-sm border border-temple-paper-200 dark:border-temple-night-700 flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <span>Back to Flashcards</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isCorrect = isAnswerSubmitted && selectedOption?.trim() === currentQ?.correct_answer.trim();

  return (
    <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6 py-2 sm:py-4 animate-fadeIn">
      {/* Level Selection Bar */}
      <div className="flex items-center justify-between p-2.5 sm:p-3 bg-temple-paper-100/90 dark:bg-temple-night-900/90 backdrop-blur-md rounded-2xl border border-temple-paper-200 dark:border-temple-night-800 shadow-temple-sm">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <div className="flex items-center gap-1 text-xs font-semibold text-temple-paper-500 dark:text-temple-night-400 uppercase tracking-wider px-2 shrink-0 font-chinese">
            <Brain size={14} className="text-temple-gold-500" />
            <span>Quiz HSK · 策试:</span>
          </div>
          {HSK_LEVELS.map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl font-medium text-xs transition-all shrink-0 ${
                selectedLevel === lvl
                  ? 'bg-gradient-to-r from-temple-red-600 to-temple-red-700 text-white font-bold shadow-sm shadow-temple-red-600/30'
                  : 'bg-temple-paper-50 dark:bg-temple-night-800 text-temple-paper-700 dark:text-temple-night-300 hover:bg-temple-paper-200 border border-temple-paper-200 dark:border-temple-night-700'
              }`}
            >
              HSK {lvl}
            </button>
          ))}
        </div>

        {/* Combo flame */}
        {comboStreak > 1 && (
          <div className="flex items-center gap-1 px-2.5 sm:px-3 py-1 bg-gradient-to-r from-temple-red-600 to-temple-gold-500 text-white text-xs font-bold rounded-full shadow-sm animate-bounceSoft shrink-0 ml-1">
            <Flame size={13} />
            <span>{comboStreak}x</span>
          </div>
        )}
      </div>

      {/* Question Card */}
      {currentQ && (
        <div className="temple-card rounded-3xl p-5 sm:p-8 border-2 border-temple-gold-500/40 dark:border-temple-gold-500/30 shadow-xl space-y-5 sm:space-y-6 animate-fadeIn">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="seal-stamp text-xs px-2.5 py-0.5">
                Question {currentIndex + 1} / {questions.length}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-temple-paper-100 dark:bg-temple-night-800 text-temple-paper-600 dark:text-temple-night-300 capitalize border border-temple-paper-200 dark:border-temple-night-700">
                {currentQ.type.replace('_', ' ')}
              </span>
            </div>

            <div className="text-xs font-bold text-temple-gold-700 dark:text-temple-gold-400 font-chinese">
              Score · 成绩: {score}
            </div>
          </div>

          {/* Question Text */}
          <div className="text-center py-3 sm:py-4 space-y-2">
            <h3 className="font-chinese text-2xl sm:text-3xl font-bold text-temple-paper-950 dark:text-temple-night-50 leading-relaxed">
              <HanziText text={currentQ.question} />
            </h3>
            {currentQ.pinyin && (
              <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-temple-gold-700 dark:text-temple-gold-400 font-medium">
                {showPinyin ? (
                  <span>{currentQ.pinyin}</span>
                ) : (
                  <span className="italic text-xs text-temple-paper-400 dark:text-temple-night-500">(Pinyin hidden)</span>
                )}
                <AudioButton text={currentQ.question} size="sm" variant="ghost" />
              </div>
            )}
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            {(currentQ.options || []).map((opt, i) => {
              const isSelected = selectedOption === opt;
              const isRightAnswer = opt.trim() === currentQ.correct_answer.trim();

              let btnStyle =
                'bg-temple-paper-50 dark:bg-temple-night-800/80 border-temple-paper-200 dark:border-temple-night-700 text-temple-paper-900 dark:text-temple-night-50 hover:border-temple-gold-400 hover:bg-temple-paper-100';

              if (isSelected && !isAnswerSubmitted) {
                btnStyle =
                  'bg-temple-gold-500/10 dark:bg-temple-gold-950/60 border-temple-gold-500 text-temple-gold-900 dark:text-temple-gold-200 shadow-sm';
              } else if (isAnswerSubmitted) {
                if (isRightAnswer) {
                  btnStyle =
                    'bg-temple-jade-500/15 dark:bg-temple-jade-950/60 border-temple-jade-500 text-temple-jade-800 dark:text-temple-jade-200 font-bold';
                } else if (isSelected && !isRightAnswer) {
                  btnStyle =
                    'bg-temple-red-500/15 dark:bg-temple-red-950/60 border-temple-red-500 text-temple-red-800 dark:text-temple-red-200';
                } else {
                  btnStyle = 'opacity-50 border-temple-paper-200 dark:border-temple-night-800 text-temple-paper-500';
                }
              }

              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSelectOption(opt)}
                  disabled={isAnswerSubmitted}
                  className={`min-h-[52px] p-3.5 sm:p-4 rounded-2xl border-2 text-left font-chinese font-semibold text-sm sm:text-base flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${btnStyle}`}
                >
                  <span className="leading-snug">{opt}</span>
                  {isAnswerSubmitted && isRightAnswer && (
                    <CheckCircle2 size={18} className="text-temple-jade-600 dark:text-temple-jade-400 shrink-0" />
                  )}
                  {isAnswerSubmitted && isSelected && !isRightAnswer && (
                    <XCircle size={18} className="text-temple-red-600 dark:text-temple-red-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Explanation Accordion on Answer Submit */}
          {isAnswerSubmitted && currentQ.explanation && (
            <div
              className={`p-4 rounded-2xl border-2 space-y-1.5 animate-fadeIn text-xs sm:text-sm ${
                isCorrect
                  ? 'bg-temple-jade-50/90 dark:bg-temple-jade-950/40 border-temple-jade-300 dark:border-temple-jade-900/60 text-temple-jade-950 dark:text-temple-jade-200'
                  : 'bg-temple-gold-50/90 dark:bg-temple-gold-950/40 border-temple-gold-300 dark:border-temple-gold-900/60 text-temple-gold-950 dark:text-temple-gold-200'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider font-chinese">
                <HelpCircle size={14} />
                <span>{isCorrect ? 'Correct! 🐱 答对！' : 'Sanctuary Note · 解析:'}</span>
              </div>
              <p className="leading-relaxed text-xs sm:text-sm">
                <HanziText text={currentQ.explanation} />
              </p>
            </div>
          )}

          {/* Bottom Actions */}
          <div className="pt-2">
            {!isAnswerSubmitted ? (
              <button
                type="button"
                onClick={handleSubmitAnswer}
                disabled={!selectedOption}
                className="w-full min-h-[48px] py-3.5 rounded-2xl bg-gradient-to-r from-temple-red-600 to-temple-red-700 hover:from-temple-red-700 hover:to-temple-red-800 text-white font-bold text-sm sm:text-base shadow-temple-md shadow-temple-red-600/25 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={18} />
                <span className="font-chinese font-bold">呈交答案 · Submit Answer</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextQuestion}
                className="w-full min-h-[48px] py-3.5 rounded-2xl bg-gradient-to-r from-temple-jade-600 to-temple-jade-700 hover:from-temple-jade-700 hover:to-temple-jade-800 text-white font-bold text-sm sm:text-base shadow-temple-md shadow-temple-jade-600/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <span>{currentIndex + 1 < questions.length ? 'Next Question · 下一题' : 'View Final Scroll · 查看结卷'}</span>
                <ArrowRight size={18} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
