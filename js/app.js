// app.js — 画面の描画と操作
import * as S from './spell.js';
import { mountSprites, spriteCanvas, grassTile, castleCanvas, paintScene } from './sprites.js';
import { applyLang, getLang, t, game } from './i18n.js';
import * as snd from './sound.js';
import { hex, buildEthernet, parsePng, buildZip } from './formats.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
const rand = (n) => Math.floor(Math.random() * n);
const bin = (v, w) => v.toString(2).padStart(w, '0');
const ALL_FIELDS = [...S.FIELDS, S.CHECK_FIELD];
const BIT_FIELD = ALL_FIELDS.flatMap((f) => Array(f.bits).fill(f)); // ビット位置 → フィールド

const state = {
  name: 'そらまめ', exp: 1500, gold: 800, weapon: 3, armor: 2, shield: 1,
  items: [1, 2, 3, 0, 0, 0], herbs: 5, keys: 2,
  flags: Array.from({ length: 12 }, (_, i) => i < 4), salt: 9,
};
let enc = S.encode(state);
let entry = [];
let lastResult = null;

/* ---------- ① 符号化 ---------- */
const NUMS = { fExp: 'exp', fGold: 'gold', fHerbs: 'herbs', fKeys: 'keys', fSalt: 'salt' };
const SELECTS = { fWeapon: ['weapon', 'weapons'], fArmor: ['armor', 'armors'], fShield: ['shield', 'shields'] };

function fillSelect(sel, names, value) {
  sel.replaceChildren(...names.map((n, i) => new Option(n, i)));
  sel.value = value;
}

// 言語切り替え時にも作り直す入力欄
function buildEditor() {
  const g = game();
  for (const [id, [key, list]] of Object.entries(SELECTS)) fillSelect($(id), g[list], state[key]);
  $('itemSlots').replaceChildren(...state.items.map((v, i) => {
    const s = el('select');
    s.setAttribute('aria-label', `${g.fields.items} ${i + 1}`);
    fillSelect(s, g.items, v);
    s.onchange = () => { state.items[i] = +s.value; update(); };
    return s;
  }));
  $('flagList').replaceChildren(...g.flags.map((name, i) => {
    const l = el('label');
    const c = el('input');
    c.type = 'checkbox';
    c.checked = state.flags[i];
    c.onchange = () => { state.flags[i] = c.checked; update(); };
    l.append(c, name);
    return l;
  }));
  $('layoutBar').replaceChildren(...ALL_FIELDS.map((f) => {
    const s = el('span', '', f.bits);
    s.style.flex = f.bits;
    s.style.background = f.color;
    s.title = `${g.fields[f.key]}: ${f.bits} bit`;
    return s;
  }));
  $('layoutLegend').replaceChildren(...ALL_FIELDS.map((f) => {
    const s = el('span');
    const i = el('i');
    i.style.background = f.color;
    s.append(i, `${g.fields[f.key]} ${f.bits}`);
    return s;
  }));
}

function syncInputs(skip) {
  for (const [id, key] of Object.entries(NUMS)) if ($(id) !== skip) $(id).value = state[key];
  $('fExpR').value = state.exp;
  $('fGoldR').value = state.gold;
  if ($('fName') !== skip) $('fName').value = state.name;
}

function bitSpan(bit, i) {
  const s = el('span', '', bit);
  s.style.background = BIT_FIELD[i].color;
  s.title = game().fields[BIT_FIELD[i].key];
  return s;
}

