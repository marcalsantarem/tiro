/* =========================================================
   O HOSPITAL — Capítulo 1 (protótipo v2)
   Survival horror top-down em pixel art (visão 3/4)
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
const TS = 16, MW = 56, MH = 46;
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
  '(':'.#.|#..|#..|#..|.#.', ')':'.#.|..#|..#|..#|.#.', '>':'#..|.#.|..#|.#.|#..', "'":'.#.|.#.|...|...|...', ' ':'...|...|...|...|...',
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
  let x0 = align === 'center' ? Math.round(x - w / 2) : align === 'right' ? Math.round(x - w) : Math.round(x);
  y = Math.round(y);
  for (const pass of shadow ? [0, 1] : [1]) {
    ctx.fillStyle = pass ? col : 'rgba(0,0,0,.85)';
    const o = pass ? 0 : sc; let cx = x0;
    for (const ch of s) { glyph(ctx, ch, cx + o, y + o, sc); cx += 4 * sc; }
  }
  return w;
}

/* ---------- dados da fase ---------- */
const ROOMS = [
  ['enf1', 2, 2, 12, 8, 'ward', 'Enfermaria 1'],
  ['enf2', 16, 2, 10, 8, 'ward', 'Enfermaria 2'],
  ['farm', 28, 2, 8, 8, 'pharm', 'Farmácia'],
  ['seg', 38, 2, 10, 8, 'sec', 'Segurança'],
  ['corrN', 2, 12, 52, 3, 'corr', 'Corredor Norte'],
  ['cc', 2, 17, 14, 11, 'or', 'Centro Cirúrgico'],
  ['corrC', 18, 15, 3, 19, 'corr', 'Corredor Central'],
  ['sag', 23, 17, 31, 14, 'lobby', 'Saguão'],
  ['corrS', 2, 31, 19, 3, 'corr', 'Corredor Sul'],
  ['necro', 2, 36, 9, 8, 'morgue', 'Necrotério'],
  ['forca', 13, 36, 8, 8, 'maint', 'Sala de Força'],
];
const OPENINGS = [[7,10,2,2],[20,10,2,2],[31,10,2,2],[8,15,2,2],[44,15,3,2],[16,21,2,2],[21,25,2,2],[6,34,2,2],[16,34,2,2]];
const DOORS = [
  { tx: 42, ty: 10, w: 2, h: 2, lock: 'key', name: 'Segurança' },
  { tx: 37, ty: 31, w: 3, h: 2, lock: 'exit', name: 'Saída' },
];
const PROPS = [
  ['bed',3,2,3,2],['bed',10,2,3,2],['bed',3,7,3,2],['bed',10,7,3,2],['cart',13,4,1,1],
  ['bed',17,2,3,2],['bed',23,2,3,2],['bed',17,7,3,2],['bed',23,7,3,2],
  ['shelf',28,2,3,1],['shelf',33,2,3,1],['counter',29,6,5,1],
  ['desk',40,3,4,2],['locker',45,2,3,1],
  ['gurney',12,12,2,1],['gurney',36,14,2,1],['cart',50,13,1,1],
  ['optable',7,21,3,2],['cabinet',2,17,2,1],['cabinet',13,17,2,1],['cart',11,22,1,1],['gurney',3,25,2,1],
  ['counter',27,19,8,1],['counter',34,20,1,2],['chairs',40,24,5,1],['chairs',47,24,5,1],['chairs',40,27,5,1],['chairs',47,27,5,1],['plant',24,29,1,1],['plant',53,18,1,1],
  ['autopsy',4,38,2,1],['autopsy',8,38,2,1],['autopsy',4,41,2,1],
  ['generator',14,40,3,2],['elec',18,40,2,2],
];
const ITEMS = [
  ['doc',5,5,'prontuario'],['bandage',13,6],
  ['ammo',24,5],['hal',16,5],['doc',21,5,'bilhete'],
  ['hal',29,4],['hal',34,4],['medkit',31,8],['doc',35,8,'farmacia'],
  ['shotgun',39,6],['shells',46,6],['doc',44,8,'seguranca'],
  ['ammo',26,13],['bandage',48,12],
  ['key',9,24],['doc',13,26,'cirurgia'],['ammo',3,19],['medkit',14,20],
  ['doc',30,18,'recepcao'],['ammo',50,20],['shells',25,28],['bandage',44,29],
  ['ammo',19,28],
  ['ammo',5,32],['hal',14,32],
  ['fuse',9,42],['medkit',3,43],['shells',6,43],['doc',10,37,'legista'],
  ['doc',14,37,'forca'],['ammo',20,43],
];
const ENEMIES = [
  ['w',14,13],['w',24,12],['r',34,13],['w',40,14],['w',52,13],
  ['w',23,5],['w',19,6],['w',33,8],['w',39,8],['w',46,8],
  ['w',4,20],['w',12,25],['r',14,18],['w',5,27],
  ['w',30,23],['w',36,27],['w',45,21],['r',51,29],['w',26,26],['w',49,18],
  ['w',19,20],['w',19,30],['w',8,32],['r',16,32],
  ['w',3,37],['w',9,40],['w',19,38],
];
const AMBUSH = [['w',3,36],['w',10,36],['r',7,43],['w',2,32],['r',20,32]];
const HORDE = [['b',38,24],['w',45,17],['r',46,18],['w',19,16],['w',20,17],['r',3,13],['w',30,28],['w',50,29],['w',26,18]];
const FUSEBOX = { x: 19 * TS + 8, y: 36 * TS + 4 };
const EXIT_TIME = 40 * 60;

const DOCS = {
  prontuario: ['Prontuário', 'PACIENTE NÃO IDENTIFICADO\nHomem, cerca de 30 anos. Trazido da estrada de acesso após acidente de carro. Cortes no braço.\n\nExposição confirmada na chegada.\nConduta: HALDIVAX 20 mg. Repetir a cada 6 horas.\n\nObs.: sem documentos. Ninguém veio buscá-lo.'],
  bilhete: ['Bilhete amassado', 'Mãe,\nse você ler isso, eu tomei a injeção como mandaram. Disseram que é só pra segurar até a Halden mandar a cura.\n\nMas o homem da cama 4 parou de responder hoje cedo. Ele continua de olhos abertos.'],
  farmacia: ['Halden — memorando interno', 'CONFIDENCIAL\n\nO Haldivax deve ser aplicado em todos os expostos. Ele retarda a progressão, mas não a reverte.\n\nA origem do agente não deve ser discutida com a equipe local.\nA cidade permanece isolada até nova avaliação.'],
  seguranca: ['Registro de segurança — 23h40', 'Pontes fechadas. Telefones mudos desde as 22h.\n\nA Halden mandou travar as portas de aço do Saguão. Sem energia, ninguém entra e ninguém sai.\n\nDeixei a escopeta no armário. Que Deus nos ajude.'],
  cirurgia: ['Anotação do Dr. Moura', 'O Haldivax não cura. Ele só segura. Cada dose compra algumas horas.\n\nA Halden sabia disso desde o começo e mesmo assim chamou de "tratamento".\n\nSe eu não voltar: a chave da Segurança está comigo. Lá tem armas.'],
  recepcao: ['Aviso à recepção', 'ATENÇÃO\n\nPortas de aço do Saguão travadas por ordem da Halden.\nA liberação depende do quadro de força (Corredor Sul).\n\nNenhum paciente recebe alta até segunda ordem.'],
  legista: ['Relatório do legista', 'Os corpos não esfriam como deveriam. Três se levantaram durante a noite.\n\nAlguém da Halden escondeu o fusível do quadro geral aqui embaixo.\n\nNÃO ABRAM AS GAVETAS.'],
  forca: ['Ordem de serviço', 'Retirar o fusível principal do quadro e guardar no Necrotério.\nOrdem da Halden: manter o Saguão selado.\n\nRecado a lápis no verso:\n"O diretor ficou lá dentro com os primeiros casos."'],
};
const NDOCS = Object.keys(DOCS).length;

const WEAP = [
  { id: 'pistol', name: 'Pistola', cap: 12, cd: 11, rl: 48, dmg: 2, pel: 1, spread: .035, range: 250, noise: 200, kick: 2.5 },
  { id: 'shotgun', name: 'Escopeta', cap: 6, cd: 40, rl: 80, dmg: 1.7, pel: 7, spread: .2, range: 150, noise: 260, kick: 7 },
];
const ETYPE = {
  w: { hp: 5, r: 5, sp: .5, asp: .78, dmg: 10, hr: 8, hy: 9 },
  r: { hp: 3, r: 5, sp: .4, asp: 1.65, dmg: 7, hr: 8, hy: 9 },
  b: { hp: 70, r: 9, sp: .4, asp: .72, dmg: 26, hr: 15, hy: 20 },
};

/* ---------- paletas dos personagens ---------- */
const PAL_PLAYER = { top: '#30353d', hi: '#4a525e', dk: '#1c1f25', pants: '#272b33', pantsDk: '#1a1d22', boot: '#111214', skin: '#c8987a', skinDk: '#9e735c',
  hair: '#221a15', pack: '#454d3a', packHi: '#5c6749', strap: '#16181b', eye: '#1a1210', belt: '#141518' };
const ZSKIN = { skin: '#7f8b74', skinDk: '#5c6655', hair: '#2b2a25', pants: '#3a3834', pantsDk: '#2a2825', boot: '#1e1d1b', eye: '#ff2a1a', belt: '#2a2a28' };
const PAL_Z = [
  { ...ZSKIN, top: '#5e707c', hi: '#74878f', dk: '#465460', stain: [[9,2],[10,3],[13,5],[12,6],[8,6]] },
  { ...ZSKIN, top: '#6e7a6f', hi: '#849185', dk: '#545e55', stain: [[14,1],[13,2],[9,5],[10,6]] },
  { ...ZSKIN, top: '#7c776a', hi: '#938d7f', dk: '#615c51', stain: [[11,2],[11,3],[12,4],[8,7],[15,6]] },
];
const PAL_R = { ...ZSKIN, skin: '#8b907c', skinDk: '#666b5a', top: '#3e3633', hi: '#544a45', dk: '#2a2422', stain: [[9,1],[10,2],[14,3],[13,4],[12,6],[9,6]] };
const PAL_B = { ...ZSKIN, skin: '#74816a', skinDk: '#56604e', top: '#cdc9be', hi: '#e6e2d8', dk: '#a29d92', pants: '#2f3034', pantsDk: '#202125', belt: '#8a857a',
  stain: [[9,1],[10,1],[10,2],[11,3],[12,3],[14,5],[13,6],[8,5],[9,7],[15,2]] };

