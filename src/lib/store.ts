import { signal } from '@preact/signals';
import { db, loadProgress } from './db';
import { answerAgain, answerKnown, type Progress } from './srs';

export const progress = signal<Map<string, Progress>>(new Map());
export const ready = signal(false);

export async function initStore() {
  progress.value = await loadProgress();
  ready.value = true;
}

async function save(p: Progress) {
  const next = new Map(progress.value);
  next.set(p.id, p);
  progress.value = next;
  await db.progress.put(p);
}

export function markKnown(id: string) {
  return save(answerKnown(id, progress.value.get(id), Date.now()));
}

export function markAgain(id: string) {
  return save(answerAgain(id, progress.value.get(id), Date.now()));
}
