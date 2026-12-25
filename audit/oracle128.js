// ORÁULO 128 de Interstellar — vigesimocuarto barrido de mutación masiva (semilla 2468013, 300 mutantes) contra los oráculos 47–127: 283 muertos (94 %)
//  [C1a/C2d] Reparto de asientos: cada jugador acaba con EXACTAMENTE su cupo de Ideologías (1:[6] 2:[3,3] 3:[2,2,2] 4:[1,1,2,2] 5:[1,2,1,1,1] 6:[1,1,1,1,1,1]) para cualquier combinación de colores y medallas (C8b/c: la medalla va en la plancia del color de su dueño); el Primer Oficial sin dueño va al asiento 2 si le queda cupo, si no al primer asiento con cupo (nunca desborda).
// LÍMITES restantes (phases1:43 `s >= 0 ? s : 0` (siempre queda cupo: la suma de cupos es 6, equivalente); equivalentes o sin salida observable): ship:82 `rescued = true` (s.cyb ya es null tras el rescate: equivalente), endgame:75 `seedships || []` (se inicializa antes), endgame:99, phases1:28 (la ficha de fallback da 0 igualmente), cota 12 de phases2:80 (el bucle sale por `break`), Math.min(eff,6) (endgame:55: solo existen las claves 1 y 2), guardas de módulo (`&&`→`||` en ship:4, rules:161, effects:268, core:223), chitsPlaceholder (core:171/172), `card.shape &&` (rules:140), etiquetas de texto (phases3:350), PRNG/uid, `foolSuccess`, isototal `<=`, Math.min(8,age), F4c `<=`.
// Uso: node audit/oracle128.js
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


const SEATS = { 1: [6], 2: [3, 3], 3: [2, 2, 2], 4: [1, 1, 2, 2], 5: [1, 2, 1, 1, 1], 6: [1, 1, 1, 1, 1, 1] };
const setup = (np, cb, fm, seed) => { const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np), combined: cb }); g.maxDozyears = 80; const L = new IS.Learner({ storage: { get: () => null, set: () => { } }, eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0, asked = [];
  while (q++ < 3000) { const v = r.value; let a; if (v && v.t === 'choose') { if (v.kind === 'firstMate' && fm) { a = v.options.some(o => o.v === fm) ? fm : L.choose(g, v); asked.push(v); } else a = L.choose(g, v); } r = it.next(a); if (r.done || (g.phase !== 'setup' && g.phase)) break; } return { g, asked }; };
const seatsOf = g => { const c = {}; for (const i of IDS) c[g.mats[i].controlledBy] = (c[g.mats[i].controlledBy] || 0) + 1; return c; };
const rnd = mk(77);
let n = 0;
for (const np of [1, 2, 3, 4, 5, 6]) for (let t = 0; t < 12; t++) {
  const pick = () => rnd() < 0.3 ? undefined : IDS[Math.floor(rnd() * 6)];
  const colors = []; const used = new Set(); for (let s = 0; s < np; s++) { const c = pick(); if (c && !used.has(c)) { used.add(c); colors.push(c); } else colors.push(undefined); }
  const dc = colors.filter(Boolean); const pm = () => rnd() < 0.3 || !dc.length ? undefined : dc[Math.floor(rnd() * dc.length)]; const cb = { colors, command: pm(), isobanker: pm() }; const { g } = setup(np, cb, null, 8000 + n++);
  const c = seatsOf(g); let good = true; for (let s = 0; s < np; s++) if ((c[s] || 0) !== SEATS[np][s]) good = false;
  chk('C1a-cupo-exacto-np=' + np, good && Object.keys(c).length === np, JSON.stringify(c) + ' cb=' + JSON.stringify(cb)); bump('cupo'); }
// Primer Oficial: caso dirigido (4 jugadores; asiento 1 y asiento 0 llenos → va al primer asiento con cupo)
{ const { g } = setup(4, { colors: [undefined, IDS[1]], command: IDS[2], isobanker: IDS[2] }, IDS[3], 9100);
  chk('C2d-FM-sin-cupo-en-el-asiento-2:-va-al-primer-asiento-con-cupo', g.firstMate === IDS[3] && g.mats[IDS[3]].controlledBy === 2, g.firstMate + ' seat=' + g.mats[IDS[3]].controlledBy); bump('fm'); }
{ const { g } = setup(2, { colors: [], command: IDS[0], isobanker: IDS[0] }, IDS[3], 9101);
  chk('C2d-FM-2-jugadores:-asiento-del-segundo-jugador', g.firstMate === IDS[3] && g.mats[IDS[3]].controlledBy === 1, 'seat=' + g.mats[IDS[3]].controlledBy); bump('fm'); }
{ const { g } = setup(2, { colors: [], command: IDS[5], isobanker: IDS[5] }, IDS[0], 9103);
  chk('C2d-FM-es-la-primera-Ideologia:-asiento-del-segundo-jugador-(no-por-orden-de-lista)', g.firstMate === IDS[0] && g.mats[IDS[0]].controlledBy === 1, g.firstMate + ' seat=' + g.mats[IDS[0]].controlledBy); bump('fm'); }
{ const { g } = setup(2, { colors: [IDS[1], IDS[1]], command: IDS[1] }, null, 9104); const c = seatsOf(g);
  chk('C8a-color-repetido-en-dos-asientos:-se-reclama-una-sola-vez-y-el-cupo-sigue-exacto', c[0] === 3 && c[1] === 3 && g.mats[IDS[1]].controlledBy === 0, JSON.stringify(c)); bump('dup'); }
{ const { g } = setup(1, { colors: [], command: IDS[0] }, IDS[3], 9102);
  chk('C2d-FM-1-jugador:-asiento-0', g.mats[IDS[3]].controlledBy === 0); bump('fm'); }
console.log('stats', JSON.stringify(cnt));
console.log(`oracle128: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
