/* =========================================================
   Capítulo 1 — O Hospital  (protótipo jogável)
   Survival horror top-down • PC (teclado/mouse) e celular (toque, paisagem)
   ========================================================= */
(() => {
'use strict';

/* ---------------- utilidades ---------------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const dist = (a, b, c, d) => Math.hypot(c - a, d - b);
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const lerpAng = (a, b, t) => a + angDiff(a, b) * t;
const grid = v => Array.from({ length: MH }, () => new Array(MW).fill(v));

/* ---------------- canvas ---------------- */
const TS = 16, MW = 70, MH = 44;
const cv = document.getElementById('game'), g = cv.getContext('2d');
const dark = document.createElement('canvas'), dg = dark.getContext('2d');
const stat = document.createElement('canvas'); stat.width = MW * TS; stat.height = MH * TS;
const sg = stat.getContext('2d');
let W = 480, H = 270;
const TOUCH = matchMedia('(pointer:coarse)').matches || (('ontouchstart' in window) && navigator.maxTouchPoints > 0);
if (TOUCH) document.body.classList.add('touch');

function resize() {
  const a = innerWidth / Math.max(1, innerHeight);
  H = 270; W = Math.round(clamp(H * a, 400, 620));
  cv.width = W; cv.height = H; dark.width = W; dark.height = H;
}
addEventListener('resize', resize); resize();

/* ---------------- dados do nível ---------------- */
// [id, x, y, w, h, estilo, nome]
const ROOMS = [
  ['wardA', 2, 2, 14, 9, 'ward', 'Enfermaria A'],
  ['wardB', 18, 2, 12, 9, 'ward', 'Enfermaria B'],
  ['staff', 32, 2, 10, 9, 'staff', 'Sala dos Funcionários'],
  ['pharm', 44, 2, 10, 9, 'pharm', 'Farmácia'],
  ['sec', 56, 2, 12, 9, 'sec', 'Segurança'],
  ['corrN', 2, 12, 66, 3, 'corr', 'Corredor Norte'],
  ['lobby', 2, 16, 19, 13, 'lobby', 'Recepção'],
  ['corrW', 22, 15, 3, 15, 'corr', 'Corredor Central'],
  ['or', 26, 16, 17, 13, 'or', 'Centro Cirúrgico'],
  ['corrE', 46, 16, 3, 13, 'corr', 'Ala Leste'],
  ['maint', 50, 16, 18, 13, 'maint', 'Manutenção'],
  ['corrS', 2, 30, 66, 3, 'corr', 'Corredor Sul'],
  ['morgue', 2, 34, 18, 8, 'morgue', 'Necrotério'],
  ['power', 22, 34, 12, 8, 'maint', 'Sala de Força'],
  ['hall', 36, 34, 32, 8, 'lobby', 'Saguão de Saída'],
];
const OPENINGS = [[7,11,2,1],[23,11,2,1],[36,11,2,1],[9,15,3,1],[21,21,1,2],[25,21,1,2],[49,25,1,2],[9,29,3,1],[10,33,2,1],[27,33,2,1]];
const DOORS = [
  { tx: 48, ty: 11, w: 2, lock: 'pharmkey', name: 'Farmácia' },
  { tx: 61, ty: 11, w: 2, lock: 'keypad', name: 'Segurança' },
  { tx: 46, ty: 15, w: 3, lock: 'keycard', name: 'Ala Leste' },
  { tx: 50, ty: 33, w: 4, lock: 'power', name: 'Saguão' },
  { tx: 52, ty: 42, w: 2, lock: 'boss', name: 'Saída' },
];
const PROPS = [
  ['bed',4,3,1,2],['bed',8,3,1,2],['bed',12,3,1,2],['bed',4,8,1,2],['bed',12,8,1,2],
  ['bed',19,3,1,2],['bed',23,3,1,2],['bed',27,3,1,2],['bed',19,8,1,2],['bed',27,8,1,2],
  ['table',34,5,4,2],
  ['shelf',45,3,4,1],['shelf',50,3,3,1],['shelf',45,7,4,1],
  ['desk',58,4,4,2],['shelf',65,3,2,1],
  ['gurney',16,12,2,1],['gurney',40,14,2,1],
  ['counter',5,19,8,1],['chairs',4,24,5,1],['chairs',12,24,5,1],['chairs',4,26,5,1],
  ['optable',33,21,3,2],['cabinet',27,17,2,1],['cabinet',40,17,2,1],
  ['crate',52,18,2,2],['crate',61,24,2,2],['machine',64,17,3,2],['crate',56,26,1,1],
  ['gurney',30,32,2,1],
  ['autopsy',6,37,2,1],['autopsy',12,37,2,1],['autopsy',6,40,2,1],
  ['generator',24,36,4,2],
  ['bench',39,36,4,1],['bench',60,36,4,1],['bench',39,39,4,1],['bench',60,39,4,1],
];
const ITEMS = [
  ['hal',14,9],['doc',6,6,'prontuario'],
  ['pistol',9,18],['doc',15,21,'recepcao'],['ammo',18,27],['bandage',3,27],
  ['ammo',30,13],['bandage',22,7],['doc',28,9,'enfB'],
  ['doc',33,8,'codigo'],['bandage',40,9],['ammo',39,4],
  ['pharmkey',34,24],['doc',29,26,'cirurgia'],['ammo',41,27],['medkit',27,27],
  ['hal',47,5],['hal',51,8],['doc',52,9,'memorando'],['ammo',45,9],
  ['shotgun',64,6],['shells',66,9],['keycard',59,8],['doc',57,9,'seguranca'],['hal',66,5],
  ['fuse',62,21],['shells',53,27],['ammo',66,27],['medkit',58,19],['doc',65,26,'manutencao'],
  ['ammo',44,31],['shells',60,31],['bandage',5,31],
  ['medkit',4,40],['hal',17,40],['doc',15,35,'legista'],['ammo',9,40],['shells',18,36],
  ['ammo',31,39],['shells',45,40],['ammo',58,40],
];
const ENEMIES = [
  ['w',22,13],['w',50,13],['w',62,13],['r',33,13],
  ['w',25,6],['w',21,9],
  ['w',6,26],['w',15,22],['w',10,17],
  ['w',39,3],
  ['w',29,19],['w',39,25],['r',41,18],['w',30,27],
  ['w',51,9],['w',46,5],
  ['w',66,7],
  ['r',47,22],
  ['w',54,22],['w',60,20],['r',65,27],['w',58,27],
  ['w',14,31],['w',36,31],['r',62,31],['w',50,31],
  ['w',4,36],['w',9,38],['w',16,39],['r',13,35],['w',18,41],
  ['w',30,40],
];
const HALL_WAVE = [['t',52,38],['r',40,40],['r',64,40],['w',45,35],['w',58,35]];
const FUSEBOX = { x: 30 * TS + 8, y: 34 * TS + 2 };

const DOCS = {
  prontuario: ['Prontuário', 'PACIENTE NÃO IDENTIFICADO\nHomem, cerca de 30 anos. Trazido da estrada de acesso após acidente de carro. Cortes no braço, sem fraturas.\n\nExposição confirmada na chegada.\nConduta: HALDIVAX 20 mg. Repetir a cada 6 horas.\n\nObs.: sem documentos. Ninguém veio buscá-lo.'],
  recepcao: ['Aviso à recepção', 'Por ordem da direção, nenhum paciente recebe alta até segunda ordem.\n\nO estoque de Haldivax fica trancado na Farmácia. A chave está com o Dr. Moura, no Centro Cirúrgico.\n\nNão atendam a imprensa. Não atendam a família de ninguém.'],
  enfB: ['Bilhete amassado', 'Mãe,\nse você ler isso, eu tomei a injeção como mandaram. Disseram que é só pra segurar até a Halden mandar a cura.\n\nMas o homem da cama 4 parou de responder hoje cedo. Ele ainda está de olhos abertos.'],
  codigo: ['Post-it na geladeira', 'A Segurança trocou a senha da porta de novo.\n\nAgora é  {CODE}\n\nNão escrevam isso em lugar nenhum.\n— Valter'],
  cirurgia: ['Anotação do Dr. Moura', 'O Haldivax não cura. Ele só segura. Cada dose compra algumas horas.\n\nA Halden sabia disso desde o começo e mesmo assim chamou de "tratamento".\n\nSe eu não voltar, a chave da farmácia está no bolso do meu jaleco.'],
  memorando: ['Halden — memorando interno', 'CONFIDENCIAL\nAssunto: contenção municipal\n\nO Haldivax deve ser aplicado em todos os expostos. Ele retarda a progressão, mas não a reverte.\n\nA origem do agente não deve ser discutida com a equipe local.\nA cidade permanece isolada até nova avaliação.'],
  seguranca: ['Registro de segurança — 23h40', 'Pontes fechadas. Telefones mudos desde as 22h.\n\nOs homens da Halden tiraram o fusível do quadro geral e levaram para a Manutenção, na Ala Leste. Sem ele, o Saguão fica selado.\n\nO cartão da Ala Leste está na minha mesa.'],
  manutencao: ['Ordem de serviço', 'Retirar o fusível principal do quadro da Sala de Força (Corredor Sul).\nOrdem da Halden: manter o Saguão fechado.\n\nRecado a lápis no verso:\n"Trancaram o diretor lá dentro junto com os primeiros casos."'],
  legista: ['Relatório do legista', 'Os corpos não esfriam como deveriam. Três se levantaram durante a noite.\n\nOs que receberam Haldivax demoram mais para mudar. Os que não receberam... não demoram nada.\n\nO diretor tomou dose dupla. Está maior. Muito maior.'],
};

const WEAP = [
  { id: 'pistol', name: 'PISTOLA', cap: 12, cd: 15, rl: 60, dmg: 2, pel: 1, spread: .03, range: 260, noise: 210, kick: 2 },
  { id: 'shotgun', name: 'ESCOPETA', cap: 5, cd: 48, rl: 95, dmg: 1.6, pel: 7, spread: .2, range: 150, noise: 270, kick: 7 },
];
const ETYPE = {
  w: { hp: 5, r: 6, sp: .62, dmg: 12, sc: 1 },
  r: { hp: 3, r: 6, sp: 1.45, dmg: 9, sc: .95 },
  t: { hp: 46, r: 10, sp: .6, dmg: 28, sc: 1.75 },
};

/* ---------------- estado ---------------- */
let state = 'title', frame = 0;
let map, ftype, lockG, visited, props, doors, items, enemies, lights, rooms;
let P, cam = { x: 0, y: 0 }, shake = 0, power = false, bossDead = false, CODE = '0000';
let parts = [], tracers = [], rings = [], msgs = [], flashes = [], hallu = [];
let stats = { kills: 0, docs: 0, t0: 0, t: 0 };
let curRoom = null, banner = { text: '', life: 0 }, nearAct = null, eid = 0, whiteFlash = 0;
const flowD = new Int16Array(MW * MH), FQ = new Int32Array(MW * MH);
const DIR8 = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

function mkEnemy(t, x, y) {
  const s = ETYPE[t];
  return { id: eid++, type: t, x, y, hp: s.hp, max: s.hp, r: s.r, sc: s.sc, dmg: s.dmg, sp: s.sp,
    face: rnd(0, 6.28), step: rnd(0, 6), alert: 0, atk: 0, stun: 0, los: false, wt: ri(20, 120), wa: 0, wm: false,
    gown: t === 't' ? '#c9c7bd' : ['#6d8196', '#7d8f86', '#8a8a7a', '#5f6f7d'][ri(0, 3)] };
}

/* ---------------- construção do nível ---------------- */
function buildLevel() {
  map = grid(1); ftype = grid(null); lockG = grid(0); visited = grid(0);
  rooms = ROOMS.map(r => ({ id: r[0], x: r[1], y: r[2], w: r[3], h: r[4], style: r[5], name: r[6], seen: false }));
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { map[y][x] = 0; ftype[y][x] = r.style; }
  for (const [x0, y0, w, h] of OPENINGS) for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { map[y][x] = 0; ftype[y][x] = 'corr'; }
  doors = DOORS.map(d => ({ ...d, open: false }));
  for (const d of doors) for (let x = d.tx; x < d.tx + d.w; x++) { map[d.ty][x] = 0; ftype[d.ty][x] = 'corr'; lockG[d.ty][x] = 1; }
  props = PROPS.map(p => ({ t: p[0], x: p[1], y: p[2], w: p[3], h: p[4] }));
  for (const p of props) for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) map[y][x] = 4;
  items = ITEMS.map(a => ({ t: a[0], x: a[1] * TS + 8, y: a[2] * TS + 8, doc: a[3], got: false, ph: rnd(0, 6) }));
  enemies = ENEMIES.map(a => mkEnemy(a[0], a[1] * TS + 8, a[2] * TS + 8));
  lights = [];
  for (const r of rooms) {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (r.style === 'corr') {
      const horiz = r.w > r.h;
      const len = horiz ? r.w : r.h;
      for (let i = 4; i < len; i += 12) {
        const lx = horiz ? r.x + i : cx, ly = horiz ? cy : r.y + i;
        lights.push({ x: lx * TS, y: ly * TS, r: 46, k: .42, red: true, need: false, off: false });
        lights.push({ x: (horiz ? lx + 6 : lx) * TS, y: (horiz ? ly : ly + 6) * TS, r: 70, k: .5, need: true, flick: Math.random() < .35 });
      }
    } else {
      const big = Math.max(r.w, r.h);
      lights.push({ x: cx * TS, y: cy * TS, r: big * 7 + 30, k: .55, need: true, flick: Math.random() < .3 });
    }
  }
  lights.push({ x: 9 * TS, y: 6 * TS, r: 64, k: .5, need: false, flick: false });          // abajur na enfermaria A
  lights.push({ x: 11 * TS, y: 22 * TS, r: 110, k: .55, need: false, flick: true, hard: true }); // recepção piscando
  lights.push({ x: 34.5 * TS, y: 21.5 * TS, r: 80, k: .7, need: false, flick: true, hard: true }); // foco cirúrgico
  CODE = String(ri(1000, 9999));
  power = false; bossDead = false;
  P = { x: 9 * TS + 8, y: 6 * TS + 8, a: -Math.PI / 2, hp: 100, st: 100, inf: 32, light: true, tired: false,
    cur: -1, has: [false, false], mag: [0, 0], res: [0, 0], cd: 0, rl: 0, iframe: 0, hurtFx: 0, step: 0, dry: 0,
    inv: { bandage: 0, medkit: 0, hal: 0 }, keys: new Set(), flags: {}, useCd: 0 };
  parts = []; tracers = []; rings = []; msgs = []; flashes = []; hallu = [];
  stats = { kills: 0, docs: 0, t0: performance.now(), t: 0 };
  curRoom = null; banner = { text: '', life: 0 }; whiteFlash = 0;
  cam.x = P.x - W / 2; cam.y = P.y - H / 2;
  renderStatic();
  computeFlow();
}

/* ---------------- colisão / visão ---------------- */
function solidPx(px, py) {
  const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true;
  return map[ty][tx] !== 0 || lockG[ty][tx] === 1;
}
function lightBlock(px, py) {
  const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true;
  return map[ty][tx] === 1 || lockG[ty][tx] === 1;
}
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
function ray(x, y, a, max) {
  const c = Math.cos(a), s = Math.sin(a); let d = 0;
  while (d < max) { d += 3; if (lightBlock(x + c * d, y + s * d)) return d - 1; }
  return max;
}
const passable = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && map[y][x] === 0 && !lockG[y][x];
function computeFlow() {
  flowD.fill(-1);
  const sx = Math.floor(P.x / TS), sy = Math.floor(P.y / TS);
  let h = 0, t = 0; const s = sy * MW + sx; flowD[s] = 0; FQ[t++] = s;
  while (h < t) {
    const c = FQ[h++], d = flowD[c]; if (d >= 70) continue;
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
  const tx = Math.floor(e.x / TS), ty = Math.floor(e.y / TS);
  const cur = flowD[ty * MW + tx]; if (cur < 0) return null;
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

/* ---------------- áudio sintetizado ---------------- */
let AC = null, master = null, NB = null;
function ensureAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = .55; master.connect(AC.destination);
    NB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // ambiente: zumbido grave + ar
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
    const ag = AC.createGain(); ag.gain.value = .05; lp.connect(ag); ag.connect(master);
    for (const f of [48, 48.7, 72.3]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); }
    const ns = AC.createBufferSource(); ns.buffer = NB; ns.loop = true;
    const nf = AC.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 500; nf.Q.value = .6;
    const ng = AC.createGain(); ng.gain.value = .012; ns.connect(nf); nf.connect(ng); ng.connect(master); ns.start();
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
  if (src) { v = clamp(1 - dist(src.x, src.y, P.x, P.y) / 320, 0, 1); if (v <= .02) return; }
  switch (name) {
    case 'pistol': nz('lowpass', 2600, .2, .55); tone('square', 160, 45, .12, .35); break;
    case 'shotgun': nz('lowpass', 1500, .4, .9); tone('square', 110, 35, .25, .5); break;
    case 'dry': tone('square', 1800, 0, .03, .08); break;
    case 'reload': nz('highpass', 3000, .05, .2); nz('highpass', 2500, .06, .25, .18); break;
    case 'reloaded': nz('bandpass', 1800, .08, .3, 0, 3); break;
    case 'pick': tone('triangle', 880, 0, .08, .15); tone('triangle', 1320, 0, .12, .15, .07); break;
    case 'key': tone('triangle', 660, 0, .1, .18); tone('triangle', 990, 0, .1, .18, .09); tone('triangle', 1320, 0, .2, .18, .18); break;
    case 'door': nz('lowpass', 500, .45, .4); tone('sawtooth', 90, 60, .4, .1); break;
    case 'hurt': tone('sawtooth', 220, 70, .25, .3); nz('lowpass', 900, .15, .3); break;
    case 'hit': nz('lowpass', 900, .09, .3 * v); break;
    case 'groan': { const f = rnd(70, 120); tone('sawtooth', f, f * .7, rnd(.6, 1.1), .12 * v); tone('sine', f * 2.01, f * 1.3, .8, .05 * v); break; }
    case 'scream': tone('sawtooth', 420, 160, .5, .18 * v); nz('bandpass', 1400, .4, .12 * v, 0, 4); break;
    case 'roar': tone('sawtooth', 70, 40, 1.4, .4 * v); nz('lowpass', 300, 1.2, .4 * v); break;
    case 'die': tone('sawtooth', 140, 50, .5, .15 * v); break;
    case 'step': nz('lowpass', 320, .05, .07); break;
    case 'swing': nz('bandpass', 1200, .12, .22, 0, 2); break;
    case 'heal': tone('sine', 520, 780, .25, .15); break;
    case 'hal': nz('highpass', 3500, .3, .25); tone('sine', 300, 900, .4, .1, .1); break;
    case 'power': tone('sawtooth', 45, 140, 1.3, .25); nz('lowpass', 2000, .3, .4, 1.1); break;
    case 'heart': tone('sine', 60, 40, .12, .5); tone('sine', 55, 38, .12, .4, .18); break;
    case 'whisper': nz('bandpass', rnd(1500, 3000), 1.1, .07, 0, 9); break;
    case 'error': tone('square', 160, 0, .25, .12); break;
    case 'beep': tone('square', 1000, 0, .05, .08); break;
    case 'ok': tone('square', 880, 0, .08, .1); tone('square', 1320, 0, .15, .1, .09); break;
  }
}

/* ---------------- renderização estática (piso, paredes, objetos) ---------------- */
const PAL = {
  ward:   { f: ['#6f7d78', '#6a7873'], gr: '#56635f', up: '#a3a996', lo: '#4f6b62' },
  corr:   { f: ['#7a7c76', '#747670'], gr: '#5e605a', up: '#a5a394', lo: '#58655f' },
  lobby:  { f: ['#7f7464', '#796e5e'], gr: '#615848', up: '#ada085', lo: '#6b5a44' },
  or:     { f: ['#8c9a99', '#869493'], gr: '#6c7978', up: '#b6c1bd', lo: '#5d8a86' },
  pharm:  { f: ['#7a8581', '#747f7b'], gr: '#5d6763', up: '#aab2a2', lo: '#4f6b62' },
  sec:    { f: ['#55524c', '#504d47'], gr: '#403e39', up: '#8c877a', lo: '#4a4740' },
  staff:  { f: ['#6f6858', '#696252'], gr: '#554e40', up: '#a69c83', lo: '#6b5a44' },
  maint:  { f: ['#5a5d58', '#555853'], gr: '#464944', up: '#7c7e77', lo: '#4b4e4a' },
  morgue: { f: ['#6c7b82', '#66757c'], gr: '#536067', up: '#9cadb3', lo: '#4c6570' },
};
function blood(ctx, x, y, r, a = .55) {
  ctx.fillStyle = `rgba(78,12,10,${a})`;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + rnd(-r, r) * .6, y + rnd(-r, r) * .6, r * rnd(.3, .7), 0, 7); ctx.fill(); }
}
function renderStatic() {
  sg.fillStyle = '#06080a'; sg.fillRect(0, 0, stat.width, stat.height);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const px = x * TS, py = y * TS;
    if (map[y][x] === 1) {
      const below = y + 1 < MH && map[y + 1][x] !== 1;
      if (below) {
        const p = PAL[ftype[y + 1][x] || 'corr'];
        sg.fillStyle = p.up; sg.fillRect(px, py, 16, 10);
        sg.fillStyle = p.lo; sg.fillRect(px, py + 10, 16, 5);
        sg.fillStyle = 'rgba(255,255,255,.08)'; sg.fillRect(px, py + 10, 16, 1);
        sg.fillStyle = '#23241f'; sg.fillRect(px, py + 15, 16, 1);
        sg.fillStyle = '#191c1c'; sg.fillRect(px, py, 16, 2);
        if (Math.random() < .55) { sg.fillStyle = 'rgba(55,38,28,.35)'; sg.fillRect(px + ri(0, 14), py + 2, 1, ri(3, 10)); }
        if (Math.random() < .2) { sg.fillStyle = 'rgba(0,0,0,.25)'; sg.fillRect(px + ri(0, 10), py + ri(3, 8), ri(3, 6), 1); }
        if (Math.random() < .08) blood(sg, px + 8, py + 9, 4, .45);
      } else {
        sg.fillStyle = '#14181a'; sg.fillRect(px, py, 16, 16);
        const fl = (xx, yy) => xx >= 0 && yy >= 0 && xx < MW && yy < MH && map[yy][xx] !== 1;
        sg.fillStyle = '#2a3133';
        if (fl(x - 1, y)) sg.fillRect(px, py, 1, 16);
        if (fl(x + 1, y)) sg.fillRect(px + 15, py, 1, 16);
        if (fl(x, y - 1)) sg.fillRect(px, py, 16, 1);
      }
    } else {
      const p = PAL[ftype[y][x] || 'corr'];
      sg.fillStyle = p.f[(x + y) & 1]; sg.fillRect(px, py, 16, 16);
      sg.fillStyle = p.gr; sg.fillRect(px, py, 16, 1); sg.fillRect(px, py, 1, 16);
      for (let i = 0; i < 4; i++) { sg.fillStyle = `rgba(0,0,0,${rnd(.06, .16)})`; sg.fillRect(px + ri(1, 14), py + ri(1, 14), 1, 1); }
      if (Math.random() < .07) { sg.strokeStyle = 'rgba(0,0,0,.3)'; sg.beginPath(); sg.moveTo(px + ri(2, 14), py + 1); sg.lineTo(px + ri(2, 14), py + ri(6, 15)); sg.lineTo(px + ri(2, 14), py + 15); sg.stroke(); }
      if (Math.random() < .06) { sg.fillStyle = 'rgba(40,30,20,.25)'; sg.beginPath(); sg.arc(px + 8, py + 8, rnd(3, 8), 0, 7); sg.fill(); }
      // sombra das paredes (oclusão)
      if (y > 0 && map[y - 1][x] === 1) { const gr = sg.createLinearGradient(0, py, 0, py + 7); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = gr; sg.fillRect(px, py, 16, 7); }
      if (x > 0 && map[y][x - 1] === 1) { sg.fillStyle = 'rgba(0,0,0,.28)'; sg.fillRect(px, py, 3, 16); }
      if (x < MW - 1 && map[y][x + 1] === 1) { sg.fillStyle = 'rgba(0,0,0,.2)'; sg.fillRect(px + 14, py, 2, 16); }
    }
  }
  // sujeira e sangue
  for (const r of rooms) {
    const n = Math.round(r.w * r.h / 14);
    for (let i = 0; i < n; i++) {
      const x = (r.x + rnd(.5, r.w - .5)) * TS, y = (r.y + rnd(.5, r.h - .5)) * TS, k = Math.random();
      if (k < .3) blood(sg, x, y, rnd(4, 12));
      else if (k < .55) { sg.fillStyle = '#d8d4c6'; sg.save(); sg.translate(x, y); sg.rotate(rnd(0, 3)); sg.fillRect(-3, -2, 6, 4); sg.fillStyle = '#9a978c'; sg.fillRect(-2, -1, 4, 1); sg.restore(); }
      else if (k < .72) { sg.fillStyle = ['#e8e8e8', '#c74444', '#5aa0c8', '#e0c050'][ri(0, 3)]; sg.fillRect(x, y, 2, 1); sg.fillRect(x + 3, y + 2, 1, 1); }
      else if (k < .85) { sg.fillStyle = 'rgba(200,220,230,.5)'; for (let j = 0; j < 4; j++) sg.fillRect(x + rnd(-4, 4), y + rnd(-4, 4), 1, 1); }
      else { sg.strokeStyle = 'rgba(70,14,12,.45)'; sg.lineWidth = 3; sg.beginPath(); sg.moveTo(x, y); sg.lineTo(x + rnd(-40, 40), y + rnd(-20, 20)); sg.stroke(); sg.lineWidth = 1; }
    }
  }
  for (const p of props) drawProp(p);
  // decorações nas paredes
  const face = (x, y) => y + 1 < MH && map[y][x] === 1 && map[y + 1][x] !== 1;
  for (let x = 2; x < 30; x++) if (face(x, 1) && x % 4 === 1) { const px = x * TS, py = TS; sg.fillStyle = '#0d1624'; sg.fillRect(px + 2, py + 2, 12, 8); sg.fillStyle = '#1b2a40'; sg.fillRect(px + 3, py + 3, 10, 3); sg.fillStyle = '#555'; sg.fillRect(px + 7, py + 2, 1, 8); sg.fillRect(px + 2, py + 6, 12, 1); }
  for (let x = 32; x < 42; x++) if (face(x, 1)) { const px = x * TS, py = TS; sg.fillStyle = '#4e5d66'; sg.fillRect(px + 1, py + 1, 14, 14); sg.fillStyle = '#3a464d'; sg.fillRect(px + 8, py + 1, 1, 14); sg.fillStyle = '#25302f'; for (let i = 0; i < 3; i++) { sg.fillRect(px + 3, py + 3 + i * 2, 3, 1); sg.fillRect(px + 10, py + 3 + i * 2, 3, 1); } }
  for (let x = 2; x < 20; x++) if (face(x, 33)) { const px = x * TS, py = 33 * TS; sg.fillStyle = '#8f9ca1'; sg.fillRect(px + 1, py + 1, 6, 6); sg.fillRect(px + 9, py + 1, 6, 6); sg.fillRect(px + 1, py + 8, 6, 6); sg.fillRect(px + 9, py + 8, 6, 6); sg.fillStyle = '#4c575b'; sg.fillRect(px + 3, py + 4, 2, 1); sg.fillRect(px + 11, py + 4, 2, 1); sg.fillRect(px + 3, py + 11, 2, 1); sg.fillRect(px + 11, py + 11, 2, 1); }
  { const px = 30 * TS, py = 33 * TS; sg.fillStyle = '#3e4440'; sg.fillRect(px + 1, py + 1, 14, 14); sg.fillStyle = '#e0c040'; sg.fillRect(px + 2, py + 2, 12, 2); sg.fillStyle = '#1a1d1b'; sg.fillRect(px + 4, py + 6, 8, 7); }
  const sign = (t, x, y, c = '#1f3b36') => { sg.font = '10px VT323, monospace'; const w = Math.ceil(sg.measureText(t).width) + 6; sg.fillStyle = c; sg.fillRect(x * TS, y * TS + 2, w, 9); sg.fillStyle = '#d9e2dc'; sg.textBaseline = 'top'; sg.fillText(t, x * TS + 3, y * TS + 2); };
  sign('ENFERMARIA A', 3, 11); sign('ENFERMARIA B', 19, 11); sign('FUNCIONÁRIOS', 32, 11); sign('FARMÁCIA', 44, 11); sign('SEGURANÇA', 56, 11);
  sign('NECROTÉRIO', 13, 29); sign('FORÇA', 27, 29); sign('SAGUÃO / SAÍDA', 50, 29, '#1d4a2a'); sign('RECEPÇÃO', 4, 15);
}
function drawProp(p) {
  const x = p.x * TS, y = p.y * TS, w = p.w * TS, h = p.h * TS, c = sg;
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 3, y + 4, w - 2, h - 2);
  switch (p.t) {
    case 'bed': {
      c.fillStyle = '#8f9898'; c.fillRect(x + 1, y + 1, w - 2, h - 2);
      c.fillStyle = '#c8cdc4'; c.fillRect(x + 2, y + 2, w - 4, h - 4);
      c.fillStyle = '#5f857e'; c.fillRect(x + 2, y + 11, w - 4, h - 13);
      c.fillStyle = '#4b6c66'; c.fillRect(x + 2, y + 11, w - 4, 2);
      c.fillStyle = '#e4e5dc'; c.fillRect(x + 4, y + 3, w - 8, 6);
      if (Math.random() < .5) blood(c, x + 8, y + rnd(12, 26), 4, .6);
      c.fillStyle = '#6e7676'; c.fillRect(x + 1, y + h - 2, w - 2, 1);
      break; }
    case 'gurney': {
      c.fillStyle = '#9aa3a3'; c.fillRect(x + 1, y + 3, w - 2, h - 6);
      c.fillStyle = '#d5d6cd'; c.fillRect(x + 3, y + 4, w - 6, h - 8);
      c.fillStyle = '#cfd0c6'; c.fillRect(x + 6, y + 5, w - 12, h - 10);
      blood(c, x + w / 2, y + h / 2, 5, .55);
      c.fillStyle = '#333'; c.fillRect(x + 2, y + h - 3, 2, 2); c.fillRect(x + w - 4, y + h - 3, 2, 2);
      break; }
    case 'table': c.fillStyle = '#4b3d2e'; c.fillRect(x, y, w, h); c.fillStyle = '#6a5640'; c.fillRect(x + 1, y + 1, w - 2, h - 3);
      c.fillStyle = '#e8e4d8'; c.fillRect(x + 8, y + 6, 6, 4); c.fillStyle = '#7a3a2a'; c.fillRect(x + 30, y + 8, 4, 4); c.fillStyle = '#ddd'; c.fillRect(x + 44, y + 14, 5, 6); break;
    case 'shelf': c.fillStyle = '#3b4142'; c.fillRect(x, y, w, h); c.fillStyle = '#596163'; c.fillRect(x, y, w, 3);
      for (let i = 2; i < w - 3; i += 4) { c.fillStyle = ['#e8e8e0', '#4aa3b8', '#d05050', '#e0c060', '#8fd08f'][ri(0, 4)]; c.fillRect(x + i, y + 5, 3, ri(4, 8)); } break;
    case 'desk': c.fillStyle = '#3f352b'; c.fillRect(x, y, w, h); c.fillStyle = '#56493a'; c.fillRect(x + 1, y + 1, w - 2, h - 4);
      for (let i = 0; i < 3; i++) { const mx = x + 6 + i * 18; c.fillStyle = '#1b1d1c'; c.fillRect(mx, y + 3, 14, 10); c.fillStyle = '#123018'; c.fillRect(mx + 1, y + 4, 12, 8); c.fillStyle = '#3cff7a'; c.fillRect(mx + 3, y + 6, 4, 1); }
      c.fillStyle = '#ddd'; c.fillRect(x + 20, y + 20, 8, 5); break;
    case 'counter': c.fillStyle = '#5e4f3c'; c.fillRect(x, y, w, h); c.fillStyle = '#8a7860'; c.fillRect(x, y, w, 5); c.fillStyle = '#4a3e2f'; c.fillRect(x, y + 12, w, 4);
      c.fillStyle = '#1d1f1e'; c.fillRect(x + 20, y + 1, 10, 4); c.fillStyle = '#ddd'; c.fillRect(x + 70, y + 1, 7, 3); break;
    case 'chairs': for (let i = 0; i < p.w; i++) { const cx = x + i * 16; c.fillStyle = '#2b3d55'; c.fillRect(cx + 2, y + 2, 12, 12); c.fillStyle = '#3d5a7a'; c.fillRect(cx + 2, y + 2, 12, 5); c.fillStyle = '#222'; c.fillRect(cx + 1, y + 14, 14, 1); }
      if (Math.random() < .6) blood(c, x + rnd(10, w - 10), y + 8, 4, .5); break;
    case 'optable': c.fillStyle = '#6d797b'; c.fillRect(x + 4, y + 2, w - 8, h - 4); c.fillStyle = '#9fadaf'; c.fillRect(x + 6, y + 4, w - 12, h - 8);
      c.fillStyle = '#ccd8d6'; c.fillRect(x + 10, y + 8, w - 20, h - 16); blood(c, x + w / 2, y + h / 2, 10, .75);
      c.fillStyle = '#8b959a'; c.fillRect(x + w - 6, y, 4, 4); break;
    case 'cabinet': c.fillStyle = '#7f8b8a'; c.fillRect(x, y, w, h); c.fillStyle = '#aab5b3'; c.fillRect(x + 1, y + 1, w - 2, 4); c.fillStyle = '#3c4645'; c.fillRect(x + w / 2, y + 5, 1, h - 6); break;
    case 'crate': c.fillStyle = '#5c472e'; c.fillRect(x, y, w, h); c.fillStyle = '#7a5f3e'; c.fillRect(x + 1, y + 1, w - 2, h - 2);
      c.fillStyle = '#4a3a26'; for (let i = 4; i < h; i += 6) c.fillRect(x + 1, y + i, w - 2, 1); c.fillRect(x + 1, y + 1, 1, h - 2); break;
    case 'machine': c.fillStyle = '#3e4642'; c.fillRect(x, y, w, h); c.fillStyle = '#525c57'; c.fillRect(x + 1, y + 1, w - 2, 6);
      for (let i = 0; i < 5; i++) { c.fillStyle = ['#e33', '#3e3', '#ec3'][i % 3]; c.fillRect(x + 5 + i * 8, y + 12, 2, 2); } c.fillStyle = '#222'; c.fillRect(x + 4, y + 18, w - 8, 8); break;
    case 'autopsy': c.fillStyle = '#7f8c90'; c.fillRect(x + 1, y + 2, w - 2, h - 4); c.fillStyle = '#b7c2c4'; c.fillRect(x + 2, y + 3, w - 4, h - 6);
      c.fillStyle = '#e2e2d8'; c.fillRect(x + 4, y + 4, w - 8, h - 8); c.beginPath(); c.arc(x + 7, y + 8, 3, 0, 7); c.fill(); blood(c, x + 18, y + 8, 3, .5); break;
    case 'generator': c.fillStyle = '#4c512a'; c.fillRect(x, y, w, h); c.fillStyle = '#6a7138'; c.fillRect(x + 1, y + 1, w - 2, 8);
      for (let i = 0; i < w; i += 6) { c.fillStyle = (i / 6) % 2 ? '#111' : '#d8b830'; c.fillRect(x + i, y + h - 4, 6, 4); } c.fillStyle = '#2a2d22'; c.fillRect(x + 6, y + 12, 20, 10); break;
    case 'bench': c.fillStyle = '#4e3b28'; c.fillRect(x, y + 3, w, h - 6); c.fillStyle = '#6e5538'; c.fillRect(x, y + 3, w, 3); break;
  }
}
function drawCorpse(e) {
  sg.save(); sg.translate(e.x, e.y); blood(sg, 0, 0, 9 * e.sc, .6); sg.rotate(e.face + Math.PI + rnd(-.5, .5)); sg.scale(e.sc, e.sc);
  sg.fillStyle = '#2a2724'; sg.fillRect(-8, -4, 5, 3); sg.fillRect(-8, 1, 5, 3);
  sg.fillStyle = shade(e.gown, -.35); sg.fillRect(-4, -5, 9, 10);
  sg.fillStyle = '#5b6553'; sg.beginPath(); sg.arc(7, 0, 3.4, 0, 7); sg.fill();
  sg.fillRect(0, -8, 3, 4); sg.fillRect(2, 5, 5, 2);
  sg.restore();
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const f = v => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255);
  return `rgb(${f(r)},${f(gg)},${f(b)})`;
}

