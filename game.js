/* =========================================================
   O HOSPITAL — protótipo v3 + COMBATE POR TURNOS (teste descartável, T-007)
   Exploração em tempo real; o combate trava o tempo no mesmo cenário
   (proposta docs/design/combate-turnos.md; decisões 12, 13 e 14).
   Prólogo (rodovia, trilha, ponte, periferia) + Capítulo 1 (hospital)
   PC: teclado + mouse  •  Celular: toque, modo paisagem
   ========================================================= */
(() => {
'use strict';

/* ---------- utilidades ---------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const dist = (a, b, c, d) => Math.hypot(c - a, d - b);
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const lerpAng = (a, b, t) => a + angDiff(a, b) * t;
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/* ---------- tela ---------- */
const TS = 16, MW = 100, MH = 70;
const cv = document.getElementById('game'), g = cv.getContext('2d');
const dark = document.createElement('canvas'), dg = dark.getContext('2d');
const stat = document.createElement('canvas'); stat.width = MW * TS; stat.height = MH * TS;
const sg = stat.getContext('2d');
let W = 400, H = 216;
const TOUCH = matchMedia('(pointer:coarse)').matches || (('ontouchstart' in window) && navigator.maxTouchPoints > 0);
if (TOUCH) document.body.classList.add('touch');
function resize() {
  const a = innerWidth / Math.max(1, innerHeight);
  H = 216; W = Math.round(clamp(H * a, 320, 500));
  cv.width = W; cv.height = H; dark.width = W; dark.height = H;
  g.imageSmoothingEnabled = false;
}
addEventListener('resize', resize); resize();

/* ---------- fonte em pixel (3x5) ---------- */
const GL = {
  A:'.#.|#.#|###|#.#|#.#', B:'##.|#.#|##.|#.#|##.', C:'.##|#..|#..|#..|.##', D:'##.|#.#|#.#|#.#|##.', E:'###|#..|##.|#..|###',
  F:'###|#..|##.|#..|#..', G:'.##|#..|#.#|#.#|.##', H:'#.#|#.#|###|#.#|#.#', I:'###|.#.|.#.|.#.|###', J:'..#|..#|..#|#.#|.#.',
  K:'#.#|#.#|##.|#.#|#.#', L:'#..|#..|#..|#..|###', M:'#.#|###|###|#.#|#.#', N:'##.|#.#|#.#|#.#|#.#', O:'.#.|#.#|#.#|#.#|.#.',
  P:'##.|#.#|##.|#..|#..', Q:'.#.|#.#|#.#|##.|.##', R:'##.|#.#|##.|#.#|#.#', S:'.##|#..|.#.|..#|##.', T:'###|.#.|.#.|.#.|.#.',
  U:'#.#|#.#|#.#|#.#|###', V:'#.#|#.#|#.#|#.#|.#.', W:'#.#|#.#|###|###|#.#', X:'#.#|#.#|.#.|#.#|#.#', Y:'#.#|#.#|.#.|.#.|.#.',
  Z:'###|..#|.#.|#..|###', 0:'###|#.#|#.#|#.#|###', 1:'.#.|##.|.#.|.#.|###', 2:'##.|..#|.#.|#..|###', 3:'##.|..#|.#.|..#|##.',
  4:'#.#|#.#|###|..#|..#', 5:'###|#..|##.|..#|##.', 6:'.##|#..|###|#.#|###', 7:'###|..#|.#.|.#.|.#.', 8:'###|#.#|###|#.#|###',
  9:'###|#.#|###|..#|##.', '/':'..#|..#|.#.|#..|#..', '.':'...|...|...|...|.#.', ':':'...|.#.|...|.#.|...', '-':'...|...|###|...|...',
  '+':'...|.#.|###|.#.|...', '%':'#.#|..#|.#.|#..|#.#', '!':'.#.|.#.|.#.|...|.#.', '?':'##.|..#|.#.|...|.#.', ',':'...|...|...|.#.|#..',
  '(':'.#.|#..|#..|#..|.#.', ')':'.#.|..#|..#|..#|.#.', '>':'#..|.#.|..#|.#.|#..', '<':'..#|.#.|#..|.#.|..#', "'":'.#.|.#.|...|...|...',
  '"':'#.#|#.#|...|...|...', ' ':'...|...|...|...|...', '—':'...|...|###|...|...', '·':'...|...|.#.|...|...',
};
for (const k in GL) GL[k] = GL[k].split('|');
const ptw = (s, sc = 1) => String(s).length * 4 * sc - sc;
function glyph(ctx, ch, x, y, sc) {
  const n = ch.normalize('NFD'), b = n[0], mark = n.slice(1), gl = GL[b];
  if (gl) for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (gl[r][c] === '#') ctx.fillRect(x + c * sc, y + r * sc, sc, sc);
  if (mark) {
    if (mark.includes('̃')) ctx.fillRect(x, y - 2 * sc, 3 * sc, sc);
    else if (mark.includes('̧')) ctx.fillRect(x + sc, y + 5 * sc, sc, sc);
    else ctx.fillRect(x + sc, y - 2 * sc, sc, sc);
  }
}
function ptext(s, x, y, sc = 1, col = '#e8e4da', align = 'left', ctx = g, shadow = true) {
  s = String(s).toUpperCase();
  const w = ptw(s, sc);
  const x0 = align === 'center' ? Math.round(x - w / 2) : align === 'right' ? Math.round(x - w) : Math.round(x);
  y = Math.round(y);
  for (const pass of shadow ? [0, 1] : [1]) {
    ctx.fillStyle = pass ? col : 'rgba(0,0,0,.85)';
    const o = pass ? 0 : sc; let cx = x0;
    for (const ch of s) { glyph(ctx, ch, cx + o, y + o, sc); cx += 4 * sc; }
  }
  return w;
}

/* ---------- dados da fase ---------- */
// salas do hospital: [id, x, y, w, h, estilo, nome]
const ROOMS = [
  ['lobby', 64, 27, 16, 10, 'lobby', 'Recepção'],
  ['guarita', 82, 27, 5, 5, 'sec', 'Guarita'],
  ['cc', 90, 27, 8, 10, 'or', 'Centro Cirúrgico'],
  ['corrM', 64, 39, 34, 3, 'corr', 'Corredor'],
  ['enfA', 64, 44, 10, 9, 'ward', 'Enfermaria A'],
  ['enfB', 76, 44, 10, 9, 'ward', 'Enfermaria B'],
  ['corrV', 87, 42, 2, 13, 'corr', ''],
  ['posto', 90, 44, 8, 9, 'staff', 'Posto de Enfermagem'],
  ['corrS', 64, 55, 34, 3, 'corr', 'Corredor Sul'],
  ['forca', 64, 60, 9, 8, 'maint', 'Sala de Força'],
  ['necro', 75, 60, 10, 8, 'morgue', 'Necrotério'],
  ['garagem', 87, 60, 11, 8, 'garage', 'Garagem'],
];
const ZONES = [['Rodovia da serra', 2, 3, 33, 5], ['Trilha do Mirante', 12, 8, 30, 15], ['Periferia', 20, 27, 42, 12]];
const OPENINGS = [[80,29,2,2],[70,37,3,2],[92,37,2,2],[68,42,2,2],[80,42,2,2],[93,42,2,2],[79,58,2,2],[92,58,2,2]];
const DOORS = [
  { tx: 62, ty: 30, w: 2, h: 2, lock: 'front', open: true },
  { tx: 67, ty: 58, w: 2, h: 2, lock: 'key' },
  { tx: 92, ty: 68, w: 3, h: 2, lock: 'gate' },
];
const PROPS = [
  // rodovia
  ['car',6,4,3,2],['car2',22,5,3,2],['rocks',30,3,5,5],['signpost',16,8,1,1],
  // periferia
  ['carp',26,30,3,2],['carp2',45,31,3,2],['carp',52,29,3,2],['barrier',23,32,2,2],['lamp',30,34,1,1],['lamp',42,34,1,1],['lamp',54,34,1,1],
  ['ambulance',56,32,3,2],['hsign',60,27,1,1],['tree',24,36,1,1],['tree',35,37,1,1],['tree',47,36,1,1],['tree',58,37,1,1],['tree',29,38,1,1],
  // recepção e guarita
  ['counter',66,29,5,1],['chairs',66,33,5,1],['chairs',73,33,5,1],['plant',78,35,1,1],['gurney',75,29,2,1],['desk',83,27,3,1],
  // centro cirúrgico
  ['optable',92,31,3,2],['cabinet',90,27,2,1],['cabinet',96,27,2,1],['cart',96,33,1,1],
  // corredores
  ['gurney',80,39,2,1],['cart',95,41,1,1],['gurney',70,56,2,1],
  // enfermarias
  ['bed',65,44,3,2],['bed',70,44,3,2],['bed',65,50,3,2],['bed',70,50,3,2],
  ['bed',77,44,3,2],['bed',82,44,3,2],['bed',77,50,3,2],['bed',82,50,3,2],
  // posto
  ['counter',91,47,5,1],['shelf',90,44,3,1],['locker',95,44,3,1],
  // força, necrotério, garagem
  ['generator',65,64,3,2],['elec',70,64,2,2],['locker',64,60,2,1],
  ['autopsy',77,62,2,1],['autopsy',81,62,2,1],['autopsy',77,65,2,1],
  ['ambulanceV',88,61,2,4],['ambulanceV',96,61,2,4],
];
const ITEMS = [
  ['doc',21,7,'carro'],
  ['bandage',33,35],
  ['bandage',67,31],['doc',69,28,'triagem'],['ammo',77,28],
  ['pistol',84,29],['doc',85,30,'vigia'],['ammo',86,31],
  ['ammo',66,40],['map',76,39],['bandage',96,39],
  ['ammo',72,48],['doc',65,47,'enfermaria'],['medkit',73,52],
  ['ammo',85,48],['bandage',79,52],
  ['radio',96,49],['ammo',91,50],['ammo',97,52],
  ['key',93,34],['doc',91,35,'moura'],['medkit',97,30],['ammo',90,33],
  ['ammo',75,56],['ammo',90,57],['ammo',64,56],
  ['shotgun',71,61],['shells',66,62],['shells',72,67],['doc',68,62,'forca'],
  ['fuse',83,66],['doc',76,61,'legista'],['ammo',79,64],['shells',84,61],['medkit',75,67],
  ['ammo',91,63],['shells',94,62],['ammo',97,66],['shells',91,67],
];
const ENEMIES = [
  ['w',44,31,'eat'],['w',54,36],
  ['w',84,40],['w',95,40],
  ['w',66,48],['w',84,46],['w',92,51],
  ['w',91,30],['w',96,35],['r',94,28],
  ['w',80,56],
  ['w',66,66],
  ['w',82,63],
  ['w',90,66],
];
const AMBUSH = [['w',76,60],['w',81,61],['w',84,60],['r',83,62]];
const HORDE = [['w',64,56],['w',66,40],['r',96,56],['w',70,57],['r',96,40],['w',76,56],['w',85,56],['w',97,57],['r',64,40],['w',90,55]];
const OUTSIDE = [['w',58,30],['w',59,32],['w',57,31]];
const FUSEBOX = { x: 70 * TS + 8, y: 60 * TS + 4 };
const CAR = { x: 9 * TS + 4, y: 5 * TS + 10 };
const GATE_TIME = 40 * 60;

const DOCS = {
  carro: ['Bilhete no painel', 'Se você está lendo isso, a estrada fechou.\n\nNÃO desça pela trilha do mirante.\nEu vi gente na mata. Gente que não devia estar de pé.\n\nVou esperar o resgate aqui.\n— R.'],
  triagem: ['Aviso da triagem', 'SUSPENSAS todas as transferências de pacientes, por ordem da direção.\n\nPacientes agressivos: isolar e sedar.\nNÃO tentem conter sozinhos.\n\nA ponte principal está interditada. Não há previsão.'],
  vigia: ['Caderno do vigia', '22h10 — Mais três trazidos da beira do rio. Mordidas.\n23h00 — O pessoal da Halden passou aqui de novo. Mandaram tirar o fusível do quadro geral e lacrar a garagem.\n\nSe ficar feio, a única saída é a garagem, pelos fundos.\nDeixei a pistola carregada na gaveta.'],
  enfermaria: ['Ficha de enfermagem', 'Leito 12: agitado, febre alta, não reconhece a família.\nMordeu a técnica Sandra às 21h40.\n\nOs dois homens da Halden levaram amostras de sangue de todos os leitos.\nNinguém nos disse para quê.'],
  moura: ['Anotação do Dr. Moura', 'A chave da Sala de Força está comigo.\nA Halden mandou deixar o hospital sem energia "até segunda ordem".\n\nSe alguém precisar sair pela garagem: o fusível está no Necrotério.\nE que Deus o acompanhe lá embaixo.'],
  forca: ['Ordem de serviço', 'Retirar o fusível principal do quadro e guardar no Necrotério.\nGaragem lacrada.\n\n— Segurança Halden\n\nRabisco a caneta no verso:\n"o que eles estão escondendo na base?"'],
  legista: ['Relatório do legista', 'Os corpos não esfriam como deveriam.\nTrês se levantaram durante a noite.\n\nTranquei as gavetas.\n\nNÃO ABRAM AS GAVETAS.'],
};
const NDOCS = Object.keys(DOCS).length;

const WEAP = [
  // tb = modo turno: dano por faixa [Perto, Médio, Longe], empurrão do tiro, balas por recarga, barulho
  { id: 'pistol', name: 'Pistola', cap: 12, cd: 11, rl: 46, dmg: 2, pel: 1, spread: .035, range: 250, noise: 200, kick: 2.5,
    tb: { dmg: [12, 8, 8], push: 16, reload: 99, noise: 200 } },
  { id: 'shotgun', name: 'Escopeta', cap: 6, cd: 40, rl: 78, dmg: 1.7, pel: 7, spread: .2, range: 150, noise: 260, kick: 7,
    tb: { dmg: [25, 12, 0], push: 32, reload: 2, noise: 200 } },
];
const ETYPE = {
  w: { hp: 5, r: 5, sp: .5, asp: .78, dmg: 10, hr: 8, hy: 9 },
  r: { hp: 3, r: 5, sp: .4, asp: 1.6, dmg: 7, hr: 8, hy: 9 },
  i: { hp: 2, r: 5, sp: .35, asp: .6, dmg: 5, hr: 8, hy: 9 },   // em incubação: só via depuração (não há no mapa)
};
// tipos da proposta (seção 5 e 11): vida, passo (px por rodada), dano
const CTYPE = {
  comum:     { hp: 30, passo: 40,  dmg: 15 },
  corredor:  { hp: 20, passo: 110, dmg: 12 },
  agachado:  { hp: 30, passo: 50,  dmg: 15, first: 20 },
  incubacao: { hp: 20, passo: 50,  dmg: 10 },
};
const OUTDOOR = new Set(['road', 'dirt', 'grass', 'wood', 'bank', 'street', 'walk', 'water']);

/* ---------- paletas dos personagens ---------- */
const PAL_PLAYER = { top: '#30353d', hi: '#4a525e', dk: '#1c1f25', pants: '#272b33', pantsDk: '#1a1d22', boot: '#111214', skin: '#c8987a', skinDk: '#9e735c',
  hair: '#221a15', pack: '#454d3a', packHi: '#5c6749', strap: '#16181b', eye: '#1a1210', belt: '#141518' };
const ZSKIN = { skin: '#7f8b74', skinDk: '#5c6655', hair: '#2b2a25', pants: '#3a3834', pantsDk: '#2a2825', boot: '#1e1d1b', eye: '#ff2a1a', belt: '#2a2a28' };
const PAL_Z = [
  { ...ZSKIN, top: '#5e707c', hi: '#74878f', dk: '#465460', stain: [[9,2],[10,3],[13,5],[12,6],[8,6]] },
  { ...ZSKIN, top: '#6e7a6f', hi: '#849185', dk: '#545e55', stain: [[14,1],[13,2],[9,5],[10,6]] },
  { ...ZSKIN, top: '#7c776a', hi: '#938d7f', dk: '#615c51', stain: [[11,2],[11,3],[12,4],[8,7],[15,6]] },
  { ...ZSKIN, top: '#3d4a3c', hi: '#536251', dk: '#2a3329', pants: '#2c3340', stain: [[10,2],[14,4],[9,6]] },
];
const PAL_I = { ...ZSKIN, skin: '#b48f78', skinDk: '#8d6a56', eye: '#7a2a1a', top: '#8a8f96', hi: '#a2a8ae', dk: '#6a6f76', stain: [[10,3],[13,5]] };
const PAL_R = { ...ZSKIN, skin: '#8b907c', skinDk: '#666b5a', top: '#3e3633', hi: '#544a45', dk: '#2a2422', stain: [[9,1],[10,2],[14,3],[13,4],[12,6],[9,6]] };

/* ---------- sprites ---------- */
const sprCache = new Map();
function paintChar(c, kind, d, f, p) {
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const step = [0, 1, 0, -1][f], b = (f & 1) ? -1 : 0, zomb = kind !== 'player';
  if (d === 2) {
    const la = 11 + step * 2, lb = 11 - step * 2;
    R(lb, 22, 3, 6, p.pantsDk); R(lb, 28, 4, 2, p.boot);
    R(la, 22, 3, 6, p.pants); R(la + 2, 22, 1, 6, p.pantsDk); R(la, 28, 4, 2, p.boot);
  } else {
    const ll = step === 1 ? 1 : 0, rl = step === -1 ? 1 : 0;
    R(8, 22, 3, 6 - ll, p.pants); R(10, 22, 1, 6 - ll, p.pantsDk); R(8, 28 - ll, 3, 2, p.boot);
    R(13, 22, 3, 6 - rl, p.pants); R(13, 22, 1, 6 - rl, p.pantsDk); R(13, 28 - rl, 3, 2, p.boot);
  }
  const ty = 13 + b;
  if (d === 2) {
    if (!zomb) { R(5, ty + 1, 4, 8, p.pack); R(5, ty + 1, 4, 1, p.packHi); R(5, ty + 8, 4, 1, p.strap); }
    R(9, ty, 7, 9, p.top); R(15, ty, 1, 9, p.hi); R(9, ty, 1, 9, p.dk); R(9, ty + 8, 7, 1, p.belt);
    if (!zomb) R(12, ty + 1, 1, 7, p.strap);
  } else {
    R(7, ty, 10, 9, p.top); R(7, ty, 1, 9, p.hi); R(16, ty, 1, 9, p.dk); R(7, ty + 8, 10, 1, p.belt);
    R(6, ty + 1, 1, 4, p.dk); R(17, ty + 1, 1, 4, p.dk);
    if (d === 0 && !zomb) { R(9, ty, 1, 8, p.strap); R(14, ty, 1, 8, p.strap); R(11, ty + 2, 2, 2, p.hi); }
    if (d === 1 && !zomb) { R(8, ty + 1, 8, 7, p.pack); R(8, ty + 1, 8, 1, p.packHi); R(9, ty + 3, 6, 1, p.strap); R(8, ty + 7, 8, 1, p.strap); }
  }
  if (zomb && p.stain) for (const [sx, sy] of p.stain) if (d !== 2 || (sx >= 9 && sx <= 15)) R(sx, ty + sy, 1, 1, '#5b1510');
  const hy = 4 + b;
  if (d === 0) {
    R(8, hy, 8, 8, p.hair); R(9, hy + 3, 6, 5, p.skin); R(14, hy + 3, 1, 5, p.skinDk); R(9, hy + 7, 6, 1, p.skinDk);
    R(10, hy + 4, 1, 1, p.eye); R(13, hy + 4, 1, 1, p.eye);
    if (zomb) { R(11, hy + 6, 2, 1, '#2a0e0c'); R(9, hy + 1, 2, 1, p.skin); }
    R(10, hy + 8, 4, 1, p.skinDk);
  } else if (d === 1) {
    R(8, hy, 8, 8, p.hair); R(8, hy + 4, 1, 2, p.skin); R(15, hy + 4, 1, 2, p.skin); R(10, hy + 8, 4, 1, p.skinDk);
    if (zomb) { R(10, hy + 2, 2, 2, p.skin); R(13, hy + 4, 1, 2, p.skin); } else R(9, hy + 1, 6, 1, shade(p.hair, .15));
  } else {
    R(9, hy, 7, 8, p.hair); R(12, hy + 3, 4, 5, p.skin); R(15, hy + 3, 1, 5, p.skinDk); R(14, hy + 4, 1, 1, p.eye); R(16, hy + 5, 1, 1, p.skin);
    if (zomb) R(15, hy + 6, 1, 1, '#2a0e0c');
    R(11, hy + 8, 3, 1, p.skinDk);
  }
  if (zomb) {
    const sw = f === 1 ? 1 : f === 3 ? -1 : 0;
    if (d === 0) { R(6, ty + 2, 2, 7 + sw, p.skin); R(16, ty + 2, 2, 7 - sw, p.skin); R(6, ty + 8 + sw, 2, 2, p.skinDk); R(16, ty + 8 - sw, 2, 2, p.skinDk); }
    else if (d === 1) { R(6, ty, 2, 4, p.skin); R(16, ty, 2, 4, p.skin); }
    else { R(13, ty + 1, 7 + sw, 2, p.skin); R(19 + sw, ty + 1, 2, 2, p.skinDk); R(13, ty + 4, 6 - sw, 2, p.skinDk); }
  } else {
    if (d === 0) { R(6, ty + 1, 1, 7, p.top); R(6, ty + 8, 1, 1, p.skin); }
    else if (d === 1) { R(17, ty + 1, 1, 7, p.top); }
  }
}
// zumbi agachado comendo
function paintEater(c, p, f) {
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const b = f & 1;
  R(6, 24, 12, 5, p.pants); R(6, 28, 3, 2, p.boot); R(15, 28, 3, 2, p.boot);
  R(6, 16 + b, 12, 9, p.top); R(6, 16 + b, 12, 1, p.hi); R(6, 24, 12, 1, p.dk);
  for (const [sx, sy] of p.stain) R(sx, 16 + sy, 1, 1, '#5b1510');
  R(8, 10 + b, 8, 7, p.hair); R(10, 15 + b, 4, 2, p.skin);
  R(4, 22, 3, 3, p.skin); R(17, 22, 3, 3, p.skin); R(4, 24, 3, 1, '#5b1510'); R(17, 24, 3, 1, '#5b1510');
}
function sprite(kind, pal, palId, dir, f, variant) {
  const key = `${kind}|${palId}|${dir}|${f}|${variant}`;
  let s = sprCache.get(key); if (s) return s;
  s = document.createElement('canvas'); s.width = 24; s.height = 32;
  const c = s.getContext('2d');
  if (kind === 'eat') paintEater(c, pal, f);
  else {
    if (dir === 3) { c.translate(24, 0); c.scale(-1, 1); }
    paintChar(c, kind, dir === 3 ? 2 : dir, f, pal);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (variant !== 'n') { c.globalCompositeOperation = 'source-atop'; c.fillStyle = variant === 'hit' ? 'rgba(255,255,255,.85)' : 'rgba(6,8,10,.8)'; c.fillRect(0, 0, 24, 32); }
  sprCache.set(key, s);
  return s;
}
const dirOf = a => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(c) > Math.abs(s) * .9 ? (c > 0 ? 2 : 3) : (s > 0 ? 0 : 1); };

/* ---------- estado ---------- */
let state = 'title', frame = 0, hitstop = 0;
let map, ftype, lockG, visited, props, doors, items, enemies, lights, rooms;
let P, F, cam = { x: 0, y: 0, rx: 0, ry: 0 }, shake = 0, power = false, gateT = -1;
let parts = [], tracers = [], rings = [], msgs = [], flashes = [], motes = [], ripples = [], drops = [], fogs = [];
let stats = { docs: 0, t0: 0 };
let CB = null, fades = [], floats = [];   // combate por turnos
let curRoom = null, curZone = null, banner = { text: '', life: 0 }, objBanner = { life: 0 }, hintBox = { text: '', life: 0 }, card = null;
let nearAct = null, eid = 0, whiteFlash = 0, darkPulse = 0, fade = 0, lastObj = '', outdoor = true, checkpoint = null;
let bridge = { armed: false, broken: false }, script = { elevT: -1, elev2T: -1, radioT: -1, hordeI: 0, hordeT: 0 };
const flowD = new Int16Array(MW * MH), FQ = new Int32Array(MW * MH);
const DIR8 = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const grid = v => Array.from({ length: MH }, () => new Array(MW).fill(v));

function mkEnemy(t, tx, ty, tag) {
  const s = ETYPE[t], palId = t === 'w' ? ri(0, 3) : 0;
  const kind = t === 'r' ? 'corredor' : t === 'i' ? 'incubacao' : tag === 'eat' ? 'agachado' : 'comum', c = CTYPE[kind];
  const e = { id: eid++, type: t, kind, x: tx * TS + 8, y: ty * TS + 10, hp: c.hp, max: c.hp, r: s.r, hr: s.hr, hy: s.hy, dmg: c.dmg, sp: s.sp, asp: s.asp,
    pal: t === 'w' ? PAL_Z[palId] : t === 'i' ? PAL_I : PAL_R, palId, face: rnd(0, 6.28), anim: rnd(0, 4), alert: 0, atk: 0, stun: 0, hit: 0, los: false,
    wt: ri(20, 120), wa: 0, wm: false, sound: 0, snd: ri(60, 300), lit: false, alpha: 1, ox: 0, oy: 0, stunR: 0, inCB: false, agit: 2 };
  if (tag === 'eat') { e.eat = true; e.face = 0; }
  return e;
}

/* ---------- construção ---------- */
function carveRect(x, y, w, h, st) { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) { map[yy][xx] = 0; ftype[yy][xx] = st; } }
function carveDisk(cx, cy, r, st, onlySolid) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
    if (x < 1 || y < 1 || x >= MW - 1 || y >= MH - 1 || dist(x + .5, y + .5, cx + .5, cy + .5) > r) continue;
    if (onlySolid && map[y][x] !== 6) continue;
    map[y][x] = 0; ftype[y][x] = st;
  }
}
function carvePath(pts, r1, r2) {
  for (const pass of [0, 1]) for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(dist(ax, ay, bx, by) * 3);
    for (let k = 0; k <= n; k++) { const t = k / n; carveDisk(ax + (bx - ax) * t, ay + (by - ay) * t, pass ? r1 : r2, pass ? 'dirt' : 'grass', !pass); }
  }
}
function buildLevel() {
  map = grid(6); ftype = grid(null); lockG = grid(0); visited = grid(0);
  // exterior
  carveRect(2, 3, 33, 5, 'road');
  carvePath([[18, 7], [18, 11], [23, 13], [28, 14], [31, 17], [35, 19], [37, 22]], 1.3, 2.7);
  carveDisk(29, 13, 3.2, 'grass', true);
  for (let y = 23; y <= 26; y++) for (let x = 0; x <= 61; x++) { map[y][x] = 5; ftype[y][x] = 'water'; }
  for (let y = 23; y <= 26; y++) for (let x = 36; x <= 38; x++) { map[y][x] = 0; ftype[y][x] = 'wood'; }
  carveRect(20, 27, 42, 2, 'bank'); carveRect(20, 29, 42, 5, 'street'); carveRect(20, 34, 42, 1, 'walk'); carveRect(20, 35, 42, 4, 'grass');
  // hospital
  for (let y = 24; y < MH; y++) for (let x = 62; x < MW; x++) { map[y][x] = 1; ftype[y][x] = null; }
  rooms = ROOMS.map(r => ({ id: r[0], x: r[1], y: r[2], w: r[3], h: r[4], style: r[5], name: r[6], seen: false }));
  for (const r of rooms) carveRect(r.x, r.y, r.w, r.h, r.style);
  for (const [x0, y0, w, h] of OPENINGS) carveRect(x0, y0, w, h, 'corr');
  doors = DOORS.map(d => ({ ...d, open: !!d.open, prog: 0 }));
  for (const d of doors) for (let y = d.ty; y < d.ty + d.h; y++) for (let x = d.tx; x < d.tx + d.w; x++) { map[y][x] = 0; ftype[y][x] = d.lock === 'front' ? 'lobby' : 'corr'; lockG[y][x] = d.open ? 0 : 1; }
  props = PROPS.map(p => ({ t: p[0], x: p[1], y: p[2], w: p[3], h: p[4] }));
  // cerca da Halden ao longo da trilha
  for (let x = 24; x <= 34; x++) for (let y = 8; y <= 13; y++) if (map[y][x] === 0) { if (ftype[y][x] === 'grass') props.push({ t: x === 29 ? 'hfence' : 'fence', x, y, w: 1, h: 1 }); break; }
  for (const p of props) for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) map[y][x] = 4;
  items = ITEMS.map((a, i) => ({ i, t: a[0], x: a[1] * TS + 8, y: a[2] * TS + 9, doc: a[3], got: false, ph: rnd(0, 6) }));
  enemies = ENEMIES.map(a => mkEnemy(a[0], a[1], a[2], a[3]));
  enemies.forEach((e, i) => { e.base = i; });
  const v = mkEnemy('w', 31, 12); v.passive = true; v.vulto = true; v.base = -1; enemies.push(v);
  // luzes
  lights = [];
  for (const r of rooms) {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (r.style === 'corr') {
      const horiz = r.w > r.h, len = horiz ? r.w : r.h;
      for (let i = 2; i < len; i += 10) {
        const lx = horiz ? r.x + i : cx, ly = horiz ? cy : r.y + i;
        lights.push({ x: lx * TS, y: ly * TS, r: 42, k: .5, col: 'red', need: false });
        lights.push({ x: (horiz ? lx + 5 : lx) * TS, y: (horiz ? ly : ly + 5) * TS, r: 72, k: .55, need: true, flick: Math.random() < .3 });
      }
    } else lights.push({ x: cx * TS, y: cy * TS, r: Math.max(r.w, r.h) * 7 + 26, k: .6, need: true, flick: Math.random() < .3 });
  }
  lights.push({ x: 72 * TS, y: 31 * TS, r: 110, k: .5, need: false, flick: true, hard: true });     // recepção
  lights.push({ x: 84.5 * TS, y: 28 * TS, r: 50, k: .45, need: false, col: 'green' });            // monitores da guarita
  lights.push({ x: 93.5 * TS, y: 32 * TS, r: 70, k: .7, need: false, flick: true, hard: true });  // foco cirúrgico
  lights.push({ x: 93 * TS, y: 48 * TS, r: 60, k: .45, need: false, flick: true });               // posto
  lights.push({ x: 6.2 * TS, y: 4.2 * TS, r: 46, k: .6, need: false, col: 'amber', blink: true });  // pisca-alerta
  lights.push({ x: 9 * TS, y: 5.8 * TS, r: 46, k: .6, need: false, col: 'amber', blink: true });
  lights.push({ x: 30.5 * TS, y: 34 * TS, r: 70, k: .6, need: false, flick: true, hard: true, col: 'sodium' });
  lights.push({ x: 54.5 * TS, y: 34 * TS, r: 70, k: .6, need: false, col: 'sodium' });
  lights.push({ x: 60.5 * TS, y: 28 * TS, r: 60, k: .55, need: false, col: 'red' });              // placa do hospital
  power = false; gateT = -1; bridge = { armed: false, broken: false };
  script = { elevT: -1, elev2T: -1, radioT: -1, hordeI: 0, hordeT: 0 };
  P = { x: 10 * TS + 4, y: 6 * TS + 6, a: Math.PI, hp: 100, st: 100, light: false, hasLight: false, tired: false,
    cur: -1, has: [false, false], mag: [0, 0], res: [0, 0], cd: 0, rl: 0, iframe: 0, hurtFx: 0, anim: 0, dry: 0,
    inv: { bandage: 0, medkit: 0 }, keys: new Set(), useCd: 0, moving: false, grab: null, flee: 0, running: false };
  F = {};
  parts = []; tracers = []; rings = []; msgs = []; flashes = [];
  motes = Array.from({ length: 50 }, () => ({ x: P.x + rnd(-200, 200), y: P.y + rnd(-140, 140), vx: rnd(-.08, .08), vy: rnd(-.05, .05), p: rnd(0, 6) }));
  ripples = Array.from({ length: 160 }, () => ({ x: rnd(0, 62 * TS), y: rnd(23 * TS, 27 * TS - 2), l: ri(3, 8), s: rnd(.1, .35) }));
  drops = Array.from({ length: 130 }, () => ({ x: rnd(0, 520), y: rnd(0, 230), l: rnd(4, 8), s: rnd(3.5, 5) }));
  fogs = Array.from({ length: 7 }, () => ({ x: rnd(0, 520), y: rnd(0, 230), r: rnd(60, 120), s: rnd(.05, .15) }));
  stats = { docs: 0, t0: performance.now() };
  CB = null; fades = []; floats = [];
  curRoom = null; curZone = null; banner = { text: '', life: 0 }; objBanner = { life: 0 }; hintBox = { text: '', life: 0 }; card = null;
  whiteFlash = 0; darkPulse = 0; fade = 0; lastObj = '';
  cam.x = P.x - W / 2; cam.y = P.y - 14 - H / 2;
  renderStatic();
  computeFlow();
}

