import React from 'react';

export type MaoMood = 'idle' | 'happy' | 'studying' | 'celebrating' | 'thinking' | 'confused' | 'sleepy';

interface MaoMascotProps {
  mood?: MaoMood;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  message?: string;
  className?: string;
  animate?: boolean;
}

export const MaoMascot: React.FC<MaoMascotProps> = ({
  mood = 'idle',
  size = 'md',
  message,
  className = '',
  animate = true,
}) => {
  const sizeMap = {
    sm: 'w-10 h-10 text-xl',
    md: 'w-16 h-16 text-3xl',
    lg: 'w-24 h-24 text-5xl',
    xl: 'w-32 h-32 text-6xl',
  };

  const getCatFace = () => {
    switch (mood) {
      case 'happy':
        return '😸';
      case 'celebrating':
        return '😻';
      case 'studying':
        return '🧐';
      case 'thinking':
        return '🤔';
      case 'confused':
        return '😿';
      case 'sleepy':
        return '😴';
      case 'idle':
      default:
        return '🐱';
    }
  };

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <div
        className={`relative flex items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-400 dark:from-amber-600 dark:to-orange-600 shadow-md ${
          sizeMap[size]
        } ${animate ? 'animate-float' : ''}`}
      >
        <span className="select-none filter drop-shadow">{getCatFace()}</span>
        {/* Cute ear tip dots */}
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
        </span>
      </div>

      {message && (
        <div className="relative bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-4 py-2 rounded-2xl rounded-tl-sm shadow-md border border-amber-200/50 dark:border-amber-900/30 text-sm max-w-xs">
          <div className="font-medium">{message}</div>
          <div className="absolute -left-2 top-3 w-0 h-0 border-t-8 border-t-transparent border-r-8 border-r-white dark:border-r-slate-800 border-b-8 border-b-transparent"></div>
        </div>
      )}
    </div>
  );
};
