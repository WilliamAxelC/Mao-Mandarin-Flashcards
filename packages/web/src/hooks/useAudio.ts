import { useState, useEffect, useCallback, useRef } from 'react';
import { useApp } from '../context/AppContext';

export interface UseAudioReturn {
  play: (text: string, overrideSpeed?: number) => Promise<void>;
  stop: () => void;
  isPlaying: boolean;
  isLoading: boolean;
  speed: number;
  setSpeed: (speed: number) => void;
}

export function useAudio(): UseAudioReturn {
  const { settings } = useApp();
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(settings.voiceSpeed || 1.0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (synthRef.current) {
      synthRef.current.cancel();
    }
    setIsPlaying(false);
    setIsLoading(false);
  }, []);

  const playWebSpeech = useCallback((text: string, rate: number): Promise<void> => {
    return new Promise((resolve) => {
      if (!synthRef.current) {
        setIsPlaying(false);
        setIsLoading(false);
        resolve();
        return;
      }

      synthRef.current.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      utterance.rate = Math.max(0.5, Math.min(2.0, rate));
      utterance.pitch = 1.0;

      // Select high quality Chinese voice if available
      const voices = synthRef.current.getVoices();
      const zhVoice = voices.find(v => v.lang === 'zh-CN' || v.lang.startsWith('zh') || v.name.includes('Chinese'));
      if (zhVoice) {
        utterance.voice = zhVoice;
      }

      utterance.onstart = () => {
        setIsLoading(false);
        setIsPlaying(true);
      };

      utterance.onend = () => {
        setIsPlaying(false);
        resolve();
      };

      utterance.onerror = () => {
        setIsPlaying(false);
        setIsLoading(false);
        resolve();
      };

      currentUtteranceRef.current = utterance;
      synthRef.current.speak(utterance);
    });
  }, []);

  const play = useCallback(
    async (text: string, overrideSpeed?: number): Promise<void> => {
      if (!text || text.trim() === '') return;

      stop();
      setIsLoading(true);

      const effectiveSpeed = overrideSpeed ?? speed;

      if (settings.ttsProvider === 'edge_tts') {
        try {
          const ttsUrl = `/api/tts?text=${encodeURIComponent(text)}&voice=zh-CN-XiaoxiaoNeural&rate=${effectiveSpeed}`;
          const audio = new Audio(ttsUrl);
          audio.playbackRate = effectiveSpeed;
          audioRef.current = audio;

          audio.oncanplaythrough = () => {
            setIsLoading(false);
            setIsPlaying(true);
          };

          audio.onended = () => {
            setIsPlaying(false);
            audioRef.current = null;
          };

          audio.onerror = async () => {
            // Edge TTS failed or backend is unreachable, fallback to browser Web Speech API
            audioRef.current = null;
            await playWebSpeech(text, effectiveSpeed);
          };

          await audio.play();
          return;
        } catch {
          // Fallback to Web Speech
          await playWebSpeech(text, effectiveSpeed);
          return;
        }
      } else {
        await playWebSpeech(text, effectiveSpeed);
      }
    },
    [settings.ttsProvider, speed, stop, playWebSpeech]
  );

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    play,
    stop,
    isPlaying,
    isLoading,
    speed,
    setSpeed,
  };
}