/* ---------------- entrada ---------------- */
const keys = {};
const mouse = { x: W / 2, y: H / 2, down: false };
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
cv.addEventListener('mousemove', e => { const p = toCanvas(e.clientX, e.clientY); mouse.x = p.x; mouse.y = p.y; });
cv.addEventListener('mousedown', e => { ensureAudio(); const p = toCanvas(e.clientX, e.clientY); mouse.x = p.x; mouse.y = p.y; if (e.button === 0) mouse.down = true; });
addEventListener('mouseup', () => { mouse.down = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', () => { if (state === 'play') act('swap'); }, { passive: true });

const touchEl = document.getElementById('touch');
const STICK_R = 52;
function setStickVis(s, active) {
  s.el.classList.toggle('ghost', !active);
  if (active) { s.el.style.left = s.ox + 'px'; s.el.style.top = s.oy + 'px'; }
  else { s.el.style.left = ''; s.el.style.top = ''; }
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
    if (m > STICK_R) { // o centro acompanha o dedo, para não "travar" na borda
      s.ox += dx * (1 - STICK_R / m) * .35; s.oy += dy * (1 - STICK_R / m) * .35;
      dx = t.clientX - s.ox; dy = t.clientY - s.oy; const m2 = Math.hypot(dx, dy); dx *= STICK_R / m2; dy *= STICK_R / m2;
    }
    s.mx = dx / STICK_R; s.my = dy / STICK_R; setStickVis(s, true);
  }
}, { passive: false });
const endTouch = e => {
  for (const t of e.changedTouches) for (const s of [sticks.L, sticks.R]) if (s.id === t.identifier) { s.id = null; s.mx = 0; s.my = 0; setStickVis(s, false); }
};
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
    case 'swap': { const n = P.cur < 0 ? 0 : (P.cur + 1) % 2; if (P.has[n]) selectW(n); else if (P.has[1 - n]) selectW(1 - n); break; }
    case 'w0': if (P.has[0]) selectW(0); break;
    case 'w1': if (P.has[1]) selectW(1); break;
  }
}

