import Dexie, { type Table } from 'dexie';
import type { Progress } from './srs';

export type Example = { thai: string; roman: string; ja: string };
export type ExampleCache = { wordId: string; items: Example[]; updated: number };

class TangoDB extends Dexie {
  progress!: Table<Progress, string>;
  examples!: Table<ExampleCache, string>;
  constructor() {
    super('thai-tango');
    this.version(1).stores({
      progress: 'id, due, stage',
      examples: 'wordId',
    });
  }
}

export const db = new TangoDB();

export async function loadProgress(): Promise<Map<string, Progress>> {
  const rows = await db.progress.toArray();
  return new Map(rows.map((r) => [r.id, r]));
}

export async function exportAll(): Promise<string> {
  const [progress, examples] = await Promise.all([db.progress.toArray(), db.examples.toArray()]);
  return JSON.stringify({ app: 'thai-tango', version: 1, exported: Date.now(), progress, examples }, null, 2);
}

export async function importAll(json: string): Promise<number> {
  const data = JSON.parse(json);
  if (data?.app !== 'thai-tango') throw new Error('このアプリのバックアップファイルではありません');
  await db.transaction('rw', db.progress, db.examples, async () => {
    await db.progress.clear();
    await db.examples.clear();
    await db.progress.bulkPut(data.progress ?? []);
    await db.examples.bulkPut(data.examples ?? []);
  });
  return (data.progress ?? []).length;
}

export async function resetProgress(): Promise<void> {
  await db.progress.clear();
}
