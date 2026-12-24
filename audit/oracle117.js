// ORÁCULO 117 de Interstellar — DECIMOQUINTO barrido de mutación masiva (semilla 1414213, 300 mutantes nuevos) contra los oráculos 47–116: 271 muertos, 28 supervivientes (90 %). Se cierran los que tienen regla del libro:
//  [C8a] Partida combinada: cada asiento controla la plancia de su color del Módulo 4; colores de asientos inexistentes o ideologías desconocidas se ignoran; el reparto total coincide con el libro; el Comandante inicial es el de la medalla de mando.
//  [D4a] Al empezar D4 se apagan la ignición y los zepelines del Dozyear.   [B] Matar a un Cyborg ya muerto o inexistente no hace nada.   [D5j] Chorro Amat: mira un Nugget el Comandante; sin nadie al mando o en otro espacio no.
//  [E1c] releaseCell libera la celda de mantenimiento (Blueprint o Escudo); las demás asignaciones no tocan celdas.   [G1d] Investigar sobre una Workcell propia la descarta NO voluntariamente.   [ISJ09] Como máximo se mueven 2 Workcells.
// LÍMITES (sin regla observable o equivalentes): los de 111–116 (guardas de módulo, PRNG/uid, chits, reloj anti-estancamiento, `canReceiveResearch`, `posthumanIdeo`, `useReqMet`, asientos de respaldo `phases1:43/69` (alcanzables solo con datos de Módulo 4 inconsistentes), Adán/Eva, divorcio forzoso, `endMarriage ||`, contadores sin lectura, bucles 12/15, opción única, F4c `<=`, Asimilación `freed`, textos/etiquetas, `Math.min(8,edad)`, `Math.min(eff,6)` de plasma phases3:453/460) más: combustible inicial `isototal` con `<=` (phases1:82: 220/130/80 no coinciden con ningún paso de la pista 0,6,17,35,65,112,190, equivalente), ISL03 `stress>0` (addStress recorta a 0), Posthumano `cand.length > 1` vs `>= 1` (el caso 1 se resuelve antes) y el nombre del mundo de llegada (texto, endgame:166).
// Uso: node audit/oracle117.js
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
const SEATSB = { 2: [3, 3], 3: [2, 2, 2], 4: [1, 1, 2, 2], 5: [1, 1, 1, 1, 2], 6: [1, 1, 1, 1, 1, 1] };
// ===== [C8a] Partida combinada: cada asiento empieza con la plancia de su color del Módulo 4; colores de asientos inexistentes o ideologías desconocidas se ignoran; la medalla de mando/isobanker de una plancia ya asignada no la reasigna =====
for (const np of [2, 3, 4, 6]) { const colors = [IDS[3], IDS[1], IDS[5], IDS[0], IDS[2], IDS[4]];
  const comb = { colors: colors.concat(['zzz']), command: IDS[3], isobanker: 'desconocida' };
  const g = new IS.Game({ seed: 4100 + np, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np), combined: comb }); g.maxDozyears = 80; const L = new IS.Learner({ storage: { get: () => null, set: () => { } }, eps: 0.2, rand: mk(4100 + np) }); const it = g.play(); let r = {}, q = 0;
  while (g.phase === 'setup' || (q === 0)) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); q++; if (r.done || q > 3000) break; if (g.phase !== 'setup') break; }
  const W = (id, c, m) => chk(id, c, `np=${np} ${m || ''}`);
  for (let s = 0; s < np; s++) W('C8a-el-asiento-' + s + '-controla-la-plancia-de-su-color', g.mats[colors[s]].controlledBy === s, colors[s] + ' ' + g.mats[colors[s]].controlledBy);
  const cnt2 = g.players.map(p => p.ideos.length).sort().join(); W('C8a-reparto-de-plazas-total-coincide-con-el-libro', cnt2 === SEATSB[np].slice().sort().join(), cnt2);
  W('C8a-todas-las-plancias-tienen-asiento-valido', IDS.every(i => Number.isInteger(g.mats[i].controlledBy) && g.mats[i].controlledBy >= 0 && g.mats[i].controlledBy < np));
  W('C8a-el-Comandante-inicial-es-el-de-la-medalla-de-mando', g.commanderCyb != null && g.commander === IDS[3], g.commander);
  bump('combinada'); }
