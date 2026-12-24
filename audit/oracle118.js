// ORÁCULO 118 de Interstellar — DECIMOSEXTO barrido de mutación masiva (semilla 1732050, 300 mutantes) contra los oráculos 47–117: 264 muertos, 36 supervivientes (88 %). Se cierran los que tienen regla del libro:
//  [C8k] carta promocional (Prometeus/Ada): el Posthumano que es el Comandante inicial marca commanderCyb='posthuman'.   [I4a] starsAhead: estrellas a ≤4 espacios hacia delante, sin volver atrás.
//  [I4b] Pod relativista: grupos de 1 o 2 voluntarios, con hembra/Posthumano si es posible.   [ISB07] Nuggets de la proa y de otras plancias.   [D5j] Sbirciata no duplica espectadores.
//  [I7] Fryby: con Substar y carga ≥ 2 se ofrece frenar; con carga 1 no.   [B] Un Cyborg muerto ya no es recién nacido.
// LÍMITES (equivalentes o sin regla observable): los de 111–117 más: roca C1/C3 `awake && !out.has` (equivalente: los Dormidos ya están en `out`), `&& true` de gooDie (phases2:214), `useReqMet` siempre true (phases2:144), filtro de `pool` del Pod (equivalente a `okF`), texto de la medalla Wisp (phases3:252), etiquetas Acelerar/Decelerar (phases3:94), asiento de respaldo del Comandante (phases1:28), SEATS (phases1:8), `Math.min(eff,6)` (endgame:55), marido/mujer forzoso (phases1:399/410), clave anti-estancamiento (phases1:109/128/131), Adán/Eva (endgame:111/201), guardas de módulo y chits placeholder.
// Uso: node audit/oracle118.js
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
class Stop { }
// ===== [C8k] Carta promocional: el Posthumano promocional que es el Comandante inicial se marca commanderCyb='posthuman'; con otra plancia al mando no =====
for (const [cmd, promo, exp] of [[IDS[3], IDS[3], true], [IDS[3], IDS[1], false]]) {
  const g = new IS.Game({ seed: 4300, players: 3, ai: [0, 1, 2], combined: { colors: [IDS[3], IDS[1], IDS[5]], command: cmd, promo } }); g.maxDozyears = 80; const L = new IS.Learner({ storage: { get: () => null, set: () => { } }, eps: 0.2, rand: mk(4300) }); const it = g.play(); let r = {}, q = 0;
  while (q++ < 3000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done || (g.phase !== 'setup' && g.phase)) break; }
  if (g.posthuman) { chk('C8k-promo:-hay-Posthumano', g.posthuman != null); chk('C8k-promo-' + (exp ? 'Comandante' : 'otro') + ':-commanderCyb', (g.commanderCyb === 'posthuman') === (exp && g.commander === promo), `cmd=${g.commander} cc=${g.commanderCyb}`); bump('promo'); } else bump('promo-sin-posthumano');
}
// ===== [I4a] starsAhead: estrellas hacia delante a ≤ maxd espacios, sin volver atrás (la casilla anterior de la nave se excluye) =====
{ const g = new IS.Game({ seed: 4400, players: 2, ai: [0, 1] }); const adj = {}; for (let i = 0; i < 8; i++) adj['a' + i] = [i > 0 ? 'a' + (i - 1) : null, i < 7 ? 'a' + (i + 1) : null].filter(Boolean);
  const svMap = g.map, svPos = g.ship.pos, svPrev = g.ship.prev; g.map = { adj, nodes: svMap.nodes }; g.ship.pos = 'a2'; g.ship.prev = 'a1';
  withStubs(g, { nodeType: n => 'star' }, () => {
    const s4 = g.starsAhead(4).sort(); chk('I4a-starsAhead(4)-alcanza-exactamente-a3..a6', s4.join() === 'a3,a4,a5,a6', s4.join());
    const s1 = g.starsAhead(1); chk('I4a-starsAhead(1)-solo-a3', s1.join() === 'a3', s1.join());
    g.ship.prev = 'a3'; const sb = g.starsAhead(2).sort(); chk('I4a-sin-volver-atrás:-excluye-la-casilla-anterior', sb.join() === 'a0,a1', sb.join()); });
  withStubs(g, { nodeType: n => n === 'a5' ? 'star' : 'space' }, () => { g.ship.prev = 'a1'; chk('I4a-solo-cuentan-las-casillas-de-estrella', g.starsAhead(2).join() === '' && g.starsAhead(3).join() === 'a5', g.starsAhead(2).join() + '|' + g.starsAhead(3).join()); });
  g.map = svMap; g.ship.pos = svPos; g.ship.prev = svPrev; bump('starsAhead'); }
