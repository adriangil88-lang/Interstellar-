// ORÁCULO 124 de Interstellar — vigesimoprimer barrido de mutación masiva (semilla 1732051, 300 mutantes) contra los oráculos 47–123, tras la limpieza de código muerto: 279 muertos, 21 supervivientes (93 %). Se cierra lo que tiene regla:
//  [D6] Envejecimiento: solo los Cyborgs en ranura (no recién nacidos, no Posthumano, no protegidos por Sangrecytes) cumplen un año, máximo 8.   [B] makeWorkcell: carta nueva en el mazo, sin voltear, sin fichas, copia independiente.
// Limpieza asociada: el filtro `loc === 'slot' && !landingParty` de D6 era redundante (el bucle ya filtra por ranura) y `landingParty` (siempre false) se eliminó.
// LÍMITES restantes (equivalentes o sin salida observable): estado del reloj anti-estancamiento (phases1:109/131), `foolSuccess` (contador sin lectura), `shuffle` Fisher–Yates `i>=0`, asientos de respaldo (phases1:28/42), empate F4c `<=` (phases1:408), etiqueta de medalla Wisp (phases3:252), hidratación `h<2` (solo texto, phases3:308), Stadium `s>1`, `Math.min(8,edad)` (endgame:130), `impactDone`, motivo de killWorkersWhere (rules:135), guardas de módulo (core:7/223, phases2:4, ship:209, phases1:440).
// Uso: node audit/oracle124.js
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
for (let t = 0; t < 6; t++) { const seed = 49000 + t * 191, np = seeds[t];
  atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const A = IDS[0];
    // ===== [D6] Envejecimiento: cada Cyborg en ranura (no recién nacido, no Posthumano, no protegido por Sangrecytes) cumple un año, hasta 8; los que no están en ranura no envejecen =====
    { const mkc = (id, loc, age, o) => Object.assign({ id, ideo: A, name: id, loc, age, sex: 'M', newborn: false }, o || {});
      const cy = [mkc('a3', 'slot', 3), mkc('a8', 'slot', 8), mkc('a9', 'jar', 3), mkc('a10', 'landed', 3), mkc('nb', 'slot', 1, { newborn: true }), mkc('ph', 'slot', 3, { posthuman: true }), mkc('sg', 'slot', 3), mkc('a4', 'slot', 4), mkc('a7', 'slot', 7)];
      const sv = g.sangrecytes; g.sangrecytes = 'sg'; const killed = [];
      withStubs(g, { liveCybs: () => cy, surviveFaces: () => [1, 2, 3, 4, 5, 6], d6: () => 1, isOld: () => false, killCyborg: function* (c) { killed.push(c.id); } }, () => { try { runv(g.phaseD6()); } catch (e) { } });
      const age = id => cy.find(c => c.id === id).age;
      W('D6-Cyborg-de-ranura-cumple-un-ano', age('a3') === 4, age('a3')); W('D6-la-edad-maxima-es-8', age('a8') === 8, age('a8'));
      W('D6-en-Jars-no-envejece', age('a9') === 3, age('a9')); W('D6-aterrizado-no-envejece', age('a10') === 3, age('a10'));
      W('D6-recien-nacido-no-envejece', age('nb') === 1, age('nb')); W('D6-Posthumano-no-envejece', age('ph') === 3, age('ph'));
      W('D6-Sangrecytes-protege-del-envejecimiento', age('sg') === 3, age('sg')); W('D6-Cyborg-de-4-envejece-a-5', age('a4') === 5, age('a4')); W('D6-Cyborg-de-7-llega-a-8', age('a7') === 8, age('a7')); W('D6-nadie-muere-con-faces-completas', killed.length === 0, killed.join());
      g.sangrecytes = sv; bump('D6age'); }
    // ===== [B] makeWorkcell: carta nueva en el mazo, sin voltear, sin fichas, copia independiente con uid propio =====
    { const base = { id: 'X1', t: 'Prueba', sub: { k: 1 }, shape: 'engine' }; const w1 = g.makeWorkcell(base), w2 = g.makeWorkcell(base);
      W('B-makeWorkcell-sin-voltear', w1.flipped === false); W('B-makeWorkcell-loc-deck-y-sin-fichas', w1.loc === 'deck' && Array.isArray(w1.tokens) && w1.tokens.length === 0 && w1.radio === null);
      W('B-makeWorkcell-uids-distintos', w1.uid !== w2.uid, w1.uid + ' ' + w2.uid); w1.sub.k = 2; W('B-makeWorkcell-copia-independiente', base.sub.k === 1 && w2.sub.k === 1); W('B-makeWorkcell-conserva-datos', w1.id === 'X1' && w1.t === 'Prueba' && w1.shape === 'engine'); bump('makeWorkcell'); }
    return true;
  });
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle124: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
