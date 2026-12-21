// =============================================================
// sprites.js — オリジナルのドット絵をコードで描く
// 1 文字 = 1 ドット。'.' は透明。パレットで色を決める。
// =============================================================

export const PALETTE = {
  k: '#1a1423', // 輪郭
  w: '#ffffff',
  s: '#ffd3a8', // 肌
  h: '#7a4a24', // 髪
  g: '#3fa34d', // 緑
  G: '#1f6b34', // 濃い緑
  L: '#8fdc6a', // 明るい緑
  r: '#e23d3d', // 赤
  R: '#9c1f2f', // 濃い赤
  y: '#ffd23f', // 金
  Y: '#c98f12', // 濃い金
  b: '#3c8dff', // 青
  B: '#23408e', // 濃い青
  o: '#9a5b2c', // 茶
  O: '#6b3a17', // 濃い茶
  m: '#cfd8e3', // 金属
  M: '#7d8a9c', // 濃い金属
  p: '#9b5de5', // 紫
  P: '#5a2a8c', // 濃い紫
  c: '#5ee7ff', // 水色
  e: '#ff7ab6', // ピンク
};

export const SPRITES = {
  // 主人公（オリジナル：赤いスカーフの旅人）
  hero: [
    '....kkkkkkkk....',
    '...khhhhhhhhk...',
    '..khhhhhhhhhhk..',
    '..khhsshhsshhk..',
    '..khsssssssshk..',
    '..kssksssskssk..',
    '..kssssssssssk..',
    '...ksssesssk....',
    '..krrrrrrrrrrk..',
    '.kskggggggggksk.',
    '.kskggyyyyggksk.',
    '..kkggggggggkk..',
    '...kgggkkgggk...',
    '...kBBBk.kBBBk..',
    '...koook.koook..',
    '...kkkkk.kkkkk..',
  ],
  // 主人公（剣を掲げる）
  heroSword: [
    '.............kM.',
    '....kkkkkkkkkmk.',
    '...khhhhhhhhkmk.',
    '..khhhhhhhhhkmk.',
    '..khhsshhsshkmk.',
    '..khsssssssskmk.',
    '..kssksssskskyk.',
    '..kssssssssyyyy.',
    '...ksssesssksk..',
    '..krrrrrrrrrrsk.',
    '.kskggggggggkk..',
    '.kskggyyyyggk...',
    '..kkggggggggk...',
    '...kgggkkgggk...',
    '...kBBBk.kBBBk..',
    '...kkkkk.kkkkk..',
  ],
  // 王さま
  king: [
    '...y..y..y..y...',
    '...yyyyyyyyyy...',
    '...yybyyyybyy...',
    '..kkkkkkkkkkkk..',
    '..kssssssssssk..',
    '..kskssssskssk..',
    '..kssssssssssk..',
    '..kwwwsssswwwk..',
    '..kwwwwwwwwwwk..',
    '.rkwwwwwwwwwwkr.',
    '.rrkwwwwwwwwkrr.',
    '.rrrkwwwwwwkrrr.',
    '.rrrryyyyyyrrrr.',
    '.rrrrrrrrrrrrrr.',
    '.rRrrrrrrrrrrRr.',
    '.kkkkkkkkkkkkkk.',
  ],
  // 宝箱
  chest: [
    '..kkkkkkkkkkkk..',
    '.kooooooooooook.',
    '.koOOOOOOOOOOok.',
    '.kyyyyyyyyyyyyk.',
    '.kooooooooooook.',
    '.kkkkkkyykkkkkk.',
    '.kooooykkyooook.',
    '.kOOOOOyyOOOOOk.',
    '.kyyyyyyyyyyyyk.',
    '.kooooooooooook.',
    '.kOOOOOOOOOOOOk.',
    '..kkkkkkkkkkkk..',
  ],
  // 木
  tree: [
    '......kkkk......',
    '....kkggggkk....',
    '...kgggLgggGk...',
    '..kggLLgggggGk..',
    '..kgLLgggggGGk..',
    '.kggLgggggggGGk.',
    '.kgggggggggGGGk.',
    '.kggggggggGGGGk.',
    '..kggggggGGGGk..',
    '..kkGgggGGGGkk..',
    '...kkkGGGGkkk...',
    '......kook......',
    '......kook......',
    '......kOok......',
    '.....kooook.....',
    '....kkkkkkkk....',
  ],
  // バグ（入力ミスの化身。オリジナルモンスター）
  bug: [
    '...k........k...',
    '....k......k....',
    '.....kkkkkk.....',
    '....kppppppk....',
    '...kpwkppwkpk...',
    '...kpkkppkkpk...',
    '..kpppppppppPk..',
    '.kPkpprrrrppkPk.',
    'kP.kppppppppk.Pk',
    '...kPpppppppPk..',
    '..kPkPPPPPPkPk..',
    '..kk.kPPPPk.kk..',
    '....kk.kk.kk....',
    '...k..k..k..k...',
    '................',
    '................',
  ],
  // 巻物（呪文を書き留める紙）
  scroll: [
    '.kkkkkkkkkkkkkk.',
    'kyYyyyyyyyyyyYyk',
    '.kkkkkkkkkkkkkk.',
    '..kwwwwwwwwwwk..',
    '..kwkkkwkkwwwk..',
    '..kwwwwwwwwwwk..',
    '..kwkkwkkkkwwk..',
    '..kwwwwwwwwwwk..',
    '..kwkkkkwkkwwk..',
    '..kwwwwwwwwwwk..',
    '.kkkkkkkkkkkkkk.',
    'kyYyyyyyyyyyyYyk',
    '.kkkkkkkkkkkkkk.',
  ],
  // 鍵
  key: [
    '..kkk...',
    '.kyyyk..',
    '.ky.yk..',
    '.kyyyk..',
    '..kyk...',
    '..kyk...',
    '..kyyk..',
    '..kyk...',
    '..kyyk..',
    '...k....',
  ],
  // 本（ヘッダーのアイコン）
  book: [
    '..kkkkkkkkkkkkk.',
    '.krrrrrrrrrrrRk.',
    'krrrrrrrrrrrrRk.',
    'kRRRRRRRRRRRRkwk',
    'kwwwwwwwwwwwwkwk',
    'kmmmmmmmmmmmmkwk',
    'kwwwwwwwwwwwwkk.',
    '.kkkkkkkkkkkkk..',
  ],
  // 四角いロボットのマスコット「パリボ」（オリジナル：胸に 0 と 1 のランプ）
  paribo: [
    '.......ee.......',
    '.......kk.......',
    '..kkkkkkkkkkkk..',
    '..kyyyyyyyyyyk..',
    '..kykkkkkkkkyk..',
    '..kykckkkkckyk..',
    '..kykckkkkckyk..',
    '..kykkkcckkkyk..',
    '..kYYYYYYYYYYk..',
    '..kkkkkkkkkkkk..',
    '.mkpprpppppcpkm.',
    '.mkpprpppppcpkm.',
    '..kPPPPPPPPPPk..',
    '...kkkkkkkkkk...',
    '...kMk....kMk...',
    '..kkkk....kkkk..',
  ],
};

