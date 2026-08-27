import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Map pinyin vowels with tone marks to tone numbers (1, 2, 3, 4, 5)
const TONE_MARKS: Record<string, number> = {
  'ā': 1, 'ē': 1, 'ī': 1, 'ō': 1, 'ū': 1, 'ǖ': 1, 'Ā': 1, 'Ē': 1, 'Ī': 1, 'Ō': 1, 'Ū': 1, 'Ǖ': 1,
  'á': 2, 'é': 2, 'í': 2, 'ó': 2, 'ú': 2, 'ǘ': 2, 'Á': 2, 'É': 2, 'Í': 2, 'Ó': 2, 'Ú': 2, 'Ǘ': 2,
  'ǎ': 3, 'ě': 3, 'ǐ': 3, 'ǒ': 3, 'ǔ': 3, 'ǚ': 3, 'Ǎ': 3, 'Ě': 3, 'Ǐ': 3, 'Ǒ': 3, 'Ǔ': 3, 'Ǚ': 3,
  'à': 4, 'è': 4, 'ì': 4, 'ò': 4, 'ù': 4, 'ǜ': 4, 'À': 4, 'È': 4, 'Ì': 4, 'Ò': 4, 'Ù': 4, 'Ǜ': 4,
};

export function getPinyinTone(syllable: string): number {
  for (const char of syllable) {
    if (TONE_MARKS[char]) {
      return TONE_MARKS[char];
    }
  }
  // Check if ending with a tone number (e.g. ni3)
  const lastChar = syllable[syllable.length - 1];
  if (lastChar >= '1' && lastChar <= '5') {
    return parseInt(lastChar, 10);
  }
  return 5; // Neutral tone
}

export function splitPinyinSyllables(pinyin: string): string[] {
  if (!pinyin) return [];
  const trimmed = pinyin.trim();
  if (trimmed.includes(' ')) {
    return trimmed.split(/\s+/).filter(Boolean);
  }

  // Pure pinyin syllable regex: optional initial + pure vowel sequence + optional coda (ng/n/r)
  const PINYIN_SYLLABLE_REGEX =
    /(?:zh|ch|sh|[bpmfdtnlgkhjqxzcsywBPMFDTNLGKHJQXZCSYW])?(?:[aeiouüvAEIOUÜVāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜĀÁǍÀĒÉĚÈĪÍǏÌŌÓǑÒŪÚǓÙǕǗǙǛê]+(?:ng|n|r)?)/gi;

  const matches = trimmed.match(PINYIN_SYLLABLE_REGEX);
  if (matches && matches.join('').length === trimmed.length) {
    return matches;
  }
  return matches && matches.length > 0 ? matches : [trimmed];
}

export function getToneColorClass(tone: number): string {
  switch (tone) {
    case 1:
      return 'text-temple-red-500 dark:text-temple-red-400';
    case 2:
      return 'text-temple-gold-700 dark:text-temple-gold-400';
    case 3:
      return 'text-temple-jade-600 dark:text-temple-jade-400';
    case 4:
      return 'text-indigo-600 dark:text-indigo-400';
    case 5:
    default:
      return 'text-temple-paper-700 dark:text-temple-night-400';
  }
}

export function formatInterval(days: number): string {
  if (days < 1) {
    const mins = Math.round(days * 24 * 60);
    return mins <= 1 ? '<1m' : `${mins}m`;
  }
  if (days < 30) {
    return `${Math.round(days)}d`;
  }
  if (days < 365) {
    const months = Math.round(days / 30);
    return `${months}mo`;
  }
  const years = (days / 365).toFixed(1);
  return `${years}y`;
}

/**
 * Segments text into meaningful Chinese compound words and non-Chinese tokens.
 * Uses native browser Intl.Segmenter('zh-CN', { granularity: 'word' }) where available.
 */
export function segmentChineseText(text: string): { text: string; isChinese: boolean }[] {
  if (!text) return [];

  // Use native browser internationalization word segmenter for accurate Chinese multi-character words
  if (typeof Intl !== 'undefined' && (Intl as any).Segmenter) {
    try {
      const segmenter = new (Intl as any).Segmenter('zh-CN', { granularity: 'word' });
      const segments = Array.from(segmenter.segment(text)) as { segment: string; isWordLike?: boolean }[];
      const result: { text: string; isChinese: boolean }[] = [];

      for (const s of segments) {
        const seg = s.segment;
        if (/[\u4e00-\u9fa5]/.test(seg)) {
          result.push({ text: seg, isChinese: true });
        } else {
          result.push({ text: seg, isChinese: false });
        }
      }
      if (result.length > 0) return result;
    } catch {
      // Fallback
    }
  }

  // Fallback regex segmentation for multi-character Chinese sequences vs non-Chinese tokens
  const tokens = text.split(/([\u4e00-\u9fa5]+)/g);
  return tokens.filter(Boolean).map((t) => ({
    text: t,
    isChinese: /[\u4e00-\u9fa5]/.test(t),
  }));
}