/* ---------------- ações do jogador ---------------- */
function msg(t, c = '#e8e2d6') { msgs.push({ t, c, life: 200 }); if (msgs.length > 4) msgs.shift(); }
function selectW(n) { if (P.cur === n) return; P.cur = n; P.rl = 0; P.cd = 18; sfx('reload'); }
function startReload() {
  if (P.cur < 0 || P.rl > 0) return;
  const w = WEAP[P.cur];
  if (P.mag[P.cur] >= w.cap || P.res[P.cur] <= 0) return;
  P.rl = w.rl; sfx('reload');
}
function finishReload() {
  const w = WEAP[P.cur], need = w.cap - P.mag[P.cur], n = Math.min(need, P.res[P.cur]);
  P.mag[P.cur] += n; P.res[P.cur] -= n; sfx('reloaded');
}
function tryFire() {
  if (P.cd > 0 || P.rl > 0) return;
  if (P.cur < 0) { melee(); return; }
  const w = WEAP[P.cur];
  if (P.mag[P.cur] <= 0) {
    if (P.res[P.cur] > 0) startReload(); else if (P.dry <= 0) { sfx('dry'); P.dry = 25; msg('Sem munição', '#f88'); }
    P.cd = 12; return;
  }
  P.mag[P.cur]--; P.cd = w.cd;
  const ox = P.x + Math.cos(P.a) * 11, oy = P.y + Math.sin(P.a) * 11;
  const sway = P.inf > 75 ? rnd(-.06, .06) : 0;
  for (let i = 0; i < w.pel; i++) hitscan(ox, oy, P.a + rnd(-w.spread, w.spread) + sway, w.range, w.dmg, w.kick);
  flashes.push({ x: ox, y: oy, life: 4 }); shake = Math.max(shake, w.kick * .9);
  sfx(w.id); noise(P.x, P.y, w.noise);
  const pa = P.a + Math.PI / 2;
  parts.push({ x: P.x, y: P.y, vx: Math.cos(pa) * rnd(.8, 1.6), vy: Math.sin(pa) * rnd(.8, 1.6), life: 40, c: w.id === 'shotgun' ? '#b83a2a' : '#d6b048', s: 1, type: 'casing' });
  if (P.mag[P.cur] === 0 && P.res[P.cur] > 0) startReload();
}
function hitscan(x, y, a, range, dmg, kick) {
  const c = Math.cos(a), s = Math.sin(a); let d = 0, hx = x, hy = y, hit = null;
  while (d < range) {
    d += 3; hx = x + c * d; hy = y + s * d;
    if (lightBlock(hx, hy)) { for (let i = 0; i < 4; i++) parts.push({ x: hx - c * 2, y: hy - s * 2, vx: -c * rnd(.5, 2) + rnd(-1, 1), vy: -s * rnd(.5, 2) + rnd(-1, 1), life: 12, c: '#ffd27a', s: 1, type: 'spark' }); break; }
    for (const e of enemies) { if (!e.dead && (hx - e.x) ** 2 + (hy - e.y) ** 2 < e.r * e.r) { hit = e; break; } }
    if (hit) break;
  }
  tracers.push({ x1: x, y1: y, x2: hx, y2: hy, life: 4 });
  if (hit) damageEnemy(hit, dmg * (range > 200 && d > 150 ? .8 : 1), a, kick, hx, hy);
}
function damageEnemy(e, dmg, a, kick, hx, hy) {
  e.hp -= dmg; e.alert = 600; e.stun = Math.max(e.stun, e.type === 't' ? 3 : 9);
  const k = e.type === 't' ? kick * .15 : kick * .7;
  moveEnt(e, Math.cos(a) * k, Math.sin(a) * k, e.r * .7);
  for (let i = 0; i < 6; i++) parts.push({ x: hx, y: hy, vx: Math.cos(a + rnd(-.6, .6)) * rnd(.5, 2.5), vy: Math.sin(a + rnd(-.6, .6)) * rnd(.5, 2.5), life: rnd(14, 26), c: '#7a0f0c', s: rnd(1, 2), type: 'blood' });
  sfx('hit', e);
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true; stats.kills++; drawCorpse(e); sfx(e.type === 't' ? 'roar' : 'die', e);
  if (e.type === 't') {
    bossDead = true; shake = 12;
    const d = doors.find(d => d.lock === 'boss'); openDoor(d, true);
    msg('O diretor caiu. A saída está livre.', '#9f9');
  }
}
function melee() {
  P.cd = 32; sfx('swing');
  let any = false;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = dist(P.x, P.y, e.x, e.y), a = Math.atan2(e.y - P.y, e.x - P.x);
    if (d < 20 + e.r && Math.abs(angDiff(P.a, a)) < 1.1) { any = true; damageEnemy(e, 1, a, 12, e.x, e.y); e.stun = 35; }
  }
  parts.push({ x: P.x + Math.cos(P.a) * 12, y: P.y + Math.sin(P.a) * 12, vx: 0, vy: 0, life: 6, c: 'rgba(255,255,255,.6)', s: 3, type: 'swipe', a: P.a });
  if (!any) noise(P.x, P.y, 50);
}
function heal() {
  if (P.hp >= 100) { msg('Saúde já está cheia'); return; }
  if (P.inv.bandage > 0) { P.inv.bandage--; P.hp = Math.min(100, P.hp + 30); sfx('heal'); msg('Curativo aplicado  +30', '#9f9'); }
  else if (P.inv.medkit > 0) { P.inv.medkit--; P.hp = Math.min(100, P.hp + 70); sfx('heal'); msg('Kit médico usado  +70', '#9f9'); }
  else msg('Nenhum item de cura', '#f88');
}
function useHal() {
  if (P.inv.hal <= 0) { msg('Sem doses de Haldivax', '#c9f'); return; }
  P.inv.hal--; P.inf = Math.max(0, P.inf - 38); sfx('hal'); msg('Haldivax aplicado — a infecção recua', '#c9f'); P.hurtFx = 0;
}
function noise(x, y, r) {
  rings.push({ x, y, r: 3, max: Math.min(r, 160) });
  for (const e of enemies) {
    if (e.dead) continue;
    const d = dist(x, y, e.x, e.y);
    if (d < r * .55 || (d < r && los(x, y, e.x, e.y))) { if (e.alert <= 0 && e.type === 'r') sfx('scream', e); e.alert = Math.max(e.alert, 380); }
  }
}
function hurtPlayer(dmg, a) {
  if (P.iframe > 0) return;
  P.hp -= dmg; P.iframe = 40; P.inf = Math.min(100, P.inf + 4); shake = 8; P.hurtFx = 24;
  moveEnt(P, Math.cos(a) * 8, Math.sin(a) * 8, 5);
  for (let i = 0; i < 8; i++) parts.push({ x: P.x, y: P.y, vx: Math.cos(a + rnd(-1, 1)) * rnd(.5, 2), vy: Math.sin(a + rnd(-1, 1)) * rnd(.5, 2), life: 20, c: '#8a1410', s: 1.5, type: 'blood' });
  sfx('hurt');
  if (P.hp <= 0) gameOver('Você foi devorado no escuro.');
}
function openDoor(d, silent) {
  if (!d || d.open) return;
  d.open = true;
  for (let x = d.tx; x < d.tx + d.w; x++) lockG[d.ty][x] = 0;
  sfx('door'); if (!silent) noise((d.tx + d.w / 2) * TS, d.ty * TS + 8, 140);
  computeFlow();
}
function powerOn() {
  power = true; P.keys.delete('fuse'); whiteFlash = 18; sfx('power');
  msg('A energia voltou. A porta do Saguão se abriu.', '#ff9');
  const d = doors.find(d => d.lock === 'power'); openDoor(d, true);
  for (const [t, x, y] of HALL_WAVE) { const e = mkEnemy(t, x * TS + 8, y * TS + 8); if (t === 't') e.boss = true; enemies.push(e); }
  noise(FUSEBOX.x, FUSEBOX.y, 220);
  setTimeout(() => sfx('roar'), 1200);
}
function doUse() {
  if (P.useCd > 0) return; P.useCd = 15;
  const n = nearAct; if (!n) return;
  if (n.kind === 'fuse') {
    if (P.keys.has('fuse')) powerOn(); else { msg('Quadro de força: falta o fusível principal.'); P.flags.fuseTried = true; }
    return;
  }
  const d = n.d;
  switch (d.lock) {
    case 'pharmkey': if (P.keys.has('pharmkey')) { openDoor(d); P.keys.delete('pharmkey'); msg('Farmácia destrancada'); } else { sfx('error'); msg('Trancada. A chave está com o Dr. Moura.'); P.flags.pharmTried = true; } break;
    case 'keypad': openKeypad(d); break;
    case 'keycard': if (P.keys.has('keycard')) { openDoor(d); msg('Cartão aceito. Ala Leste liberada.', '#9f9'); sfx('ok'); } else { sfx('error'); msg('Leitor de cartão: acesso negado.'); } break;
    case 'power': sfx('error'); msg('Porta de aço sem energia. O quadro fica na Sala de Força.'); P.flags.powerTried = true; break;
    case 'boss': sfx('error'); msg('A porta não abre. Algo enorme bate do outro lado...'); break;
  }
}
function take(it) {
  it.got = true;
  switch (it.t) {
    case 'pistol': P.has[0] = true; P.mag[0] = 12; P.res[0] += 8; selectW(0); sfx('key'); msg('Pistola encontrada', '#ff9'); break;
    case 'shotgun': P.has[1] = true; P.mag[1] = 5; P.res[1] += 4; selectW(1); sfx('key'); msg('Escopeta encontrada', '#ff9'); break;
    case 'ammo': P.res[0] += 10; sfx('pick'); msg('Munição de pistola +10'); break;
    case 'shells': P.res[1] += 5; sfx('pick'); msg('Cartuchos de escopeta +5'); break;
    case 'bandage': P.inv.bandage++; sfx('pick'); msg('Curativo'); break;
    case 'medkit': P.inv.medkit++; sfx('pick'); msg('Kit médico'); break;
    case 'hal': P.inv.hal++; sfx('pick'); msg('Dose de Haldivax', '#c9f'); break;
    case 'pharmkey': P.keys.add('pharmkey'); sfx('key'); msg('Chave da farmácia', '#ff9'); break;
    case 'keycard': P.keys.add('keycard'); sfx('key'); msg('Cartão da Ala Leste', '#ff9'); break;
    case 'fuse': P.keys.add('fuse'); sfx('key'); msg('Fusível principal', '#ff9'); break;
    case 'doc': stats.docs++; sfx('pick'); if (it.doc === 'codigo') P.flags.code = true; showDoc(it.doc); break;
  }
}
function findNear() {
  let best = null, bd = 30;
  for (const d of doors) {
    if (d.open) continue;
    const cx = (d.tx + d.w / 2) * TS, cy = d.ty * TS + 8, dd = dist(P.x, P.y, cx, cy);
    if (dd < bd) { bd = dd; best = { kind: 'door', d, x: cx, y: cy }; }
  }
  if (!power) { const dd = dist(P.x, P.y, FUSEBOX.x, FUSEBOX.y + 8); if (dd < bd) best = { kind: 'fuse', x: FUSEBOX.x, y: FUSEBOX.y }; }
  return best;
}
function promptText(n) {
  if (!n) return '';
  if (n.kind === 'fuse') return P.keys.has('fuse') ? 'Instalar fusível' : 'Quadro de força';
  const d = n.d;
  return { pharmkey: P.keys.has('pharmkey') ? 'Abrir a farmácia' : 'Porta trancada', keypad: 'Digitar senha', keycard: P.keys.has('keycard') ? 'Usar cartão' : 'Leitor de cartão', power: 'Porta sem energia', boss: 'Saída bloqueada' }[d.lock];
}
function objective() {
  const dOpen = l => doors.find(d => d.lock === l).open;
  if (!P.has[0]) return 'Ache algo para se defender — tente a Recepção';
  if (!dOpen('pharmkey')) return P.keys.has('pharmkey') ? 'Abra a Farmácia (Corredor Norte)' : (P.flags.pharmTried ? 'Ache a chave da farmácia no Centro Cirúrgico' : 'Procure o estoque de Haldivax na Farmácia');
  if (!dOpen('keycard')) {
    if (P.keys.has('keycard')) return 'Use o cartão na porta da Ala Leste';
    if (dOpen('keypad')) return 'Pegue o cartão na mesa da Segurança';
    return P.flags.code ? `Abra a Segurança com a senha ${CODE}` : 'Descubra a senha da Segurança';
  }
  if (!power) return P.keys.has('fuse') ? 'Instale o fusível na Sala de Força (Corredor Sul)' : 'Procure o fusível na Manutenção';
  if (!bossDead) return 'Atravesse o Saguão até a saída';
  return 'Saia do hospital';
}

