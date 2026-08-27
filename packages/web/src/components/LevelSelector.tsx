import React from 'react';
import { CardDirection, HSK_LEVELS, HSKLevel } from '@mao/shared';
import { HSK_DESCRIPTIONS } from '../lib/mockData';
import { ArrowLeftRight, Sparkles, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface LevelSelectorProps {
  selectedLevel: HSKLevel;
  onSelectLevel: (level: HSKLevel) => void;
  direction: CardDirection;
  onSelectDirection: (direction: CardDirection) => void;
  dueCounts?: Record<HSKLevel, number>;
}

export const LevelSelector: React.FC<LevelSelectorProps> = ({
  selectedLevel,
  onSelectLevel,
  direction,
  onSelectDirection,
  dueCounts,
}) => {
  const { settings } = useApp();
  const currentLevelInfo = HSK_DESCRIPTIONS[selectedLevel];
  const langLabel = settings.targetLanguage === 'id' ? 'ID' : 'EN';

  return (
    <div className="w-full max-w-4xl mx-auto space-y-3 sm:space-y-4">
      {/* Top Level Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 p-2.5 sm:p-3 bg-temple-paper-100/90 dark:bg-temple-night-900/90 backdrop-blur-md rounded-2xl border border-temple-paper-200 dark:border-temple-night-800 shadow-temple-sm">
        {/* HSK Level Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto no-scrollbar scrollbar-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex items-center gap-1 text-xs font-semibold text-temple-paper-500 dark:text-temple-night-400 uppercase tracking-wider px-1.5 shrink-0 font-chinese">
            <Layers size={14} className="text-temple-gold-500" />
            <span>Deck · 卷:</span>
          </div>
          {HSK_LEVELS.map((level) => {
            const isSelected = selectedLevel === level;
            const due = dueCounts ? dueCounts[level] : undefined;

            return (
              <button
                key={level}
                onClick={() => onSelectLevel(level)}
                className={`relative min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-200 shrink-0 flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-gradient-to-r from-temple-red-600 to-temple-red-700 text-white shadow-md shadow-temple-red-600/25 scale-105 font-bold'
                    : 'bg-temple-paper-50 hover:bg-temple-paper-200/80 dark:bg-temple-night-800 dark:hover:bg-temple-night-700 text-temple-paper-700 dark:text-temple-night-300 border border-temple-paper-200 dark:border-temple-night-700'
                }`}
              >
                <span>HSK {level}</span>
                {due !== undefined && due > 0 && (
                  <span
                    className={`text-xs px-1.5 py-0.2 rounded-full ${
                      isSelected
                        ? 'bg-white/30 text-white'
                        : 'bg-temple-gold-500/20 text-temple-gold-700 dark:text-temple-gold-400 font-bold'
                    }`}
                  >
                    {due}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Direction Switcher */}
        <div className="flex items-center gap-1 bg-temple-paper-50 dark:bg-temple-night-800 p-1 rounded-xl shrink-0 self-end sm:self-center border border-temple-paper-200 dark:border-temple-night-700">
          <button
            onClick={() => onSelectDirection('cn_to_target')}
            title="Prompt in Chinese, recall translation"
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              direction === 'cn_to_target'
                ? 'bg-temple-paper-100 dark:bg-temple-night-700 text-temple-red-600 dark:text-temple-red-400 shadow-sm font-semibold'
                : 'text-temple-paper-600 hover:text-temple-paper-900 dark:text-temple-night-400 dark:hover:text-temple-night-200'
            }`}
          >
            中 → {langLabel}
          </button>
          <button
            onClick={() => onSelectDirection('target_to_cn')}
            title="Prompt in translation, recall Chinese character"
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              direction === 'target_to_cn'
                ? 'bg-temple-paper-100 dark:bg-temple-night-700 text-temple-red-600 dark:text-temple-red-400 shadow-sm font-semibold'
                : 'text-temple-paper-600 hover:text-temple-paper-900 dark:text-temple-night-400 dark:hover:text-temple-night-200'
            }`}
          >
            {langLabel} → 中
          </button>
          <button
            onClick={() => onSelectDirection('auto')}
            title="Intelligent mix of both directions"
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1 ${
              direction === 'auto'
                ? 'bg-temple-paper-100 dark:bg-temple-night-700 text-temple-red-600 dark:text-temple-red-400 shadow-sm font-semibold'
                : 'text-temple-paper-600 hover:text-temple-paper-900 dark:text-temple-night-400 dark:hover:text-temple-night-200'
            }`}
          >
            <ArrowLeftRight size={12} />
            <span>Auto</span>
          </button>
        </div>
      </div>

      {/* Level Info Banner */}
      <div className="flex items-center justify-between px-3.5 sm:px-4 py-2 bg-gradient-to-r from-temple-gold-500/10 via-temple-red-500/5 to-transparent dark:from-temple-gold-950/30 dark:via-temple-red-950/10 rounded-xl border border-temple-gold-500/30 dark:border-temple-gold-500/20 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles size={14} className="text-temple-gold-500" />
          <span className="font-semibold text-temple-paper-900 dark:text-temple-night-100">
            {currentLevelInfo.title}
          </span>
          <span className="text-temple-paper-500 dark:text-temple-night-400 hidden sm:inline">
            — {currentLevelInfo.subtitle}
          </span>
        </div>
        <span className="font-medium text-temple-gold-700 dark:text-temple-gold-400">
          {currentLevelInfo.totalWords} Total Vocab
        </span>
      </div>
    </div>
  );
};
