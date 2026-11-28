import { useState } from 'preact/hooks';
import { ready } from './lib/store';
import { Home } from './components/Home';
import { Study, type StudyMode } from './components/Study';
import { WordList } from './components/WordList';
import { Letters } from './components/Letters';
import { Settings } from './components/Settings';
import { IconCards, IconGear, IconHome, IconLetter, IconList } from './components/Icons';

type Tab = 'home' | 'study' | 'list' | 'letters' | 'settings';

const TABS: { key: Tab; label: string; Icon: (p: { size?: number }) => preact.JSX.Element }[] = [
  { key: 'home', label: 'ホーム', Icon: IconHome },
  { key: 'study', label: '学習', Icon: IconCards },
  { key: 'list', label: '一覧', Icon: IconList },
  { key: 'letters', label: '文字', Icon: IconLetter },
  { key: 'settings', label: '設定', Icon: IconGear },
];

export function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [mode, setMode] = useState<StudyMode>('today');
  const [session, setSession] = useState(0);

  if (!ready.value) return <div class="loading" />;

  const start = (m: StudyMode) => { setMode(m); setSession((s) => s + 1); setTab('study'); };

  return (
    <div class="app">
      <main class="main">
        {tab === 'home' && <Home onStart={start} />}
        {tab === 'study' && <Study key={session} mode={mode} onExit={() => setTab('home')} />}
        {tab === 'list' && <WordList />}
        {tab === 'letters' && <Letters />}
        {tab === 'settings' && <Settings />}
      </main>
      <nav class="tabbar">
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            class={`tab ${tab === key ? 'is-active' : ''}`}
            onClick={() => (key === 'study' && tab !== 'study' ? start('today') : setTab(key))}
          >
            <Icon />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
