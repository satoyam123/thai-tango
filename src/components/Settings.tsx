import { useState } from 'preact/hooks';
import { settings, updateSettings } from '../lib/settings';
import { exportAll, importAll, resetProgress } from '../lib/db';
import { initStore } from '../lib/store';
import { speak } from '../lib/speech';

export function Settings() {
  const s = settings.value;
  const [msg, setMsg] = useState('');
  const [showKey, setShowKey] = useState(false);

  const doExport = async () => {
    const blob = new Blob([await exportAll()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `thai-tango-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const doImport = async (file?: File) => {
    if (!file) return;
    try {
      const n = await importAll(await file.text());
      await initStore();
      setMsg(`${n}語の学習記録を読み込みました。`);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  return (
    <section class="screen settings">
      <header class="screen-head">
        <p class="eyebrow">การตั้งค่า</p>
        <h1>設定</h1>
      </header>

      <div class="group">
        <h2>学習</h2>
        <label class="field">
          <span>1日の新しい単語</span>
          <select value={s.newPerDay} onChange={(e) => updateSettings({ newPerDay: Number((e.target as HTMLSelectElement).value) })}>
            {[5, 10, 15, 20, 30].map((n) => <option value={n}>{n}語</option>)}
          </select>
        </label>
        <label class="field">
          <span>発音記号を常に表示</span>
          <input type="checkbox" class="switch" checked={s.alwaysShowRoman} onChange={(e) => updateSettings({ alwaysShowRoman: (e.target as HTMLInputElement).checked })} />
        </label>
      </div>

      <div class="group">
        <h2>音声</h2>
        <div class="field">
          <span>読み上げ速度</span>
          <div class="seg">
            <button class={s.speechRate === 1 ? 'is-active' : ''} onClick={() => updateSettings({ speechRate: 1 })}>通常</button>
            <button class={s.speechRate !== 1 ? 'is-active' : ''} onClick={() => updateSettings({ speechRate: 0.7 })}>ゆっくり</button>
          </div>
        </div>
        <button class="btn-soft" onClick={() => speak('สวัสดีครับ', s.speechRate)}>音声テスト（สวัสดีครับ）</button>
        <p class="note">音が出ない場合：Androidの「設定 → システム → 言語と入力 → テキスト読み上げ」で Google音声サービスを選び、タイ語の音声データをインストールしてください（端末により項目名が異なります）。</p>
      </div>

      <div class="group">
        <h2>例文（Gemini API）</h2>
        <label class="field field-col">
          <span>APIキー</span>
          <div class="key-row">
            <input type={(showKey ? 'text' : 'password') as 'text'} value={s.geminiKey} placeholder="Google AI Studio で発行したキー" autocomplete="off"
              onChange={(e) => updateSettings({ geminiKey: (e.target as HTMLInputElement).value.trim() })} />
            <button class="tool" onClick={() => setShowKey((v) => !v)}>{showKey ? '隠す' : '表示'}</button>
          </div>
        </label>
        <label class="field field-col">
          <span>モデル名</span>
          <input type="text" value={s.geminiModel} onChange={(e) => updateSettings({ geminiModel: (e.target as HTMLInputElement).value.trim() || 'gemini-flash-latest' })} />
        </label>
        <p class="note">キーはこの端末の中にだけ保存されます。無料枠の上限は Google AI Studio で確認できます。</p>
      </div>

      <div class="group">
        <h2>表示</h2>
        <div class="seg seg-wide">
          {(['system', 'light', 'dark'] as const).map((t) => (
            <button class={s.theme === t ? 'is-active' : ''} onClick={() => updateSettings({ theme: t })}>
              {{ system: '端末に合わせる', light: 'ライト', dark: 'ダーク' }[t]}
            </button>
          ))}
        </div>
      </div>

      <div class="group">
        <h2>データ</h2>
        <button class="btn-soft" onClick={doExport}>学習記録を書き出す</button>
        <label class="btn-soft file">
          学習記録を読み込む
          <input type="file" accept="application/json" onChange={(e) => doImport((e.target as HTMLInputElement).files?.[0])} />
        </label>
        <button class="btn-danger" onClick={async () => {
          if (confirm('学習記録をすべて消去します。よろしいですか？')) { await resetProgress(); await initStore(); setMsg('学習記録を消去しました。'); }
        }}>学習記録をリセット</button>
        {msg && <p class="note">{msg}</p>}
      </div>
    </section>
  );
}
