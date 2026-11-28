import { progress } from '../lib/store';
import { settings, updateSettings } from '../lib/settings';
import { LEVELS, wordsOfLevel, type Level } from '../lib/words';
import { buildTodayQueue, isDue, statusOf } from '../lib/srs';
import type { StudyMode } from './Study';

function Ring({ value }: { value: number }) {
  const r = 17, c = 2 * Math.PI * r;
  return (
    <svg class="ring" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r={r} class="ring-track" />
      <circle cx="20" cy="20" r={r} class="ring-fill" stroke-dasharray={c} stroke-dashoffset={c * (1 - value)} />
    </svg>
  );
}

export function Home({ onStart }: { onStart: (mode: StudyMode) => void }) {
  const level = settings.value.level;
  const map = progress.value;
  const now = Date.now();

  const stats = (lv: Level) => {
    const ws = wordsOfLevel(lv);
    const mastered = ws.filter((w) => statusOf(map.get(w.id)) === 'mastered').length;
    return { total: ws.length, mastered };
  };

  const ids = wordsOfLevel(level).map((w) => w.id);
  const due = ids.filter((id) => { const p = map.get(id); return p && isDue(p, now); }).length;
  const today = buildTodayQueue(ids, new Map(ids.flatMap((id) => (map.has(id) ? [[id, map.get(id)!]] : []))), settings.value.newPerDay, now);
  const fresh = today.length - due;

  return (
    <section class="screen home">
      <header class="screen-head">
        <p class="eyebrow">ภาษาไทย · 実用タイ語検定</p>
        <h1>単語帳</h1>
      </header>

      <div class="levels">
        {LEVELS.map((lv) => {
          const s = stats(lv);
          const empty = s.total === 0;
          return (
            <button
              key={lv}
              class={`level ${lv === level ? 'is-active' : ''}`}
              disabled={empty}
              onClick={() => updateSettings({ level: lv })}
            >
              <Ring value={s.total ? s.mastered / s.total : 0} />
              <span class="level-name">{lv}級</span>
              <span class="level-meta">{empty ? '準備中' : `${s.mastered} / ${s.total}`}</span>
            </button>
          );
        })}
      </div>

      <div class="today">
        <div class="today-nums">
          <div><span class="num">{due}</span><span class="label">復習</span></div>
          <div><span class="num">{fresh}</span><span class="label">新しい単語</span></div>
        </div>
        <button class="btn-primary" disabled={today.length === 0} onClick={() => onStart('today')}>
          {today.length ? `今日の学習をはじめる` : '今日の学習は完了しました'}
        </button>
      </div>

      <div class="modes">
        <button class="chip" onClick={() => onStart('review')}>要復習だけ</button>
        <button class="chip" onClick={() => onStart('new')}>未学習だけ</button>
        <button class="chip" onClick={() => onStart('all')}>全部（シャッフル）</button>
      </div>
    </section>
  );
}