/* ---------- sprites (gerados em pixel art e guardados em cache) ---------- */
const sprCache = new Map();
function paintChar(c, kind, d, f, p) {
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const step = [0, 1, 0, -1][f], b = (f & 1) ? -1 : 0, zomb = kind !== 'player';
  // pernas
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
  // tronco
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
  // cabeça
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
  // braços dos infectados (esticados para a frente)
  if (zomb) {
    const sw = f === 1 ? 1 : f === 3 ? -1 : 0;
    if (d === 0) { R(6, ty + 2, 2, 7 + sw, p.skin); R(16, ty + 2, 2, 7 - sw, p.skin); R(6, ty + 8 + sw, 2, 2, p.skinDk); R(16, ty + 8 - sw, 2, 2, p.skinDk); }
    else if (d === 1) { R(6, ty, 2, 4, p.skin); R(16, ty, 2, 4, p.skin); }
    else { R(13, ty + 1, 7 + sw, 2, p.skin); R(19 + sw, ty + 1, 2, 2, p.skinDk); R(13, ty + 4, 6 - sw, 2, p.skinDk); }
  } else {
    // braço livre do jogador
    if (d === 0) { R(6, ty + 1, 1, 7, p.top); R(6, ty + 8, 1, 1, p.skin); }
    else if (d === 1) { R(17, ty + 1, 1, 7, p.top); }
  }
}
function sprite(kind, pal, palId, dir, f, variant) {
  const key = `${kind}|${palId}|${dir}|${f}|${variant}`;
  let s = sprCache.get(key); if (s) return s;
  const big = kind === 'b';
  const base = document.createElement('canvas'); base.width = 24; base.height = 32;
  const c = base.getContext('2d');
  if (dir === 3) { c.translate(24, 0); c.scale(-1, 1); }
  paintChar(c, kind, dir === 3 ? 2 : dir, f, pal);
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (variant !== 'n') { c.globalCompositeOperation = 'source-atop'; c.fillStyle = variant === 'hit' ? 'rgba(255,255,255,.85)' : 'rgba(6,8,10,.8)'; c.fillRect(0, 0, 24, 32); }
  if (big) { s = document.createElement('canvas'); s.width = 48; s.height = 64; const c2 = s.getContext('2d'); c2.imageSmoothingEnabled = false; c2.drawImage(base, 0, 0, 48, 64); }
  else s = base;
  sprCache.set(key, s);
  return s;
}
const dirOf = a => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(c) > Math.abs(s) * .9 ? (c > 0 ? 2 : 3) : (s > 0 ? 0 : 1); };

/* ---------- estado ---------- */
let state = 'title', frame = 0, hitstop = 0;
let map, ftype, lockG, visited, props, doors, items, enemies, lights, rooms;
let P, cam = { x: 0, y: 0 }, shake = 0, power = false, exitT = -1, bossDead = false;
let parts = [], tracers = [], rings = [], msgs = [], flashes = [], hallu = [], motes = [];
let stats = { kills: 0, docs: 0, t0: 0 };
let curRoom = null, banner = { text: '', life: 0 }, objBanner = { text: '', life: 0 }, nearAct = null, eid = 0, whiteFlash = 0, darkPulse = 0;
const flowD = new Int16Array(MW * MH), FQ = new Int32Array(MW * MH);
const DIR8 = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const grid = v => Array.from({ length: MH }, () => new Array(MW).fill(v));

function mkEnemy(t, tx, ty) {
  const s = ETYPE[t], palId = t === 'w' ? ri(0, 2) : 0;
  return { id: eid++, type: t, x: tx * TS + 8, y: ty * TS + 10, hp: s.hp, max: s.hp, r: s.r, hr: s.hr, hy: s.hy, dmg: s.dmg, sp: s.sp, asp: s.asp,
    pal: t === 'w' ? PAL_Z[palId] : t === 'r' ? PAL_R : PAL_B, palId, kind: t === 'b' ? 'b' : 'z',
    face: rnd(0, 6.28), anim: rnd(0, 4), alert: 0, atk: 0, stun: 0, hit: 0, los: false, wt: ri(20, 120), wa: 0, wm: false, sound: 0, snd: ri(60, 300), lit: false };
}

/* ---------- construção ---------- */
function buildLevel() {
  map = grid(1); ftype = grid(null); lockG = grid(0); visited = grid(0);
  rooms = ROOMS.map(r => ({ id: r[0], x: r[1], y: r[2], w: r[3], h: r[4], style: r[5], name: r[6], seen: false }));
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { map[y][x] = 0; ftype[y][x] = r.style; }
  for (const [x0, y0, w, h] of OPENINGS) for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { map[y][x] = 0; ftype[y][x] = 'corr'; }
  doors = DOORS.map(d => ({ ...d, open: false, prog: 0 }));
  for (const d of doors) for (let y = d.ty; y < d.ty + d.h; y++) for (let x = d.tx; x < d.tx + d.w; x++) { map[y][x] = 0; ftype[y][x] = 'corr'; lockG[y][x] = 1; }
  props = PROPS.map(p => ({ t: p[0], x: p[1], y: p[2], w: p[3], h: p[4] }));
  for (const p of props) for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) map[y][x] = 4;
  items = ITEMS.map(a => ({ t: a[0], x: a[1] * TS + 8, y: a[2] * TS + 9, doc: a[3], got: false, ph: rnd(0, 6) }));
  enemies = ENEMIES.map(a => mkEnemy(a[0], a[1], a[2]));
  lights = [];
  for (const r of rooms) {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (r.style === 'corr') {
      const horiz = r.w > r.h, len = horiz ? r.w : r.h;
      for (let i = 3; i < len; i += 11) {
        const lx = horiz ? r.x + i : cx, ly = horiz ? cy : r.y + i;
        lights.push({ x: lx * TS, y: ly * TS, r: 42, k: .5, red: true, need: false });
        lights.push({ x: (horiz ? lx + 5 : lx) * TS, y: (horiz ? ly : ly + 5) * TS, r: 70, k: .55, need: true, flick: Math.random() < .3 });
      }
    } else lights.push({ x: cx * TS, y: cy * TS, r: Math.max(r.w, r.h) * 7 + 26, k: .6, need: true, flick: Math.random() < .3 });
  }
  lights.push({ x: 7.5 * TS, y: 4 * TS, r: 70, k: .55, need: false, flick: true });             // lâmpada quebrada da Enfermaria 1
  lights.push({ x: 31 * TS, y: 21 * TS, r: 120, k: .55, need: false, flick: true, hard: true }); // saguão piscando
  lights.push({ x: 8.5 * TS, y: 22 * TS, r: 70, k: .75, need: false, flick: true, hard: true });  // foco cirúrgico
  power = false; exitT = -1; bossDead = false;
  P = { x: 7 * TS + 8, y: 5 * TS + 10, a: Math.PI / 2, hp: 100, st: 100, inf: 24, light: true, tired: false,
    cur: 0, has: [true, false], mag: [12, 0], res: [24, 0], cd: 0, rl: 0, iframe: 0, hurtFx: 0, anim: 0, dry: 0,
    inv: { bandage: 0, medkit: 0, hal: 1 }, keys: new Set(), flags: {}, useCd: 0, moving: false };
  parts = []; tracers = []; rings = []; msgs = []; flashes = []; hallu = [];
  motes = Array.from({ length: 50 }, () => ({ x: P.x + rnd(-200, 200), y: P.y + rnd(-140, 140), vx: rnd(-.08, .08), vy: rnd(-.05, .05), p: rnd(0, 6) }));
  stats = { kills: 0, docs: 0, t0: performance.now() };
  curRoom = null; banner = { text: '', life: 0 }; objBanner = { text: '', life: 0 }; whiteFlash = 0; darkPulse = 0;
  cam.x = P.x - W / 2; cam.y = P.y - 14 - H / 2;
  renderStatic();
  computeFlow();
}

