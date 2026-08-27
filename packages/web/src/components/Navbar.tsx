import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  LayoutDashboard,
  Layers,
  Brain,
  MessageSquare,
  Settings,
  Sun,
  Moon,
  Flame,
  Globe,
  User as UserIcon,
  LogOut,
  LogIn,
  Eye,
  EyeOff,
  BookOpen,
} from 'lucide-react';

export type NavTab = 'dashboard' | 'study' | 'vocab' | 'quiz' | 'tutor' | 'settings';

interface NavbarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, onTabChange }) => {
  const {
    theme,
    toggleTheme,
    settings,
    updateSettings,
    showPinyin,
    togglePinyin,
    user,
    openAuthModal,
    logout,
    streak,
  } = useApp();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const navItems: { id: NavTab; label: string; cnLabel: string; icon: React.FC<{ size?: number; className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', cnLabel: '仪表盘', icon: LayoutDashboard },
    { id: 'study', label: 'Study', cnLabel: '研习', icon: Layers },
    { id: 'vocab', label: 'Vocab', cnLabel: '词汇', icon: BookOpen },
    { id: 'quiz', label: 'AI Quiz', cnLabel: '殿试', icon: Brain },
    { id: 'tutor', label: 'Mao Tutor', cnLabel: '导师', icon: MessageSquare },
    { id: 'settings', label: 'Settings', cnLabel: '经阁', icon: Settings },
  ];

  const handleSelectTab = (tab: NavTab) => {
    onTabChange(tab);
  };

  const toggleLanguage = () => {
    updateSettings({
      targetLanguage: settings.targetLanguage === 'en' ? 'id' : 'en',
    });
  };

  return (
    <>
      {/* Top Pavilion Navbar */}
      <header className="sticky top-0 z-50 w-full bg-temple-paper-50/95 dark:bg-temple-night-950/95 backdrop-blur-md border-b border-temple-paper-200 dark:border-temple-night-800 shadow-temple-sm transition-colors duration-200">
        <div className="w-full max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 h-14 sm:h-18 flex items-center justify-between gap-1 sm:gap-4 overflow-hidden">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => handleSelectTab('dashboard')}
            aria-label="Mao Mandarin Home Dashboard"
            className="flex items-center gap-1.5 sm:gap-3 group text-left focus-visible:ring-2 focus-visible:ring-temple-red-500 focus-visible:outline-none rounded-2xl p-0.5 sm:p-1 transition-all active:scale-[0.98] shrink-0"
          >
            <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-temple-red-600 via-temple-red-500 to-temple-gold-500 flex items-center justify-center text-sm sm:text-xl shadow-md shadow-temple-red-500/25 group-hover:scale-105 transition-transform text-white shrink-0">
              <span className="font-chinese font-bold">猫</span>
            </div>
            <div className="whitespace-nowrap">
              <div className="flex items-center gap-1">
                <span className="seal-stamp text-[8px] sm:text-[10px] px-1 py-0 hidden md:inline-flex">殿堂</span>
                <span className="font-extrabold text-xs sm:text-base text-temple-paper-900 dark:text-temple-night-50 tracking-tight font-chinese">
                  <span className="inline sm:hidden">Mao</span>
                  <span className="hidden sm:inline">Mao Mandarin</span>
                </span>
              </div>
              <span className="hidden sm:block text-[9px] font-semibold text-temple-paper-600 dark:text-temple-night-400 tracking-wider uppercase -mt-0.5 font-montserrat">
                Temple SRS &amp; AI
              </span>
            </div>
          </button>

          {/* Desktop Nav Links (Visible on LG+ screens) */}
          <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-1 bg-temple-paper-100/90 dark:bg-temple-night-900/90 p-1.5 rounded-2xl border border-temple-paper-200 dark:border-temple-night-800 shadow-inner shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap focus-visible:ring-2 focus-visible:ring-temple-red-500 focus-visible:outline-none active:scale-[0.98] ${
                    isActive
                      ? 'bg-temple-paper-50 dark:bg-temple-night-800 text-temple-red-600 dark:text-temple-red-400 shadow-sm border border-temple-gold-500/30'
                      : 'text-temple-paper-700 hover:text-temple-paper-950 dark:text-temple-night-300 dark:hover:text-temple-night-50'
                  }`}
                >
                  <Icon size={14} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utility Controls (Ergonomic mobile & desktop buttons) */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 flex-nowrap">
            {/* Quick Pinyin Toggle Button */}
            <button
              type="button"
              onClick={togglePinyin}
              aria-label={showPinyin ? 'Pinyin is ON. Click to hide.' : 'Pinyin is HIDDEN. Click to reveal.'}
              title={showPinyin ? 'Pinyin is ON (Press P to hide)' : 'Pinyin is HIDDEN (Press P to reveal)'}
              className={`flex items-center justify-center min-w-[30px] sm:min-w-[38px] h-8 sm:h-9 px-1.5 sm:px-2 rounded-xl text-xs font-bold border transition-all whitespace-nowrap focus-visible:ring-2 focus-visible:ring-temple-red-500 focus-visible:outline-none active:scale-[0.98] shrink-0 ${
                showPinyin
                  ? 'bg-temple-paper-100 dark:bg-temple-night-800 text-temple-gold-700 dark:text-temple-gold-400 border-temple-gold-500/30'
                  : 'bg-temple-paper-200 dark:bg-temple-night-900 text-temple-paper-600 dark:text-temple-night-400 border-temple-paper-300 dark:border-temple-night-700 opacity-85'
              }`}
            >
              {showPinyin ? <Eye size={13} className="text-temple-gold-500" /> : <EyeOff size={13} />}
              <span className="font-chinese font-bold ml-1 text-[11px] sm:text-xs">{showPinyin ? '拼' : '汉'}</span>
            </button>

            {/* Streak pill (hidden on narrow screens < 380px to protect login visibility) */}
            <div
              title={`${streak} Days Study Streak`}
              className="hidden xs:flex items-center justify-center h-8 sm:h-9 px-1.5 sm:px-2.5 rounded-xl bg-temple-red-500/10 dark:bg-temple-red-950/30 text-temple-red-600 dark:text-temple-red-400 text-xs font-bold border border-temple-red-200/50 dark:border-temple-red-900/30 whitespace-nowrap shrink-0"
            >
              <Flame size={13} className="text-temple-red-500" />
              <span className="ml-1 text-[11px] sm:text-xs">{streak}d</span>
            </div>

            {/* Language Toggle (EN / ID) */}
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label="Switch primary translation language between English and Indonesian"
              title="Switch Language (EN / ID)"
              className="flex items-center justify-center min-w-[32px] sm:min-w-[38px] h-8 sm:h-9 px-1.5 sm:px-2 rounded-xl bg-temple-paper-100 hover:bg-temple-paper-200 dark:bg-temple-night-900 dark:hover:bg-temple-night-800 text-temple-paper-700 dark:text-temple-night-300 text-xs font-bold border border-temple-paper-200 dark:border-temple-night-800 transition-colors focus-visible:ring-2 focus-visible:ring-temple-red-500 focus-visible:outline-none active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <Globe size={13} className="text-temple-gold-500" />
              <span className="font-montserrat text-[10px] sm:text-[11px] ml-0.5 sm:ml-1">{settings.targetLanguage.toUpperCase()}</span>
            </button>

            {/* Dark / Light Mode */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to Light Temple Mode' : 'Switch to Dark Temple Mode'}
              title={theme === 'dark' ? 'Switch to Light Temple Mode' : 'Switch to Dark Temple Mode'}
              className="flex items-center justify-center min-w-[30px] sm:min-w-[36px] h-8 sm:h-9 p-1.5 rounded-xl bg-temple-paper-100 hover:bg-temple-paper-200 dark:bg-temple-night-900 dark:hover:bg-temple-night-800 text-temple-paper-700 dark:text-temple-night-300 border border-temple-paper-200 dark:border-temple-night-800 transition-colors focus-visible:ring-2 focus-visible:ring-temple-red-500 focus-visible:outline-none active:scale-[0.98] shrink-0"
            >
              {theme === 'dark' ? (
                <Sun size={14} className="text-temple-gold-400" />
              ) : (
                <Moon size={14} className="text-temple-paper-700" />
              )}
            </button>

            {/* Scholar Login / User Profile Dropdown */}
            {user ? (
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen(prev => !prev)}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Scholar Profile Menu"
                  className="flex items-center justify-center h-8 sm:h-9 pl-1 pr-1.5 sm:pr-2.5 py-1 rounded-xl sm:rounded-2xl bg-temple-paper-100 dark:bg-temple-night-800 border border-temple-paper-200 dark:border-temple-night-700 text-xs font-bold text-temple-paper-800 dark:text-temple-night-100 hover:border-temple-gold-500/50 transition-all focus-visible:ring-2 focus-visible:ring-temple-red-500 focus-visible:outline-none active:scale-[0.98] whitespace-nowrap"
                >
                  <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-temple-red-600 to-temple-gold-500 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                    {user.name ? user.name[0].toUpperCase() : '猫'}
                  </div>
                  <span className="hidden md:inline ml-1.5 max-w-[70px] truncate">{user.name || user.email.split('@')[0]}</span>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-temple-paper-50 dark:bg-temple-night-900 border-2 border-temple-paper-200 dark:border-temple-night-800 shadow-2xl p-2 z-50 text-xs space-y-1 animate-fadeIn">
                    <div className="px-3 py-2 border-b border-temple-paper-200 dark:border-temple-night-800 space-y-0.5">
                      <p className="font-bold text-temple-paper-900 dark:text-temple-night-50 truncate">
                        {user.name || 'Sanctuary Scholar'}
                      </p>
                      <p className="text-[11px] text-temple-paper-500 dark:text-temple-night-400 truncate">
                        {user.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        openAuthModal();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-temple-paper-700 dark:text-temple-night-300 hover:bg-temple-paper-100 dark:hover:bg-temple-night-800 font-medium"
                    >
                      <UserIcon size={14} className="text-temple-gold-500" />
                      <span>Switch Scholar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-temple-red-600 dark:text-temple-red-400 hover:bg-temple-red-50 dark:hover:bg-temple-red-950/30 font-medium"
                    >
                      <LogOut size={14} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="flex items-center justify-center h-8 sm:h-9 px-2 sm:px-3 rounded-xl bg-gradient-to-r from-temple-red-600 to-temple-red-700 hover:from-temple-red-700 hover:to-temple-red-800 text-white text-[11px] sm:text-xs font-bold shadow-sm shadow-temple-red-600/30 active:scale-95 transition-all whitespace-nowrap shrink-0 z-10"
              >
                <LogIn size={13} />
                <span className="ml-1">Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-temple-paper-50/95 dark:bg-temple-night-950/95 backdrop-blur-xl border-t border-temple-paper-200 dark:border-temple-night-800 shadow-2xl px-1 py-1 flex items-center justify-around pb-safe"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl transition-all min-w-[56px] min-h-[48px] focus-visible:ring-2 focus-visible:ring-temple-red-500 focus-visible:outline-none active:scale-95 ${
                isActive
                  ? 'text-temple-red-600 dark:text-temple-red-400 font-bold'
                  : 'text-temple-paper-600 dark:text-temple-night-400 hover:text-temple-paper-900 dark:hover:text-temple-night-100'
              }`}
            >
              <div className={`p-1 rounded-xl transition-colors ${isActive ? 'bg-temple-red-500/15 dark:bg-temple-red-950/60 shadow-sm' : ''}`}>
                <Icon size={19} />
              </div>
              <span className="text-[10px] font-chinese leading-none mt-0.5 font-bold">{item.cnLabel}</span>
              <span className="text-[9px] font-medium leading-none opacity-75 font-montserrat mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
