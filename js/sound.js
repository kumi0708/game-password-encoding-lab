// =============================================================
// sound.js — WebAudio の矩形波でファミコン風の効果音を鳴らす
// （メロディはすべてこのプロジェクトのオリジナル）
// =============================================================
let ctx = null;
let enabled = true;

export function setSound(on) {
  enabled = on;
}
export function isSoundOn() {
  return enabled;
}

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// 1 音鳴らす
function tone(freq, start, dur, { type = 'square', vol = 0.06 } = {}) {
  const a = ac();
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, a.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + start);
  o.stop(a.currentTime + start + dur + 0.02);
}

const N = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI ノート番号 → 周波数

export function blip() {
  if (!enabled) return;
  tone(N(84), 0, 0.04, { vol: 0.03 });
}

export function select() {
  if (!enabled) return;
  tone(N(76), 0, 0.05, { vol: 0.04 });
  tone(N(83), 0.05, 0.06, { vol: 0.04 });
}

// 成功のファンファーレ
export function fanfare() {
  if (!enabled) return;
  const seq = [
    [72, 0, 0.12], [76, 0.12, 0.12], [79, 0.24, 0.12], [84, 0.36, 0.3],
    [81, 0.7, 0.12], [84, 0.82, 0.12], [88, 0.94, 0.5],
  ];
  seq.forEach(([n, t, d]) => tone(N(n), t, d, { vol: 0.05 }));
  [48, 55, 60].forEach((n, i) => tone(N(n), i * 0.36, 0.34, { type: 'triangle', vol: 0.08 }));
}

// 失敗のブザー
export function buzz() {
  if (!enabled) return;
  tone(N(45), 0, 0.18, { vol: 0.05 });
  tone(N(40), 0.2, 0.35, { vol: 0.05 });
}

// CRC 演算の一歩
export function tick(bit) {
  if (!enabled) return;
  tone(bit ? N(79) : N(67), 0, 0.03, { vol: 0.02 });
}
