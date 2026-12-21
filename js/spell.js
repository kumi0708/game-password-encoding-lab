// =============================================================
// spell.js — 復活の呪文の符号化・復号・CRC のコアロジック
// ブラウザでも Node.js でも動く純粋な ES Module。
// =============================================================

// ---- 64 種類の文字（2^6 = 64 → 1 文字 = 6 ビット） ----------------
// 清音 46 文字 + 濁音・半濁音のうち 18 文字 = 64 文字。
// 「ぢ」「づ」は読み間違えやすいので除外している。
export const CHARSET =
  'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん' +
  'がぎぐげござじずぜぞだでどばびぶべぼ';

if ([...CHARSET].length !== 64) {
  throw new Error('CHARSET must contain exactly 64 characters');
}

export const SPELL_LENGTH = 20; // 20 文字
export const BITS_PER_CHAR = 6; // 1 文字 6 ビット
export const TOTAL_BITS = SPELL_LENGTH * BITS_PER_CHAR; // 120 ビット = 15 バイト
export const CHECK_BITS = 8; // 検査値（CRC-16 の下位 8 ビット）
export const DATA_BITS = TOTAL_BITS - CHECK_BITS; // 112 ビット = 14 バイト

// ---- ビットレイアウト（合計 112 ビット） ------------------------------
// 各フィールドを何ビットで表すかの「設計図」。
export const FIELDS = [
  { key: 'name', bits: 24, color: '#ff6b6b' }, // 名前 4 文字 × 6 ビット
  { key: 'exp', bits: 16, color: '#ffd93d' }, // 経験値 0〜65535
  { key: 'gold', bits: 16, color: '#f9a825' }, // 所持金 0〜65535
  { key: 'weapon', bits: 3, color: '#4dd0e1' }, // 武器 8 種
  { key: 'armor', bits: 3, color: '#29b6f6' }, // 鎧 8 種
  { key: 'shield', bits: 2, color: '#5c6bc0' }, // 盾 4 種
  { key: 'items', bits: 24, color: '#81c784' }, // 道具袋 6 枠 × 4 ビット
  { key: 'herbs', bits: 4, color: '#aed581' }, // 回復の実 0〜15
  { key: 'keys', bits: 4, color: '#c5e1a5' }, // 扉のかぎ 0〜15
  { key: 'flags', bits: 12, color: '#ba68c8' }, // 冒険フラグ 12 個
  { key: 'salt', bits: 4, color: '#90a4ae' }, // ゆらぎ（同じデータでも違う呪文に）
];
export const CHECK_FIELD = { key: 'check', bits: CHECK_BITS, color: '#ef5350' };

const fieldTotal = FIELDS.reduce((s, f) => s + f.bits, 0);
if (fieldTotal !== DATA_BITS) {
  throw new Error(`FIELDS total ${fieldTotal} != ${DATA_BITS}`);
}

export const NAME_LENGTH = 4;
export const ITEM_SLOTS = 6;
export const FLAG_COUNT = 12;

// ---- 文字 ⇔ 番号 ------------------------------------------------------
const CHARS = [...CHARSET];
const CHAR_INDEX = new Map(CHARS.map((c, i) => [c, i]));

export function charToIndex(ch) {
  return CHAR_INDEX.has(ch) ? CHAR_INDEX.get(ch) : -1;
}
export function indexToChar(i) {
  return CHARS[i & 63];
}

// カタカナ → ひらがな、空白除去などの入力正規化
export function normalizeSpell(text) {
  return [...String(text)]
    .map((c) => {
      const code = c.charCodeAt(0);
      // カタカナ（ァ〜ヶ）をひらがなへ
      if (code >= 0x30a1 && code <= 0x30f6) return String.fromCharCode(code - 0x60);
      return c;
    })
    .filter((c) => !/[\s・\-ー]/.test(c))
    .join('');
}

// ---- ビット列ユーティリティ ------------------------------------------
export function pushBits(bits, value, width) {
  for (let i = width - 1; i >= 0; i--) bits.push((value >>> i) & 1);
}
export function readBits(bits, offset, width) {
  let v = 0;
  for (let i = 0; i < width; i++) v = (v << 1) | bits[offset + i];
  return v >>> 0;
}
export function bitsToBytes(bits) {
  const bytes = new Uint8Array(Math.ceil(bits.length / 8));
  bits.forEach((b, i) => {
    if (b) bytes[i >> 3] |= 0x80 >> (i & 7);
  });
  return bytes;
}

