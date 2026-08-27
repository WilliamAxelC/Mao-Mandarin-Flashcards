import React, { useState, useEffect } from 'react';
import { Card } from '@mao/shared';
import { AudioButton } from './AudioButton';
import { HanziTooltip, HanziText } from './HanziTooltip';
import { useApp } from '../context/AppContext';
import { getPinyinTone, getToneColorClass, splitPinyinSyllables } from '../lib/utils';
import {
  Eye,
  EyeOff,
  BookOpen,
  ChevronDown,
  ChevronUp,
  RotateCw,
  Copy,
  Check,
} from 'lucide-react';

interface FlashCardProps {
  card: Card;
  direction?: 'cn_to_target' | 'target_to_cn';
  isFlipped: boolean;
  onFlip: () => void;
}

export const FlashCard: React.FC<FlashCardProps> = ({
  card,
  direction = 'cn_to_target',
  isFlipped,
  onFlip,
}) => {
  const { settings, showPinyin: globalShowPinyin, showToast } = useApp();
  const [localPinyinOverride, setLocalPinyinOverride] = useState<boolean | null>(null);
  const [showGrammarDrawer, setShowGrammarDrawer] = useState<boolean>(false);
  const [copied, setCopied] = useState(false);

  // Reset local card drawer and override state when card changes
  useEffect(() => {
    setShowGrammarDrawer(false);
    setLocalPinyinOverride(null);
    setCopied(false);
  }, [card.id]);

  const handleCopy = async (e: React.MouseEvent, text: string) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showToast(`Copied "${text}" to clipboard! 📋`, 'info');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy to clipboard', 'error');
    }
  };

  const handleCardClick = (_e: React.MouseEvent) => {
    // If the user selected text with cursor, avoid flipping the card
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) {
      return;
    }
    onFlip();
  };

  const showPinyin = localPinyinOverride !== null ? localPinyinOverride : globalShowPinyin;

  const targetLang = settings.targetLanguage;
  const primaryMeaning = targetLang === 'id' ? card.meaning_id : card.meaning_en;
  const secondaryMeaning = targetLang === 'id' ? card.meaning_en : card.meaning_id;
  const secondaryLangLabel = targetLang === 'id' ? 'EN' : 'ID';

  const hanziSizeClasses: Record<string, string> = {
    standard: 'text-7xl sm:text-8xl',
    large: 'text-8xl sm:text-9xl',
    huge: 'text-9xl sm:text-[10.5rem]',
  };
  const activeHanziSize = settings.hanziSize || 'large';

  const isCNFront = direction === 'cn_to_target';

  // Render colored pinyin syllables
  const renderColoredPinyin = (pinyinStr: string) => {
    const syllables = splitPinyinSyllables(pinyinStr);
    return syllables.map((syl, i) => {
      const tone = getPinyinTone(syl);
      const colorClass = getToneColorClass(tone);
      return (
        <span key={i} className={`font-semibold mx-0.5 select-text ${colorClass}`}>
          {syl}
        </span>
      );
    });
  };

  return (
    <div className="w-full max-w-xl mx-auto perspective-1000">
      {/* 3D Rotating Wrapper */}
      <div
        role="button"
        tabIndex={0}
        aria-pressed={isFlipped}
        aria-label="Mandarin Flashcard. Press Space or click to flip and reveal answer."
        onClick={handleCardClick}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            onFlip();
          }
        }}
        className={`relative w-full min-h-[360px] sm:min-h-[430px] md:min-h-[470px] rounded-3xl transition-transform duration-500 transform-style-3d cursor-pointer focus-visible:ring-4 focus-visible:ring-temple-red-500/50 focus-visible:outline-none ${
          isFlipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* ================= FRONT SIDE ================= */}
        <div
          className={`absolute inset-0 w-full h-full backface-hidden rounded-3xl p-5 sm:p-7 flex flex-col justify-between bg-temple-paper-50/95 dark:bg-temple-night-900 border-2 border-temple-paper-200 dark:border-temple-night-800 shadow-card-3d dark:shadow-card-dark ${
            isFlipped ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          {/* Top bar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="seal-stamp text-xs px-2 py-0.5">
                HSK {card.hsk_level}
              </span>
              {card.category && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-temple-paper-100 dark:bg-temple-night-800 text-temple-paper-700 dark:text-temple-night-300 capitalize border border-temple-paper-200 dark:border-temple-night-700">
                  {card.category}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
              {/* Pinyin Toggle */}
              {isCNFront && (
                <button
                  type="button"
                  onClick={() => setLocalPinyinOverride(prev => (prev === null ? !globalShowPinyin : !prev))}
                  className="min-w-[38px] min-h-[38px] flex items-center justify-center text-temple-paper-600 hover:text-temple-gold-600 dark:text-temple-night-400 dark:hover:text-temple-gold-400 rounded-xl hover:bg-temple-paper-200/50 dark:hover:bg-temple-night-800 transition-colors focus-visible:ring-2 focus-visible:ring-temple-red-500 focus-visible:outline-none active:scale-95"
                  title={showPinyin ? 'Hide Pinyin (Press P)' : 'Reveal Pinyin (Press P)'}
                  aria-label={showPinyin ? 'Hide Pinyin for this card' : 'Reveal Pinyin for this card'}
                >
                  {showPinyin ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
              )}

              {/* Copy character button */}
              {isCNFront && (
                <button
                  type="button"
                  onClick={(e) => handleCopy(e, card.character)}
                  className="min-w-[38px] min-h-[38px] flex items-center justify-center text-temple-paper-600 hover:text-temple-gold-600 dark:text-temple-night-400 dark:hover:text-temple-gold-400 rounded-xl hover:bg-temple-paper-200/50 dark:hover:bg-temple-night-800 transition-colors focus-visible:ring-2 focus-visible:ring-temple-red-500 focus-visible:outline-none active:scale-95"
                  title={`Copy "${card.character}" to clipboard`}
                  aria-label={`Copy "${card.character}" to clipboard`}
                >
                  {copied ? <Check size={16} className="text-temple-jade-500" /> : <Copy size={16} />}
                </button>
              )}

              {/* Audio button */}
              {isCNFront && <AudioButton text={card.character} size="sm" variant="subtle" />}
            </div>
          </div>

          {/* Center Card Content */}
          <div className="flex flex-col items-center justify-center my-auto py-6 sm:py-8 text-center">
            {isCNFront ? (
              // CN Front
              <div className="space-y-3 sm:space-y-4" onClick={(e) => e.stopPropagation()}>
                <div
                  className={`font-chinese font-black text-temple-paper-950 dark:text-temple-night-50 tracking-wider transition-all duration-200 select-text cursor-text ${
                    hanziSizeClasses[activeHanziSize]
                  }`}
                >
                  {card.character}
                </div>

                {showPinyin ? (
                  <div className="text-xl sm:text-2xl font-medium tracking-wide select-text cursor-text">
                    {renderColoredPinyin(card.pinyin)}
                  </div>
                ) : (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setLocalPinyinOverride(true);
                    }}
                    className="text-xs font-semibold text-temple-paper-400 dark:text-temple-night-500 italic hover:text-temple-gold-600 cursor-pointer transition-colors p-1"
                  >
                    (Pinyin hidden · Click to reveal)
                  </div>
                )}
              </div>
            ) : (
              // Target Language Front (Prompt in English/Indonesian)
              <div className="space-y-3 sm:space-y-4">
                <span className="text-xs uppercase tracking-widest font-bold text-temple-red-600 dark:text-temple-red-400 font-chinese">
                  Recall Chinese character · 默写汉字
                </span>
                <div className="text-2xl sm:text-4xl font-bold text-temple-paper-900 dark:text-temple-night-50 select-text cursor-text">
                  {primaryMeaning}
                </div>
                {secondaryMeaning && (
                  <div className="text-xs sm:text-sm text-temple-paper-600 dark:text-temple-night-400 select-text cursor-text">
                    <span className="font-semibold">{secondaryLangLabel}:</span> {secondaryMeaning}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Flip Hint */}
          <div className="flex items-center justify-between text-xs text-temple-paper-500 dark:text-temple-night-400 pt-3 border-t border-temple-paper-200/80 dark:border-temple-night-800">
            <div className="flex items-center gap-1.5 font-medium">
              <RotateCw size={13} className="text-temple-gold-500 animate-spin-slow" />
              <span>Tap or press <kbd className="px-1.5 py-0.5 rounded bg-temple-paper-200 dark:bg-temple-night-800 font-mono text-[10px] text-temple-paper-800 dark:text-temple-night-200">Space</kbd> to reveal</span>
            </div>
            <span className="seal-stamp text-[10px] px-1 py-0">貓</span>
          </div>
        </div>

        {/* ================= BACK SIDE ================= */}
        <div
          className={`absolute inset-0 w-full h-full backface-hidden rotate-y-180 rounded-3xl p-5 sm:p-7 flex flex-col justify-between bg-temple-paper-100 dark:bg-temple-night-900 border-2 border-temple-gold-500/40 dark:border-temple-gold-500/30 shadow-card-3d dark:shadow-card-dark overflow-y-auto ${
            isFlipped ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Back Top Header */}
          <div className="flex items-start justify-between pb-3 border-b border-temple-paper-200 dark:border-temple-night-800">
            <div className="flex items-baseline gap-3">
              <HanziTooltip
                text={card.character}
                pinyin={card.pinyin}
                meaning_en={card.meaning_en}
                meaning_id={card.meaning_id}
                hsk_level={card.hsk_level}
              >
                <span className="font-chinese text-4xl sm:text-6xl font-black text-temple-paper-950 dark:text-temple-night-50 select-text cursor-text">
                  {card.character}
                </span>
              </HanziTooltip>
              <div className="text-lg sm:text-2xl font-semibold select-text cursor-text">
                {renderColoredPinyin(card.pinyin)}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => handleCopy(e, card.character)}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center text-temple-paper-600 hover:text-temple-gold-600 dark:text-temple-night-400 dark:hover:text-temple-gold-400 rounded-xl hover:bg-temple-paper-200/50 dark:hover:bg-temple-night-800 transition-colors focus-visible:ring-2 focus-visible:ring-temple-red-500 focus-visible:outline-none active:scale-95"
                title={`Copy "${card.character}" to clipboard`}
                aria-label={`Copy "${card.character}" to clipboard`}
              >
                {copied ? <Check size={16} className="text-temple-jade-500" /> : <Copy size={16} />}
              </button>
              <AudioButton text={card.character} size="md" variant="primary" />
            </div>
          </div>

          {/* Meanings */}
          <div className="my-3 space-y-2 select-text cursor-text">
            <div className="bg-temple-paper-50 dark:bg-temple-night-800 rounded-2xl p-3.5 sm:p-4 border border-temple-gold-500/30 dark:border-temple-gold-500/20 shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-temple-gold-700 dark:text-temple-gold-400 mb-1">
                {targetLang === 'id' ? 'Arti (Bahasa Indonesia)' : 'Meaning (English)'}
              </div>
              <div className="text-lg sm:text-2xl font-extrabold text-temple-paper-950 dark:text-temple-night-50 capitalize">
                {primaryMeaning}
              </div>
              {secondaryMeaning && (
                <div className="text-xs font-medium text-temple-paper-600 dark:text-temple-night-400 mt-1">
                  <span className="font-bold text-temple-gold-600 dark:text-temple-gold-400">{secondaryLangLabel}:</span> {secondaryMeaning}
                </div>
              )}
            </div>
          </div>

          {/* Example Sentences */}
          {card.example_sentences && card.example_sentences.length > 0 && (
            <div className="space-y-2 my-2 select-text cursor-text">
              <div className="text-xs font-bold uppercase tracking-wider text-temple-paper-500 dark:text-temple-night-400 flex items-center gap-1.5 font-chinese">
                <BookOpen size={13} className="text-temple-gold-500" />
                <span>例句 · Example Sentences ({card.example_sentences.length})</span>
              </div>
              <div className="space-y-2 max-h-40 sm:max-h-48 overflow-y-auto pr-1">
                {card.example_sentences.map((ex, i) => (
                  <div
                    key={i}
                    className="p-2.5 sm:p-3 rounded-xl bg-temple-paper-50/80 dark:bg-temple-night-800/80 border border-temple-paper-200 dark:border-temple-night-700 text-sm space-y-1 group select-text cursor-text"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-chinese text-base sm:text-lg font-semibold text-temple-paper-900 dark:text-temple-night-100">
                        <HanziText text={ex.cn} />
                      </div>
                      <AudioButton text={ex.cn} size="sm" variant="ghost" className="opacity-80 group-hover:opacity-100" />
                    </div>
                    {showPinyin ? (
                      <div className="text-xs text-temple-gold-700 dark:text-temple-gold-400 font-medium">
                        {ex.pinyin}
                      </div>
                    ) : (
                      <div className="text-[11px] text-temple-paper-400 dark:text-temple-night-500 italic">
                        (Pinyin hidden)
                      </div>
                    )}
                    <div className="text-xs text-temple-paper-600 dark:text-temple-night-300">
                      {targetLang === 'id' ? ex.id : ex.en}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Grammar Notes Accordion */}
          {card.grammar_notes && card.grammar_notes.length > 0 && (
            <div className="mt-2 pt-2 border-t border-temple-paper-200 dark:border-temple-night-800">
              <button
                type="button"
                onClick={() => setShowGrammarDrawer(prev => !prev)}
                className="w-full min-h-[38px] flex items-center justify-between px-3 py-2 rounded-xl bg-temple-gold-500/10 dark:bg-temple-gold-950/30 hover:bg-temple-gold-500/20 text-temple-gold-900 dark:text-temple-gold-300 text-xs font-bold transition-all"
              >
                <div className="flex items-center gap-1.5">
                  <BookOpen size={14} className="text-temple-gold-500" />
                  <span>Grammar Focus: {card.grammar_notes[0].title}</span>
                </div>
                {showGrammarDrawer ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>

              {showGrammarDrawer && (
                <div className="mt-2 p-3 rounded-xl bg-temple-paper-50 dark:bg-temple-night-800 border border-temple-gold-500/30 dark:border-temple-gold-500/20 text-xs space-y-1.5 animate-fadeIn">
                  <div className="font-mono bg-white dark:bg-temple-night-900 px-2 py-1 rounded border border-temple-paper-200 dark:border-temple-night-700 text-temple-red-600 dark:text-temple-red-400 font-semibold">
                    {card.grammar_notes[0].structure}
                  </div>
                  <p className="text-temple-paper-700 dark:text-temple-night-300 leading-relaxed">
                    {targetLang === 'id'
                      ? card.grammar_notes[0].explanation_id
                      : card.grammar_notes[0].explanation_en}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