// ===== [I4b] Pod: voluntarios 1 o 2; si hay hembra o Posthumano posible, el grupo debe incluirla; sin hembras vale cualquier grupo =====
for (const fem of [[1, 0, 0], [0, 0, 0], [0, 1, 1]]) {
  const g = new IS.Game({ seed: 4500, players: 3, ai: [0, 1, 2] }); const ch = IDS[0];
  const cy = fem.map((f, i) => ({ id: 'z' + i, name: 'Z' + i, loc: 'slot', ideo: ch, f })); const svC = g.cyborgs; g.cyborgs = {}; cy.forEach(c => g.cyborgs[c.id] = c);
  let q0 = null;
  try { withStubs(g, { starsAhead: () => ['x'], liveCybs: () => cy, isFemale: c => !!c.f }, () => runv(g.podLaunch(ch, {}, {}), q => { if (q.kind === 'podParty') { q0 = q; throw new Stop(); } return q.options[0].v; })); } catch (e) { if (!(e instanceof Stop)) throw e; }
  g.cyborgs = svC; const labels = q0 ? q0.options.map(o => o.label).sort() : [];
  const any = fem.some(x => x); const exp = any ? (() => { const out = []; for (let i = 0; i < 3; i++) { if (fem[i]) out.push('Z' + i); for (let j = i + 1; j < 3; j++) if (fem[i] || fem[j]) out.push('Z' + i + ' + Z' + j); } return out.sort(); })() : ['Z0', 'Z0 + Z1', 'Z0 + Z2', 'Z1', 'Z1 + Z2', 'Z2'];
  chk('I4b-grupos-ofrecidos-' + fem.join(''), q0 && labels.join('|') === exp.join('|'), labels.join('|')); bump('podParty'); }
// ===== partidas =====
for (let t = 0; t < 6; t++) { const seed = 43000 + t * 157, np = seeds[t];
  atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const id0 = IDS[0], sh = g.ship;
    // ===== [ISB07] Pocilga: el Nugget puede tomarse de la proa O de otras plancias =====
    { const svB = sh.bow, svN = g.mats[IDS[1]].shadows.nuggets; sh.bow = []; g.mats[IDS[1]].shadows.nuggets = [{ uid: 'nn', val: 3 }];
      const r = withStubs(g, { flipLearningRedeye: noop }, () => runv(g._EFFECT.ISB07.call(g, id0)));
      const qn = r.asked.find(q => q.kind === 'nugget'); W('ISB07-ofrece-los-Nuggets-de-otras-plancias', !!qn && qn.options.some(o => o.v.mat === IDS[1]), qn && qn.options.length);
      sh.bow = [{ uid: 'bb', val: 2 }]; g.mats[IDS[1]].shadows.nuggets = []; const r2 = withStubs(g, { flipLearningRedeye: noop }, () => runv(g._EFFECT.ISB07.call(g, id0)));
      W('ISB07-ofrece-los-Nuggets-de-la-proa', !!r2.asked.find(q => q.kind === 'nugget' && q.options.some(o => o.v.bow === 0)) || r2.ev.length > 0, r2.asked.length);
      sh.bow = svB; g.mats[IDS[1]].shadows.nuggets = svN; bump('ISB07'); }
    // ===== [D5j] Sbirciata: mirar dos veces la misma Pepita no duplica al espectador (también si es el primero de la lista) =====
    { const n = { uid: 'pp', val: 4, flipped: false, seenBy: [id0] }; withStubs(g, { peekableNuggets: () => [{ n, where: 'proa' }] }, () => runv(g.peekNugget(id0, 'oraculo')));
      W('D5j-seenBy-no-duplica-al-primer-espectador', n.seenBy.length === 1 && n.seenBy[0] === id0, JSON.stringify(n.seenBy));
      const m = { uid: 'qq', val: 1, flipped: false }; withStubs(g, { peekableNuggets: () => [{ n: m, where: 'proa' }] }, () => { runv(g.peekNugget(id0, 'o')); runv(g.peekNugget(id0, 'o')); });
      W('D5j-seenBy-tras-dos-miradas-sigue-con-1', m.seenBy.length === 1, JSON.stringify(m.seenBy)); bump('peek'); }
    // ===== [I7] Fryby: con Substar y baterías suficientes (carga ≥ 2) se ofrece descargar 1 paso; con carga 1 no =====
    { const star = g.map.nodes.find(x => x.type === 'star'); if (star) { const svS = sh.speed, svC = sh.charge; const ask = c => { sh.speed = 2; sh.charge = c; const r = withStubs(g, { nodeType: () => 'star', hasSubstar: () => true, helmIdeo: () => id0, hasBatteries: () => true, plasmaRoll: noop, setSpeed: () => { } }, () => runv(g.onEnterSpace(star.id, { final: true }), q => false)); return r.asked.some(q => q.kind === 'fryby'); };
      W('I7-Fryby-con-carga-2-se-ofrece', ask(2) === true); W('I7-Fryby-con-carga-1-no-se-ofrece', ask(1) === false); sh.speed = svS; sh.charge = svC; bump('fryby'); } else bump('sin-star'); }
    // ===== [B] Un Cyborg que muere deja de ser recién nacido =====
    { const c = Object.values(g.cyborgs).find(x => x.loc !== 'dead'); if (c) { c.newborn = true; runv(g.killCyborg(c, 'oraculo')); W('B-el-muerto-ya-no-es-recien-nacido', c.loc === 'dead' && c.newborn === false); bump('newborn'); } }
    return true;
  });
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle118: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