function update(skip) {
  const prev = enc.spell;
  Object.assign(state, { ...S.clampState(state), name: state.name });
  enc = S.encode(state);
  syncInputs(skip);
  $('lvView').textContent = S.levelFromExp(state.exp);
  $('bitGrid').replaceChildren(...enc.raw.map((r, i) => {
    const col = el('div', 'bg-col');
    const bits = el('div', 'bg-bits');
    for (let k = i * 6; k < i * 6 + 6; k++) bits.append(bitSpan(enc.allBits[k], k));
    const changed = prev[i] !== enc.spell[i];
    col.append(bits, el('div', 'n', r), el('div', 'sc', `→${enc.scrambled[i]}`), el('div', `ch${changed ? ' flash' : ''}`, enc.spell[i]));
    return col;
  }));
  $('spellOut').textContent = S.formatSpell(enc.spell);
  const used = new Set(enc.spell);
  $('charTable').replaceChildren(...[...S.CHARSET].map((c, i) => {
    const d = el('div', used.has(c) ? 'used' : '', c);
    d.append(el('small', '', i));
    return d;
  }));
  crcLoad();
}

function initEditor() {
  for (const [id, key] of Object.entries(NUMS)) {
    $(id).oninput = () => { state[key] = $(id).value; update($(id)); };
    $(id).onblur = () => syncInputs();
  }
  $('fExpR').oninput = () => { state.exp = $('fExpR').value; update(); };
  $('fGoldR').oninput = () => { state.gold = $('fGoldR').value; update(); };
  for (const [id, [key]] of Object.entries(SELECTS)) $(id).onchange = () => { state[key] = +$(id).value; update(); };
  // IME の変換中は maxlength や整形で邪魔をしない
  const readName = () => {
    state.name = [...S.normalizeSpell($('fName').value)].filter((c) => S.charToIndex(c) >= 0).slice(0, 4).join('');
    update($('fName'));
  };
  $('fName').oninput = (e) => { if (!e.isComposing) readName(); };
  $('fName').addEventListener('compositionend', readName);
  $('fName').onblur = () => syncInputs();
  $('btnRandName').onclick = () => { state.name = Array.from({ length: 4 }, () => S.indexToChar(rand(46))).join(''); update(); snd.select(); };
  $('btnSalt').onclick = () => { state.salt = (state.salt + 1 + rand(15)) & 15; update(); snd.select(); };
  $('btnCopy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(S.formatSpell(enc.spell));
      const old = $('btnCopy').textContent;
      $('btnCopy').textContent = t('copied');
      setTimeout(() => { $('btnCopy').textContent = old; }, 1200);
    } catch { getSelection().selectAllChildren($('spellOut')); }
  };
  $('btnTry').onclick = () => { setEntry(enc.spell); $('stage3').scrollIntoView(); cast(); };
}

/* ---------- ② CRC ---------- */
let trace, pos = 0, timer = null;

function crcLoad() {
  crcStop();
  trace = S.crc16Bits(enc.dataBits, { trace: true });
  pos = 0;
  crcDraw();
  $('crcHex').textContent = `0x${hex(enc.crc, 4)}`;
  $('crcBits').replaceChildren(...bin(enc.crc, 16).split('').map((b, i) => el('span', i > 7 ? 'keep' : '', b)), ` = ${enc.check}`);
}

