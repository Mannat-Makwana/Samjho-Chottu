import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectSpeechLang, pickSpeechVoice, splitSpeechChunks } from '../src/engine/speech.ts';

test('splits Hindi and English paragraphs into bounded sentence chunks', () => {
  const hi = 'हर सजीव को भोजन की ज़रूरत होती है। भोजन हमें काम करने की ऊर्जा देता है। पानी + धूप → ग्लूकोज़ · ऊर्जा';
  const chunks = splitSpeechChunks(hi, 60);
  assert.ok(chunks.length >= 3);
  assert.ok(chunks.every((c) => c.length <= 60));
  assert.ok(chunks.every((c) => !c.includes('→') && !c.includes('·')));
});

test('detects Devanagari vs English text script cleanly', () => {
  assert.equal(detectSpeechLang('पौधे अपना भोजन खुद बनाते हैं।', 'en'), 'hi');
  assert.equal(detectSpeechLang('Plants make their own food.', 'hi'), 'en');
  assert.equal(detectSpeechLang('chlorophyll · क्लोरोफिल', 'hi'), 'hi');
});

test('selects matching Hindi or English voices and returns undefined when missing', () => {
  const enOnly = [
    { lang: 'en-US', name: 'English US', localService: true },
    { lang: 'en-GB', name: 'English UK', localService: false },
  ];
  assert.equal(pickSpeechVoice(enOnly, 'hi'), undefined);
  assert.equal(pickSpeechVoice(enOnly, 'en')?.lang, 'en-US');

  const withHi = [
    ...enOnly,
    { lang: 'hi_IN', name: 'Google हिन्दी', localService: false },
    { lang: 'en-IN', name: 'English India', localService: true },
  ];
  assert.equal(pickSpeechVoice(withHi, 'hi')?.name, 'Google हिन्दी');
  assert.equal(pickSpeechVoice(withHi, 'en')?.lang, 'en-IN');
});
