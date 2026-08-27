import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  Sparkles,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User as UserIcon,
  ArrowRight,
  Compass,
  AlertCircle,
  LogIn,
  UserPlus,
} from 'lucide-react';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    login,
    register,
    loginGuest,
    settings,
    updateSettings,
  } = useApp();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    if (!password || password.length < 6) {
      setErrorMessage('Password must be at least 6 characters in length.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        await login({ email: trimmedEmail, password });
      } else {
        await register({
          email: trimmedEmail,
          password,
          name: name.trim() || undefined,
          preferred_language: settings.targetLanguage,
        });
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication error. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthLogin = (provider: 'google' | 'github') => {
    window.location.href = `/api/auth/${provider}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-temple-night-950/80 backdrop-blur-md animate-fadeIn"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl bg-temple-paper-50 dark:bg-temple-night-900 border-2 border-temple-gold-500/40 dark:border-temple-gold-500/30 shadow-2xl p-5 sm:p-8 space-y-5 text-temple-paper-900 dark:text-temple-night-50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative Temple Roof Corner Pattern */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-temple-gold-500/15 via-temple-red-500/10 to-transparent pointer-events-none rounded-bl-full" />
        <div className="absolute -left-10 -bottom-10 opacity-5 dark:opacity-10 text-9xl select-none pointer-events-none font-chinese">
          殿
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute top-4 right-4 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-temple-paper-500 hover:text-temple-red-600 dark:text-temple-night-400 dark:hover:text-temple-red-400 hover:bg-temple-paper-200/50 dark:hover:bg-temple-night-800 transition-colors"
          title="Close Modal"
          aria-label="Close Modal"
        >
          <X size={18} />
        </button>

        {/* Header with Cinnabar Seal */}
        <div className="text-center space-y-1.5 pt-2 sm:pt-0">
          <div className="inline-flex items-center gap-2">
            <span className="seal-stamp text-xs sm:text-sm">貓 · 登入</span>
            <span className="text-[11px] sm:text-xs uppercase tracking-widest font-bold text-temple-gold-600 dark:text-temple-gold-400">
              Sanctuary Gateway
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black font-chinese tracking-wide text-temple-paper-950 dark:text-temple-night-50">
            {mode === 'signin' ? 'Welcome Back, Scholar' : 'Begin Your Scholar Journey'}
          </h2>
          <p className="text-xs text-temple-paper-600 dark:text-temple-night-300">
            {mode === 'signin'
              ? 'Access your preserved SRS memory curves, streak, and personalized tutor.'
              : 'Create a permanent sanctuary scroll to sync progress across all your devices.'}
          </p>
        </div>

        {/* Tab Switcher (Sign In vs Create Account) */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-temple-paper-200/70 dark:bg-temple-night-800 border border-temple-paper-300 dark:border-temple-night-700 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMessage(null);
            }}
            className={`min-h-[38px] rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              mode === 'signin'
                ? 'bg-white dark:bg-temple-night-950 text-temple-red-600 dark:text-temple-red-400 shadow-sm font-extrabold'
                : 'text-temple-paper-600 dark:text-temple-night-400 hover:text-temple-paper-900'
            }`}
          >
            <LogIn size={14} />
            <span>Sign In (登入)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMessage(null);
            }}
            className={`min-h-[38px] rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              mode === 'signup'
                ? 'bg-white dark:bg-temple-night-950 text-temple-red-600 dark:text-temple-red-400 shadow-sm font-extrabold'
                : 'text-temple-paper-600 dark:text-temple-night-400 hover:text-temple-paper-900'
            }`}
          >
            <UserPlus size={14} />
            <span>Create Account (注册)</span>
          </button>
        </div>

        {/* OAuth Buttons */}
        <div className="space-y-2.5">
          {/* Google */}
          <button
            type="button"
            onClick={() => handleOAuthLogin('google')}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-white dark:bg-temple-night-800 hover:bg-temple-paper-100 dark:hover:bg-temple-night-700 text-temple-paper-900 dark:text-temple-night-50 font-bold text-xs sm:text-sm border border-temple-paper-300 dark:border-temple-night-700 shadow-sm flex items-center justify-center gap-2.5 transition-all active:scale-[0.99]"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          {/* GitHub */}
          <button
            type="button"
            onClick={() => handleOAuthLogin('github')}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-temple-paper-900 dark:bg-temple-night-950 hover:bg-temple-paper-800 text-white font-bold text-xs sm:text-sm border border-temple-paper-800 dark:border-temple-night-800 shadow-sm flex items-center justify-center gap-2.5 transition-all active:scale-[0.99]"
          >
            <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span>Continue with GitHub</span>
          </button>
        </div>

        {/* Divider */}
        <div className="relative flex items-center justify-center">
          <div className="w-full border-t border-temple-paper-300 dark:border-temple-night-700" />
          <span className="absolute px-3 bg-temple-paper-50 dark:bg-temple-night-900 text-[11px] font-bold text-temple-paper-500 dark:text-temple-night-400 uppercase tracking-widest font-chinese">
            或 · Email &amp; Password
          </span>
        </div>

        {/* Error Alert with Smart Action */}
        {errorMessage && (
          <div className="p-3 rounded-2xl bg-temple-red-50 dark:bg-temple-red-950/40 border border-temple-red-300 dark:border-temple-red-800 text-temple-red-700 dark:text-temple-red-300 text-xs flex flex-col gap-1.5 animate-fadeIn">
            <div className="flex items-start gap-2">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
            {mode === 'signin' && (errorMessage.includes('Create Account') || errorMessage.includes('No account')) && (
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMessage(null);
                }}
                className="self-start text-[11px] font-bold text-temple-red-600 dark:text-temple-red-400 hover:underline inline-flex items-center gap-1 mt-0.5"
              >
                <span>Click here to Create Account (注册)</span>
                <ArrowRight size={12} />
              </button>
            )}
            {mode === 'signup' && errorMessage.includes('Sign In') && (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMessage(null);
                }}
                className="self-start text-[11px] font-bold text-temple-red-600 dark:text-temple-red-400 hover:underline inline-flex items-center gap-1 mt-0.5"
              >
                <span>Click here to Sign In (登入)</span>
                <ArrowRight size={12} />
              </button>
            )}
          </div>
        )}

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div className="relative">
              <UserIcon size={15} className="absolute left-3.5 top-3.5 text-temple-gold-600 dark:text-temple-gold-400" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Scholar Name (Optional)"
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-temple-night-800 text-temple-paper-900 dark:text-temple-night-50 placeholder-temple-paper-400 dark:placeholder-temple-night-500 text-xs sm:text-sm border border-temple-paper-300 dark:border-temple-night-700 outline-none focus:ring-2 focus:ring-temple-red-500 transition-all"
              />
            </div>
          )}

          <div className="relative">
            <Mail size={15} className="absolute left-3.5 top-3.5 text-temple-gold-600 dark:text-temple-gold-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Scholar Email (e.g. scholar@temple.cn)"
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-temple-night-800 text-temple-paper-900 dark:text-temple-night-50 placeholder-temple-paper-400 dark:placeholder-temple-night-500 text-xs sm:text-sm border border-temple-paper-300 dark:border-temple-night-700 outline-none focus:ring-2 focus:ring-temple-red-500 transition-all"
            />
          </div>

          <div className="relative">
            <Lock size={15} className="absolute left-3.5 top-3.5 text-temple-gold-600 dark:text-temple-gold-400" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'signup' ? 'Create Password (min 6 characters)' : 'Enter Password'}
              className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-2xl bg-white dark:bg-temple-night-800 text-temple-paper-900 dark:text-temple-night-50 placeholder-temple-paper-400 dark:placeholder-temple-night-500 text-xs sm:text-sm border border-temple-paper-300 dark:border-temple-night-700 outline-none focus:ring-2 focus:ring-temple-red-500 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(prev => !prev)}
              className="absolute right-3.5 top-3.5 text-temple-paper-400 hover:text-temple-paper-700 dark:hover:text-temple-night-200"
              title={showPassword ? 'Hide Password' : 'Show Password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {mode === 'signup' && (
            <div className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-temple-paper-100 dark:bg-temple-night-800/80 border border-temple-paper-200 dark:border-temple-night-700 text-xs">
              <span className="font-semibold text-temple-paper-700 dark:text-temple-night-300 flex items-center gap-1.5">
                <Compass size={13} className="text-temple-gold-500" />
                Study Language:
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => updateSettings({ targetLanguage: 'en' })}
                  className={`min-h-[28px] px-2.5 py-0.5 rounded-lg font-bold transition-all ${
                    settings.targetLanguage === 'en'
                      ? 'bg-temple-red-600 text-white shadow-sm'
                      : 'text-temple-paper-600 dark:text-temple-night-400 hover:bg-temple-paper-200 dark:hover:bg-temple-night-700'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ targetLanguage: 'id' })}
                  className={`min-h-[28px] px-2.5 py-0.5 rounded-lg font-bold transition-all ${
                    settings.targetLanguage === 'id'
                      ? 'bg-temple-red-600 text-white shadow-sm'
                      : 'text-temple-paper-600 dark:text-temple-night-400 hover:bg-temple-paper-200 dark:hover:bg-temple-night-700'
                  }`}
                >
                  Indonesia
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !email.trim() || !password}
            className="w-full min-h-[48px] py-3 rounded-2xl bg-gradient-to-r from-temple-red-600 to-temple-red-700 hover:from-temple-red-700 hover:to-temple-red-800 text-white font-bold text-xs sm:text-sm shadow-temple-md shadow-temple-red-600/30 flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            <span>
              {loading
                ? mode === 'signin'
                  ? 'Signing In...'
                  : 'Creating Scroll...'
                : mode === 'signin'
                ? 'Sign In with Password'
                : 'Create Scholar Account'}
            </span>
            <ArrowRight size={14} />
          </button>
        </form>

        {/* Guest & Fast Access Links */}
        <div className="pt-3 flex flex-col items-center gap-1 border-t border-temple-paper-200 dark:border-temple-night-800">
          <button
            type="button"
            onClick={loginGuest}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 text-xs font-bold text-temple-gold-700 dark:text-temple-gold-400 hover:underline"
          >
            <Sparkles size={13} />
            <span>Continue as Guest Pilgrim (Instant Access)</span>
          </button>
        </div>
      </div>
    </div>
  );
};

