import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateExamples, QuotaError } from '../src/lib/gemini';
import type { Word } from '../src/lib/words';

const word: Word = { id: 'g5-001', thai: 'สวัสดี', roman: 'sà-wàt-dii', ja: 'こんにちは', pos: '感動詞', category: 'あいさつ', level: 5 };
const ok = () => new Response(JSON.stringify({
  candidates: [{ content: { parts: [{ text: JSON.stringify([{ thai: 'สวัสดีครับ', roman: 'sà-wàt-dii khráp', ja: 'こんにちは' }]) }] } }],
}), { status: 200 });
const err = (status: number) => new Response('{}', { status });

async function run(responses: Response[], model = 'my-model') {
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => responses.shift()!);
  vi.stubGlobal('fetch', fetchMock);
  vi.useFakeTimers();
  const p = generateExamples(word, 'key', model);
  p.catch(() => {});
  await vi.runAllTimersAsync();
  return { p, fetchMock };
}

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('例文生成の再試行', () => {
  it('503が続いたら再試行し、予備のモデルで成功する', async () => {
    const { p, fetchMock } = await run([err(503), err(503), err(503), ok()]);
    await expect(p).resolves.toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(String(fetchMock.mock.calls[3][0])).toContain('gemini-flash-latest');
  });

  it('1回目の503の後に成功すれば同じモデルのまま', async () => {
    const { p, fetchMock } = await run([err(503), ok()]);
    await expect(p).resolves.toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('全モデルで429ならQuotaError', async () => {
    const { p } = await run([err(429), err(429), err(429)]);
    await expect(p).rejects.toBeInstanceOf(QuotaError);
  });

  it('403はキーの確認を促してすぐ止まる', async () => {
    const { p, fetchMock } = await run([err(403)]);
    await expect(p).rejects.toThrow('APIキー');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
