import { useState, useEffect, useCallback } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
    appinstalled: Event;
  }
}

const DISMISS_KEY = 'mao_pwa_install_dismissed_at';
const DISMISS_DURATION_DAYS = 7;

/**
 * Detects if the current user agent is running on iOS (iPhone, iPad, iPod)
 */
export function isIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIPhoneOrIPod = /iPhone|iPod/.test(ua);
  const isIPad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isIPhoneOrIPod || isIPad;
}

/**
 * Detects if running on Safari browser
 */
export function isSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return /Safari/.test(ua) && !/Chrome|CriOS|FxiOS|EdgiOS/.test(ua);
}

/**
 * Detects if app is running in Standalone (installed PWA) mode
 */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const isMatchMediaStandalone = window.matchMedia('(display-mode: standalone)').matches;
  const isNavStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  const isFullscreen = window.matchMedia('(display-mode: fullscreen)').matches;
  const isMinimalUI = window.matchMedia('(display-mode: minimal-ui)').matches;
  return isMatchMediaStandalone || isNavStandalone || isFullscreen || isMinimalUI;
}

/**
 * Service Worker Registration & Lifecycle Management
 */
let updateWaitingWorker: ServiceWorker | null = null;
const updateListeners = new Set<(waitingWorker: ServiceWorker) => void>();

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  // Only register over HTTPS or localhost
  const isSecure =
    window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  if (!isSecure) {
    console.info('[PWA] Service Worker skipped: insecure context');
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });

    console.info('[PWA] Service Worker registered successfully, scope:', registration.scope);

    // Check if an update is already waiting
    if (registration.waiting) {
      updateWaitingWorker = registration.waiting;
      notifyUpdateListeners(registration.waiting);
    }

    // Listen for new service worker installation
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;
      if (newWorker) {
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            updateWaitingWorker = newWorker;
            notifyUpdateListeners(newWorker);
          }
        });
      }
    });

    // Check for updates when page regains visibility
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && registration) {
        registration.update().catch(() => {});
      }
    });

    // Periodically check for updates (every 60 minutes)
    setInterval(() => {
      registration.update().catch(() => {});
    }, 60 * 60 * 1000);

    return registration;
  } catch (error) {
    console.warn('[PWA] Service Worker registration failed:', error);
    return null;
  }
}

function notifyUpdateListeners(worker: ServiceWorker) {
  updateListeners.forEach((listener) => listener(worker));
}

export function onServiceWorkerUpdate(callback: (worker: ServiceWorker) => void): () => void {
  updateListeners.add(callback);
  if (updateWaitingWorker) {
    callback(updateWaitingWorker);
  }
  return () => {
    updateListeners.delete(callback);
  };
}

/**
 * Triggers the waiting Service Worker to skipWaiting and reloads the page
 */
export function applyServiceWorkerUpdate(): void {
  if (updateWaitingWorker) {
    updateWaitingWorker.postMessage({ type: 'SKIP_WAITING' });
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    window.location.reload();
  });
}

/**
 * React Hook: usePWAInstall
 * Provides complete install prompt state, online/offline detection, and update notifications
 */
export interface UsePWAReturn {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOSDevice: boolean;
  isSafariBrowser: boolean;
  isOnline: boolean;
  isUpdateAvailable: boolean;
  isDismissed: boolean;
  promptInstall: () => Promise<boolean>;
  updateApp: () => void;
  dismissInstallPrompt: () => void;
  resetDismissal: () => void;
}

export function usePWAInstall(): UsePWAReturn {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isStandalone());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isUpdateAvailable, setIsUpdateAvailable] = useState<boolean>(false);
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const dismissedAt = localStorage.getItem(DISMISS_KEY);
    if (!dismissedAt) return false;
    const daysSince = (Date.now() - parseInt(dismissedAt, 10)) / (1000 * 60 * 60 * 24);
    return daysSince < DISMISS_DURATION_DAYS;
  });

  const isIOSDevice = isIOS();
  const isSafariBrowser = isSafari();

  // Listen for beforeinstallprompt
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: BeforeInstallPromptEvent) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsInstalled(true);
      console.info('[PWA] Mao Mandarin installed successfully!');
    };

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Watch display-mode media query
    const matchMediaStandalone = window.matchMedia('(display-mode: standalone)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setIsInstalled(e.matches || isStandalone());
    };
    matchMediaStandalone.addEventListener('change', handleMediaChange);

    // Subscribe to SW updates
    const unsubscribeUpdates = onServiceWorkerUpdate(() => {
      setIsUpdateAvailable(true);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      matchMediaStandalone.removeEventListener('change', handleMediaChange);
      unsubscribeUpdates();
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) {
      return false;
    }

    try {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
        return true;
      }
      return false;
    } catch (err) {
      console.error('[PWA] Error displaying install prompt:', err);
      return false;
    }
  }, [deferredPrompt]);

  const updateApp = useCallback(() => {
    applyServiceWorkerUpdate();
  }, []);

  const dismissInstallPrompt = useCallback(() => {
    setIsDismissed(true);
    localStorage.setItem(DISMISS_KEY, Date.now().toString());
  }, []);

  const resetDismissal = useCallback(() => {
    setIsDismissed(false);
    localStorage.removeItem(DISMISS_KEY);
  }, []);

  const isInstallable = (!isInstalled && (deferredPrompt !== null || (isIOSDevice && !isStandalone())));

  return {
    isInstallable,
    isInstalled,
    isIOSDevice,
    isSafariBrowser,
    isOnline,
    isUpdateAvailable,
    isDismissed,
    promptInstall,
    updateApp,
    dismissInstallPrompt,
    resetDismissal,
  };
}
