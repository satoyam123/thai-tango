import g5 from '../data/words-g5.json';

export type Word = {
  id: string;
  thai: string;
  roman: string;
  ja: string;
  pos: string;
  category: string;
  classifier?: string | null;
  level: 5 | 4 | 3;
};

export const LEVELS = [5, 4, 3] as const;
export type Level = (typeof LEVELS)[number];

// 4級・3級は語彙拡充フェーズで追加する（仕様書 9章）
const raw: Record<Level, Omit<Word, 'level'>[]> = { 5: g5, 4: [], 3: [] };

export const WORDS: Word[] = LEVELS.flatMap((lv) => raw[lv].map((w) => ({ ...w, level: lv })));
export const WORD_BY_ID = new Map(WORDS.map((w) => [w.id, w]));
export const wordsOfLevel = (lv: Level) => WORDS.filter((w) => w.level === lv);
