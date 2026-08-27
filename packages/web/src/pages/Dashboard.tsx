import React, { useState, useEffect } from 'react';
import { DashboardStats, HSK_LEVELS, HSKLevel } from '@mao/shared';
import { api } from '../lib/api';
import { MaoMascot } from '../components/MaoMascot';
import { HSK_DESCRIPTIONS } from '../lib/mockData';
import { useApp } from '../context/AppContext';
import {
  Flame,
  CheckCircle2,
  Trophy,
  Brain,
  Layers,
  ArrowRight,
  TrendingUp,
  Calendar,
  Zap,
  BookOpen,
  MessageSquare,
} from 'lucide-react';

interface DashboardProps {
  onSelectLevelToStudy: (level: HSKLevel) => void;
  onNavigateToQuiz: () => void;
  onNavigateToChat: () => void;
  onNavigateToVocab?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onSelectLevelToStudy,
  onNavigateToQuiz,
  onNavigateToChat,
  onNavigateToVocab,
}) => {
  const { userXP, streak, user } = useApp();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const data = await api.getDashboardStats();
        setStats(data);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, [userXP, user?.id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <MaoMascot mood="studying" size="lg" message="Entering the sanctuary scrolls..." />
      </div>
    );
  }

  // Generate 7-day forecast based on real SRS review load
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dueToday = stats?.cardsDueToday ?? 0;

  const forecastDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const isToday = i === 0;
    const dayLabel = isToday ? 'Today' : dayNames[d.getDay()];
    const count = isToday ? dueToday : Math.max(0, Math.round(dueToday * (1 - i * 0.12)));
    return { day: dayLabel, count, isToday };
  });

  const maxForecast = Math.max(...forecastDays.map(f => f.count), 10);

  return (
    <div className="max-w-6xl mx-auto space-y-8 sm:space-y-10 pt-6 sm:pt-12 md:pt-14 pb-4 animate-fadeIn">
      {/* Top Welcome Temple Hero Pavilion */}
      <div className="relative overflow-hidden rounded-3xl p-5 sm:p-8 md:p-10 bg-gradient-to-r from-temple-red-600 via-temple-red-500 to-temple-gold-600 text-white shadow-temple-lg border-2 border-temple-gold-400/40">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/25 backdrop-blur-md text-xs font-bold text-temple-gold-200 border border-temple-gold-400/40">
              <span className="seal-stamp text-[10px] px-1.5 py-0">殿堂</span>
              <span className="font-montserrat tracking-wide">Mao Mandarin Sanctuary · 寺院学堂</span>
            </div>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black font-chinese tracking-tight leading-tight">
              {user?.name ? `欢迎，${user.name} 殿下！` : '欢迎来到中文殿堂'}
            </h1>
            <p className="text-temple-paper-100 text-xs sm:text-base leading-relaxed font-serif">
              Step into the ancient temple of characters. Through spaced repetition and your personal AI scholar, unlock mastery over 5,000+ Chinese words.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-2 w-full">
              <button
                type="button"
                onClick={() => onSelectLevelToStudy(1)}
                className="w-full sm:w-auto min-h-[48px] px-5 py-3 rounded-2xl bg-temple-paper-50 hover:bg-temple-gold-100 text-temple-red-700 font-bold text-xs sm:text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 font-chinese"
              >
                <Layers size={15} className="text-temple-red-600" />
                <span>进入卷卡研习 · Study Deck</span>
              </button>

              {onNavigateToVocab && (
                <button
                  type="button"
                  onClick={onNavigateToVocab}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-2xl bg-temple-gold-500 hover:bg-temple-gold-400 text-temple-paper-950 font-bold text-xs sm:text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 font-chinese"
                >
                  <BookOpen size={15} />
                  <span>词汇宝典 · Vocab Vault</span>
                </button>
              )}

              <button
                type="button"
                onClick={onNavigateToChat}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-2xl bg-black/25 hover:bg-black/40 text-white font-bold text-xs sm:text-sm border border-temple-gold-400/40 backdrop-blur-sm transition-all active:scale-95 flex items-center justify-center gap-2 font-chinese"
              >
                <MessageSquare size={15} className="text-temple-gold-300" />
                <span>咨询猫导师 · Tutor</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 self-center md:self-auto">
            <MaoMascot mood="happy" size="lg" animate={true} />
            <div className="bg-black/30 backdrop-blur-md p-3.5 sm:p-4 rounded-2xl border border-temple-gold-400/40 text-center min-w-[110px] sm:min-w-[120px] shadow-xl">
              <div className="text-[11px] sm:text-xs font-bold text-temple-gold-300 uppercase tracking-wider font-chinese">
                Scholar XP · 功力
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white font-montserrat">{userXP}</div>
              <div className="text-[10px] font-semibold text-temple-gold-300 mt-0.5">猫 Temple Rank</div>
            </div>
          </div>
        </div>

        {/* Ambient watermark */}
        <div className="absolute -right-6 -bottom-10 opacity-10 text-9xl select-none pointer-events-none font-chinese">
          貓
        </div>
      </div>

      {/* Main KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Learned Cards */}
        <div className="temple-card rounded-3xl p-4 sm:p-5 space-y-2 border border-temple-gold-500/20 hover:border-temple-gold-500/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-temple-paper-500 dark:text-temple-night-400 uppercase tracking-wider font-chinese">
              Total Learned · 已学
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-temple-red-500/10 dark:bg-temple-red-950/50 flex items-center justify-center text-temple-red-600 dark:text-temple-red-400">
              <Brain size={15} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black font-montserrat text-temple-paper-950 dark:text-temple-night-50">
            {stats?.totalLearned ?? 0}
          </div>
          <p className="text-[11px] sm:text-xs text-temple-jade-600 dark:text-temple-jade-400 font-semibold flex items-center gap-1">
            <TrendingUp size={12} />
            <span>Active in SRS Queue</span>
          </p>
        </div>

        {/* Mastered Cards */}
        <div className="temple-card rounded-3xl p-4 sm:p-5 space-y-2 border border-temple-gold-500/20 hover:border-temple-gold-500/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-temple-paper-500 dark:text-temple-night-400 uppercase tracking-wider font-chinese">
              Mastered · 熟练
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-temple-jade-500/10 dark:bg-temple-jade-950/50 flex items-center justify-center text-temple-jade-600 dark:text-temple-jade-400">
              <Trophy size={15} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black font-montserrat text-temple-paper-950 dark:text-temple-night-50">
            {stats?.totalMastered ?? 0}
          </div>
          <p className="text-[11px] sm:text-xs text-temple-paper-500 dark:text-temple-night-400 font-medium">
            Interval &gt; 21 days
          </p>
        </div>

        {/* Accuracy Rate */}
        <div className="temple-card rounded-3xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-temple-paper-500 dark:text-temple-night-400 uppercase tracking-wider font-chinese">
              Retention · 记忆率
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-temple-gold-500/10 dark:bg-temple-gold-950/50 flex items-center justify-center text-temple-gold-600 dark:text-temple-gold-400">
              <CheckCircle2 size={15} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-temple-paper-950 dark:text-temple-night-50">
            {stats?.retentionRate ?? 100}%
          </div>
          <p className="text-[11px] sm:text-xs text-temple-paper-500 dark:text-temple-night-400 font-medium">
            Optimal recall curve
          </p>
        </div>

        {/* Daily Streak */}
        <div className="temple-card rounded-3xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-temple-paper-500 dark:text-temple-night-400 uppercase tracking-wider font-chinese">
              Study Streak · 连续
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-temple-red-500/10 dark:bg-temple-red-950/50 flex items-center justify-center text-temple-red-600 dark:text-temple-red-400">
              <Flame size={15} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-temple-red-600 dark:text-temple-red-400">
            {streak} Days 🔥
          </div>
          <p className="text-[11px] sm:text-xs text-temple-red-600/90 dark:text-temple-red-400 font-semibold">
            {streak > 0 ? 'Sanctuary dedication!' : 'Start your streak today!'}
          </p>
        </div>
      </div>

      {/* Review Forecast & Quick Action Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* SRS 7-Day Review Forecast */}
        <div className="lg:col-span-2 temple-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-temple-gold-500" />
              <h2 className="font-bold text-temple-paper-950 dark:text-temple-night-50 text-sm sm:text-base font-chinese">
                7-Day Spaced Repetition Schedule · 复习周历
              </h2>
            </div>
            <span className="text-xs font-semibold text-temple-paper-500 dark:text-temple-night-400">
              {dueToday} due today
            </span>
          </div>

          {/* SVG / HTML Bar Chart */}
          <div className="h-40 sm:h-44 flex items-end justify-between gap-2 sm:gap-3 pt-6 pb-2 px-1 sm:px-2">
            {forecastDays.map((item, idx) => {
              const heightPercent = Math.max(12, Math.round((item.count / maxForecast) * 100));
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <span className="text-[10px] sm:text-xs font-bold text-temple-paper-700 dark:text-temple-night-200 opacity-0 group-hover:opacity-100 transition-opacity">
                    {item.count}
                  </span>
                  <div
                    className={`w-full max-w-[36px] rounded-t-xl transition-all duration-300 ${
                      item.isToday
                        ? 'bg-gradient-to-t from-temple-red-600 to-temple-gold-500 shadow-md shadow-temple-red-600/20'
                        : 'bg-temple-paper-200 dark:bg-temple-night-800 group-hover:bg-temple-gold-300 dark:group-hover:bg-temple-night-700'
                    }`}
                    style={{ height: `${heightPercent}%` }}
                  />
                  <span
                    className={`text-[10px] sm:text-xs font-medium ${
                      item.isToday
                        ? 'text-temple-red-600 dark:text-temple-red-400 font-bold'
                        : 'text-temple-paper-500 dark:text-temple-night-400'
                    }`}
                  >
                    {item.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Study Launchpad */}
        <div className="bg-gradient-to-br from-temple-gold-500/10 via-temple-red-500/5 to-transparent dark:from-temple-night-900 dark:to-temple-night-950 rounded-3xl p-5 sm:p-6 border-2 border-temple-gold-500/30 shadow-temple-sm flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Zap size={18} className="text-temple-gold-500" />
              <h2 className="font-bold text-temple-paper-950 dark:text-temple-night-50 text-sm sm:text-base font-chinese">
                Sanctuary Study Modes · 研修堂
              </h2>
            </div>
            <p className="text-xs text-temple-paper-600 dark:text-temple-night-400 leading-relaxed">
              Sharpen your characters with spaced repetition, adaptive quizzes, or conversational dialogue with Master Mao.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              onClick={() => onSelectLevelToStudy(1)}
              className="w-full min-h-[44px] py-3 px-4 rounded-2xl bg-gradient-to-r from-temple-red-600 to-temple-red-700 hover:from-temple-red-700 hover:to-temple-red-800 text-white font-bold text-xs sm:text-sm shadow-temple-md shadow-temple-red-600/25 flex items-center justify-between transition-all active:scale-[0.98]"
            >
              <div className="flex items-center gap-2">
                <Layers size={16} />
                <span>Start Due Review (HSK 1)</span>
              </div>
              <ArrowRight size={16} />
            </button>

            <button
              onClick={onNavigateToQuiz}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-temple-paper-50 dark:bg-temple-night-800 hover:bg-temple-paper-200 dark:hover:bg-temple-night-700 text-temple-paper-900 dark:text-temple-night-50 font-semibold text-xs sm:text-sm border border-temple-paper-200 dark:border-temple-night-700 flex items-center justify-between transition-all active:scale-[0.98]"
            >
              <div className="flex items-center gap-2">
                <Brain size={16} className="text-temple-jade-500" />
                <span>Adaptive AI Quiz</span>
              </div>
              <ArrowRight size={16} />
            </button>

            <button
              onClick={onNavigateToChat}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-temple-paper-50 dark:bg-temple-night-800 hover:bg-temple-paper-200 dark:hover:bg-temple-night-700 text-temple-paper-900 dark:text-temple-night-50 font-semibold text-xs sm:text-sm border border-temple-paper-200 dark:border-temple-night-700 flex items-center justify-between transition-all active:scale-[0.98]"
            >
              <div className="flex items-center gap-2">
                <MessageSquare size={16} className="text-temple-gold-500" />
                <span>Mao AI Tutor · 猫老师</span>
              </div>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* HSK 1-6 Level Breakdown */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers size={18} className="text-temple-gold-500" />
            <h2 className="font-bold text-temple-paper-950 dark:text-temple-night-50 text-base sm:text-lg font-chinese">
              HSK 1–6 Curriculum Scroll · 六级阶梯
            </h2>
          </div>
          <span className="text-xs text-temple-paper-500 dark:text-temple-night-400">HSK 3.0 Standard Database</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {HSK_LEVELS.map((level) => {
            const desc = HSK_DESCRIPTIONS[level];
            const levelStat = stats?.levelCounts?.[level] || {
              total: desc.totalWords,
              learned: 0,
              mastered: 0,
            };

            const learnedPercent = Math.min(
              100,
              Math.round((levelStat.learned / levelStat.total) * 100)
            );

            return (
              <div
                key={level}
                className="temple-card rounded-3xl p-4 sm:p-5 hover:shadow-temple-md transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="seal-stamp text-xs px-2 py-0.5">
                      HSK {level}
                    </span>
                    <span className="text-xs font-semibold text-temple-paper-500 dark:text-temple-night-400">
                      {levelStat.learned} / {levelStat.total} words
                    </span>
                  </div>

                  <h3 className="font-bold text-temple-paper-950 dark:text-temple-night-50 text-sm sm:text-base">
                    {desc.title}
                  </h3>
                  <p className="text-xs text-temple-paper-600 dark:text-temple-night-400 line-clamp-2">
                    {desc.subtitle}
                  </p>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-temple-paper-600 dark:text-temple-night-400">
                    <span>Mastery</span>
                    <span>{learnedPercent}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-temple-paper-200 dark:bg-temple-night-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-temple-red-600 to-temple-gold-500 rounded-full transition-all duration-500"
                      style={{ width: `${learnedPercent}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectLevelToStudy(level)}
                  className="w-full min-h-[44px] py-2 rounded-xl bg-temple-paper-100 hover:bg-temple-gold-500/20 dark:bg-temple-night-800 dark:hover:bg-temple-night-700 text-temple-paper-800 dark:text-temple-night-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 border border-temple-paper-200 dark:border-temple-night-700 active:scale-[0.98]"
                >
                  <span>Study HSK {level}</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
