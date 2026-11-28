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

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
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
      }),
    },
  );

  if (res.status === 429) throw new QuotaError('本日の生成上限に達しました。保存済みの例文のみ表示します。');
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`例文を生成できませんでした（${res.status}）${body.slice(0, 120)}`);
  }
  const data = await res.json();
  const text: string = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  const items = JSON.parse(text) as Example[];
  return items.filter((e) => e.thai && e.ja).slice(0, 2);
}
