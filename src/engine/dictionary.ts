// Offline-first bilingual (EN/HI) dictionary & text-selection lookup engine.
// Pure functions + type-only imports so it can be unit-tested directly with `node --test`.

import type { Chapter, L, Lang, LookupKeyWord, LookupKind, LookupResult, Para, Word } from '../types';

export type DictEntry = {
  term: string;
  termHi: string;
  partOfSpeech?: string;
  meaning: L;
  example?: L;
  aliases?: string[];
};

const OUTER_PUNCT_RE = /^[\s"'“‘`([{.,!?;:।…\-–—]+|[\s"'”’`)\]}.,!?;:।…\-–—]+$/g;
const MAX_SELECTION_LEN = 280;

export function normalizeDisplaySelection(raw: string): string {
  const collapsed = raw.replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  if (collapsed.length <= MAX_SELECTION_LEN) return collapsed;
  const sliced = collapsed.slice(0, MAX_SELECTION_LEN);
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).trim();
}

export function stripOuterPunct(s: string): string {
  return s.replace(OUTER_PUNCT_RE, '').trim();
}

export function normalizeLookupKey(raw: string): string {
  return stripOuterPunct(normalizeDisplaySelection(raw)).toLowerCase();
}

export function classifySelection(raw: string): LookupKind {
  const cleaned = stripOuterPunct(normalizeDisplaySelection(raw));
  if (!cleaned) return 'word';
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length <= 1) return 'word';
  if (tokens.length <= 4 && !/[.!?।]/.test(cleaned)) return 'phrase';
  return 'sentence';
}

const IRREGULAR_EN: Record<string, string> = {
  leaves: 'leaf',
  halves: 'half',
  knives: 'knife',
  lives: 'life',
  ate: 'eat',
  eaten: 'eat',
  caught: 'catch',
  made: 'make',
  took: 'take',
  taken: 'take',
  gave: 'give',
  given: 'give',
  got: 'get',
  gotten: 'get',
  came: 'come',
  kept: 'keep',
  lost: 'lose',
  ran: 'run',
  grew: 'grow',
  grown: 'grow',
  went: 'go',
  goes: 'go',
  did: 'do',
  does: 'do',
  had: 'have',
  has: 'have',
  humans: 'human',
  animals: 'animal',
  bodies: 'body',
  factories: 'factory',
  gases: 'gas',
  processes: 'process',
  stomata: 'stomata',
  stoma: 'stomata',
};

