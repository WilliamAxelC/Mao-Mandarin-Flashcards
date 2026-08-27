import React, { useState, useEffect, useCallback } from 'react';
import { Card, HSKLevel, HSK_LEVELS, VocabWordItem } from '@mao/shared';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { AudioButton } from '../components/AudioButton';
import { HanziTooltip, HanziText } from '../components/HanziTooltip';
import { getPinyinTone, getToneColorClass, splitPinyinSyllables } from '../lib/utils';
import { HSK_DESCRIPTIONS } from '../lib/mockData';
import {
  BookOpen,
  Search,
  Clock,
  BookMarked,
  Layers,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Repeat,
  Award,
  CircleDashed,
  Filter,
  Flame,
} from 'lucide-react';

interface VocabPageProps {
  initialLevel?: HSKLevel;
  onNavigateToStudy?: (card?: Card) => void;
  onNavigateToChat?: (card?: Card) => void;
}

type StatusFilter = 'all' | 'mastered' | 'review' | 'learning' | 'new';

export const VocabPage: React.FC<VocabPageProps> = ({
  initialLevel = 1,
  onNavigateToStudy,
  onNavigateToChat,
}) => {
  const { settings, showPinyin } = useApp();
  const [selectedLevel, setSelectedLevel] = useState<HSKLevel>(initialLevel);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [expandedCardId, setExpandedCardId] = useState<number | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [words, setWords] = useState<VocabWordItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [counts, setCounts] = useState({
    total: 0,
    mastered: 0,
    review: 0,
    learning: 0,
    new: 0,
  });

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Load words directory
  const loadVocab = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getVocabDirectory({
        hsk_level: selectedLevel,
        status: statusFilter,
        search: debouncedSearch,
        category: selectedCategory || undefined,
        page,
        limit: 30,
      });

      setWords(res.words);
      setTotal(res.total);
      setTotalPages(res.totalPages || 1);
      setCounts(res.counts);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [selectedLevel, statusFilter, debouncedSearch, selectedCategory, page]);

  useEffect(() => {
    loadVocab();
  }, [loadVocab]);

  // Categories list
  const categories = [
    'All',
    'General',
    'Noun',
    'Verb',
    'Adjective',
    'Adverb',
    'Pronoun',
    'Time',
    'Number',
    'Measure Word',
    'Preposition',
    'Conjunction',
  ];

  // Helper to format countdown
  const formatCountdown = (item: VocabWordItem): { label: string; sublabel: string; color: string } => {
    if (item.status === 'mastered') {
      const days = item.progress?.interval_days || 21;
      return {
        label: 'Mastered · 熟练',
        sublabel: `Interval: ${Math.round(days)}d`,
        color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
      };
    }

    if (item.status === 'review') {
      if (item.dueInMs !== null) {
        if (item.dueInMs <= 0) {
          return {
            label: 'Due Now · 待复习',
            sublabel: 'Ready for recall',
            color: 'bg-temple-red-500/15 text-temple-red-600 dark:text-temple-red-400 border-temple-red-500/30',
          };
        }
        if (item.dueInMs < 3600000) {
          const mins = Math.max(1, Math.ceil(item.dueInMs / 60000));
          return {
            label: `Due in ${mins}m`,
            sublabel: `Interval: ${item.progress?.interval_days || 1}d`,
            color: 'bg-temple-gold-500/15 text-temple-gold-700 dark:text-temple-gold-400 border-temple-gold-500/30',
          };
        }
        if (item.dueInMs < 86400000) {
          const hours = Math.floor(item.dueInMs / 3600000);
          const mins = Math.floor((item.dueInMs % 3600000) / 60000);
          return {
            label: `Due in ${hours}h ${mins}m`,
            sublabel: `Interval: ${item.progress?.interval_days || 1}d`,
            color: 'bg-temple-gold-500/15 text-temple-gold-700 dark:text-temple-gold-400 border-temple-gold-500/30',
          };
        }
        const days = Math.ceil(item.dueInMs / 86400000);
        return {
          label: `Due in ${days}d`,
          sublabel: `Interval: ${Math.round(item.progress?.interval_days || 1)}d`,
          color: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30',
        };
      }
      return {
        label: 'In Review',
        sublabel: 'In SRS Schedule',
        color: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30',
      };
    }

    if (item.status === 'learning') {
      const step = (item.progress?.step_index || 0) + 1;
      if (item.dueInMs !== null && item.dueInMs <= 0) {
        return {
          label: `Step ${step} · Due Now`,
          sublabel: 'Learning Queue',
          color: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
        };
      }
      if (item.dueInMs !== null) {
        const mins = Math.max(1, Math.ceil(item.dueInMs / 60000));
        return {
          label: `Step ${step} · in ${mins}m`,
          sublabel: 'Intra-day step',
          color: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
        };
      }
      return {
        label: `Learning (Step ${step})`,
        sublabel: 'Intra-day step',
        color: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
      };
    }

    return {
      label: 'Not Started · 未学',
      sublabel: 'New Deck Card',
      color: 'bg-temple-paper-200 dark:bg-temple-night-800 text-temple-paper-600 dark:text-temple-night-400 border-temple-paper-300 dark:border-temple-night-700',
    };
  };

  const renderColoredPinyin = (pinyinStr: string) => {
    const syllables = splitPinyinSyllables(pinyinStr);
    return syllables.map((syl, i) => {
      const tone = getPinyinTone(syl);
      const colorClass = getToneColorClass(tone);
      return (
        <span key={i} className={`${colorClass} font-medium`}>
          {syl}
          {i < syllables.length - 1 ? ' ' : ''}
        </span>
      );
    });
  };

  const levelInfo = HSK_DESCRIPTIONS[selectedLevel];
  const targetLang = settings.targetLanguage;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-5 animate-fadeIn">
      {/* 1. Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-temple-paper-100 via-temple-gold-500/10 to-temple-paper-100 dark:from-temple-night-900 dark:via-temple-gold-950/20 dark:to-temple-night-900 p-4 sm:p-6 border border-temple-paper-200 dark:border-temple-night-800 shadow-temple-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="seal-stamp text-[10px] px-1.5 py-0.5">词库</span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-temple-paper-900 dark:text-temple-night-50 font-chinese tracking-tight">
                HSK Vocabulary Vault · 词汇宝典
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-temple-paper-600 dark:text-temple-night-400">
              Browse curriculum vocabulary, inspect SM-2 learning steps, review countdowns, and mastery intervals across all HSK 1–6 levels.
            </p>
          </div>

          {/* Quick Level Information */}
          <div className="flex items-center gap-3 bg-temple-paper-50 dark:bg-temple-night-800/80 px-3.5 py-2 rounded-2xl border border-temple-gold-500/30 text-xs shrink-0 self-start md:self-auto">
            <BookMarked size={16} className="text-temple-gold-500 shrink-0" />
            <div>
              <span className="font-bold text-temple-paper-900 dark:text-temple-night-100">
                HSK {selectedLevel}: {levelInfo.title}
              </span>
              <p className="text-[11px] text-temple-paper-500 dark:text-temple-night-400">
                {levelInfo.totalWords} Total Curriculum Words
              </p>
            </div>
          </div>
        </div>

        {/* 2. Top Statistics Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3 pt-4 border-t border-temple-paper-200/80 dark:border-temple-night-800 mt-4">
          <div
            onClick={() => { setStatusFilter('all'); setPage(1); }}
            className={`p-2.5 rounded-2xl cursor-pointer transition-all border ${
              statusFilter === 'all'
                ? 'bg-temple-paper-50 dark:bg-temple-night-800 border-temple-gold-500 shadow-sm'
                : 'bg-temple-paper-50/50 dark:bg-temple-night-950/40 border-transparent hover:bg-temple-paper-50'
            }`}
          >
            <div className="text-[10px] font-semibold text-temple-paper-500 dark:text-temple-night-400 flex items-center gap-1 font-chinese">
              <Layers size={11} className="text-temple-gold-500" />
              <span>Total (全部)</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-temple-paper-900 dark:text-temple-night-100">
              {counts.total}
            </div>
          </div>

          <div
            onClick={() => { setStatusFilter('mastered'); setPage(1); }}
            className={`p-2.5 rounded-2xl cursor-pointer transition-all border ${
              statusFilter === 'mastered'
                ? 'bg-emerald-500/10 dark:bg-emerald-950/30 border-emerald-500 shadow-sm'
                : 'bg-temple-paper-50/50 dark:bg-temple-night-950/40 border-transparent hover:bg-temple-paper-50'
            }`}
          >
            <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-chinese">
              <Award size={11} />
              <span>Mastered (熟练)</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-emerald-700 dark:text-emerald-300">
              {counts.mastered}
            </div>
          </div>

          <div
            onClick={() => { setStatusFilter('review'); setPage(1); }}
            className={`p-2.5 rounded-2xl cursor-pointer transition-all border ${
              statusFilter === 'review'
                ? 'bg-blue-500/10 dark:bg-blue-950/30 border-blue-500 shadow-sm'
                : 'bg-temple-paper-50/50 dark:bg-temple-night-950/40 border-transparent hover:bg-temple-paper-50'
            }`}
          >
            <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1 font-chinese">
              <Clock size={11} />
              <span>In Review (复习)</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-blue-700 dark:text-blue-300">
              {counts.review}
            </div>
          </div>

          <div
            onClick={() => { setStatusFilter('learning'); setPage(1); }}
            className={`p-2.5 rounded-2xl cursor-pointer transition-all border ${
              statusFilter === 'learning'
                ? 'bg-amber-500/10 dark:bg-amber-950/30 border-amber-500 shadow-sm'
                : 'bg-temple-paper-50/50 dark:bg-temple-night-950/40 border-transparent hover:bg-temple-paper-50'
            }`}
          >
            <div className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1 font-chinese">
              <Flame size={11} />
              <span>Learning (初学)</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-amber-700 dark:text-amber-300">
              {counts.learning}
            </div>
          </div>

          <div
            onClick={() => { setStatusFilter('new'); setPage(1); }}
            className={`p-2.5 rounded-2xl cursor-pointer transition-all border col-span-2 sm:col-span-1 ${
              statusFilter === 'new'
                ? 'bg-temple-paper-200/80 dark:bg-temple-night-800 border-temple-paper-400 shadow-sm'
                : 'bg-temple-paper-50/50 dark:bg-temple-night-950/40 border-transparent hover:bg-temple-paper-50'
            }`}
          >
            <div className="text-[10px] font-semibold text-temple-paper-600 dark:text-temple-night-400 flex items-center gap-1 font-chinese">
              <CircleDashed size={11} />
              <span>Not Started (未学)</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-temple-paper-700 dark:text-temple-night-300">
              {counts.new}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Level Selector & Search Controls */}
      <div className="bg-temple-paper-100/90 dark:bg-temple-night-900/90 backdrop-blur-md rounded-2xl p-3.5 sm:p-4 border border-temple-paper-200 dark:border-temple-night-800 shadow-temple-sm space-y-3">
        {/* HSK Level Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <span className="text-xs font-semibold text-temple-paper-500 dark:text-temple-night-400 uppercase tracking-wider px-1 shrink-0 font-chinese flex items-center gap-1">
            <Layers size={13} className="text-temple-gold-500" />
            <span>HSK Level:</span>
          </span>
          {HSK_LEVELS.map((lvl) => {
            const isSelected = selectedLevel === lvl;
            return (
              <button
                key={lvl}
                onClick={() => {
                  setSelectedLevel(lvl);
                  setPage(1);
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-200 shrink-0 ${
                  isSelected
                    ? 'bg-gradient-to-r from-temple-red-600 to-temple-red-700 text-white shadow-md shadow-temple-red-600/25 font-bold scale-105'
                    : 'bg-temple-paper-50 hover:bg-temple-paper-200 dark:bg-temple-night-800 dark:hover:bg-temple-night-700 text-temple-paper-700 dark:text-temple-night-300 border border-temple-paper-200 dark:border-temple-night-700'
                }`}
              >
                HSK {lvl}
              </button>
            );
          })}
        </div>

        {/* Search Bar & Filter Strip */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-temple-paper-400 dark:text-temple-night-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Hanzi (汉字), Pinyin (nihao/nǐhǎo), or meaning..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-temple-paper-50 dark:bg-temple-night-950 border border-temple-paper-200 dark:border-temple-night-800 text-xs sm:text-sm text-temple-paper-900 dark:text-temple-night-100 placeholder-temple-paper-400 dark:placeholder-temple-night-500 focus:outline-none focus:ring-2 focus:ring-temple-red-500/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-temple-paper-400 hover:text-temple-paper-600"
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Dropdown */}
          <div className="w-full sm:w-auto shrink-0 flex items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value === 'All' ? '' : e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-auto px-3 py-2.5 rounded-xl bg-temple-paper-50 dark:bg-temple-night-950 border border-temple-paper-200 dark:border-temple-night-800 text-xs font-semibold text-temple-paper-800 dark:text-temple-night-200 focus:outline-none focus:ring-2 focus:ring-temple-red-500/50"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat === 'All' ? '' : cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs font-medium">
          <span className="text-temple-paper-500 dark:text-temple-night-400 font-chinese mr-1 shrink-0 flex items-center gap-1">
            <Filter size={12} />
            <span>Filter Status:</span>
          </span>
          {(['all', 'mastered', 'review', 'learning', 'new'] as StatusFilter[]).map((st) => {
            const labels: Record<StatusFilter, string> = {
              all: `All (${counts.total})`,
              mastered: `Mastered (${counts.mastered})`,
              review: `In Review (${counts.review})`,
              learning: `Learning (${counts.learning})`,
              new: `Unlearned (${counts.new})`,
            };

            const isSelected = statusFilter === st;
            return (
              <button
                key={st}
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`min-h-[30px] px-2.5 py-1 rounded-lg transition-all shrink-0 ${
                  isSelected
                    ? 'bg-temple-gold-500 text-white font-bold shadow-sm'
                    : 'bg-temple-paper-50 hover:bg-temple-paper-200 dark:bg-temple-night-800 text-temple-paper-700 dark:text-temple-night-300'
                }`}
              >
                {labels[st]}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Words List / Grid */}
      {loading ? (
        <div className="py-16 text-center space-y-3">
          <div className="inline-block w-8 h-8 border-3 border-temple-gold-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-temple-paper-500 dark:text-temple-night-400 font-chinese">
            Consulting the Temple Archives... (加载词汇库中)
          </p>
        </div>
      ) : words.length === 0 ? (
        <div className="py-16 text-center space-y-3 bg-temple-paper-100/60 dark:bg-temple-night-900/60 rounded-3xl border border-temple-paper-200 dark:border-temple-night-800">
          <BookOpen size={36} className="mx-auto text-temple-paper-400 dark:text-temple-night-600" />
          <div className="space-y-1">
            <p className="font-bold text-temple-paper-800 dark:text-temple-night-200">
              No matching words found
            </p>
            <p className="text-xs text-temple-paper-500 dark:text-temple-night-400">
              Try adjusting your search criteria or switching status filters.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {words.map((item) => {
            const { card, progress } = item;
            const isExpanded = expandedCardId === card.id;
            const countdownInfo = formatCountdown(item);

            const primaryMeaning = targetLang === 'id' ? card.meaning_id : card.meaning_en;
            const secondaryMeaning = targetLang === 'id' ? card.meaning_en : card.meaning_id;
            const secondaryLabel = targetLang === 'id' ? 'EN' : 'ID';

            return (
              <div
                key={card.id}
                className="bg-temple-paper-100/90 dark:bg-temple-night-900/90 backdrop-blur-md rounded-2xl p-4 border border-temple-paper-200 dark:border-temple-night-800 shadow-temple-sm hover:border-temple-gold-500/40 transition-all space-y-3"
              >
                {/* Top Row: Character, Pinyin, Audio, Status Badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {/* Hanzi with Hover Tooltip */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <HanziTooltip
                          text={card.character}
                          pinyin={card.pinyin}
                          meaning_en={card.meaning_en}
                          meaning_id={card.meaning_id}
                          hsk_level={card.hsk_level}
                        >
                          <span className="text-3xl sm:text-5xl font-extrabold text-temple-paper-950 dark:text-temple-night-50 font-chinese leading-none">
                            {card.character}
                          </span>
                        </HanziTooltip>
                        <AudioButton text={card.character} size="sm" variant="subtle" />
                      </div>

                      {/* Pinyin */}
                      {showPinyin && (
                        <div className="text-xs sm:text-sm font-semibold tracking-wide">
                          {renderColoredPinyin(card.pinyin)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Status & Countdown Badge */}
                  <div className="text-right shrink-0 space-y-1">
                    <div className={`inline-flex flex-col items-end px-2.5 py-1 rounded-xl text-xs font-bold border ${countdownInfo.color}`}>
                      <span>{countdownInfo.label}</span>
                      <span className="text-[10px] font-normal opacity-80">{countdownInfo.sublabel}</span>
                    </div>
                  </div>
                </div>

                {/* Meanings & Category */}
                <div className="space-y-1 pt-1 border-t border-temple-paper-200/60 dark:border-temple-night-800">
                  <div className="flex items-center justify-between text-xs">
                    <div className="font-semibold text-temple-paper-800 dark:text-temple-night-100 truncate">
                      {primaryMeaning}
                    </div>
                    {card.category && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-temple-paper-200 dark:bg-temple-night-800 text-temple-paper-600 dark:text-temple-night-400 font-medium shrink-0 ml-2">
                        {card.category}
                      </span>
                    )}
                  </div>

                  {secondaryMeaning && (
                    <div className="text-[11px] text-temple-paper-500 dark:text-temple-night-400 truncate">
                      <span className="font-mono text-[10px] uppercase text-temple-paper-400 mr-1">[{secondaryLabel}]</span>
                      {secondaryMeaning}
                    </div>
                  )}
                </div>

                {/* Action Buttons & Expandable Examples */}
                <div className="flex items-center justify-between pt-1 gap-2">
                  <div className="flex items-center gap-1.5">
                    {onNavigateToChat && (
                      <button
                        type="button"
                        onClick={() => onNavigateToChat(card)}
                        title="Chat with Teacher Mao about this word"
                        className="min-h-[30px] px-2.5 py-1 rounded-lg bg-temple-paper-200 hover:bg-temple-paper-300 dark:bg-temple-night-800 dark:hover:bg-temple-night-700 text-temple-paper-700 dark:text-temple-night-300 text-xs font-semibold flex items-center gap-1 transition-all"
                      >
                        <MessageSquare size={12} className="text-temple-red-500" />
                        <span>Ask Mao</span>
                      </button>
                    )}

                    {onNavigateToStudy && (
                      <button
                        type="button"
                        onClick={() => onNavigateToStudy(card)}
                        title="Practice this card in study deck"
                        className="min-h-[30px] px-2.5 py-1 rounded-lg bg-temple-gold-500/15 hover:bg-temple-gold-500/25 text-temple-gold-700 dark:text-temple-gold-300 text-xs font-semibold flex items-center gap-1 transition-all"
                      >
                        <Repeat size={12} />
                        <span>Study</span>
                      </button>
                    )}
                  </div>

                  {(card.example_sentences.length > 0 || card.grammar_notes.length > 0) && (
                    <button
                      type="button"
                      onClick={() => setExpandedCardId(isExpanded ? null : card.id)}
                      className="text-xs font-medium text-temple-paper-500 dark:text-temple-night-400 hover:text-temple-gold-600 dark:hover:text-temple-gold-400 transition-colors flex items-center gap-0.5"
                    >
                      <span>{isExpanded ? 'Hide Details' : 'Examples & Notes'}</span>
                    </button>
                  )}
                </div>

                {/* Expandable Example Sentences & Grammar Drawer */}
                {isExpanded && (
                  <div className="pt-2 border-t border-temple-paper-200 dark:border-temple-night-800 space-y-2 text-xs animate-fadeIn">
                    {card.example_sentences.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold text-temple-gold-600 dark:text-temple-gold-400 uppercase tracking-wider font-chinese">
                          Example Sentences (例句):
                        </span>
                        {card.example_sentences.map((ex, i) => (
                          <div
                            key={i}
                            className="bg-temple-paper-50 dark:bg-temple-night-950 p-2.5 rounded-xl border border-temple-paper-200/60 dark:border-temple-night-800 space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <p className="font-chinese font-bold text-sm sm:text-base text-temple-paper-900 dark:text-temple-night-100">
                                <HanziText text={ex.cn} />
                              </p>
                              <AudioButton text={ex.cn} size="sm" variant="ghost" />
                            </div>
                            <p className="text-[11px] text-temple-gold-600 dark:text-temple-gold-400 font-mono">
                              {ex.pinyin}
                            </p>
                            <p className="text-[11px] text-temple-paper-600 dark:text-temple-night-300">
                              {targetLang === 'id' ? ex.id : ex.en}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Progress Detail Stats */}
                    {progress && (
                      <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px] font-mono text-temple-paper-500 dark:text-temple-night-400 bg-temple-paper-200/40 dark:bg-temple-night-800/40 p-2 rounded-xl">
                        <div>Reps: {progress.repetitions}</div>
                        <div>EF: {Number(progress.easiness_factor).toFixed(2)}</div>
                        <div>Interval: {progress.interval_days}d</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 5. Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-temple-paper-100/90 dark:bg-temple-night-900/90 rounded-2xl p-3 border border-temple-paper-200 dark:border-temple-night-800 text-xs font-semibold">
          <div className="text-temple-paper-500 dark:text-temple-night-400">
            Showing {(page - 1) * 30 + 1}–{Math.min(page * 30, total)} of {total} words
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[32px] px-3 py-1.5 rounded-xl bg-temple-paper-50 dark:bg-temple-night-800 border border-temple-paper-200 dark:border-temple-night-700 text-temple-paper-800 dark:text-temple-night-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <ChevronLeft size={14} />
              <span>Previous</span>
            </button>

            <span className="font-mono text-temple-paper-800 dark:text-temple-night-200 px-2">
              {page} / {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-[32px] px-3 py-1.5 rounded-xl bg-temple-paper-50 dark:bg-temple-night-800 border border-temple-paper-200 dark:border-temple-night-700 text-temple-paper-800 dark:text-temple-night-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