// ---- 冒険データ → 112 ビット -----------------------------------------
export function clampState(s) {
  const clamp = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  const name = [...String(s.name ?? '')].filter((c) => CHAR_INDEX.has(c));
  while (name.length < NAME_LENGTH) name.push(CHARS[0]);
  const items = Array.from({ length: ITEM_SLOTS }, (_, i) => clamp(s.items?.[i], 15));
  const flags = Array.from({ length: FLAG_COUNT }, (_, i) => !!s.flags?.[i]);
  return {
    name: name.slice(0, NAME_LENGTH).join(''),
    exp: clamp(s.exp, 65535),
    gold: clamp(s.gold, 65535),
    weapon: clamp(s.weapon, 7),
    armor: clamp(s.armor, 7),
    shield: clamp(s.shield, 3),
    items,
    herbs: clamp(s.herbs, 15),
    keys: clamp(s.keys, 15),
    flags,
    salt: clamp(s.salt, 15),
  };
}

export function packState(state) {
  const s = clampState(state);
  const bits = [];
  for (const c of s.name) pushBits(bits, CHAR_INDEX.get(c), 6);
  pushBits(bits, s.exp, 16);
  pushBits(bits, s.gold, 16);
  pushBits(bits, s.weapon, 3);
  pushBits(bits, s.armor, 3);
  pushBits(bits, s.shield, 2);
  for (const it of s.items) pushBits(bits, it, 4);
  pushBits(bits, s.herbs, 4);
  pushBits(bits, s.keys, 4);
  for (const f of s.flags) bits.push(f ? 1 : 0);
  pushBits(bits, s.salt, 4);
  return bits;
}

export function unpackState(bits) {
  let p = 0;
  const take = (w) => {
    const v = readBits(bits, p, w);
    p += w;
    return v;
  };
  let name = '';
  for (let i = 0; i < NAME_LENGTH; i++) name += indexToChar(take(6));
  const exp = take(16);
  const gold = take(16);
  const weapon = take(3);
  const armor = take(3);
  const shield = take(2);
  const items = Array.from({ length: ITEM_SLOTS }, () => take(4));
  const herbs = take(4);
  const keys = take(4);
  const flags = Array.from({ length: FLAG_COUNT }, () => take(1) === 1);
  const salt = take(4);
  return { name, exp, gold, weapon, armor, shield, items, herbs, keys, flags, salt };
}

// ---- CRC-16/CCITT-FALSE -----------------------------------------------
// 生成多項式 x^16 + x^12 + x^5 + 1 → 0x1021、初期値 0xFFFF、反転なし。
export const CRC16_POLY = 0x1021;
export const CRC16_INIT = 0xffff;

// ビットを 1 個ずつ流し込む素直な実装（回路と同じ動き）
export function crc16Bits(bits, { trace = false } = {}) {
  let reg = CRC16_INIT;
  const steps = trace ? [] : null;
  for (let i = 0; i < bits.length; i++) {
    const before = reg;
    const top = (reg >>> 15) & 1; // レジスタからあふれるビット
    const feedback = top ^ bits[i]; // 入力ビットと XOR
    reg = (reg << 1) & 0xffff; // 左シフト
    if (feedback) reg ^= CRC16_POLY; // 1 なら多項式で XOR（割り算の引き算）
    if (trace) steps.push({ i, inBit: bits[i], top, feedback, before, after: reg });
  }
  return trace ? { crc: reg, steps } : reg;
}