/* ---------------- interface (DOM) ---------------- */
const scr = document.getElementById('screen'), modal = document.getElementById('modal'), mbody = document.getElementById('modalBody');
function showScreen(html) { scr.innerHTML = html; scr.hidden = false; }
function hideScreen() { scr.hidden = true; }
function showDoc(id) {
  const [title, text] = DOCS[id];
  mbody.className = 'panel';
  mbody.innerHTML = '';
  const h = document.createElement('h3'); h.textContent = title;
  const pre = document.createElement('pre'); pre.textContent = text.replace('{CODE}', CODE);
  const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'FECHAR';
  b.onclick = closeModal; b.addEventListener('touchstart', e => { e.preventDefault(); closeModal(); }, { passive: false });
  mbody.append(h, pre, b);
  openModal();
}
function openKeypad(d) {
  let val = '';
  mbody.className = 'panel keypad';
  mbody.innerHTML = '<h3>SEGURANÇA</h3><div class="disp">____</div><div class="grid"></div><button class="btn">SAIR</button>';
  const disp = mbody.querySelector('.disp'), gridEl = mbody.querySelector('.grid');
  const upd = () => { disp.textContent = (val + '____').slice(0, 4); };
  const press = k => {
    if (k === 'C') { val = ''; upd(); sfx('beep'); return; }
    if (k === '<') { val = val.slice(0, -1); upd(); sfx('beep'); return; }
    if (val.length >= 4) return;
    val += k; upd(); sfx('beep');
    if (val.length === 4) {
      if (val === CODE) { disp.textContent = 'OK'; sfx('ok'); setTimeout(() => { closeModal(); openDoor(d); msg('Porta da Segurança aberta', '#9f9'); }, 450); }
      else { disp.classList.add('err'); sfx('error'); setTimeout(() => { disp.classList.remove('err'); val = ''; upd(); }, 600); }
    }
  };
  for (const k of ['1','2','3','4','5','6','7','8','9','C','0','<']) {
    const b = document.createElement('button'); b.textContent = k;
    b.addEventListener('touchstart', e => { e.preventDefault(); press(k); }, { passive: false });
    b.addEventListener('click', () => press(k));
    gridEl.append(b);
  }
  const ex = mbody.querySelector('.btn'); ex.onclick = closeModal; ex.addEventListener('touchstart', e => { e.preventDefault(); closeModal(); }, { passive: false });
  const kh = e => { if (/^Digit\d$/.test(e.code)) press(e.code.slice(5)); else if (e.code === 'Backspace') press('<'); else if (e.code === 'Escape') closeModal(); };
  addEventListener('keydown', kh); modal._kh = kh;
  openModal();
}
function openModal() { state = 'modal'; resetSticks(); modal.hidden = false; }
function closeModal() {
  modal.hidden = true; if (modal._kh) { removeEventListener('keydown', modal._kh); modal._kh = null; }
  if (state === 'modal') state = 'play';
}
function pauseGame() {
  state = 'pause'; resetSticks();
  showScreen(`<div><h1 style="font-size:64px">PAUSA</h1><h2>${objective()}</h2>
  <button class="btn" id="bRes">CONTINUAR</button><button class="btn red" id="bRst">RECOMEÇAR</button></div>`);
  document.getElementById('bRes').onclick = resume; document.getElementById('bRst').onclick = startGame;
}
function resume() { hideScreen(); state = 'play'; }
function fmtTime(ms) { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
function gameOver(reason) {
  if (state !== 'play') return;
  state = 'dead'; resetSticks();
  setTimeout(() => showScreen(`<div><h1>VOCÊ MORREU</h1><h2>${reason}</h2>
    <p class="k">Tempo ${fmtTime(performance.now() - stats.t0)} · Abatidos ${stats.kills} · Documentos ${stats.docs}/9</p>
    <button class="btn" id="bAgain">TENTAR DE NOVO</button></div>`) || (document.getElementById('bAgain').onclick = startGame), 900);
}
function win() {
  state = 'win'; resetSticks();
  showScreen(`<div><h1 style="color:#dfe">VOCÊ SAIU</h1><h2>Fim do Capítulo 1 — O Hospital</h2>
    <p>Do lado de fora, a névoa cobre a cidade. Sirenes ao longe. As doses de Haldivax no bolso não vão durar para sempre.</p>
    <p class="k">Tempo ${fmtTime(performance.now() - stats.t0)} · Abatidos ${stats.kills} · Documentos ${stats.docs}/9 · Infecção ${Math.round(P.inf)}%</p>
    <button class="btn" id="bAgain">JOGAR DE NOVO</button></div>`);
  document.getElementById('bAgain').onclick = startGame;
}
function titleScreen() {
  state = 'title';
  showScreen(`<div><h1>O HOSPITAL</h1><h2>Capítulo 1 · protótipo</h2>
    <p>Você acorda numa enfermaria escura. Lá fora, o carro destruído na estrada. Aqui dentro, algo anda pelos corredores.<br>A infecção avança: mantenha-a baixa com <b style="color:#c9f;font-weight:400">Haldivax</b> e encontre a saída.</p>
    ${TOUCH ? `<div class="cols"><div><b>Joystick esquerdo</b> mover (até o fim: correr)<br><b>Joystick direito</b> mirar e atirar</div><div><b>USAR</b> portas e quadros · <b>LUZ</b> lanterna<br><b>CURA</b> e <b>HALDIVAX</b> no canto esquerdo</div></div>`
    : `<div class="cols"><div><b>WASD</b> mover · <b>Shift</b> correr<br><b>Mouse</b> mirar · <b>Clique</b> atirar<br><b>R</b> recarregar · <b>1 / 2</b> armas</div><div><b>E / Espaço</b> usar · <b>F</b> lanterna<br><b>Q</b> curar · <b>H</b> Haldivax<br><b>M</b> mapa · <b>Esc</b> pausa</div></div>`}
    <p class="k">Tiros e corridas fazem barulho e atraem os infectados. Sem lanterna, eles te veem menos.</p>
    <button class="btn" id="bStart">JOGAR</button></div>`);
  document.getElementById('bStart').onclick = () => {
    ensureAudio();
    if (TOUCH) {
      const el = document.documentElement;
      const fs = el.requestFullscreen || el.webkitRequestFullscreen;
      try { const p = fs && fs.call(el); if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); } catch (e) {}
    }
    startGame();
  };
}
function startGame() {
  hideScreen(); closeModal(); resetSticks();
  buildLevel(); state = 'play';
  touchEl.hidden = !TOUCH;
  msg('Onde... onde eu estou?', '#ccc');
}