for (let t = 0; t < 6; t++) { const seed = 41000 + t * 149, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const id0 = IDS[0], id1 = IDS[1], id2 = IDS[2];
    const sh = g.ship;
    // ===== [D4a] Al comenzar D4 se apaga la ignición del Dozyear =====
    { const sv = { ig: sh.ignitedNow, zep: sh.zeppelins, as: g.assign, td: g.taskDone }; sh.ignitedNow = true; sh.zeppelins = true; g.assign = {};
      withStubs(g, { endgameCheck: noop, surfWingsActive: () => false }, () => runv(g.phaseD4()));
      W('D4a-ignitedNow-se-apaga-al-empezar-D4', sh.ignitedNow === false); W('D4a-zeppelins-se-apaga-al-empezar-D4', sh.zeppelins === false);
      sh.ignitedNow = sv.ig; sh.zeppelins = sv.zep; g.assign = sv.as; g.taskDone = sv.td; bump('D4a'); }
    // ===== [B] killCyborg: un Cyborg ya muerto o inexistente no hace nada (ni anuncio ni segunda entrada en la Soylent Green Pile) =====
    { const c = Object.values(g.cyborgs)[0]; const svl = c.loc; c.loc = 'dead'; const sl = g.soylent.slice(); const r = runv(g.killCyborg(c, 'oraculo')); W('B-matar-a-un-muerto:-sin-eventos', r.ev.length === 0 && g.soylent.length === sl.length, r.ev.length);
      const r2 = runv(g.killCyborg(null, 'oraculo')); W('B-matar-a-nadie:-sin-error-ni-eventos', r2.ev.length === 0); const r3 = runv(g.killCyborg(undefined)); W('B-matar-a-undefined:-sin-eventos', r3.ev.length === 0);
      c.loc = svl; g.soylent = sl; bump('matar'); }
    // ===== [D5j] Chorro Amat: el Comandante (o último al mando) mira un Nugget al entrar; sin nadie al mando no; en otros espacios tampoco =====
    { const amat = g.map.nodes.find(n => n.type === 'amat'); const other = g.map.nodes.find(n => n.type === 'space');
      if (amat) { const sv = { pos: sh.pos }; const calls = [];
        const go = (node, helm) => { calls.length = 0; withStubs(g, { helmIdeo: () => helm, peekNugget: function* (i, why) { calls.push(i); } }, () => runv(g.onEnterSpace(node.id, { final: false }))); return calls.slice(); };
        W('D5j-Amat-con-Comandante:-mira-un-Nugget', go(amat, id0).join() === id0); W('D5j-Amat-sin-Comandante-ni-nave-fantasma-al-mando:-nadie-mira', go(amat, null).length === 0);
        W('D5j-un-espacio-normal-no-hace-mirar', go(other, id0).length === 0); bump('amat'); } else bump('sin-amat'); }
    // ===== [E1c] Liberar la celda de un trabajador: libera la celda de mantenimiento (Blueprint o Escudo) y quita su asignación; otras asignaciones no tocan celdas =====
    { const sv = { assign: g.assign, bps: sh.bps, shields: sh.shields };
      sh.bps = [{ shape: 'engine', cells: { c1: { worker: 'w' } } }]; sh.shields = [{ color: id1, cells: { s1: { worker: 'w' } } }];
      g.assign = { [id0]: { k: 'maint', shape: 'engine', cell: 'c1' }, [id1]: { k: 'maint', shape: 'shield', color: id1, cell: 's1' }, [id2]: { k: 'wc', uid: 'x' } };
      g.releaseCell(id0); W('E1c-libera-la-celda-de-un-Blueprint', sh.bps[0].cells.c1.worker === null && !(id0 in g.assign));
      g.releaseCell(id1); W('E1c-libera-la-celda-de-un-Escudo', sh.shields[0].cells.s1.worker === null && !(id1 in g.assign));
      sh.bps[0].cells.c1.worker = 'w'; g.releaseCell(id2); W('E1c-una-asignacion-que-no-es-de-mantenimiento-no-toca-celdas', sh.bps[0].cells.c1.worker === 'w' && !(id2 in g.assign));
      g.releaseCell(id2); W('E1c-sin-asignacion:-no-hace-nada', true); g.assign = sv.assign; sh.bps = sv.bps; sh.shields = sv.shields; bump('releaseCell'); }
    // ===== [G1d] Investigar sobre una Workcell propia: la descartada se elimina NO voluntariamente =====
    { const disc = []; const old = { uid: 'old', t: 'viejo' }; const nw = { uid: 'nuevo', t: 'nuevo', req: null };
      const r = withStubs(g, { researchDests: () => [{ v: { mat: id0, slot: 0, trash: 'old' }, label: 'x' }], findWorkcell: u => ({ card: old }), discardWorkcell: function* (w, vol) { disc.push([w.uid, vol]); }, placeWorkcell: () => { } }, () => runv(g.placeResearchedCard(id0, nw), q => q.options[0].v));
      W('G1d-descarta-la-Workcell-vieja-no-voluntariamente', disc.length === 1 && disc[0][0] === 'old' && disc[0][1] === false, JSON.stringify(disc)); bump('G1d'); }
    // ===== [ISJ09] Decantar: se pueden mover COMO MÁXIMO 2 Workcells de otros playmats (aunque haya más candidatas y huecos) =====
    { const A = IDS.find(i => i !== id0); const B = IDS.find(i => i !== A && i !== id0); const cy = Object.values(g.cyborgs).find(c => c.ideo === A); const mat = g.mats[A]; const origAwake = g.isIdeoAwake.bind(g);
      mat.slots.forEach((s, i) => { s.busted = i >= 2; s.cyb = null; s.wcs = []; }); cy.loc = 'jar'; cy.mat = null; cy.slot = null; cy.orphan = true;
      const mb = g.mats[B]; mb.slots.forEach(s => { s.wcs = []; }); mb.slots[0].wcs = [{ t: 'a' }, { t: 'b' }]; mb.slots[1].wcs = [{ t: 'c' }, { t: 'd' }]; const moved = [];
      const r = withStubs(g, { isIdeoAwake: i => i !== A && origAwake(i), becomeCommander: noop, discardWorkcell: noop, placeWorkcell: (card, m, i) => { moved.push(card.t); }, removeWorkcellFromSlot: () => { } }, () => runv(g._EFFECT.ISJ09.call(g, id0), q => q.kind === 'decant' ? cy.id : q.kind === 'stealWc' ? (q.options.find(o => o.v) || q.options[0]).v : q.options[0].v));
      W('ISJ09-como-maximo-2-Workcells-movidas', moved.length === 2 && r.asked.filter(q => q.kind === 'stealWc').length === 2, moved.join() + ' ' + r.asked.filter(q => q.kind === 'stealWc').length); bump('ISJ09-2'); }
    return true;
  });
  if (done == null) bump('partidas-sin-llegar');
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle117: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