/* ---------- colisão / visão ---------- */
const isWallT = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || map[y][x] === 1 || map[y][x] === 6 || lockG[y][x] === 1;
function solidPx(px, py) {
  const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true;
  return map[ty][tx] !== 0 || lockG[ty][tx] === 1;
}
const lightBlock = (px, py) => isWallT(Math.floor(px / TS), Math.floor(py / TS));
const blocked = (x, y, r) => solidPx(x - r, y - r) || solidPx(x + r - .01, y - r) || solidPx(x - r, y + r - .01) || solidPx(x + r - .01, y + r - .01);
function moveEnt(o, dx, dy, r) { if (!blocked(o.x + dx, o.y, r)) o.x += dx; if (!blocked(o.x, o.y + dy, r)) o.y += dy; }
function los(x1, y1, x2, y2) {
  const d = dist(x1, y1, x2, y2), n = Math.ceil(d / 4);
  for (let i = 1; i < n; i++) { const t = i / n; if (lightBlock(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return false; }
  return true;
}
const isFace = (tx, ty) => tx >= 0 && ty >= 0 && tx < MW && ty + 1 < MH && (map[ty][tx] === 1 || lockG[ty][tx] === 1) && !isWallT(tx, ty + 1);
function castRay(x, y, a, max) {
  const c = Math.cos(a), s = Math.sin(a); let d = 0;
  while (d < max) {
    d += 3;
    const tx = Math.floor((x + c * d) / TS), ty = Math.floor((y + s * d) / TS);
    if (isWallT(tx, ty)) {
      if (s < -.12 && isFace(tx, ty)) {
        let e = d; for (let k = 0; k < 8; k++) { e += 3; if (Math.floor((y + s * e) / TS) !== ty || Math.floor((x + c * e) / TS) !== tx) break; }
        return Math.min(e, max);
      }
      return d;
    }
  }
  return max;
}
const passable = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && map[y][x] === 0 && !lockG[y][x];
function computeFlow() {
  flowD.fill(-1);
  const sx = Math.floor(P.x / TS), sy = Math.floor(P.y / TS);
  let h = 0, t = 0; const s = sy * MW + sx; flowD[s] = 0; FQ[t++] = s;
  while (h < t) {
    const c = FQ[h++], d = flowD[c]; if (d >= 60) continue;
    const cx = c % MW, cy = (c / MW) | 0;
    for (let k = 0; k < 4; k++) {
      const nx = cx + DIR8[k][0], ny = cy + DIR8[k][1];
      if (!passable(nx, ny)) continue;
      const n = ny * MW + nx; if (flowD[n] !== -1) continue;
      flowD[n] = d + 1; FQ[t++] = n;
    }
  }
}
function flowStep(e) {
  const tx = Math.floor(e.x / TS), ty = Math.floor(e.y / TS), cur = flowD[ty * MW + tx];
  if (cur < 0) return null;
  let best = cur, bx = -1, by = -1;
  for (const [ox, oy] of DIR8) {
    const nx = tx + ox, ny = ty + oy;
    if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
    const v = flowD[ny * MW + nx]; if (v < 0 || v >= best) continue;
    if (ox && oy && (!passable(tx + ox, ty) || !passable(tx, ty + oy))) continue;
    best = v; bx = nx; by = ny;
  }
  return bx < 0 ? null : { x: bx * TS + 8, y: by * TS + 8 };
}

/* ---------- áudio ---------- */
let AC = null, master = null, NB = null, rainG = null, humG = null;
function ensureAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = .55; master.connect(AC.destination);
    NB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160;
    humG = AC.createGain(); humG.gain.value = .05; lp.connect(humG); humG.connect(master);
    for (const f of [46, 46.6, 69.4]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); }
    const ns = AC.createBufferSource(); ns.buffer = NB; ns.loop = true;
    const nf = AC.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 1200;
    rainG = AC.createGain(); rainG.gain.value = .0; ns.connect(nf); nf.connect(rainG); rainG.connect(master); ns.start();
  } catch (e) { AC = null; }
}
function tone(type, f1, f2, dur, vol, delay = 0) {
  const t = AC.currentTime + delay, o = AC.createOscillator(), gn = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(gn); gn.connect(master); o.start(t); o.stop(t + dur + .05);
}
function nz(type, freq, dur, vol, delay = 0, q = 1) {
  const t = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), gn = AC.createGain();
  s.buffer = NB; f.type = type; f.frequency.value = freq; f.Q.value = q;
  gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f); f.connect(gn); gn.connect(master); s.start(t, Math.random()); s.stop(t + dur + .05);
}
function sfx(name, src) {
  if (!AC) return;
  let v = 1;
  if (src) { v = clamp(1 - dist(src.x, src.y, P.x, P.y) / 340, 0, 1); if (v <= .02) return; }
  switch (name) {
    case 'pistol': nz('lowpass', 2800, .2, .55); tone('square', 170, 45, .11, .35); break;
    case 'shotgun': nz('lowpass', 1600, .42, .95); tone('square', 110, 35, .26, .5); break;
    case 'dry': tone('square', 1800, 0, .03, .08); break;
    case 'reload': nz('highpass', 3000, .05, .22); nz('highpass', 2500, .06, .25, .16); break;
    case 'reloaded': nz('bandpass', 1800, .08, .3, 0, 3); break;
    case 'pick': tone('triangle', 880, 0, .07, .14); tone('triangle', 1320, 0, .1, .14, .06); break;
    case 'key': tone('triangle', 660, 0, .1, .17); tone('triangle', 990, 0, .1, .17, .09); tone('triangle', 1320, 0, .2, .17, .18); break;
    case 'door': nz('lowpass', 500, .45, .4); tone('sawtooth', 90, 60, .4, .1); break;
    case 'slam': nz('lowpass', 300, .6, .9); tone('square', 60, 35, .5, .4); break;
    case 'hurt': tone('sawtooth', 220, 70, .25, .3); nz('lowpass', 900, .15, .3); break;
    case 'hit': nz('lowpass', 900, .08, .32 * v); tone('sine', 120, 60, .08, .2 * v); break;
    case 'groan': { const f = rnd(70, 115); tone('sawtooth', f, f * .7, rnd(.6, 1.1), .12 * v); tone('sine', f * 2.01, f * 1.3, .8, .05 * v); break; }
    case 'scream': tone('sawtooth', 430, 160, .5, .18 * v); nz('bandpass', 1400, .4, .12 * v, 0, 4); break;
    case 'die': tone('sawtooth', 140, 50, .45, .15 * v); nz('lowpass', 500, .2, .2 * v); break;
    case 'step': nz('lowpass', outdoor ? 500 : 320, .05, .06); break;
    case 'swing': nz('bandpass', 1200, .12, .22, 0, 2); break;
    case 'heal': tone('sine', 520, 780, .25, .15); break;
    case 'power': tone('sawtooth', 45, 140, 1.3, .25); nz('lowpass', 2000, .3, .4, 1.1); break;
    case 'alarm': tone('square', 640, 0, .3, .07); tone('square', 480, 0, .3, .07, .32); break;
    case 'heart': tone('sine', 60, 40, .12, .5); tone('sine', 55, 38, .12, .4, .18); break;
    case 'error': tone('square', 160, 0, .22, .12); break;
    case 'beep': tone('square', 1000, 0, .05, .07); break;
    case 'click': nz('highpass', 4000, .03, .2); break;
    case 'drawer': nz('lowpass', 700, .5, .5); tone('square', 90, 70, .4, .15); break;
    case 'ding': tone('sine', 1320, 0, .6, .2); tone('sine', 990, 0, .8, .2, .25); break;
    case 'crash': nz('lowpass', 700, 1.2, 1); tone('sawtooth', 80, 30, 1, .4); nz('highpass', 2000, .5, .3, .2); break;
    case 'splash': nz('bandpass', 900, .8, .6, 0, .7); break;
    case 'radio': nz('bandpass', 2200, .7, .18, 0, 2); break;
  }
}

