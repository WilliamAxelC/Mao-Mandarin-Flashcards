import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { HanziSize, LLMConfig, TargetLanguage, TTSProvider, User } from '@mao/shared';
import { api, setAuthToken } from '../lib/api';

export interface AppSettings {
  targetLanguage: TargetLanguage;
  ttsProvider: TTSProvider;
  dailyNewLimit: number;
  dailyReviewLimit: number;
  autoPlayAudio: boolean;
  showPinyinDefault: boolean;
  voiceSpeed: number;
  hanziSize: HanziSize;
  llmConfig: LLMConfig;
}

const DEFAULT_SETTINGS: AppSettings = {
  targetLanguage: 'en',
  ttsProvider: 'web_speech',
  dailyNewLimit: 20,
  dailyReviewLimit: 100,
  autoPlayAudio: false,
  showPinyinDefault: true,
  voiceSpeed: 1.0,
  hanziSize: 'large', // Default larger & clearer for reading
  llmConfig: {
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
  },
};

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

interface AppContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  settings: AppSettings;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  showPinyin: boolean;
  togglePinyin: () => void;
  cycleHanziSize: () => void;
  user: User | null;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  register: (payload: { email: string; password: string; name?: string; preferred_language?: TargetLanguage }) => Promise<void>;
  login: (payload: { email: string; password: string }) => Promise<void>;
  loginGuest: () => Promise<void>;
  loginDev: (email: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  userXP: number;
  addXP: (amount: number) => void;
  streak: number;
  toasts: Toast[];
  showToast: (message: string, type?: Toast['type']) => void;
  removeToast: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_THEME_KEY = 'mao_theme';
const STORAGE_SETTINGS_KEY = 'mao_settings_v1';
const STORAGE_PINYIN_KEY = 'mao_show_pinyin_v1';
const STORAGE_XP_KEY = 'mao_user_xp';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  // Settings state
  const [settings, setSettings] = useState<AppSettings>(() => {
    if (typeof window === 'undefined') return DEFAULT_SETTINGS;
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  // Global Pinyin visibility toggle
  const [showPinyin, setShowPinyin] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = localStorage.getItem(STORAGE_PINYIN_KEY);
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  // User state & Auth modal
  const [user, setUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [streak, setStreak] = useState<number>(0);

  // User XP
  const [userXP, setUserXP] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const saved = localStorage.getItem(STORAGE_XP_KEY);
      return saved ? parseInt(saved, 10) : 0;
    } catch {
      return 0;
    }
  });

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Refresh user and active stats on mount
  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await api.getCurrentUser();
      setUser(currentUser);

      // Check if localStorage has saved settings
      let savedTargetLang: TargetLanguage | null = null;
      try {
        const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.targetLanguage) {
            savedTargetLang = parsed.targetLanguage;
          }
        }
      } catch {
        // ignore
      }

      if (savedTargetLang) {
        // Maintain user's explicit local setting and ensure remote DB matches
        setSettings(prev => ({ ...prev, targetLanguage: savedTargetLang! }));
        if (currentUser && currentUser.preferred_language !== savedTargetLang) {
          api.updateUserSettings({ preferred_language: savedTargetLang }).catch(() => {});
        }
      } else if (currentUser && currentUser.preferred_language) {
        // If no explicit local setting exists, adopt remote preference
        setSettings(prev => {
          const updated = { ...prev, targetLanguage: currentUser.preferred_language };
          try {
            localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(updated));
          } catch {
            // ignore
          }
          return updated;
        });
      }

      const stats = await api.getDashboardStats();
      if (stats) {
        setStreak(stats.currentStreak || 0);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_THEME_KEY, theme);
  }, [theme]);

  // Sync Hanzi font size scaling with DOM attribute
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-hanzi-size', settings.hanziSize || 'large');
  }, [settings.hanziSize]);

  // Keyboard shortcut listener for 'P' (Pinyin Toggle)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        togglePinyin();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showPinyin]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const togglePinyin = () => {
    setShowPinyin(prev => {
      const next = !prev;
      localStorage.setItem(STORAGE_PINYIN_KEY, String(next));
      showToast(next ? 'Pinyin Display: Enabled (拼)' : 'Pinyin Display: Concealed (汉)', 'info');
      return next;
    });
  };

  const cycleHanziSize = () => {
    const sizes: HanziSize[] = ['standard', 'large', 'huge'];
    const current = settings.hanziSize || 'large';
    const nextIdx = (sizes.indexOf(current) + 1) % sizes.length;
    const nextSize = sizes[nextIdx];
    updateSettings({ hanziSize: nextSize });

    const labels: Record<HanziSize, string> = {
      standard: 'Character Size: Standard (标准 100%)',
      large: 'Character Size: Large (大号 115%)',
      huge: 'Character Size: Extra Large (特大 135%)',
    };
    showToast(labels[nextSize], 'info');
  };

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...partial };
      try {
        localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    // Asynchronously synchronize settings with backend user profile
    const remotePayload: {
      preferred_language?: TargetLanguage;
      tts_provider?: TTSProvider;
      daily_new_cards_limit?: number;
      daily_review_limit?: number;
      llm_config?: LLMConfig | null;
    } = {};

    if (partial.targetLanguage) remotePayload.preferred_language = partial.targetLanguage;
    if (partial.ttsProvider) remotePayload.tts_provider = partial.ttsProvider;
    if (partial.dailyNewLimit !== undefined) remotePayload.daily_new_cards_limit = partial.dailyNewLimit;
    if (partial.dailyReviewLimit !== undefined) remotePayload.daily_review_limit = partial.dailyReviewLimit;
    if (partial.llmConfig !== undefined) remotePayload.llm_config = partial.llmConfig;

    if (Object.keys(remotePayload).length > 0) {
      api.updateUserSettings(remotePayload).catch(() => {});
    }
  };

  const addXP = (amount: number) => {
    setUserXP(prev => {
      const next = prev + amount;
      localStorage.setItem(STORAGE_XP_KEY, next.toString());
      return next;
    });
  };

  const showToast = (message: string, type: Toast['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  // Detect OAuth callback auth_token in URL on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const authToken = params.get('auth_token');
      if (authToken) {
        setAuthToken(authToken);
        params.delete('auth_token');
        const newUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : '');
        window.history.replaceState({}, '', newUrl);
        refreshUser();
        showToast('Successfully authenticated with Sanctuary! 🏮', 'success');
      }
      const authError = params.get('error');
      if (authError) {
        showToast(`Authentication notice: ${authError.replace(/_/g, ' ')}`, 'warning');
        params.delete('error');
        const newUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : '');
        window.history.replaceState({}, '', newUrl);
      }
    }
  }, [refreshUser]);

  const register = async (payload: {
    email: string;
    password: string;
    name?: string;
    preferred_language?: TargetLanguage;
  }) => {
    const res = await api.register(payload);
    setUser(res.user);
    setIsAuthModalOpen(false);
    showToast(`Welcome to the sanctuary, ${res.user.name || res.user.email}! 🏮`, 'success');
    await refreshUser();
  };

  const login = async (payload: { email: string; password: string }) => {
    const res = await api.login(payload);
    setUser(res.user);
    setIsAuthModalOpen(false);
    showToast(`Welcome back, ${res.user.name || res.user.email}! 🐱`, 'success');
    await refreshUser();
  };

  const loginGuest = async () => {
    try {
      const res = await api.loginGuest();
      setUser(res.user);
      setIsAuthModalOpen(false);
      showToast('Welcome, Guest Scholar! 🐾', 'success');
      await refreshUser();
    } catch {
      showToast('Guest login failed', 'error');
    }
  };

  const loginDev = async (email: string, name?: string) => {
    try {
      const res = await api.loginDev(email, name);
      setUser(res.user);
      setIsAuthModalOpen(false);
      showToast(`Welcome back, ${res.user.name || res.user.email}! 🐱`, 'success');
      await refreshUser();
    } catch {
      showToast('Authentication failed', 'error');
    }
  };

  const logout = async () => {
    try {
      await api.logout();
      setUser(null);
      showToast('Signed out from sanctuary', 'info');
      await refreshUser();
    } catch {
      showToast('Logout failed', 'error');
    }
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        settings,
        updateSettings,
        showPinyin,
        togglePinyin,
        cycleHanziSize,
        user,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        register,
        login,
        loginGuest,
        loginDev,
        logout,
        refreshUser,
        userXP,
        addXP,
        streak,
        toasts,
        showToast,
        removeToast,
      }}
    >
      {children}
      {/* Toast floating notifications */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-temple-md text-sm font-medium transition-all animate-bounceSoft ${
              toast.type === 'success'
                ? 'bg-temple-jade-600 text-white'
                : toast.type === 'error'
                ? 'bg-temple-red-600 text-white'
                : toast.type === 'warning'
                ? 'bg-temple-gold-500 text-temple-paper-950 font-bold'
                : 'bg-temple-paper-900 text-white dark:bg-temple-night-800 dark:text-temple-night-50 border border-temple-paper-700 dark:border-temple-night-600'
            }`}
          >
            <span>🏮</span>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
};

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