/** Generate ordered base-form candidates for an English word. */
export function wordCandidates(rawWord: string): string[] {
  const base = stripOuterPunct(rawWord).toLowerCase().replace(/[’']s$/u, '');
  if (!base) return [];
  const out: string[] = [base];
  const push = (w: string) => {
    if (w.length >= 2 && !out.includes(w)) out.push(w);
  };

  if (IRREGULAR_EN[base]) push(IRREGULAR_EN[base]);
  if (base.endsWith('ies') && base.length > 4) push(base.slice(0, -3) + 'y');
  if (base.endsWith('ves') && base.length > 4) {
    push(base.slice(0, -3) + 'f');
    push(base.slice(0, -3) + 'fe');
  }
  if (base.endsWith('es') && base.length > 3) {
    push(base.slice(0, -2));
    push(base.slice(0, -1));
  }
  if (base.endsWith('s') && !base.endsWith('ss') && base.length > 3) {
    push(base.slice(0, -1));
  }
  if (base.endsWith('ied') && base.length > 4) push(base.slice(0, -3) + 'y');
  if (base.endsWith('ed') && base.length > 4) {
    const stem = base.slice(0, -2);
    push(stem);
    push(stem + 'e');
    if (stem.length > 2 && stem[stem.length - 1] === stem[stem.length - 2]) {
      push(stem.slice(0, -1));
    }
  }
  if (base.endsWith('ing') && base.length > 5) {
    const stem = base.slice(0, -3);
    push(stem);
    push(stem + 'e');
    if (stem.length > 2 && stem[stem.length - 1] === stem[stem.length - 2]) {
      push(stem.slice(0, -1));
    }
  }
  return out;
}

const IRREGULAR_HI: Record<string, string> = {
  पत्तियाँ: 'पत्ती',
  पत्तियों: 'पत्ती',
  पत्ती: 'पत्ती',
  जड़ें: 'जड़',
  जड़ों: 'जड़',
  रंध्रों: 'रंध्र',
  पौधे: 'पौधा',
  पौधों: 'पौधा',
  काँटे: 'काँटा',
  काँटों: 'काँटा',
  सजीवों: 'सजीव',
  जानवरों: 'जानवर',
  खनिजों: 'खनिज',
  नलियाँ: 'नली',
  गैसें: 'गैस',
  छेदों: 'छेद',
  चीज़ें: 'चीज़',
  फ़ैक्टरी: 'फ़ैक्टरी',
  दुनिया: 'दुनिया',
};

/** Generate candidate Hindi forms (handles plural/oblique suffixes and parentheticals). */
export function hindiCandidates(raw: string): string[] {
  const clean = stripOuterPunct(raw);
  if (!clean) return [];
  const out: string[] = [clean];
  const push = (w: string) => {
    if (w && !out.includes(w)) out.push(w);
  };
  if (IRREGULAR_HI[clean]) push(IRREGULAR_HI[clean]);
  for (const suffix of ['ों', 'याँ', 'ियों', 'ें', 'ाँ']) {
    if (clean.endsWith(suffix) && clean.length > suffix.length + 1) {
      push(clean.slice(0, -suffix.length));
    }
  }
  return out;
}

/** Curated offline Grade 7 bilingual dictionary for chapter & common reading words. */
export const BUILTIN_DICT: DictEntry[] = [
  { term: 'living', termHi: 'सजीव / जीवित', partOfSpeech: 'adjective', meaning: { en: 'alive; able to grow, breathe and need food', hi: 'जो ज़िंदा हो; जो बढ़ सके, साँस ले सके और जिसे भोजन चाहिए' }, example: { en: 'Trees, birds and people are living things.', hi: 'पेड़, पक्षी और इंसान सजीव हैं।' }, aliases: ['living thing', 'living things'] },
  { term: 'food', termHi: 'भोजन', partOfSpeech: 'noun', meaning: { en: 'what living things use for energy and growth', hi: 'वह चीज़ जिससे सजीवों को ऊर्जा और बढ़ने की ताकत मिलती है' } },
  { term: 'grow', termHi: 'बढ़ना / उगना', partOfSpeech: 'verb', meaning: { en: 'to become bigger or taller over time', hi: 'समय के साथ आकार या ऊँचाई में बड़ा होना' }, aliases: ['growth'] },
  { term: 'body', termHi: 'शरीर', partOfSpeech: 'noun', meaning: { en: 'the whole physical structure of a person, animal or plant', hi: 'इंसान, जानवर या पौधे का पूरा ढाँचा' } },
  { term: 'wonder', termHi: 'सोचना / हैरान होना', partOfSpeech: 'verb', meaning: { en: 'to feel curious and ask yourself why or how something happens', hi: 'जिज्ञासा से सोचना कि कोई बात कैसे या क्यों होती है' } },
  { term: 'plant', termHi: 'पौधा', partOfSpeech: 'noun', meaning: { en: 'a living thing like a tree, bush or grass that usually grows in soil', hi: 'पेड़, झाड़ी या घास जैसा सजीव जो आम तौर पर मिट्टी में उगता है' } },
  { term: 'animal', termHi: 'जानवर / प्राणी', partOfSpeech: 'noun', meaning: { en: 'a living thing that moves around and eats plants or other animals', hi: 'ऐसा सजीव जो चल-फिर सकता है और पौधे या दूसरे जीव खाता है' } },
  { term: 'human', termHi: 'मनुष्य / इंसान', partOfSpeech: 'noun', meaning: { en: 'a person; people', hi: 'इंसान या व्यक्ति' } },
  { term: 'special', termHi: 'खास / विशेष', partOfSpeech: 'adjective', meaning: { en: 'different from ordinary things; having a unique ability', hi: 'सामान्य से अलग; जिसमें कोई अनोखा गुण हो' } },
  { term: 'directly', termHi: 'सीधे तौर पर', partOfSpeech: 'adverb', meaning: { en: 'straight away, without anyone or anything in between', hi: 'बिना किसी बीच वाले माध्यम के, सीधे' } },
  { term: 'indirectly', termHi: 'अप्रत्यक्ष रूप से / घुमा-फिराकर', partOfSpeech: 'adverb', meaning: { en: 'through another step or thing in between', hi: 'सीधे नहीं, बल्कि किसी दूसरे के ज़रिए' }, example: { en: 'A lion depends on plants indirectly by eating deer that ate grass.', hi: 'शेर घास खाने वाले हिरण को खाकर अप्रत्यक्ष रूप से पौधों पर निर्भर रहता है।' } },
  { term: 'soil', termHi: 'मिट्टी', partOfSpeech: 'noun', meaning: { en: 'the top layer of earth where plants grow roots', hi: 'ज़मीन की ऊपरी परत जिसमें पौधों की जड़ें उगती हैं' } },
  { term: 'root', termHi: 'जड़', partOfSpeech: 'noun', meaning: { en: 'the underground part of a plant that takes in water and minerals', hi: 'पौधे का ज़मीन के नीचे वाला भाग जो पानी और खनिज सोखता है' } },
  { term: 'stem', termHi: 'तना', partOfSpeech: 'noun', meaning: { en: 'the main upright stalk of a plant that holds leaves and carries water up', hi: 'पौधे का मुख्य डंठल जो पत्तियों को सँभालता है और पानी ऊपर ले जाता है' } },
  { term: 'leaf', termHi: 'पत्ती', partOfSpeech: 'noun', meaning: { en: 'the flat, usually green part of a plant where food is made', hi: 'पौधे का चपटा, आम तौर पर हरा भाग जहाँ भोजन बनता है' } },
  { term: 'tube', termHi: 'नली', partOfSpeech: 'noun', meaning: { en: 'a thin hollow pipe that lets liquid travel through', hi: 'पतली खोखली पाइप जैसी रचना जिससे पानी या तरल बहता है' } },
  { term: 'pipe', termHi: 'पाइप / नली', partOfSpeech: 'noun', meaning: { en: 'a hollow cylinder used to carry water or gas from one place to another', hi: 'पानी या गैस को एक जगह से दूसरी जगह ले जाने वाली नली' } },
  { term: 'water', termHi: 'पानी / जल', partOfSpeech: 'noun', meaning: { en: 'a clear liquid needed by all living things to survive', hi: 'साफ़ तरल पदार्थ जो सभी सजीवों के ज़िंदा रहने के लिए ज़रूरी है' } },
  { term: 'ready-made', termHi: 'बना-बनाया', partOfSpeech: 'adjective', meaning: { en: 'already prepared and ready to use right away', hi: 'जो पहले से तैयार हो' } },
  { term: 'factory', termHi: 'फ़ैक्टरी / कारखाना', partOfSpeech: 'noun', meaning: { en: 'a place where raw materials are turned into useful things', hi: 'वह जगह जहाँ कच्चे माल से कोई नई चीज़ बनाई जाती है' } },
  { term: 'underside', termHi: 'नीचे वाला हिस्सा', partOfSpeech: 'noun', meaning: { en: 'the bottom surface of something, like the back of a leaf', hi: 'किसी चीज़ की निचली सतह, जैसे पत्ती का नीचे का हिस्सा' } },
  { term: 'tiny', termHi: 'बहुत छोटा', partOfSpeech: 'adjective', meaning: { en: 'extremely small; hard to see without looking closely', hi: 'बहुत ही छोटा, जिसे ध्यान से या लेंस से देखना पड़े' } },
  { term: 'hole', termHi: 'छेद', partOfSpeech: 'noun', meaning: { en: 'a small opening through something', hi: 'किसी चीज़ में बना छोटा रास्ता या सुराख' } },
  { term: 'air', termHi: 'हवा / वायु', partOfSpeech: 'noun', meaning: { en: 'the invisible mixture of gases all around us that we breathe', hi: 'हमारे चारों ओर मौजूद गैसों का मिश्रण जिसमें हम साँस लेते हैं' } },
  { term: 'gas', termHi: 'गैस', partOfSpeech: 'noun', meaning: { en: 'a light substance like air that spreads out and has no fixed shape', hi: 'हवा जैसा पदार्थ जो फैल जाता है और जिसका कोई तय आकार नहीं होता' } },
  { term: 'enter', termHi: 'अंदर जाना / प्रवेश करना', partOfSpeech: 'verb', meaning: { en: 'to go or come into a place', hi: 'किसी जगह के भीतर जाना' } },
  { term: 'contain', termHi: 'होना / रखना', partOfSpeech: 'verb', meaning: { en: 'to have something inside', hi: 'अपने अंदर कोई चीज़ रखना' } },
  { term: 'sunlight', termHi: 'धूप / सूरज की रोशनी', partOfSpeech: 'noun', meaning: { en: 'light and energy coming from the sun', hi: 'सूरज से आने वाली रोशनी और ऊर्जा' } },
  { term: 'solar panel', termHi: 'सोलर पैनल', partOfSpeech: 'noun', meaning: { en: 'a flat board that catches sunlight to make electricity', hi: 'सूरज की रोशनी पकड़कर बिजली बनाने वाली प्लेट' } },
  { term: 'electricity', termHi: 'बिजली', partOfSpeech: 'noun', meaning: { en: 'electrical power used to run lights, fans and machines', hi: 'विद्युत ऊर्जा जिससे बल्ब, पंखे और मशीनें चलती हैं' } },
  { term: 'catch', termHi: 'पकड़ना', partOfSpeech: 'verb', meaning: { en: 'to grab or hold onto something so it can be used', hi: 'किसी चीज़ को थामना या समेटना ताकि उसका उपयोग हो सके' } },
  { term: 'join', termHi: 'जोड़ना', partOfSpeech: 'verb', meaning: { en: 'to put two or more things together into one', hi: 'दो या ज़्यादा चीज़ों को मिलाकर एक बनाना' } },
  { term: 'sugar', termHi: 'शक्कर', partOfSpeech: 'noun', meaning: { en: 'a sweet energy-giving food substance; glucose is a simple sugar', hi: 'मीठा ऊर्जा देने वाला पदार्थ; ग्लूकोज़ एक सरल शक्कर है' } },
  { term: 'oxygen', termHi: 'ऑक्सीजन', partOfSpeech: 'noun', meaning: { en: 'the gas in air that animals and humans breathe in to stay alive; plants release it', hi: 'हवा की वह गैस जिसे इंसान और जानवर साँस में लेते हैं; पौधे इसे बाहर छोड़ते हैं' } },
  { term: 'fresh', termHi: 'ताज़ा', partOfSpeech: 'adjective', meaning: { en: 'clean, new and full of life', hi: 'साफ़ और नया' } },
  { term: 'neem', termHi: 'नीम', partOfSpeech: 'noun', meaning: { en: 'a common Indian tree with bitter leaves and shade', hi: 'भारत में पाया जाने वाला एक प्रसिद्ध छायादार पेड़' } },
  { term: 'extra', termHi: 'अतिरिक्त / बचा हुआ', partOfSpeech: 'adjective', meaning: { en: 'more than what is needed right now', hi: 'अभी की ज़रूरत से ज़्यादा' } },
  { term: 'change', termHi: 'बदलना', partOfSpeech: 'verb', meaning: { en: 'to turn into a different form', hi: 'एक रूप से दूसरे रूप में बदल देना' } },
  { term: 'store', termHi: 'जमा करना / संचित करना', partOfSpeech: 'verb', meaning: { en: 'to keep something safely for use later', hi: 'बाद में इस्तेमाल के लिए सँभालकर रखना' } },
  { term: 'grain', termHi: 'अनाज / दाना', partOfSpeech: 'noun', meaning: { en: 'small hard seeds of food plants like rice or wheat', hi: 'चावल या गेहूँ जैसे अनाज के छोटे दाने' } },
  { term: 'potato', termHi: 'आलू', partOfSpeech: 'noun', meaning: { en: 'an underground vegetable rich in stored starch', hi: 'ज़मीन के नीचे उगने वाली सब्ज़ी जिसमें खूब मंड (स्टार्च) होता है' } },
  { term: 'test', termHi: 'जाँच / परीक्षण', partOfSpeech: 'noun', meaning: { en: 'a quick experiment to check if something is present or true', hi: 'यह देखने का प्रयोग कि कोई चीज़ मौजूद है या नहीं' } },
  { term: 'drop', termHi: 'बूँद', partOfSpeech: 'noun', meaning: { en: 'a very small round amount of liquid', hi: 'तरल पदार्थ की एक बहुत छोटी मात्रा' } },
  { term: 'present', termHi: 'मौजूद', partOfSpeech: 'adjective', meaning: { en: 'found or existing in that place', hi: 'उस जगह पर उपलब्ध या मौजूद' } },
  { term: 'blue-black', termHi: 'नीला-काला', partOfSpeech: 'adjective', meaning: { en: 'a very dark blue-black colour; shows starch is present with iodine', hi: 'गहरा नीला-काला रंग; आयोडीन के साथ मंड होने का संकेत' } },
  { term: 'purple', termHi: 'बैंगनी', partOfSpeech: 'adjective', meaning: { en: 'a colour made by mixing red and blue', hi: 'लाल और नीले रंग के मिलने से बना रंग' } },
  { term: 'croton', termHi: 'क्रोटन', partOfSpeech: 'noun', meaning: { en: 'a garden plant with colourful red, yellow or spotted leaves', hi: 'बगीचे का एक पौधा जिसकी पत्तियाँ रंग-बिरंगी या लाल होती हैं' } },
  { term: 'amaranth', termHi: 'चौलाई / लाल साग', partOfSpeech: 'noun', meaning: { en: 'a leafy vegetable plant; red amaranth is called lal saag', hi: 'पत्तेदार सब्ज़ी का पौधा; लाल चौलाई को लाल साग कहते हैं' } },
  { term: 'cactus', termHi: 'कैक्टस / नागफनी', partOfSpeech: 'noun', meaning: { en: 'a desert plant with a thick green stem and sharp spines instead of flat leaves', hi: 'रेगिस्तानी पौधा जिसमें पत्तियों की जगह काँटे और मोटा हरा तना होता है' } },
  { term: 'thick', termHi: 'मोटा', partOfSpeech: 'adjective', meaning: { en: 'not thin; wide from one side to the other', hi: 'जो पतला न हो; गहराई या चौड़ाई में ज़्यादा' } },
  { term: 'instead', termHi: 'के बजाय / की जगह', partOfSpeech: 'adverb', meaning: { en: 'in place of something else', hi: 'किसी दूसरी चीज़ के स्थान पर' } },
  { term: 'plate', termHi: 'थाली', partOfSpeech: 'noun', meaning: { en: 'a flat dish used for serving food', hi: 'खाना परोसने की चपटी बर्तन' } },
  { term: 'milk', termHi: 'दूध', partOfSpeech: 'noun', meaning: { en: 'a white nutritious liquid produced by cows, buffaloes and other mammals', hi: 'गाय, भैंस आदि से मिलने वाला सफ़ेद पौष्टिक तरल' } },
  { term: 'grass', termHi: 'घास', partOfSpeech: 'noun', meaning: { en: 'short green plants with narrow leaves eaten by cows and deer', hi: 'छोटे हरे पौधे जिन्हें गाय और हिरण खाते हैं' } },
  { term: 'absorb', termHi: 'सोखना', partOfSpeech: 'verb', meaning: { en: 'to take in a liquid or gas slowly, like a sponge takes in water', hi: 'स्पंज की तरह पानी या गैस को अंदर सोख लेना' } },
  { term: 'release', termHi: 'बाहर छोड़ना', partOfSpeech: 'verb', meaning: { en: 'to let something out into the air or space around', hi: 'किसी चीज़ को बाहर निकालना या छोड़ना' } },
  { term: 'survive', termHi: 'जीवित रहना / बचे रहना', partOfSpeech: 'verb', meaning: { en: 'to stay alive even when conditions are hard', hi: 'कठिन हालात में भी ज़िंदा रहना' } },
  { term: 'protect', termHi: 'बचाना / सुरक्षा करना', partOfSpeech: 'verb', meaning: { en: 'to keep someone or something safe from harm', hi: 'नुकसान से सुरक्षित रखना' } },
  { term: 'produce', termHi: 'बनाना / पैदा करना', partOfSpeech: 'verb', meaning: { en: 'to make or create something', hi: 'कोई चीज़ तैयार करना या बनाना' } },
  { term: 'consume', termHi: 'उपयोग करना / खाना', partOfSpeech: 'verb', meaning: { en: 'to eat, drink or use up something', hi: 'खाना, पीना या इस्तेमाल करना' } },
  { term: 'source', termHi: 'स्रोत', partOfSpeech: 'noun', meaning: { en: 'the place or thing where something begins or comes from', hi: 'वह जगह या चीज़ जहाँ से कुछ शुरू होता है या मिलता है' } },
  { term: 'nutrient', termHi: 'पोषक तत्व', partOfSpeech: 'noun', meaning: { en: 'useful parts of food that help a living thing grow and stay healthy', hi: 'भोजन के वे उपयोगी भाग जो शरीर को बढ़ने और स्वस्थ रहने में मदद करते हैं' } },
  { term: 'nutrition', termHi: 'पोषण', partOfSpeech: 'noun', meaning: { en: 'the process of taking in food and using it for growth and energy', hi: 'भोजन लेने और उससे ऊर्जा व बढ़त पाने की प्रक्रिया' } },
  { term: 'organism', termHi: 'जीव / सजीव', partOfSpeech: 'noun', meaning: { en: 'any single living thing, such as a plant, animal or bacterium', hi: 'कोई भी एक सजीव, जैसे पौधा, जानवर या सूक्ष्मजीव' } },
  { term: 'cell', termHi: 'कोशिका', partOfSpeech: 'noun', meaning: { en: 'the tiny building block that makes up all living things', hi: 'सबसे छोटी इकाई जिससे सभी सजीवों का शरीर बना होता है' } },
  { term: 'observe', termHi: 'ध्यान से देखना / अवलोकन करना', partOfSpeech: 'verb', meaning: { en: 'to watch carefully to learn or notice details', hi: 'कुछ सीखने या समझने के लिए ध्यान से देखना' } },
  { term: 'experiment', termHi: 'प्रयोग', partOfSpeech: 'noun', meaning: { en: 'a careful test done to find out how something works', hi: 'यह जानने के लिए किया गया परीक्षण कि कोई चीज़ कैसे काम करती है' } },
  { term: 'liquid', termHi: 'द्रव / तरल', partOfSpeech: 'noun', meaning: { en: 'something like water or milk that flows and takes the shape of its container', hi: 'पानी या दूध जैसा पदार्थ जो बहता है और बर्तन का आकार ले लेता है' } },
  { term: 'solution', termHi: 'घोल / विलयन', partOfSpeech: 'noun', meaning: { en: 'a liquid mixture made by dissolving one thing in another', hi: 'दो चीज़ों को घोलकर बनाया गया तरल मिश्रण' } },
  { term: 'desert', termHi: 'रेगिस्तान / मरुस्थल', partOfSpeech: 'noun', meaning: { en: 'a very dry place with little rain and lots of sand or rocks', hi: 'बहुत सूखी जगह जहाँ बारिश कम होती है' } },
  { term: 'market', termHi: 'बाज़ार', partOfSpeech: 'noun', meaning: { en: 'a place where people buy and sell food and goods', hi: 'वह जगह जहाँ लोग सामान और खाने की चीज़ें खरीदते-बेचते हैं' } },
  { term: 'mouth', termHi: 'मुँह', partOfSpeech: 'noun', meaning: { en: 'the opening in the face used for eating and speaking', hi: 'चेहरे का वह भाग जिससे खाना खाया और बोला जाता है' } },
  { term: 'rice', termHi: 'चावल', partOfSpeech: 'noun', meaning: { en: 'white or brown grain seeds from a paddy plant, rich in starch', hi: 'धान के पौधे से मिलने वाला अनाज, जिसमें खूब मंड होता है' } },
  { term: 'wheat', termHi: 'गेहूँ', partOfSpeech: 'noun', meaning: { en: 'a grain plant used to make flour for roti and bread', hi: 'अनाज का पौधा जिसके आटे से रोटी बनती है' } },
  { term: 'dal', termHi: 'दाल', partOfSpeech: 'noun', meaning: { en: 'split lentils or pulses from plants, rich in protein', hi: 'पौधों से मिलने वाली दालें जो शरीर को ताकत देती हैं' } },
  { term: 'mango', termHi: 'आम', partOfSpeech: 'noun', meaning: { en: 'a sweet tropical fruit that grows on mango trees', hi: 'पेड़ पर लगने वाला एक मीठा फल' } },
  { term: 'sun', termHi: 'सूरज / सूर्य', partOfSpeech: 'noun', meaning: { en: 'the bright star in our sky that gives Earth light and heat', hi: 'आसमान का वह तारा जो धरती को रोशनी और गर्मी देता है' } },
  { term: 'dark', termHi: 'अँधेरा', partOfSpeech: 'adjective', meaning: { en: 'having little or no light', hi: 'जहाँ रोशनी बहुत कम या बिल्कुल न हो' } },
  { term: 'weak', termHi: 'कमज़ोर', partOfSpeech: 'adjective', meaning: { en: 'having little strength or energy', hi: 'जिसमें ताकत या ऊर्जा कम हो' } },
  { term: 'remember', termHi: 'याद रखना', partOfSpeech: 'verb', meaning: { en: 'to keep something in your mind and not forget it', hi: 'किसी बात को ध्यान में रखना, भूलना नहीं' } },
  { term: 'breathe', termHi: 'साँस लेना', partOfSpeech: 'verb', meaning: { en: 'to take air in and push air out of the body', hi: 'शरीर के अंदर हवा लेना और बाहर छोड़ना' } },
  { term: 'mirror', termHi: 'शीशा / दर्पण', partOfSpeech: 'noun', meaning: { en: 'smooth glass that shows your reflection', hi: 'चिकना काँच जिसमें अपना चेहरा दिखता है' } },
  { term: 'yellow', termHi: 'पीला', partOfSpeech: 'adjective', meaning: { en: 'the colour of turmeric, ripe mangoes or sunflowers', hi: 'हल्दी या सूरजमुखी जैसा रंग' } },
  { term: 'green', termHi: 'हरा', partOfSpeech: 'adjective', meaning: { en: 'the colour of fresh leaves and grass', hi: 'ताज़ी पत्तियों और घास जैसा रंग' } },
  { term: 'red', termHi: 'लाल', partOfSpeech: 'adjective', meaning: { en: 'the colour of tomatoes or ripe apples', hi: 'टमाटर या सेब जैसा रंग' } },
  { term: 'difference', termHi: 'अंतर / फ़र्क', partOfSpeech: 'noun', meaning: { en: 'the way two things are not the same', hi: 'दो चीज़ों के बीच जो अलग बात हो' } },
  { term: 'chain', termHi: 'श्रृंखला / कड़ी', partOfSpeech: 'noun', meaning: { en: 'things linked one after another in order, like a food chain', hi: 'एक के बाद एक जुड़ी हुई कड़ियाँ, जैसे भोजन-श्रृंखला' }, aliases: ['food chain', 'भोजन-श्रृंखला'] },
  { term: 'example', termHi: 'उदाहरण', partOfSpeech: 'noun', meaning: { en: 'one real case that helps show what an idea means', hi: 'कोई एक बात या घटना जो नियम को समझने में मदद करे' } },
];

export const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being',
  'it', 'its', 'this', 'that', 'these', 'those', 'they', 'them', 'their', 'we', 'us', 'our',
  'you', 'your', 'i', 'me', 'my', 'he', 'she', 'his', 'her', 'who', 'what', 'which', 'where',
  'when', 'why', 'how', 'in', 'on', 'at', 'to', 'from', 'by', 'for', 'of', 'with', 'as', 'into',
  'through', 'or', 'and', 'but', 'if', 'so', 'not', 'no', 'yes', 'do', 'does', 'did', 'can', 'could',
  'will', 'would', 'may', 'might', 'also', 'too', 'very', 'more', 'most', 'some', 'any', 'all', 'each',
  'many', 'much', 'such', 'like', 'than', 'then', 'there', 'here', 'just', 'only', 'have', 'has', 'had',
  'का', 'के', 'की', 'को', 'में', 'से', 'पर', 'और', 'या', 'है', 'हैं', 'था', 'थे', 'थी', 'हूँ',
  'यह', 'वह', 'ये', 'वे', 'इस', 'उस', 'इन', 'उन', 'जो', 'कि', 'भी', 'ही', 'तो', 'नहीं', 'न',
  'एक', 'अपना', 'अपने', 'अपनी', 'लिए', 'साथ', 'जब', 'तब', 'कैसे', 'क्या', 'क्यों', 'कहाँ',
  'करते', 'करती', 'करता', 'होता', 'होती', 'होते', 'जाता', 'जाती', 'जाते', 'मिलता', 'देता', 'लेता',
]);