/* ---------- cenário estático ---------- */
const FLOOR = {
  ward:   { a: '#78827c', b: '#737d77', g: '#565f5b' }, corr: { a: '#6f7471', b: '#6b706d', g: '#4f5451' },
  or:     { a: '#87938f', b: '#828e8a', g: '#626d6a' }, staff: { a: '#7b847e', b: '#767f79', g: '#59625c' },
  sec:    { a: '#5d5a54', b: '#595650', g: '#45423d' }, lobby: { a: '#7c7365', b: '#776e60', g: '#5a5246' },
  morgue: { a: '#6c7a80', b: '#68757b', g: '#4e5a60' }, maint: { a: '#5d605b', b: '#5a5d58', g: '#4a4d48' },
  garage: { a: '#55575a', b: '#525457', g: '#45474a' },
};
const FACE = {
  ward: { c: '#8c9289', w: '#4a5d57' }, corr: { c: '#878a83', w: '#525e59' }, or: { c: '#9da6a2', w: '#55807a' },
  staff: { c: '#8e968d', w: '#4a5d57' }, sec: { c: '#78746a', w: '#47443d' }, lobby: { c: '#948b7a', w: '#5f5140' },
  morgue: { c: '#8a979d', w: '#4a6068' }, maint: { c: '#72756d', w: '#474a45' }, garage: { c: '#6e7072', w: '#3f4143' },
};
const R = (x, y, w, h, c) => { sg.fillStyle = c; sg.fillRect(x, y, w, h); };
function splat(x, y, s, ctx = sg) {
  ctx.fillStyle = 'rgba(70,14,11,.55)';
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x + rnd(-s, s) * .5, y + rnd(-s, s) * .35, s * rnd(.25, .6), 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(48,8,6,.6)'; ctx.beginPath(); ctx.ellipse(x, y, s * .45, s * .3, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(80,16,12,.7)';
  const a = rnd(0, 6.28);
  for (let i = 0; i < 6; i++) { const d = rnd(s * .6, s * 1.6), aa = a + rnd(-.7, .7); ctx.fillRect(Math.round(x + Math.cos(aa) * d), Math.round(y + Math.sin(aa) * d * .7), ri(1, 2), 1); }
}
function debris(x, y) {
  const k = Math.random();
  if (k < .3) { R(x, y, 3, 4, '#e3e6e8'); R(x, y, 3, 1, '#4d7fc4'); R(x + 1, y + 4, 2, 1, 'rgba(0,0,0,.3)'); }
  else if (k < .45) { R(x, y, 6, 5, '#dfe1dc'); R(x, y, 6, 1, '#f2f2ee'); R(x + 2, y + 1, 2, 3, '#c73a35'); R(x + 1, y + 2, 4, 1, '#c73a35'); R(x, y + 5, 6, 1, 'rgba(0,0,0,.3)'); }
  else if (k < .6) { R(x, y, 7, 5, '#d8d3c3'); R(x + 1, y + 1, 5, 1, '#8f897a'); R(x + 1, y + 3, 4, 1, '#8f897a'); }
  else if (k < .7) { R(x, y, 6, 1, '#d4e4ea'); R(x + 6, y, 2, 1, '#8a9a9e'); R(x + 1, y, 2, 1, '#c33'); }
  else if (k < .82) { for (let i = 0; i < 4; i++) R(x + ri(0, 5), y + ri(0, 3), 1, 1, ['#fff', '#d44', '#6ab', '#ec5'][i]); }
  else if (k < .92) { R(x, y, 5, 3, '#c9c4b5'); R(x + 1, y + 1, 3, 1, '#7a3530'); }
  else { for (let i = 0; i < 5; i++) R(x + ri(0, 6), y + ri(0, 4), 1, 1, 'rgba(210,230,235,.6)'); }
}
function outdoorDebris(x, y) {
  const k = Math.random();
  if (k < .35) { R(x, y, 2, 2, '#4a463e'); R(x, y, 1, 1, '#6a665c'); }
  else if (k < .6) { R(x, y, 4, 1, '#2f2a20'); R(x + 1, y + 1, 3, 1, '#3a3426'); }
  else if (k < .75) { R(x, y, 3, 2, 'rgba(120,130,140,.35)'); }
  else if (k < .9) { R(x, y, 5, 3, '#c9c4b5'); R(x + 1, y + 1, 3, 1, '#8f897a'); }
  else { R(x, y, 3, 2, '#20251c'); R(x + 1, y - 1, 1, 1, '#3c4a2c'); }
}
function drawTile(x, y) {
  const px = x * TS, py = y * TS, m = map[y][x], st = ftype[y][x];
  if (m === 6) {
    R(px, py, 16, 16, '#0a110c');
    for (let i = 0; i < 3; i++) { sg.fillStyle = ['#111c14', '#152318', '#0e1810'][i]; sg.beginPath(); sg.arc(px + rnd(2, 14), py + rnd(2, 14), rnd(4, 7), 0, 7); sg.fill(); }
    for (let i = 0; i < 3; i++) R(px + ri(1, 14), py + ri(1, 14), 1, 1, '#22331f');
    return;
  }
  if (m === 5 || st === 'water' || st === 'wood') {
    R(px, py, 16, 16, '#0b161d');
    for (let i = 0; i < 3; i++) R(px + ri(0, 12), py + ri(1, 14), ri(2, 5), 1, 'rgba(70,110,130,.18)');
    return;
  }
  if (m === 1) {
    if (y + 1 < MH && map[y + 1][x] !== 1 && map[y + 1][x] !== 6) {
      const F = FACE[ftype[y + 1][x]] || FACE.corr;
      R(px, py, 16, 16, F.c);
      for (let i = 0; i < 14; i++) R(px + ri(0, 15), py + ri(2, 10), 1, 1, `rgba(0,0,0,${rnd(.04, .13)})`);
      for (let i = 0; i < 5; i++) R(px + ri(0, 15), py + ri(2, 10), 1, 1, 'rgba(255,255,255,.07)');
      R(px, py, 16, 1, '#252a29'); R(px, py + 1, 16, 1, '#3e4543'); R(px, py + 2, 16, 1, 'rgba(0,0,0,.16)');
      R(px, py + 11, 16, 1, 'rgba(0,0,0,.25)'); R(px, py + 12, 16, 3, F.w); R(px, py + 12, 16, 1, shade(F.w, .14)); R(px, py + 15, 16, 1, '#1b1e1d');
      if (x % 2 === 0) R(px, py + 2, 1, 9, 'rgba(0,0,0,.08)');
      if (Math.random() < .3) { const gr = sg.createLinearGradient(0, py + 2, 0, py + 11); gr.addColorStop(0, 'rgba(45,38,26,.38)'); gr.addColorStop(1, 'rgba(45,38,26,0)'); sg.fillStyle = gr; sg.fillRect(px + ri(0, 8), py + 2, ri(4, 8), 9); }
      if (Math.random() < .45) { const dx = px + ri(1, 14), L = ri(3, 10); R(dx, py + 2, 1, L, Math.random() < .65 ? 'rgba(84,18,14,.85)' : 'rgba(70,60,40,.5)'); if (Math.random() < .5) R(dx - 1, py + 2, 3, 2, 'rgba(84,18,14,.8)'); }
      if (Math.random() < .1) { const dx = px + ri(2, 10), dy = py + ri(4, 7); R(dx, dy, 3, 3, 'rgba(84,18,14,.75)'); for (let k = 0; k < 4; k++) R(dx + ri(0, 2), dy + 3 + k, 1, 1, 'rgba(84,18,14,.6)'); }
    } else {
      R(px, py, 16, 16, '#0a0c0d');
      for (let i = 0; i < 3; i++) R(px + ri(1, 14), py + ri(1, 14), 1, 1, '#121516');
      const fl = (xx, yy) => xx >= 0 && yy >= 0 && xx < MW && yy < MH && map[yy][xx] !== 1 && map[yy][xx] !== 6;
      if (fl(x - 1, y)) R(px, py, 1, 16, '#252b2c');
      if (fl(x + 1, y)) R(px + 15, py, 1, 16, '#252b2c');
      if (fl(x, y - 1)) R(px, py, 16, 1, '#252b2c');
      if (y + 2 < MH && map[y + 1][x] === 1 && map[y + 2][x] !== 1 && map[y + 2][x] !== 6) R(px, py + 15, 16, 1, '#30383a');
    }
    return;
  }
  // pisos
  if (st === 'road' || st === 'street') {
    R(px, py, 16, 16, ((x * 7 + y * 3) % 5) ? '#2b2d2f' : '#2e3032');
    for (let i = 0; i < 10; i++) R(px + ri(0, 15), py + ri(0, 15), 1, 1, Math.random() < .5 ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.05)');
    if (Math.random() < .08) { sg.strokeStyle = 'rgba(0,0,0,.4)'; sg.beginPath(); sg.moveTo(px + ri(0, 15) + .5, py); sg.lineTo(px + ri(0, 15) + .5, py + 16); sg.stroke(); }
    const mid = st === 'road' ? 5 : 31;
    if (y === mid && x % 2 === 0) R(px + 2, py + 7, 10, 2, '#9c8434');
    if (st === 'road' && y === 3) R(px, py + 1, 16, 1, '#bdb8a8');
    if (st === 'road' && y === 7) R(px, py + 14, 16, 1, '#bdb8a8');
    if (Math.random() < .1) { sg.fillStyle = 'rgba(80,100,120,.25)'; sg.beginPath(); sg.ellipse(px + 8, py + 8, rnd(3, 7), rnd(2, 3), 0, 0, 7); sg.fill(); }
  } else if (st === 'walk') {
    R(px, py, 16, 16, '#5d5e59'); R(px, py, 16, 1, '#3d3e3a'); R(px, py, 1, 16, '#4a4b47'); R(px, py + 15, 16, 1, '#2a2b28');
    for (let i = 0; i < 6; i++) R(px + ri(1, 15), py + ri(1, 14), 1, 1, 'rgba(0,0,0,.15)');
  } else if (st === 'dirt') {
    R(px, py, 16, 16, ((x + y) & 1) ? '#3d3427' : '#3a3125');
    for (let i = 0; i < 12; i++) R(px + ri(0, 15), py + ri(0, 15), 1, 1, ['#4a4030', '#2e271c', '#55493a'][ri(0, 2)]);
  } else if (st === 'grass') {
    R(px, py, 16, 16, ((x + y) & 1) ? '#1e2a19' : '#1c2717');
    for (let i = 0; i < 14; i++) R(px + ri(0, 15), py + ri(0, 14), 1, 2, ['#2a3a22', '#33462a', '#172014'][ri(0, 2)]);
  } else if (st === 'bank') {
    R(px, py, 16, 16, '#3e3e38');
    for (let i = 0; i < 14; i++) R(px + ri(0, 15), py + ri(0, 15), ri(1, 2), 1, ['#54544c', '#2d2d28', '#4a4a43'][ri(0, 2)]);
  } else {
    const Fp = FLOOR[st] || FLOOR.corr;
    R(px, py, 16, 16, ((x + y) & 1) ? Fp.a : Fp.b);
    R(px, py, 16, 1, Fp.g); R(px, py, 1, 16, Fp.g);
    R(px + 1, py + 1, 15, 1, 'rgba(255,255,255,.05)'); R(px + 1, py + 1, 1, 15, 'rgba(255,255,255,.035)');
    for (let i = 0; i < 9; i++) R(px + ri(1, 15), py + ri(1, 15), 1, 1, Math.random() < .55 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.035)');
    if (Math.random() < .06) { sg.strokeStyle = 'rgba(0,0,0,.28)'; sg.beginPath(); sg.moveTo(px + ri(2, 14) + .5, py + 1); sg.lineTo(px + ri(2, 14) + .5, py + ri(6, 12)); sg.lineTo(px + ri(2, 14) + .5, py + 15); sg.stroke(); }
  }
}
function renderStatic() {
  R(0, 0, stat.width, stat.height, '#060708');
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) drawTile(x, y);
  // copas das árvores avançando sobre o chão
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (map[y][x] !== 6) continue;
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + ox, ny = y + oy;
      if (nx < 0 || ny < 0 || nx >= MW || ny >= MH || map[ny][nx] === 6 || map[ny][nx] === 1) continue;
      for (let k = 0; k < 2; k++) { sg.fillStyle = ['#0c140e', '#122017'][k]; sg.beginPath(); sg.arc(x * TS + 8 + ox * rnd(6, 10) + rnd(-4, 4), y * TS + 8 + oy * rnd(6, 10) + rnd(-4, 4), rnd(5, 8), 0, 7); sg.fill(); }
      R(x * TS + 8 + ox * 6 + ri(-3, 3), y * TS + 8 + oy * 6 + ri(-3, 3), 1, 1, '#2c4127');
    }
  }
  // margem do rio
  for (let x = 0; x < 62; x++) { if (map[22][x] === 0) R(x * TS, 23 * TS - 2, 16, 2, '#24231e'); if (map[27][x] === 0) R(x * TS, 27 * TS, 16, 2, '#1d1d19'); }
  // sujeira, sangue e destroços nas salas
  for (const r of rooms) {
    const x0 = r.x * TS, y0 = r.y * TS, w = r.w * TS, h = r.h * TS;
    for (let i = 0; i < r.w * r.h / 5; i++) {
      const x = x0 + rnd(0, w), y = y0 + rnd(0, h), rad = rnd(8, 28);
      const gr = sg.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(32,26,18,${rnd(.12, .28)})`); gr.addColorStop(1, 'rgba(32,26,18,0)');
      sg.fillStyle = gr; sg.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < r.w * r.h / 22; i++) splat(x0 + rnd(6, w - 6), y0 + rnd(6, h - 6), rnd(5, 13));
    if (Math.random() < .7) { const sx = x0 + rnd(10, w - 10), sy = y0 + rnd(10, h - 10), ex = sx + rnd(-60, 60), ey = sy + rnd(-30, 30); sg.strokeStyle = 'rgba(60,12,10,.4)'; sg.lineWidth = 4; sg.beginPath(); sg.moveTo(sx, sy); sg.lineTo(ex, ey); sg.stroke(); sg.lineWidth = 1; splat(sx, sy, 9); }
    for (let i = 0; i < r.w * r.h / 7; i++) debris(Math.round(x0 + rnd(4, w - 10)), Math.round(y0 + rnd(4, h - 8)));
  }
  for (let i = 0; i < 260; i++) { const x = ri(2, 61), y = ri(3, 38); if (map[y][x] === 0 && OUTDOOR.has(ftype[y][x]) && ftype[y][x] !== 'wood') outdoorDebris(x * TS + ri(1, 12), y * TS + ri(1, 12)); }
  splat(44 * TS + 8, 31 * TS + 4, 16); splat(41 * TS, 30 * TS, 8); splat(60 * TS, 31 * TS, 10); splat(57 * TS, 29 * TS + 8, 6);
  sg.strokeStyle = 'rgba(60,12,10,.45)'; sg.lineWidth = 3; sg.beginPath(); sg.moveTo(52 * TS, 31 * TS); sg.lineTo(62 * TS, 31 * TS + 4); sg.stroke(); sg.lineWidth = 1;
  // oclusão nas bordas
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (map[y][x] === 1 || map[y][x] === 6 || map[y][x] === 5) continue;
    const px = x * TS, py = y * TS;
    if (y > 0 && map[y - 1][x] === 1) { const gr = sg.createLinearGradient(0, py, 0, py + 7); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = gr; sg.fillRect(px, py, 16, 7); }
    if (x > 0 && map[y][x - 1] === 1) R(px, py, 3, 16, 'rgba(0,0,0,.3)');
    if (x < MW - 1 && map[y][x + 1] === 1) R(px + 13, py, 3, 16, 'rgba(0,0,0,.25)');
  }
  for (const p of props) drawProp(p);
  // decorações nas paredes
  const face = (x, y) => y + 1 < MH && map[y][x] === 1 && map[y + 1][x] !== 1;
  { const px = 73 * TS, py = 26 * TS; R(px, py + 1, 32, 15, '#3a4044'); for (const ox of [2, 17]) { R(px + ox, py + 3, 13, 12, '#8d969a'); R(px + ox, py + 3, 13, 1, '#b5bdc0'); R(px + ox + 12, py + 3, 1, 12, '#5d6568'); } R(px + 14, py + 2, 4, 1, '#222'); }
  for (const [x, y] of [[66, 26], [77, 26], [84, 26], [74, 38], [86, 54], [65, 43]]) if (face(x, y)) { const px = x * TS, py = y * TS; R(px + 2, py + 3, 12, 8, '#3a3328'); R(px + 3, py + 4, 4, 5, '#d9d4c3'); R(px + 8, py + 4, 5, 3, '#cfc7b0'); R(px + 4, py + 5, 2, 1, '#777'); R(px + 9, py + 5, 3, 1, '#8a3a30'); }
  { const px = 76 * TS, py = 38 * TS; R(px + 1, py + 2, 14, 10, '#1f5a3a'); R(px + 2, py + 3, 12, 8, '#d8e4d8'); R(px + 3, py + 4, 4, 3, '#7a8a7a'); R(px + 8, py + 4, 5, 2, '#7a8a7a'); R(px + 3, py + 8, 10, 1, '#c33'); }
  for (let x = 64; x < 86; x++) if (face(x, 43) && x % 3 === 0) { const px = x * TS, py = 43 * TS; R(px + 2, py + 3, 12, 8, '#0d1726'); R(px + 3, py + 4, 10, 2, '#1c2c44'); R(px + 7, py + 3, 1, 8, '#555'); }
  for (let x = 75; x < 85; x++) if (face(x, 59)) { const px = x * TS, py = 59 * TS; for (const ox of [1, 9]) { R(px + ox, py + 2, 6, 8, '#9aa7ac'); R(px + ox, py + 2, 6, 1, '#c2ccd0'); R(px + ox + 2, py + 6, 2, 1, '#4c575b'); } }
  for (let x = 87; x < 98; x++) if (face(x, 59)) { const px = x * TS, py = 59 * TS; for (let i = 0; i < 16; i += 4) R(px + i, py + 12, 2, 3, '#c9a62a'); }
  { const px = 70 * TS, py = 59 * TS; R(px + 2, py + 2, 12, 10, '#3e4440'); R(px + 3, py + 3, 10, 1, '#5a625d'); R(px + 3, py + 5, 10, 2, '#e0c040'); R(px + 5, py + 8, 6, 3, '#1a1d1b'); }
  const sign = (t, x, y, bg = '#1f3b36') => { const w = ptw(t) + 6; R(x * TS, y * TS + 3, w, 9, '#0e1412'); R(x * TS + 1, y * TS + 4, w - 2, 7, bg); ptext(t, x * TS + 3, y * TS + 5, 1, '#dfe6e1', 'left', sg, false); };
  sign('C. CIRÚRGICO', 88, 38); sign('ENFERMARIAS', 64, 38); sign('FORÇA', 64, 54, '#4a3d1d'); sign('NECROTÉRIO', 76, 54); sign('GARAGEM', 89, 54, '#1d4a2a'); sign('ELEVADOR', 75, 25);
  // textos no chão e na barreira
  ptext('PONTE PRINCIPAL INTERDITADA', 22 * TS + 4, 34 * TS + 5, 1, '#e8d8a0', 'left', sg, true);
}
function drawProp(p) {
  const x = p.x * TS, y = p.y * TS, w = p.w * TS, h = p.h * TS;
  if (!['fence', 'hfence', 'signpost', 'lamp', 'tree', 'hsign'].includes(p.t)) R(x + 3, y + 5, w - 2, h - 3, 'rgba(0,0,0,.35)');
  switch (p.t) {
    case 'bed': {
      const x0 = x + 2, y0 = y + 3, bw = w - 4, bh = h - 7;
      R(x0 + 1, y0 + bh - 1, 2, 3, '#1c1e1e'); R(x0 + bw - 3, y0 + bh - 1, 2, 3, '#1c1e1e');
      R(x0, y0, bw, bh, '#8e9695'); R(x0 + 1, y0 + 1, bw - 2, bh - 2, '#646c6b');
      R(x0 + 2, y0 + 2, bw - 4, bh - 5, '#2c4542'); R(x0 + 2, y0 + 2, bw - 4, 1, '#3e5d58');
      for (let i = x0 + 14; i < x0 + bw - 4; i += 8) R(i, y0 + 3, 1, bh - 7, '#253b38');
      R(x0 + 3, y0 + 3, 9, bh - 8, '#4b6a65'); R(x0 + 3, y0 + 3, 9, 1, '#62837c');
      R(x0 - 1, y0 - 2, 2, bh + 2, '#b3bab9'); R(x0 + bw - 1, y0 + 1, 2, bh - 1, '#9aa1a0');
      R(x0 + 2, y0 + bh - 3, bw - 4, 1, '#1d2a28');
      if (Math.random() < .55) splat(x0 + rnd(14, bw - 6), y0 + rnd(5, bh - 6), 4);
      break; }
    case 'gurney': R(x + 2, y + 4, w - 4, 8, '#9aa3a3'); R(x + 3, y + 5, w - 6, 6, '#d5d6cd'); R(x + 3, y + 5, w - 6, 1, '#eeeee6'); splat(x + w / 2, y + 8, 4); R(x + 3, y + 12, 2, 2, '#222'); R(x + w - 5, y + 12, 2, 2, '#222'); break;
    case 'cart': R(x + 2, y + 2, 12, 12, '#8e9897'); R(x + 2, y + 2, 12, 3, '#c1c9c7'); R(x + 3, y + 7, 10, 1, '#5d6665'); R(x + 3, y + 10, 10, 1, '#5d6665'); R(x + 4, y, 2, 3, '#e3e6e8'); R(x + 4, y, 2, 1, '#4d7fc4'); R(x + 8, y + 1, 3, 2, '#dfe1dc'); R(x + 9, y + 1, 1, 2, '#c73a35'); break;
    case 'shelf': R(x, y, w, h - 2, '#3b4244'); R(x, y, w, 3, '#5a6264'); for (let i = 2; i < w - 3; i += 4) R(x + i, y + 5, 3, ri(3, 7), ['#e8e8e0', '#4aa3b8', '#c94c46', '#d8bd5e', '#8fc98f'][ri(0, 4)]); R(x, y + h - 3, w, 1, '#22272a'); break;
    case 'counter': R(x, y, w, h, '#584a38'); R(x, y, w, 5, '#86755c'); R(x, y + h - 3, w, 3, '#3f3528'); if (w > 30) { R(x + 18, y + 1, 10, 4, '#1d1f1e'); R(x + 19, y + 2, 8, 2, '#24402a'); R(x + w - 16, y + 1, 7, 3, '#dfdcd0'); } break;
    case 'desk': R(x, y, w, h - 2, '#3f352b'); R(x, y, w, 4, '#5a4c3c'); for (let i = 0; i < 2; i++) { const mx = x + 6 + i * 20; R(mx, y + 1, 14, 10, '#1b1d1c'); R(mx + 1, y + 2, 12, 8, '#0f2a17'); R(mx + 3, y + 4, 5, 1, '#3cff7a'); R(mx + 3, y + 6, 7, 1, '#2bb05a'); } break;
    case 'locker': for (let i = 0; i < p.w; i++) { const lx = x + i * 16; R(lx + 1, y, 14, 14, '#4e5d66'); R(lx + 1, y, 14, 2, '#6b7c86'); R(lx + 8, y + 2, 1, 12, '#33404a'); R(lx + 3, y + 4, 3, 1, '#25302f'); R(lx + 10, y + 4, 3, 1, '#25302f'); } break;
    case 'optable': R(x + 4, y + 4, w - 8, h - 8, '#6d797b'); R(x + 6, y + 6, w - 12, h - 12, '#a4b1b3'); R(x + 6, y + 6, w - 12, 1, '#c9d4d5'); R(x + 12, y + 10, w - 24, h - 20, '#d5dcda'); splat(x + w / 2, y + h / 2, 10); R(x + w / 2 - 1, y + h - 5, 2, 5, '#4a5254'); break;
    case 'cabinet': R(x, y, w, h - 1, '#7f8b8a'); R(x, y, w, 3, '#aab5b3'); R(x + 2, y + 4, w / 2 - 3, 8, '#2c3a3c'); R(x + w / 2 + 1, y + 4, w / 2 - 3, 8, '#2c3a3c'); R(x + 4, y + 6, 2, 4, '#e8e8e0'); R(x + w / 2 + 4, y + 7, 3, 3, '#c94c46'); break;
    case 'chairs': for (let i = 0; i < p.w; i++) { const cx = x + i * 16; R(cx + 2, y + 1, 12, 5, '#2f4a66'); R(cx + 2, y + 6, 12, 7, '#3d5a7a'); R(cx + 2, y + 6, 12, 1, '#5274a0'); R(cx + 3, y + 13, 2, 2, '#1c1c1c'); R(cx + 11, y + 13, 2, 2, '#1c1c1c'); } if (Math.random() < .6) splat(x + rnd(10, w - 10), y + 9, 4); break;
    case 'plant': R(x + 4, y + 8, 8, 7, '#6a4a32'); R(x + 4, y + 8, 8, 1, '#8a6446'); for (let i = 0; i < 6; i++) R(x + ri(2, 12), y + ri(0, 8), 2, 3, ['#3b4a2a', '#4f5a32', '#5a4a2a'][i % 3]); break;
    case 'autopsy': R(x + 1, y + 3, w - 2, 10, '#7f8c90'); R(x + 2, y + 4, w - 4, 8, '#b7c2c4'); R(x + 4, y + 5, w - 8, 6, '#e2e2d8'); R(x + 3, y + 6, 3, 4, '#d0d0c6'); R(x + 4, y + 13, 2, 2, '#333'); R(x + w - 6, y + 13, 2, 2, '#333'); splat(x + 20, y + 9, 3); break;
    case 'generator': R(x, y, w, h - 2, '#4c512a'); R(x, y, w, 6, '#6a7138'); for (let i = 0; i < w; i += 6) R(x + i, y + h - 6, 6, 4, (i / 6) % 2 ? '#111' : '#d8b830'); R(x + 6, y + 9, 20, 10, '#2a2d22'); R(x + 8, y + 11, 3, 3, '#e33'); break;
    case 'elec': R(x + 1, y, w - 2, h - 2, '#56605e'); R(x + 1, y, w - 2, 3, '#77827f'); for (let i = 0; i < 4; i++) R(x + 5 + i * 6, y + 8, 3, 2, ['#3e3', '#e33', '#ec3', '#3e3'][i]); R(x + 4, y + 14, w - 8, 12, '#2c3332'); break;
    case 'car': case 'car2': case 'carp': case 'carp2': {
      const col = { car: '#55626c', car2: '#6e5a40', carp: '#4a3f3a', carp2: '#3f4a5a' }[p.t];
      const x0 = x + 1, y0 = y + 4, cw = w - 2, ch = h - 8;
      R(x0 + 3, y0 + ch - 1, 6, 3, '#111'); R(x0 + cw - 9, y0 + ch - 1, 6, 3, '#111'); R(x0 + 3, y0 - 2, 6, 3, '#111'); R(x0 + cw - 9, y0 - 2, 6, 3, '#111');
      R(x0, y0, cw, ch, col); R(x0, y0, cw, 2, shade(col, .2)); R(x0, y0 + ch - 2, cw, 2, shade(col, -.3));
      R(x0 + 12, y0 + 2, cw - 22, ch - 4, shade(col, -.25)); R(x0 + 10, y0 + 2, 4, ch - 4, '#16222c'); R(x0 + cw - 12, y0 + 2, 3, ch - 4, '#16222c'); R(x0 + 11, y0 + 3, 1, 3, '#4a6070');
      R(x0 + cw - 2, y0 + 2, 2, 3, '#e8e2c0'); R(x0 + cw - 2, y0 + ch - 5, 2, 3, '#e8e2c0'); R(x0, y0 + 2, 2, 3, '#a82020'); R(x0, y0 + ch - 5, 2, 3, '#a82020');
      if (p.t === 'car2') { R(x0 + 14, y0 + ch, 10, 3, col); R(x0 + 14, y0 + ch + 2, 10, 1, shade(col, -.4)); }
      if (p.t === 'carp' || p.t === 'carp2') { splat(x0 + cw / 2, y0 + ch / 2, 5); R(x0 + cw - 6, y0 + 4, 4, ch - 8, 'rgba(200,220,230,.3)'); }
      break; }
    case 'ambulance': R(x + 1, y + 3, w - 2, h - 6, '#d8d8d0'); R(x + 1, y + 3, w - 2, 2, '#f2f2ea'); R(x + 1, y + 12, w - 2, 3, '#b8302a'); R(x + w - 12, y + 5, 8, 6, '#1a2630'); R(x + 14, y + 2, 10, 2, '#3355aa'); R(x + 18, y + 2, 4, 2, '#c22'); R(x + 3, y + h - 4, 6, 3, '#111'); R(x + w - 10, y + h - 4, 6, 3, '#111'); splat(x + 10, y + h - 2, 5); break;
    case 'ambulanceV': R(x + 2, y + 1, w - 4, h - 2, '#d8d8d0'); R(x + 2, y + 1, 2, h - 2, '#f2f2ea'); R(x + 13, y + 1, 3, h - 2, '#b8302a'); R(x + 5, y + h - 12, w - 10, 7, '#1a2630'); R(x + 6, y + 18, w - 12, 3, '#3355aa'); R(x + 13, y + 18, 3, 3, '#c22'); R(x, y + 6, 3, 6, '#111'); R(x + w - 3, y + 6, 3, 6, '#111'); R(x, y + h - 14, 3, 6, '#111'); R(x + w - 3, y + h - 14, 3, 6, '#111'); break;
    case 'rocks': for (let i = 0; i < 26; i++) { const cx = x + rnd(4, w - 4), cy = y + rnd(2, h - 4), r = rnd(4, 9); sg.fillStyle = ['#4a4842', '#55534c', '#3c3a35', '#3a3226'][ri(0, 3)]; sg.beginPath(); sg.arc(cx, cy, r, 0, 7); sg.fill(); R(cx - r * .4, cy - r * .6, r * .6, 1, 'rgba(255,255,255,.12)'); } for (let i = 0; i < 6; i++) R(x + rnd(0, w), y + rnd(0, h), rnd(6, 14), 2, '#2a2116'); break;
    case 'signpost': R(x + 7, y + 4, 2, 12, '#3a2c1d'); R(x - 4, y + 1, 22, 8, '#5a4428'); R(x - 4, y + 1, 22, 1, '#7a5e3a'); ptext('TRILHA>', x - 3, y + 3, 1, '#e8d8b0', 'left', sg, false); break;
    case 'fence': case 'hfence': R(x, y + 2, 16, 1, '#5a5e60'); R(x, y + 10, 16, 1, '#4a4e50'); for (let i = 0; i < 16; i += 3) { R(x + i, y + 3, 1, 7, 'rgba(140,150,155,.35)'); } R(x, y, 2, 13, '#6a6e70'); R(x, y + 13, 2, 2, 'rgba(0,0,0,.4)');
      if (p.t === 'hfence') { R(x - 2, y + 3, 20, 7, '#e6e4dc'); R(x - 2, y + 3, 20, 1, '#fff'); ptext('HALDEN', x - 1, y + 4, 1, '#b02020', 'left', sg, false); } break;
    case 'barrier': for (let i = 0; i < w; i += 6) R(x + i, y + 6, 6, 4, (i / 6) % 2 ? '#e8e2d8' : '#c22a20'); R(x + 2, y + 10, 2, 8, '#555'); R(x + w - 4, y + 10, 2, 8, '#555'); R(x, y + 4, w, 1, '#222'); break;
    case 'lamp': R(x + 7, y - 8, 2, 22, '#2e3234'); R(x + 4, y - 10, 8, 3, '#45494b'); R(x + 5, y - 8, 6, 1, '#d8c890'); R(x + 5, y + 13, 6, 2, 'rgba(0,0,0,.4)'); break;
    case 'tree': sg.fillStyle = 'rgba(0,0,0,.4)'; sg.beginPath(); sg.ellipse(x + 8, y + 14, 9, 4, 0, 0, 7); sg.fill(); R(x + 7, y + 4, 3, 11, '#3a2c1d'); for (let i = 0; i < 6; i++) { sg.fillStyle = ['#132016', '#1a2b1c', '#203424'][i % 3]; sg.beginPath(); sg.arc(x + 8 + rnd(-6, 6), y - 2 + rnd(-6, 4), rnd(5, 8), 0, 7); sg.fill(); } R(x + 5, y - 6, 2, 1, '#2c4127'); break;
    case 'hsign': R(x + 7, y - 4, 2, 18, '#2e3234'); R(x - 3, y - 14, 22, 12, '#e8e8e2'); R(x + 5, y - 12, 6, 8, '#c22'); R(x + 2, y - 9, 12, 2, '#c22'); break;
  }
}
function drawCorpse(e) {
  const x = Math.round(e.x), y = Math.round(e.y), p = e.pal, flip = Math.random() < .5 ? -1 : 1;
  splat(x, y - 2, 10);
  sg.save(); sg.translate(x, y - 3); sg.scale(flip, 1);
  R(-10, -2, 4, 4, p.hair); R(-9, -1, 3, 2, p.skin);
  R(-6, -3, 9, 6, p.top); R(-6, -3, 9, 1, p.hi); R(-6, 2, 9, 1, p.dk);
  R(3, -2, 6, 2, p.pants); R(3, 1, 6, 2, p.pantsDk); R(9, -2, 2, 2, p.boot); R(9, 1, 2, 2, p.boot);
  R(-4, -6, 2, 3, p.skin); R(-2, 3, 5, 2, p.skin);
  sg.restore();
}
function drawGuard() { // corpo do vigia na guarita
  const x = 83 * TS + 4, y = 30 * TS + 6;
  splat(x + 4, y, 12);
  R(x - 6, y - 2, 4, 4, '#2a2520'); R(x - 2, y - 3, 10, 6, '#2c3a52'); R(x - 2, y - 3, 10, 1, '#3e5070'); R(x + 8, y - 2, 7, 2, '#1e2230'); R(x + 8, y + 1, 7, 2, '#1e2230'); R(x, y + 3, 5, 2, '#c8987a');
}

/* ---------- entrada ---------- */
const keys = {};
const mouse = { x: 0, y: 0, down: false, seen: false };
const sticks = { L: { id: null, ox: 0, oy: 0, mx: 0, my: 0, el: document.getElementById('stickL') }, R: { id: null, ox: 0, oy: 0, mx: 0, my: 0, el: document.getElementById('stickR') } };
function toCanvas(cx, cy) {
  const r = cv.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H);
  return { x: (cx - r.left - (r.width - W * s) / 2) / s, y: (cy - r.top - (r.height - H * s) / 2) / s };
}
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (CB && state === 'play') { combatKey(e.code); return; }
  const m = { KeyE: 'use', Space: 'use', KeyR: 'reload', KeyF: 'light', KeyQ: 'heal', KeyM: 'map', Tab: 'map', Escape: 'pause', KeyP: 'pause', Digit1: 'w0', Digit2: 'w1', KeyX: 'swap', Enter: 'use' };
  if (m[e.code]) act(m[e.code]);
});
addEventListener('keyup', e => { keys[e.code] = false; });
cv.addEventListener('mousemove', e => { const p = toCanvas(e.clientX, e.clientY); mouse.x = p.x; mouse.y = p.y; mouse.seen = true; });
cv.addEventListener('mousedown', e => {
  ensureAudio(); const p = toCanvas(e.clientX, e.clientY); mouse.x = p.x; mouse.y = p.y; mouse.seen = true;
  if (e.button === 0) mouse.down = true;
  if (state !== 'play' || TOUCH) return;
  if (CB) combatClick(e.button);
  else if (e.button === 0) engage('shoot');      // atirar num infectado: entra no modo turno
  else if (e.button === 2) engage('aim');        // mirar num infectado: entra no modo turno
});
addEventListener('mouseup', () => { mouse.down = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', () => { if (state === 'play') { if (CB) swapFree(); else act('swap'); } }, { passive: true });

const touchEl = document.getElementById('touch'), bUse = document.getElementById('bUse');
const STICK_R = 50;
function setStickVis(s, active) {
  s.el.classList.toggle('ghost', !active);
  if (active) { s.el.style.left = s.ox + 'px'; s.el.style.top = s.oy + 'px'; } else { s.el.style.left = ''; s.el.style.top = ''; }
  s.el.firstElementChild.style.transform = `translate(${s.mx * STICK_R}px,${s.my * STICK_R}px)`;
}
touchEl.addEventListener('touchstart', e => {
  if (e.target.closest('.tb')) return;
  e.preventDefault(); ensureAudio();
  for (const t of e.changedTouches) {
    const s = t.clientX < innerWidth / 2 ? sticks.L : sticks.R;
    if (s.id !== null) continue;
    s.id = t.identifier; s.ox = t.clientX; s.oy = t.clientY; s.mx = 0; s.my = 0; s.t0 = performance.now(); s.sx = t.clientX; s.sy = t.clientY; setStickVis(s, true);
  }
}, { passive: false });
touchEl.addEventListener('touchmove', e => {
  e.preventDefault();
  for (const t of e.changedTouches) for (const s of [sticks.L, sticks.R]) {
    if (s.id !== t.identifier) continue;
    let dx = t.clientX - s.ox, dy = t.clientY - s.oy; const m = Math.hypot(dx, dy);
    if (m > STICK_R) { s.ox += dx * (1 - STICK_R / m) * .4; s.oy += dy * (1 - STICK_R / m) * .4; dx = t.clientX - s.ox; dy = t.clientY - s.oy; const m2 = Math.hypot(dx, dy); dx *= STICK_R / m2; dy *= STICK_R / m2; }
    s.mx = dx / STICK_R; s.my = dy / STICK_R; setStickVis(s, true);
  }
}, { passive: false });
const endTouch = e => {
  for (const t of e.changedTouches) for (const s of [sticks.L, sticks.R]) if (s.id === t.identifier) {
    const tap = performance.now() - s.t0 < 350 && Math.hypot(t.clientX - s.sx, t.clientY - s.sy) < 14;
    s.id = null; s.mx = 0; s.my = 0; setStickVis(s, false);
    if (!CB || state !== 'play') continue;
    if (tap) tapSelect(t.clientX, t.clientY);                       // tocar no infectado escolhe o alvo
    else if (s === sticks.L && CB.ghost) confirmGhost();            // soltar o joystick confirma o recuo
  }
};
touchEl.addEventListener('touchend', endTouch); touchEl.addEventListener('touchcancel', endTouch);
const itemsEl = document.getElementById('items');
let itemsT = 0;
function openItems() {
  document.getElementById('bItB').textContent = `CURATIVO ${P.inv.bandage}`; document.getElementById('bItM').textContent = `KIT ${P.inv.medkit}`;
  itemsEl.hidden = false; clearTimeout(itemsT); itemsT = setTimeout(() => { itemsEl.hidden = true; }, 3500);
}
for (const b of document.querySelectorAll('.tb')) {
  if (b.id === 'bHeal') {   // CURA: toque usa; segurar abre os itens
    b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); ensureAudio(); b.classList.add('on'); b._t = setTimeout(() => { b._t = 0; openItems(); }, 450); }, { passive: false });
    b.addEventListener('touchend', e => { e.preventDefault(); b.classList.remove('on'); if (b._t) { clearTimeout(b._t); b._t = 0; act('heal'); } });
    b.addEventListener('click', () => act('heal'));
    continue;
  }
  b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); ensureAudio(); b.classList.add('on'); if (b.closest('#items')) itemsEl.hidden = true; act(b.dataset.act); }, { passive: false });
  b.addEventListener('touchend', e => { e.preventDefault(); b.classList.remove('on'); });
  b.addEventListener('click', () => { if (b.closest('#items')) itemsEl.hidden = true; act(b.dataset.act); });
}
function resetSticks() { for (const s of [sticks.L, sticks.R]) { s.id = null; s.mx = 0; s.my = 0; setStickVis(s, false); } mouse.down = false; }

function act(a) {
  if (a === 'pause') { if (state === 'play') pauseGame(); else if (state === 'pause') resume(); return; }
  if (CB && state === 'play') { combatButton(a); return; }
  if (a === 'map') {
    if (state === 'map') { state = 'play'; return; }
    if (state !== 'play') return;
    if (!F.map) { msg('Você ainda não tem um mapa'); return; }
    state = 'map'; resetSticks(); return;
  }
  if (state !== 'play' || fade > 0) return;
  switch (a) {
    case 'use': doUse(); break;
    case 'reload': startReload(); break;
    case 'light': if (P.hasLight) { P.light = !P.light; sfx('click'); } break;
    case 'heal': heal(); break;
    case 'swap': { const n = P.cur < 0 ? 0 : (P.cur + 1) % 2; if (P.has[n]) selectW(n); else if (P.has[1 - n]) selectW(1 - n); break; }
    case 'w0': if (P.has[0]) selectW(0); break;
    case 'w1': if (P.has[1]) selectW(1); break;
    case 'fire': engage('shoot'); break;
    case 'aim': engage('aim'); break;
    case 'bandage': case 'medkit': heal(a); break;
  }
}

/* ---------- ações ---------- */
function msg(t, c = '#e8e4da') { msgs.push({ t, c, life: 190 }); if (msgs.length > 3) msgs.shift(); }
function hint(desk, touch) { const t = TOUCH ? touch : desk; if (t) hintBox = { text: t, life: 420 }; }
function once(key, fn) { if (!F['h_' + key]) { F['h_' + key] = true; fn(); } }
function selectW(n) { if (P.cur === n) return; P.cur = n; P.rl = 0; P.cd = 16; sfx('reload'); }
function startReload() {
  if (P.rl > 0 || P.cur < 0) return;
  const w = WEAP[P.cur];
  if (P.mag[P.cur] >= w.cap || P.res[P.cur] <= 0) return;
  P.rl = w.rl; sfx('reload');
}
function finishReload() { const w = WEAP[P.cur], n = Math.min(w.cap - P.mag[P.cur], P.res[P.cur]); P.mag[P.cur] += n; P.res[P.cur] -= n; sfx('reloaded'); }
function gunTip() { return { x: P.x + Math.cos(P.a) * 16, y: P.y - 15 + Math.sin(P.a) * 11 }; }
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true; hitstop = 2; sfx('die', e);
  fades.push({ e, life: 40 });                       // decisão 14: o corpo some (sem contagem de abates)
  if (P.grab === e.id) P.grab = null;
  if (e.base >= 0) F['dead' + e.base] = true;
  for (let i = 0; i < 14; i++) parts.push({ x: e.x, y: e.y - 8, vx: rnd(-2, 2), vy: rnd(-2, 1), life: rnd(16, 30), c: '#6a0e0b', s: rnd(1, 2), type: 'blood', gy: e.y + rnd(-3, 3) });
}
function heal(which) {
  if (P.hp >= 100) { msg('Saúde cheia'); return; }
  if (P.inv.bandage > 0 && which !== 'medkit') { P.inv.bandage--; P.hp = Math.min(100, P.hp + 35); sfx('heal'); msg('Curativo +35', '#9f9'); }
  else if (P.inv.medkit > 0) { P.inv.medkit--; P.hp = Math.min(100, P.hp + 75); sfx('heal'); msg('Kit médico +75', '#9f9'); }
  else msg('Nenhum item de cura', '#f88');
}
function noise(x, y, r, show, kind) {
  if (show) rings.push({ x, y: y - 8, r: 6, max: Math.min(r * .3, 60), pl: true });
  if (CB) CB.lastNoise = { x, y };
  for (const e of enemies) {
    if (e.dead || e.passive || e.calm) continue;
    const d = dist(x, y, e.x, e.y);
    if (e.eat) { if (kind === 'shot' && d <= 110) wake(e); continue; }      // agachado: só tiro a até 110 px
    if (d < r * .5 || (d < r && los(x, y, e.x, e.y))) {
      if (CB && kind === 'shot' && e.kind === 'incubacao' && d <= 110) agitate(e, 1);
      if (e.alert <= 0) { if (e.type === 'r') sfx('scream', e); zSound(e); }
      e.alert = Math.max(e.alert, 400); e.goal = null;
    }
  }
}
function zSound(e) { e.sound = 100; rings.push({ x: e.x, y: e.y - e.hy, r: 4, max: 36, z: true }); }
function hurtPlayer(dmg, a) {
  if (P.iframe > 0) return;
  P.hp -= dmg; P.iframe = 36; shake = 7; P.hurtFx = 22;
  moveEnt(P, Math.cos(a) * 9, Math.sin(a) * 9, 5);
  for (let i = 0; i < 8; i++) parts.push({ x: P.x, y: P.y - 12, vx: Math.cos(a + rnd(-1, 1)) * rnd(.5, 2), vy: Math.sin(a + rnd(-1, 1)) * rnd(.5, 2), life: 20, c: '#8a1410', s: 1.5, type: 'blood', gy: P.y });
  sfx('hurt');
  if (P.hp < 50) once('heal', () => hint('Q usa um curativo ou kit médico', 'Toque em CURA para se curar'));
  if (P.hp <= 0) gameOver();
}
function setDoor(d, open) {
  d.open = open;
  for (let y = d.ty; y < d.ty + d.h; y++) for (let x = d.tx; x < d.tx + d.w; x++) lockG[y][x] = open ? 0 : 1;
  computeFlow();
}
const doorBy = l => doors.find(d => d.lock === l);
function spawn(list, alert = 500) { for (const [t, x, y] of list) { const e = mkEnemy(t, x, y); e.alert = alert; e.base = -1; enemies.push(e); zSound(e); } }
function powerOn() {
  saveCheckpoint('Antes da fuga');
  power = true; P.keys.delete('fuse'); F.power = true; whiteFlash = 16; sfx('power'); gateT = GATE_TIME;
  msg('A energia voltou! O portão da garagem está subindo.', '#ff9');
  noise(FUSEBOX.x, FUSEBOX.y, 400, true);
  script.hordeI = 0; script.hordeT = 120;
}
function doUse() {
  if (P.useCd > 0) return; P.useCd = 14;
  const n = nearAct; if (!n) return;
  if (n.kind === 'car') {
    P.hasLight = true; P.light = true; F.car = true; sfx('click'); msg('Lanterna', '#ff9');
    hint('F liga e desliga a lanterna', 'LUZ liga e desliga a lanterna');
    setTimeout(() => { if (state === 'play') msg('Sem sinal no celular.', '#bbb'); }, 1600);
    return;
  }
  if (n.kind === 'fuse') {
    F.boxSeen = true;
    if (P.keys.has('fuse')) powerOn(); else { sfx('error'); msg('O quadro está sem o fusível principal.'); }
    return;
  }
  const d = n.d;
  if (d.lock === 'key') {
    if (P.keys.has('key')) { setDoor(d, true); sfx('door'); P.keys.delete('key'); msg('Sala de Força destrancada', '#9f9'); }
    else { sfx('error'); msg('Trancada. Alguém deve ter a chave.'); F.keySeen = true; }
  } else if (d.lock === 'gate') {
    F.gateSeen = true; sfx('error');
    msg(power ? 'O portão está subindo... aguente!' : 'Portão da garagem travado. Sem energia.');
  } else if (d.lock === 'front') { sfx('error'); msg('Eles estão do outro lado. Não dá para voltar.'); }
}
function take(it) {
  it.got = true;
  switch (it.t) {
    case 'pistol': P.has[0] = true; P.mag[0] = 12; P.res[0] += 18; selectW(0); sfx('key'); msg('Pistola do vigia', '#ff9'); F.pistol = true;
      hint('Clique num infectado para atirar: o tempo trava no modo turno.', 'ATIRAR aparece quando há um infectado à vista'); script.elevT = 140; break;
    case 'shotgun': P.has[1] = true; P.mag[1] = 6; P.res[1] += 12; selectW(1); sfx('key'); msg('Escopeta!', '#ff9'); hint('1 e 2 (ou a roda do mouse) trocam de arma', 'ARMA troca entre pistola e escopeta'); break;
    case 'ammo': P.res[0] += 15; sfx('pick'); msg('Munição de pistola +15'); break;
    case 'shells': P.res[1] += 8; sfx('pick'); msg('Cartuchos +8'); break;
    case 'bandage': P.inv.bandage++; sfx('pick'); msg('Curativo'); if (P.hp < 100) once('heal', () => hint('Q usa um curativo', 'Toque em CURA para se curar')); break;
    case 'medkit': P.inv.medkit++; sfx('pick'); msg('Kit médico'); break;
    case 'key': P.keys.add('key'); sfx('key'); msg('Chave da Sala de Força', '#ff9'); break;
    case 'fuse': P.keys.add('fuse'); sfx('key'); msg('Fusível principal', '#ff9'); fuseAmbush(); break;
    case 'map': F.map = true; sfx('pick'); msg('Planta do hospital', '#ff9'); hint('M abre o mapa', 'MAPA abre a planta do hospital'); break;
    case 'radio': F.radio = true; sfx('radio'); script.radioT = 0; saveCheckpoint('Posto de Enfermagem'); break;
    case 'doc': stats.docs++; sfx('pick'); if (it.doc === 'vigia') F.garageHint = true; if (it.doc === 'forca') F.boxSeen = true; showDoc(it.doc); break;
  }
}
function fuseAmbush() {
  darkPulse = 130; sfx('drawer'); setTimeout(() => sfx('drawer'), 400); setTimeout(() => sfx('scream'), 900);
  shake = 6; spawn(AMBUSH); msg('As gavetas se abriram...', '#f88');
}
function findNear() {
  let best = null, bd = 34;
  for (const d of doors) {
    if (d.open) continue;
    const cx = (d.tx + d.w / 2) * TS, cy = (d.ty + d.h / 2) * TS, dd = dist(P.x, P.y, cx, cy);
    if (dd < bd) { bd = dd; best = { kind: 'door', d, x: cx, y: d.ty * TS + 10 }; }
  }
  if (!power) { const dd = dist(P.x, P.y, FUSEBOX.x, FUSEBOX.y + 8); if (dd < bd) { bd = dd; best = { kind: 'fuse', x: FUSEBOX.x, y: FUSEBOX.y - 20 }; } }
  if (!P.hasLight) { const dd = dist(P.x, P.y, CAR.x, CAR.y); if (dd < 36) best = { kind: 'car', x: CAR.x, y: CAR.y - 22 }; }
  return best;
}
function promptText(n) {
  if (!n) return '';
  if (n.kind === 'car') return 'Abrir o porta-luvas';
  if (n.kind === 'fuse') return P.keys.has('fuse') ? 'Instalar fusível' : 'Quadro de força';
  if (n.d.lock === 'key') return P.keys.has('key') ? 'Destrancar' : 'Trancada';
  if (n.d.lock === 'front') return 'Porta da frente';
  return power ? 'Subindo...' : 'Portão travado';
}
function objective() {
  if (!P.hasLight) return 'Pegue a lanterna no carro';
  if (!bridge.broken) return bridge.armed ? 'CORRA!' : 'Desça pela trilha até a cidade';
  if (!F.inHosp) return 'Procure ajuda no hospital';
  if (!P.has[0]) return 'Procure algo para se defender';
  if (!power) {
    if (P.keys.has('fuse')) return 'Instale o fusível na Sala de Força';
    if (F.boxSeen) return 'Pegue o fusível no Necrotério';
    if (F.keySeen || F.gateSeen) return doorBy('key').open ? 'Religue a energia no quadro da Sala de Força' : (P.keys.has('key') ? 'Abra a Sala de Força' : 'Ache a chave da Sala de Força (Centro Cirúrgico)');
    if (F.radio || F.garageHint) return 'Chegue à garagem das ambulâncias, nos fundos';
    return 'Encontre outra saída do hospital';
  }
  if (gateT > 0) return `Aguente até o portão abrir: ${Math.ceil(gateT / 60)}s`;
  return 'Fuja pela garagem!';
}

/* =========================================================
   COMBATE POR TURNOS (proposta T-001 do AG04; decisões 12, 13 e 14)
   12: sem tempo por rodada · 13: chance em 3 cores, sem número · 14: o derrubado some
   ========================================================= */
const NEAR = 40, MID = 110, FAR = 200, STOP = 22, MIRA = 0;
const TIER = [['FIRME', '#bff0b0'], ['INCERTO', '#ffc24a'], ['DIFÍCIL', '#ff5a48']];
const KIND_TXT = { contato: ['CONTATO', 'Você age primeiro.'], emboscada: ['EMBOSCADA!', 'Eles agem primeiro.'],
  surpresa: ['ATAQUE SURPRESA', 'Você age primeiro. O 1º tiro já vale como Mirar.'] };
const TB_LOG = [];                              // ações executadas (lido pelo teste automático)
const FORCE = { hit: null, quiet: null };       // só para o teste automático (?debug)
const bandOf = d => d <= NEAR ? 0 : d <= MID ? 1 : d <= FAR ? 2 : 3;
const edist = e => dist(P.x, P.y, e.x, e.y);
const byId = id => enemies.find(e => e.id === id && !e.dead);
const roll = (p, key) => FORCE[key] !== null ? FORCE[key] : Math.random() < p;

/* luz: "no escuro" = fora do cone da lanterna e de qualquer luz do cenário */
function sceneLit(x, y) {
  for (const L of lights) {
    if ((L.need && !power) || L.blink || (darkPulse > 0 && L.col !== 'red')) continue;
    if (dist(L.x, L.y, x, y) < L.r * .6 && los(L.x, L.y, x, y - 4)) return true;
  }
  return false;
}
function coneLit(x, y) {
  if (!P.light) return false;
  const d = dist(P.x, P.y - 6, x, y); if (d > 215) return false;
  if (d > 14 && Math.abs(angDiff(P.a, Math.atan2(y - (P.y - 6), x - P.x))) > .42) return false;
  return los(P.x, P.y - 6, x, y);
}
const isLitE = e => coneLit(e.x, e.y - 8) || sceneLit(e.x, e.y) || (flashes.length > 0 && edist(e) < 120);
const playerLit = () => P.light || sceneLit(P.x, P.y);

/* quem pode ser alvo, quem está na luta */
const targetable = e => !e.dead && !e.passive && !e.calm && !e.vulto && !e.bridgeChaser && edist(e) <= FAR && los(P.x, P.y - 4, e.x, e.y - 4);
const targetList = () => enemies.filter(targetable).sort((a, b) => edist(a) - edist(b));
const acting = () => enemies.filter(e => e.inCB && !e.dead && !e.calm && e.alert > 0);
const canJoin = e => !e.dead && !e.passive && !e.calm && !e.vulto && !e.bridgeChaser && !e.eat && e.alert > 0;
function join(e) { e.inCB = true; e.alert = 9999; e.goal = null; }
function curTarget() { if (!CB) return null; const e = byId(CB.target); return e && targetable(e) ? e : null; }
function fixTarget() {
  if (curTarget()) return;
  const L = targetList(), a = L.find(e => e.inCB && e.alert > 0);
  CB.target = a ? a.id : L.length ? L[0].id : -1;
}
const grabber = () => P.grab != null ? byId(P.grab) : null;
const nearOnes = () => acting().filter(e => edist(e) <= NEAR);
function shoveTarget() {
  const gb = grabber(); if (gb) return gb;
  const t = curTarget(); if (t && edist(t) <= NEAR) return t;
  return targetList().find(e => edist(e) <= NEAR) || null;
}
function talkTarget() {
  const ok = e => e && e.kind === 'incubacao' && e.inCB && !e.calm && !e.shotByP && targetable(e);
  const t = curTarget(); if (ok(t)) return t;
  return acting().find(ok) || null;
}
/* acerto = base da faixa + 20 (Mirou) + 5 × Mira − 25 (alvo no escuro) − 15 (vida < 35), entre 5 e 95 */
function hitChance(e) {
  const b = bandOf(edist(e)); if (b > 2) return 0;
  let c = [85, 65, 40][b] + (CB && CB.aim ? 20 : 0) + 5 * MIRA;
  if (!isLitE(e)) c -= 25;
  if (P.hp < 35) c -= 15;
  return clamp(c, 5, 95);
}
const tierOf = c => c >= 70 ? 0 : c >= 40 ? 1 : 2;
function faceTo(e) { P.a = Math.atan2(e.y - 9 - (P.y - 10), e.x - P.x); }
function floatText(o, t, c = '#e8e4da') { floats.push({ x: o.x, y: o.y - 34, t, c, life: 80 }); }
function agitate(e, n) {
  if (!e || e.kind !== 'incubacao' || e.calm) return;
  e.agit = clamp(e.agit + n, 0, 3);
  if (n > 0) floatText(e, 'AGITADO', '#ff9a7a');
}
function calmDown(e) {
  e.calm = true; e.inCB = false; e.alert = 0; e.goal = null; e.sit = true;
  floatText(e, 'SENTOU', '#9fd3ff'); msg('Ele se acalmou e sentou no chão.', '#9fd3ff');
}
function wake(e) {   // agachado acorda: tiro a até 110 px, lanterna nele ou jogador a Perto
  if (!e.eat) return;
  e.eat = false; e.alert = Math.max(e.alert, 600); sfx('scream', e); zSound(e);
  if (CB) { join(e); if (bandOf(edist(e)) === 1) e.pounce = true; floatText(e, 'ACORDOU', '#ff7a6a'); msg('O agachado acordou!', '#f88'); }
}
function rayEnd(x, y, a, max) {
  const c = Math.cos(a), s = Math.sin(a); let d = 6;
  while (d < max) { d += 3; if (lightBlock(x + c * d, y + s * d + 8)) break; }
  return { x: x + c * d, y: y + s * d };
}
function pushAway(e, px) {
  const a = Math.atan2(e.y - P.y, e.x - P.x), n = Math.ceil(px / 2), ox = e.x, oy = e.y;
  for (let i = 0; i < n; i++) moveEnt(e, Math.cos(a) * px / n, Math.sin(a) * px / n, e.r);
  e.ox += ox - e.x; e.oy += oy - e.y;
}
function hurtCB(n, src) {
  P.hp -= n; P.hurtFx = 24; shake = Math.max(shake, 6); sfx('hurt');
  const a = src ? Math.atan2(P.y - src.y, P.x - src.x) : 0;
  for (let i = 0; i < 8; i++) parts.push({ x: P.x, y: P.y - 12, vx: Math.cos(a + rnd(-1, 1)) * rnd(.5, 2), vy: Math.sin(a + rnd(-1, 1)) * rnd(.5, 2), life: 20, c: '#8a1410', s: 1.5, type: 'blood', gy: P.y });
  if (CB && CB.aim) { CB.aim = false; floatText(P, 'PERDEU A MIRA', '#bbb'); }
  if (P.hp <= 0) { P.hp = 0; gameOver(); }
}

/* ---------- início e fim do encontro ---------- */
function checkTrigger(e, d) {   // tempo real: infectado alerta com visão a até 110 px (ou a Perto)
  if (CB || P.flee > 0 || fade > 60 || state !== 'play' || e.eat || e.vulto || e.calm || e.alert <= 0) return;
  if (d > MID || (d > NEAR && !e.los)) return;
  startCombat(P.running || !playerLit() || !isLitE(e) ? 'emboscada' : 'contato', e);
}
function pickEngageTarget() {
  const L = targetList(); if (!L.length) return null;
  if (!TOUCH && mouse.seen) {
    const wx = mouse.x + cam.rx, wy = mouse.y + cam.ry; let best = null, bd = 30;
    for (const e of L) { const d = dist(wx, wy, e.x, e.y - 10); if (d < bd) { bd = d; best = e; } }
    if (best) return best;
  }
  let best = null, bd = .5;
  for (const e of L) { const df = Math.abs(angDiff(P.a, Math.atan2(e.y - 9 - (P.y - 10), e.x - P.x))); if (df < bd) { bd = df; best = e; } }
  return best || (TOUCH ? L[0] : null);
}
function engage(mode) {   // jogador atira ou mira num infectado durante a exploração
  if (CB || state !== 'play' || fade > 0) return;
  if (P.cur < 0) { if (mode === 'shoot') msg('Você está desarmado.', '#bbb'); return; }
  const t = pickEngageTarget();
  if (!t) { if (mode === 'shoot') msg('Nenhum infectado na mira.', '#bbb'); return; }
  startCombat(t.alert > 0 && !t.eat ? 'contato' : 'surpresa', t);
  if (mode === 'shoot' && CB && CB.phase === 'player') { CB.target = t.id; doAction('shoot'); }
}
function startCombat(kind, focus) {
  if (CB || state !== 'play') return;
  P.moving = false; P.anim = 0; P.rl = 0; P.flee = 0; resetSticks();
  CB = { round: kind === 'emboscada' ? 0 : 1, kind, phase: 'player', t: 0, fol: clamp(Math.ceil((P.st - 5) / 25), 0, 4),
    aim: kind === 'surpresa', target: focus ? focus.id : -1, ghost: null, lmode: false, spent: false, ambush: kind === 'emboscada',
    lastNoise: null, title: 150, queue: [], qt: [], qi: 0, tEnd: 0, walk: null, noFol: 0 };
  for (const e of enemies) if (canJoin(e) && edist(e) <= FAR) join(e);
  if (focus) focus.inCB = true;
  computeFlow(); sfx('heart'); shake = Math.max(shake, 3);
  TB_LOG.push('inicio:' + kind);
  once('cbHelp', () => hint('Turno: clique atira · botão direito mira · E empurra · WASD recua', 'Turno: toque no infectado para escolher o alvo'));
  if (CB.ambush) beginEnemyPhase(); else beginPlayerPhase();
}
function endCombat(fled) {
  for (const e of enemies) { if (e.inCB) { e.inCB = false; if (e.alert > 0) e.alert = 600; } e.pounce = false; e.stunR = 0; }
  P.grab = null; P.moving = false;
  if (!fled) { P.st = CB.fol * 25; P.tired = P.st <= 0; msg('Silêncio.', '#aaa'); }
  TB_LOG.push('fim:' + (fled ? 'fuga' : 'calma'));
  CB = null; updateTouchUI();
}

/* ---------- rodada: jogador ---------- */
function beginPlayerPhase() {
  CB.phase = 'player'; CB.spent = false; CB.ghost = null; CB.lmode = false;
  fixTarget(); updateTouchUI();
}
function avail(a) {
  if (!CB || CB.phase !== 'player') return false;
  const t = curTarget();
  switch (a) {
    case 'shoot': return P.cur >= 0 && !!t;
    case 'aim': return P.cur >= 0 && !!t && !CB.aim;
    case 'reload': return P.cur >= 0 && P.mag[P.cur] < WEAP[P.cur].cap && P.res[P.cur] > 0;
    case 'shove': return CB.fol >= 1 && !!shoveTarget();
    case 'talk': return !!talkTarget();
    case 'use': return avail('talk') || avail('shove');
    case 'retreat': return CB.fol >= 1;
    case 'heal': return P.hp < 100 && P.inv.bandage + P.inv.medkit > 0;
    case 'bandage': return P.hp < 100 && P.inv.bandage > 0;
    case 'medkit': return P.hp < 100 && P.inv.medkit > 0;
    case 'light': return P.hasLight;
    case 'quiet': return !playerLit() && nearOnes().length === 0 && acting().length > 0;
    case 'flee': return CB.fol >= 1 && nearOnes().length === 0;
  }
  return false;
}
const WHY = { shoot: 'Sem alvo à vista.', aim: 'Sem alvo, ou já está mirando.', reload: 'Nada para recarregar.', shove: 'Ninguém a Perto, ou sem fôlego.',
  talk: 'Ninguém para ouvir.', use: 'Ninguém a Perto, ou sem fôlego.', retreat: 'Sem fôlego para recuar.', heal: 'Sem cura, ou vida cheia.',
  bandage: 'Sem curativo.', medkit: 'Sem kit médico.', light: 'Sem lanterna.', quiet: 'Só no escuro e sem ninguém a Perto.', flee: 'Precisa de fôlego e de ninguém a Perto.' };
const ghostMoved = () => !!(CB && CB.ghost && dist(CB.ghost.x, CB.ghost.y, P.x, P.y) >= 4);
function doAction(a, arg) {
  if (!CB || CB.phase !== 'player' || state !== 'play') return false;
  if (!avail(a) || (a === 'retreat' && !ghostMoved())) { sfx('error'); if (WHY[a]) msg(WHY[a], '#bbb'); return false; }
  if (a === 'use') a = avail('talk') ? 'talk' : 'shove';
  if (a === 'heal') a = P.inv.bandage > 0 ? 'bandage' : 'medkit';
  const gb = grabber();
  if (gb && !((a === 'shove' && shoveTarget() === gb) || (a === 'shoot' && curTarget() === gb))) {
    floatText(P, 'O AGARRÃO APERTA', '#ff7a6a'); hurtCB(10, gb);          // agarrado: outra escolha leva +10
    if (state !== 'play') return true;
  }
  let dur = 22;
  if (a !== 'retreat') CB.ghost = null;
  CB.lmode = false;
  switch (a) {
    case 'shoot': actShoot(curTarget()); break;
    case 'aim': { const t = curTarget(); faceTo(t); CB.aim = true; agitate(t, 1); sfx('click'); floatText(P, 'MIRANDO', '#e8e4da'); break; }
    case 'reload': actReload(); break;
    case 'shove': actShove(shoveTarget()); break;
    case 'talk': actTalk(talkTarget()); break;
    case 'retreat': CB.fol--; CB.spent = true; CB.walk = { x: CB.ghost.x, y: CB.ghost.y, gx: P.x, gy: P.y }; CB.ghost = null; dur = 16; break;
    case 'bandage': case 'medkit': heal(a); break;
    case 'light': actLight(arg); break;
    case 'quiet': actQuiet(); break;
    case 'flee': TB_LOG.push(a); actFlee(); return true;
  }
  TB_LOG.push(a);
  if (!CB) return true;
  CB.phase = 'resolve'; CB.t = dur;
  updateTouchUI();
  return true;
}
function actShoot(t) {
  const w = WEAP[P.cur], b = bandOf(edist(t));
  faceTo(t);
  if (P.mag[P.cur] <= 0) { sfx('dry'); floatText(P, 'CLIQUE SECO', '#ff7a6a'); msg('Clique seco: arma vazia. A rodada foi perdida.', '#f88'); return; }
  P.mag[P.cur]--;
  const hit = roll(hitChance(t) / 100, 'hit');
  CB.aim = false; t.shotByP = true;
  const tip = gunTip(); flashes.push({ x: tip.x, y: tip.y, life: 5 }); shake = Math.max(shake, w.kick * .9 + 1.5); hitstop = 2;
  sfx(w.id);
  for (let i = 0; i < 4; i++) parts.push({ x: tip.x, y: tip.y, vx: Math.cos(P.a) * rnd(.3, 1) + rnd(-.3, .3), vy: Math.sin(P.a) * rnd(.3, 1) - rnd(.1, .4), life: 24, c: 'rgba(200,200,190,.35)', s: 2, type: 'smoke' });
  parts.push({ x: P.x, y: P.y - 12, vx: Math.cos(P.a + 1.57) * rnd(.8, 1.5), vy: -rnd(1, 1.8), life: 36, c: w.id === 'shotgun' ? '#b83a2a' : '#d6b048', s: 1, type: 'casing', gy: P.y + rnd(-2, 3) });
  const tx = t.x, ty = t.y - t.hy, a0 = Math.atan2(ty - (P.y - 10), tx - P.x);
  for (let i = 0; i < (w.id === 'shotgun' ? 5 : 1); i++) {
    const a = a0 + (hit && i === 0 ? 0 : (i ? rnd(-.18, .18) : rnd(.07, .16) * (Math.random() < .5 ? -1 : 1)));
    const end = hit && i === 0 ? { x: tx, y: ty } : rayEnd(P.x, P.y - 10, a, 230);
    tracers.push({ x1: P.x + Math.cos(a) * 10, y1: P.y - 14 + Math.sin(a) * 7, x2: end.x, y2: end.y, life: 4 });
  }
  noise(P.x, P.y, w.tb.noise, true, 'shot');
  if (!hit) { floatText(t, 'ERROU', '#bbb'); return; }
  const dmg = w.tb.dmg[b];
  if (dmg <= 0) { floatText(t, 'LONGE DEMAIS', '#bbb'); return; }
  t.hp -= dmg; t.hit = 6;
  if (t.eat) wake(t);
  for (let i = 0; i < 9; i++) parts.push({ x: tx, y: ty, vx: Math.cos(a0 + rnd(-.7, .7)) * rnd(.5, 2.6), vy: Math.sin(a0 + rnd(-.7, .7)) * rnd(.5, 2.6), life: rnd(14, 26), c: '#7a0f0c', s: rnd(1, 2), type: 'blood', gy: t.y });
  sfx('hit', t);
  if (t.hp <= 0) { killEnemy(t); msg('Ele caiu e não se mexe mais.', '#ccc'); }
  else pushAway(t, w.tb.push);
}
function actReload() {
  const w = WEAP[P.cur], n = Math.min(w.cap - P.mag[P.cur], P.res[P.cur], w.tb.reload);
  P.mag[P.cur] += n; P.res[P.cur] -= n; sfx('reload'); setTimeout(() => sfx('reloaded'), 200);
  floatText(P, `+${n} ${w.id === 'shotgun' ? 'CARTUCHOS' : 'BALAS'}`);
}
function actShove(t) {
  CB.fol--; CB.spent = true; faceTo(t);
  pushAway(t, 56);
  t.stunR = t.kind === 'corredor' ? 2 : 1; t.hit = 4;
  if (P.grab === t.id) { P.grab = null; msg('Você se solta!', '#9f9'); }
  sfx('swing'); sfx('hit', t); shake = Math.max(shake, 4); hitstop = 3;
  parts.push({ x: P.x, y: P.y, vx: 0, vy: 0, life: 7, c: 'rgba(255,255,255,.55)', s: 1, type: 'swipe' });
  noise(P.x, P.y, 40, false, 'shove');
  floatText(t, 'ATORDOADO', '#ffd27a');
}
function actTalk(t) {
  agitate(t, -1); noise(P.x, P.y, 30, false, 'talk');
  floatText(P, 'CALMA... EU NÃO VOU TE MACHUCAR.', '#9fd3ff');
  if (t.agit <= 0) calmDown(t);
}
function actLight(arg) {
  sfx('click');
  if (arg && arg.point) {
    const t = arg.point; P.light = true; faceTo(t);
    floatText(t, 'NA LUZ', '#fff3c8'); agitate(t, 1); if (t.eat) wake(t);
  } else { P.light = !P.light; msg(P.light ? 'Lanterna ligada.' : 'Lanterna desligada.', '#ddd'); }
}
function actQuiet() {
  const L = acting(); let lost = 0;
  for (const e of L) {
    const b = bandOf(edist(e)), p = b === 1 ? .5 : b >= 2 ? .8 : 0;
    if (roll(p, 'quiet')) { e.inCB = false; e.alert = 0; e.goal = CB.lastNoise ? { x: CB.lastNoise.x, y: CB.lastNoise.y, t: 600 } : null; floatText(e, '?', '#9fd3ff'); lost++; }
    else floatText(e, '!', '#ff7a6a');
  }
  msg(lost ? (lost === L.length ? 'Eles perderam o seu rastro.' : 'Alguém perdeu o seu rastro.') : 'Eles ainda sentem você.', lost ? '#9fd3ff' : '#f88');
}
function actFlee() {
  const f = CB.fol;
  noise(P.x, P.y, 85, false, 'flee');
  P.flee = 40 + 25 * f; P.st = 0; P.tired = true;   // gasta todo o fôlego: corrida curta, proporcional ao que sobrava
  msg('CORRA!', '#ffd27a');
  endCombat(true);
}
function updateGhost() {   // Recuar: o jogador arrasta um "fantasma" até 48 px (paredes e móveis contam)
  let mx = 0, my = 0, direct = false;
  if (keys.KeyW || keys.ArrowUp) my -= 1; if (keys.KeyS || keys.ArrowDown) my += 1;
  if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
  if (sticks.L.id !== null && Math.hypot(sticks.L.mx, sticks.L.my) > .15) { mx = sticks.L.mx; my = sticks.L.my; direct = true; }
  if (!mx && !my) return;
  if (CB.fol < 1) { if (frame - CB.noFol > 90) { CB.noFol = frame; msg(WHY.retreat, '#bbb'); } return; }
  if (!CB.ghost) CB.ghost = { x: P.x, y: P.y };
  let gx = direct ? P.x + mx * 48 : CB.ghost.x + mx * 1.6, gy = direct ? P.y + my * 48 : CB.ghost.y + my * 1.6;
  const d = dist(P.x, P.y, gx, gy); if (d > 48) { gx = P.x + (gx - P.x) * 48 / d; gy = P.y + (gy - P.y) * 48 / d; }
  const o = { x: P.x, y: P.y }, n = Math.max(1, Math.ceil(dist(P.x, P.y, gx, gy) / 2));
  for (let i = 0; i < n; i++) moveEnt(o, (gx - P.x) / n, (gy - P.y) / n, 5);
  CB.ghost = o;
}
function confirmGhost() { if (CB && CB.phase === 'player' && ghostMoved()) doAction('retreat'); }

/* ---------- rodada: infectados (agem juntos, do mais próximo ao mais distante, em até 0,6 s) ---------- */
function beginEnemyPhase() {
  CB.phase = 'enemies'; CB.t = 0; CB.walk = null; P.moving = false;
  computeFlow();
  for (const e of enemies) if (e.eat && !e.dead && edist(e) <= NEAR) wake(e);
  const L = acting().sort((a, b) => edist(a) - edist(b)), st = L.length > 1 ? Math.min(8, 26 / (L.length - 1)) : 0;
  CB.queue = L.map(e => e.id); CB.qt = L.map((e, i) => 4 + Math.round(i * st)); CB.qi = 0;
  CB.tEnd = Math.max(36, (CB.qt[CB.qt.length - 1] || 0) + 18);
  moveReinforcements();
  updateTouchUI();
}
function advance(e, px, stop = STOP) {
  let left = px, guard = 300;
  while (left > .1 && guard-- > 0) {
    if (edist(e) <= stop) break;
    let tx = P.x, ty = P.y;
    if (!los(e.x, e.y - 4, P.x, P.y - 4)) { const n = flowStep(e); if (!n) break; tx = n.x; ty = n.y; }
    const a = Math.atan2(ty - e.y, tx - e.x), s = Math.min(2, left), bx = e.x, by = e.y;
    moveEnt(e, Math.cos(a) * s, Math.sin(a) * s, e.r);
    if (Math.hypot(e.x - bx, e.y - by) < .05) break;
    left -= s; e.face = a;
  }
  e.anim += (px - left) * .06;
}
function leapBack(e, px) {
  const a = Math.atan2(e.y - P.y, e.x - P.x), n = Math.ceil(px / 2);
  for (let i = 0; i < n; i++) moveEnt(e, Math.cos(a) * px / n, Math.sin(a) * px / n, e.r);
  floatText(e, 'SALTA', '#ffd27a');
}
function attack(e, dmg) {
  e.face = Math.atan2(P.y - e.y, P.x - e.x);
  e.ox += Math.cos(e.face) * 7; e.oy += Math.sin(e.face) * 7;   // bote
  sfx('swing');
  hurtCB(dmg, e);
  if (state === 'play' && e.kind === 'comum' && P.grab == null) { P.grab = e.id; floatText(P, 'AGARRADO!', '#ff5a48'); msg('Ele te agarrou! Empurre ou atire nele.', '#f88'); }
}
function enemyAct(e) {
  const c = CTYPE[e.kind], d0 = edist(e), ox = e.x, oy = e.y;
  e.face = Math.atan2(P.y - e.y, P.x - e.x);
  if (e.stunR > 0) { e.stunR--; floatText(e, '...', '#aaa'); return; }
  if (Math.random() < .4) sfx('groan', e);
  switch (e.kind) {
    case 'corredor':   // grita → corre → ataca → salta 60 px para trás → corre
      if (!e.screamed) { e.screamed = true; sfx('scream', e); zSound(e); rings.push({ x: e.x, y: e.y - e.hy, r: 4, max: FAR, pl: true }); noise(e.x, e.y, FAR, false, 'scream'); floatText(e, 'GRITO', '#ff9a7a'); break; }
      if (e.leap) { e.leap = false; leapBack(e, 60); break; }
      if (d0 <= NEAR) { attack(e, c.dmg); e.leap = true; break; }
      advance(e, c.passo);
      if (CB.ambush && edist(e) <= NEAR) { attack(e, c.dmg); e.leap = true; }
      break;
    case 'incubacao':  // agitação 3: ataca toda rodada · 1–2: alterna treme/fala e avança/ataca · 0: acalmado
      if (e.agit <= 0) { calmDown(e); break; }
      if (e.agit >= 3 || e.alt) {
        if (d0 <= NEAR) attack(e, c.dmg);
        else { advance(e, c.passo); if ((e.agit >= 3 || CB.ambush) && edist(e) <= NEAR) attack(e, c.dmg); }
      } else floatText(e, ['ME AJUDA...', 'TÁ DOENDO...', 'FICA LONGE!'][ri(0, 2)], '#d8c8b8');
      e.alt = !e.alt;
      break;
    default: {         // comum (agarra) e agachado (1º bote 20)
      const dm = () => e.kind === 'agachado' && !e.bit ? (e.bit = true, c.first) : c.dmg;
      if (e.pounce) { e.pounce = false; floatText(e, 'BOTE!', '#ff5a48'); advance(e, MID); if (edist(e) <= NEAR) attack(e, dm()); break; }
      if (d0 <= NEAR) { attack(e, dm()); break; }
      advance(e, c.passo);
      if (CB.ambush && edist(e) <= NEAR) attack(e, dm());
    }
  }
  e.ox += ox - e.x; e.oy += oy - e.y;
}
function predictIntent(e) {   // ícone de intenção (só aparece em infectado iluminado)
  if (e.stunR > 0) return 'hesitate';
  const near = edist(e) <= NEAR;
  if (e.kind === 'corredor') return !e.screamed || e.leap ? 'hesitate' : near ? 'attack' : 'advance';
  if (e.kind === 'incubacao') return e.agit <= 0 || !(e.agit >= 3 || e.alt) ? 'hesitate' : near ? 'attack' : 'advance';
  return e.pounce || near ? 'attack' : 'advance';
}
function moveReinforcements() {   // barulho trouxe outros: andam no ritmo deles até a luta
  for (const e of enemies) {
    if (e.inCB || !canJoin(e) || edist(e) <= FAR) continue;
    const fd = flowD[Math.floor(e.y / TS) * MW + Math.floor(e.x / TS)];
    if (fd < 0 && !los(e.x, e.y - 4, P.x, P.y - 4)) continue;
    const ox = e.x, oy = e.y; advance(e, CTYPE[e.kind].passo);
    e.ox += ox - e.x; e.oy += oy - e.y;
  }
}
function separate() {
  const L = enemies.filter(e => !e.dead && !e.passive && edist(e) < 260);
  for (let k = 0; k < 3; k++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy), md = a.r + b.r + 2;
    if (dd > 0 && dd < md) { const p = (md - dd) / 2 / dd; moveEnt(a, -dx * p, -dy * p, a.r); moveEnt(b, dx * p, dy * p, b.r); }
  }
}
function scriptRound() {   // decisão 12: sem relógio na rodada; o portão anda 1,5 s por rodada
  if (gateT <= 0) return;
  const d = doorBy('gate');
  gateT = Math.max(0, gateT - 90); d.prog = 1 - gateT / GATE_TIME; sfx('alarm');
  script.hordeT -= 90;
  while (script.hordeT <= 0 && script.hordeI < HORDE.length) {
    const [t, x, y] = HORDE[script.hordeI++]; script.hordeT += 230;
    if (dist(P.x, P.y, x * TS, y * TS) > 120) spawn([[t, x, y]], 9999);
  }
  if (gateT === 0) { setDoor(d, true); sfx('door'); msg('O PORTÃO ABRIU! FUJA!', '#9f9'); }
}
function endEnemyPhase() {
  separate();
  for (const e of enemies) if (!e.inCB && canJoin(e) && edist(e) <= FAR) { join(e); floatText(e, 'CHEGOU', '#ff9a7a'); }
  const pre = CB.round === 0;
  CB.ambush = false;
  if (!CB.spent && !pre) CB.fol = Math.min(4, CB.fol + 1);   // fôlego: +1 por rodada sem gastar
  scriptRound();
  enemies = enemies.filter(e => !e.dead);
  if (!acting().some(e => edist(e) <= FAR)) { endCombat(false); return; }   // ninguém alerta a até 200 px
  CB.round++;
  beginPlayerPhase();
}
function updateCombat() {
  if (P.iframe > 0) P.iframe--;
  enemies = enemies.filter(e => !e.dead);
  for (const e of enemies) {   // o mundo não para: gemidos e ondas continuam entre as rodadas
    if (e.passive) continue;
    if (e.hit > 0) e.hit--; if (e.sound > 0) e.sound--;
    if ((frame + e.id) % 8 === 0) e.lit = edist(e) < 280 && isLitE(e);
    if (--e.snd <= 0) { e.snd = e.inCB ? ri(60, 130) : ri(160, 380); if (edist(e) < 300) { zSound(e); if (Math.random() < .6) sfx('groan', e); } }
    if (e.eat || e.sit) e.anim += .03;
  }
  if (CB.title > 0) CB.title--;
  if (CB.phase === 'player') {
    updateGhost();
    if (!TOUCH && mouse.seen) { const h = hoverEnemy(); if (h) CB.target = h.id; }
    fixTarget();
  } else if (CB.phase === 'resolve') {
    if (CB.walk) { const w = CB.walk, r = Math.max(1, CB.t); moveEnt(P, (w.x - P.x) / r, (w.y - P.y) / r, 5); P.moving = true; P.anim += .12; }
    if (--CB.t <= 0) {
      if (CB.walk) { const gb = grabber(); if (gb) moveEnt(gb, P.x - CB.walk.gx, P.y - CB.walk.gy, gb.r); P.moving = false; P.anim = 0; }
      beginEnemyPhase();
    }
  } else if (CB.phase === 'enemies') {
    CB.t++;
    while (CB && CB.qi < CB.queue.length && CB.t >= CB.qt[CB.qi]) {
      const e = byId(CB.queue[CB.qi++]);
      if (e && e.inCB && !e.calm && e.alert > 0) enemyAct(e);
      if (state !== 'play') return;
    }
    if (CB && CB.t >= CB.tEnd) endEnemyPhase();
  }
}

/* ---------- entrada no turno ---------- */
function hoverEnemy() {
  const wx = mouse.x + cam.rx, wy = mouse.y + cam.ry; let best = null, bd = 14;
  for (const e of enemies) { if (!targetable(e)) continue; const d = dist(wx, wy, e.x + e.ox, e.y - 10 + e.oy); if (d < bd) { bd = d; best = e; } }
  return best;
}
function combatKey(code) {
  if (code === 'Escape' || code === 'KeyP') { if (CB.ghost || CB.lmode) { CB.ghost = null; CB.lmode = false; } else act('pause'); return; }
  if (CB.phase !== 'player') return;
  const m = { KeyR: 'reload', KeyQ: 'heal', Digit1: 'bandage', Digit2: 'medkit', KeyC: 'quiet', ShiftLeft: 'flee', ShiftRight: 'flee', KeyE: 'use', Space: 'use' };
  if (code === 'Tab') cycleTarget();
  else if (code === 'Enter' || code === 'NumpadEnter') confirmGhost();
  else if (code === 'KeyF') lightKey();
  else if (code === 'KeyX') swapFree();
  else if (code === 'Digit3') msg('Sinalizador: só a partir do Ato II.', '#bbb');
  else if (m[code]) doAction(m[code]);
}
function combatClick(btn) {
  if (CB.phase !== 'player') return;
  const h = hoverEnemy(); if (h) CB.target = h.id;
  if (btn === 2) { doAction('aim'); return; }
  if (btn !== 0) return;
  if (ghostMoved()) { confirmGhost(); return; }
  if (CB.lmode) { if (h) doAction('light', { point: h }); else msg('Clique num infectado para apontar a luz.', '#bbb'); return; }
  doAction('shoot');
}
function combatButton(a) {
  if (a === 'light') { lightKey(); return; }
  if (a === 'swap') { swapFree(); return; }
  const m = { fire: 'shoot', aim: 'aim', use: 'use', reload: 'reload', heal: 'heal', quiet: 'quiet', flee: 'flee', bandage: 'bandage', medkit: 'medkit' };
  if (m[a]) doAction(m[a]);
}
function lightKey() {
  if (!CB || CB.phase !== 'player') return;
  if (!P.hasLight) { sfx('error'); return; }
  if (!CB.lmode) { CB.lmode = true; msg(TOUCH ? 'LUZ: toque num infectado para apontar · LUZ de novo liga/desliga' : 'LUZ: clique num infectado para apontar · F de novo liga/desliga', '#fff3c8'); updateTouchUI(); return; }
  doAction('light');
}
function swapFree() {   // trocar de arma não gasta a rodada (a proposta não fala disso)
  if (!CB || CB.phase !== 'player') return;
  const n = (P.cur + 1) % 2; if (P.has[n] && n !== P.cur) { selectW(n); msg(WEAP[n].name, '#ddd'); }
}
function cycleTarget() { const L = targetList(); if (!L.length) return; const i = L.findIndex(e => e.id === CB.target); CB.target = L[(i + 1) % L.length].id; sfx('click'); }
function tapSelect(cx, cy) {
  if (!CB || CB.phase !== 'player') return;
  const p = toCanvas(cx, cy), wx = p.x + cam.rx, wy = p.y + cam.ry; let best = null, bd = 22;
  for (const e of enemies) { if (!targetable(e)) continue; const d = dist(wx, wy, e.x + e.ox, e.y - 10 + e.oy); if (d < bd) { bd = d; best = e; } }
  if (!best) return;
  if (CB.lmode) doAction('light', { point: best }); else { CB.target = best.id; sfx('click'); }
}
function setVis(id, v) { const b = document.getElementById(id); if (b) b.classList.toggle('off', !v); }
function updateTouchUI() {   // botões contextuais: somem quando indisponíveis
  if (!TOUCH) return;
  document.body.classList.toggle('combat', !!CB);
  if (CB) {
    const pl = CB.phase === 'player';
    setVis('bFire', pl && avail('shoot')); setVis('bAim', pl && avail('aim')); setVis('bUse', pl && avail('use'));
    bUse.textContent = avail('talk') ? 'FALAR' : 'EMPUR.';
    setVis('bReload', pl && avail('reload')); setVis('bHeal', pl && avail('heal')); setVis('bLight', pl && avail('light'));
    setVis('bQuiet', pl && avail('quiet')); setVis('bFlee', pl && avail('flee')); setVis('bSwap', pl && P.has[0] && P.has[1]); setVis('bMap', false);
    document.getElementById('bLight').classList.toggle('ready', CB.lmode);
  } else {
    bUse.textContent = 'USAR';
    const t = state === 'play' && P.cur >= 0 && pickEngageTarget();
    setVis('bFire', !!t); setVis('bAim', !!t); setVis('bUse', true); setVis('bReload', P.cur >= 0); setVis('bSwap', P.has[0] && P.has[1]);
    setVis('bLight', P.hasLight); setVis('bHeal', true); setVis('bQuiet', false); setVis('bFlee', false); setVis('bMap', true);
    document.getElementById('bLight').classList.remove('ready');
  }
}

/* ---------- desenho do turno ---------- */
function drawCombatWorld(sx, sy) {
  const px = Math.round(P.x - sx), py = Math.round(P.y - sy);
  g.save(); g.setLineDash([2, 3]); g.lineWidth = 1;
  for (const [r, a, t] of [[NEAR, .4, 'PERTO'], [MID, .26, 'MÉDIO'], [FAR, .16, 'LONGE']]) {
    g.strokeStyle = `rgba(235,230,215,${a})`; g.beginPath(); g.arc(px + .5, py + .5, r, 0, 7); g.stroke();
    g.globalAlpha = a + .2; ptext(t, px + r * .72, py - r * .7 - 3, 1, '#d8d2c4', 'left', g, false); g.globalAlpha = 1;
  }
  g.restore();
  if (ghostMoved()) {
    const gx = Math.round(CB.ghost.x - sx), gy = Math.round(CB.ghost.y - sy);
    g.fillStyle = 'rgba(255,240,200,.5)'; for (let i = 1; i < 8; i++) g.fillRect(Math.round(px + (gx - px) * i / 8), Math.round(py + (gy - py) * i / 8), 1, 1);
    g.globalAlpha = .45; g.drawImage(sprite('player', PAL_PLAYER, 0, dirOf(P.a), 0, 'n'), gx - 12, gy - 30); g.globalAlpha = 1;
  }
  for (const e of acting()) if (e.lit) drawIntent(e, sx, sy);
  const t = curTarget();
  if (t && CB.phase === 'player') {
    const c = hitChance(t), [word, col] = TIER[tierOf(c)], j = P.hp < 35 ? 1.5 : 0;
    const x = Math.round(t.x + t.ox - sx + rnd(-j, j)), y = Math.round(t.y + t.oy - sy - 11 + rnd(-j, j)), r = CB.aim ? 7 : 9;
    g.fillStyle = col;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillRect(x + dx * r, y + dy * r, -dx * 3 || 1, 1); g.fillRect(x + dx * r, y + dy * r, 1, -dy * 3 || 1); }
    g.fillRect(x, y, 1, 1);
    ptext(CB.lmode ? 'APONTAR LUZ' : word, x, y + r + 14, 1, CB.lmode ? '#fff3c8' : col, 'center');
    if (CB.aim) ptext('MIRANDO', x, y + r + 21, 1, '#e8e4da', 'center');
  }
  drawReinforcements(sx, sy);
}
function drawIntent(e, sx, sy) {
  const x = Math.round(e.x + e.ox - sx), y = Math.round(e.y + e.oy - sy - 40), it = predictIntent(e);
  const col = it === 'attack' ? '#ff4a3a' : it === 'advance' ? '#f2ead6' : '#ffd27a';
  g.fillStyle = col; g.fillRect(x - 7, y - 7, 15, 14); g.fillStyle = 'rgba(8,8,10,.92)'; g.fillRect(x - 6, y - 6, 13, 12);
  g.fillRect(x - 1, y + 7, 3, 1); g.fillStyle = col; g.fillRect(x, y + 7, 1, 3);
  if (it === 'attack') { for (let i = 0; i < 3; i++) pline(x - 4 + i * 3, y - 4, x - 2 + i * 3, y + 4, 1, '#ff4a3a'); }
  else if (it === 'advance') {
    const a = Math.atan2(P.y - e.y, P.x - e.x), tx = x + Math.cos(a) * 4, ty = y + Math.sin(a) * 4;
    pline(tx, ty, x + Math.cos(a + 2.4) * 4, y + Math.sin(a + 2.4) * 4, 1, '#f2ead6'); pline(tx, ty, x + Math.cos(a - 2.4) * 4, y + Math.sin(a - 2.4) * 4, 1, '#f2ead6');
    pline(x - Math.cos(a) * 3, y - Math.sin(a) * 3, tx, ty, 1, '#f2ead6');
  } else ptext('?', x + 1, y - 2, 1, '#ffd27a', 'center', g, false);
}
function drawReinforcements(sx, sy) {   // onda branca na borda: um tracinho por rodada estimada até chegar
  for (const e of enemies) {
    if (e.inCB || !canJoin(e)) continue;
    const d = edist(e); if (d > 560) continue;
    const ex = e.x - sx, ey = e.y - 10 - sy;
    if (ex > 4 && ey > 4 && ex < W - 4 && ey < H - 4) continue;
    const cx = W / 2, cy = H / 2, a = Math.atan2(ey - cy, ex - cx);
    const k = Math.min((W / 2 - 14) / Math.max(1e-6, Math.abs(Math.cos(a))), (H / 2 - 14) / Math.max(1e-6, Math.abs(Math.sin(a))));
    const bx = cx + Math.cos(a) * k, by = cy + Math.sin(a) * k, rounds = clamp(Math.ceil(Math.max(0, d - FAR) / CTYPE[e.kind].passo), 1, 8);
    const ph = (frame % 50) / 50; g.strokeStyle = '#f2f2ec'; g.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const rr = 3 + i * 4 + ph * 4; g.globalAlpha = (1 - i / 3) * (1 - ph * .6);
      g.beginPath(); g.arc(bx + Math.cos(a) * 8, by + Math.sin(a) * 8, rr + 4, a + Math.PI - .8, a + Math.PI + .8); g.stroke();
    }
    g.globalAlpha = 1; g.fillStyle = '#f2f2ec';
    const tx = bx - Math.cos(a) * 14, ty = by - Math.sin(a) * 14;
    for (let i = 0; i < rounds; i++) g.fillRect(Math.round(tx - rounds * 1.5 + i * 3), Math.round(ty), 2, 3);
  }
}
function drawCombatHUD() {
  const pl = CB.phase === 'player';
  const s = `${CB.round === 0 ? 'EMBOSCADA' : 'RODADA ' + CB.round} · ${pl ? 'SUA VEZ' : CB.phase === 'resolve' ? '...' : 'ELES AGEM'}`, w = ptw(s) + 12;
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(Math.round(W / 2 - w / 2), 5, w, 11);
  ptext(s, W / 2, 8, 1, pl ? '#efe9dc' : '#ff9a7a', 'center');
  if (CB.title > 0) {
    const [a, b] = KIND_TXT[CB.kind]; g.globalAlpha = Math.min(1, CB.title / 30);
    ptext(a, W / 2, 21, 2, CB.kind === 'emboscada' ? '#ff5a48' : '#ffd27a', 'center'); ptext(b, W / 2, 35, 1, '#d8d2c4', 'center'); g.globalAlpha = 1;
  }
  if (grabber() && (frame & 16)) ptext('AGARRADO! SÓ EMPURRAR OU ATIRAR NELE', W / 2, 46, 1, '#ff5a48', 'center');
  ptext('FÔLEGO', 61, 18, 1, '#9a948a');
  if (P.cur >= 0) { const wp = WEAP[P.cur], wy = TOUCH ? 30 : 8; for (let i = 0; i < wp.cap; i++) { g.fillStyle = i < P.mag[P.cur] ? '#e8d8a0' : 'rgba(255,255,255,.15)'; g.fillRect(W - 10 - (wp.cap - i) * 3, wy + 21, 2, 3); } }
  if (!TOUCH && pl) {
    const L = [];
    if (CB.lmode) L.push('CLIQUE NUM INFECTADO: APONTAR LUZ', 'F: LIGA/DESLIGA', 'ESC: CANCELA');
    else if (ghostMoved()) L.push('WASD: MOVE O FANTASMA', 'ENTER OU CLIQUE: RECUAR', 'ESC: CANCELA');
    else {
      if (avail('shoot')) L.push('CLIQUE: ATIRAR'); if (avail('aim')) L.push('BOT. DIR.: MIRAR');
      if (avail('talk')) L.push('E: FALAR'); else if (avail('shove')) L.push('E: EMPURRAR');
      if (avail('retreat')) L.push('WASD: RECUAR'); if (avail('reload')) L.push('R: RECARREGAR'); if (avail('heal')) L.push('Q/1/2: CURA');
      if (avail('light')) L.push('F: LUZ'); if (avail('quiet')) L.push('C: QUIETO'); if (avail('flee')) L.push('SHIFT: FUGIR'); L.push('TAB: ALVO');
    }
    const lines = ['']; for (const it of L) { const cand = lines[lines.length - 1] ? lines[lines.length - 1] + ' · ' + it : it; if (ptw(cand) > W - 16) lines.push(it); else lines[lines.length - 1] = cand; }
    lines.forEach((ln, i) => { const yy = H - 10 - (lines.length - 1 - i) * 8; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(Math.round(W / 2 - ptw(ln) / 2) - 3, yy - 2, ptw(ln) + 6, 8); ptext(ln, W / 2, yy, 1, '#d8d2c4', 'center', g, false); });
  }
}
function drawFloats(sx, sy) {
  for (const f of floats) { g.globalAlpha = Math.min(1, f.life / 25); ptext(f.t, f.x - sx, f.y - sy, 1, f.c, 'center'); }
  g.globalAlpha = 1;
}

/* ---------- checkpoints ---------- */
function saveCheckpoint(label) {
  checkpoint = {
    label, P: { x: P.x, y: P.y, a: P.a, hp: Math.max(P.hp, 60), hasLight: P.hasLight, cur: P.cur, has: [...P.has], mag: [...P.mag], res: [...P.res], inv: { ...P.inv }, keys: [...P.keys] },
    F: { ...F }, got: items.filter(i => i.got).map(i => i.i), doors: doors.map(d => d.open), bridge: bridge.broken, docs: stats.docs,
  };
  msg('Progresso salvo', '#9cf');
}
function loadCheckpoint() {
  const c = checkpoint;
  buildLevel();
  F = { ...c.F };
  for (const i of c.got) items[i].got = true;
  doors.forEach((d, i) => setDoor(d, c.doors[i]));
  if (c.bridge) breakBridgeTiles();
  bridge = { armed: c.bridge, broken: c.bridge };
  enemies = enemies.filter(e => !(e.base >= 0 && F['dead' + e.base]) && !e.vulto);
  Object.assign(P, c.P); P.has = [...c.P.has]; P.mag = [...c.P.mag]; P.res = [...c.P.res]; P.inv = { ...c.P.inv }; P.keys = new Set(c.P.keys);
  P.light = P.hasLight; P.iframe = 90;
  stats.docs = c.docs;
  cam.x = P.x - W / 2; cam.y = P.y - 14 - H / 2;
  computeFlow();
  if (F.radio) script.radioT = -1;
}

/* ---------- roteiro ---------- */
function breakBridgeTiles() {
  for (let y = 23; y <= 26; y++) for (let x = 36; x <= 38; x++) { map[y][x] = 5; drawTile(x, y); }
}
function collapseBridge() {
  bridge.broken = true;
  sfx('crash'); setTimeout(() => sfx('splash'), 500);
  for (const e of enemies) if (!e.dead && (e.bridgeChaser || (e.y < 27 * TS && e.y > 21 * TS && e.x > 34 * TS && e.x < 41 * TS))) { e.dead = true; e.vanish = true; }
  for (let i = 0; i < 40; i++) parts.push({ x: rnd(36, 39) * TS, y: rnd(23, 27) * TS, vx: rnd(-1.5, 1.5), vy: rnd(-2, 1), life: rnd(20, 50), c: ['#5b4630', '#3d2f20', '#9fc4d4'][ri(0, 2)], s: rnd(1, 3), type: 'spark' });
  breakBridgeTiles();
  P.x = 37 * TS + 8; P.y = 28 * TS + 4; P.a = Math.PI / 2;
  P.hp = Math.min(P.hp, 60); P.hurtFx = 30; shake = 14; whiteFlash = 10; P.iframe = 120;
  fade = 160;
  card = { l1: 'CAPÍTULO 1', l2: 'O HOSPITAL', life: 300 };
  computeFlow();
  setTimeout(() => {
    if (state !== 'play') return;
    msg('Aaargh... a perna...', '#ddd');
    hint('Apague a lanterna (F) e ande devagar para não ser notado', 'Apague a LUZ e ande devagar para não ser notado');
    saveCheckpoint('Periferia');
  }, 3200);
}
function updateScript() {
  // prólogo
  if (frame === 50) { card = { l1: 'Rodovia da serra', l2: '23h40', life: 260, small: true }; }
  if (frame === 120) hint('WASD ou setas para andar', 'Joystick esquerdo para andar');
  if (!P.hasLight && frame === 400) hint('Chegue perto do carro e aperte E', 'Chegue perto do carro e toque em USAR');
  if (P.hasLight && !F.h_trail && P.x > 14 * TS) once('trail', () => msg('A estrada está bloqueada. A trilha desce até a cidade.', '#ddd'));
  // vulto da trilha
  const v = enemies.find(e => e.vulto && !e.dead);
  if (v) {
    const d = dist(P.x, P.y, v.x, v.y);
    if (!v.trig && d < 140) { v.trig = true; v.t = 0; zSound(v); sfx('groan', v); v.face = Math.atan2(P.y - v.y, P.x - v.x); once('rings', () => hint('Ondas brancas mostram sons no escuro', 'Ondas brancas mostram sons no escuro')); }
    if (v.trig) { v.t++; if (v.t === 90) zSound(v); if (v.t > 70) { v.face = -.4; moveEnt(v, .45, -.2, 4); v.anim += .04; } if (v.t > 140) v.alpha -= .02; if (v.alpha <= 0) { v.dead = true; v.vanish = true; } }
  }
  // ponte
  if (!bridge.armed && P.y > 22.6 * TS && P.x > 35 * TS && P.x < 40 * TS) {
    bridge.armed = true; hint('Segure Shift para correr', 'Empurre o joystick até a borda para correr');
    const e = mkEnemy('r', 36, 18); e.alert = 9999; e.asp = 1.45; e.base = -1; e.bridgeChaser = true; enemies.push(e); sfx('scream', e); zSound(e);
  }
  if (bridge.armed && !bridge.broken && P.y > 26.55 * TS) collapseBridge();
  // chegada ao hospital
  if (bridge.broken && !F.inHosp && P.x > 64.5 * TS) {
    F.inHosp = true; setDoor(doorBy('front'), false); sfx('slam'); shake = 5;
    spawn(OUTSIDE, 200);
    msg('A porta bateu atrás de você. Eles estão lá fora.', '#f99');
    saveCheckpoint('Recepção');
  }
  if (F.inHosp && !F.out1 && P.x > 66 * TS) { F.out1 = true; setTimeout(() => { if (state === 'play') msg('Ninguém aqui... Preciso de algo para me defender.', '#ddd'); }, 600); }
  // elevador
  if (script.elevT > 0 && --script.elevT === 0) { sfx('ding'); F.elevLight = 90; spawn([['w', 73.5, 27]], 600); script.elev2T = 260; }
  if (F.elevLight > 0) F.elevLight--;
  if (script.elev2T > 0 && --script.elev2T === 0) spawn([['w', 71, 38]], 600);
  // rádio
  if (script.radioT >= 0) {
    const t = script.radioT++, R2 = [[0, '...chhh... aqui é a Defesa Civil...'], [150, '...a ponte principal caiu. Não há como sair pela estrada...'], [330, '...sobreviventes, dirijam-se à DELEGACIA. Repito: delegacia...'], [520, '...chhhhh...']];
    for (const [at, txt] of R2) if (t === at) { msg('RÁDIO: ' + txt, '#9fd3ff'); sfx('radio'); }
    if (t === 600) { script.radioT = -1; msg('Preciso sair daqui. A garagem, nos fundos.', '#ddd'); }
  }
  // portão e horda
  if (gateT > 0) {
    gateT--;
    const d = doorBy('gate'); d.prog = 1 - gateT / GATE_TIME;
    if (frame % 70 === 0) sfx('alarm');
    if (--script.hordeT <= 0 && script.hordeI < HORDE.length) {
      const [t, x, y] = HORDE[script.hordeI++];
      script.hordeT = 230;
      if (dist(P.x, P.y, x * TS, y * TS) > 120) spawn([[t, x, y]], 9999); else script.hordeT = 30;
    }
    if (gateT === 0) { setDoor(d, true); sfx('door'); msg('O PORTÃO ABRIU! FUJA!', '#9f9'); }
  }
  const gd = doorBy('gate');
  if (gd.open && P.y > 68 * TS + 18 && P.x > 92 * TS && P.x < 95 * TS) win();
}

/* ---------- interface ---------- */
const scr = document.getElementById('screen'), modal = document.getElementById('modal'), mbody = document.getElementById('modalBody');
function showScreen(html) { scr.innerHTML = html; scr.hidden = false; }
function hideScreen() { scr.hidden = true; }
function bindBtn(id, fn) { const b = document.getElementById(id); if (!b) return; b.onclick = fn; b.addEventListener('touchstart', e => { e.preventDefault(); fn(); }, { passive: false }); }
function showDoc(id) {
  const [title, text] = DOCS[id];
  mbody.innerHTML = '';
  const h = document.createElement('h3'); h.textContent = title;
  const pre = document.createElement('pre'); pre.textContent = text;
  const b = document.createElement('button'); b.className = 'btn'; b.id = 'bDocClose'; b.textContent = 'FECHAR';
  const n = document.createElement('div'); n.className = 'docn'; n.textContent = `Documento ${stats.docs} de ${NDOCS}`;
  mbody.append(h, pre, b, n);
  state = 'modal'; resetSticks(); modal.hidden = false;
  bindBtn('bDocClose', closeModal);
}
function closeModal() { modal.hidden = true; if (state === 'modal') state = 'play'; }
function pauseGame() {
  state = 'pause'; resetSticks();
  showScreen(`<div><h1 class="sm">PAUSA</h1><h2>${objective()}</h2>
    <p class="k">Documentos ${stats.docs}/${NDOCS}</p>
    <button class="btn" id="bRes">CONTINUAR</button>${checkpoint ? '<button class="btn" id="bCk">ÚLTIMO CHECKPOINT</button>' : ''}<button class="btn red" id="bRst">RECOMEÇAR</button></div>`);
  bindBtn('bRes', resume); bindBtn('bRst', startGame); bindBtn('bCk', fromCheckpoint);
}
function resume() { hideScreen(); state = 'play'; }
const fmtTime = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function gameOver() {
  if (state !== 'play') return;
  state = 'dead'; resetSticks();
  setTimeout(() => {
    showScreen(`<div><h1>VOCÊ MORREU</h1><h2>${checkpoint ? 'Último checkpoint: ' + checkpoint.label : 'Os infectados foram mais rápidos.'}</h2>
      ${checkpoint ? '<button class="btn" id="bCk">CONTINUAR DO CHECKPOINT</button>' : ''}<button class="btn red" id="bAgain">RECOMEÇAR</button></div>`);
    bindBtn('bAgain', startGame); bindBtn('bCk', fromCheckpoint);
  }, 1000);
}
function fromCheckpoint() { hideScreen(); modal.hidden = true; resetSticks(); loadCheckpoint(); state = 'play'; touchEl.hidden = !TOUCH; msg('Checkpoint: ' + checkpoint.label, '#9cf'); }
function win() {
  state = 'win'; resetSticks();
  showScreen(`<div><h1 style="color:#e4f2e8">VOCÊ SAIU</h1><h2>Fim dos primeiros 30 minutos</h2>
    <p>A rua dos fundos está em silêncio. A névoa cobre a cidade. No rádio, a mesma voz repete: <i>"dirijam-se à delegacia"</i>.</p>
    <p class="k">Tempo ${fmtTime(performance.now() - stats.t0)} · Documentos ${stats.docs}/${NDOCS}</p>
    <button class="btn" id="bAgain">JOGAR DE NOVO</button></div>`);
  bindBtn('bAgain', startGame);
}
function titleScreen() {
  state = 'title';
  showScreen(`<div><h1>O HOSPITAL</h1><h2>Protótipo v3 · os primeiros 30 minutos</h2>
    <p>Seu carro quebrou na serra, de noite, sem sinal. Lá embaixo, as luzes de uma cidade.</p>
    ${TOUCH ? '<p class="k">Joystick esquerdo: andar (até a borda corre) · Joystick direito: lanterna · ATIRAR e MIRAR aparecem quando há um alvo</p>'
      : '<p class="k">WASD andar · Shift correr · Mouse lanterna · Clique num infectado: atirar · Botão dir.: mirar · E usar<br>R recarregar · F lanterna · Q curar · 1/2 armas · M mapa · Esc pausa</p>'}
    <p class="k">Combate por turnos: o tempo trava quando um infectado alerta chega perto ou quando você atira.</p>
    <p class="k">Use fones de ouvido.</p>
    <button class="btn" id="bStart">JOGAR</button></div>`);
  bindBtn('bStart', () => {
    ensureAudio();
    if (TOUCH) {
      const el = document.documentElement, fs = el.requestFullscreen || el.webkitRequestFullscreen;
      try { const p = fs && fs.call(el); if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); } catch (e) {}
    }
    startGame();
  });
}
function startGame() {
  hideScreen(); modal.hidden = true; resetSticks();
  checkpoint = null; frame = 0;
  buildLevel(); state = 'play';
  touchEl.hidden = !TOUCH;
}

/* ---------- atualização ---------- */
function update() {
  frame++;
  if (hitstop > 0) { hitstop--; return; }
  if (fade > 0) fade--;
  if (CB) updateCombat(); else updateExplore();
  if (state !== 'play' && state !== 'modal') return;
  updateCommon();
}
function updateExplore() {
  let mx = 0, my = 0, run = false;
  if (fade < 100) {
    if (keys.KeyW || keys.ArrowUp) my -= 1; if (keys.KeyS || keys.ArrowDown) my += 1;
    if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
    if (keys.ShiftLeft || keys.ShiftRight) run = true;
    if (sticks.L.id !== null) { mx = sticks.L.mx; my = sticks.L.my; if (Math.hypot(mx, my) > .9) run = true; }
  }
  let m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; m = 1; }
  const moving = m > .15; P.moving = moving;
  if (P.flee > 0) P.flee--;
  run = run && moving && (!P.tired || P.flee > 0);
  P.running = run;
  const limp = bridge.broken && !F.inHosp ? .9 : 1;
  const sp = (run ? 1.9 : 1.2) * Math.max(.35, m) * limp;
  if (moving) {
    moveEnt(P, mx * sp, my * sp, 5); P.anim += sp * .09;
    if (run) { P.st -= .5; if (frame % 20 === 0) noise(P.x, P.y, 85, false); }
    if (frame % (run ? 14 : 20) === 0) { sfx('step'); parts.push({ x: P.x + rnd(-3, 3), y: P.y, vx: rnd(-.2, .2), vy: -.1, life: 16, c: 'rgba(150,150,140,.25)', s: 2, type: 'smoke' }); }
  } else P.anim = 0;
  if (!run) P.st = Math.min(100, P.st + (moving ? .3 : .5));
  if (P.st <= 0) { P.st = 0; P.tired = true; } if (P.tired && P.st > 35) P.tired = false;

  if (TOUCH) {
    const Rs = sticks.R;
    if (Rs.id !== null && Math.hypot(Rs.mx, Rs.my) > .2) P.a = lerpAng(P.a, aimAssist(Math.atan2(Rs.my, Rs.mx)), .5);
    else if (moving) P.a = lerpAng(P.a, Math.atan2(my, mx), .2);
  } else if (mouse.seen) P.a = Math.atan2(mouse.y + cam.y - (P.y - 10), mouse.x + cam.x - P.x);

  if (P.cd > 0) P.cd--; if (P.dry > 0) P.dry--; if (P.useCd > 0) P.useCd--;
  if (P.rl > 0) { P.rl--; if (P.rl === 0) finishReload(); }
  if (P.iframe > 0) P.iframe--;

  updateScript();
  updateEnemies();
  if (frame % 10 === 0) computeFlow();
}
function updateCommon() {
  if (P.hurtFx > 0) P.hurtFx--;
  if (P.hp < 35 && frame % 55 === 0) sfx('heart');
  for (const e of enemies) { e.ox *= .8; e.oy *= .8; if (Math.abs(e.ox) < .3) e.ox = 0; if (Math.abs(e.oy) < .3) e.oy = 0; }
  for (const f of fades) f.life--; fades = fades.filter(f => f.life > 0);
  for (const f of floats) { f.life--; f.y -= .15; } floats = floats.filter(f => f.life > 0);

  for (const it of items) if (!it.got && Math.abs(it.x - P.x) < 11 && Math.abs(it.y - P.y) < 11) take(it);
  nearAct = CB ? null : findNear();

  const tx0 = Math.floor(P.x / TS), ty0 = Math.floor(P.y / TS);
  outdoor = OUTDOOR.has(ftype[ty0] && ftype[ty0][tx0]);
  if (frame % 12 === 0) {
    for (let y = ty0 - 3; y <= ty0 + 3; y++) for (let x = tx0 - 3; x <= tx0 + 3; x++) if (x >= 0 && y >= 0 && x < MW && y < MH) visited[y][x] = 1;
    const r = rooms.find(r => tx0 >= r.x && tx0 < r.x + r.w && ty0 >= r.y && ty0 < r.y + r.h);
    if (r && r !== curRoom) {
      curRoom = r;
      if (!r.seen) { r.seen = true; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) visited[y][x] = 1; if (r.style !== 'corr' && r.name) banner = { text: r.name, life: 130 }; }
    }
    const z = ZONES.find(z => tx0 >= z[1] && tx0 < z[1] + z[3] && ty0 >= z[2] && ty0 < z[2] + z[4]);
    if (z && z !== curZone) { curZone = z; if (z[0] === 'Trilha do Mirante' && !F.zTrail) { F.zTrail = true; banner = { text: z[0], life: 130 }; } }
    if (AC && rainG) { rainG.gain.setTargetAtTime(outdoor ? .05 : .006, AC.currentTime, .6); }
  }
  const o = objective(), oKey = o.replace(/\d+s$/, '');
  if (oKey !== lastObj) { lastObj = oKey; objBanner = { life: 300 }; }
  if (objBanner.life > 0) objBanner.life--;

  for (const p of parts) {
    if (p.type === 'casing') { p.x += p.vx; p.y += p.vy; p.vy += .25; if (p.y >= p.gy) { p.y = p.gy; p.vy *= -.35; p.vx *= .6; } }
    else { p.x += p.vx; p.y += p.vy; p.vx *= .86; p.vy *= .86; if (p.type === 'smoke') p.y -= .15; }
    p.life--;
    if (p.life <= 0 && (p.type === 'blood' || p.type === 'casing')) {
      const tx = Math.floor(p.x / TS), ty = Math.floor((p.gy || p.y) / TS);
      if (tx >= 0 && ty >= 0 && tx < MW && ty < MH && map[ty][tx] !== 5) {
        sg.fillStyle = p.type === 'blood' ? 'rgba(84,14,11,.75)' : p.c;
        sg.fillRect(Math.round(p.x), Math.round(p.type === 'blood' ? (p.gy || p.y) - rnd(0, 6) : p.y), p.type === 'blood' ? ri(1, 2) : 2, 1);
      }
    }
  }
  parts = parts.filter(p => p.life > 0);
  for (const t of tracers) t.life--; tracers = tracers.filter(t => t.life > 0);
  for (const f of flashes) f.life--; flashes = flashes.filter(f => f.life > 0);
  for (const r of rings) r.r += r.pl ? 2.4 : .7; rings = rings.filter(r => r.r < r.max);
  if (!card) for (const m2 of msgs) m2.life--; msgs = msgs.filter(m2 => m2.life > 0);
  for (const mo of motes) { mo.x += mo.vx; mo.y += mo.vy; mo.p += .02; if (Math.abs(mo.x - P.x) > 220) mo.x = P.x + rnd(-200, 200); if (Math.abs(mo.y - P.y) > 150) mo.y = P.y + rnd(-140, 140); }
  if (banner.life > 0) banner.life--; if (hintBox.life > 0) hintBox.life--; if (card && --card.life <= 0) card = null;
  if (whiteFlash > 0) whiteFlash--; if (darkPulse > 0) darkPulse--;
  if (shake > 0) shake *= .85; if (shake < .2) shake = 0;

  let tx, ty;
  if (CB) {   // no turno: câmera entre o jogador e quem está na luta
    const L = acting(); let ax = 0, ay = 0; for (const e of L) { ax += e.x - P.x; ay += e.y - P.y; }
    const n = Math.max(1, L.length); ax = clamp(ax / n * .4, -70, 70); ay = clamp(ay / n * .4, -45, 45);
    tx = P.x + ax - W / 2; ty = P.y - 14 + ay - H / 2;
  } else {
    const look = TOUCH ? 30 : 36;
    tx = P.x + Math.cos(P.a) * look - W / 2; ty = P.y - 14 + Math.sin(P.a) * look * .8 - H / 2;
  }
  cam.x += (tx - cam.x) * .1; cam.y += (ty - cam.y) * .1;
  cam.x = clamp(cam.x, -16, MW * TS - W + 16); cam.y = clamp(cam.y, -16, MH * TS - H + 16);

  if (frame % 10 === 0 && TOUCH) {
    document.getElementById('bHeal').textContent = `CURA ${P.inv.bandage + P.inv.medkit}`;
    bUse.classList.toggle('ready', !CB && !!nearAct);
    updateTouchUI();
  }
}
function aimAssist(a) {
  let best = null, bd = .42;
  for (const e of enemies) {
    if (e.dead || e.passive) continue;
    const d = dist(P.x, P.y, e.x, e.y); if (d > 220) continue;
    const ea = Math.atan2(e.y - e.hy - (P.y - 10), e.x - P.x), df = Math.abs(angDiff(a, ea));
    if (df < bd && los(P.x, P.y - 4, e.x, e.y - 4)) { bd = df; best = ea; }
  }
  return best === null ? a : best;
}
function updateEnemies() {
  for (const e of enemies) {
    if (e.dead || e.passive) continue;
    if (e.calm) { e.anim += .02; continue; }   // acalmado: sentado, fora da luta
    const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy);
    if (e.atk > 0) e.atk--; if (e.stun > 0) e.stun--; if (e.hit > 0) e.hit--; if (e.sound > 0) e.sound--;
    if ((frame + e.id) % 8 === 0) {
      e.los = d < 280 && los(e.x, e.y - 4, P.x, P.y - 4);
      e.lit = e.los && (d < 70 || (P.light && d < 205 && Math.abs(angDiff(P.a, Math.atan2(-dy, -dx) + Math.PI)) < .5));
      const near = P.light ? (e.eat ? 48 : 64) : (e.eat ? 22 : 36);
      const sees = e.los && ((e.lit && P.light && d < (e.eat ? 150 : 205)) || d < near || (e.alert > 0 && d < 180));
      if (sees) { if (e.alert <= 0) { sfx(e.type === 'r' ? 'scream' : 'groan', e); zSound(e); } e.alert = Math.max(e.alert, 420); e.eat = false; }
    }
    if (--e.snd <= 0) {
      e.snd = e.alert > 0 ? ri(70, 150) : ri(160, 380);
      if (d < 300) { zSound(e); if (Math.random() < .6) sfx('groan', e); }
    }
    let sp = 0, tx = null, ty = null;
    if (e.alert > 0) {
      e.alert--; sp = e.asp;
      if (e.los && d < 150) { tx = P.x; ty = P.y; }
      else { const n = flowStep(e); if (n) { tx = n.x; ty = n.y; } }
    } else if (e.goal) {   // perdeu o rastro (Ficar quieto): vai até o último barulho
      sp = e.sp; tx = e.goal.x; ty = e.goal.y;
      if (dist(e.x, e.y, tx, ty) < 8 || --e.goal.t <= 0) e.goal = null;
    } else if (e.type !== 'r' && !e.eat && !e.calm) {
      if (--e.wt <= 0) { e.wt = ri(60, 220); e.wa = rnd(0, 6.28); e.wm = Math.random() < .55; }
      if (e.wm) { sp = e.sp * .5; tx = e.x + Math.cos(e.wa) * 10; ty = e.y + Math.sin(e.wa) * 10; }
    }
    if (e.stun > 0) sp *= .2;
    if (tx !== null && sp > 0) {
      const a = Math.atan2(ty - e.y, tx - e.x);
      e.face = lerpAng(e.face, a, .16);
      moveEnt(e, Math.cos(a) * sp, Math.sin(a) * sp, e.r);
      e.anim += sp * .085;
    } else if (e.eat) e.anim += .03; else e.anim = 0;
    if (e.bridgeChaser) { if (d < e.r + 8 && e.atk <= 0 && e.stun <= 0) { e.atk = 50; hurtPlayer(e.dmg, Math.atan2(dy, dx)); } }
    else if (!CB) checkTrigger(e, d);
  }
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
    const a = enemies[i], b = enemies[j]; if (a.passive || b.passive || a.calm || b.calm) continue;
    const dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy), md = a.r + b.r + 2;
    if (dd > 0 && dd < md) { const p = (md - dd) / 2 / dd; moveEnt(a, -dx * p, -dy * p, a.r); moveEnt(b, dx * p, dy * p, b.r); }
  }
  enemies = enemies.filter(e => !e.dead);
}

/* ---------- desenho ---------- */
function pline(x0, y0, x1, y1, w, col) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  g.fillStyle = col;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy;
  for (let i = 0; i < 60; i++) {
    g.fillRect(x0 - (w >> 1), y0 - (w >> 1), w, w);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function drawItem(it, x, y, ctx = g, still) {
  x = Math.round(x); y = Math.round(y + (still ? 0 : Math.sin(frame * .06 + it.ph) * 1.2));
  const r = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  if (!still) r(-4, 5, 9, 2, 'rgba(0,0,0,.4)');
  switch (it.t) {
    case 'pistol': r(-5, -2, 10, 3, '#18191b'); r(-5, -2, 10, 1, '#3c3f44'); r(1, 1, 3, 4, '#18191b'); break;
    case 'shotgun': r(-9, -1, 15, 2, '#18191b'); r(-9, -1, 15, 1, '#3c3f44'); r(4, -1, 6, 4, '#6b4526'); break;
    case 'ammo': r(-4, -3, 8, 6, '#6e5f28'); r(-4, -3, 8, 1, '#8c7a36'); r(-3, -5, 1, 2, '#d9b84a'); r(-1, -5, 1, 2, '#d9b84a'); r(1, -5, 1, 2, '#d9b84a'); break;
    case 'shells': r(-4, -3, 8, 6, '#5a1a14'); r(-3, -5, 2, 3, '#d04030'); r(0, -5, 2, 3, '#d04030'); r(-3, -2, 2, 1, '#e0b040'); break;
    case 'bandage': r(-3, -3, 6, 6, '#e8e6dc'); r(-1, -3, 2, 6, '#b9b6a8'); break;
    case 'medkit': r(-5, -4, 10, 8, '#e6e6e0'); r(-5, -4, 10, 1, '#fff'); r(-1, -3, 2, 6, '#c62828'); r(-3, -1, 6, 2, '#c62828'); break;
    case 'key': r(-4, -2, 4, 4, '#e0c050'); r(-3, -1, 2, 2, '#7a5a10'); r(0, -1, 5, 1, '#e0c050'); r(3, 0, 1, 2, '#e0c050'); break;
    case 'fuse': r(-2, -4, 4, 8, '#d8b830'); r(-2, -4, 4, 1, '#f2d860'); r(-2, -5, 4, 1, '#999'); r(-2, 4, 4, 1, '#999'); break;
    case 'map': r(-5, -4, 10, 8, '#d8e4d8'); r(-5, -4, 10, 1, '#1f5a3a'); r(-3, -2, 3, 3, '#7a8a7a'); r(1, -2, 3, 2, '#7a8a7a'); r(-3, 2, 6, 1, '#c33'); break;
    case 'radio': r(-5, -3, 10, 7, '#2a2c2e'); r(-5, -3, 10, 1, '#4a4c50'); r(-4, -1, 4, 4, '#555'); r(1, -1, 3, 1, '#e8c040'); r(3, -7, 1, 4, '#888'); if ((frame >> 3) & 1) r(1, 1, 1, 1, '#f33'); break;
    case 'doc': r(-4, -5, 8, 10, '#e8e4d4'); r(-4, -5, 8, 1, '#fffdf2'); for (let i = 0; i < 4; i++) r(-3, -3 + i * 2, 6, 1, '#8a8474'); break;
  }
}
function drawDoor(d) {
  const x = d.tx * TS, y = d.ty * TS, w = d.w * TS;
  if (d.lock === 'gate') {
    const lift = Math.round(d.prog * 26);
    g.fillStyle = '#0b1218'; g.fillRect(x, y, w, 32);
    if (d.open || lift > 0) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, 'rgba(110,130,150,.25)'); gr.addColorStop(1, 'rgba(150,170,190,.4)'); g.fillStyle = gr; g.fillRect(x + 2, y + 2, w - 4, 30); }
    if (!d.open) {
      const sh = 32 - lift; g.fillStyle = '#5c5a50'; g.fillRect(x, y, w, sh);
      g.fillStyle = '#474539'; for (let i = 2; i < sh - 2; i += 3) g.fillRect(x, y + i, w, 1);
      for (let i = 0; i < w; i += 8) { g.fillStyle = (i / 8) % 2 ? '#111' : '#d8b830'; g.fillRect(x + i, y + sh - 3, 8, 3); }
    }
    g.fillStyle = '#0e1a12'; g.fillRect(x + w / 2 - 14, y - 9, 28, 8);
    g.fillStyle = (power || (frame >> 5) & 1) ? '#2bdc6a' : '#155a2c'; g.fillRect(x + w / 2 - 13, y - 8, 26, 6);
    ptext('SAÍDA', x + w / 2, y - 7, 1, '#032a10', 'center', g, false);
    return;
  }
  if (d.lock === 'front') {
    if (d.open) return;
    g.fillStyle = '#1a2024'; g.fillRect(x, y, w, 32);
    g.fillStyle = '#2b3a44'; g.fillRect(x + 3, y + 2, w - 6, 28);
    g.fillStyle = 'rgba(140,170,190,.25)'; g.fillRect(x + 4, y + 3, 3, 26);
    g.fillStyle = '#0e1214'; g.fillRect(x + w / 2 - 1, y + 2, 2, 28);
    return;
  }
  if (d.open) return;
  g.fillStyle = '#121516'; g.fillRect(x, y, w, 16);
  g.fillStyle = '#262b2c'; g.fillRect(x, y + 16, w, 16);
  g.fillStyle = '#4f5a5c'; g.fillRect(x + 1, y + 17, w - 2, 15);
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 1, y + 17, w - 2, 2);
  g.fillStyle = '#1b1f20'; g.fillRect(x + w / 2, y + 17, 1, 15);
  g.fillStyle = '#2a3133'; g.fillRect(x + 4, y + 21, 7, 5); g.fillRect(x + w - 11, y + 21, 7, 5);
  g.fillStyle = (frame >> 4) & 1 ? '#e33' : '#a11'; g.fillRect(x + w / 2 + 3, y + 26, 2, 2);
  g.fillStyle = '#d8b830'; g.fillRect(x + 6, y + 28, 3, 2);
}
function drawBridge() {
  if (bridge.broken) return;
  const x0 = 36 * TS, y0 = 23 * TS;
  for (let y = 0; y < 64; y += 4) {
    const sway = Math.round(Math.sin(frame * .03 + y * .2) * (bridge.armed ? 1 : .4));
    g.fillStyle = (y / 4) % 2 ? '#5b4630' : '#544029'; g.fillRect(x0 + 2 + sway, y0 + y, 44, 3);
    g.fillStyle = '#2a2016'; g.fillRect(x0 + 2 + sway, y0 + y + 3, 44, 1);
    if (y % 12 === 0) { g.fillStyle = '#3d2f20'; g.fillRect(x0 + 14 + sway, y0 + y, 1, 3); }
  }
  g.fillStyle = '#3a2c1d';
  for (let y = 0; y <= 64; y += 16) { g.fillRect(x0, y0 + y - 4, 3, 8); g.fillRect(x0 + 45, y0 + y - 4, 3, 8); }
  g.fillStyle = '#8a7552'; g.fillRect(x0 + 1, y0 - 2, 1, 66); g.fillRect(x0 + 46, y0 - 2, 1, 66);
}
function drawPlayer(blink) {
  const dir = dirOf(P.a), f = P.moving ? (Math.floor(P.anim) % 4) : 0;
  const x = Math.round(P.x), y = Math.round(P.y);
  g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x, y, 6, 2.5, 0, 0, 7); g.fill();
  if (blink) return;
  const c = Math.cos(P.a), s = Math.sin(P.a);
  const shx = x + (dir === 0 ? 4 : dir === 1 ? -4 : dir === 2 ? 1 : -1), shy = y - 16 + ((f & 1) ? -1 : 0);
  const hx = shx + c * 7, hy = shy + s * 5 + 2, gx = hx + c * 7, gy = hy + s * 5;
  const arm = () => {
    pline(shx, shy, hx, hy, 2, PAL_PLAYER.top);
    if (P.cur === 1) { pline(hx - c * 4, hy - s * 3, gx + c * 4, gy + s * 3, 2, '#141517'); pline(hx - c * 5, hy - s * 4 + 1, hx, hy + 1, 2, '#6b4526'); }
    else if (P.cur === 0) { pline(hx, hy, gx, gy, 2, '#101113'); g.fillStyle = '#3d4046'; g.fillRect(Math.round(hx + c * 3), Math.round(hy + s * 2) - 1, 2, 1); }
    else if (P.hasLight) { pline(hx, hy, hx + c * 4, hy + s * 3, 2, '#8a8c88'); }
    g.fillStyle = PAL_PLAYER.skin; g.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 2, 2);
    if (P.light) { const lx = P.cur < 0 ? hx + c * 4 : gx + c * (P.cur === 1 ? 4 : 1), ly = P.cur < 0 ? hy + s * 3 : gy + s * (P.cur === 1 ? 3 : 1); g.fillStyle = '#fff6cf'; g.fillRect(Math.round(lx), Math.round(ly), 1, 1); }
  };
  if (dir === 1) arm();
  g.drawImage(sprite('player', PAL_PLAYER, 0, dir, f, 'n'), x - 12, y - 30);
  if (dir !== 1) arm();
}
function drawEnemy(e, variant) {
  const dir = dirOf(e.face), f = e.anim > 0 ? Math.floor(e.anim) % 4 : 0, low = e.eat || e.sit;
  const x = Math.round(e.x + (e.ox || 0)), y = Math.round(e.y + (e.oy || 0));
  if (variant === 'n') { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x, y, 6, 2.5, 0, 0, 7); g.fill(); }
  const sw = low ? 0 : Math.round(Math.sin(frame * .05 + e.id) * .6);
  const v = variant === 'n' && e.hit > 0 ? 'hit' : variant;
  g.drawImage(low ? sprite('eat', e.pal, e.type + e.palId, 0, f & 1, v) : sprite('z', e.pal, e.type + e.palId, dir, f, v), x - 12 + sw, y - 30);
}
function eyes(e, a) {
  if (e.eat || e.sit) return;
  const dir = dirOf(e.face); if (dir === 1) return;
  const x = Math.round(e.x + e.ox) - cam.rx, y = Math.round(e.y + e.oy) - cam.ry, ey = y - 22;
  const pts = dir === 0 ? [-2, 1] : dir === 2 ? [2] : [-3];
  for (const ox of pts) {
    g.fillStyle = `rgba(255,30,20,${.3 * a})`; g.fillRect(x + ox - 1, ey - 1, 3, 3);
    g.fillStyle = `rgba(255,60,40,${a})`; g.fillRect(x + ox, ey, 1, 1);
  }
}
function render() {
  if (!map) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); return; }
  const sx = Math.round(cam.x + (shake ? rnd(-shake, shake) : 0)), sy = Math.round(cam.y + (shake ? rnd(-shake, shake) : 0));
  cam.rx = sx; cam.ry = sy;
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#050607'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(-sx, -sy);
  g.drawImage(stat, 0, 0);
  // ondulações do rio
  g.fillStyle = 'rgba(120,160,180,.16)';
  for (const r of ripples) { const x = (r.x + frame * r.s) % (62 * TS); if (x < sx - 10 || x > sx + W + 10 || r.y < sy - 10 || r.y > sy + H + 10) continue; const tx = Math.floor(x / TS), ty = Math.floor(r.y / TS); if (map[ty] && map[ty][tx] === 5) g.fillRect(Math.round(x), Math.round(r.y), r.l, 1); }
  drawBridge();
  drawGuard();
  for (const d of doors) drawDoor(d);
  if (F.elevLight > 0) { g.fillStyle = (F.elevLight >> 3) & 1 ? '#ffe9a0' : '#a08040'; g.fillRect(74 * TS + 12, 26 * TS + 1, 8, 2); }
  if (power) { g.fillStyle = '#3f3'; g.fillRect(70 * TS + 12, 59 * TS + 3, 2, 2); }
  for (const it of items) if (!it.got) drawItem(it, it.x, it.y);
  for (const p of parts) if (p.type === 'blood' || p.type === 'casing') { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
  const ents = enemies.map(e => ({ y: e.y, e }));
  ents.push({ y: P.y, p: true });
  for (const f of fades) ents.push({ y: f.e.y, f });
  ents.sort((a, b) => a.y - b.y);
  const blink = P.iframe > 0 && (frame & 4);
  for (const o of ents) {
    if (o.p) drawPlayer(blink);
    else if (o.f) { g.globalAlpha = o.f.life / 40 * .9; drawEnemy(o.f.e, 'n'); g.globalAlpha = 1; }   // decisão 14: o corpo some
    else if (o.e.alpha < 1) { g.globalAlpha = Math.max(0, o.e.alpha); drawEnemy(o.e, 'n'); g.globalAlpha = 1; }
    else drawEnemy(o.e, 'n');
  }
  for (const p of parts) {
    if (p.type === 'swipe') { g.strokeStyle = p.c; g.beginPath(); g.arc(P.x, P.y - 12, 14, P.a - .9, P.a + .9); g.stroke(); continue; }
    if (p.type === 'spark' || p.type === 'smoke') { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
  }
  for (const t of tracers) { g.strokeStyle = `rgba(255,230,160,${t.life / 4})`; g.beginPath(); g.moveTo(t.x1, t.y1); g.lineTo(t.x2, t.y2); g.stroke(); }
  g.restore();

  drawLighting(sx, sy);

  for (const e of enemies) {
    const ex = e.x - sx, ey = e.y - sy; if (ex < -40 || ey < -10 || ex > W + 40 || ey > H + 70) continue;
    if (e.sound > 0 && !e.lit) { g.save(); g.globalAlpha = Math.min(.75, e.sound / 60) * Math.max(0, e.alpha); g.translate(-sx, -sy); drawEnemy(e, 'dark'); g.restore(); }
    const show = CB ? (e.lit || e.sound > 0) : (e.lit || e.sound > 0 || (e.alert > 0 && e.los));   // no turno: no escuro, só os olhos quando gemem
    if (show && e.alpha > .3) eyes(e, e.lit ? 1 : Math.max(.5, Math.min(1, e.sound / 40)));
  }
  g.strokeStyle = '#f2f2ec'; g.lineWidth = 1;
  for (const r of rings) {
    const k = 1 - r.r / r.max;
    if (r.z) {
      for (let i = 0; i < 3; i++) {
        const rr = r.r + i * 7; if (rr > r.max) continue;
        g.globalAlpha = k * .85;
        for (let s = 0; s < 4; s++) { const a0 = s * Math.PI / 2 + .25 + i * .4; g.beginPath(); g.arc(r.x - sx, r.y - sy, rr, a0, a0 + 1.05); g.stroke(); }
      }
    } else { g.globalAlpha = k * .22; g.beginPath(); g.arc(r.x - sx, r.y - sy, r.r, 0, 7); g.stroke(); }
  }
  g.globalAlpha = 1;
  if (P.light) {
    const ox = P.x, oy = P.y - 6;
    for (const mo of motes) {
      const d = dist(ox, oy, mo.x, mo.y); if (d < 20 || d > 170) continue;
      if (Math.abs(angDiff(P.a, Math.atan2(mo.y - oy, mo.x - ox))) > .32) continue;
      g.fillStyle = `rgba(255,250,225,${(.25 + .2 * Math.sin(mo.p * 3)) * (1 - d / 170)})`; g.fillRect(Math.round(mo.x - sx), Math.round(mo.y - sy), 1, 1);
    }
  }
  if (CB) drawCombatWorld(sx, sy);
  drawFloats(sx, sy);
  for (const it of items) {
    if (it.got) continue; const ix = Math.round(it.x - sx), iy = Math.round(it.y - sy); if (ix < 0 || iy < 0 || ix > W || iy > H) continue;
    if (((frame + it.ph * 40) | 0) % 100 < 10) { g.fillStyle = 'rgba(255,255,230,.85)'; g.fillRect(ix - 2, iy - 8, 5, 1); g.fillRect(ix, iy - 10, 1, 5); }
  }
  if (outdoor) drawWeather();
  if (nearAct && state === 'play') {
    const t = (TOUCH ? '' : '[E] ') + promptText(nearAct), w = ptw(t) + 8, px = Math.round(nearAct.x - sx - w / 2), py = Math.round(nearAct.y - sy - 12);
    g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(px, py, w, 10); g.fillStyle = 'rgba(255,240,190,.6)'; g.fillRect(px, py + 9, w, 1);
    ptext(t, px + 4, py + 3, 1, '#fff3c8', 'left', g, false);
  }
  drawFX(); if (state !== 'title') { drawHUD(); if (CB) drawCombatHUD(); }
  if (state === 'map') drawMap();
}
function drawWeather() {
  g.strokeStyle = 'rgba(170,190,210,.28)'; g.beginPath();
  for (const d of drops) {
    if (state === 'play' || state === 'title') { d.y += d.s; d.x -= d.s * .25; if (d.y > H + 10) { d.y = -10; d.x = rnd(0, W + 40); } if (d.x < -10) d.x = W + 10; }
    g.moveTo(Math.round(d.x), Math.round(d.y)); g.lineTo(Math.round(d.x - 2), Math.round(d.y + d.l));
  }
  g.stroke();
  g.fillStyle = 'rgba(190,210,225,.35)';
  for (let i = 0; i < 6; i++) g.fillRect(ri(0, W), ri(0, H), 1, 1);
  for (const f of fogs) {
    f.x += f.s; if (f.x - f.r > W) f.x = -f.r;
    const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); gr.addColorStop(0, 'rgba(150,165,175,.07)'); gr.addColorStop(1, 'rgba(150,165,175,0)');
    g.fillStyle = gr; g.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
  }
}
const LCOL = { red: [255, 25, 15, .22], amber: [255, 150, 30, .3], sodium: [255, 170, 80, .14], green: [60, 255, 120, .12] };
function drawLighting(sx, sy) {
  const amb = outdoor ? .86 : (power ? .82 : .9);
  dg.globalCompositeOperation = 'source-over';
  dg.fillStyle = outdoor ? `rgba(3,5,9,${amb})` : `rgba(2,3,5,${amb})`; dg.fillRect(0, 0, W, H);
  dg.globalCompositeOperation = 'destination-out';
  const cut = (x, y, r, k) => {
    const gr = dg.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(0,0,0,${k})`); gr.addColorStop(.6, `rgba(0,0,0,${k * .5})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    dg.fillStyle = gr; dg.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const ox = P.x, oy = P.y - 6, px = ox - sx, py = oy - sy;
  {
    const n = 140, Rv = outdoor ? 150 : 165; dg.beginPath();
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, d = castRay(ox, oy, a, Rv); const X = px + Math.cos(a) * d, Y = py + Math.sin(a) * d; i ? dg.lineTo(X, Y) : dg.moveTo(X, Y); }
    dg.closePath();
    const k = darkPulse > 0 ? .15 : (outdoor ? .42 : .5);
    const gr = dg.createRadialGradient(px, py, 10, px, py, Rv);
    gr.addColorStop(0, `rgba(0,0,0,${k + .1})`); gr.addColorStop(.55, `rgba(0,0,0,${k})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    dg.fillStyle = gr; dg.fill();
  }
  const vis = [];
  for (const L of lights) {
    if (L.need && !power) continue;
    if (darkPulse > 0 && L.col !== 'red') continue;
    const x = L.x - sx, y = L.y - sy; if (x < -L.r || y < -L.r || x > W + L.r || y > H + L.r) continue;
    let k = L.k;
    if (L.blink && ((frame >> 5) & 1)) k = 0;
    if (L.flick) { const t = frame + L.x; if (L.hard ? (Math.sin(t * .11) > .6 || Math.random() < .07) : Math.random() < .03) k *= .12; }
    if (k <= 0) continue;
    cut(x, y, L.r, k); vis.push([L, x, y, k]);
  }
  for (const f of flashes) cut(f.x - sx, f.y - sy, 120, .9);
  let cone = null;
  if (P.light) {
    const Rl = 215, span = .4, n = 70; cone = [];
    for (let i = 0; i <= n; i++) { const a = P.a - span + 2 * span * i / n, d = castRay(ox, oy, a, Rl); cone.push([px + Math.cos(a) * d, py + Math.sin(a) * d]); }
    dg.beginPath(); dg.moveTo(px, py); for (const [x, y] of cone) dg.lineTo(x, y); dg.closePath();
    const gr = dg.createRadialGradient(px, py, 6, px, py, Rl);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.65, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    dg.fillStyle = gr; dg.fill();
  }
  g.drawImage(dark, 0, 0);
  g.globalCompositeOperation = 'lighter';
  for (const [L, x, y, k] of vis) {
    const c = LCOL[L.col], gr = g.createRadialGradient(x, y, 0, x, y, L.r);
    gr.addColorStop(0, c ? `rgba(${c[0]},${c[1]},${c[2]},${c[3] * k / L.k})` : `rgba(210,225,215,${.05 * k / L.k})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - L.r, y - L.r, L.r * 2, L.r * 2);
  }
  if (cone) {
    g.beginPath(); g.moveTo(px, py); for (const [x, y] of cone) g.lineTo(x, y); g.closePath();
    const gr = g.createRadialGradient(px, py, 0, px, py, 215);
    gr.addColorStop(0, 'rgba(255,244,214,.3)'); gr.addColorStop(.5, 'rgba(255,244,214,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fill();
  }
  for (const f of flashes) { const fx = f.x - sx, fy = f.y - sy, gr = g.createRadialGradient(fx, fy, 0, fx, fy, 50); gr.addColorStop(0, 'rgba(255,210,130,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(fx - 50, fy - 50, 100, 100); g.fillStyle = '#fff2c0'; g.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 3, 3); }
  if (gateT > 0 && (frame >> 5) & 1) { g.fillStyle = 'rgba(255,20,10,.05)'; g.fillRect(0, 0, W, H); }
  g.globalCompositeOperation = 'source-over';
}
function drawFX() {
  if (P.hurtFx > 0) { const v = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(120,0,0,0)'); v.addColorStop(1, `rgba(150,0,0,${P.hurtFx / 28})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
  const v = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  if (P.hp < 35 && state === 'play') {   // vida baixa: bordas escuras pulsando
    const k = .45 + .2 * Math.sin(frame * .12), v2 = g.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, W * .6);
    v2.addColorStop(0, 'rgba(0,0,0,0)'); v2.addColorStop(1, `rgba(20,0,0,${k})`); g.fillStyle = v2; g.fillRect(0, 0, W, H);
  }
  if (whiteFlash > 0) { g.fillStyle = `rgba(255,255,240,${whiteFlash / 26})`; g.fillRect(0, 0, W, H); }
  if (state === 'play' && frame < 90) { g.fillStyle = `rgba(0,0,0,${1 - frame / 90})`; g.fillRect(0, 0, W, H); }
  if (fade > 0) { const a = fade > 100 ? 1 : fade / 100; g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, W, H); }
  if (card) {
    const a = Math.min(1, card.life / 40, (card.small ? 260 : 300) - card.life < 40 ? ((card.small ? 260 : 300) - card.life) / 40 : 1);
    g.globalAlpha = a;
    if (card.small) { ptext(card.l1, W / 2, H / 2 - 30, 2, '#d8d2c4', 'center'); ptext(card.l2, W / 2, H / 2 - 16, 1, '#9a948a', 'center'); }
    else { ptext(card.l1, W / 2, H / 2 - 22, 2, '#bdb6a8', 'center'); ptext(card.l2, W / 2, H / 2 - 4, 4, '#f0e8da', 'center'); }
    g.globalAlpha = 1;
  }
}
const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
function drawHUD() {
  g.fillStyle = P.hp < 35 && (frame & 16) ? '#ff5544' : '#e8e6e0';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) if (HEART[r][c] === '#') g.fillRect(8 + c, 8 + r, 1, 1);
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(19, 7, 72, 9);
  g.strokeStyle = '#e8e6e0'; g.strokeRect(19.5, 7.5, 71, 8);
  g.fillStyle = P.hp < 35 ? '#e8443a' : '#e8e6e0'; g.fillRect(21, 9, Math.round(68 * clamp(P.hp / 100, 0, 1)), 5);
  for (let i = 0; i < 4; i++) { g.fillStyle = (CB ? i < CB.fol : P.st > i * 25 + 5) ? (P.tired && !CB ? '#a66' : '#c9cec9') : 'rgba(255,255,255,.15)'; g.fillRect(19 + i * 10, 19, 8, 2); }
  if (!TOUCH) {
    let ix = 12;
    for (const [t, n] of [['bandage', P.inv.bandage], ['medkit', P.inv.medkit]]) { drawItem({ t }, ix, 31, g, true); ptext(n, ix + 7, 29, 1); ix += 22; }
  }
  let kx = TOUCH ? 12 : 58;
  for (const k of ['key', 'fuse']) if (P.keys.has(k)) { drawItem({ t: k }, kx, 31, g, true); kx += 14; }
  const wy = TOUCH ? 30 : 8, wx = W - 10;
  if (P.cur >= 0) {
    g.save(); g.translate(wx - 24, wy);
    if (P.cur === 0) { g.fillStyle = '#e8e6e0'; g.fillRect(4, 0, 18, 4); g.fillRect(14, 4, 6, 3); g.fillRect(15, 7, 5, 4); g.fillRect(12, 4, 1, 3); g.fillRect(10, 6, 3, 1); g.fillStyle = '#9a9890'; g.fillRect(5, 1, 14, 1); }
    else { g.fillStyle = '#e8e6e0'; g.fillRect(-4, 2, 22, 2); g.fillRect(14, 2, 10, 5); g.fillRect(6, 4, 6, 2); g.fillStyle = '#b08050'; g.fillRect(16, 3, 7, 3); }
    g.restore();
    ptext(P.rl > 0 ? 'RECARR.' : `${P.mag[P.cur]}/${P.res[P.cur]}`, wx, wy + 14, 1, P.mag[P.cur] === 0 && P.rl === 0 ? '#ff7a6a' : '#e8e6e0', 'right');
    if (P.rl > 0) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(wx - 30, wy + 21, 30, 1); g.fillStyle = '#e8e6e0'; g.fillRect(wx - 30, wy + 21, Math.round(30 * (1 - P.rl / WEAP[P.cur].rl)), 1); }
  } else ptext(P.hasLight ? 'SEM ARMA' : '', wx, wy + 4, 1, '#9a948a', 'right');
  if (P.hasLight && !P.light) ptext('LANTERNA OFF', wx, wy + 25, 1, '#888', 'right');
  if (!CB && (objBanner.life > 0 || gateT > 0 || bridge.armed && !bridge.broken)) {
    const a = gateT > 0 || (bridge.armed && !bridge.broken) ? 1 : Math.min(1, objBanner.life / 40);
    g.globalAlpha = a;
    const o = objective(), sc = ptw(o, 2) < W - 200 ? 2 : 1, w = ptw(o, sc) + 12;
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(Math.round(W / 2 - w / 2), 5, w, 5 * sc + 6);
    ptext(o, W / 2, 8, sc, gateT > 0 || bridge.armed && !bridge.broken ? '#ffd27a' : '#e8e2d4', 'center');
    g.globalAlpha = 1;
  }
  if (banner.life > 0 && !card) { const a = Math.min(1, banner.life / 30, (130 - banner.life) / 15); g.globalAlpha = a; ptext(banner.text, W / 2, 26, 2, '#efe9dc', 'center'); g.globalAlpha = 1; }
  if (hintBox.life > 0) {
    const a = Math.min(1, hintBox.life / 30), t = hintBox.text, w = ptw(t) + 14, hy = TOUCH ? 44 : H - 46;
    g.globalAlpha = a; g.fillStyle = 'rgba(10,12,14,.82)'; g.fillRect(Math.round(W / 2 - w / 2), hy - 4, w, 13); g.fillStyle = '#ffd27a'; g.fillRect(Math.round(W / 2 - w / 2), hy - 4, 2, 13);
    ptext(t, W / 2 + 1, hy, 1, '#f2ead6', 'center'); g.globalAlpha = 1;
  }
  if (!card) {
    let my = TOUCH ? H - 104 : (hintBox.life > 0 ? H - 64 : CB ? H - 34 : H - 24);
    my += 10; for (let i = msgs.length - 1; i >= 0; i--) { const m = msgs[i], sc = ptw(m.t, 2) < W - 120 ? 2 : 1; my -= sc === 2 ? 14 : 9; g.globalAlpha = Math.min(1, m.life / 30); ptext(m.t, W / 2, my, sc, m.c, 'center'); g.globalAlpha = 1; }
  }
  if (!TOUCH && state === 'play' && mouse.seen) { const x = Math.round(mouse.x), y = Math.round(mouse.y); g.fillStyle = 'rgba(255,240,200,.85)'; g.fillRect(x - 5, y, 3, 1); g.fillRect(x + 3, y, 3, 1); g.fillRect(x, y - 5, 1, 3); g.fillRect(x, y + 3, 1, 3); }
}
function drawMap() {
  g.fillStyle = 'rgba(0,0,0,.92)'; g.fillRect(0, 0, W, H);
  const X0 = 62, Y0 = 24, MWh = MW - X0, MHh = MH - Y0;
  const s = Math.max(2, Math.floor(Math.min((W - 20) / MWh, (H - 40) / MHh))), ox = Math.round((W - MWh * s) / 2), oy = 22;
  ptext('PLANTA DO HOSPITAL', W / 2, 8, 2, '#efe9dc', 'center');
  for (let y = Y0; y < MH; y++) for (let x = X0; x < MW; x++) {
    if (map[y][x] === 1) continue;
    g.fillStyle = visited[y][x] ? (map[y][x] === 4 ? '#2f3b37' : '#4f6660') : '#1e2624'; g.fillRect(ox + (x - X0) * s, oy + (y - Y0) * s, s, s);
  }
  for (const d of doors) if (!d.open) { g.fillStyle = '#d33'; g.fillRect(ox + (d.tx - X0) * s, oy + (d.ty - Y0) * s, d.w * s, d.h * s); }
  const SHORT = { 'Enfermaria A': 'ENF. A', 'Enfermaria B': 'ENF. B', 'Posto de Enfermagem': 'POSTO', 'Sala de Força': 'FORÇA', 'Necrotério': 'NECRO', 'Centro Cirúrgico': 'C.CIR.', 'Guarita': 'GUAR.', 'Recepção': 'RECEPÇÃO', 'Garagem': 'GARAGEM' };
  for (const r of rooms) {
    if (!r.name || r.style === 'corr') continue;
    let t = r.name.toUpperCase(); if (ptw(t) > r.w * s + 2) t = SHORT[r.name] || t; if (ptw(t) > r.w * s + 4) continue;
    ptext(t, ox + (r.x - X0 + r.w / 2) * s, oy + (r.y - Y0 + r.h / 2) * s - 2, 1, r.seen ? '#cfd8d2' : '#5d6863', 'center');
  }
  if ((frame >> 4) & 1 && P.x > X0 * TS) { g.fillStyle = '#ff5'; g.fillRect(ox + Math.round((P.x / TS - X0) * s) - 1, oy + Math.round((P.y / TS - Y0) * s) - 1, 3, 3); }
  ptext('> ' + objective(), W / 2, H - 12, 1, '#e0d8c6', 'center');
}