/* ---------------- atualização ---------------- */
function update() {
  frame++;
  // movimento
  let mx = 0, my = 0, run = false;
  if (keys.KeyW || keys.ArrowUp) my -= 1; if (keys.KeyS || keys.ArrowDown) my += 1;
  if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
  if (keys.ShiftLeft || keys.ShiftRight) run = true;
  if (sticks.L.id !== null) { mx = sticks.L.mx; my = sticks.L.my; if (Math.hypot(mx, my) > .93) run = true; }
  let m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; m = 1; }
  const moving = m > .15;
  run = run && moving && !P.tired;
  const sp = (run ? 1.55 : .95) * (P.inf > 85 ? .88 : 1);
  if (moving) {
    moveEnt(P, mx * sp, my * sp, 5); P.step += m * (run ? .33 : .22);
    if (run) { P.st -= .55; if (frame % 18 === 0) noise(P.x, P.y, 75); }
    if (frame % (run ? 15 : 23) === 0) sfx('step');
  }
  if (!run) P.st = Math.min(100, P.st + (moving ? .25 : .45));
  if (P.st <= 0) { P.st = 0; P.tired = true; } if (P.tired && P.st > 35) P.tired = false;

  // mira
  if (TOUCH) {
    const R = sticks.R;
    if (R.id !== null && Math.hypot(R.mx, R.my) > .2) P.a = lerpAng(P.a, aimAssist(Math.atan2(R.my, R.mx)), .45);
    else if (moving) P.a = lerpAng(P.a, Math.atan2(my, mx), .18);
  } else P.a = Math.atan2(mouse.y + cam.y - P.y, mouse.x + cam.x - P.x);

  // tiro
  if (P.cd > 0) P.cd--; if (P.dry > 0) P.dry--; if (P.useCd > 0) P.useCd--;
  if (P.rl > 0) { P.rl--; if (P.rl === 0) finishReload(); }
  const fire = TOUCH ? (sticks.R.id !== null && Math.hypot(sticks.R.mx, sticks.R.my) > .62) : mouse.down;
  if (fire) tryFire();
  if (P.iframe > 0) P.iframe--; if (P.hurtFx > 0) P.hurtFx--;

  // infecção
  P.inf += .0036;
  if (P.inf >= 100) { P.inf = 100; gameOver('A infecção tomou conta. Você virou um deles.'); }
  if (P.inf > 75) {
    if (Math.random() < .006) { const a = rnd(0, 6.28), d = rnd(60, 130); hallu.push({ x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, life: ri(50, 120) }); }
    if (Math.random() < .002) sfx('whisper');
  }
  if (P.hp < 35 && frame % 55 === 0) sfx('heart');

  updateEnemies();
  if (frame % 10 === 0) computeFlow();

  // itens
  for (const it of items) if (!it.got && Math.abs(it.x - P.x) < 11 && Math.abs(it.y - P.y) < 11) take(it);
  nearAct = findNear();

  // salas
  if (frame % 12 === 0) {
    const tx = Math.floor(P.x / TS), ty = Math.floor(P.y / TS);
    for (let y = ty - 3; y <= ty + 3; y++) for (let x = tx - 3; x <= tx + 3; x++) if (x >= 0 && y >= 0 && x < MW && y < MH) visited[y][x] = 1;
    const r = rooms.find(r => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h);
    if (r && r !== curRoom) {
      curRoom = r;
      if (!r.seen) { r.seen = true; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) visited[y][x] = 1; }
      if (r.style !== 'corr' || !r.shown) { banner = { text: r.name, life: 150 }; r.shown = true; }
    }
  }
  // saída
  const exitD = doors.find(d => d.lock === 'boss');
  if (exitD.open && P.y > 42 * TS + 4 && P.x > 52 * TS && P.x < 54 * TS) win();

  // efeitos
  for (const p of parts) {
    p.x += p.vx; p.y += p.vy; p.vx *= .86; p.vy *= .86; p.life--;
    if (p.life <= 0 && (p.type === 'blood' || p.type === 'casing')) {
      sg.fillStyle = p.type === 'blood' ? 'rgba(90,14,12,.7)' : p.c; sg.fillRect(Math.round(p.x), Math.round(p.y), p.type === 'blood' ? 2 : 2, p.type === 'blood' ? 2 : 1);
    }
  }
  parts = parts.filter(p => p.life > 0);
  for (const t of tracers) t.life--; tracers = tracers.filter(t => t.life > 0);
  for (const f of flashes) f.life--; flashes = flashes.filter(f => f.life > 0);
  for (const r of rings) r.r += 2; rings = rings.filter(r => r.r < r.max);
  for (const m2 of msgs) m2.life--; msgs = msgs.filter(m2 => m2.life > 0);
  for (const h of hallu) h.life--; hallu = hallu.filter(h => h.life > 0);
  if (banner.life > 0) banner.life--;
  if (whiteFlash > 0) whiteFlash--;
  if (shake > 0) shake *= .85; if (shake < .2) shake = 0;

  // câmera
  const look = TOUCH ? 26 : 34;
  const tx = P.x + Math.cos(P.a) * look - W / 2, ty = P.y + Math.sin(P.a) * look - H / 2;
  cam.x += (tx - cam.x) * .1; cam.y += (ty - cam.y) * .1;
  cam.x = clamp(cam.x, -20, MW * TS - W + 20); cam.y = clamp(cam.y, -20, MH * TS - H + 20);

  if (frame % 20 === 0 && TOUCH) {
    document.getElementById('bHeal').textContent = `CURA ${P.inv.bandage + P.inv.medkit}`;
    document.getElementById('bHal').textContent = `HALDIVAX ${P.inv.hal}`;
  }
}
function aimAssist(a) {
  let best = null, bd = .35;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = dist(P.x, P.y, e.x, e.y); if (d > 210) continue;
    const ea = Math.atan2(e.y - P.y, e.x - P.x), df = Math.abs(angDiff(a, ea));
    if (df < bd && los(P.x, P.y, e.x, e.y)) { bd = df; best = ea; }
  }
  return best === null ? a : best;
}
function updateEnemies() {
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy);
    if (e.atk > 0) e.atk--; if (e.stun > 0) e.stun--;
    if ((frame + e.id) % 8 === 0) {
      e.los = d < 260 && los(e.x, e.y, P.x, P.y);
      const lit = P.light && d < 195 && Math.abs(angDiff(P.a, Math.atan2(-dy, -dx))) < .5;
      const sees = e.los && (lit || d < (P.light ? 60 : 38) || (e.alert > 0 && d < 170));
      if (sees) { if (e.alert <= 0) sfx(e.type === 'r' ? 'scream' : 'groan', e); e.alert = Math.max(e.alert, 420); }
      if (e.boss && d < 200 && e.los && !e.roared) { e.roared = true; e.alert = 9999; sfx('roar'); shake = 10; }
    }
    let sp = 0, tx = null, ty = null;
    if (e.alert > 0) {
      e.alert--; sp = e.sp;
      if (e.los && d < 150) { tx = P.x; ty = P.y; }
      else { const n = flowStep(e); if (n) { tx = n.x; ty = n.y; } }
      if (Math.random() < .004 && d < 260) sfx('groan', e);
    } else if (e.type !== 'r') {
      e.wt--; if (e.wt <= 0) { e.wt = ri(60, 220); e.wa = rnd(0, 6.28); e.wm = Math.random() < .5; }
      if (e.wm) { sp = .22; tx = e.x + Math.cos(e.wa) * 10; ty = e.y + Math.sin(e.wa) * 10; }
    }
    if (e.stun > 0) sp *= .2;
    if (tx !== null && sp > 0) {
      const a = Math.atan2(ty - e.y, tx - e.x);
      e.face = lerpAng(e.face, a, .14);
      moveEnt(e, Math.cos(a) * sp, Math.sin(a) * sp, e.r * .7);
      e.step += sp * .28;
    } else e.step += .02;
    if (d < e.r + 7 && e.atk <= 0 && e.stun <= 0) { e.atk = e.type === 't' ? 70 : 55; hurtPlayer(e.dmg, Math.atan2(dy, dx)); }
  }
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
    const a = enemies[i], b = enemies[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), md = a.r + b.r - 2;
    if (d > 0 && d < md) { const p = (md - d) / 2 / d; moveEnt(a, -dx * p, -dy * p, a.r * .7); moveEnt(b, dx * p, dy * p, b.r * .7); }
  }
  enemies = enemies.filter(e => !e.dead);
}