/* ---------- colisão / visão ---------- */
const isWallT = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || map[y][x] === 1 || lockG[y][x] === 1;
function solidPx(px, py) {
  const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true;
  return map[ty][tx] !== 0 || lockG[ty][tx] === 1;
}
const lightBlock = (px, py) => isWallT(Math.floor(px / TS), Math.floor(py / TS));
function blocked(x, y, r) {
  return solidPx(x - r, y - r) || solidPx(x + r - .01, y - r) || solidPx(x - r, y + r - .01) || solidPx(x + r - .01, y + r - .01);
}
function moveEnt(o, dx, dy, r) {
  if (!blocked(o.x + dx, o.y, r)) o.x += dx;
  if (!blocked(o.x, o.y + dy, r)) o.y += dy;
}
function los(x1, y1, x2, y2) {
  const d = dist(x1, y1, x2, y2), n = Math.ceil(d / 4);
  for (let i = 1; i < n; i++) { const t = i / n; if (lightBlock(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return false; }
  return true;
}
const isFace = (tx, ty) => isWallT(tx, ty) && ty + 1 < MH && !isWallT(tx, ty + 1);
function castRay(x, y, a, max) {
  const c = Math.cos(a), s = Math.sin(a); let d = 0;
  while (d < max) {
    d += 3;
    const hx = x + c * d, hy = y + s * d, tx = Math.floor(hx / TS), ty = Math.floor(hy / TS);
    if (isWallT(tx, ty)) {
      if (s < -.12 && isFace(tx, ty)) { // ilumina a face da parede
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

/* ---------- áudio sintetizado ---------- */
let AC = null, master = null, NB = null, alarmOsc = null;
function ensureAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = .55; master.connect(AC.destination);
    NB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160;
    const ag = AC.createGain(); ag.gain.value = .06; lp.connect(ag); ag.connect(master);
    for (const f of [46, 46.6, 69.4]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); }
    const ns = AC.createBufferSource(); ns.buffer = NB; ns.loop = true;
    const nf = AC.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 450; nf.Q.value = .7;
    const ng = AC.createGain(); ng.gain.value = .014; ns.connect(nf); nf.connect(ng); ng.connect(master); ns.start();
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
    case 'hurt': tone('sawtooth', 220, 70, .25, .3); nz('lowpass', 900, .15, .3); break;
    case 'hit': nz('lowpass', 900, .08, .32 * v); tone('sine', 120, 60, .08, .2 * v); break;
    case 'groan': { const f = rnd(70, 115); tone('sawtooth', f, f * .7, rnd(.6, 1.1), .12 * v); tone('sine', f * 2.01, f * 1.3, .8, .05 * v); break; }
    case 'scream': tone('sawtooth', 430, 160, .5, .18 * v); nz('bandpass', 1400, .4, .12 * v, 0, 4); break;
    case 'roar': tone('sawtooth', 70, 38, 1.4, .45 * v); nz('lowpass', 300, 1.2, .45 * v); break;
    case 'die': tone('sawtooth', 140, 50, .45, .15 * v); nz('lowpass', 500, .2, .2 * v); break;
    case 'step': nz('lowpass', 320, .05, .06); break;
    case 'heal': tone('sine', 520, 780, .25, .15); break;
    case 'hal': nz('highpass', 3500, .3, .25); tone('sine', 300, 900, .4, .1, .1); break;
    case 'power': tone('sawtooth', 45, 140, 1.3, .25); nz('lowpass', 2000, .3, .4, 1.1); break;
    case 'alarm': tone('square', 640, 0, .3, .07); tone('square', 480, 0, .3, .07, .32); break;
    case 'heart': tone('sine', 60, 40, .12, .5); tone('sine', 55, 38, .12, .4, .18); break;
    case 'whisper': nz('bandpass', rnd(1500, 3000), 1.1, .07, 0, 9); break;
    case 'error': tone('square', 160, 0, .22, .12); break;
    case 'beep': tone('square', 1000, 0, .05, .07); break;
    case 'drawer': nz('lowpass', 700, .5, .5); tone('square', 90, 70, .4, .15); break;
  }
}

/* ---------- cenário estático (piso, paredes, móveis) ---------- */
const FLOOR = {
  ward:   { a: '#78827c', b: '#737d77', g: '#565f5b' },
  corr:   { a: '#6f7471', b: '#6b706d', g: '#4f5451' },
  or:     { a: '#87938f', b: '#828e8a', g: '#626d6a' },
  pharm:  { a: '#7b847e', b: '#767f79', g: '#59625c' },
  sec:    { a: '#5d5a54', b: '#595650', g: '#45423d' },
  lobby:  { a: '#7c7365', b: '#776e60', g: '#5a5246' },
  morgue: { a: '#6c7a80', b: '#68757b', g: '#4e5a60' },
  maint:  { a: '#5d605b', b: '#5a5d58', g: '#4a4d48' },
};
const FACE = {
  ward: { c: '#8c9289', w: '#4a5d57' }, corr: { c: '#878a83', w: '#525e59' }, or: { c: '#9da6a2', w: '#55807a' },
  pharm: { c: '#8e968d', w: '#4a5d57' }, sec: { c: '#78746a', w: '#47443d' }, lobby: { c: '#948b7a', w: '#5f5140' },
  morgue: { c: '#8a979d', w: '#4a6068' }, maint: { c: '#72756d', w: '#474a45' },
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
function renderStatic() {
  R(0, 0, stat.width, stat.height, '#060708');
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const px = x * TS, py = y * TS;
    if (map[y][x] === 1) {
      if (y + 1 < MH && map[y + 1][x] !== 1) {
        const F = FACE[ftype[y + 1][x] || 'corr'];
        R(px, py, 16, 16, F.c);
        for (let i = 0; i < 14; i++) R(px + ri(0, 15), py + ri(2, 10), 1, 1, `rgba(0,0,0,${rnd(.04, .13)})`);
        for (let i = 0; i < 5; i++) R(px + ri(0, 15), py + ri(2, 10), 1, 1, 'rgba(255,255,255,.07)');
        R(px, py, 16, 1, '#252a29'); R(px, py + 1, 16, 1, '#3e4543'); R(px, py + 2, 16, 1, 'rgba(0,0,0,.16)');
        R(px, py + 11, 16, 1, 'rgba(0,0,0,.25)'); R(px, py + 12, 16, 3, F.w); R(px, py + 12, 16, 1, shade(F.w, .14)); R(px, py + 15, 16, 1, '#1b1e1d');
        if (x % 2 === 0) R(px, py + 2, 1, 9, 'rgba(0,0,0,.08)');
        if (Math.random() < .3) { const gr = sg.createLinearGradient(0, py + 2, 0, py + 11); gr.addColorStop(0, 'rgba(45,38,26,.38)'); gr.addColorStop(1, 'rgba(45,38,26,0)'); sg.fillStyle = gr; sg.fillRect(px + ri(0, 8), py + 2, ri(4, 8), 9); }
        if (Math.random() < .45) { const dx = px + ri(1, 14), L = ri(3, 10); R(dx, py + 2, 1, L, Math.random() < .65 ? 'rgba(84,18,14,.85)' : 'rgba(70,60,40,.5)'); if (Math.random() < .5) R(dx - 1, py + 2, 3, 2, 'rgba(84,18,14,.8)'); }
        if (Math.random() < .12) { const dx = px + ri(2, 10), dy = py + ri(4, 7); R(dx, dy, 3, 3, 'rgba(84,18,14,.75)'); R(dx + 1, dy - 1, 1, 1, 'rgba(84,18,14,.75)'); R(dx + 3, dy, 1, 1, 'rgba(84,18,14,.75)'); for (let k = 0; k < 4; k++) R(dx + ri(0, 2), dy + 3 + k, 1, 1, 'rgba(84,18,14,.6)'); }
        if (Math.random() < .08) { sg.strokeStyle = 'rgba(0,0,0,.35)'; sg.beginPath(); sg.moveTo(px + ri(2, 14), py + 2); sg.lineTo(px + ri(2, 14), py + 6); sg.lineTo(px + ri(2, 14), py + 10); sg.stroke(); }
      } else {
        R(px, py, 16, 16, '#0a0c0d');
        for (let i = 0; i < 3; i++) R(px + ri(1, 14), py + ri(1, 14), 1, 1, '#121516');
        const fl = (xx, yy) => xx >= 0 && yy >= 0 && xx < MW && yy < MH && map[yy][xx] !== 1;
        if (fl(x - 1, y)) R(px, py, 1, 16, '#252b2c');
        if (fl(x + 1, y)) R(px + 15, py, 1, 16, '#252b2c');
        if (fl(x, y - 1)) R(px, py, 16, 1, '#252b2c');
        if (y + 2 < MH && map[y + 1][x] === 1 && map[y + 2][x] !== 1) R(px, py + 15, 16, 1, '#30383a');
      }
    } else {
      const F = FLOOR[ftype[y][x] || 'corr'];
      R(px, py, 16, 16, ((x + y) & 1) ? F.a : F.b);
      R(px, py, 16, 1, F.g); R(px, py, 1, 16, F.g);
      R(px + 1, py + 1, 15, 1, 'rgba(255,255,255,.05)'); R(px + 1, py + 1, 1, 15, 'rgba(255,255,255,.035)');
      for (let i = 0; i < 9; i++) R(px + ri(1, 15), py + ri(1, 15), 1, 1, Math.random() < .55 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.035)');
      if (Math.random() < .06) { sg.strokeStyle = 'rgba(0,0,0,.28)'; sg.beginPath(); sg.moveTo(px + ri(2, 14) + .5, py + 1); sg.lineTo(px + ri(2, 14) + .5, py + ri(6, 12)); sg.lineTo(px + ri(2, 14) + .5, py + 15); sg.stroke(); }
    }
  }
  // sujeira, sombras e sangue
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
  // oclusão nas bordas das paredes
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (map[y][x] === 1) continue;
    const px = x * TS, py = y * TS;
    if (y > 0 && map[y - 1][x] === 1) { const gr = sg.createLinearGradient(0, py, 0, py + 7); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = gr; sg.fillRect(px, py, 16, 7); }
    if (x > 0 && map[y][x - 1] === 1) R(px, py, 3, 16, 'rgba(0,0,0,.3)');
    if (x < MW - 1 && map[y][x + 1] === 1) R(px + 13, py, 3, 16, 'rgba(0,0,0,.25)');
  }
  for (const p of props) drawProp(p);
  // decoração nas paredes
  const face = (x, y) => y + 1 < MH && map[y][x] === 1 && map[y + 1][x] !== 1;
  for (const [x, y] of [[4, 1], [18, 1], [25, 16], [4, 16], [47, 16], [3, 30]]) if (face(x, y)) { const px = x * TS, py = y * TS; R(px + 2, py + 3, 12, 8, '#3a3328'); R(px + 3, py + 4, 4, 5, '#d9d4c3'); R(px + 8, py + 4, 5, 3, '#cfc7b0'); R(px + 4, py + 5, 2, 1, '#777'); R(px + 9, py + 5, 3, 1, '#8a3a30'); }
  for (let x = 38; x < 48; x++) if (face(x, 1) && x % 2 === 0) { const px = x * TS, py = TS; R(px + 2, py + 3, 12, 8, '#0d1726'); R(px + 3, py + 4, 10, 2, '#1c2c44'); R(px + 7, py + 3, 1, 8, '#555'); }
  for (let x = 2; x < 11; x++) if (face(x, 35)) { const px = x * TS, py = 35 * TS; for (const [ox, oy] of [[1, 2], [9, 2]]) { R(px + ox, py + oy, 6, 8, '#9aa7ac'); R(px + ox, py + oy, 6, 1, '#c2ccd0'); R(px + ox + 2, py + oy + 4, 2, 1, '#4c575b'); } }
  { const px = 19 * TS, py = 35 * TS; R(px + 2, py + 2, 12, 10, '#3e4440'); R(px + 3, py + 3, 10, 1, '#5a625d'); R(px + 3, py + 5, 10, 2, '#e0c040'); R(px + 5, py + 8, 6, 3, '#1a1d1b'); }
  const sign = (t, x, y, bg = '#1f3b36') => { const w = ptw(t) + 6; R(x * TS, y * TS + 3, w, 9, '#0e1412'); R(x * TS + 1, y * TS + 4, w - 2, 7, bg); ptext(t, x * TS + 3, y * TS + 5, 1, '#dfe6e1', 'left', sg, false); };
  sign('ENFERMARIA 1', 9, 11); sign('ENFERMARIA 2', 22, 11); sign('FARMÁCIA', 33, 11); sign('SEGURANÇA', 44, 11);
  sign('C. CIRÚRGICO', 10, 16); sign('SAGUÃO', 47, 16, '#1d4a2a'); sign('NECROTÉRIO', 8, 35); sign('FORÇA', 13, 35, '#4a3d1d');
}
function drawProp(p) {
  const x = p.x * TS, y = p.y * TS, w = p.w * TS, h = p.h * TS;
  R(x + 3, y + 5, w - 2, h - 3, 'rgba(0,0,0,.35)');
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
    case 'gurney':
      R(x + 2, y + 4, w - 4, 8, '#9aa3a3'); R(x + 3, y + 5, w - 6, 6, '#d5d6cd'); R(x + 3, y + 5, w - 6, 1, '#eeeee6');
      splat(x + w / 2, y + 8, 4); R(x + 3, y + 12, 2, 2, '#222'); R(x + w - 5, y + 12, 2, 2, '#222'); break;
    case 'cart':
      R(x + 2, y + 2, 12, 12, '#8e9897'); R(x + 2, y + 2, 12, 3, '#c1c9c7'); R(x + 3, y + 7, 10, 1, '#5d6665'); R(x + 3, y + 10, 10, 1, '#5d6665');
      R(x + 4, y, 2, 3, '#e3e6e8'); R(x + 4, y, 2, 1, '#4d7fc4'); R(x + 8, y + 1, 3, 2, '#dfe1dc'); R(x + 9, y + 1, 1, 2, '#c73a35'); break;
    case 'shelf':
      R(x, y, w, h - 2, '#3b4244'); R(x, y, w, 3, '#5a6264');
      for (let i = 2; i < w - 3; i += 4) { R(x + i, y + 5, 3, ri(3, 7), ['#e8e8e0', '#4aa3b8', '#c94c46', '#d8bd5e', '#8fc98f'][ri(0, 4)]); }
      R(x, y + h - 3, w, 1, '#22272a'); break;
    case 'counter':
      R(x, y, w, h, '#584a38'); R(x, y, w, 5, '#86755c'); R(x, y + h - 3, w, 3, '#3f3528');
      if (w > 30) { R(x + 18, y + 1, 10, 4, '#1d1f1e'); R(x + 19, y + 2, 8, 2, '#24402a'); R(x + w - 16, y + 1, 7, 3, '#dfdcd0'); } break;
    case 'desk':
      R(x, y, w, h - 2, '#3f352b'); R(x, y, w, 4, '#5a4c3c');
      for (let i = 0; i < 3; i++) { const mx = x + 5 + i * 19; R(mx, y + 3, 14, 10, '#1b1d1c'); R(mx + 1, y + 4, 12, 8, '#0f2a17'); R(mx + 3, y + 6, 5, 1, '#3cff7a'); R(mx + 3, y + 8, 7, 1, '#2bb05a'); }
      R(x + 22, y + 20, 8, 5, '#d8d3c3'); break;
    case 'locker':
      for (let i = 0; i < p.w; i++) { const lx = x + i * 16; R(lx + 1, y, 14, 14, '#4e5d66'); R(lx + 1, y, 14, 2, '#6b7c86'); R(lx + 8, y + 2, 1, 12, '#33404a'); R(lx + 3, y + 4, 3, 1, '#25302f'); R(lx + 10, y + 4, 3, 1, '#25302f'); } break;
    case 'optable':
      R(x + 4, y + 4, w - 8, h - 8, '#6d797b'); R(x + 6, y + 6, w - 12, h - 12, '#a4b1b3'); R(x + 6, y + 6, w - 12, 1, '#c9d4d5');
      R(x + 12, y + 10, w - 24, h - 20, '#d5dcda'); splat(x + w / 2, y + h / 2, 10);
      R(x + w / 2 - 1, y + h - 5, 2, 5, '#4a5254'); break;
    case 'cabinet':
      R(x, y, w, h - 1, '#7f8b8a'); R(x, y, w, 3, '#aab5b3'); R(x + 2, y + 4, w / 2 - 3, 8, '#2c3a3c'); R(x + w / 2 + 1, y + 4, w / 2 - 3, 8, '#2c3a3c');
      R(x + 4, y + 6, 2, 4, '#e8e8e0'); R(x + w / 2 + 4, y + 7, 3, 3, '#c94c46'); break;
    case 'chairs':
      for (let i = 0; i < p.w; i++) { const cx = x + i * 16; R(cx + 2, y + 1, 12, 5, '#2f4a66'); R(cx + 2, y + 6, 12, 7, '#3d5a7a'); R(cx + 2, y + 6, 12, 1, '#5274a0'); R(cx + 3, y + 13, 2, 2, '#1c1c1c'); R(cx + 11, y + 13, 2, 2, '#1c1c1c'); }
      if (Math.random() < .6) splat(x + rnd(10, w - 10), y + 9, 4); break;
    case 'plant':
      R(x + 4, y + 8, 8, 7, '#6a4a32'); R(x + 4, y + 8, 8, 1, '#8a6446');
      for (let i = 0; i < 6; i++) R(x + ri(2, 12), y + ri(0, 8), 2, 3, ['#3b4a2a', '#4f5a32', '#5a4a2a'][i % 3]); break;
    case 'autopsy':
      R(x + 1, y + 3, w - 2, 10, '#7f8c90'); R(x + 2, y + 4, w - 4, 8, '#b7c2c4');
      R(x + 4, y + 5, w - 8, 6, '#e2e2d8'); R(x + 5, y + 5, 5, 6, '#ececE4'); R(x + 3, y + 6, 3, 4, '#d0d0c6');
      R(x + 4, y + 13, 2, 2, '#333'); R(x + w - 6, y + 13, 2, 2, '#333'); splat(x + 20, y + 9, 3); break;
    case 'generator':
      R(x, y, w, h - 2, '#4c512a'); R(x, y, w, 6, '#6a7138');
      for (let i = 0; i < w; i += 6) R(x + i, y + h - 6, 6, 4, (i / 6) % 2 ? '#111' : '#d8b830');
      R(x + 6, y + 9, 20, 10, '#2a2d22'); R(x + 8, y + 11, 3, 3, '#e33'); break;
    case 'elec':
      R(x + 1, y, w - 2, h - 2, '#56605e'); R(x + 1, y, w - 2, 3, '#77827f');
      for (let i = 0; i < 4; i++) { R(x + 5 + i * 6, y + 8, 3, 2, ['#3e3', '#e33', '#ec3', '#3e3'][i]); }
      R(x + 4, y + 14, w - 8, 12, '#2c3332'); break;
  }
}
function drawCorpse(e) {
  const big = e.type === 'b' ? 2 : 1, x = Math.round(e.x), y = Math.round(e.y), p = e.pal, flip = Math.random() < .5 ? -1 : 1;
  splat(x, y - 2, 10 * big);
  sg.save(); sg.translate(x, y - 3); sg.scale(flip * big, big);
  R(-10, -2, 4, 4, p.hair); R(-9, -1, 3, 2, p.skin);
  R(-6, -3, 9, 6, p.top); R(-6, -3, 9, 1, p.hi); R(-6, 2, 9, 1, p.dk);
  R(3, -2, 6, 2, p.pants); R(3, 1, 6, 2, p.pantsDk); R(9, -2, 2, 2, p.boot); R(9, 1, 2, 2, p.boot);
  R(-4, -6, 2, 3, p.skin); R(-2, 3, 5, 2, p.skin);
  sg.restore();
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
  const m = { KeyE: 'use', Space: 'use', KeyR: 'reload', KeyF: 'light', KeyQ: 'heal', KeyH: 'hal', KeyM: 'map', Tab: 'map', Escape: 'pause', KeyP: 'pause', Digit1: 'w0', Digit2: 'w1', KeyX: 'swap' };
  if (m[e.code]) act(m[e.code]);
});
addEventListener('keyup', e => { keys[e.code] = false; });
cv.addEventListener('mousemove', e => { const p = toCanvas(e.clientX, e.clientY); mouse.x = p.x; mouse.y = p.y; mouse.seen = true; });
cv.addEventListener('mousedown', e => { ensureAudio(); const p = toCanvas(e.clientX, e.clientY); mouse.x = p.x; mouse.y = p.y; mouse.seen = true; if (e.button === 0) mouse.down = true; });
addEventListener('mouseup', () => { mouse.down = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', () => { if (state === 'play') act('swap'); }, { passive: true });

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
    s.id = t.identifier; s.ox = t.clientX; s.oy = t.clientY; s.mx = 0; s.my = 0; setStickVis(s, true);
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
const endTouch = e => { for (const t of e.changedTouches) for (const s of [sticks.L, sticks.R]) if (s.id === t.identifier) { s.id = null; s.mx = 0; s.my = 0; setStickVis(s, false); } };
touchEl.addEventListener('touchend', endTouch); touchEl.addEventListener('touchcancel', endTouch);
for (const b of document.querySelectorAll('.tb')) {
  b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); ensureAudio(); b.classList.add('on'); act(b.dataset.act); }, { passive: false });
  b.addEventListener('touchend', e => { e.preventDefault(); b.classList.remove('on'); });
  b.addEventListener('click', () => act(b.dataset.act));
}
function resetSticks() { for (const s of [sticks.L, sticks.R]) { s.id = null; s.mx = 0; s.my = 0; setStickVis(s, false); } mouse.down = false; }