function hindiSearchTerms(termHi: string): string[] {
  const withoutParens = termHi.replace(/[()]/g, ' ');
  const parts = withoutParens
    .split(/[/,]|\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const full = termHi.replace(/\([^)]*\)/g, '').trim();
  const res = new Set<string>([termHi.trim(), full, ...parts]);
  return [...res].filter(Boolean);
}

function matchGlossaryWord(query: string, words: Word[]): Word | null {
  const qNorm = normalizeLookupKey(query);
  if (!qNorm) return null;
  const enCands = wordCandidates(qNorm);
  const hiCands = hindiCandidates(stripOuterPunct(query));

  for (const w of words) {
    const termLow = w.term.toLowerCase();
    if (termLow === qNorm || enCands.includes(termLow)) return w;
    const hiForms = hindiSearchTerms(w.termHi);
    for (const hc of hiCands) {
      if (hiForms.includes(hc)) return w;
    }
    // Full multi-word termHi match (e.g. "प्रकाश संश्लेषण")
    const cleanTermHi = w.termHi.replace(/\([^)]*\)/g, '').trim();
    if (cleanTermHi === stripOuterPunct(query)) return w;
  }
  return null;
}

function matchDictEntry(query: string): DictEntry | null {
  const qNorm = normalizeLookupKey(query);
  if (!qNorm) return null;
  const enCands = wordCandidates(qNorm);
  const hiCands = hindiCandidates(stripOuterPunct(query));

  for (const entry of BUILTIN_DICT) {
    const termLow = entry.term.toLowerCase();
    const aliases = (entry.aliases ?? []).map((a) => a.toLowerCase());
    if (termLow === qNorm || aliases.includes(qNorm)) return entry;
    for (const c of enCands) {
      if (c === termLow || aliases.includes(c)) return entry;
    }
    const hiForms = hindiSearchTerms(entry.termHi);
    for (const hc of hiCands) {
      if (hiForms.includes(hc)) return entry;
    }
  }
  return null;
}

