import React from 'react';
import { Navbar, NavTab } from './Navbar';
import { AuthModal } from './AuthModal';
import { TempleAtmosphere } from './TempleAtmosphere';
import { InstallPrompt } from './InstallPrompt';
import { Sparkles } from 'lucide-react';

interface LayoutProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onTabChange,
  children,
}) => {
  return (
    <div className="relative min-h-screen flex flex-col bg-temple-paper-50 dark:bg-temple-night-950 text-temple-paper-900 dark:text-temple-night-50 transition-colors duration-300 overflow-x-hidden">
      {/* Temple Atmospheric Elements (Grounded bottom terrain, Day/Night sky backdrop, Swaying lanterns, Upper clouds, Falling petals) */}
      <TempleAtmosphere />

      {/* Sticky Top Nav */}
      <Navbar activeTab={activeTab} onTabChange={onTabChange} />

      {/* Main Page Body with safe bottom padding for fixed mobile bottom nav */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 pb-24 lg:pb-8">
        {children}
      </main>

      {/* Progressive Web App Install & Offline Banners */}
      <InstallPrompt />

      {/* Auth Modal / Sanctuary Login */}
      <AuthModal />

      {/* Footer with Temple Seal (Hidden on mobile to yield to bottom nav) */}
      <footer className="hidden lg:block w-full border-t border-temple-paper-200 dark:border-temple-night-800/80 py-6 bg-temple-paper-100/60 dark:bg-temple-night-900/60 backdrop-blur-sm text-xs text-temple-paper-600 dark:text-temple-night-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="seal-stamp text-[10px] px-1 py-0">貓</span>
            <span className="font-bold text-temple-paper-800 dark:text-temple-night-200 font-chinese">
              Mao Mandarin · 寺院学堂
            </span>
            <span>— Spaced Repetition &amp; Pedagogical AI Tutor</span>
          </div>

          <div className="flex items-center gap-1.5 font-medium">
            <span>温故而知新</span>
            <Sparkles size={12} className="text-temple-gold-500" />
            <span>Mastering Chinese character by character</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
