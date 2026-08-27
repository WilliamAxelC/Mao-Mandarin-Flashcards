import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { AudioButton } from './AudioButton';
import { api } from '../lib/api';
import { getPinyinTone, getToneColorClass, splitPinyinSyllables, segmentChineseText } from '../lib/utils';
import { HSKLevel } from '@mao/shared';
import { Copy } from 'lucide-react';

export interface HanziTooltipProps {
  text: string;
  pinyin?: string;
  meaning_en?: string;
  meaning_id?: string;
  hsk_level?: HSKLevel;
  children?: React.ReactNode;
  className?: string;
  disableTooltip?: boolean;
  inline?: boolean;
}

// In-memory cache for dictionary lookups
const hanziDictionaryCache = new Map<
  string,
  { pinyin: string; meaning_en: string; meaning_id: string; hsk_level?: HSKLevel }
>();

export const HanziTooltip: React.FC<HanziTooltipProps> = ({
  text,
  pinyin: initialPinyin,
  meaning_en: initialMeaningEn,
  meaning_id: initialMeaningId,
  hsk_level: initialHskLevel,
  children,
  className = '',
  disableTooltip = false,
  inline = true,
}) => {
  const { settings, showToast } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{
    pinyin: string;
    meaning_en: string;
    meaning_id: string;
    hsk_level?: HSKLevel;
  } | null>(() => {
    if (initialPinyin && (initialMeaningEn || initialMeaningId)) {
      return {
        pinyin: initialPinyin,
        meaning_en: initialMeaningEn || '',
        meaning_id: initialMeaningId || '',
        hsk_level: initialHskLevel,
      };
    }
    return hanziDictionaryCache.get(text) || null;
  });

  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    arrowLeft: number;
    isBelow: boolean;
  }>({
    top: 0,
    left: 0,
    width: 256,
    arrowLeft: 128,
    isBelow: false,
  });

  const triggerRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Calculate viewport boundaries and adjust fixed orientation dynamically
  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const padding = 10;
    const tooltipWidth = Math.min(270, window.innerWidth - padding * 2);
    const tooltipHeight = 150;

    // Check if there is enough room above trigger
    const spaceAbove = rect.top;
    const isBelow = spaceAbove < tooltipHeight + 20;

    let top = isBelow ? rect.bottom + 8 : rect.top - tooltipHeight - 8;
    // Strict vertical clamping
    if (top < padding) top = padding;
    if (top + tooltipHeight > window.innerHeight - padding) {
      top = window.innerHeight - padding - tooltipHeight;
    }

    // Horizontal positioning: centered on trigger, clamped strictly within viewport bounds
    const triggerCenterX = rect.left + rect.width / 2;
    let left = triggerCenterX - tooltipWidth / 2;
    if (left < padding) left = padding;
    if (left + tooltipWidth > window.innerWidth - padding) {
      left = window.innerWidth - padding - tooltipWidth;
    }

    // Calculate relative arrow indicator position pointing directly at target center
    const arrowLeft = Math.max(16, Math.min(tooltipWidth - 16, triggerCenterX - left));

    setCoords({ top, left, width: tooltipWidth, arrowLeft, isBelow });
  }, []);

  const fetchData = useCallback(async () => {
    if (data || !text || disableTooltip) return;

    if (hanziDictionaryCache.has(text)) {
      setData(hanziDictionaryCache.get(text)!);
      return;
    }

    setLoading(true);
    try {
      const match = await api.lookupHanzi(text);
      if (match && (match.pinyin || match.meaning_en || match.meaning_id)) {
        const result = {
          pinyin: match.pinyin || '',
          meaning_en: match.meaning_en || '',
          meaning_id: match.meaning_id || '',
          hsk_level: match.hsk_level,
        };
        hanziDictionaryCache.set(text, result);
        setData(result);
      } else {
        const result = {
          pinyin: '',
          meaning_en: '',
          meaning_id: '',
        };
        hanziDictionaryCache.set(text, result);
        setData(result);
      }
    } catch {
      setData({
        pinyin: '',
        meaning_en: '',
        meaning_id: '',
      });
    } finally {
      setLoading(false);
    }
  }, [data, text, disableTooltip]);

  const handleMouseEnter = () => {
    if (disableTooltip) return;
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    updatePosition();
    setIsOpen(true);
    fetchData();
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 120);
  };

  const handleTouchToggle = (e: React.MouseEvent | React.TouchEvent) => {
    if (disableTooltip) return;
    e.stopPropagation();
    updatePosition();
    setIsOpen((prev) => !prev);
    if (!data) {
      fetchData();
    }
  };

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  const renderColoredPinyin = (pinyinStr: string) => {
    const syllables = splitPinyinSyllables(pinyinStr);
    return syllables.map((syl, i) => {
      const tone = getPinyinTone(syl);
      const colorClass = getToneColorClass(tone);
      return (
        <span key={i} className={`font-semibold mx-0.5 ${colorClass}`}>
          {syl}
        </span>
      );
    });
  };

  const targetLang = settings.targetLanguage;
  const primaryMeaning =
    data ? (targetLang === 'id' ? data.meaning_id || data.meaning_en : data.meaning_en) : '';
  const secondaryMeaning =
    data ? (targetLang === 'id' ? data.meaning_en : data.meaning_id) : '';

  return (
    <span
      ref={triggerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleTouchToggle}
      className={`relative ${
        inline ? 'inline-block' : 'block'
      } group cursor-pointer rounded transition-all ${className}`}
    >
      <span className="font-chinese select-text cursor-text transition-colors hover:text-temple-red-600 dark:hover:text-temple-red-400 group-hover:underline group-hover:decoration-temple-gold-500/60 group-hover:decoration-2 group-hover:underline-offset-4">
        {children || text}
      </span>

      {isOpen && !disableTooltip && (
        <div
          ref={tooltipRef}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            width: `${coords.width}px`,
            zIndex: 9999,
          }}
          className="p-3 rounded-2xl bg-temple-paper-50 dark:bg-temple-night-900 border-2 border-temple-gold-500/60 dark:border-temple-gold-500/50 shadow-2xl text-left font-sans text-xs space-y-1.5 animate-fadeIn pointer-events-auto select-text"
        >
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-temple-paper-200 dark:border-temple-night-800">
            <div className="flex items-baseline gap-2">
              <span className="font-chinese font-black text-xl sm:text-2xl text-temple-paper-950 dark:text-temple-night-50 select-text">
                {text}
              </span>
              {data?.hsk_level && (
                <span className="seal-stamp text-[10px] px-1.5 py-0">
                  HSK {data.hsk_level}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={async (e) => {
                  e.stopPropagation();
                  await navigator.clipboard.writeText(text);
                  showToast(`Copied "${text}" to clipboard! 📋`, 'info');
                }}
                className="p-1.5 rounded-lg text-temple-paper-500 hover:text-temple-gold-600 hover:bg-temple-paper-200 dark:hover:bg-temple-night-700 transition-colors active:scale-95"
                title={`Copy "${text}" to clipboard`}
                aria-label={`Copy "${text}" to clipboard`}
              >
                <Copy size={13} />
              </button>
              <AudioButton text={text} size="sm" variant="subtle" />
            </div>
          </div>

          {loading ? (
            <div className="py-2 flex items-center justify-center gap-1.5 text-temple-paper-400 text-xs">
              <span className="animate-spin text-temple-gold-500">✤</span>
              <span>Loading dictionary...</span>
            </div>
          ) : data ? (
            <div className="space-y-1">
              {data.pinyin && (
                <div className="text-xs sm:text-sm font-medium tracking-wide">
                  {renderColoredPinyin(data.pinyin)}
                </div>
              )}
              {primaryMeaning ? (
                <div className="text-xs font-semibold text-temple-paper-900 dark:text-temple-night-100 line-clamp-2">
                  {primaryMeaning}
                </div>
              ) : !data.pinyin ? (
                <div className="text-[11px] text-temple-paper-500 dark:text-temple-night-400 italic">
                  Mandarin character · Click audio to listen
                </div>
              ) : null}
              {secondaryMeaning && secondaryMeaning !== primaryMeaning && (
                <div className="text-[10px] text-temple-paper-500 dark:text-temple-night-400 italic line-clamp-1">
                  {targetLang === 'id' ? 'EN: ' : 'ID: '}
                  {secondaryMeaning}
                </div>
              )}
            </div>
          ) : null}

          {/* Dynamic arrow pointer */}
          <div
            style={{ left: `${coords.arrowLeft}px` }}
            className={`absolute -translate-x-1/2 border-6 border-transparent ${
              coords.isBelow
                ? 'bottom-full border-b-temple-gold-500/60'
                : 'top-full border-t-temple-gold-500/60'
            }`}
          />
        </div>
      )}
    </span>
  );
};

export const HanziText: React.FC<{
  text: string;
  className?: string;
  disableTooltip?: boolean;
}> = ({ text, className = '', disableTooltip = false }) => {
  if (!text) return null;

  const segments = segmentChineseText(text);

  return (
    <span className={`leading-relaxed ${className}`}>
      {segments.map((seg, idx) => {
        if (seg.isChinese) {
          return (
            <HanziTooltip
              key={idx}
              text={seg.text}
              disableTooltip={disableTooltip}
            >
              {seg.text}
            </HanziTooltip>
          );
        }
        return <span key={idx}>{seg.text}</span>;
      })}
    </span>
  );
};
