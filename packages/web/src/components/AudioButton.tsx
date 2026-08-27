import React from 'react';
import { Volume2, VolumeX, Loader2 } from 'lucide-react';
import { useAudio } from '../hooks/useAudio';

interface AudioButtonProps {
  text: string;
  speed?: number;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'ghost' | 'subtle';
  className?: string;
  label?: string;
}

export const AudioButton: React.FC<AudioButtonProps> = ({
  text,
  speed,
  size = 'md',
  variant = 'primary',
  className = '',
  label,
}) => {
  const { play, stop, isPlaying, isLoading } = useAudio();

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPlaying) {
      stop();
    } else {
      play(text, speed);
    }
  };

  const sizeClasses = {
    sm: 'p-1.5 text-xs rounded-lg',
    md: 'p-2.5 text-sm rounded-xl',
    lg: 'p-3.5 text-base rounded-2xl',
  };

  const iconSizes = {
    sm: 14,
    md: 18,
    lg: 22,
  };

  const variantClasses = {
    primary:
      'bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-500/20 active:scale-95 transition-all',
    ghost:
      'bg-transparent hover:bg-amber-100/60 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400 active:scale-95 transition-all',
    subtle:
      'bg-amber-100/70 dark:bg-slate-800/80 hover:bg-amber-200/80 dark:hover:bg-slate-700 text-amber-800 dark:text-amber-300 active:scale-95 transition-all',
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`Pronounce ${text}`}
      title={label || `Pronounce "${text}"`}
      className={`inline-flex items-center gap-1.5 font-medium transition-all duration-200 ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
    >
      {isLoading ? (
        <Loader2 size={iconSizes[size]} className="animate-spin text-current" />
      ) : isPlaying ? (
        <span className="relative flex items-center justify-center">
          <VolumeX size={iconSizes[size]} className="text-current" />
          <span className="absolute -top-1 -right-1 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
          </span>
        </span>
      ) : (
        <Volume2 size={iconSizes[size]} className="text-current" />
      )}
      {label && <span>{label}</span>}
    </button>
  );
};
