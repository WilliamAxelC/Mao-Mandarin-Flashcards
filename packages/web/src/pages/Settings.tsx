import React, { useState, useEffect } from 'react';
import { HanziSize, TargetLanguage, TTSProvider } from '@mao/shared';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { MaoMascot } from '../components/MaoMascot';
import { PWAInstallButton } from '../components/InstallPrompt';
import { usePWAInstall } from '../lib/pwa';
import {
  Globe,
  Volume2,
  Sliders,
  Cpu,
  CheckCircle2,
  XCircle,
  Loader2,
  Eye,
  EyeOff,
  Save,
  RotateCcw,
  Smartphone,
  Wifi,
  WifiOff,
  Trash2,
  RefreshCw,
  Type,
  Zap,
} from 'lucide-react';

export const Settings: React.FC = () => {
  const { settings, updateSettings, showToast, showPinyin, togglePinyin } = useApp();
  const { isInstalled, isOnline, resetDismissal } = usePWAInstall();

  const [targetLang, setTargetLang] = useState<TargetLanguage>(settings.targetLanguage);
  const [ttsProvider, setTtsProvider] = useState<TTSProvider>(settings.ttsProvider);
  const [voiceSpeed, setVoiceSpeed] = useState<number>(settings.voiceSpeed);
  const [autoPlayAudio, setAutoPlayAudio] = useState<boolean>(settings.autoPlayAudio);
  const [dailyNewLimit, setDailyNewLimit] = useState<number>(settings.dailyNewLimit);
  const [dailyReviewLimit, setDailyReviewLimit] = useState<number>(settings.dailyReviewLimit);
  const [hanziSize, setHanziSize] = useState<HanziSize>(settings.hanziSize || 'large');

  // Curated fallback/preset model lists by provider
  const DEFAULT_PRESET_MODELS: Record<string, string[]> = {
    openai: [
      'gpt-4o-mini',
      'gpt-4o',
      'o3-mini',
      'o1',
      'o1-mini',
      'gpt-4-turbo',
      'gpt-3.5-turbo',
    ],
    mistral: [
      'mistral-small-latest',
      'mistral-large-latest',
      'codestral-latest',
      'pixtral-large-latest',
      'open-mistral-nemo',
      'open-mixtral-8x22b',
    ],
    ollama: [
      'qwen2.5:7b',
      'qwen2.5:14b',
      'qwen2.5:32b',
      'llama3.3:70b',
      'llama3.2:3b',
      'llama3.1:8b',
      'deepseek-r1:7b',
      'deepseek-r1:14b',
      'gemma2:9b',
      'mistral:7b',
    ],
    custom: [
      'gpt-4o-mini',
      'deepseek-chat',
      'deepseek-reasoner',
      'claude-3-5-sonnet',
      'gemini-2.0-flash',
      'llama-3.3-70b-versatile',
      'qwen-2.5-72b-instruct',
    ],
  };

  // LLM Config state
  const [llmProvider, setLlmProvider] = useState(settings.llmConfig.provider);
  const [baseUrl, setBaseUrl] = useState(settings.llmConfig.baseUrl);
  const [apiKey, setApiKey] = useState(settings.llmConfig.apiKey || '');
  const [model, setModel] = useState(settings.llmConfig.model);
  const [showApiKey, setShowApiKey] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>(() => {
    return DEFAULT_PRESET_MODELS[settings.llmConfig.provider] || DEFAULT_PRESET_MODELS.openai;
  });
  const [fetchingModels, setFetchingModels] = useState(false);
  const [isCustomModel, setIsCustomModel] = useState(false);

  // Test Connection state
  const [testingConnection, setTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    latencyMs?: number;
    message?: string;
  } | null>(null);

  // Storage estimation
  const [storageUsage, setStorageUsage] = useState<string>('Checking...');
  const [clearingCache, setClearingCache] = useState(false);

  // Synchronize state whenever settings change (e.g. from navbar toggle)
  useEffect(() => {
    setTargetLang(settings.targetLanguage);
    setTtsProvider(settings.ttsProvider);
    setVoiceSpeed(settings.voiceSpeed);
    setAutoPlayAudio(settings.autoPlayAudio);
    setDailyNewLimit(settings.dailyNewLimit);
    setDailyReviewLimit(settings.dailyReviewLimit);
    setLlmProvider(settings.llmConfig.provider);
    setBaseUrl(settings.llmConfig.baseUrl);
    setApiKey(settings.llmConfig.apiKey || '');
    setModel(settings.llmConfig.model);
    setHanziSize(settings.hanziSize || 'large');
  }, [settings]);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'storage' in navigator && navigator.storage.estimate) {
      navigator.storage.estimate().then((est) => {
        if (est.usage) {
          const mb = (est.usage / (1024 * 1024)).toFixed(1);
          setStorageUsage(`${mb} MB used`);
        } else {
          setStorageUsage('Cached locally (< 5 MB)');
        }
      }).catch(() => {
        setStorageUsage('Local Cache Active');
      });
    } else {
      setStorageUsage('Available');
    }
  }, []);

  const handleClearCache = async () => {
    setClearingCache(true);
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
      showToast('Sanctuary cache purified. Reloading assets...', 'info');
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch {
      showToast('Cache purge completed', 'info');
    } finally {
      setClearingCache(false);
    }
  };

  const handleSave = () => {
    updateSettings({
      targetLanguage: targetLang,
      ttsProvider,
      voiceSpeed,
      autoPlayAudio,
      dailyNewLimit,
      dailyReviewLimit,
      hanziSize,
      llmConfig: {
        provider: llmProvider,
        baseUrl,
        apiKey,
        model,
      },
    });
    showToast('Temple preferences preserved in sanctum! 🏮', 'success');
  };

  const handleFetchModels = async () => {
    setFetchingModels(true);
    try {
      const res = await api.getAvailableModels({
        provider: llmProvider,
        baseUrl,
        apiKey,
        model,
      });
      if (res.models && res.models.length > 0) {
        setAvailableModels(res.models);
        if (!res.models.includes(model) && !isCustomModel) {
          setModel(res.models[0]);
        }
        showToast(res.message || `Discovered ${res.models.length} available models! 🤖`, 'success');
      }
    } catch {
      showToast('Could not query models endpoint', 'error');
    } finally {
      setFetchingModels(false);
    }
  };

  const handleTestLLM = async () => {
    setTestingConnection(true);
    setTestResult(null);
    try {
      const res = await api.testLLMConnection({
        provider: llmProvider,
        baseUrl,
        apiKey,
        model,
      });
      setTestResult(res);
      if (res.success) {
        showToast(res.message, 'success');
      } else {
        showToast(res.message || 'Connection failed', 'error');
      }
    } catch {
      setTestResult({
        success: false,
        message: 'Could not connect to LLM endpoint.',
      });
      showToast('LLM Connection test failed', 'error');
    } finally {
      setTestingConnection(false);
    }
  };

  const handleResetDefaults = () => {
    setTargetLang('en');
    setTtsProvider('web_speech');
    setVoiceSpeed(1.0);
    setAutoPlayAudio(false);
    setDailyNewLimit(20);
    setDailyReviewLimit(100);
    setLlmProvider('openai');
    setBaseUrl('https://api.openai.com/v1');
    setApiKey('');
    setModel('gpt-4o-mini');
    setTestResult(null);
    showToast('Temple defaults restored. Click Save to apply.', 'info');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 sm:space-y-8 py-2 sm:py-4 animate-fadeIn">
      {/* Top Header with Prominent Top Save & Reset Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-3xl bg-temple-paper-100/80 dark:bg-temple-night-900/80 border border-temple-paper-200 dark:border-temple-night-800 shadow-sm">
        <div className="flex items-center gap-3">
          <MaoMascot mood="idle" size="sm" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-2xl font-black font-chinese text-temple-paper-950 dark:text-temple-night-50">
                Preferences &amp; Sanctum Config · 藏经阁配置
              </h1>
            </div>
            <p className="text-[11px] sm:text-xs text-temple-paper-500 dark:text-temple-night-400">
              Configure translation language, pinyin display, SRS limits, PWA caching, and AI tutor
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex-1 sm:flex-none min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold bg-temple-paper-200/80 hover:bg-temple-paper-300 dark:bg-temple-night-800 dark:hover:bg-temple-night-700 text-temple-paper-700 dark:text-temple-night-300 transition-all flex items-center justify-center gap-1.5 border border-temple-paper-300 dark:border-temple-night-700 active:scale-95"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 sm:flex-none min-h-[40px] px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-temple-red-600 to-temple-red-700 hover:from-temple-red-700 hover:to-temple-red-800 text-white shadow-temple-md shadow-temple-red-600/20 transition-all flex items-center justify-center gap-1.5 active:scale-95"
          >
            <Save size={14} />
            <span>Save · 保存</span>
          </button>
        </div>
      </div>

      {/* Settings Sections */}
      <div className="space-y-5 sm:space-y-6">
        {/* PWA & Mobile App Section */}
        <div className="temple-card rounded-3xl p-5 sm:p-6 space-y-4 border border-temple-gold-300/40 dark:border-temple-gold-800/40 bg-gradient-to-br from-temple-gold-50/30 to-temple-paper-50 dark:from-temple-night-900 dark:to-temple-night-950">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-temple-paper-950 dark:text-temple-night-50 font-chinese">
              <Smartphone size={18} className="text-temple-gold-500" />
              <span>Progressive Web App &amp; Offline Sanctuary · 离线神殿</span>
            </div>
            <span className="seal-stamp text-[10px] px-2 py-0.5">PWA</span>
          </div>

          <p className="text-xs text-temple-paper-600 dark:text-temple-night-300 leading-relaxed">
            Mao Mandarin runs offline with full Service Worker pre-caching for flashcards, audio pronunciation, and temple UI.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-2xl bg-temple-paper-100 dark:bg-temple-night-800 border border-temple-paper-200 dark:border-temple-night-700 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-temple-paper-900 dark:text-temple-night-50 block">
                  Installation Status
                </span>
                <span className="text-[11px] text-temple-paper-500 dark:text-temple-night-400">
                  {isInstalled ? 'Standalone Temple App' : 'Web Browser Mode'}
                </span>
              </div>
              <PWAInstallButton />
            </div>

            <div className="p-3.5 rounded-2xl bg-temple-paper-100 dark:bg-temple-night-800 border border-temple-paper-200 dark:border-temple-night-700 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-temple-paper-900 dark:text-temple-night-50 block">
                  Network Connectivity
                </span>
                <span className="text-[11px] text-temple-paper-500 dark:text-temple-night-400">
                  {storageUsage}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-xl bg-temple-paper-200 dark:bg-temple-night-700">
                {isOnline ? (
                  <>
                    <Wifi size={13} className="text-temple-jade-500" />
                    <span className="text-temple-jade-600 dark:text-temple-jade-400">Online</span>
                  </>
                ) : (
                  <>
                    <WifiOff size={13} className="text-temple-red-500" />
                    <span className="text-temple-red-600 dark:text-temple-red-400">Offline</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleClearCache}
              disabled={clearingCache}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-temple-paper-200 dark:bg-temple-night-800 hover:bg-temple-red-100 dark:hover:bg-temple-red-950/40 text-temple-paper-700 dark:text-temple-night-300 hover:text-temple-red-700 dark:hover:text-temple-red-400 font-medium transition-colors flex items-center gap-1.5"
            >
              <Trash2 size={12} />
              <span>{clearingCache ? 'Clearing...' : 'Purge Offline Cache'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                resetDismissal();
                showToast('Install prompt unhidden. Check banner.', 'info');
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-temple-paper-200 dark:bg-temple-night-800 hover:bg-temple-gold-100 dark:hover:bg-temple-gold-950/40 text-temple-paper-700 dark:text-temple-night-300 font-medium transition-colors flex items-center gap-1.5"
            >
              <RefreshCw size={12} />
              <span>Show Install Banner</span>
            </button>
          </div>
        </div>

        {/* 1. Language & Translations */}
        <div className="temple-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-temple-paper-950 dark:text-temple-night-50 font-chinese">
            <Globe size={18} className="text-temple-gold-500" />
            <span>Primary Translation Language · 释义语言</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTargetLang('en')}
              className={`p-4 rounded-2xl border-2 text-left transition-all ${
                targetLang === 'en'
                  ? 'border-temple-red-500 bg-temple-red-500/10 dark:bg-temple-red-950/30'
                  : 'border-temple-paper-200 dark:border-temple-night-700 hover:border-temple-gold-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-temple-paper-950 dark:text-temple-night-50 text-sm sm:text-base">English</span>
                <span className="text-xl">🇬🇧 / 🇺🇸</span>
              </div>
              <p className="text-xs text-temple-paper-500 dark:text-temple-night-400 mt-1">
                Mandarin explanations, definitions, and grammar notes in English.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTargetLang('id')}
              className={`p-4 rounded-2xl border-2 text-left transition-all ${
                targetLang === 'id'
                  ? 'border-temple-red-500 bg-temple-red-500/10 dark:bg-temple-red-950/30'
                  : 'border-temple-paper-200 dark:border-temple-night-700 hover:border-temple-gold-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-temple-paper-950 dark:text-temple-night-50 text-sm sm:text-base">Bahasa Indonesia</span>
                <span className="text-xl">🇮🇩</span>
              </div>
              <p className="text-xs text-temple-paper-500 dark:text-temple-night-400 mt-1">
                Arti kosakata, kalimat contoh, dan tata bahasa dalam Bahasa Indonesia.
              </p>
            </button>
          </div>
        </div>

        {/* 2. Audio & Speech Settings */}
        <div className="temple-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-temple-paper-950 dark:text-temple-night-50 font-chinese">
            <Volume2 size={18} className="text-temple-gold-500" />
            <span>Audio &amp; Speech Synthesis · 发音引擎</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* TTS Provider */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-temple-paper-600 dark:text-temple-night-300">
                TTS Voice Engine
              </label>
              <select
                value={ttsProvider}
                onChange={(e) => setTtsProvider(e.target.value as TTSProvider)}
                className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-temple-paper-50 dark:bg-temple-night-800 text-temple-paper-900 dark:text-temple-night-100 text-xs font-medium border border-temple-paper-200 dark:border-temple-night-700 outline-none focus:ring-2 focus:ring-temple-red-500"
              >
                <option value="web_speech">Browser Web Speech API (Local zh-CN)</option>
                <option value="edge_tts">Microsoft Edge Neural TTS (Xiaoxiao)</option>
              </select>
            </div>

            {/* Voice Speed */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-temple-paper-600 dark:text-temple-night-300">
                Default Pronunciation Speed
              </label>
              <div className="flex items-center gap-2">
                {[0.75, 1.0, 1.25].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setVoiceSpeed(spd)}
                    className={`flex-1 min-h-[44px] py-2 rounded-xl text-xs font-semibold transition-all ${
                      voiceSpeed === spd
                        ? 'bg-temple-gold-500 text-temple-paper-950 font-bold shadow-sm'
                        : 'bg-temple-paper-50 dark:bg-temple-night-800 text-temple-paper-700 dark:text-temple-night-300 border border-temple-paper-200 dark:border-temple-night-700 hover:bg-temple-paper-200'
                    }`}
                  >
                    {spd === 1.0 ? '1.0x (Normal)' : `${spd}x`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Audio & Pinyin Toggles */}
          <div className="pt-2 border-t border-temple-paper-200 dark:border-temple-night-800 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <label className="flex items-center justify-between min-h-[48px] p-3 rounded-2xl bg-temple-paper-50 dark:bg-temple-night-800/60 cursor-pointer border border-temple-paper-200 dark:border-temple-night-700">
              <span className="text-xs font-semibold text-temple-paper-700 dark:text-temple-night-300">
                Auto-play audio when flipping card
              </span>
              <input
                type="checkbox"
                checked={autoPlayAudio}
                onChange={(e) => setAutoPlayAudio(e.target.checked)}
                className="w-4 h-4 text-temple-red-600 rounded focus:ring-temple-red-500"
              />
            </label>

            <button
              type="button"
              onClick={togglePinyin}
              className="flex items-center justify-between min-h-[48px] p-3 rounded-2xl bg-temple-paper-50 dark:bg-temple-night-800/60 cursor-pointer border border-temple-paper-200 dark:border-temple-night-700 text-left"
            >
              <span className="text-xs font-semibold text-temple-paper-700 dark:text-temple-night-300">
                Global Pinyin Visibility:
              </span>
              <span className="font-chinese font-bold text-xs px-2 py-0.5 rounded bg-temple-paper-200 dark:bg-temple-night-700 text-temple-gold-700 dark:text-temple-gold-300">
                {showPinyin ? 'Visible [ 拼 ]' : 'Hidden [ 汉 ]'}
              </span>
            </button>
          </div>

          {/* Hanzi Font Size Scale Control */}
          <div className="pt-3 border-t border-temple-paper-200 dark:border-temple-night-800 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-temple-paper-700 dark:text-temple-night-300 flex items-center gap-1.5 font-chinese">
                <Type size={14} className="text-temple-gold-500" />
                <span>Mandarin Hanzi Font Size · 汉字字号调节</span>
              </label>
              <span className="text-[11px] font-mono text-temple-gold-700 dark:text-temple-gold-400 font-bold">
                {hanziSize === 'standard' ? 'Standard (100%)' : hanziSize === 'huge' ? 'Extra Large (140%)' : 'Large (118% - Recommended)'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  setHanziSize('standard');
                  updateSettings({ hanziSize: 'standard' });
                }}
                className={`py-3 px-3 rounded-2xl text-xs font-semibold border-2 transition-all flex flex-col items-center gap-1 active:scale-95 ${
                  hanziSize === 'standard'
                    ? 'border-temple-red-500 bg-temple-red-500/10 text-temple-red-700 dark:text-temple-red-300 font-bold shadow-sm'
                    : 'border-temple-paper-200 dark:border-temple-night-700 hover:border-temple-gold-400'
                }`}
              >
                <span className="font-chinese text-base font-bold">标准 (100%)</span>
                <span className="text-[10px] opacity-75">Standard</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setHanziSize('large');
                  updateSettings({ hanziSize: 'large' });
                }}
                className={`py-3 px-3 rounded-2xl text-xs font-semibold border-2 transition-all flex flex-col items-center gap-1 active:scale-95 ${
                  hanziSize === 'large'
                    ? 'border-temple-red-500 bg-temple-red-500/10 text-temple-red-700 dark:text-temple-red-300 font-bold shadow-sm'
                    : 'border-temple-paper-200 dark:border-temple-night-700 hover:border-temple-gold-400'
                }`}
              >
                <span className="font-chinese text-xl font-bold">大号 (118%)</span>
                <span className="text-[10px] opacity-75">Large (Default)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setHanziSize('huge');
                  updateSettings({ hanziSize: 'huge' });
                }}
                className={`py-3 px-3 rounded-2xl text-xs font-semibold border-2 transition-all flex flex-col items-center gap-1 active:scale-95 ${
                  hanziSize === 'huge'
                    ? 'border-temple-red-500 bg-temple-red-500/10 text-temple-red-700 dark:text-temple-red-300 font-bold shadow-sm'
                    : 'border-temple-paper-200 dark:border-temple-night-700 hover:border-temple-gold-400'
                }`}
              >
                <span className="font-chinese text-2xl font-black">特大 (140%)</span>
                <span className="text-[10px] opacity-75">Extra Large</span>
              </button>
            </div>

            {/* Live Interactive Hanzi Preview Box */}
            <div className="p-4 rounded-2xl bg-temple-paper-50 dark:bg-temple-night-800/80 border border-temple-paper-200 dark:border-temple-night-700 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
              <div>
                <span className="text-[11px] font-semibold text-temple-paper-500 dark:text-temple-night-400">
                  Live Sanctuary Preview:
                </span>
                <div className="text-xs text-temple-paper-600 dark:text-temple-night-300">
                  “温故而知新，可以为师矣。”
                </div>
              </div>
              <div className="font-chinese font-black text-2xl sm:text-3xl text-temple-paper-950 dark:text-temple-night-50 tracking-wider">
                猫 · 汉语研习
              </div>
            </div>
          </div>
        </div>

        {/* 3. Study & Spaced Repetition Limits */}
        <div className="temple-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-temple-paper-950 dark:text-temple-night-50 font-chinese">
            <Sliders size={18} className="text-temple-gold-500" />
            <span>Daily Study Limits (SM-2 SRS) · 研习限额</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-temple-paper-600 dark:text-temple-night-300">
                Daily New Cards Limit
              </label>
              <select
                value={dailyNewLimit}
                onChange={(e) => setDailyNewLimit(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-temple-paper-50 dark:bg-temple-night-800 text-temple-paper-900 dark:text-temple-night-100 text-xs font-medium border border-temple-paper-200 dark:border-temple-night-700 outline-none focus:ring-2 focus:ring-temple-red-500"
              >
                <option value={10}>10 cards / day</option>
                <option value={20}>20 cards / day (Recommended)</option>
                <option value={30}>30 cards / day</option>
                <option value={50}>50 cards / day (Intensive)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-temple-paper-600 dark:text-temple-night-300">
                Daily Maximum Reviews
              </label>
              <select
                value={dailyReviewLimit}
                onChange={(e) => setDailyReviewLimit(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-temple-paper-50 dark:bg-temple-night-800 text-temple-paper-900 dark:text-temple-night-100 text-xs font-medium border border-temple-paper-200 dark:border-temple-night-700 outline-none focus:ring-2 focus:ring-temple-red-500"
              >
                <option value={50}>50 reviews / day</option>
                <option value={100}>100 reviews / day</option>
                <option value={200}>200 reviews / day</option>
                <option value={9999}>Unlimited</option>
              </select>
            </div>
          </div>
        </div>

        {/* 4. Custom AI Tutor (LLM) Configuration */}
        <div className="temple-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-temple-paper-950 dark:text-temple-night-50 font-chinese">
              <Cpu size={18} className="text-temple-gold-500" />
              <span>Custom AI Tutor LLM Endpoint · 自定义导师模型</span>
            </div>
            <span className="seal-stamp text-[10px] px-2 py-0.5">
              BYOK
            </span>
          </div>

          <p className="text-xs text-temple-paper-500 dark:text-temple-night-400">
            Connect to OpenAI, Mistral, Local Ollama, or any OpenAI-compatible API to power Mao Lao Shi with your custom keys.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Provider */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-temple-paper-600 dark:text-temple-night-300">
                LLM Provider
              </label>
              <select
                value={llmProvider}
                onChange={(e) => {
                  const prov = e.target.value as any;
                  setLlmProvider(prov);
                  const presets = DEFAULT_PRESET_MODELS[prov] || DEFAULT_PRESET_MODELS.openai;
                  setAvailableModels(presets);
                  setIsCustomModel(false);
                  if (prov === 'openai') {
                    setBaseUrl('https://api.openai.com/v1');
                    setModel('gpt-4o-mini');
                  } else if (prov === 'mistral') {
                    setBaseUrl('https://api.mistral.ai/v1');
                    setModel('mistral-small-latest');
                  } else if (prov === 'ollama') {
                    setBaseUrl('http://localhost:11434/v1');
                    setModel('qwen2.5:7b');
                  } else {
                    setModel(presets[0]);
                  }
                }}
                className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-temple-paper-50 dark:bg-temple-night-800 text-temple-paper-900 dark:text-temple-night-100 text-xs font-medium border border-temple-paper-200 dark:border-temple-night-700 outline-none focus:ring-2 focus:ring-temple-red-500"
              >
                <option value="openai">OpenAI (GPT-4o, GPT-4o-mini, o1, o3)</option>
                <option value="mistral">Mistral AI (Mistral Small / Large / Codestral)</option>
                <option value="ollama">Ollama (Local Qwen / Llama / DeepSeek)</option>
                <option value="custom">Custom OpenAI-Compatible / OpenRouter</option>
              </select>
            </div>

            {/* Model Selection Dropdown with Live Query */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-temple-paper-600 dark:text-temple-night-300">
                  Model Selector · 模型选择
                </label>
                <button
                  type="button"
                  onClick={handleFetchModels}
                  disabled={fetchingModels}
                  className="text-[11px] font-bold text-temple-gold-600 dark:text-temple-gold-400 hover:underline flex items-center gap-1 disabled:opacity-50"
                  title="Query endpoint /models to get latest available models"
                >
                  <RefreshCw size={11} className={fetchingModels ? 'animate-spin' : ''} />
                  <span>{fetchingModels ? 'Querying...' : 'Fetch Live Models (在线获取)'}</span>
                </button>
              </div>

              <div className="space-y-2">
                <select
                  value={isCustomModel || !availableModels.includes(model) ? '__custom__' : model}
                  onChange={(e) => {
                    if (e.target.value === '__custom__') {
                      setIsCustomModel(true);
                    } else {
                      setIsCustomModel(false);
                      setModel(e.target.value);
                    }
                  }}
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-temple-paper-50 dark:bg-temple-night-800 text-temple-paper-900 dark:text-temple-night-100 text-xs font-medium border border-temple-paper-200 dark:border-temple-night-700 outline-none focus:ring-2 focus:ring-temple-red-500"
                >
                  <optgroup label={`Available ${llmProvider.toUpperCase()} Models (${availableModels.length})`}>
                    {availableModels.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </optgroup>
                  <option value="__custom__">Custom Model Name (自定义模型)...</option>
                </select>

                {(isCustomModel || !availableModels.includes(model)) && (
                  <input
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Enter custom model identifier (e.g. ft:gpt-4o-mini:...)"
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-temple-paper-50 dark:bg-temple-night-800 text-temple-paper-900 dark:text-temple-night-100 text-xs font-medium border border-temple-gold-500/40 dark:border-temple-gold-500/30 outline-none focus:ring-2 focus:ring-temple-red-500 font-mono"
                  />
                )}
              </div>
            </div>

            {/* Base URL */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-semibold text-temple-paper-600 dark:text-temple-night-300">
                API Base URL
              </label>
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://api.openai.com/v1"
                className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-temple-paper-50 dark:bg-temple-night-800 text-temple-paper-900 dark:text-temple-night-100 text-xs font-medium border border-temple-paper-200 dark:border-temple-night-700 outline-none focus:ring-2 focus:ring-temple-red-500 font-mono"
              />
            </div>

            {/* API Key */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-semibold text-temple-paper-600 dark:text-temple-night-300">
                API Key (Stored locally in browser)
              </label>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={llmProvider === 'ollama' ? 'Optional for local Ollama' : 'sk-...'}
                  className="w-full min-h-[44px] px-3 py-2.5 pr-10 rounded-xl bg-temple-paper-50 dark:bg-temple-night-800 text-temple-paper-900 dark:text-temple-night-100 text-xs font-medium border border-temple-paper-200 dark:border-temple-night-700 outline-none focus:ring-2 focus:ring-temple-red-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(prev => !prev)}
                  className="absolute right-3 top-3 text-temple-paper-400 hover:text-temple-paper-700 dark:hover:text-temple-night-200"
                  aria-label={showApiKey ? 'Hide API Key' : 'Show API Key'}
                >
                  {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          {/* Test Connection Button & Status */}
          <div className="pt-3 border-t border-temple-paper-200 dark:border-temple-night-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleTestLLM}
              disabled={testingConnection}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-temple-paper-100 hover:bg-temple-gold-500/20 dark:bg-temple-night-800 dark:hover:bg-temple-night-700 text-temple-paper-900 dark:text-temple-night-100 text-xs font-bold transition-all flex items-center gap-2 border border-temple-paper-200 dark:border-temple-night-700 disabled:opacity-50 active:scale-95"
            >
              {testingConnection ? (
                <Loader2 size={14} className="animate-spin text-temple-gold-500" />
              ) : (
                <Zap size={14} className="text-temple-gold-500" />
              )}
              <span>{testingConnection ? 'Testing Connection...' : 'Test Connection · 测试连接'}</span>
            </button>

            {testResult && (
              <div
                className={`flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-xl ${
                  testResult.success
                    ? 'bg-temple-jade-50 text-temple-jade-800 dark:bg-temple-jade-950/50 dark:text-temple-jade-300 border border-temple-jade-200 dark:border-temple-jade-800'
                    : 'bg-temple-red-50 text-temple-red-800 dark:bg-temple-red-950/50 dark:text-temple-red-300 border border-temple-red-200 dark:border-temple-red-800'
                }`}
              >
                {testResult.success ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                <span>
                  {testResult.message} {testResult.latencyMs ? `(${testResult.latencyMs}ms)` : ''}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Prominent Save Banner for Mobile & Desktop */}
        <div className="p-4 sm:p-5 rounded-3xl bg-temple-paper-100/90 dark:bg-temple-night-900/90 border-2 border-temple-gold-500/30 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-semibold text-temple-paper-700 dark:text-temple-night-300">
            <CheckCircle2 size={14} className="text-temple-gold-500" />
            <span>Ready to apply sanctuary configuration adjustments?</span>
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-2xl text-xs font-bold bg-gradient-to-r from-temple-red-600 to-temple-red-700 hover:from-temple-red-700 hover:to-temple-red-800 text-white shadow-temple-md shadow-temple-red-600/20 transition-all flex items-center justify-center gap-2 active:scale-95"
          >
            <Save size={15} />
            <span>Save All Changes · 保存设置</span>
          </button>
        </div>
      </div>
    </div>
  );
};
