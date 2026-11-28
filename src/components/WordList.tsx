import { useState } from 'preact/hooks';
import { progress } from '../lib/store';
import { settings } from '../lib/settings';
import { wordsOfLevel } from '../lib/words';
import { statusOf, type Status } from '../lib/srs';
import { SpeakButton } from './Study';

const FILTERS: { key: Status | 'all'; label: string }[] = [
  { key: 'all', label: 'すべて' },
  { key: 'new', label: '未学習' },
  { key: 'review', label: '要復習' },
  { key: 'mastered', label: '習得済み' },
];

export function WordList() {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Status | 'all'>('all');
  const [open, setOpen] = useState<string | null>(null);
  const map = progress.value;
  const query = q.trim().toLowerCase();

  const words = wordsOfLevel(settings.value.level).filter((w) => {
    if (filter !== 'all' && statusOf(map.get(w.id)) !== filter) return false;
    if (!query) return true;
    return w.thai.includes(query) || w.ja.includes(query) || w.roman.toLowerCase().includes(query);
  });

  return (
    <section class="screen list">
      <header class="screen-head">
        <p class="eyebrow">{settings.value.level}級</p>
        <h1>単語一覧</h1>
      </header>
      <input class="search" type="search" placeholder="タイ語・日本語・読みで検索" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
      <div class="modes">
        {FILTERS.map((f) => (
          <button key={f.key} class={`chip ${filter === f.key ? 'is-active' : ''}`} onClick={() => setFilter(f.key)}>{f.label}</button>
        ))}
      </div>
      <ul class="rows">
        {words.map((w) => {
          const s = statusOf(map.get(w.id));
          const isOpen = open === w.id;
          return (
            <li key={w.id} class="row" onClick={() => setOpen(isOpen ? null : w.id)}>
              <span class={`dot dot-${s}`} />
              <span class="row-thai">{w.thai}</span>
              <span class={`row-ja ${isOpen ? '' : 'is-masked'}`}>{isOpen ? `${w.ja}　${w.roman}` : 'タップで表示'}</span>
              <SpeakButton text={w.thai} small />
            </li>
          );
        })}
        {words.length === 0 && <li class="row-empty">該当する単語はありません</li>}
      </ul>
    </section>
  );
}
