import React, { useState } from 'react';
import {
  Download,
  Share2,
  PlusSquare,
  X,
  CheckCircle2,
  WifiOff,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import { usePWAInstall } from '../lib/pwa';

export const InstallPrompt: React.FC = () => {
  const {
    isInstallable,
    isInstalled,
    isIOSDevice,
    isOnline,
    isUpdateAvailable,
    isDismissed,
    promptInstall,
    updateApp,
    dismissInstallPrompt,
  } = usePWAInstall();

  const [showIOSModal, setShowIOSModal] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  const handleInstallClick = async () => {
    if (isIOSDevice) {
      setShowIOSModal(true);
      return;
    }

    setIsInstalling(true);
    try {
      await promptInstall();
    } finally {
      setIsInstalling(false);
    }
  };

  return (
    <>
      {/* 1. Offline Mode Floating Talisman Pill */}
      {!isOnline && (
        <div className="fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 z-50 animate-bounce-soft px-3">
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-temple-gold-500/95 text-temple-paper-950 font-medium text-xs shadow-gold-glow backdrop-blur-md border border-temple-gold-300">
            <WifiOff size={14} className="animate-pulse text-temple-paper-950" />
            <span>Temple Offline Mode Active · Study cards available from cache</span>
          </div>
        </div>
      )}

      {/* 2. Service Worker Update Notification Banner */}
      {isUpdateAvailable && (
        <div className="fixed bottom-20 lg:bottom-4 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-50 animate-float">
          <div className="p-4 rounded-2xl bg-temple-paper-100 dark:bg-temple-night-800 border-2 border-temple-gold-400 dark:border-temple-gold-500 shadow-temple-lg backdrop-blur-md">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-temple-gold-500 text-temple-paper-950">
                <RefreshCw size={20} className="animate-spin" />
              </div>
              <div className="flex-1">
                <div className="font-bold text-sm text-temple-paper-900 dark:text-temple-night-50 flex items-center gap-1.5">
                  <span>New Scroll Unrolled</span>
                  <span className="seal-stamp text-[10px] px-1 py-0">新</span>
                </div>
                <p className="text-xs text-temple-paper-600 dark:text-temple-night-300 mt-0.5">
                  A new version of Mao Mandarin is ready with improved flashcards and offline performance.
                </p>
                <button
                  onClick={updateApp}
                  className="mt-3 inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-temple-red-600 to-temple-red-500 hover:from-temple-red-500 hover:to-temple-red-400 text-white text-xs font-semibold shadow-seal-glow transition-all active:scale-95"
                >
                  <RefreshCw size={13} />
                  <span>Update &amp; Refresh</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Install App Floating Temple Banner (Positioned safely above bottom nav) */}
      {isInstallable && !isDismissed && !isInstalled && (
        <div className="fixed bottom-20 lg:bottom-4 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-40 transition-all duration-300 animate-fadeIn">
          <div className="relative p-4 sm:p-5 rounded-3xl bg-temple-paper-100/95 dark:bg-temple-night-900/95 border border-temple-paper-300 dark:border-temple-night-700 shadow-temple-lg backdrop-blur-md overflow-hidden">
            {/* Background Temple Accent Glow */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-temple-gold-400/20 to-transparent rounded-bl-full pointer-events-none" />

            {/* Dismiss Button */}
            <button
              onClick={dismissInstallPrompt}
              aria-label="Dismiss install banner"
              className="absolute top-3 right-3 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-temple-paper-500 hover:text-temple-paper-800 dark:text-temple-night-400 dark:hover:text-temple-night-100 hover:bg-temple-paper-200 dark:hover:bg-temple-night-800 transition-colors"
            >
              <X size={16} />
            </button>

            <div className="flex items-start gap-3 sm:gap-3.5">
              {/* App Icon */}
              <div className="relative flex-shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-2xl overflow-hidden shadow-md border border-temple-gold-500/40 bg-temple-red-500 flex items-center justify-center">
                <img
                  src="/icons/icon-192.png"
                  alt="Mao Mandarin App Icon"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <span className="absolute text-2xl select-none">🐱</span>
              </div>

              <div className="flex-1 pr-6">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm text-temple-paper-900 dark:text-temple-night-50">
                    Install Mao Mandarin
                  </h3>
                  <span className="seal-stamp text-[9px] px-1 py-0">猫</span>
                </div>
                <p className="text-xs text-temple-paper-600 dark:text-temple-night-300 mt-1 leading-relaxed">
                  Install on home screen for full-screen offline SRS study and swift access.
                </p>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    onClick={handleInstallClick}
                    disabled={isInstalling}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-temple-red-600 to-temple-red-500 hover:from-temple-red-500 hover:to-temple-red-400 text-white text-xs font-semibold shadow-seal-glow transition-all active:scale-95 disabled:opacity-50"
                  >
                    {isIOSDevice ? (
                      <>
                        <Smartphone size={13} />
                        <span>Install on iOS</span>
                      </>
                    ) : (
                      <>
                        <Download size={13} />
                        <span>{isInstalling ? 'Installing...' : 'Install App'}</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={dismissInstallPrompt}
                    className="min-h-[38px] px-2.5 py-1.5 text-xs text-temple-paper-600 dark:text-temple-night-400 hover:text-temple-paper-900 dark:hover:text-temple-night-100 font-medium transition-colors"
                  >
                    Later
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. iOS "Add to Home Screen" Instruction Modal */}
      {showIOSModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-temple-night-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-sm max-h-[90dvh] overflow-y-auto p-5 sm:p-6 rounded-3xl bg-temple-paper-50 dark:bg-temple-night-900 border border-temple-paper-200 dark:border-temple-night-800 shadow-temple-lg">
            {/* Close Button */}
            <button
              onClick={() => setShowIOSModal(false)}
              className="absolute top-4 right-4 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-temple-paper-500 dark:text-temple-night-400 hover:bg-temple-paper-200 dark:hover:bg-temple-night-800 transition-colors"
              aria-label="Close iOS guide"
            >
              <X size={18} />
            </button>

            {/* Header */}
            <div className="text-center mb-4 sm:mb-5">
              <div className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-temple-red-600 to-temple-red-400 text-white shadow-seal-glow mb-2.5">
                <span className="text-2xl sm:text-3xl">🐱</span>
              </div>
              <h3 className="font-bold text-base sm:text-lg text-temple-paper-900 dark:text-temple-night-50 flex items-center justify-center gap-1.5">
                <span>Install on iOS Safari</span>
                <span className="seal-stamp text-[10px] px-1 py-0">苹果</span>
              </h3>
              <p className="text-xs text-temple-paper-600 dark:text-temple-night-400 mt-1">
                Follow these 3 easy steps to add Mao Mandarin to your iPhone or iPad home screen:
              </p>
            </div>

            {/* Step-by-Step Instructions */}
            <div className="space-y-3 my-3 sm:my-4">
              {/* Step 1 */}
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-temple-paper-100 dark:bg-temple-night-800 border border-temple-paper-200 dark:border-temple-night-700/60">
                <div className="flex-shrink-0 w-7 h-7 rounded-xl bg-temple-red-100 dark:bg-temple-red-950/60 text-temple-red-600 dark:text-temple-red-400 font-bold text-xs flex items-center justify-center border border-temple-red-200 dark:border-temple-red-800/40">
                  1
                </div>
                <div className="flex-1 text-xs">
                  <div className="font-semibold text-temple-paper-800 dark:text-temple-night-200 flex items-center gap-1.5">
                    <span>Tap the Share button</span>
                    <Share2 size={13} className="text-temple-gold-600 dark:text-temple-gold-400 inline" />
                  </div>
                  <p className="text-temple-paper-600 dark:text-temple-night-400 mt-0.5">
                    In the Safari bottom toolbar (or top bar on iPad), tap the Share icon.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-temple-paper-100 dark:bg-temple-night-800 border border-temple-paper-200 dark:border-temple-night-700/60">
                <div className="flex-shrink-0 w-7 h-7 rounded-xl bg-temple-gold-100 dark:bg-temple-gold-950/60 text-temple-gold-600 dark:text-temple-gold-400 font-bold text-xs flex items-center justify-center border border-temple-gold-200 dark:border-temple-gold-800/40">
                  2
                </div>
                <div className="flex-1 text-xs">
                  <div className="font-semibold text-temple-paper-800 dark:text-temple-night-200 flex items-center gap-1.5">
                    <span>Select "Add to Home Screen"</span>
                    <PlusSquare size={13} className="text-temple-gold-600 dark:text-temple-gold-400 inline" />
                  </div>
                  <p className="text-temple-paper-600 dark:text-temple-night-400 mt-0.5">
                    Scroll down through the share sheet options and tap <strong>Add to Home Screen</strong>.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-temple-paper-100 dark:bg-temple-night-800 border border-temple-paper-200 dark:border-temple-night-700/60">
                <div className="flex-shrink-0 w-7 h-7 rounded-xl bg-temple-jade-100 dark:bg-temple-jade-950/60 text-temple-jade-600 dark:text-temple-jade-400 font-bold text-xs flex items-center justify-center border border-temple-jade-200 dark:border-temple-jade-800/40">
                  3
                </div>
                <div className="flex-1 text-xs">
                  <div className="font-semibold text-temple-paper-800 dark:text-temple-night-200">
                    Tap "Add" to confirm
                  </div>
                  <p className="text-temple-paper-600 dark:text-temple-night-400 mt-0.5">
                    Tap the <strong>Add</strong> button in the top-right corner.
                  </p>
                </div>
              </div>
            </div>

            {/* Got It CTA */}
            <button
              onClick={() => setShowIOSModal(false)}
              className="w-full min-h-[44px] mt-2 py-2.5 rounded-2xl bg-gradient-to-r from-temple-red-600 to-temple-red-500 hover:from-temple-red-500 hover:to-temple-red-400 text-white font-semibold text-xs shadow-seal-glow transition-all active:scale-95"
            >
              Got it, unroll the scroll!
            </button>
          </div>
        </div>
      )}
    </>
  );
};

/**
 * Reusable Install Button for Settings or Navigation
 */
export const PWAInstallButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { isInstalled, isIOSDevice, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl bg-temple-jade-50 dark:bg-temple-jade-950/50 text-temple-jade-600 dark:text-temple-jade-400 border border-temple-jade-300 dark:border-temple-jade-800/60 text-xs font-medium ${className}`}>
        <CheckCircle2 size={13} />
        <span>Installed App Mode</span>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={async () => {
          if (isIOSDevice) {
            setShowIOSGuide(true);
          } else {
            await promptInstall();
          }
        }}
        className={`inline-flex items-center gap-2 min-h-[38px] px-3.5 py-2 rounded-xl bg-temple-paper-100 hover:bg-temple-paper-200 dark:bg-temple-night-800 dark:hover:bg-temple-night-700 text-temple-paper-800 dark:text-temple-night-100 border border-temple-paper-300 dark:border-temple-night-600 text-xs font-medium shadow-temple-sm transition-all active:scale-95 ${className}`}
      >
        <Download size={14} className="text-temple-gold-500" />
        <span>Install Mao PWA</span>
      </button>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-temple-night-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-sm max-h-[90dvh] overflow-y-auto p-5 sm:p-6 rounded-3xl bg-temple-paper-50 dark:bg-temple-night-900 border border-temple-paper-200 dark:border-temple-night-800 shadow-temple-lg">
            <button
              onClick={() => setShowIOSGuide(false)}
              className="absolute top-4 right-4 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-temple-paper-500 dark:text-temple-night-400 hover:bg-temple-paper-200 dark:hover:bg-temple-night-800"
              aria-label="Close guide"
            >
              <X size={18} />
            </button>
            <h3 className="font-bold text-base text-temple-paper-900 dark:text-temple-night-50 mb-2">
              iOS Installation
            </h3>
            <p className="text-xs text-temple-paper-600 dark:text-temple-night-300 mb-4">
              Tap the Safari <strong>Share</strong> button and choose <strong>"Add to Home Screen"</strong>.
            </p>
            <button
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[40px] py-2 rounded-xl bg-temple-red-500 text-white text-xs font-semibold active:scale-95"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
