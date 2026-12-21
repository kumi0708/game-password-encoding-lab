// formats.js — CRC-32 を使う実在のデータ形式（Ethernet / PNG / ZIP）
import { crc32 } from './spell.js';

export const hex = (n, w) => (n >>> 0).toString(16).toUpperCase().padStart(w, '0');

// Ethernet II フレーム。FCS は下位バイトから送る。MAC はローカル管理アドレス。
export function buildEthernet(text) {
  const body = new TextEncoder().encode(text).slice(0, 1500);
  const payload = new Uint8Array(Math.max(46, body.length)); // 最短 46 バイトまで 0 で埋める
  payload.set(body);
  const head = [2, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 2, 0x88, 0xb5]; // 0x88B5 = 実験用 EtherType
  const frame = new Uint8Array(14 + payload.length + 4);
  frame.set(head);
  frame.set(payload, 14);
  const crc = crc32(frame, 0, frame.length - 4);
  new DataView(frame.buffer).setUint32(frame.length - 4, crc, true);
  return { frame, crc };
}

// PNG のチャンクを読み、記録 CRC と再計算 CRC（種別＋データ）を並べる
export function parsePng(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const chunks = [];
  let p = 8; // 8 バイトのシグネチャを飛ばす
  while (p + 12 <= bytes.length) {
    const len = dv.getUint32(p);
    if (p + 12 + len > bytes.length) break;
    chunks.push({
      type: String.fromCharCode(...bytes.slice(p + 4, p + 8)),
      len,
      dataStart: p + 8,
      stored: dv.getUint32(p + 8 + len),
      computed: crc32(bytes, p + 4, p + 8 + len),
    });
    p += 12 + len;
  }
  return chunks;
}

// 無圧縮（stored）の ZIP を 1 ファイル入りで作る
export function buildZip(name, text) {
  const enc = new TextEncoder();
  const fn = enc.encode(name);
  const data = enc.encode(text);
  const crc = crc32(data);
  const local = 30 + fn.length;
  const central = 46 + fn.length;
  const out = new Uint8Array(local + data.length + central + 22);
  const dv = new DataView(out.buffer);
  // ローカルヘッダーと中央ディレクトリで共通の 26 バイト
  const common = (p) => {
    dv.setUint16(p, 20, true); // 必要バージョン 2.0
    dv.setUint16(p + 2, 0x0800, true); // ファイル名は UTF-8
    dv.setUint16(p + 8, 0x21, true); // 日付 1980-01-01
    dv.setUint32(p + 10, crc, true);
    dv.setUint32(p + 14, data.length, true);
    dv.setUint32(p + 18, data.length, true);
    dv.setUint16(p + 22, fn.length, true);
  };
  dv.setUint32(0, 0x04034b50, true);
  common(4);
  out.set(fn, 30);
  out.set(data, local);
  const c = local + data.length;
  dv.setUint32(c, 0x02014b50, true);
  dv.setUint16(c + 4, 20, true);
  common(c + 6);
  out.set(fn, c + 46);
  const e = c + central;
  dv.setUint32(e, 0x06054b50, true);
  dv.setUint16(e + 8, 1, true);
  dv.setUint16(e + 10, 1, true);
  dv.setUint32(e + 12, central, true);
  dv.setUint32(e + 16, c, true);
  return { zip: out, crc, headerLength: local };
}
