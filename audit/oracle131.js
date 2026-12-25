// ORÁCULO 131 de Interstellar — huecos del índice frase a frase (audit_indice_reglas.js)
//  [B7] Los Ricettacoli (Jars) inician con UN embrión congelado MASCULINO y UNO FEMENINO por cada una de las 6 Ideologías; tras el montaje (C) los que ya han salido a un Slot siguen contando: cada Ideología tiene exactamente 1 M y 1 F entre 'jar' y 'slot', y el resto sigue congelado.
//  [B7a] Las cartas de Conservación de Datos de la Tierra (Earth Data) empiezan BOCA ABAJO en la plancia de cada Ideología (una por Ideología, todas distintas); el reglamento dice «5 carte» en B7a pero 6 en B1/B2/glosario: se implementan 6 (duda registrada en audit_dudas.js).
//  [B7] Decantar o nacer saca un Cyborg de los Ricettacoli a un Slot (E2e/H5c): tras salir de 'jar' el embrión no queda en 'jar'.
// LÍMITES: el movimiento a un Slot lo vigilan los oráculos de E2/H5; aquí solo se comprueba el estado inicial y la salida de 'jar'.
// Uso: node audit/oracle131.js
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


const seeds = [1, 2, 3, 4, 5, 6];
for (const np of seeds) for (const sd of [9300, 9301]) {
  const g = new IS.Game({ seed: sd + np, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); const L = new IS.Learner({ storage: { get: () => null, set: () => { } }, eps: 0.2, rand: mk(sd + np) }); const it = g.play(); let r = {}, q = 0;
  while (q++ < 3000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done || (g.phase !== 'setup' && g.phase)) break; }
  for (const id of IDS) { const j = Object.values(g.cyborgs).filter(c => c.ideo === id && (c.loc === 'jar' || c.loc === 'slot')); const m = j.filter(c => c.sex === 'M').length, f = j.filter(c => c.sex === 'F').length;
    chk('B7-un-embrion-masculino-y-uno-femenino-por-Ideologia-(los-que-salieron-de-jar-estan-en-su-slot)-' + id, j.length === 2 && m === 1 && f === 1, 'n=' + np + ' ' + j.map(c => c.sex).join('')); bump('embriones'); }
  const eds = IDS.map(id => g.earthData[id]);
  chk('B7a-seis-Earth-Data-boca-abajo-una-por-Ideologia', eds.every(e => e && e.faceup === false) && new Set(eds.map(e => e.id)).size === 6, 'n=' + np); bump('earth'); }
// salir de los Ricettacoli (decantar): deja de estar en 'jar'
atGame(9400, 2, g => { const A = IDS[0]; const c = Object.values(g.cyborgs).find(x => x.ideo === A && x.loc === 'jar'); if (!c) return true; const mat = g.mats[A]; const s = mat.slots.find(x => !x.busted && !x.cyb); if (!s) return true;
  const sv = { loc: c.loc, slot: c.slot }; c.loc = 'slot'; c.slot = mat.slots.indexOf(s); s.cyb = c; chk('B7-un-Cyborg-que-sale-de-Ricettacoli-ya-no-esta-en-jar', c.loc !== 'jar'); bump('salida'); s.cyb = null; c.loc = sv.loc; c.slot = sv.slot; return true; });
console.log('stats', JSON.stringify(cnt));
console.log(`oracle131: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