function crcDraw() {
  const st = pos ? trace.steps[pos - 1] : null;
  const reg = st ? st.after : S.CRC16_INIT;
  $('inQueue').replaceChildren(...enc.dataBits.slice(pos, pos + 40).map((b, i) => el('span', i ? '' : 'now', b)));
  $('lfsr').replaceChildren(...Array.from({ length: 16 }, (_, k) => {
    const n = 15 - k;
    const on = (reg >> n) & 1;
    const c = el('div', `cell${on ? ' one' : ''}${n < 8 ? ' low' : ''}`);
    if ((S.CRC16_POLY >> n) & 1) c.append(el('i', st?.feedback ? 'hit' : '', '⊕'));
    c.append(el('b', '', on), el('small', '', n));
    return c;
  }));
  const info = $('lfsrInfo');
  info.replaceChildren(el('em', '', t('stepInfo', pos, trace.steps.length)));
  if (st) {
    info.append(`　${t('topBit')} ${st.top} ⊕ ${t('inBit')} ${st.inBit} = ${t('feedback')} ${st.feedback}`, el('br'));
    info.append(pos === trace.steps.length ? `${t('done')} 0x${hex(reg, 4)}` : t(st.feedback ? 'xorYes' : 'xorNo'));
  }
  $('crcLog').textContent = trace.steps.slice(Math.max(0, pos - 5), pos)
    .map((s) => `${String(s.i + 1).padStart(3)}: ${bin(s.before, 16)} << 1${s.feedback ? ' ^ 0x1021' : '         '} → ${bin(s.after, 16)}`).join('\n');
}
function crcAdvance(n) {
  pos = Math.min(trace.steps.length, pos + n);
  crcDraw();
  if (pos) snd.tick(trace.steps[pos - 1].feedback);
  if (pos === trace.steps.length) crcStop();
}
function crcStop() {
  clearTimeout(timer);
  timer = null;
  $('crcPlay').firstChild.data = '▶▶ ';
}
function crcTick() {
  crcAdvance(1);
  if (pos < trace.steps.length) timer = setTimeout(crcTick, 1000 / $('crcSpeed').value);
}
function initCrc() {
  $('crcReset').onclick = () => { crcStop(); pos = 0; crcDraw(); };
  $('crcStep').onclick = () => { crcStop(); crcAdvance(1); };
  $('crcByte').onclick = () => { crcStop(); crcAdvance(8); };
  $('crcEnd').onclick = () => { crcStop(); crcAdvance(112); };
  $('crcPlay').onclick = () => {
    if (timer) return crcStop();
    if (pos === trace.steps.length) pos = 0;
    $('crcPlay').firstChild.data = '⏸ ';
    crcTick();
  };
}

/* ---------- ③ 入力と検査 ---------- */
function setEntry(chars) {
  entry = [...chars].slice(0, S.SPELL_LENGTH);
  lastResult = null;
  drawSlots();
  drawResult();
}
function drawSlots() {
  $('slots').replaceChildren(...Array.from({ length: 20 }, (_, i) => {
    const diff = entry.length === 20 && entry[i] !== enc.spell[i];
    return el('span', `${i === entry.length ? 'cur' : ''}${diff ? ' diff' : ''}`, entry[i] ?? '');
  }));
}
function type(c) {
  if (entry.length < 20) { setEntry([...entry, c]); snd.blip(); }
}
function cast() {
  lastResult = S.decode(entry.join(''));
  drawResult();
  if (lastResult.ok) snd.fanfare(); else snd.buzz();
}

function drawResult() {
  const r = lastResult;
  const full = r?.allBits;
  $('cfIdx').textContent = full ? r.indices.join(' ') : '—';
  $('cfRaw').textContent = full ? r.raw.join(' ') : '—';
  $('cfBits').replaceChildren(...(full ? r.allBits.map(bitSpan) : []));
  $('cfCrc').textContent = full ? `CRC-16 = 0x${hex(r.crc, 4)} → 0x${hex(r.computedCheck, 2)} = ${r.computedCheck}` : '—';
  const cmp = $('cfCmp');
  cmp.className = `cmp${full ? (r.ok ? ' good' : ' bad') : ''}`;
  cmp.replaceChildren(full ? `${r.storedCheck} ${r.ok ? '=' : '≠'} ${r.computedCheck}` : '—');
  if (full) cmp.append(el('small', '', `${t('stored')} / ${t('computed')}`), el('small', '', t(r.ok ? 'matchLbl' : 'mismatchLbl')));

  const v = $('verdict');
  const box = el('div');
  v.className = `verdict${r ? (r.ok ? ' good' : ' bad shake') : ''}`;
  if (!r) {
    box.append(el('p', '', t('waiting')));
    v.replaceChildren(spriteCanvas('scroll', 5), box);
    return;
  }
  box.append(el('h3', '', t(r.ok ? 'okTitle' : 'ngTitle')));
  if (r.ok) {
    const s = r.state;
    const g = game();
    const p = el('p');
    p.innerHTML = t('okMsg', s.name); // 名前は 64 文字表のひらがなだけなので安全
    const items = s.items.filter(Boolean).map((i) => g.items[i]).join(' / ') || t('none');
    box.append(p, el('p', '', `${t('lv')} ${S.levelFromExp(s.exp)} · ${t('exp')} ${s.exp} · ${t('gold')} ${s.gold}`),
      el('p', '', `${g.weapons[s.weapon]} · ${g.armors[s.armor]} · ${g.shields[s.shield]}`),
      el('p', '', `${t('items')}: ${items} · ${t('herbs')} ${s.herbs} · ${t('keys')} ${s.keys} · ${t('flags')} ${s.flags.filter(Boolean).length}/12`));
  } else {
    box.append(el('p', '', r.reason === 'length' ? t('lenErr', r.length) : r.reason === 'char' ? t('charErr', r.position, r.char) : t('ngMsg')));
  }
  v.replaceChildren(spriteCanvas(r.ok ? 'king' : 'bug', 6), box);
}

