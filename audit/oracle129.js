// ORÁULO 129 de Interstellar — vigesimoquinto barrido de mutación masiva (semilla 1357911, 300 mutantes) contra los oráculos 47–128: 286 muertos (95 %)
//  [C8k] Carta promocional (Prometeus/Ada): la Ideología promocionada es Posthumana desde el inicio; si es la del Comandante inicial (medalla de comando), su Comandante pasa a ser el Posthumano (commanderCyb='posthuman'); si no, el Comandante sigue siendo su Cyborg.
//  [E2/F1d] Tarea Decantar: es posible con coste 0 aunque no queden baterías; con coste > 0 exige poder descargar (carga − coste ≥ 1).
//  Limpieza: filtro redundante de combinaciones del Pod (endgame:31) eliminado. El contador `researchedThisDozyear` (phases1:252) lo lee solo el oráculo 105: se conserva (límite: sin lector en el motor).
// LÍMITES restantes (equivalentes o sin salida observable): phases2:321 `sl = -1` (con -2 la carta tampoco se coloca: sin salida), cotas de bucle 12/15 (phases1:352, phases2:80/412: salen por `break`), etiquetas de texto (phases3:350, phases2:121), isototal `<=` (phases1:82), guardas de módulo (`&&`→`||` en effects:4, core:7), chitsPlaceholder (core:171), y los declarados en los oráculos 127/128.
// Uso: node audit/oracle129.js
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
const withStubs = (g, defs, fn) => { const had = {}, old = {}; for (const k in defs) { had[k] = Object.prototype.hasOwnProperty.call(g, k); old[k] = g[k]; g[k] = defs[k]; } try { return fn(); } finally { for (const k in defs) { if (had[k]) g[k] = old[k]; else delete g[k]; } } };
// [C8k] promo
for (const [promo, command, want] of [[IDS[2], IDS[2], true], [IDS[2], IDS[4], false], [IDS[5], IDS[5], true], [IDS[0], IDS[3], false]]) for (const sd of [6100, 6101, 6102]) {
  const g = new IS.Game({ seed: sd, players: 2, ai: [0, 1], combined: { colors: [command, promo === command ? IDS[1] : promo], command, promo } }); g.maxDozyears = 80; const L = new IS.Learner({ storage: { get: () => null, set: () => { } }, eps: 0.2, rand: mk(sd) }); const it = g.play(); let r = {}, q = 0;
  while (q++ < 3000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done || (g.phase !== 'setup' && g.phase)) break; }
  chk('C8k-promo-' + (want ? 'es-el-Comandante' : 'no-es-el-Comandante') + '-commanderCyb', (g.commanderCyb === 'posthuman') === want, g.commanderCyb + ' cmd=' + g.commander); chk('C8k-la-Ideologia-promocionada-es-Posthumana', g.posthuman === promo, String(g.posthuman)); bump('promo'); }
for (let t = 0; t < 6; t++) { const seed = 53000 + t * 197, np = seeds[t];
  atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const A = IDS[0], sh = g.ship;
    // [E2] Decantar: coste 0 posible sin baterías; coste > 0 exige poder descargar
    const svC = sh.charge;
    for (const [cost, charge, exp] of [[0, 0, true], [0, 1, true], [1, 1, false], [1, 2, true], [2, 2, false], [2, 3, true]]) {
      sh.charge = charge; const got = withStubs(g, { workerOf: () => ({ kind: 'avatar' }), ideoCyborgs: () => [{ id: 'jz', loc: 'jar' }], bpOf: s => ({ shape: s, fat: false }), slotForNewborn: () => true, taskCost: () => cost }, () => g.taskPossible(A, 'engine', 'decant'));
      W(`E2-taskPossible-decant-coste=${cost}-carga=${charge}`, !!got === exp, String(got)); bump('decant'); }
    // sin Avatar / sin embrión / sin hueco → imposible aunque el coste sea 0
    for (const [nm, st] of [['sin-Avatar', { workerOf: () => ({ kind: 'cyborg' }) }], ['sin-embrion', { ideoCyborgs: () => [] }], ['sin-hueco', { slotForNewborn: () => false }], ['sin-Blueprint-Jars', { bpOf: s => s === 'jars' ? null : { shape: s } }]]) {
      const got = withStubs(g, Object.assign({ workerOf: () => ({ kind: 'avatar' }), ideoCyborgs: () => [{ id: 'jz', loc: 'jar' }], bpOf: s => ({ shape: s }), slotForNewborn: () => true, taskCost: () => 0 }, st), () => g.taskPossible(A, 'engine', 'decant')); W('E2-taskPossible-decant-' + nm, !got, String(got)); bump('decant'); }
    sh.charge = svC; return true;
  });
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle129: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