function act(a) {
  if (a === 'pause') { if (state === 'play') pauseGame(); else if (state === 'pause') resume(); return; }
  if (a === 'map') { if (state === 'play') { state = 'map'; resetSticks(); } else if (state === 'map') state = 'play'; return; }
  if (state !== 'play') return;
  switch (a) {
    case 'use': doUse(); break;
    case 'reload': startReload(); break;
    case 'light': P.light = !P.light; sfx('beep'); break;
    case 'heal': heal(); break;
    case 'hal': useHal(); break;
    case 'swap': { const n = (P.cur + 1) % 2; if (P.has[n]) selectW(n); break; }
    case 'w0': if (P.has[0]) selectW(0); break;
    case 'w1': if (P.has[1]) selectW(1); break;
  }
}

/* ---------- ações ---------- */
function msg(t, c = '#e8e4da') { msgs.push({ t, c, life: 180 }); if (msgs.length > 3) msgs.shift(); }
let lastObj = '';
function selectW(n) { if (P.cur === n) return; P.cur = n; P.rl = 0; P.cd = 16; sfx('reload'); }
function startReload() {
  if (P.rl > 0) return;
  const w = WEAP[P.cur];
  if (P.mag[P.cur] >= w.cap || P.res[P.cur] <= 0) return;
  P.rl = w.rl; sfx('reload');
}
function finishReload() { const w = WEAP[P.cur], n = Math.min(w.cap - P.mag[P.cur], P.res[P.cur]); P.mag[P.cur] += n; P.res[P.cur] -= n; sfx('reloaded'); }
function gunTip() { const a = P.a; return { x: P.x + Math.cos(a) * 16, y: P.y - 15 + Math.sin(a) * 11 }; }
function tryFire() {
  if (P.cd > 0 || P.rl > 0) return;
  const w = WEAP[P.cur];
  if (P.mag[P.cur] <= 0) {
    if (P.res[P.cur] > 0) startReload(); else if (P.dry <= 0) { sfx('dry'); P.dry = 30; msg('Sem munição', '#f88'); }
    P.cd = 12; return;
  }
  P.mag[P.cur]--; P.cd = w.cd;
  const sway = P.inf > 75 ? rnd(-.05, .05) : 0;
  for (let i = 0; i < w.pel; i++) hitscan(P.x, P.y - 10, P.a + rnd(-w.spread, w.spread) + sway, w.range, w.dmg, w.kick);
  const t = gunTip(); flashes.push({ x: t.x, y: t.y, life: 4 }); shake = Math.max(shake, w.kick * .8);
  for (let i = 0; i < 3; i++) parts.push({ x: t.x, y: t.y, vx: Math.cos(P.a) * rnd(.3, 1) + rnd(-.3, .3), vy: Math.sin(P.a) * rnd(.3, 1) - rnd(.1, .4), life: 22, c: 'rgba(200,200,190,.35)', s: 2, type: 'smoke' });
  sfx(w.id); noise(P.x, P.y, w.noise, true);
  const pa = P.a + Math.PI / 2;
  parts.push({ x: P.x, y: P.y - 12, vx: Math.cos(pa) * rnd(.8, 1.5), vy: -rnd(1, 1.8), z: 0, vz: 0, life: 36, c: w.id === 'shotgun' ? '#b83a2a' : '#d6b048', s: 1, type: 'casing', gy: P.y + rnd(-2, 3) });
  if (P.mag[P.cur] === 0 && P.res[P.cur] > 0) startReload();
}
function hitscan(x, y, a, range, dmg, kick) {
  const c = Math.cos(a), s = Math.sin(a); let d = 6, hx = x, hy = y, hit = null;
  while (d < range) {
    d += 3; hx = x + c * d; hy = y + s * d;
    if (lightBlock(hx, hy + 8)) { for (let i = 0; i < 4; i++) parts.push({ x: hx - c * 2, y: hy - s * 2, vx: -c * rnd(.5, 2) + rnd(-1, 1), vy: -s * rnd(.5, 2) + rnd(-1, 1), life: 12, c: '#ffd27a', s: 1, type: 'spark' }); break; }
    for (const e of enemies) { if (!e.dead && (hx - e.x) ** 2 + (hy - (e.y - e.hy)) ** 2 < e.hr * e.hr) { hit = e; break; } }
    if (hit) break;
  }
  tracers.push({ x1: x + c * 10, y1: y - 4 + s * 7, x2: hx, y2: hy, life: 3 });
  if (hit) damageEnemy(hit, dmg, a, kick, hx, hy);
}
function damageEnemy(e, dmg, a, kick, hx, hy) {
  e.hp -= dmg; e.alert = 600; e.hit = 5; e.stun = Math.max(e.stun, e.type === 'b' ? 2 : 8);
  const k = e.type === 'b' ? kick * .12 : kick * .7;
  moveEnt(e, Math.cos(a) * k, Math.sin(a) * k, e.r);
  for (let i = 0; i < 7; i++) parts.push({ x: hx, y: hy, vx: Math.cos(a + rnd(-.7, .7)) * rnd(.5, 2.6), vy: Math.sin(a + rnd(-.7, .7)) * rnd(.5, 2.6), life: rnd(14, 26), c: '#7a0f0c', s: rnd(1, 2), type: 'blood', gy: e.y });
  sfx('hit', e);
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true; stats.kills++; hitstop = e.type === 'b' ? 10 : 2; drawCorpse(e); sfx(e.type === 'b' ? 'roar' : 'die', e);
  for (let i = 0; i < 14; i++) parts.push({ x: e.x, y: e.y - 8, vx: rnd(-2, 2), vy: rnd(-2, 1), life: rnd(16, 30), c: '#6a0e0b', s: rnd(1, 2), type: 'blood', gy: e.y + rnd(-3, 3) });
  if (e.type === 'b') { bossDead = true; shake = 12; msg('O diretor caiu.', '#9f9'); }
}
function heal() {
  if (P.hp >= 100) { msg('Saúde cheia'); return; }
  if (P.inv.bandage > 0) { P.inv.bandage--; P.hp = Math.min(100, P.hp + 30); sfx('heal'); msg('Curativo +30', '#9f9'); }
  else if (P.inv.medkit > 0) { P.inv.medkit--; P.hp = Math.min(100, P.hp + 70); sfx('heal'); msg('Kit médico +70', '#9f9'); }
  else msg('Nenhum item de cura', '#f88');
}
function useHal() {
  if (P.inv.hal <= 0) { msg('Sem Haldivax', '#c9f'); return; }
  P.inv.hal--; P.inf = Math.max(0, P.inf - 35); sfx('hal'); msg('Haldivax aplicado', '#c9f');
}
function noise(x, y, r, show) {
  if (show) rings.push({ x, y: y - 8, r: 6, max: Math.min(r * .3, 60), pl: true });
  for (const e of enemies) {
    if (e.dead) continue;
    const d = dist(x, y, e.x, e.y);
    if (d < r * .5 || (d < r && los(x, y, e.x, e.y))) { if (e.alert <= 0) { if (e.type === 'r') sfx('scream', e); zSound(e); } e.alert = Math.max(e.alert, 400); }
  }
}
function zSound(e) { e.sound = 100; rings.push({ x: e.x, y: e.y - e.hy, r: 4, max: e.type === 'b' ? 60 : 36, z: true }); }
function hurtPlayer(dmg, a) {
  if (P.iframe > 0) return;
  P.hp -= dmg; P.iframe = 36; P.inf = Math.min(100, P.inf + 4); shake = 7; P.hurtFx = 22;
  moveEnt(P, Math.cos(a) * 9, Math.sin(a) * 9, 5);
  for (let i = 0; i < 8; i++) parts.push({ x: P.x, y: P.y - 12, vx: Math.cos(a + rnd(-1, 1)) * rnd(.5, 2), vy: Math.sin(a + rnd(-1, 1)) * rnd(.5, 2), life: 20, c: '#8a1410', s: 1.5, type: 'blood', gy: P.y });
  sfx('hurt');
  if (P.hp <= 0) gameOver('Você foi devorado no escuro.');
}
function openDoor(d) {
  if (!d || d.open) return;
  d.open = true; d.prog = 1;
  for (let y = d.ty; y < d.ty + d.h; y++) for (let x = d.tx; x < d.tx + d.w; x++) lockG[y][x] = 0;
  sfx('door'); computeFlow();
}
function spawn(list) { for (const [t, x, y] of list) { const e = mkEnemy(t, x, y); e.alert = 500; if (t === 'b') e.boss = true; enemies.push(e); zSound(e); } }
function powerOn() {
  power = true; P.keys.delete('fuse'); whiteFlash = 16; sfx('power'); exitT = EXIT_TIME;
  msg('A energia voltou. As portas de aço estão subindo!', '#ff9');
  spawn(HORDE);
  noise(FUSEBOX.x, FUSEBOX.y, 400, true);
  setTimeout(() => sfx('roar'), 1300);
}
function doUse() {
  if (P.useCd > 0) return; P.useCd = 14;
  const n = nearAct; if (!n) return;
  if (n.kind === 'fuse') {
    P.flags.boxSeen = true;
    if (P.keys.has('fuse')) powerOn(); else { sfx('error'); msg('Falta o fusível principal.'); }
    return;
  }
  const d = n.d;
  if (d.lock === 'key') {
    if (P.keys.has('key')) { openDoor(d); P.keys.delete('key'); msg('Segurança destrancada', '#9f9'); }
    else { sfx('error'); msg('Trancada. Alguém tem a chave.'); }
  } else if (d.lock === 'exit') {
    P.flags.exitSeen = true; sfx('error');
    msg(power ? 'As portas estão subindo... aguente!' : 'Portas de aço travadas. Sem energia.');
  }
}
function take(it) {
  it.got = true;
  switch (it.t) {
    case 'shotgun': P.has[1] = true; P.mag[1] = 6; P.res[1] += 6; selectW(1); sfx('key'); msg('Escopeta!', '#ff9'); break;
    case 'ammo': P.res[0] += 15; sfx('pick'); msg('Munição de pistola +15'); break;
    case 'shells': P.res[1] += 6; sfx('pick'); msg('Cartuchos +6'); break;
    case 'bandage': P.inv.bandage++; sfx('pick'); msg('Curativo'); break;
    case 'medkit': P.inv.medkit++; sfx('pick'); msg('Kit médico'); break;
    case 'hal': P.inv.hal++; sfx('pick'); msg('Dose de Haldivax', '#c9f'); break;
    case 'key': P.keys.add('key'); sfx('key'); msg('Chave da Segurança', '#ff9'); break;
    case 'fuse': P.keys.add('fuse'); sfx('key'); msg('Fusível principal', '#ff9'); fuseAmbush(); break;
    case 'doc': stats.docs++; sfx('pick'); if (it.doc === 'forca') P.flags.boxSeen = true; if (it.doc === 'recepcao') P.flags.exitSeen = true; showDoc(it.doc); break;
  }
}
function fuseAmbush() {
  darkPulse = 120; sfx('drawer'); setTimeout(() => sfx('drawer'), 400); setTimeout(() => sfx('scream'), 900);
  shake = 6; spawn(AMBUSH); msg('As gavetas se abrem...', '#f88');
}
function findNear() {
  let best = null, bd = 34;
  for (const d of doors) {
    if (d.open) continue;
    const cx = (d.tx + d.w / 2) * TS, cy = d.lock === 'exit' ? d.ty * TS : (d.ty + d.h) * TS + 6, dd = dist(P.x, P.y, cx, cy);
    if (dd < bd) { bd = dd; best = { kind: 'door', d, x: cx, y: (d.ty + 1) * TS - 4 }; }
  }
  if (!power) { const dd = dist(P.x, P.y, FUSEBOX.x, FUSEBOX.y + 8); if (dd < bd) best = { kind: 'fuse', x: FUSEBOX.x, y: FUSEBOX.y - 20 }; }
  return best;
}
function promptText(n) {
  if (!n) return '';
  if (n.kind === 'fuse') return P.keys.has('fuse') ? 'Instalar fusível' : 'Quadro de força';
  if (n.d.lock === 'key') return P.keys.has('key') ? 'Destrancar' : 'Trancada';
  return power ? 'Abrindo...' : 'Portas de aço';
}
function objective() {
  if (!power) {
    if (P.keys.has('fuse')) return 'Instale o fusível na Sala de Força';
    if (P.flags.boxSeen) return 'Procure o fusível no Necrotério';
    if (P.flags.exitSeen) return 'Religue a energia na Sala de Força (Corredor Sul)';
    return 'Encontre a saída do hospital';
  }
  if (exitT > 0) return `Aguente até as portas abrirem: ${Math.ceil(exitT / 60)}s`;
  return 'Saia pelo Saguão!';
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
    <p class="k">Abatidos ${stats.kills} · Documentos ${stats.docs}/${NDOCS}</p>
    <button class="btn" id="bRes">CONTINUAR</button><button class="btn red" id="bRst">RECOMEÇAR</button></div>`);
  bindBtn('bRes', resume); bindBtn('bRst', startGame);
}
function resume() { hideScreen(); state = 'play'; }
const fmtTime = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function gameOver(reason) {
  if (state !== 'play') return;
  state = 'dead'; resetSticks();
  setTimeout(() => {
    showScreen(`<div><h1>VOCÊ MORREU</h1><h2>${reason}</h2>
      <p class="k">Tempo ${fmtTime(performance.now() - stats.t0)} · Abatidos ${stats.kills} · Documentos ${stats.docs}/${NDOCS}</p>
      <button class="btn" id="bAgain">TENTAR DE NOVO</button></div>`);
    bindBtn('bAgain', startGame);
  }, 1000);
}
function win() {
  state = 'win'; resetSticks();
  showScreen(`<div><h1 style="color:#e4f2e8">VOCÊ SAIU</h1><h2>Fim do Capítulo 1 — O Hospital</h2>
    <p>Lá fora, a névoa cobre a cidade. Sirenes ao longe. As doses de Haldivax no bolso não vão durar para sempre.</p>
    <p class="k">Tempo ${fmtTime(performance.now() - stats.t0)} · Abatidos ${stats.kills} · Documentos ${stats.docs}/${NDOCS} · Infecção ${Math.round(P.inf)}%${bossDead ? ' · Diretor abatido' : ''}</p>
    <button class="btn" id="bAgain">JOGAR DE NOVO</button></div>`);
  bindBtn('bAgain', startGame);
}
function titleScreen() {
  state = 'title';
  showScreen(`<div><h1>O HOSPITAL</h1><h2>Capítulo 1 · protótipo</h2>
    <p>Você acorda numa enfermaria. O carro ficou destruído na estrada. Algo anda pelos corredores.<br>
    Mantenha a infecção baixa com <span class="hal">Haldivax</span> e encontre a saída.</p>
    ${TOUCH ? '<p class="k">Joystick esquerdo: andar (até o fim corre) · Joystick direito: mirar e atirar</p>'
      : '<p class="k">WASD andar · Shift correr · Mouse mirar · Clique atirar · E usar · R recarregar<br>F lanterna · Q curar · H Haldivax · 1/2 armas · M mapa · Esc pausa</p>'}
    <p class="k">Tiros fazem barulho. Os infectados se revelam no escuro pelo som que fazem.</p>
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
  buildLevel(); state = 'play'; lastObj = '';
  touchEl.hidden = !TOUCH;
  msg('Onde... onde eu estou?', '#cfcfc6');
}