/* ---------- loop ---------- */
let last = performance.now(), acc = 0;
function loop(now) {
  acc += Math.min(100, now - last); last = now;
  while (acc >= 1000 / 60) {
    if (state === 'play') update();
    else { frame++; if (state === 'title') titleTick(); }
    acc -= 1000 / 60;
  }
  render();
  requestAnimationFrame(loop);
}
function titleTick() {
  P.a = Math.PI * .5 + Math.sin(frame * .01) * .8; P.light = true;
  for (const e of enemies) if (e.sound > 0) e.sound--;
  if (frame % 150 === 0) { const e = enemies.find(e => !e.passive && dist(e.x, e.y, P.x, P.y) < 280); if (e) zSound(e); }
  for (const r of rings) r.r += .7; rings = rings.filter(r => r.r < r.max);
  for (const mo of motes) { mo.x += mo.vx; mo.y += mo.vy; mo.p += .02; }
  cam.x = P.x - W / 2 + 30; cam.y = P.y - 14 - H / 2 + 10;
}
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pauseGame(); });
buildLevel(); P.x = 40 * TS; P.y = 29 * TS + 8; outdoor = true;
titleScreen();
requestAnimationFrame(loop);
// ferramentas de teste: abra index.html?debug
if (location.search.includes('debug')) window.DBG = {
  P: () => P, F: () => F, state: () => state, CB: () => CB, log: TB_LOG, force: FORCE,
  cb: () => CB && { round: CB.round, phase: CB.phase, kind: CB.kind, fol: CB.fol, aim: CB.aim, target: CB.target, grab: P.grab, lmode: CB.lmode, hp: P.hp,
    acting: acting().map(e => ({ id: e.id, kind: e.kind, d: Math.round(edist(e)), hp: e.hp, agit: e.agit, stunR: e.stunR, lit: isLitE(e), chance: tierOf(hitChance(e)) })) },
  spawn: (t, x, y, alert = 0, tag) => { const e = mkEnemy(t, x, y, tag); e.alert = alert; e.base = -1; enemies.push(e); return e.id; },
  en: id => enemies.find(e => e.id === id), near: () => targetList().map(e => ({ id: e.id, kind: e.kind, d: Math.round(edist(e)), alert: e.alert > 0, inCB: e.inCB })),
  clear: (r = 1e9) => { enemies = enemies.filter(e => e.passive || edist(e) > r); if (CB && !acting().length) endCombat(false); },
  act: (a, id) => doAction(a, id != null ? { point: enemies.find(e => e.id === id) } : undefined), avail: a => avail(a), engage: m => engage(m),
  start: (kind, id) => startCombat(kind, enemies.find(e => e.id === id)), target: id => { CB.target = id; }, ghost: (dx, dy) => { CB.ghost = { x: P.x + dx, y: P.y + dy }; },
  screen: (id) => { const e = enemies.find(x => x.id === id); return e && { x: e.x - cam.rx, y: e.y - 10 - cam.ry }; }, cam: () => ({ x: cam.rx, y: cam.ry, W, H }),
  nearAct: () => nearAct && nearAct.kind, obj2: () => objective(), obj: () => objective(), bridge: () => bridge,
  tp: (x, y) => { P.x = x * TS + 8; P.y = y * TS + 8; cam.x = P.x - W / 2; cam.y = P.y - H / 2; },
  take: t => { const it = items.find(i => i.t === t && !i.got); if (it) take(it); }, use: () => { P.useCd = 0; nearAct = findNear(); doUse(); },
  god: () => { P.hp = 1e6; }, enemies: () => enemies.length, gate: () => gateT, close: () => closeModal(),
};
})();
