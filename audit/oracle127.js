// ORÁCULO 127 de Interstellar — vigesimotercer barrido de mutación masiva (semilla 3735928, 300 mutantes) contra los oráculos 47–125: 280 muertos (93 %)
//  [C8a] Las Ideologías de las medallas pentagonales (comando, isobanker) reciben asiento aunque su color no esté en el Módulo 4 (asiento 0 comprobado en 12 partidas).
//  [E2/ISJ09] Decantar un Cyborg en un hueco con Workcell: la Workcell se descarta de forma INVOLUNTARIA (sus Trabajadores mueren, B6e), no voluntaria.
//  [B6] assignmentOf: sin asignación devuelve null (no undefined); con asignación devuelve la propia.
// LÍMITES restantes (phases1:22 `indexOf>=0`→`>0`: la reclamación posterior de comandante/asientos (phases1:28/42) da el mismo asiento a la Ideología 0, equivalente; equivalentes o sin salida observable; el reloj anti-estancamiento phases1:106-132 queda cubierto por el oráculo 126): etiquetas de texto (effects:7 NM, phases3:94 y 350 etiquetas de opciones), guardas de módulo (`&&`→`||` en phases3:4, core:7, phases1:440), `card.shape &&` (rules:140: decks[undefined] no existe, equivalente), chitsPlaceholder (core:171), `freed.indexOf(c.slot) < 0` (phases2:317, equivalente), shuffle `i > 0` (core:65: el intercambio i=0 es idempotente), roca `awake(c) && !out.has(c)` (endgame:99: out solo contiene Dormidos en ese punto, equivalente), PRNG/uid, `foolSuccess`, asientos de respaldo, isototal `<=`, cotas 12/15, Math.min(eff,6), Math.min(8,age), F4c `<=`.
// Uso: node audit/oracle127.js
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
// [C8a] medalla de comando / isobanker en la primera Ideología
for (const k of ['command', 'isobanker']) for (const sd of [4700, 4701, 4702, 4703, 4704, 4705]) {
  const cb = { colors: [], [k]: IDS[0] };
  const g = new IS.Game({ seed: sd, players: 2, ai: [0, 1], combined: cb }); g.maxDozyears = 80; const L = new IS.Learner({ storage: { get: () => null, set: () => { } }, eps: 0.2, rand: mk(sd) }); const it = g.play(); let r = {}, q = 0;
  while (q++ < 3000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done || (g.phase !== 'setup' && g.phase)) break; }
  chk('C8a-' + k + '-en-la-primera-Ideologia-tiene-asiento-0-(semilla-' + sd + ')', g.mats[IDS[0]].controlledBy === 0, g.mats[IDS[0]].controlledBy); bump('medalla'); }
for (let t = 0; t < 6; t++) { const seed = 52000 + t * 191, np = seeds[t];
  atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const A = IDS[0], mat = g.mats[A];
    // [B6] assignmentOf
    const svAs = g.assign[A]; delete g.assign[A]; W('B6-assignmentOf-sin-asignacion-es-null', g.assignmentOf(A) === null, String(g.assignmentOf(A)));
    const fake = { k: 'wc', uid: 'zz' }; g.assign[A] = fake; W('B6-assignmentOf-con-asignacion-la-devuelve', g.assignmentOf(A) === fake);
    if (svAs === undefined) delete g.assign[A]; else g.assign[A] = svAs; bump('assignmentOf');
    // [ISJ09] decantar sobre un hueco con Workcell: descarte involuntario
    const emb = { id: 'dz', name: 'DZ', loc: 'jar', ideo: A }; const orig = g.cyborgs; g.cyborgs = Object.assign({}, orig, { dz: emb });
    const slot = mat.slots.find(s => !s.busted && !s.cyb); if (!slot) { g.cyborgs = orig; return true; }
    const svW = slot.wcs; const wc = { uid: 'wz', k: 'wc' }; slot.wcs = [wc]; const calls = [];
    withStubs(g, { isIdeoAwake: () => false, discardWorkcell: function* (w, vol, why) { calls.push([w, vol, why]); }, becomeCommander: function* () { } }, () => runv(g._EFFECT.ISJ09.call(g, A), q => 'dz'));
    W('ISJ09-la-Workcell-del-hueco-se-descarta-involuntariamente', calls.length === 1 && calls[0][0] === wc && calls[0][1] === false, JSON.stringify(calls.map(c => [c[1], c[2]])));
    slot.wcs = svW; slot.cyb = null; g.cyborgs = orig; bump('ISJ09');
    return true;
  });
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle127: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
