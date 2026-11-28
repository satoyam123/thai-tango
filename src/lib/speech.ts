// Web Speech API でタイ語を読み上げる（仕様書 4.2）

let thaiVoice: SpeechSynthesisVoice | null = null;

function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const voices = speechSynthesis.getVoices();
  thaiVoice = voices.find((v) => v.lang === 'th-TH') ?? voices.find((v) => v.lang.startsWith('th')) ?? null;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** タイ語の音声が端末にあるか（声のリストが空のうちは不明として true を返す） */
export function hasThaiVoice(): boolean {
  if (!speechSupported()) return false;
  const voices = speechSynthesis.getVoices();
  if (voices.length === 0) return true;
  pickVoice();
  return thaiVoice !== null;
}

export function speak(text: string, rate = 1) {
  if (!speechSupported()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'th-TH';
  if (thaiVoice) u.voice = thaiVoice;
  u.rate = rate;
  speechSynthesis.speak(u);
}
