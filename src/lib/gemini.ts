// Gemini API で例文を生成する（仕様書 4.4）
import type { Example } from './db';
import type { Word } from './words';

export class QuotaError extends Error {}

export async function generateExamples(word: Word, apiKey: string, model: string, avoid: string[] = []): Promise<Example[]> {
  const prompt = [
    'あなたは日本人向けのタイ語教師です。',
    `タイ語の単語「${word.thai}」（意味：${word.ja}）を使った、実用タイ語検定${word.level}級レベルの短い例文を2つ作ってください。`,
    '条件:',
    '- 1文は5〜10語程度。初級の基本語彙だけを使う',
    '- 自然で日常的な文にする',
    '- roman は声調記号付きの発音記号（例: sà-wàt-dii）で、単語の間は半角スペース',
    '- ja は自然な日本語訳',
    avoid.length ? `- 次の文とは別の文にする: ${avoid.join(' / ')}` : '',
  ].filter(Boolean).join('\n');

  const body = JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: { thai: { type: 'STRING' }, roman: { type: 'STRING' }, ja: { type: 'STRING' } },
          required: ['thai', 'roman', 'ja'],
        },
      },
    },
  });

  // 混雑時 (503/500) は待って再試行し、それでもだめなら予備のモデルに切り替える
  const models = [...new Set([model, ...FALLBACK_MODELS])];
  let lastStatus = 0;
  for (const m of models) {
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) await sleep(1500 * attempt);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`,
        { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }, body },
      );
      if (res.ok) return parse(await res.json());
      lastStatus = res.status;
      if (res.status === 503 || res.status === 500) continue; // 混雑: 同じモデルで再試行
      if (res.status === 429 || res.status === 404) break;     // 上限・モデルなし: 次のモデルへ
      throw new Error(messageFor(res.status));
    }
  }
  if (lastStatus === 429) throw new QuotaError('本日の生成上限に達しました。保存済みの例文のみ表示します。');
  throw new Error(messageFor(lastStatus));
}

const FALLBACK_MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest'];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function messageFor(status: number): string {
  switch (status) {
    case 400: return 'リクエストが受け付けられませんでした。設定のモデル名を確認してください。';
    case 401:
    case 403: return 'APIキーが正しくないか、使えない状態です。設定画面でキーを確認してください。';
    case 404: return 'モデルが見つかりません。設定のモデル名を確認してください。';
    case 500:
    case 503: return 'Geminiが混み合っています。少し時間をおいてもう一度お試しください。';
    default: return `例文を生成できませんでした（${status}）。`;
  }
}

function parse(data: unknown): Example[] {
  const d = data as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text: string = d?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  const items = JSON.parse(text) as Example[];
  return items.filter((e) => e.thai && e.ja).slice(0, 2);
}