function initEntry() {
  $('kana').replaceChildren(...[...S.CHARSET].map((c) => {
    const b = el('button', 'kbtn', c);
    b.type = 'button';
    b.onclick = () => type(c);
    return b;
  }));
  $('kBack').onclick = () => setEntry(entry.slice(0, -1));
  $('kClear').onclick = () => setEntry([]);
  $('kDone').onclick = cast;
  $('slots').onkeydown = (e) => {
    if (e.key === 'Backspace') { e.preventDefault(); setEntry(entry.slice(0, -1)); }
    if (e.key === 'Enter') cast();
  };
  const paste = () => setEntry(S.normalizeSpell($('pasteBox').value));
  $('pasteBox').oninput = (e) => { if (!e.isComposing) paste(); };
  $('pasteBox').addEventListener('compositionend', paste);
  $('pasteBox').onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) cast(); };
  $('qMine').onclick = () => { setEntry(enc.spell); cast(); };
  $('qTypo').onclick = () => {
    const c = [...enc.spell];
    const p = rand(20);
    c[p] = S.indexToChar(S.charToIndex(c[p]) + 1 + rand(63));
    setEntry(c);
    cast();
  };
  $('qSwap').onclick = () => {
    const c = [...enc.spell];
    const ps = c.map((_, i) => i).filter((i) => i < 19 && c[i] !== c[i + 1]);
    if (ps.length) { const p = ps[rand(ps.length)]; [c[p], c[p + 1]] = [c[p + 1], c[p]]; }
    setEntry(c);
    cast();
  };
  $('qRandom').onclick = () => { setEntry(Array.from({ length: 20 }, () => S.indexToChar(rand(64)))); cast(); };
}

/* ---------- ④ 実験 ---------- */
let expResults = null;
function runExperiment() {
  const n = +$('expN').value;
  expResults = ['one', 'swap', 'two', 'random'].map((k) => [k, S.runErrorExperiment(enc.spell, k, n)]);
  drawExperiment();
}
function drawExperiment() {
  if (!expResults) return;
  $('expChart').replaceChildren(...expResults.map(([k, r]) => {
    const row = el('div', 'bar-row');
    const bar = el('div', 'bar');
    const fill = el('i');
    const pct = (r.detected / r.trials) * 100;
    fill.style.width = `${pct}%`;
    bar.append(fill);
    row.append(el('span', '', t('expKinds')[k]), bar, el('span', '', `${pct.toFixed(2)}% ${t('detected')} (${t('missed')} ${r.missed})`));
    return row;
  }));
  const r = expResults[3][1];
  $('expNote').textContent = t('expNote', ((r.missed / r.trials) * 100).toFixed(2));
}