/* ---------------- desenho ---------------- */
function txt(s, x, y, size, color, align = 'left', shadow = true) {
  g.font = `${size}px VT323, ui-monospace, monospace`; g.textAlign = align; g.textBaseline = 'top';
  if (shadow) { g.fillStyle = 'rgba(0,0,0,.85)'; g.fillText(s, x + 1, y + 1); }
  g.fillStyle = color; g.fillText(s, x, y);
}
function drawItem(it, x, y) {
  const bob = Math.sin(frame * .06 + it.ph) * .8; y += bob;
  g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - 4, y + 3 - bob, 9, 2);
  switch (it.t) {
    case 'pistol': g.fillStyle = '#1b1c1e'; g.fillRect(x - 5, y - 2, 9, 3); g.fillRect(x - 5, y, 3, 4); g.fillStyle = '#4a4c50'; g.fillRect(x - 4, y - 2, 7, 1); break;
    case 'shotgun': g.fillStyle = '#1b1c1e'; g.fillRect(x - 8, y - 1, 13, 2); g.fillStyle = '#6b4526'; g.fillRect(x - 9, y - 1, 5, 3); break;
    case 'ammo': g.fillStyle = '#7a6a2a'; g.fillRect(x - 4, y - 3, 8, 6); g.fillStyle = '#d9b84a'; g.fillRect(x - 3, y - 3, 1, 2); g.fillRect(x - 1, y - 3, 1, 2); g.fillRect(x + 1, y - 3, 1, 2); break;
    case 'shells': g.fillStyle = '#5a1a14'; g.fillRect(x - 4, y - 3, 8, 6); g.fillStyle = '#d04030'; g.fillRect(x - 3, y - 4, 2, 3); g.fillRect(x, y - 4, 2, 3); break;
    case 'bandage': g.fillStyle = '#e8e6dc'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = '#b9b6a8'; g.fillRect(x - 1, y - 3, 2, 6); break;
    case 'medkit': g.fillStyle = '#e6e6e0'; g.fillRect(x - 5, y - 4, 10, 8); g.fillStyle = '#c62828'; g.fillRect(x - 1, y - 3, 2, 6); g.fillRect(x - 3, y - 1, 6, 2); break;
    case 'hal': g.fillStyle = '#d8f0f0'; g.fillRect(x - 5, y - 1, 9, 3); g.fillStyle = '#3fd1c4'; g.fillRect(x - 4, y, 6, 1); g.fillStyle = '#888'; g.fillRect(x + 4, y, 3, 1); break;
    case 'pharmkey': g.fillStyle = '#e0c050'; g.fillRect(x - 4, y - 2, 4, 4); g.fillRect(x, y - 1, 5, 1); g.fillRect(x + 3, y, 1, 2); break;
    case 'keycard': g.fillStyle = '#3a6fd8'; g.fillRect(x - 4, y - 3, 8, 6); g.fillStyle = '#ddd'; g.fillRect(x - 3, y - 2, 3, 2); break;
    case 'fuse': g.fillStyle = '#d8b830'; g.fillRect(x - 2, y - 4, 4, 8); g.fillStyle = '#888'; g.fillRect(x - 2, y - 5, 4, 1); g.fillRect(x - 2, y + 4, 4, 1); break;
    case 'doc': g.fillStyle = '#e8e4d4'; g.fillRect(x - 4, y - 5, 8, 10); g.fillStyle = '#7a7466'; for (let i = 0; i < 4; i++) g.fillRect(x - 3, y - 3 + i * 2, 6, 1); break;
  }
}
function drawDoor(d) {
  const x = d.tx * TS, y = d.ty * TS, w = d.w * TS;
  if (d.open) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y, w, 2); return; }
  if (d.lock === 'power') {
    g.fillStyle = '#5e5a46'; g.fillRect(x, y, w, 16); g.fillStyle = '#4a4636'; for (let i = 2; i < 13; i += 3) g.fillRect(x, y + i, w, 1);
    for (let i = 0; i < w; i += 8) { g.fillStyle = (i / 8) % 2 ? '#111' : '#d8b830'; g.fillRect(x + i, y + 13, 8, 3); }
    g.fillStyle = power ? '#3f3' : '#d22'; g.fillRect(x + w - 4, y + 2, 2, 2); return;
  }
  if (d.lock === 'boss') {
    g.fillStyle = '#1e2a2a'; g.fillRect(x, y, w, 16); g.fillStyle = '#2f4a4c'; g.fillRect(x + 2, y + 2, w / 2 - 3, 12); g.fillRect(x + w / 2 + 1, y + 2, w / 2 - 3, 12);
    g.fillStyle = '#9a9'; g.fillRect(x + w / 2 - 2, y + 7, 1, 3); g.fillRect(x + w / 2 + 1, y + 7, 1, 3);
    g.fillStyle = '#2bdc6a'; g.fillRect(x + 4, y - 6, w - 8, 5); g.fillStyle = '#063'; g.font = '7px monospace'; return;
  }
  g.fillStyle = '#262b2c'; g.fillRect(x, y, w, 16);
  g.fillStyle = d.lock === 'keycard' ? '#3c4b5a' : '#4f5a5c'; g.fillRect(x + 1, y + 1, w - 2, 14);
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 1, y + 1, w - 2, 2);
  g.fillStyle = '#1b1f20'; g.fillRect(x + w / 2, y + 1, 1, 14);
  g.fillStyle = (frame >> 4) & 1 ? '#e33' : '#a11'; g.fillRect(x + w - 5, y + 6, 2, 2);
  if (d.lock === 'keypad') { g.fillStyle = '#111'; g.fillRect(x + 3, y + 4, 5, 7); g.fillStyle = '#3c6'; g.fillRect(x + 4, y + 5, 3, 1); }
  if (d.lock === 'keycard') { g.fillStyle = '#111'; g.fillRect(x + 3, y + 5, 4, 6); g.fillStyle = '#39f'; g.fillRect(x + 4, y + 6, 2, 1); }
}
function drawPerson(x, y, a, step, c, sc, kind) {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(1, 3, 7 * sc, 5 * sc, 0, 0, 7); g.fill();
  g.rotate(a); g.scale(sc, sc);
  const l = Math.sin(step) * 3;
  g.fillStyle = c.legs; g.fillRect(-3 + l, -4, 6, 3); g.fillRect(-3 - l, 1, 6, 3);
  if (kind === 'player') {
    g.fillStyle = c.body; g.fillRect(0, -6, 5, 3); g.fillRect(0, 3, 5, 3);
    g.fillStyle = c.skin; g.fillRect(5, -3, 3, 2); g.fillRect(5, 1, 3, 2);
    if (c.gun === 'shotgun') { g.fillStyle = '#6b4526'; g.fillRect(2, -1, 6, 2); g.fillStyle = '#151515'; g.fillRect(7, -1, 11, 2); }
    else if (c.gun === 'pistol') { g.fillStyle = '#151515'; g.fillRect(6, -1, 7, 2); }
    g.fillStyle = '#c8c8c0'; g.fillRect(6, 2, 4, 2); g.fillStyle = '#fff6c8'; g.fillRect(10, 2, 1, 2);
  } else {
    const sw = Math.sin(step * .7) * 1.6;
    g.fillStyle = c.skin; g.fillRect(1, -6 + sw, 9, 2); g.fillRect(1, 4 - sw, 9, 2);
    g.fillStyle = shade(c.skin, -.3); g.fillRect(9, -6 + sw, 2, 2); g.fillRect(9, 4 - sw, 2, 2);
  }
  g.fillStyle = c.body; g.fillRect(-4, -6, 7, 12);
  g.fillStyle = shade(c.body, -.3); g.fillRect(-4, -6, 2, 12);
  g.fillStyle = shade(c.body, .15); g.fillRect(1, -6, 2, 12);
  if (c.stain) { g.fillStyle = 'rgba(110,15,12,.8)'; g.fillRect(-1, -3, 3, 4); g.fillRect(-3, 2, 2, 2); }
  g.fillStyle = c.hair; g.beginPath(); g.arc(0, 0, 3.7, 0, 7); g.fill();
  g.fillStyle = c.skin; g.fillRect(1, -2, 2.8, 4);
  if (kind !== 'player') { g.fillStyle = '#ff2a20'; g.fillRect(3, -2, 1, 1); g.fillRect(3, 1, 1, 1); }
  g.restore();
}
function render() {
  if (!map) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); return; }
  const sx = Math.round(cam.x + (shake ? rnd(-shake, shake) : 0)), sy = Math.round(cam.y + (shake ? rnd(-shake, shake) : 0));
  g.fillStyle = '#030405'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(-sx, -sy);
  g.drawImage(stat, 0, 0);
  for (const d of doors) drawDoor(d);
  if (power) { g.fillStyle = '#3f3'; g.fillRect(FUSEBOX.x - 2, 33 * TS + 4, 3, 2); }
  for (const it of items) if (!it.got) drawItem(it, it.x, it.y);
  for (const p of parts) {
    if (p.type === 'swipe') { g.strokeStyle = p.c; g.lineWidth = 2; g.beginPath(); g.arc(P.x, P.y, 14, P.a - .9, P.a + .9); g.stroke(); g.lineWidth = 1; continue; }
    g.fillStyle = p.c; g.fillRect(p.x, p.y, p.s, p.s);
  }
  for (const e of enemies) {
    const c = e.type === 't' ? { legs: '#2d2a26', body: e.gown, skin: '#7d8a6c', hair: '#3a3a30', stain: true }
      : e.type === 'r' ? { legs: '#25221f', body: shade(e.gown, -.25), skin: '#8e9a82', hair: '#20201c', stain: true }
      : { legs: '#3a3632', body: e.gown, skin: '#86917a', hair: '#2b2a24', stain: e.id % 2 === 0 };
    const wob = e.type === 'w' ? Math.sin(frame * .05 + e.id) * .12 : 0;
    drawPerson(e.x, e.y, e.face + wob, e.step, c, e.sc, 'z');
    if (e.stun > 0 && e.type !== 't' && (frame & 2)) { g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(e.x, e.y, e.r, 0, 7); g.fill(); }
  }
  const blink = P.iframe > 0 && (frame & 4);
  if (!blink) drawPerson(P.x, P.y, P.a, P.step, { legs: '#2a3448', body: '#3b3f3a', skin: '#d0a88a', hair: '#2a1e16', gun: P.cur === 0 ? 'pistol' : P.cur === 1 ? 'shotgun' : null }, 1, 'player');
  for (const t of tracers) { g.strokeStyle = `rgba(255,230,160,${t.life / 5})`; g.beginPath(); g.moveTo(t.x1, t.y1); g.lineTo(t.x2, t.y2); g.stroke(); }
  g.restore();

  drawLighting(sx, sy);

  // olhos no escuro, ruídos, alucinações
  for (const e of enemies) {
    const ex = e.x - sx, ey = e.y - sy; if (ex < -20 || ey < -20 || ex > W + 20 || ey > H + 20) continue;
    const c = Math.cos(e.face), s = Math.sin(e.face), f = 3 * e.sc, sd = 1.5 * e.sc;
    const x1 = ex + c * f - s * sd, y1 = ey + s * f + c * sd, x2 = ex + c * f + s * sd, y2 = ey + s * f - c * sd;
    g.fillStyle = e.alert > 0 ? 'rgba(255,30,20,.35)' : 'rgba(170,20,16,.25)';
    g.fillRect(x1 - 1.5, y1 - 1.5, 3, 3); g.fillRect(x2 - 1.5, y2 - 1.5, 3, 3);
    g.fillStyle = e.alert > 0 ? '#ff3a28' : '#b0201a'; g.fillRect(x1 - .5, y1 - .5, 1, 1); g.fillRect(x2 - .5, y2 - .5, 1, 1);
  }
  for (const h of hallu) { const a = Math.min(1, h.life / 30); g.fillStyle = `rgba(255,40,30,${a})`; g.fillRect(h.x - sx - 2, h.y - sy, 1, 1); g.fillRect(h.x - sx + 2, h.y - sy, 1, 1); }
  g.strokeStyle = '#fff';
  for (const r of rings) {
    g.globalAlpha = (1 - r.r / r.max) * .7;
    for (const off of [0, 7, 14]) if (r.r > off) { g.beginPath(); g.arc(r.x - sx, r.y - sy, r.r - off, 0, 7); g.stroke(); }
  }
  g.globalAlpha = 1;
  // brilho dos itens importantes
  for (const it of items) {
    if (it.got) continue; const ix = it.x - sx, iy = it.y - sy; if (ix < 0 || iy < 0 || ix > W || iy > H) continue;
    if (((frame + it.ph * 40) | 0) % 90 < 8) { g.fillStyle = 'rgba(255,255,230,.8)'; g.fillRect(ix - 1, iy - 6, 2, 1); g.fillRect(ix, iy - 7, 1, 3); }
  }
  // prompt de interação
  if (nearAct && state === 'play') {
    const t = (TOUCH ? 'USAR: ' : '[E] ') + promptText(nearAct);
    txt(t, nearAct.x - sx, nearAct.y - sy - 20, 13, '#fff3c0', 'center');
  }
  drawFX(); drawHUD();
  if (state === 'map') drawMap();
}
function drawLighting(sx, sy) {
  dg.globalCompositeOperation = 'source-over';
  dg.fillStyle = `rgba(3,4,7,${power ? .9 : .955})`; dg.fillRect(0, 0, W, H);
  dg.globalCompositeOperation = 'destination-out';
  const cut = (x, y, r, k) => {
    const gr = dg.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(0,0,0,${k})`); gr.addColorStop(.55, `rgba(0,0,0,${k * .55})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    dg.fillStyle = gr; dg.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const vis = [];
  for (const L of lights) {
    if (L.need && !power) continue;
    const x = L.x - sx, y = L.y - sy; if (x < -L.r || y < -L.r || x > W + L.r || y > H + L.r) continue;
    let k = L.k;
    if (L.flick) { const t = frame + L.x; if (L.hard ? (Math.sin(t * .13) > .55 || Math.random() < .08) : Math.random() < .03) k *= .15; }
    cut(x, y, L.r, k); vis.push([L, x, y, k]);
  }
  const px = P.x - sx, py = P.y - sy;
  cut(px, py, 42, .6);
  for (const f of flashes) cut(f.x - sx, f.y - sy, 110, .85);
  let cone = null;
  if (P.light) {
    const R = 195, span = .46, n = 72; cone = [];
    for (let i = 0; i <= n; i++) { const a = P.a - span + 2 * span * i / n, d = ray(P.x, P.y, a, R); cone.push([px + Math.cos(a) * d, py + Math.sin(a) * d]); }
    dg.beginPath(); dg.moveTo(px, py); for (const [x, y] of cone) dg.lineTo(x, y); dg.closePath();
    const gr = dg.createRadialGradient(px, py, 8, px, py, R);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.6, 'rgba(0,0,0,.92)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    dg.fillStyle = gr; dg.fill();
  }
  g.drawImage(dark, 0, 0);
  // cor aditiva
  g.globalCompositeOperation = 'lighter';
  for (const [L, x, y, k] of vis) {
    const gr = g.createRadialGradient(x, y, 0, x, y, L.r);
    gr.addColorStop(0, L.red ? `rgba(255,30,20,${.22 * k / L.k})` : `rgba(200,220,210,${.06 * k / L.k})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - L.r, y - L.r, L.r * 2, L.r * 2);
  }
  if (cone) {
    g.beginPath(); g.moveTo(px, py); for (const [x, y] of cone) g.lineTo(x, y); g.closePath();
    const gr = g.createRadialGradient(px, py, 0, px, py, 195);
    gr.addColorStop(0, 'rgba(255,236,190,.24)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fill();
  }
  for (const f of flashes) { const gr = g.createRadialGradient(f.x - sx, f.y - sy, 0, f.x - sx, f.y - sy, 60); gr.addColorStop(0, 'rgba(255,200,120,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(f.x - sx - 60, f.y - sy - 60, 120, 120); }
  g.globalCompositeOperation = 'source-over';
}
function drawFX() {
  if (P.hurtFx > 0) { const v = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(120,0,0,0)'); v.addColorStop(1, `rgba(150,0,0,${P.hurtFx / 30})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
  if (P.inf > 70) {
    const k = (P.inf - 70) / 30 * (.35 + .25 * Math.sin(frame * .05));
    const v = g.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(80,20,110,0)'); v.addColorStop(1, `rgba(90,20,120,${k})`);
    g.fillStyle = v; g.fillRect(0, 0, W, H);
  }
  if (P.hp < 35) { g.fillStyle = `rgba(0,0,0,${.15 + .1 * Math.sin(frame * .1)})`; g.fillRect(0, 0, W, H); }
  const v = g.createRadialGradient(W / 2, H / 2, H * .4, W / 2, H / 2, W * .72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  if (whiteFlash > 0) { g.fillStyle = `rgba(255,255,240,${whiteFlash / 30})`; g.fillRect(0, 0, W, H); }
}
function bar(x, y, w, h, f, c) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y, w, h); g.fillStyle = c; g.fillRect(x, y, Math.round(w * clamp(f, 0, 1)), h); }
function drawHUD() {
  // saúde
  g.fillStyle = P.hp < 35 && (frame & 16) ? '#f44' : '#e8e4dc';
  const hx = 8, hy = 8; g.fillRect(hx + 1, hy, 3, 2); g.fillRect(hx + 6, hy, 3, 2); g.fillRect(hx, hy + 1, 10, 3); g.fillRect(hx + 1, hy + 4, 8, 2); g.fillRect(hx + 3, hy + 6, 4, 1); g.fillRect(hx + 4, hy + 7, 2, 1);
  bar(22, 9, 84, 6, P.hp / 100, P.hp < 35 ? '#e33' : '#e8e4dc');
  for (let i = 0; i < 5; i++) { g.fillStyle = P.st > i * 20 + 4 ? (P.tired ? '#a66' : '#cfd6cf') : 'rgba(255,255,255,.15)'; g.fillRect(22 + i * 17, 18, 15, 2); }
  // infecção
  txt('INFECÇÃO', 22, 22, 11, P.inf > 75 ? '#d9a6ff' : '#b495d8');
  const lw = Math.ceil(g.measureText('INFECÇÃO').width) + 26, bw = Math.max(30, 106 - lw);
  bar(lw, 26, bw, 4, P.inf / 100, P.inf > 75 ? ((frame >> 3) & 1 ? '#c070ff' : '#8a3ad0') : '#8f5fc9');
  txt(Math.round(P.inf) + '%', lw + bw + 4, 22, 11, '#b495d8');
  // inventário
  let ix = 22; const iy = 36;
  const slot = (draw, n) => { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(ix - 2, iy - 2, 24, 12); draw(ix + 5, iy + 4); txt(String(n), ix + 12, iy - 2, 11, '#ddd'); ix += 27; };
  if (!TOUCH) {
    slot((x, y) => drawItem({ t: 'bandage', ph: 0 }, x, y), P.inv.bandage);
    slot((x, y) => drawItem({ t: 'medkit', ph: 0 }, x, y), P.inv.medkit);
    slot((x, y) => drawItem({ t: 'hal', ph: 0 }, x, y), P.inv.hal);
  }
  let kx = TOUCH ? 22 : ix + 4;
  for (const k of ['pharmkey', 'keycard', 'fuse']) if (P.keys.has(k)) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(kx - 2, iy - 2, 14, 12); drawItem({ t: k, ph: 0 }, kx + 5, iy + 4); kx += 17; }
  // arma
  const wy = TOUCH ? 34 : 22;
  if (P.cur >= 0) {
    const w = WEAP[P.cur];
    txt(w.name, W - 10, wy, 13, '#cfcabe', 'right');
    txt(P.rl > 0 ? 'RECARREGANDO' : `${P.mag[P.cur]} / ${P.res[P.cur]}`, W - 10, wy + 11, 16, P.mag[P.cur] === 0 ? '#f66' : '#f2ece0', 'right');
    if (P.rl > 0) bar(W - 70, wy + 28, 60, 2, 1 - P.rl / w.rl, '#f2ece0');
  } else txt('MÃOS (empurrar)', W - 10, wy, 13, '#a9a49a', 'right');
  if (!P.light) txt('LANTERNA DESLIGADA', W - 10, wy + 32, 11, '#888', 'right');
  // objetivo
  { const o = '▸ ' + objective(); g.font = '12px VT323, ui-monospace, monospace'; const ow = g.measureText(o).width;
    const left = 128, right = W - (TOUCH ? 100 : 8); let ox = clamp(W / 2, left + ow / 2, right - ow / 2);
    if (ow > right - left) { txt(o, left, 6, 11, '#d8d2c2', 'left'); } else txt(o, ox, 6, 12, '#d8d2c2', 'center'); }
  // nome da sala
  if (banner.life > 0) { const a = Math.min(1, banner.life / 30, (150 - banner.life) / 20); g.globalAlpha = a; txt(banner.text.toUpperCase(), W / 2, H * .28, 22, '#efe9dc', 'center'); g.globalAlpha = 1; }
  // mensagens
  let my = H - (TOUCH ? 118 : 30);
  for (let i = msgs.length - 1; i >= 0; i--) { const m = msgs[i]; g.globalAlpha = Math.min(1, m.life / 40); txt(m.t, W / 2, my, 14, m.c, 'center'); g.globalAlpha = 1; my -= 13; }
  // chefe
  const boss = enemies.find(e => e.boss && e.roared);
  if (boss) { txt('O DIRETOR', W / 2, H - (TOUCH ? 34 : 24), 13, '#f2b0a0', 'center'); bar(W / 2 - 80, H - (TOUCH ? 22 : 12), 160, 4, boss.hp / boss.max, '#c22'); }
  if (!TOUCH && state === 'play') { const x = mouse.x, y = mouse.y; g.fillStyle = 'rgba(255,240,200,.8)'; g.fillRect(x - 4, y, 3, 1); g.fillRect(x + 2, y, 3, 1); g.fillRect(x, y - 4, 1, 3); g.fillRect(x, y + 2, 1, 3); }
}
function drawMap() {
  g.fillStyle = 'rgba(0,0,0,.88)'; g.fillRect(0, 0, W, H);
  const s = Math.max(2, Math.floor(Math.min((W - 30) / MW, (H - 46) / MH))), ox = Math.round((W - MW * s) / 2), oy = 28;
  txt('MAPA DO HOSPITAL', W / 2, 6, 16, '#efe9dc', 'center');
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (!visited[y][x] || map[y][x] === 1) continue;
    g.fillStyle = map[y][x] === 4 ? '#2f3b37' : '#4f6660'; g.fillRect(ox + x * s, oy + y * s, s, s);
  }
  for (const d of doors) if (!d.open && visited[d.ty][d.tx]) { g.fillStyle = '#d33'; g.fillRect(ox + d.tx * s, oy + d.ty * s, d.w * s, s); }
  for (const r of rooms) if (r.seen && r.style !== 'corr') txt(r.name, ox + (r.x + r.w / 2) * s, oy + (r.y + r.h / 2) * s - 5, 11, '#cfd8d2', 'center');
  if ((frame >> 4) & 1) { g.fillStyle = '#ff5'; g.fillRect(ox + P.x / TS * s - 2, oy + P.y / TS * s - 2, 4, 4); }
  txt('Vermelho: portas trancadas   ·   ' + (TOUCH ? 'toque em MAPA para fechar' : 'M para fechar'), W / 2, H - 14, 11, '#8a9590', 'center');
}

/* ---------------- loop ---------------- */
let last = performance.now(), acc = 0;
function loop(now) {
  acc += Math.min(100, now - last); last = now;
  while (acc >= 1000 / 60) { if (state === 'play') update(); else frame++; acc -= 1000 / 60; }
  render();
  requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pauseGame(); });
titleScreen();
requestAnimationFrame(loop);
})();
