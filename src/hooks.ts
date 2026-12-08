import { useCallback, useEffect, useRef, useState } from 'react';
import { liveQuery } from 'dexie';
import { detectSpeechLang, pickSpeechVoice, splitSpeechChunks } from './engine/speech';
import type { Lang } from './types';

export function useLive<T>(query: () => Promise<T>, deps: unknown[], initial: T): T {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    const sub = liveQuery(query).subscribe({ next: setValue, error: console.error });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

const hasSpeechSynthesis = typeof window !== 'undefined' && 'speechSynthesis' in window;
export const canSpeak = hasSpeechSynthesis;

export function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef(0);
  const timerRef = useRef<number | undefined>(undefined);

  const cleanup = useCallback(() => {
    window.clearTimeout(timerRef.current);
    timerRef.current = undefined;
    if (hasSpeechSynthesis) {
      speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    if (!hasSpeechSynthesis) return () => cleanup();
    // Warm up voice list in Chromium/WebKit browsers where getVoices() loads asynchronously.
    speechSynthesis.getVoices();
    const onVoices = () => speechSynthesis.getVoices();
    speechSynthesis.addEventListener?.('voiceschanged', onVoices);
    return () => {
      speechSynthesis.removeEventListener?.('voiceschanged', onVoices);
      sessionRef.current++;
      cleanup();
    };
  }, [cleanup]);

  const stop = useCallback(() => {
    sessionRef.current++;
    cleanup();
    setSpeaking(false);
  }, [cleanup]);

  const speak = useCallback(
    (text: string, lang: Lang, opts?: { rate?: number }) => {
      if (!canSpeak) return;
      const chunks = splitSpeechChunks(text, 160);
      if (!chunks.length) return;
      const rate = Math.min(1.2, Math.max(0.6, opts?.rate ?? 0.9));

      const session = ++sessionRef.current;
      const wasNativeActive = hasSpeechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending);
      cleanup();
      setError(null);
      setSpeaking(true);

      const failOut = (msg: string) => {
        if (session !== sessionRef.current) return;
        cleanup();
        setSpeaking(false);
        setError(msg);
      };

      // No voice for this language on the phone (common for Hindi on some devices): say so instead of staying silent.
      // There is deliberately no server audio fallback: no supported free speech service fits, and the app works offline.
      const noVoice = () => failOut('unavailable');

      const playNativeFrom = (idx: number) => {
        if (session !== sessionRef.current) return;
        if (idx >= chunks.length) {
          setSpeaking(false);
          return;
        }

        const chunk = chunks[idx];
        const chunkLang = detectSpeechLang(chunk, lang);
        const voices = hasSpeechSynthesis ? speechSynthesis.getVoices() : [];
        const voice = pickSpeechVoice(voices, chunkLang);

        // Voices are loaded and none speaks this language: report it rather than speak silently.
        if (!hasSpeechSynthesis || (voices.length > 0 && !voice)) {
          noVoice();
          return;
        }

        if (speechSynthesis.paused) speechSynthesis.resume();

        const u = new SpeechSynthesisUtterance(chunk);
        u.lang = chunkLang === 'hi' ? 'hi-IN' : 'en-IN';
        if (voice) u.voice = voice;
        u.rate = rate;

        let started = false;
        let settled = false;

        // Guard against silent/hanging speech engines when voices haven't populated or speech-dispatcher drops Devanagari.
        timerRef.current = window.setTimeout(() => {
          if (session !== sessionRef.current || started || settled) return;
          settled = true;
          speechSynthesis.cancel();
          noVoice();
        }, 4_000); // generous: the first utterance on low-end Android can take seconds to start

        u.onstart = () => {
          started = true;
          window.clearTimeout(timerRef.current);
          timerRef.current = undefined;
        };
        u.onend = () => {
          if (session !== sessionRef.current || settled) return;
          settled = true;
          window.clearTimeout(timerRef.current);
          timerRef.current = undefined;
          playNativeFrom(idx + 1);
        };
        u.onerror = (ev) => {
          if (session !== sessionRef.current || settled) return;
          settled = true;
          window.clearTimeout(timerRef.current);
          timerRef.current = undefined;
          if (ev.error === 'canceled' || ev.error === 'interrupted') {
            setSpeaking(false);
            return;
          }
          noVoice();
        };

        speechSynthesis.speak(u);
      };

      // Only pause briefly after cancel() when interrupting active speechSynthesis to avoid a Chromium drop race.
      if (wasNativeActive) {
        timerRef.current = window.setTimeout(() => playNativeFrom(0), 30);
      } else {
        playNativeFrom(0);
      }
    },
    [cleanup],
  );

  return { speaking, error, speak, stop };
}