/* ---------- ⑤ CRC-32 ---------- */
const urls = {};
function blobUrl(key, bytes, type) {
  if (urls[key]) URL.revokeObjectURL(urls[key]);
  return (urls[key] = URL.createObjectURL(new Blob([bytes], { type })));
}
function dump(target, bytes, parts) {
  target.replaceChildren(...parts.map(([a, b, tag, cls]) => el(tag, cls, [...bytes.slice(a, b)].map((x) => hex(x, 2)).join(' ') + ' ')));
}
function updateFormats() {
  const e = buildEthernet($('msg').value);
  const n = e.frame.length;
  dump($('ethDump'), e.frame, [[0, 6, 'span', 'a'], [6, 12, 'span', 'b'], [12, 14, 'span', 'c'], [14, n - 4, 'span', ''], [n - 4, n, 'mark', '']]);
  $('ethCrc').textContent = `0x${hex(e.crc, 8)}`;
  const z = buildZip('message.txt', $('msg').value);
  dump($('zipDump'), z.zip, [[0, 14, 'span', 'a'], [14, 18, 'mark', ''], [18, 30, 'span', 'a'], [30, z.headerLength, 'span', 'c'], [z.headerLength, z.zip.length, 'span', '']]);
  $('zipCrc').textContent = `0x${hex(z.crc, 8)}`;
  $('zipLink').href = blobUrl('zip', z.zip, 'application/zip');
}
let pngGood, pngNow;
function drawPng(bytes) {
  pngNow = bytes;
  $('pngImg').src = blobUrl('png', bytes, 'image/png');
  const head = el('tr');
  ['chunk', 'len', 'stored32', 'calc32'].forEach((k) => head.append(el('th', '', t(k))));
  head.append(el('th'));
  $('pngChunks').replaceChildren(head, ...parsePng(bytes).map((c) => {
    const ok = c.stored === c.computed;
    const tr = el('tr', ok ? '' : 'bad');
    [c.type, c.len, hex(c.stored, 8), hex(c.computed, 8), t(ok ? 'pngOk' : 'pngNg')].forEach((x) => tr.append(el('td', '', x)));
    return tr;
  }));
}
async function initFormats() {
  $('msg').oninput = updateFormats;
  updateFormats();
  const blob = await new Promise((ok) => spriteCanvas('hero', 4).toBlob(ok, 'image/png'));
  pngGood = new Uint8Array(await blob.arrayBuffer());
  drawPng(pngGood);
  $('pngBreak').onclick = () => {
    const b = pngGood.slice();
    const idat = parsePng(b).find((c) => c.type === 'IDAT');
    b[idat.dataStart + (idat.len >> 1)] ^= 1 << rand(8);
    drawPng(b);
    snd.buzz();
  };
  $('pngFix').onclick = () => { drawPng(pngGood); snd.select(); };
}

/* ---------- 起動 ---------- */
function setLang(lang) {
  applyLang(lang);
  $('btnLang').textContent = lang === 'ja' ? 'English' : '日本語';
  document.title = lang === 'ja' ? '復活の呪文ラボ — 符号化と誤り検出（CRC）' : 'Password Spell Lab — Encoding & CRC';
  buildEditor();
  update();
  drawSlots();
  drawResult();
  drawExperiment();
  if (pngNow) drawPng(pngNow);
}

document.body.style.background = `url(${grassTile()}) 0 0 / 48px`;
document.body.style.imageRendering = 'pixelated';
mountSprites();
paintScene($('sceneBg'));
$('castleSlot').append(castleCanvas(4));
initEditor();
initCrc();
initEntry();
$('expRun').onclick = () => { runExperiment(); snd.select(); };
$('btnLang').onclick = () => setLang(getLang() === 'ja' ? 'en' : 'ja');
$('btnSound').onclick = () => {
  snd.setSound(!snd.isSoundOn());
  $('btnSound').textContent = snd.isSoundOn() ? '♪ ON' : '♪ OFF';
  $('btnSound').setAttribute('aria-pressed', snd.isSoundOn());
};
setLang(new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'ja');
initFormats();
