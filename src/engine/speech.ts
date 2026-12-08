// Pure speech-preparation helpers (chunking, script detection, voice selection).
// Zero runtime imports so it can be unit-tested directly with `node --test`.

import type { Lang } from '../types';

export type VoiceLike = {
  lang: string;
  name: string;
  localService?: boolean;
};

const DEVANAGARI_RE = /[\u0900-\u097F]/;
const LATIN_RE = /[A-Za-z]/;

/** Normalize symbols that read poorly aloud and split long text into natural sentence chunks. */
export function splitSpeechChunks(raw: string, maxLen = 160): string[] {
  const cleaned = raw
    .replace(/\s*→\s*/g, ', ')
    .replace(/\s*·\s*/g, '. ')
    .replace(/\s*=\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];

  // Split after Hindi danda (।) or standard sentence punctuation followed by whitespace.
  const sentences = cleaned.split(/(?<=[।.!?])\s+/).filter(Boolean);
  const chunks: string[] = [];

  for (const s of sentences) {
    if (s.length <= maxLen) {
      chunks.push(s);
      continue;
    }
    // Further break long sentences on commas/semicolons, then word boundaries.
    const parts = s.split(/(?<=[,;:])\s+/).filter(Boolean);
    let current = '';
    for (const part of parts) {
      if (part.length > maxLen) {
        if (current) {
          chunks.push(current);
          current = '';
        }
        const words = part.split(/\s+/);
        for (const w of words) {
          if (!current) current = w;
          else if (current.length + 1 + w.length <= maxLen) current += ' ' + w;
          else {
            chunks.push(current);
            current = w;
          }
        }
      } else if (!current) {
        current = part;
      } else if (current.length + 1 + part.length <= maxLen) {
        current += ' ' + part;
      } else {
        chunks.push(current);
        current = part;
      }
    }
    if (current) chunks.push(current);
  }

  return chunks;
}

/** Detect script language so English-only fallback definitions aren't fed to a Hindi voice (or vice versa). */
export function detectSpeechLang(text: string, fallback: Lang): Lang {
  const hasHi = DEVANAGARI_RE.test(text);
  const hasEn = LATIN_RE.test(text);
  if (hasHi && !hasEn) return 'hi';
  if (hasEn && !hasHi) return 'en';
  if (hasHi && hasEn) return fallback;
  return fallback;
}

export function pickSpeechVoice<T extends VoiceLike>(voices: readonly T[], lang: Lang): T | undefined {
  const prefix = lang === 'hi' ? 'hi' : 'en';
  const norm = (s: string) => s.replace(/_/g, '-').toLowerCase();

  const matching = voices.filter((v) => {
    const vl = norm(v.lang);
    if (vl === prefix || vl.startsWith(`${prefix}-`)) return true;
    if (lang === 'hi' && /hindi|हिन्दी|हिंदी/i.test(v.name)) return true;
    return false;
  });
  if (!matching.length) return undefined;

  const preferred = lang === 'hi' ? 'hi-in' : 'en-in';
  return (
    matching.find((v) => norm(v.lang) === preferred) ??
    matching.find((v) => v.localService) ??
    matching[0]
  );
}