// スプライトを canvas に描く
export function spriteCanvas(name, scale = 4) {
  const map = SPRITES[name];
  const h = map.length;
  const w = Math.max(...map.map((r) => r.length));
  const cv = document.createElement('canvas');
  cv.width = w * scale;
  cv.height = h * scale;
  const ctx = cv.getContext('2d');
  map.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const col = PALETTE[ch];
      if (!col) return;
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    });
  });
  cv.className = `sprite sprite-${name}`;
  cv.setAttribute('aria-hidden', 'true');
  return cv;
}

// data-sprite="hero" data-scale="4" の要素にスプライトを埋め込む
export function mountSprites(root = document) {
  root.querySelectorAll('[data-sprite]').forEach((el) => {
    if (el.dataset.mounted) return;
    el.dataset.mounted = '1';
    el.appendChild(spriteCanvas(el.dataset.sprite, Number(el.dataset.scale || 4)));
  });
}

// 草原タイルを生成して背景にする
export function grassTile() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 16;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#5fbf3f';
  ctx.fillRect(0, 0, 16, 16);
  // 決まった乱数で模様を作る（毎回同じ見た目）
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rnd() * 16);
    const y = Math.floor(rnd() * 16);
    ctx.fillStyle = rnd() < 0.5 ? '#4aa52f' : '#7fd65a';
    ctx.fillRect(x, y, 1, rnd() < 0.5 ? 1 : 2);
  }
  ctx.fillStyle = '#3d8f27';
  [[3, 4], [11, 9], [6, 13]].forEach(([x, y]) => {
    ctx.fillRect(x, y, 1, 1);
    ctx.fillRect(x + 1, y - 1, 1, 1);
    ctx.fillRect(x + 2, y, 1, 1);
  });
  return cv.toDataURL();
}

