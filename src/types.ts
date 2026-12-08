// Shared between the browser app, the API functions and the content files.

export type Lang = 'en' | 'hi';
export type L = { en: string; hi: string };

export type Option = { t: L; correct?: boolean; mis?: string };
export type Question = { id: string; q: L; options: Option[]; explain: L };
export type Word = { term: string; termHi: string; meaning: L };

export type Para = {
  id: string;
  n: number;
  title: L;
  text: L;
  words: Word[];
  hint: L;
  simple: L;
  example: L;
  qc: Question[];
  practice: Question;
  /** Maths worked examples only: the problem, and the working so far. The last line is this step. */
  problem?: L;
  work?: (string | L)[];
};

export type Chapter = {
  id: string;
  subject: string;
  grade: number;
  title: L;
  paras: Para[];
  /** id → teacher-facing label + gentle child-facing fix */
  misconceptions: Record<string, { label: string; fix: L }>;
  /** "Spot the mistake" items: a worked solution or notes with one planted, stored mistake. */
  mistakes?: Mistake[];
};

export type Mistake = {
  id: string;
  /** Unlocks once the child has finished this part. */
  after: string;
  title: L;
  lines: (string | L)[];
  /** Index of the line with the planted mistake. */
  wrong: number;
  /** The corrected version of that line. */
  fixed: string | L;
  /** The misconception the mistake comes from. */
  mis: string;
  explain: L;
};

export type ItemKind = 'hint' | 'simple' | 'example' | 'qc' | 'practice';
export const ITEM_KINDS: ItemKind[] = ['hint', 'simple', 'example', 'qc', 'practice'];
export type ReviewStatus = 'draft' | 'approved' | 'rejected';
/** key = `${paraId}:${kind}` */
export type ReviewEntry = { status: ReviewStatus; body?: L; at?: string };
export type ReviewMap = Record<string, ReviewEntry>;

export type Chip = 'busy' | 'word' | 'idea';
export type TriggerKind = 'slow' | 'skim' | 'help';
export type LadderStep = 'hint' | 'simple' | 'example' | 'practice';
export type ActiveBucket = '<1m' | '1-3m' | '>3m';

/** One paragraph's daily summary for one student. The only reading data that leaves the phone. */
export type ParaStat = {
  id: string; // `${studentId}:${chapterId}:${paraId}:${day}`: deterministic, so upserts are idempotent
  studentId: string;
  classCode: string;
  chapterId: string;
  paraId: string;
  day: string; // YYYY-MM-DD
  visits: number;
  activeBucket: ActiveBucket;
  triggered: boolean;
  triggerKind: TriggerKind | null;
  chip: Chip | null;
  qcCorrect: boolean | null;
  mis: string | null;
  resolvedBy: LadderStep | 'qc' | null;
  simulated?: boolean;
};

export type StudentRow = { id: string; classCode: string; nickname: string; simulated?: boolean };

export type LookupKind = 'word' | 'phrase' | 'sentence';
export type LookupSource = 'glossary' | 'dictionary' | 'ai' | 'web-dict' | 'offline-helper';

export type LookupKeyWord = {
  term: string;
  termHi?: string;
  meaning: L;
};

export type LookupResult = {
  query: string;
  headword: string;
  altTerm?: string;
  partOfSpeech?: string;
  kind: LookupKind;
  meaning: L;
  example?: L;
  keyWords?: LookupKeyWord[];
  source: LookupSource;
};
