// 間隔反復（仕様書 4.3.1）
// 段階: 0=同じ学習中に再出題, 1=1日, 2=3日, 3=7日, 4=14日, 5=30日

export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
export const MAX_STAGE = INTERVAL_DAYS.length - 1;
export const MASTERED_STAGE = 3;
const DAY = 24 * 60 * 60 * 1000;

export type Progress = {
  id: string;        // 単語ID
  stage: number;     // 0〜5
  due: number;       // 次の出題日時 (ms)
  last: number;      // 最終学習日時 (ms)
  lapses: number;    // 「もう一度」を押した回数
  introduced: number; // 初めて学習した日時 (ms)
};

export type Status = 'new' | 'review' | 'mastered';

export function statusOf(p?: Progress): Status {
  if (!p) return 'new';
  return p.stage >= MASTERED_STAGE ? 'mastered' : 'review';
}

/** その日の0時 (端末のタイムゾーン) */
export function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** 「覚えた」: 段階を1つ上げ、次の出題日を間隔ぶん先の日の0時にする */
export function answerKnown(id: string, p: Progress | undefined, now: number): Progress {
  const stage = Math.min((p?.stage ?? 0) + 1, MAX_STAGE);
  return {
    id,
    stage,
    due: startOfDay(now) + INTERVAL_DAYS[stage] * DAY,
    last: now,
    lapses: p?.lapses ?? 0,
    introduced: p?.introduced ?? now,
  };
}

/** 「もう一度」: 段階0に戻し、すぐ出題対象にする */
export function answerAgain(id: string, p: Progress | undefined, now: number): Progress {
  return {
    id,
    stage: 0,
    due: now,
    last: now,
    lapses: (p?.lapses ?? 0) + 1,
    introduced: p?.introduced ?? now,
  };
}

export function isDue(p: Progress, now: number): boolean {
  return p.due <= now;
}

/**
 * 今日の学習キューを作る: 期日の来た復習 (古い順) → 新しい単語 (1日の上限まで)
 */
export function buildTodayQueue(
  allIds: string[],
  progress: Map<string, Progress>,
  newPerDay: number,
  now: number,
): string[] {
  const due = [...progress.values()]
    .filter((p) => isDue(p, now))
    .sort((a, b) => a.due - b.due)
    .map((p) => p.id);
  const today = startOfDay(now);
  const introducedToday = [...progress.values()].filter((p) => p.introduced >= today).length;
  const remainingNew = Math.max(0, newPerDay - introducedToday);
  const fresh = allIds.filter((id) => !progress.has(id)).slice(0, remainingNew);
  return [...due, ...fresh];
}

/** 学習中のキュー: 「もう一度」の単語を数枚後に差し戻す */
export const REQUEUE_GAP = 3;
export function requeue(queue: string[], index: number, id: string): string[] {
  const q = [...queue];
  const pos = Math.min(index + 1 + REQUEUE_GAP, q.length);
  q.splice(pos, 0, id);
  return q;
}