// バイト単位（一般的な実装形）
export function crc16(bytes) {
  let crc = CRC16_INIT;
  for (const b of bytes) {
    crc ^= b << 8;
    for (let k = 0; k < 8; k++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ CRC16_POLY) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

// ---- CRC-32（Ethernet / PNG / ZIP 共通の IEEE 802.3 版） --------------
// 多項式 0x04C11DB7 をビット反転した 0xEDB88320 を使う、LSB ファーストの実装。
let CRC32_TABLE = null;
function crc32Table() {
  if (CRC32_TABLE) return CRC32_TABLE;
  CRC32_TABLE = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    CRC32_TABLE[n] = c >>> 0;
  }
  return CRC32_TABLE;
}
export function crc32(bytes, start = 0, end = bytes.length) {
  const t = crc32Table();
  let c = 0xffffffff;
  for (let i = start; i < end; i++) c = t[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// ---- 攪拌（スクランブル） ---------------------------------------------
// 1 か所を変えると後ろの文字すべてが変わるよう、前の出力を足し込む。
// out[i] = (raw[i] + out[i-1] + 7i + 11) mod 64
export function scramble(raw) {
  const out = [];
  let prev = 0;
  raw.forEach((v, i) => {
    const o = (v + prev + 7 * i + 11) & 63;
    out.push(o);
    prev = o;
  });
  return out;
}
export function unscramble(out) {
  const raw = [];
  let prev = 0;
  out.forEach((o, i) => {
    raw.push((o - prev - 7 * i - 11) & 63);
    prev = o;
  });
  return raw;
}

// ---- エンコード：冒険データ → 20 文字の呪文 ---------------------------
export function encode(state) {
  const dataBits = packState(state); // 112 ビット
  const dataBytes = bitsToBytes(dataBits); // 14 バイト
  const crc = crc16(dataBytes); // 16 ビット
  const check = crc & 0xff; // 下位 8 ビットだけ記録
  const allBits = dataBits.slice();
  pushBits(allBits, check, CHECK_BITS); // 120 ビット
  const raw = [];
  for (let i = 0; i < SPELL_LENGTH; i++) raw.push(readBits(allBits, i * 6, 6));
  const scrambled = scramble(raw);
  const spell = scrambled.map(indexToChar).join('');
  return { state: clampState(state), dataBits, dataBytes, crc, check, allBits, raw, scrambled, spell };
}

// ---- デコード：呪文 → 冒険データ（検査付き） ---------------------------
export function decode(text) {
  const chars = [...normalizeSpell(text)];
  if (chars.length !== SPELL_LENGTH) {
    return { ok: false, reason: 'length', length: chars.length };
  }
  const indices = chars.map(charToIndex);
  const badPos = indices.findIndex((v) => v < 0);
  if (badPos >= 0) return { ok: false, reason: 'char', position: badPos, char: chars[badPos] };

  const raw = unscramble(indices);
  const allBits = [];
  raw.forEach((v) => pushBits(allBits, v, 6));
  const dataBits = allBits.slice(0, DATA_BITS);
  const storedCheck = readBits(allBits, DATA_BITS, CHECK_BITS);
  const dataBytes = bitsToBytes(dataBits);
  const crc = crc16(dataBytes);
  const computedCheck = crc & 0xff;
  const ok = storedCheck === computedCheck;
  return {
    ok,
    reason: ok ? null : 'crc',
    spell: chars.join(''),
    indices,
    raw,
    allBits,
    dataBits,
    dataBytes,
    crc,
    storedCheck,
    computedCheck,
    state: unpackState(dataBits),
  };
}

// 5 文字ごとに区切って表示する
export function formatSpell(spell) {
  const c = [...spell];
  const groups = [];
  for (let i = 0; i < c.length; i += 5) groups.push(c.slice(i, i + 5).join(''));
  return groups.join(' ');
}

// 経験値からレベルを計算（表示用。呪文には含めない＝導出できる値は記録しない）
export const LEVEL_TABLE = [0, 10, 30, 70, 130, 220, 350, 520, 750, 1050, 1450, 1950, 2600, 3400, 4400, 5600, 7000, 8700, 10700, 13000, 16000, 20000, 25000, 31000, 38000, 46000, 55000, 65000];
export function levelFromExp(exp) {
  let lv = 1;
  for (let i = 0; i < LEVEL_TABLE.length; i++) if (exp >= LEVEL_TABLE[i]) lv = i + 1;
  return lv;
}

// 誤り検出の実験：ランダムな入力ミスをたくさん作って、何割検出できるか
export function runErrorExperiment(spell, kind, trials, rng = Math.random) {
  const base = [...spell].map(charToIndex);
  let detected = 0;
  let changedData = 0;
  for (let t = 0; t < trials; t++) {
    const v = base.slice();
    if (kind === 'one') {
      const p = Math.floor(rng() * 20);
      v[p] = (v[p] + 1 + Math.floor(rng() * 63)) & 63;
    } else if (kind === 'two') {
      const p = Math.floor(rng() * 20);
      let q = Math.floor(rng() * 19);
      if (q >= p) q++;
      v[p] = (v[p] + 1 + Math.floor(rng() * 63)) & 63;
      v[q] = (v[q] + 1 + Math.floor(rng() * 63)) & 63;
    } else if (kind === 'swap') {
      let p;
      do p = Math.floor(rng() * 19);
      while (v[p] === v[p + 1] && base.some((x, i) => i < 19 && x !== base[i + 1]));
      [v[p], v[p + 1]] = [v[p + 1], v[p]];
    } else {
      // random: まったくデタラメな 20 文字
      for (let i = 0; i < 20; i++) v[i] = Math.floor(rng() * 64);
    }
    const r = decode(v.map(indexToChar).join(''));
    if (!r.ok) detected++;
    if (v.some((x, i) => x !== base[i])) changedData++;
  }
  return { trials, detected, missed: trials - detected, changed: changedData };
}
