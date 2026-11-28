import { describe, expect, it } from 'vitest';
import { answerAgain, answerKnown, buildTodayQueue, requeue, startOfDay, statusOf, type Progress } from '../src/lib/srs';
import words from '../src/data/words-g5.json';

const DAY = 86400000;
const now = new Date('2026-11-28T10:00:00').getTime();

describe('間隔反復', () => {
  it('覚えたで段階が上がり、1→3→7→14→30日後になる', () => {
    let p: Progress | undefined;
    const expected = [1, 3, 7, 14, 30, 30];
    for (const days of expected) {
      p = answerKnown('w', p, now);
      expect(p.due).toBe(startOfDay(now) + days * DAY);
    }
    expect(p!.stage).toBe(5);
  });

  it('段階3から習得済みになる', () => {
    let p = answerKnown('w', undefined, now);
    expect(statusOf(p)).toBe('review');
    p = answerKnown('w', answerKnown('w', p, now), now);
    expect(p.stage).toBe(3);
    expect(statusOf(p)).toBe('mastered');
  });

  it('もう一度で段階0に戻り、回数が増える', () => {
    const p = answerAgain('w', answerKnown('w', undefined, now), now);
    expect(p.stage).toBe(0);
    expect(p.lapses).toBe(1);
    expect(p.due).toBe(now);
    expect(statusOf(p)).toBe('review');
  });

  it('今日のキュー: 期日の来た復習の後に新しい単語を上限まで', () => {
    const ids = ['a', 'b', 'c', 'd', 'e'];
    const map = new Map<string, Progress>([
      ['a', { id: 'a', stage: 1, due: now - DAY, last: now - 2 * DAY, lapses: 0, introduced: now - 2 * DAY }],
      ['b', { id: 'b', stage: 2, due: now + DAY, last: now - DAY, lapses: 0, introduced: now - 3 * DAY }],
    ]);
    expect(buildTodayQueue(ids, map, 2, now)).toEqual(['a', 'c', 'd']);
  });

  it('今日すでに学んだ新語は上限から引かれる', () => {
    const map = new Map<string, Progress>([
      ['a', { id: 'a', stage: 1, due: now + DAY, last: now, lapses: 0, introduced: now }],
    ]);
    expect(buildTodayQueue(['a', 'b', 'c'], map, 2, now)).toEqual(['b']);
  });

  it('もう一度の単語は3枚後に差し戻される', () => {
    expect(requeue(['a', 'b', 'c', 'd', 'e'], 0, 'a')).toEqual(['a', 'b', 'c', 'd', 'a', 'e']);
    expect(requeue(['a', 'b'], 1, 'b')).toEqual(['a', 'b', 'b']);
  });
});

describe('単語データ', () => {
  it('5級100語、IDと単語に重複がない', () => {
    expect(words).toHaveLength(100);
    expect(new Set(words.map((w) => w.id)).size).toBe(100);
    expect(new Set(words.map((w) => w.thai)).size).toBe(100);
    for (const w of words) {
      expect(w.thai).toMatch(/^[฀-๿]+$/);
      expect(w.roman && w.ja && w.pos && w.category).toBeTruthy();
    }
  });
});
