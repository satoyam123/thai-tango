import { signal, effect } from '@preact/signals';

export type Settings = {
  geminiKey: string;
  geminiModel: string;
  speechRate: number;    // 1 = 通常, 0.7 = ゆっくり
  alwaysShowRoman: boolean;
  newPerDay: number;
  theme: 'system' | 'light' | 'dark';
  level: 5 | 4 | 3;
};

const KEY = 'thai-tango:settings';
const defaults: Settings = {
  geminiKey: '',
  geminiModel: 'gemini-flash-latest',
  speechRate: 1,
  alwaysShowRoman: false,
  newPerDay: 10,
  theme: 'system',
  level: 5,
};

function load(): Settings {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return defaults;
  }
}

export const settings = signal<Settings>(load());

effect(() => {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings.value));
  } catch {
    /* 保存できない環境では無視 */
  }
  document.documentElement.dataset.theme = settings.value.theme;
});

export function updateSettings(patch: Partial<Settings>) {
  settings.value = { ...settings.value, ...patch };
}