function glossaryToResult(query: string, w: Word, kind: LookupKind, lang: Lang): LookupResult {
  return {
    query,
    headword: lang === 'hi' ? w.termHi : w.term,
    altTerm: lang === 'hi' ? w.term : w.termHi,
    kind,
    meaning: w.meaning,
    source: 'glossary',
  };
}

function dictToResult(query: string, e: DictEntry, kind: LookupKind, lang: Lang): LookupResult {
  return {
    query,
    headword: lang === 'hi' ? e.termHi : e.term,
    altTerm: lang === 'hi' ? e.term : e.termHi,
    partOfSpeech: e.partOfSpeech,
    kind,
    meaning: e.meaning,
    example: e.example,
    source: 'dictionary',
  };
}

/** Extract matched glossary and dictionary terms found inside a selected phrase or sentence. */
export function extractKeyWords(rawQuery: string, para: Para, chapter: Chapter, maxItems = 6): LookupKeyWord[] {
  const display = normalizeDisplaySelection(rawQuery);
  const low = display.toLowerCase();
  const seen = new Set<string>();
  const out: LookupKeyWord[] = [];

  const allWords: Word[] = [...para.words, ...chapter.paras.flatMap((p) => (p.id === para.id ? [] : p.words))];

  const add = (term: string, termHi: string | undefined, meaning: L) => {
    const k = term.toLowerCase();
    if (seen.has(k) || out.length >= maxItems) return;
    seen.add(k);
    out.push({ term, termHi, meaning });
  };

  // 1) Multi-word glossary phrases inside selection
  for (const w of allWords) {
    if (w.term.includes(' ') && low.includes(w.term.toLowerCase())) {
      add(w.term, w.termHi, w.meaning);
    } else {
      const cleanHi = w.termHi.replace(/\([^)]*\)/g, '').trim();
      if (cleanHi.includes(' ') && display.includes(cleanHi)) {
        add(w.term, w.termHi, w.meaning);
      }
    }
  }

  // 2) Token-level matches (glossary first, then BUILTIN_DICT)
  const tokens = stripOuterPunct(display).split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    const cleanTok = stripOuterPunct(tok);
    if (!cleanTok || STOPWORDS.has(cleanTok.toLowerCase())) continue;
    const gw = matchGlossaryWord(cleanTok, allWords);
    if (gw) {
      add(gw.term, gw.termHi, gw.meaning);
      continue;
    }
    const dw = matchDictEntry(cleanTok);
    if (dw) {
      add(dw.term, dw.termHi, dw.meaning);
    }
  }

  return out;
}

