// ORÁCULO 126 de Interstellar — cubre el reloj anti-estancamiento (phases1:104–134), declarado como límite desde el oráculo 111, y los supervivientes con regla del barrido 23.
//  [Salvaguarda] «Nave fantasma estancada» (NO está en el reglamento): sin Ideología Despierta y con el estado sin cambios 12 Dozyears seguidos (o la estructura de nave y tripulación 40) la partida termina en misión fallida. Se mide el Dozyear exacto de cierre, el reinicio de la cuenta, y que con una Ideología Despierta nunca se declare.
//  [stalemateKey] la huella cambia con la nave, la tripulación, las medallas, el Comandante y el estrés; la estructural ignora las Workcells y el Goo.
// LÍMITES restantes: ver la cabecera del oráculo 125 más lo que se añada abajo.
// Uso: node audit/oracle126.js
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



const noop = function* () { };
const withStubs = (g, defs, fn) => { const had = {}, old = {}; for (const k in defs) { had[k] = Object.prototype.hasOwnProperty.call(g, k); old[k] = g[k]; g[k] = defs[k]; } try { return fn(); } finally { for (const k in defs) { if (had[k]) g[k] = old[k]; else delete g[k]; } } };
// ===== [Salvaguarda] Nave fantasma estancada (NO está en el reglamento: evita partidas infinitas sin Ideología Despierta) =====
// Se juega play() con fases vacías y se mide en qué Dozyear termina. Contador 1: estado (stalemateKey(false)) sin cambios durante 12 Dozyears seguidos; contador 2: estructura (stalemateKey(true)) sin cambios durante 40.
const play = (awakeFn, keyFn, maxD) => {
  const g = new IS.Game({ seed: 5100, players: 2, ai: [0, 1] }); let finalCalled = 0;
  const it = withStubs(g, { setupGame: noop, runPhase: noop, checkElection: noop, awakeIdeos: () => awakeFn(g), stalemateKey: s => keyFn(g, s), finalScore: function* () { finalCalled++; } }, () => { let r = g.play(), n = 0; const out = []; for (;;) { const x = r.next(); if (x.done) break; out.push(x.value); if (g.dozyear > maxD && !g.over) { g.over = { reason: 'test-corte' }; } if (++n > 5000) throw new Error('bucle'); } return out; });
  return { g, dozyear: g.dozyear, over: g.over && g.over.reason, final: finalCalled, ev: it };
};
{ const r = play(() => [], () => 'K', 100); chk('Estancada-sin-cambios-termina-en-el-Dozyear-13', r.over === 'stalemate' && r.dozyear === 13, r.over + ' d=' + r.dozyear); chk('Estancada-se-calcula-la-puntuacion-final', r.final === 1);
  chk('Estancada-anuncia-el-fracaso', r.ev.some(e => e && e.t === 'announce' && /Nave fantasma estancada/.test(e.text))); bump('base'); }
{ const r = play(() => ['x'], () => 'K', 60); chk('Con-una-Ideologia-Despierta-nunca-se-declara-estancada', r.over === 'test-corte', r.over + ' d=' + r.dozyear); bump('despierta'); }
{ const r = play(g => g.dozyear >= 8 && g.dozyear <= 9 ? ['x'] : [], () => 'K', 100); chk('Despierta-un-Dozyear-reinicia-la-cuenta:-termina-en-el-Dozyear-21', r.over === 'stalemate' && r.dozyear === 21, r.over + ' d=' + r.dozyear); bump('reinicio'); }
{ const r = play(() => [], (g, s) => s ? 'K' : 'K' + (g.dozyear >= 6 ? 6 : g.dozyear), 100); chk('Cambia-el-estado-en-D6:-termina-12-despues-(D18)', r.over === 'stalemate' && r.dozyear === 18, r.over + ' d=' + r.dozyear); bump('cambia'); }
{ const r = play(() => [], (g, s) => s ? 'K' : 'K' + g.dozyear, 200); chk('Solo-la-estructura-quieta:-termina-en-el-Dozyear-41', r.over === 'stalemate' && r.dozyear === 41, r.over + ' d=' + r.dozyear); bump('estructura'); }
{ const r = play(() => [], (g, s) => s ? 'S' + (g.dozyear >= 30 ? 30 : g.dozyear) : 'K' + g.dozyear, 200); chk('Estructura-cambia-hasta-D30:-termina-40-despues-(D70)', r.over === 'stalemate' && r.dozyear === 70, r.over + ' d=' + r.dozyear); bump('estructura2'); }
{ const r = play(() => [], (g, s) => s ? 'S' + (g.dozyear < 20 ? 'A' : g.dozyear === 20 ? 'B' : 'C') : 'K' + g.dozyear, 300); chk('Estructura-quieta-cambia-y-vuelve-a-quedarse-quieta:-la-cuenta-reinicia-(D61)', r.over === 'stalemate' && r.dozyear === 61, r.over + ' d=' + r.dozyear); bump('estructura3'); }
// ===== stalemateKey: huella del estado: cambia con la nave, la tripulación, medallas, comandante y estrés; la estructural ignora las Workcells y el Goo =====
const gk = new IS.Game({ seed: 5200, players: 2, ai: [0, 1] }); const k0 = gk.stalemateKey(true), f0 = gk.stalemateKey(false);
const chg = (name, fn, structural) => { const sv = gk.stalemateKey(true), sf = gk.stalemateKey(false); const undo = fn(); const a = gk.stalemateKey(true) !== sv, b = gk.stalemateKey(false) !== sf; undo && undo(); chk('stalemateKey-' + name + '-cambia-la-huella-completa', b === true, name); chk('stalemateKey-' + name + (structural ? '-cambia' : '-NO-cambia') + '-la-estructural', a === structural, name + ' ' + a); bump('key'); };
chg('carga', () => { gk.ship.charge += 1; return () => { gk.ship.charge -= 1; }; }, true); chg('combustible', () => { gk.ship.fuel += 1; return () => { gk.ship.fuel -= 1; }; }, true); chg('velocidad', () => { gk.ship.speed += 1; return () => { gk.ship.speed -= 1; }; }, true);
chg('proa', () => { gk.ship.bow = (gk.ship.bow || []).concat([{ uid: 'k' }]); return () => { gk.ship.bow.pop(); }; }, true);
chg('estres', () => { const id = Object.keys(gk.mats)[0]; gk.mats[id].stress += 1; return () => { gk.mats[id].stress -= 1; }; }, true);
chg('Workcell-en-ranura', () => { const id = Object.keys(gk.mats)[0]; const s = gk.mats[id].slots[0]; const sv = s.wcs; s.wcs = sv.concat([{ uid: 'wk' }]); return () => { s.wcs = sv; }; }, false);
chg('estado-del-Goo', () => { const k = Object.keys(gk.goo)[0]; const sv = gk.goo[k].state; gk.goo[k].state = sv + 'x'; return () => { gk.goo[k].state = sv; }; }, false);
chg('comandante', () => { const sv = gk.commander; gk.commander = 'zz' + sv; return () => { gk.commander = sv; }; }, true);
chg('medallones', () => { gk.medallions = gk.medallions || {}; const had = 'zz' in gk.medallions; gk.medallions.zz = 'x'; return () => { delete gk.medallions.zz; }; }, true);
chg('Cosmo', () => { gk.cosmos = gk.cosmos || []; gk.cosmos.push({ uid: 'cz' }); return () => { gk.cosmos.pop(); }; }, true);
chg('edad-de-Cyborg', () => { const c = Object.values(gk.cyborgs)[0]; c.age += 1; return () => { c.age -= 1; }; }, true);
chg('posicion-de-la-Cyborg', () => { const c = Object.values(gk.cyborgs)[0]; const sv = c.loc; c.loc = sv + 'x'; return () => { c.loc = sv; }; }, true);
console.log('stats', JSON.stringify(cnt));
console.log(`oracle126: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