// お城（手続き的に描く）
export function castleCanvas(scale = 3) {
  const W = 40, H = 30;
  const cv = document.createElement('canvas');
  cv.width = W * scale;
  cv.height = H * scale;
  const c = cv.getContext('2d');
  const R = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x * scale, y * scale, w * scale, h * scale);
  };
  const tower = (x, top) => {
    R(x, top, 8, H - top, '#1a1423');
    R(x + 1, top + 1, 6, H - top - 1, '#e8e4ef');
    R(x + 1, top + 1, 1, H - top - 1, '#ffffff');
    R(x + 6, top + 1, 1, H - top - 1, '#b9b2c8');
    for (let i = 0; i < 4; i += 2) R(x + i * 2, top - 2, 2, 2, '#1a1423');
    R(x + 1, top - 2, 1, 2, '#e8e4ef');
    R(x + 5, top - 2, 1, 2, '#e8e4ef');
    R(x + 3, top + 4, 2, 3, '#23408e');
  };
  // 本体
  R(4, 12, 32, 18, '#1a1423');
  R(5, 13, 30, 17, '#d6d0e2');
  for (let y = 15; y < 30; y += 3) for (let x = 5 + ((y / 3) % 2) * 2; x < 35; x += 4) R(x, y, 3, 1, '#c2bad3');
  // 旗
  [[3, 1], [35, 1], [19, -2]].forEach(([x, y]) => {
    R(x, y + 2, 1, 6, '#1a1423');
    R(x + 1, y + 2, 4, 3, '#e23d3d');
  });
  tower(0, 8);
  tower(32, 8);
  tower(16, 6);
  // 門
  R(16, 21, 8, 9, '#1a1423');
  R(17, 22, 6, 8, '#6b3a17');
  R(19, 22, 2, 8, '#9a5b2c');
  return cv;
}

// イントロの背景（夕焼け・星・月・山・雲・草原）を低解像度で描く
export function paintScene(cv) {
  const W = (cv.width = 384);
  const H = (cv.height = 70);
  const c = cv.getContext('2d');
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const bands = ['#221650', '#37246f', '#5b3488', '#8b4fa8', '#c0649c', '#f0817f', '#ffae78', '#ffd98a'];
  bands.forEach((col, i) => R(0, i * 7, W, 7, col));
  // 空の色の境目を市松模様でなじませる
  bands.slice(1).forEach((col, i) => {
    for (let x = i % 2; x < W; x += 2) R(x, i * 7 + 6, 1, 1, col);
  });
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) R(Math.floor(rnd() * W), Math.floor(rnd() * 24), 1, 1, rnd() < 0.3 ? '#ffd23f' : '#ffffff');
  // 三日月
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) {
    if (x * x + y * y <= 49 && (x - 4) ** 2 + (y + 2) ** 2 > 36) R(312 + x, 14 + y, 1, 1, '#fff1b0');
  }
  // 2 層の山なみ（三角波の重ね合わせ）と雪
  const tri = (x, p) => Math.abs(((x % p) / p) * 2 - 1);
  for (let x = 0; x < W; x++) {
    const a = Math.floor(27 + 18 * tri(x + 20, 96) + 5 * tri(x, 31));
    R(x, a, 1, H - a, '#5a3f86');
    if (a < 37) R(x, a, 1, 3 + (x % 3), '#e9dcff');
    const b = Math.floor(41 + 10 * tri(x, 62) + 3 * tri(x + 9, 17));
    R(x, b, 1, H - b, '#3b2b66');
  }
  // 雲
  [[40, 16], [150, 9], [232, 19], [350, 26]].forEach(([x, y]) => {
    R(x, y, 26, 3, '#ffc9c0');
    R(x + 5, y - 2, 13, 2, '#ffe6dc');
    R(x - 4, y + 3, 34, 1, '#d98aa8');
  });
  // 草原と小道と花
  R(0, 55, W, 15, '#3f9a35');
  for (let x = 0; x < W; x += 2) R(x, 54, 1, 2, '#5fbf3f');
  R(0, 64, W, 6, '#2f7d2b');
  for (let y = 57; y < 70; y++) R(192 - (y - 50), y, (y - 50) * 2, 1, y % 3 ? '#d9b06c' : '#c89a55');
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(rnd() * W);
    if (Math.abs(x - 192) > 24) R(x, 58 + Math.floor(rnd() * 11), 1, 1, ['#ffd23f', '#ff7ab6', '#ffffff', '#7fd65a'][i % 4]);
  }
}