/** Look up a selected word or phrase locally (0 ms, offline). Returns null if no exact offline match. */
export function lookupLocal(rawQuery: string, para: Para, chapter: Chapter, lang: Lang): LookupResult | null {
  const query = normalizeDisplaySelection(rawQuery);
  if (!query) return null;
  const kind = classifySelection(query);

  // Check current paragraph glossary, then whole chapter glossary
  const paraMatch = matchGlossaryWord(query, para.words);
  if (paraMatch) return glossaryToResult(query, paraMatch, kind, lang);

  const chapterWords = chapter.paras.flatMap((p) => (p.id === para.id ? [] : p.words));
  const chapterMatch = matchGlossaryWord(query, chapterWords);
  if (chapterMatch) return glossaryToResult(query, chapterMatch, kind, lang);

  // Check built-in Grade 7 dictionary (single words + known phrases like "solar panel" or "living thing")
  const dictMatch = matchDictEntry(query);
  if (dictMatch) return dictToResult(query, dictMatch, kind, lang);

  return null;
}

/** Graceful offline fallback when neither local dictionary nor online AI/web dictionary resolved the selection. */
export function offlineFallback(rawQuery: string, para: Para, chapter: Chapter, lang: Lang, offline: boolean): LookupResult {
  const query = normalizeDisplaySelection(rawQuery);
  const kind = classifySelection(query);
  const keyWords = extractKeyWords(query, para, chapter);

  if (kind === 'word') {
    const note: L = offline
      ? {
          en: 'You are offline and this word is not in the offline dictionary yet. Try Hard words or Help below.',
          hi: 'अभी इंटरनेट नहीं है और यह शब्द ऑफ़लाइन शब्दकोश में नहीं है। नीचे कठिन शब्द या मदद देखें।',
        }
      : {
          en: 'Could not find an exact entry for this word. Try checking Hard words or Help for this part.',
          hi: 'इस शब्द का सटीक अर्थ नहीं मिल सका। इस भाग के कठिन शब्द या मदद देख सकते हैं।',
        };
    return {
      query,
      headword: stripOuterPunct(query),
      kind,
      meaning: note,
      keyWords,
      source: 'offline-helper',
    };
  }

  // Phrase or sentence: show key words inside it + the paragraph's simple explanation as context
  const meaning: L =
    keyWords.length > 0
      ? {
          en: `Here are the key words in what you selected, plus what this part says in simple words: ${para.simple.en}`,
          hi: `तुम्हारे चुने हिस्से के मुख्य शब्द नीचे हैं, और इस भाग का सरल अर्थ यह है: ${para.simple.hi}`,
        }
      : {
          en: `In simple words for this part: ${para.simple.en}`,
          hi: `इस भाग का सरल अर्थ: ${para.simple.hi}`,
        };

  return {
    query,
    headword: query,
    kind,
    meaning,
    keyWords,
    source: 'offline-helper',
  };
}

export function isEnglishSingleWord(s: string): boolean {
  return /^[A-Za-z][A-Za-z'-]{1,39}$/.test(stripOuterPunct(s));
}

/**
 * True only when the selection is a piece of this part's own title or text (either language). The server asks the
 * AI about such selections only: it is textbook content, never something a child typed, and the endpoint can't be
 * used to send arbitrary prompts with the project's API key.
 */
export function selectionInPara(query: string, para: Para): boolean {
  const norm = (s: string) => stripOuterPunct(s.replace(/\s+/g, ' ')).toLowerCase();
  const q = norm(normalizeDisplaySelection(query));
  if (q.length < 2) return false;
  return [para.title.en, para.title.hi, para.text.en, para.text.hi].some((s) => norm(s).includes(q));
}
