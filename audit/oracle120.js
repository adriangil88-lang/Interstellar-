// ORÁCULO 120 de Interstellar — DECIMOCTAVO barrido de mutación masiva (semilla 1618033, 300 mutantes) contra los oráculos 47–119: 273 muertos, 27 supervivientes (91 %). Se cierran los que tienen regla del libro:
//  [H1d] Tirada de Workcell: un Cyborg Aumentado usa el dado aumentado; un Avatar solo si «ojos rojos».   [H3] Tirada de Goo: sin Blueprint de esa forma no se tira.
// LÍMITES (equivalentes o sin regla observable): los de 111–119 más: `decelNow = d<0` con `<=` (d es ±1, equivalente), `done:true` de la asignación investigada (phases1:251, redundante con la línea siguiente), `&& true` de gooDie, ranura -1 del Posthumano sin hueco (phases2:323, solo cambia el valor interno), nombres de celda y etiquetas (phases3:51/94/252), `impactDone` (phases2:177), y los demás de 119.
// Uso: node audit/oracle120.js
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
for (let t = 0; t < 6; t++) { const seed = 45000 + t * 167, np = seeds[t];
  atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const id0 = IDS[0], sh = g.ship;
    // ===== [H1d] Tirada de Workcell: un Cyborg Aumentado usa el dado aumentado; un Avatar (Trabajador no Cyborg) solo si «ojos rojos» =====
    for (const kind of ['cyborg', 'avatar']) for (const learning of ['redeye', 'normal']) for (const augd of [true, false]) {
      const augSeen = []; const svL = g.learning; g.learning = learning;
      try { withStubs(g, { findWorkcell: () => ({ card: { shape: 'engine', t: 'T' }, mat: id0 }), workerOf: () => ({ kind, cyb: { id: 'x' } }), rollCyborgDie: () => ({ d: 3 }), augmented: () => augd, workcellDie: (d, a) => { augSeen.push(a); return { ok: false }; }, gooOutbreak: noop, stressOf: () => 0 }, () => runv(g.workcellRoll({ uid: 'u', workers: [id0] }))); } catch (e) { augSeen.push('ERR ' + e.message); }
      const exp = augd && (learning === 'redeye' || kind === 'cyborg');
      W(`H1d-aug-${kind}-${learning}-aumentado=${augd}`, augSeen.length === 1 && augSeen[0] === exp, JSON.stringify(augSeen)); g.learning = svL; bump('H1d'); }
    // ===== [H3] Tirada de Goo: sin Blueprint de esa forma no se tira; con Blueprint sí =====
    { const called = []; const shp = sh.bps[0] && sh.bps[0].shape;
      for (const [shape, exp] of [['__nada__', 0], [shp, 1]]) { called.length = 0; if (!shape) continue;
        try { withStubs(g, { rollCyborgDie: id => { called.push(id); return { d: 3 }; }, workerOf: () => ({ kind: 'cyborg' }), augmented: () => false, gooDie: () => ({ ok: false }), stressOf: () => 0 }, () => runv(g.gooRoll({ shape, workers: [id0] }))); } catch (e) { }
        W('H3-gooRoll-' + (exp ? 'con' : 'sin') + '-Blueprint-' + (exp ? 'tira' : 'no-tira'), called.length === exp, called.length); bump('H3'); } }
    return true;
  });
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle120: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
