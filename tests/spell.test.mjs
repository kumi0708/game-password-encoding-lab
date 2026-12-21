// node --test tests/ で実行するユニットテスト
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARSET, encode, decode, crc16, crc16Bits, crc32, scramble, unscramble,
  packState, unpackState, bitsToBytes, runErrorExperiment, normalizeSpell,
} from '../js/spell.js';

const enc = (s) => new TextEncoder().encode(s);

const sample = {
  name: 'ゆうき', // 3 文字 → 4 文字目は「あ」で埋まる
  exp: 1500,
  gold: 800,
  weapon: 2,
  armor: 1,
  shield: 1,
  items: [1, 3, 0, 0, 7, 15],
  herbs: 5,
  keys: 2,
  flags: [true, false, true, false, false, false, false, false, false, false, false, true],
  salt: 9,
};

test('文字セットは 64 文字で重複なし', () => {
  const chars = [...CHARSET];
  assert.equal(chars.length, 64);
  assert.equal(new Set(chars).size, 64);
});

test('CRC-16/CCITT-FALSE の標準チェック値', () => {
  assert.equal(crc16(enc('123456789')), 0x29b1);
});

test('ビット単位 CRC とバイト単位 CRC は一致する', () => {
  const bits = packState(sample);
  assert.equal(crc16Bits(bits), crc16(bitsToBytes(bits)));
});

test('CRC-32 の標準チェック値', () => {
  assert.equal(crc32(enc('123456789')), 0xcbf43926);
});

test('攪拌は可逆', () => {
  const raw = Array.from({ length: 20 }, (_, i) => (i * 37) & 63);
  assert.deepEqual(unscramble(scramble(raw)), raw);
});

test('pack → unpack で元に戻る', () => {
  const s = unpackState(packState(sample));
  assert.equal(s.name, 'ゆうきあ');
  assert.equal(s.exp, 1500);
  assert.equal(s.gold, 800);
  assert.deepEqual(s.items, sample.items);
  assert.deepEqual(s.flags, sample.flags);
});

test('encode → decode で冒険が復活する', () => {
  const e = encode(sample);
  assert.equal([...e.spell].length, 20);
  const d = decode(e.spell);
  assert.equal(d.ok, true);
  assert.equal(d.state.exp, 1500);
  assert.equal(d.state.gold, 800);
  assert.equal(d.state.salt, 9);
});

test('カタカナや空白が混じっても復号できる', () => {
  const e = encode(sample);
  const kata = [...e.spell].map((c) => String.fromCharCode(c.charCodeAt(0) + 0x60)).join('');
  assert.equal(normalizeSpell(kata.slice(0, 5) + ' ' + kata.slice(5)), e.spell);
  assert.equal(decode(kata).ok, true);
});

test('1 文字の入力ミスはほぼ確実に検出される', () => {
  const e = encode(sample);
  let seed = 1;
  const rng = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
  const r = runErrorExperiment(e.spell, 'one', 2000, rng);
  assert.ok(r.detected / r.trials > 0.97, `detect rate ${r.detected / r.trials}`);
});

test('長さ違い・使えない文字はエラー', () => {
  assert.equal(decode('あいう').reason, 'length');
  assert.equal(decode('あいうえおかきくけこさしすせそたちつてa').reason, 'char');
});

test('ZIP と Ethernet は本物の形式で CRC-32 を持つ', async () => {
  const { buildZip, buildEthernet } = await import('../js/formats.js');
  const { execFileSync } = await import('node:child_process');
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const f = `${mkdtempSync(`${tmpdir()}/spell-`)}/a.zip`;
  writeFileSync(f, buildZip('message.txt', 'じゅもん').zip);
  assert.match(execFileSync('unzip', ['-t', f]).toString(), /No errors/);
  // FCS まで含めた CRC-32 は必ず同じ定数（剰余）になる
  assert.equal(crc32(buildEthernet('じゅもん').frame), 0x2144df1c);
});
