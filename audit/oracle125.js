// ORÁCULO 125 de Interstellar — vigesimosegundo barrido de mutación masiva (semilla 1111111, 300 mutantes) contra los oráculos 47–124: 281 muertos, 19 supervivientes (94 %). Se cierra lo que tiene regla:
//  [E2] Tareas Prospect y Decantar: sin Nuggets/embriones no se completan; con uno solo no se pregunta; con varios elige el jugador (libertad de elección).   [F4] endMarriage: el anillo vuelve al trapecio; sin anillo o con ideología desconocida no falla.
// LÍMITES restantes (equivalentes o sin salida observable): reloj anti-estancamiento (phases1:106/109/131/132), `foolSuccess`, asientos de respaldo (phases1:42), `isototal` `<=` (phases1:82), bucle 12 (phases1:352), `Math.min(eff,6)` (endgame:55), Éxtasis de exogamia `stress>0` (addStress recorta a 0, phases2:370), etiquetas Acelerar/Decelerar (phases3:94), nombre de ideología (phases1:9), chits placeholder (core:171), guardas de módulo (phases2:440, rules:161).
// Uso: node audit/oracle125.js
const IS = require('../engine/ai.js');
let ok = 0, fails = 0; const seenF = {}; const cnt = {}; const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n == null ? 1 : n); };
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const SHAPES = ['engine', 'batteries', 'jars', 'life', 'wardens'];
function atGame(seed, np, fn) { const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; const L = new IS.Learner({ storage: { get: () => null, set: () => {} }, eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 2 && !g.over && g.phase === 'D1') && q++ < 30000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } return fn(g); }
const drain = (gen, ch) => { let r = gen.next(), n = 0; const ev = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const q = r.value; ev.push(q); let ans; if (q && q.t === 'choose') ans = ch ? ch(q) : q.options[0].v; r = gen.next(ans); } return ev; };
const noYes = q => q.options.length === 2 && q.options.every(o => typeof o.v === 'boolean') ? false : q.options[0].v;
const freeSlot = (g, id, avoidCyb) => { const m = g.mats[id]; let s = m.slots.find(s => !s.busted && !s.cyb && s.wcs.length < 2); if (!s) { s = m.slots[0]; s.busted = false; s.cyb = null; s.wcs = []; } return s; };
const find = (g, shape) => g.ship.bps.find(b => b.shape === shape);



