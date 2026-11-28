import { useEffect, useRef, useState } from 'preact/hooks';
import { progress, markAgain, markKnown } from '../lib/store';
import { settings } from '../lib/settings';
import { WORD_BY_ID, wordsOfLevel, type Word } from '../lib/words';
import { buildTodayQueue, requeue, statusOf } from '../lib/srs';
import { speak, hasThaiVoice } from '../lib/speech';
import { db, type Example } from '../lib/db';
import { generateExamples, QuotaError } from '../lib/gemini';
import { IconBack, IconSparkle, IconSpeaker } from './Icons';

export type StudyMode = 'today' | 'review' | 'new' | 'all';

const MODE_LABEL: Record<StudyMode, string> = {
  today: '今日の学習', review: '要復習', new: '未学習', all: '全部',
};

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function initialQueue(mode: StudyMode): string[] {
  const ids = wordsOfLevel(settings.value.level).map((w) => w.id);
  const map = progress.value;
  switch (mode) {
    case 'today': {
      const scoped = new Map(ids.flatMap((id) => (map.has(id) ? [[id, map.get(id)!] as const] : [])));
      return buildTodayQueue(ids, scoped, settings.value.newPerDay, Date.now());
    }
    case 'review': return shuffle(ids.filter((id) => statusOf(map.get(id)) === 'review'));
    case 'new': return ids.filter((id) => !map.has(id));
    case 'all': return shuffle(ids);
  }
}

export function Study({ mode, onExit }: { mode: StudyMode; onExit: () => void }) {
  const [queue, setQueue] = useState<string[]>(() => initialQueue(mode));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showRoman, setShowRoman] = useState(settings.value.alwaysShowRoman);
  const total = new Set(queue).size;

  const word: Word | undefined = WORD_BY_ID.get(queue[index]);

  useEffect(() => {
    setFlipped(false);
    setShowRoman(settings.value.alwaysShowRoman);
  }, [index]);

  const go = (d: number) => setIndex((i) => Math.max(0, Math.min(queue.length, i + d)));

  const answer = async (known: boolean) => {
    if (!word) return;
    if (known) await markKnown(word.id);
    else {
      await markAgain(word.id);
      setQueue((q) => requeue(q, index, word.id));
    }
    go(1);
  };

  // スワイプ: 左=次へ, 右=前へ
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: TouchEvent) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; };
  const onTouchEnd = (e: TouchEvent) => {
    if (!touch.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.current.x, dy = t.clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  const done = index >= queue.length;

  return (
    <section class="screen study">
      <header class="study-head">
        <button class="icon-btn" onClick={onExit} aria-label="戻る"><IconBack /></button>
        <span class="study-title">{settings.value.level}級 · {MODE_LABEL[mode]}</span>
        <span class="study-count">{done ? queue.length : index + 1} / {queue.length}</span>
      </header>
      <div class="progress-bar"><span style={{ width: `${queue.length ? (index / queue.length) * 100 : 0}%` }} /></div>

      {queue.length === 0 ? (
        <Empty text="この条件の単語はありません" onExit={onExit} />
      ) : done ? (
        <Empty text={`おつかれさまでした。${total}語を学習しました。`} onExit={onExit} />
      ) : word && (
        <>
          <div class="card-area" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <div
              class={`card ${flipped ? 'is-flipped' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={flipped ? '表に戻す' : '答えを見る'}
              onClick={() => setFlipped((f) => !f)}
              onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped((f) => !f); } }}
            >
              <div class="card-face card-front">
                <StatusDot id={word.id} />
                <p class="thai">{word.thai}</p>
                <p class={`roman ${showRoman ? '' : 'is-hidden'}`}>{word.roman}</p>
                <p class="hint">タップで答え</p>
              </div>
              <div class="card-face card-back">
                <p class="thai thai-sm">{word.thai}</p>
                <p class="roman">{word.roman}</p>
                <p class="ja">{word.ja}</p>
                <p class="meta">{word.pos} · {word.category}{word.classifier ? ` · 類別詞 ${word.classifier}` : ''}</p>
              </div>
            </div>
            <div class="card-tools">
              <button class="tool" onClick={() => setShowRoman((s) => !s)} aria-pressed={showRoman}>読み</button>
              <SpeakButton text={word.thai} />
            </div>
          </div>

          {flipped ? (
            <>
              <Examples word={word} />
              <div class="answer-bar">
                <button class="btn-again" onClick={() => answer(false)}>もう一度</button>
                <button class="btn-known" onClick={() => answer(true)}>覚えた</button>
              </div>
            </>
          ) : (
            <div class="answer-bar">
              <button class="btn-ghost" onClick={() => setFlipped(true)}>答えを見る</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Empty({ text, onExit }: { text: string; onExit: () => void }) {
  return (
    <div class="empty">
      <p>{text}</p>
      <button class="btn-primary" onClick={onExit}>ホームへ</button>
    </div>
  );
}

function StatusDot({ id }: { id: string }) {
  const s = statusOf(progress.value.get(id));
  const label = { new: '未学習', review: '要復習', mastered: '習得済み' }[s];
  return <span class={`status status-${s}`}><i />{label}</span>;
}

export function SpeakButton({ text, small }: { text: string; small?: boolean }) {
  const [warn, setWarn] = useState(false);
  return (
    <>
      <button
        class={`tool tool-icon ${small ? 'tool-sm' : ''}`}
        aria-label="発音を聞く"
        onClick={(e) => {
          e.stopPropagation();
          if (!hasThaiVoice()) { setWarn(true); return; }
          speak(text, settings.value.speechRate);
        }}
      >
        <IconSpeaker size={small ? 18 : 22} />
      </button>
      {warn && (
        <div class="toast" onClick={() => setWarn(false)}>
          タイ語の音声が見つかりません。Androidの「設定 → テキスト読み上げ → Google音声サービス」でタイ語の音声データを入れてください。
        </div>
      )}
    </>
  );
}

function Examples({ word }: { word: Word }) {
  const [items, setItems] = useState<Example[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setItems([]); setError('');
    db.examples.get(word.id).then((c) => c && setItems(c.items));
  }, [word.id]);

  const generate = async () => {
    const { geminiKey, geminiModel } = settings.value;
    if (!geminiKey) { setError('設定画面でGemini APIキーを入力してください。'); return; }
    setLoading(true); setError('');
    try {
      const fresh = await generateExamples(word, geminiKey, geminiModel, items.map((i) => i.thai));
      const next = [...items, ...fresh];
      setItems(next);
      await db.examples.put({ wordId: word.id, items: next, updated: Date.now() });
    } catch (e) {
      setError(e instanceof QuotaError ? e.message : (e as Error).message || '例文を生成できませんでした。');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="examples">
      {items.map((ex, i) => (
        <div class="example" key={i}>
          <div class="example-text">
            <p class="ex-thai">{ex.thai}</p>
            <p class="ex-roman">{ex.roman}</p>
            <p class="ex-ja">{ex.ja}</p>
          </div>
          <SpeakButton text={ex.thai} small />
        </div>
      ))}
      {items.length > 0 && <p class="ai-note">AIが作成した例文です。誤りを含む場合があります。</p>}
      {error && <p class="error">{error}</p>}
      <button class="btn-soft" onClick={generate} disabled={loading}>
        <IconSparkle size={18} />
        {loading ? '作成中…' : items.length ? '別の例文' : '例文をつくる'}
      </button>
    </div>
  );
}