/* ---------- atualização ---------- */
function update() {
  frame++;
  if (hitstop > 0) { hitstop--; return; }
  let mx = 0, my = 0, run = false;
  if (keys.KeyW || keys.ArrowUp) my -= 1; if (keys.KeyS || keys.ArrowDown) my += 1;
  if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
  if (keys.ShiftLeft || keys.ShiftRight) run = true;
  if (sticks.L.id !== null) { mx = sticks.L.mx; my = sticks.L.my; if (Math.hypot(mx, my) > .93) run = true; }
  let m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; m = 1; }
  const moving = m > .15; P.moving = moving;
  run = run && moving && !P.tired;
  const sp = (run ? 1.9 : 1.25) * (P.inf > 85 ? .9 : 1) * Math.max(.35, m);
  if (moving) {
    moveEnt(P, mx * sp, my * sp, 5); P.anim += sp * .09;
    if (run) { P.st -= .5; if (frame % 20 === 0) noise(P.x, P.y, 80, false); }
    if (frame % (run ? 14 : 20) === 0) { sfx('step'); parts.push({ x: P.x + rnd(-3, 3), y: P.y, vx: rnd(-.2, .2), vy: -.1, life: 16, c: 'rgba(150,150,140,.25)', s: 2, type: 'smoke' }); }
  } else P.anim = 0;
  if (!run) P.st = Math.min(100, P.st + (moving ? .3 : .5));
  if (P.st <= 0) { P.st = 0; P.tired = true; } if (P.tired && P.st > 35) P.tired = false;

  // mira
  if (TOUCH) {
    const Rs = sticks.R;
    if (Rs.id !== null && Math.hypot(Rs.mx, Rs.my) > .2) P.a = lerpAng(P.a, aimAssist(Math.atan2(Rs.my, Rs.mx)), .5);
    else if (moving) P.a = lerpAng(P.a, Math.atan2(my, mx), .2);
  } else if (mouse.seen) P.a = Math.atan2(mouse.y + cam.y - (P.y - 10), mouse.x + cam.x - P.x);

  if (P.cd > 0) P.cd--; if (P.dry > 0) P.dry--; if (P.useCd > 0) P.useCd--;
  if (P.rl > 0) { P.rl--; if (P.rl === 0) finishReload(); }
  const fire = TOUCH ? (sticks.R.id !== null && Math.hypot(sticks.R.mx, sticks.R.my) > .55) : mouse.down;
  if (fire) tryFire();
  if (P.iframe > 0) P.iframe--; if (P.hurtFx > 0) P.hurtFx--;

  // infecção
  P.inf += .0024;
  if (P.inf >= 100) { P.inf = 100; gameOver('A infecção tomou conta. Você virou um deles.'); }
  if (P.inf > 75) {
    if (Math.random() < .007) { const a = rnd(0, 6.28), d = rnd(60, 130); hallu.push({ x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, life: ri(50, 120) }); }
    if (Math.random() < .002) sfx('whisper');
  }
  if (P.hp < 35 && frame % 55 === 0) sfx('heart');

  // portas de saída
  if (exitT > 0) {
    exitT--;
    const d = doors.find(d => d.lock === 'exit'); d.prog = 1 - exitT / EXIT_TIME;
    if (frame % 70 === 0) sfx('alarm');
    if (frame % 360 === 0 && exitT > 300) spawn([[Math.random() < .4 ? 'r' : 'w', ri(0, 1) ? 45 : 19, 16]]);
    if (exitT === 0) { openDoor(d); msg('AS PORTAS ABRIRAM! SAIA!', '#9f9'); }
  }

  updateEnemies();
  if (frame % 10 === 0) computeFlow();

  for (const it of items) if (!it.got && Math.abs(it.x - P.x) < 11 && Math.abs(it.y - P.y) < 11) take(it);
  nearAct = findNear();

  // salas visitadas
  if (frame % 12 === 0) {
    const tx = Math.floor(P.x / TS), ty = Math.floor(P.y / TS);
    for (let y = ty - 3; y <= ty + 3; y++) for (let x = tx - 3; x <= tx + 3; x++) if (x >= 0 && y >= 0 && x < MW && y < MH) visited[y][x] = 1;
    const r = rooms.find(r => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h);
    if (r && r !== curRoom) {
      curRoom = r;
      if (!r.seen) { r.seen = true; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) visited[y][x] = 1; if (r.style !== 'corr') banner = { text: r.name, life: 130 }; }
    }
  }
  const o = objective(), oKey = o.replace(/\d+s$/, '');
  if (oKey !== lastObj) { lastObj = oKey; objBanner = { life: 300 }; }
  if (objBanner.life > 0) objBanner.life--;

  const ex = doors.find(d => d.lock === 'exit');
  if (ex.open && P.y > 32 * TS + 2 && P.x > 37 * TS && P.x < 40 * TS) win();

  // efeitos
  for (const p of parts) {
    if (p.type === 'casing') { p.x += p.vx; p.y += p.vy; p.vy += .25; if (p.y >= p.gy) { p.y = p.gy; p.vy *= -.35; p.vx *= .6; } }
    else { p.x += p.vx; p.y += p.vy; p.vx *= .86; p.vy *= .86; if (p.type === 'smoke') p.y -= .15; }
    p.life--;
    if (p.life <= 0 && (p.type === 'blood' || p.type === 'casing')) {
      sg.fillStyle = p.type === 'blood' ? 'rgba(84,14,11,.75)' : p.c;
      sg.fillRect(Math.round(p.x), Math.round(p.type === 'blood' ? (p.gy || p.y) - rnd(0, 6) : p.y), p.type === 'blood' ? ri(1, 2) : 2, 1);
    }
  }
  parts = parts.filter(p => p.life > 0);
  for (const t of tracers) t.life--; tracers = tracers.filter(t => t.life > 0);
  for (const f of flashes) f.life--; flashes = flashes.filter(f => f.life > 0);
  for (const r of rings) r.r += r.pl ? 2.4 : .7; rings = rings.filter(r => r.r < r.max);
  for (const m2 of msgs) m2.life--; msgs = msgs.filter(m2 => m2.life > 0);
  for (const h of hallu) h.life--; hallu = hallu.filter(h => h.life > 0);
  for (const mo of motes) { mo.x += mo.vx; mo.y += mo.vy; mo.p += .02; if (Math.abs(mo.x - P.x) > 220) mo.x = P.x + rnd(-200, 200); if (Math.abs(mo.y - P.y) > 150) mo.y = P.y + rnd(-140, 140); }
  if (banner.life > 0) banner.life--;
  if (whiteFlash > 0) whiteFlash--; if (darkPulse > 0) darkPulse--;
  if (shake > 0) shake *= .85; if (shake < .2) shake = 0;

  // câmera
  const look = TOUCH ? 30 : 36;
  const tx = P.x + Math.cos(P.a) * look - W / 2, ty = P.y - 14 + Math.sin(P.a) * look * .8 - H / 2;
  cam.x += (tx - cam.x) * .1; cam.y += (ty - cam.y) * .1;
  cam.x = clamp(cam.x, -16, MW * TS - W + 16); cam.y = clamp(cam.y, -16, MH * TS - H + 16);

  if (frame % 15 === 0 && TOUCH) {
    document.getElementById('bHeal').textContent = `CURA ${P.inv.bandage + P.inv.medkit}`;
    document.getElementById('bHal').textContent = `HALDIVAX ${P.inv.hal}`;
    bUse.classList.toggle('ready', !!nearAct);
  }
}
function aimAssist(a) {
  let best = null, bd = .42;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = dist(P.x, P.y, e.x, e.y); if (d > 220) continue;
    const ea = Math.atan2(e.y - e.hy - (P.y - 10), e.x - P.x), df = Math.abs(angDiff(a, ea));
    if (df < bd && los(P.x, P.y - 4, e.x, e.y - 4)) { bd = df; best = ea; }
  }
  return best === null ? a : best;
}
function updateEnemies() {
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy);
    if (e.atk > 0) e.atk--; if (e.stun > 0) e.stun--; if (e.hit > 0) e.hit--; if (e.sound > 0) e.sound--;
    if ((frame + e.id) % 8 === 0) {
      e.los = d < 280 && los(e.x, e.y - 4, P.x, P.y - 4);
      e.lit = e.los && (d < 70 || (P.light && d < 205 && Math.abs(angDiff(P.a, Math.atan2(-dy, -dx) + Math.PI)) < .5));
      const sees = e.los && (e.lit || d < (P.light ? 64 : 40) || (e.alert > 0 && d < 180));
      if (sees) { if (e.alert <= 0) { sfx(e.type === 'r' ? 'scream' : 'groan', e); zSound(e); } e.alert = Math.max(e.alert, 420); }
      if (e.boss && d < 210 && e.los && !e.roared) { e.roared = true; e.alert = 99999; sfx('roar'); shake = 10; zSound(e); }
    }
    // som periódico (revela a posição no escuro)
    if (--e.snd <= 0) {
      e.snd = e.alert > 0 ? ri(70, 150) : ri(180, 420);
      if (d < 300) { zSound(e); if (Math.random() < .6) sfx('groan', e); }
    }
    let sp = 0, tx = null, ty = null;
    if (e.alert > 0) {
      e.alert--; sp = e.asp;
      if (e.los && d < 150) { tx = P.x; ty = P.y; }
      else { const n = flowStep(e); if (n) { tx = n.x; ty = n.y; } }
    } else if (e.type !== 'r') {
      if (--e.wt <= 0) { e.wt = ri(60, 220); e.wa = rnd(0, 6.28); e.wm = Math.random() < .55; }
      if (e.wm) { sp = e.sp * .5; tx = e.x + Math.cos(e.wa) * 10; ty = e.y + Math.sin(e.wa) * 10; }
    }
    if (e.stun > 0) sp *= .2;
    if (tx !== null && sp > 0) {
      const a = Math.atan2(ty - e.y, tx - e.x);
      e.face = lerpAng(e.face, a, .16);
      moveEnt(e, Math.cos(a) * sp, Math.sin(a) * sp, e.r);
      e.anim += sp * .085;
    } else e.anim = 0;
    if (d < e.r + 8 && e.atk <= 0 && e.stun <= 0) { e.atk = e.type === 'b' ? 65 : 50; hurtPlayer(e.dmg, Math.atan2(dy, dx)); }
  }
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
    const a = enemies[i], b = enemies[j], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy), md = a.r + b.r + 2;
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
    case 'shotgun': r(-9, -1, 15, 2, '#18191b'); r(-9, -1, 15, 1, '#3c3f44'); r(4, -1, 6, 4, '#6b4526'); break;
    case 'ammo': r(-4, -3, 8, 6, '#6e5f28'); r(-4, -3, 8, 1, '#8c7a36'); r(-3, -5, 1, 2, '#d9b84a'); r(-1, -5, 1, 2, '#d9b84a'); r(1, -5, 1, 2, '#d9b84a'); break;
    case 'shells': r(-4, -3, 8, 6, '#5a1a14'); r(-3, -5, 2, 3, '#d04030'); r(0, -5, 2, 3, '#d04030'); r(-3, -2, 2, 1, '#e0b040'); break;
    case 'bandage': r(-3, -3, 6, 6, '#e8e6dc'); r(-1, -3, 2, 6, '#b9b6a8'); break;
    case 'medkit': r(-5, -4, 10, 8, '#e6e6e0'); r(-5, -4, 10, 1, '#fff'); r(-1, -3, 2, 6, '#c62828'); r(-3, -1, 6, 2, '#c62828'); break;
    case 'hal': r(-5, -1, 9, 3, '#d8f0f0'); r(-4, 0, 6, 1, '#3fd1c4'); r(4, 0, 3, 1, '#888'); r(-6, -2, 1, 5, '#9aa'); break;
    case 'key': r(-4, -2, 4, 4, '#e0c050'); r(-3, -1, 2, 2, '#7a5a10'); r(0, -1, 5, 1, '#e0c050'); r(3, 0, 1, 2, '#e0c050'); break;
    case 'fuse': r(-2, -4, 4, 8, '#d8b830'); r(-2, -4, 4, 1, '#f2d860'); r(-2, -5, 4, 1, '#999'); r(-2, 4, 4, 1, '#999'); break;
    case 'doc': r(-4, -5, 8, 10, '#e8e4d4'); r(-4, -5, 8, 1, '#fffdf2'); for (let i = 0; i < 4; i++) r(-3, -3 + i * 2, 6, 1, '#8a8474'); break;
  }
}
function drawDoor(d) {
  const x = d.tx * TS, y = d.ty * TS, w = d.w * TS;
  if (d.lock === 'exit') {
    const lift = Math.round(d.prog * 26);
    g.fillStyle = '#0b1a12'; g.fillRect(x, y, w, 32);
    if (d.open || lift > 0) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, 'rgba(120,150,170,.25)'); gr.addColorStop(1, 'rgba(160,190,200,.45)'); g.fillStyle = gr; g.fillRect(x + 2, y + 2, w - 4, 30); }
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
  if (d.open) return;
  g.fillStyle = '#121516'; g.fillRect(x, y, w, 16);
  g.fillStyle = '#262b2c'; g.fillRect(x, y + 16, w, 16);
  g.fillStyle = '#4f5a5c'; g.fillRect(x + 1, y + 17, w - 2, 15);
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 1, y + 17, w - 2, 2);
  g.fillStyle = '#1b1f20'; g.fillRect(x + w / 2, y + 17, 1, 15);
  g.fillStyle = '#2a3133'; g.fillRect(x + 4, y + 21, 7, 5); g.fillRect(x + w - 11, y + 21, 7, 5);
  g.fillStyle = (frame >> 4) & 1 ? '#e33' : '#a11'; g.fillRect(x + w / 2 + 3, y + 26, 2, 2);
}
function drawPlayer(blink) {
  const dir = dirOf(P.a), f = P.moving ? (Math.floor(P.anim) % 4) : 0;
  const x = Math.round(P.x), y = Math.round(P.y);
  g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x, y, 6, 2.5, 0, 0, 7); g.fill();
  const c = Math.cos(P.a), s = Math.sin(P.a);
  const shx = x + (dir === 0 ? 4 : dir === 1 ? -4 : dir === 2 ? 1 : -1), shy = y - 16 + ((f & 1) ? -1 : 0);
  const hx = shx + c * 7, hy = shy + s * 5 + 2, gx = hx + c * 7, gy = hy + s * 5;
  const arm = () => {
    pline(shx, shy, hx, hy, 2, PAL_PLAYER.top);
    if (P.cur === 1) { pline(hx - c * 4, hy - s * 3, gx + c * 4, gy + s * 3, 2, '#141517'); pline(hx - c * 5, hy - s * 4 + 1, hx, hy + 1, 2, '#6b4526'); }
    else { pline(hx, hy, gx, gy, 2, '#101113'); g.fillStyle = '#3d4046'; g.fillRect(Math.round(hx + c * 3), Math.round(hy + s * 2) - 1, 2, 1); }
    g.fillStyle = PAL_PLAYER.skin; g.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 2, 2);
    if (P.light) { g.fillStyle = '#fff6cf'; g.fillRect(Math.round(gx + c * (P.cur === 1 ? 4 : 1)), Math.round(gy + s * (P.cur === 1 ? 3 : 1)), 1, 1); }
  };
  if (blink) return;
  if (dir === 1) arm();
  g.drawImage(sprite('player', PAL_PLAYER, 0, dir, f, 'n'), x - 12, y - 30);
  if (dir !== 1) arm();
}
function drawEnemy(e, variant) {
  const dir = dirOf(e.face), f = e.anim > 0 ? Math.floor(e.anim) % 4 : 0, big = e.type === 'b';
  const x = Math.round(e.x), y = Math.round(e.y);
  if (variant === 'n') { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x, y, big ? 12 : 6, big ? 4 : 2.5, 0, 0, 7); g.fill(); }
  const sw = big ? 0 : Math.round(Math.sin(frame * .05 + e.id) * .6);
  const v = variant === 'n' && e.hit > 0 ? 'hit' : variant;
  g.drawImage(sprite(e.kind === 'b' ? 'b' : 'z', e.pal, e.type + e.palId, dir, f, v), x - (big ? 24 : 12) + sw, y - (big ? 61 : 30));
}
function eyes(e, a) {
  const dir = dirOf(e.face); if (dir === 1) return;
  const big = e.type === 'b' ? 2 : 1, x = Math.round(e.x) - cam.rx, y = Math.round(e.y) - cam.ry;
  const ey = y - (big === 2 ? 61 : 30) + 8 * big;
  const pts = dir === 0 ? [[-2, 0], [1, 0]] : dir === 2 ? [[2, 0]] : [[-3, 0]];
  for (const [ox, oy] of pts) {
    const ex = x + ox * big, eyy = ey + oy;
    g.fillStyle = `rgba(255,30,20,${.3 * a})`; g.fillRect(ex - big, eyy - big, 1 + 2 * big, 1 + 2 * big);
    g.fillStyle = `rgba(255,60,40,${a})`; g.fillRect(ex, eyy, big, big);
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
  for (const d of doors) drawDoor(d);
  if (power) { g.fillStyle = '#3f3'; g.fillRect(19 * TS + 12, 35 * TS + 3, 2, 2); }
  for (const it of items) if (!it.got) drawItem(it, it.x, it.y);
  for (const p of parts) if (p.type === 'blood' || p.type === 'casing') { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
  const ents = enemies.map(e => ({ y: e.y, e }));
  ents.push({ y: P.y, p: true });
  ents.sort((a, b) => a.y - b.y);
  const blink = P.iframe > 0 && (frame & 4);
  for (const o of ents) { if (o.p) drawPlayer(blink); else drawEnemy(o.e, 'n'); }
  for (const p of parts) if (p.type === 'spark' || p.type === 'smoke') { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
  for (const t of tracers) { g.strokeStyle = `rgba(255,230,160,${t.life / 4})`; g.beginPath(); g.moveTo(t.x1, t.y1); g.lineTo(t.x2, t.y2); g.stroke(); }
  g.restore();

  drawLighting(sx, sy);

  // depois da escuridão: silhuetas pelo som, olhos, ondas
  for (const e of enemies) {
    const ex = e.x - sx, ey = e.y - sy; if (ex < -40 || ey < -10 || ex > W + 40 || ey > H + 70) continue;
    if (e.sound > 0 && !e.lit) {
      g.save(); g.globalAlpha = Math.min(.75, e.sound / 60); g.translate(-sx, -sy); drawEnemy(e, 'dark'); g.restore();
    }
    const show = e.lit || e.sound > 0 || (e.alert > 0 && e.los);
    if (show) eyes(e, e.lit ? 1 : Math.max(.5, Math.min(1, e.sound / 40)));
  }
  for (const h of hallu) { const a = Math.min(1, h.life / 30); g.fillStyle = `rgba(255,40,30,${a})`; g.fillRect(Math.round(h.x - sx - 2), Math.round(h.y - sy), 1, 1); g.fillRect(Math.round(h.x - sx + 1), Math.round(h.y - sy), 1, 1); }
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
  // poeira no facho da lanterna
  if (P.light) {
    const ox = P.x, oy = P.y - 6;
    for (const mo of motes) {
      const d = dist(ox, oy, mo.x, mo.y); if (d < 20 || d > 170) continue;
      if (Math.abs(angDiff(P.a, Math.atan2(mo.y - oy, mo.x - ox))) > .32) continue;
      g.fillStyle = `rgba(255,250,225,${(.25 + .2 * Math.sin(mo.p * 3)) * (1 - d / 170)})`; g.fillRect(Math.round(mo.x - sx), Math.round(mo.y - sy), 1, 1);
    }
  }
  // brilho dos itens
  for (const it of items) {
    if (it.got) continue; const ix = Math.round(it.x - sx), iy = Math.round(it.y - sy); if (ix < 0 || iy < 0 || ix > W || iy > H) continue;
    const ph = ((frame + it.ph * 40) | 0) % 100;
    if (ph < 10) { g.fillStyle = 'rgba(255,255,230,.85)'; g.fillRect(ix - 2, iy - 8, 5, 1); g.fillRect(ix, iy - 10, 1, 5); }
  }
  if (nearAct && state === 'play') {
    const t = (TOUCH ? '' : '[E] ') + promptText(nearAct), w = ptw(t) + 8, px = Math.round(nearAct.x - sx - w / 2), py = Math.round(nearAct.y - sy - 12);
    g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(px, py, w, 10); g.fillStyle = 'rgba(255,240,190,.6)'; g.fillRect(px, py + 9, w, 1);
    ptext(t, px + 4, py + 3, 1, '#fff3c8', 'left', g, false);
  }
  drawFX(); if (state !== 'title') drawHUD();
  if (state === 'map') drawMap();
}
function drawLighting(sx, sy) {
  const amb = power ? .82 : .9;
  dg.globalCompositeOperation = 'source-over';
  dg.fillStyle = `rgba(2,3,5,${amb})`; dg.fillRect(0, 0, W, H);
  dg.globalCompositeOperation = 'destination-out';
  const cut = (x, y, r, k) => {
    const gr = dg.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(0,0,0,${k})`); gr.addColorStop(.6, `rgba(0,0,0,${k * .5})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    dg.fillStyle = gr; dg.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const ox = P.x, oy = P.y - 6, px = ox - sx, py = oy - sy;
  // visão ao redor (o cômodo onde você está fica visível na penumbra)
  {
    const n = 140, Rv = 165; dg.beginPath();
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, d = castRay(ox, oy, a, Rv); const X = px + Math.cos(a) * d, Y = py + Math.sin(a) * d; i ? dg.lineTo(X, Y) : dg.moveTo(X, Y); }
    dg.closePath();
    const k = darkPulse > 0 ? .15 : .5;
    const gr = dg.createRadialGradient(px, py, 10, px, py, Rv);
    gr.addColorStop(0, `rgba(0,0,0,${k + .1})`); gr.addColorStop(.55, `rgba(0,0,0,${k})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    dg.fillStyle = gr; dg.fill();
  }
  const vis = [];
  for (const L of lights) {
    if (L.need && !power) continue;
    if (darkPulse > 0 && L.red !== true) continue;
    const x = L.x - sx, y = L.y - sy; if (x < -L.r || y < -L.r || x > W + L.r || y > H + L.r) continue;
    let k = L.k;
    if (L.flick) { const t = frame + L.x; if (L.hard ? (Math.sin(t * .11) > .6 || Math.random() < .07) : Math.random() < .03) k *= .12; }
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
    const gr = g.createRadialGradient(x, y, 0, x, y, L.r);
    gr.addColorStop(0, L.red ? `rgba(255,25,15,${.22 * k / L.k})` : `rgba(210,225,215,${.05 * k / L.k})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - L.r, y - L.r, L.r * 2, L.r * 2);
  }
  if (cone) {
    g.beginPath(); g.moveTo(px, py); for (const [x, y] of cone) g.lineTo(x, y); g.closePath();
    const gr = g.createRadialGradient(px, py, 0, px, py, 215);
    gr.addColorStop(0, 'rgba(255,244,214,.3)'); gr.addColorStop(.5, 'rgba(255,244,214,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fill();
  }
  for (const f of flashes) { const fx = f.x - sx, fy = f.y - sy, gr = g.createRadialGradient(fx, fy, 0, fx, fy, 50); gr.addColorStop(0, 'rgba(255,210,130,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(fx - 50, fy - 50, 100, 100); g.fillStyle = '#fff2c0'; g.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 3, 3); }
  if (exitT > 0 && (frame >> 5) & 1) { g.fillStyle = 'rgba(255,20,10,.05)'; g.fillRect(0, 0, W, H); }
  g.globalCompositeOperation = 'source-over';
}
function drawFX() {
  if (P.hurtFx > 0) { const v = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(120,0,0,0)'); v.addColorStop(1, `rgba(150,0,0,${P.hurtFx / 28})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
  if (P.inf > 70) {
    const k = (P.inf - 70) / 30 * (.35 + .25 * Math.sin(frame * .05));
    const v = g.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(80,20,110,0)'); v.addColorStop(1, `rgba(90,20,120,${k})`);
    g.fillStyle = v; g.fillRect(0, 0, W, H);
  }
  const v = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  if (whiteFlash > 0) { g.fillStyle = `rgba(255,255,240,${whiteFlash / 26})`; g.fillRect(0, 0, W, H); }
}
const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
function drawHUD() {
  // vida (como na referência: coração + barra contornada + tracinhos de fôlego)
  g.fillStyle = P.hp < 35 && (frame & 16) ? '#ff5544' : '#e8e6e0';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) if (HEART[r][c] === '#') g.fillRect(8 + c, 8 + r, 1, 1);
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(19, 7, 72, 9);
  g.strokeStyle = '#e8e6e0'; g.strokeRect(19.5, 7.5, 71, 8);
  g.fillStyle = P.hp < 35 ? '#e8443a' : '#e8e6e0'; g.fillRect(21, 9, Math.round(68 * clamp(P.hp / 100, 0, 1)), 5);
  for (let i = 0; i < 4; i++) { g.fillStyle = P.st > i * 25 + 5 ? (P.tired ? '#a66' : '#c9cec9') : 'rgba(255,255,255,.15)'; g.fillRect(19 + i * 10, 19, 8, 2); }
  // infecção
  g.fillStyle = '#b48ae0'; g.fillRect(9, 25, 5, 2); g.fillRect(14, 25, 2, 1); g.fillRect(8, 25, 1, 2);
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(19, 24, 44, 4); g.fillStyle = 'rgba(180,140,224,.25)'; g.fillRect(20, 25, 42, 2);
  g.fillStyle = P.inf > 75 ? ((frame >> 3) & 1 ? '#d080ff' : '#8a3ad0') : '#9a6ad8'; g.fillRect(20, 25, Math.round(42 * P.inf / 100), 2);
  ptext(Math.round(P.inf) + '%', 66, 24, 1, '#c3a6e6');
  // inventário (PC)
  if (!TOUCH) {
    let ix = 12;
    for (const [t, n] of [['bandage', P.inv.bandage], ['medkit', P.inv.medkit], ['hal', P.inv.hal]]) { drawItem({ t }, ix, 39, g, true); ptext(n, ix + 7, 37, 1); ix += 22; }
  }
  let kx = TOUCH ? 12 : 80;
  for (const k of ['key', 'fuse']) if (P.keys.has(k)) { drawItem({ t: k }, kx, 39, g, true); kx += 14; }
  // arma e munição (canto superior direito)
  const wy = TOUCH ? 30 : 8, wx = W - 10;
  g.save(); g.translate(wx - 24, wy);
  if (P.cur === 0) { g.fillStyle = '#e8e6e0'; g.fillRect(4, 0, 18, 4); g.fillRect(14, 4, 6, 3); g.fillRect(15, 7, 5, 4); g.fillRect(12, 4, 1, 3); g.fillRect(10, 6, 3, 1); g.fillStyle = '#9a9890'; g.fillRect(5, 1, 14, 1); }
  else { g.fillStyle = '#e8e6e0'; g.fillRect(-4, 2, 22, 2); g.fillRect(14, 2, 10, 5); g.fillRect(6, 4, 6, 2); g.fillStyle = '#b08050'; g.fillRect(16, 3, 7, 3); }
  g.restore();
  ptext(P.rl > 0 ? 'RECARR.' : `${P.mag[P.cur]}/${P.res[P.cur]}`, wx, wy + 14, 1, P.mag[P.cur] === 0 && P.rl === 0 ? '#ff7a6a' : '#e8e6e0', 'right');
  if (P.rl > 0) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(wx - 30, wy + 21, 30, 1); g.fillStyle = '#e8e6e0'; g.fillRect(wx - 30, wy + 21, Math.round(30 * (1 - P.rl / WEAP[P.cur].rl)), 1); }
  if (!P.light) ptext('LANTERNA OFF', wx, wy + 25, 1, '#888', 'right');
  // objetivo (aparece quando muda) e contagem
  if (objBanner.life > 0 || exitT > 0) {
    const a = exitT > 0 ? 1 : Math.min(1, objBanner.life / 40);
    g.globalAlpha = a;
    const o = objective(), sc = ptw(o, 2) < W - 140 ? 2 : 1, w = ptw(o, sc) + 12, oy = TOUCH ? 8 : 8;
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(Math.round(W / 2 - w / 2), oy - 3, w, 5 * sc + 6);
    ptext(o, W / 2, oy, sc, exitT > 0 ? '#ffd27a' : '#e8e2d4', 'center');
    g.globalAlpha = 1;
  }
  if (banner.life > 0) { const a = Math.min(1, banner.life / 30, (130 - banner.life) / 15); g.globalAlpha = a; ptext(banner.text, W / 2, Math.round(H * .3), 2, '#efe9dc', 'center'); g.globalAlpha = 1; }
  // mensagens
  let my = H - (TOUCH ? 92 : 22);
  for (let i = msgs.length - 1; i >= 0; i--) { const m = msgs[i]; g.globalAlpha = Math.min(1, m.life / 30); const sc = ptw(m.t, 2) < W - 60 ? 2 : 1; ptext(m.t, W / 2, my, sc, m.c, 'center'); g.globalAlpha = 1; my -= 13; }
  // chefe
  const boss = enemies.find(e => e.boss && e.roared);
  if (boss) { const by = TOUCH ? 48 : 30; ptext('O DIRETOR', W / 2, by, 1, '#f2b0a0', 'center'); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(W / 2 - 61, by + 8, 122, 5); g.fillStyle = '#c22'; g.fillRect(W / 2 - 60, by + 9, Math.round(120 * boss.hp / boss.max), 3); }
  if (!TOUCH && state === 'play' && mouse.seen) { const x = Math.round(mouse.x), y = Math.round(mouse.y); g.fillStyle = 'rgba(255,240,200,.85)'; g.fillRect(x - 5, y, 3, 1); g.fillRect(x + 3, y, 3, 1); g.fillRect(x, y - 5, 1, 3); g.fillRect(x, y + 3, 1, 3); }
}
function drawMap() {
  g.fillStyle = 'rgba(0,0,0,.9)'; g.fillRect(0, 0, W, H);
  const s = Math.max(2, Math.floor(Math.min((W - 20) / MW, (H - 40) / MH))), ox = Math.round((W - MW * s) / 2), oy = 22;
  ptext('MAPA', W / 2, 8, 2, '#efe9dc', 'center');
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (!visited[y][x] || map[y][x] === 1) continue;
    g.fillStyle = map[y][x] === 4 ? '#2f3b37' : '#4f6660'; g.fillRect(ox + x * s, oy + y * s, s, s);
  }
  for (const d of doors) if (!d.open && visited[d.ty + 1] && visited[d.ty + 1][d.tx]) { g.fillStyle = '#d33'; g.fillRect(ox + d.tx * s, oy + d.ty * s, d.w * s, d.h * s); }
  for (const r of rooms) if (r.seen && r.style !== 'corr') ptext(r.name, ox + (r.x + r.w / 2) * s, oy + (r.y + r.h / 2) * s - 2, 1, '#cfd8d2', 'center');
  if ((frame >> 4) & 1) { g.fillStyle = '#ff5'; g.fillRect(ox + Math.round(P.x / TS * s) - 1, oy + Math.round(P.y / TS * s) - 1, 3, 3); }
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
  // cena de fundo da tela inicial: lanterna varrendo a enfermaria
  P.a = Math.PI * .1 + Math.sin(frame * .01) * .9;
  for (const e of enemies) if (e.sound > 0) e.sound--;
  if (frame % 140 === 0) { const e = enemies.find(e => e.type === 'w' && dist(e.x, e.y, P.x, P.y) < 260); if (e) zSound(e); }
  for (const r of rings) r.r += .7; rings = rings.filter(r => r.r < r.max);
  for (const mo of motes) { mo.x += mo.vx; mo.y += mo.vy; mo.p += .02; }
  cam.x = P.x - W / 2 + 40; cam.y = P.y - 14 - H / 2;
}
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pauseGame(); });
buildLevel(); P.x = 9 * TS; P.y = 13 * TS + 8; P.light = true;
titleScreen();
requestAnimationFrame(loop);
})();