const seeds = [2, 3, 4, 6, 2, 5];
const runv = (gen, ch) => { let r = gen.next(), n = 0; const ev = [], asked = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const q = r.value; ev.push(q); let ans; if (q && q.t === 'choose') { asked.push(q); ans = ch ? ch(q) : q.options[0].v; } r = gen.next(ans); } return { ev, asked, ret: r.value }; };
const withStubs = (g, defs, fn) => { const had = {}, old = {}; for (const k in defs) { had[k] = Object.prototype.hasOwnProperty.call(g, k); old[k] = g[k]; g[k] = defs[k]; } try { return fn(); } finally { for (const k in defs) { if (had[k]) g[k] = old[k]; else delete g[k]; } } };
const noop = function* () { };
for (let t = 0; t < 6; t++) { const seed = 50000 + t * 193, np = seeds[t];
  atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const A = IDS[0], B = IDS[1], sh = g.ship;
    // ===== [E2] Tarea Prospect: reclama un Nugget de la proa; con uno solo no se pregunta, con varios elige el jugador; sin Nuggets no se completa =====
    for (const n of [0, 1, 2, 3]) {
      const svBow = sh.bow, svN = g.mats[A].shadows.nuggets; sh.bow = Array.from({ length: n }, (_, i) => ({ uid: 'p' + i, val: i % 2 ? 'X' : 'O', flipped: false })); g.mats[A].shadows.nuggets = [];
      const r = withStubs(g, { workerOf: () => ({ kind: 'cyborg' }), taskCost: () => 0, discharge: () => { }, canDischarge: () => true, bpOf: s => ({ shape: s, fat: false }) }, () => runv(g.doTask(A, { k: 'maint', cell: 'prospect', shape: 'engine' }), q => q.options[q.options.length - 1].v));
      const qs = r.asked.filter(q => q.kind === 'prospect');
      if (n === 0) W('E2-Prospect-sin-Nuggets:-no-se-completa', g.mats[A].shadows.nuggets.length === 0 && qs.length === 0 && r.ev.some(e => e.t === 'announce' && /no hay Nuggets/.test(e.text)));
      else { W('E2-Prospect-n=' + n + ':-pregunta-solo-si-hay-varios', qs.length === (n > 1 ? 1 : 0), qs.length); W('E2-Prospect-n=' + n + ':-se-reclama-un-Nugget-y-sale-de-la-proa', g.mats[A].shadows.nuggets.length === 1 && sh.bow.length === n - 1, g.mats[A].shadows.nuggets.length + ' ' + sh.bow.length);
        if (n > 1) W('E2-Prospect-n=' + n + ':-se-ofrecen-todos-los-Nuggets-de-la-proa', qs[0].options.length === n && g.mats[A].shadows.nuggets[0].uid === 'p' + (n - 1), qs[0].options.length + ' ' + (g.mats[A].shadows.nuggets[0] || {}).uid); }
      sh.bow = svBow; g.mats[A].shadows.nuggets = svN; bump('prospect'); }
    // ===== [E2] Tarea Decantar: con un solo embrión no se pregunta; con varios elige el jugador =====
    for (const n of [1, 2, 3]) {
      const emb = Array.from({ length: n }, (_, i) => ({ id: 'e' + i, name: 'E' + i, loc: 'jar', ideo: A })); const orig = g.cyborgs; g.cyborgs = Object.assign({}, orig); emb.forEach(c => g.cyborgs[c.id] = c); const born = [];
      const r = withStubs(g, { workerOf: () => ({ kind: 'avatar' }), ideoCyborgs: () => emb, bpOf: s => s === 'jars' ? { shape: 'jars' } : { shape: s, fat: false }, slotForNewborn: () => true, taskCost: () => 0, discharge: () => { }, canDischarge: () => true, bearNewborn: function* (c) { born.push(c.id); } }, () => runv(g.doTask(A, { k: 'maint', cell: 'decant', shape: 'engine' }), q => q.options[q.options.length - 1].v));
      const qs = r.asked.filter(q => q.kind === 'embryo'); g.cyborgs = orig;
      W('E2-Decantar-n=' + n + ':-pregunta-solo-si-hay-varios', qs.length === (n > 1 ? 1 : 0), qs.length); W('E2-Decantar-n=' + n + ':-nace-el-elegido', born.join() === 'e' + (n > 1 ? n - 1 : 0), born.join()); bump('decant1'); }
    // ===== [F4] endMarriage: el matrimonio desaparece y el anillo vuelve al trapecio de su dueño; sin anillo registrado no falla =====
    { const sv = g.marriages, svR = g.ideos[A].ringAvailable; const m1 = { ideos: [A, B], cyb: ['x', 'y'], ring: A }, m2 = { ideos: [A, B], cyb: ['x', 'y'] }, m3 = { ideos: [A, B], cyb: ['x', 'y'], ring: 'zzz' };
      g.marriages = [m1, m2, m3]; g.ideos[A].ringAvailable = false;
      g.endMarriage(m2); W('F4-endMarriage-sin-anillo:-no-falla-y-quita-solo-ese', g.marriages.length === 2 && g.ideos[A].ringAvailable === false, g.marriages.length);
      g.endMarriage(m3); W('F4-endMarriage-anillo-de-ideologia-desconocida:-no-falla', g.marriages.length === 1);
      g.endMarriage(m1); W('F4-endMarriage-devuelve-el-anillo', g.marriages.length === 0 && g.ideos[A].ringAvailable === true);
      g.marriages = undefined; g.endMarriage({ ideos: [A, B] }); W('F4-endMarriage-sin-lista-de-matrimonios:-la-crea', Array.isArray(g.marriages) && g.marriages.length === 0);
      g.marriages = sv; g.ideos[A].ringAvailable = svR; bump('endMarriage'); }
    return true;
  });
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle125: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
