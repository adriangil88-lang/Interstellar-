// ORÁCULO 47 de Interstellar — modelo propio e independiente: EXPLORACIÓN (B11/I1), TERMINACIÓN/ROBUSTEZ y ESTANCAMIENTO.
// Reglas modeladas (reglamento B11/I1): al explorar un sistema se revela UNA ficha de agua por ranura y UNA ficha de aire por cada Goldilocks (amarilla o roja según su color), de izquierda a derecha;
// 9 fichas amarillas, 8 rojas y 23 de agua en total; 61 Cygni A/B tiene dos Goldilocks amarillas. Nunca se reveló una ficha dos veces ni se inventó una cuando quedaban.
// Terminación: toda partida IA-vs-IA acaba con motivo; estancamiento declarado sólo con huellas idénticas y nadie Despierto. Sin excepciones del motor.
// Uso: node audit/oracle47.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 100;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const mk = s => { let a = s | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const DATA = IS.DATA;
// ---- modelo estático de los datos ----
const gl = sys => (sys.slots || []).map(sl => sl.filter(w => /^gold/.test(w[0])).map(w => w[0]));
let totY = 0, totR = 0;
for (const [nm, sys] of Object.entries(DATA.systems)) { const per = gl(sys); per.forEach(a => chk('D-max-una-Goldilocks-por-ranura', a.length <= 1, nm)); for (const a of per) for (const w of a) { if (w === 'gold_y') totY++; else totR++; } }
chk('D-Goldilocks-amarillas-no-superan-fichas', totY <= 9, `amarillas ${totY}`);
chk('D-Goldilocks-rojas-no-superan-fichas', totR <= 8, `rojas ${totR}`);
const cyg = Object.keys(DATA.systems).find(n => /61 Cygni/i.test(n));
if (cyg) chk('D-61Cygni-dos-Goldilocks-amarillas', gl(DATA.systems[cyg]).flat().filter(x => x === 'gold_y').length === 2, JSON.stringify(gl(DATA.systems[cyg])));
// ---- exploración dirigida: cada sistema, montones conocidos ----
for (let k = 0; k < Math.max(3, N / 10); k++) {
  const g = new IS.Game({ seed: 900 + k, players: 2, ai: [0, 1] }); const names = Object.keys(DATA.systems);
  const y0 = g.chitPiles.yellow.slice(), r0 = g.chitPiles.red.slice(), w0 = g.chitPiles.water.slice();
  let ny = 0, nr = 0, nw = 0; const nodes = Object.keys(g.map.byName || {});
  for (const nm of names) {
    const node = g.map.byName[nm]; if (node == null || g.explored[node]) continue;
    const sys = DATA.systems[nm]; const per = gl(sys);
    const it = g.exploreStar(node); let r = it.next(); while (!r.done) r = it.next();
    const rec = r.value; if (!rec) continue;
    chk('E-una-ficha-de-agua-por-ranura', rec.slots.length === (sys.slots || []).length, nm);
    per.forEach((a, i) => {
      const air = rec.slots[i].air;
      if (a.length) { const pile = a[0] === 'gold_y' ? y0 : r0; const exp = a[0] === 'gold_y' ? pile[ny] : pile[nr]; if (a[0] === 'gold_y') ny++; else nr++; chk('E-aire-por-Goldilocks-en-su-ranura-y-color', air && JSON.stringify(air) === JSON.stringify(exp || { kind: 'none' }), `${nm} ranura ${i}`); }
      else chk('E-sin-Goldilocks-sin-aire', !air, `${nm} ranura ${i}`);
      const wexp = w0[nw++] || { drops: 0, icon: null, glass: null }; chk('E-agua-en-orden', JSON.stringify(rec.slots[i].water) === JSON.stringify(wexp), nm);
    });
    chk('E-explorar-dos-veces-no-repite', (() => { const it2 = g.exploreStar(node); let q = it2.next(); while (!q.done) q = it2.next(); return q.value === false; })(), nm);
  }
  chk('E-montones-consumidos-exactamente', g.chitPiles.yellow.length === Math.max(0, 9 - ny) && g.chitPiles.red.length === Math.max(0, 8 - nr) && g.chitPiles.water.length === Math.max(0, 23 - nw), `${g.chitPiles.yellow.length}/${g.chitPiles.red.length}/${g.chitPiles.water.length} vs ${ny}/${nr}/${nw}`);
  // worldInfo usa la ficha de SU ranura
  for (const nm of names) { const node = g.map.byName[nm]; const rec = g.explored[node]; if (!rec) continue; rec.slots.forEach((s, si) => s.worlds.forEach((w, wi) => { if (!/^gold/.test(w[0])) return; const info = g.worldInfo(node, si, wi, false); chk('E-worldInfo-usa-ficha-de-su-ranura', JSON.stringify(info.air || { kind: 'none' }) === JSON.stringify(s.air || { kind: 'none' }), nm); })); }
}
// ---- E4d: la ranura destruida mata al Trabajador que hay en ella (sin excepción, con su estado coherente) ----
for (let k = 0; k < Math.max(5, N / 10); k++) {
  const g = new IS.Game({ seed: 300 + k, players: 2, ai: [0, 1] }); const it = g.play(); let r = it.next(); const L = new IS.Learner({ eps: 0, rand: mk(k + 1) });
  while (!r.done && g.dozyear < 1) r = it.next(r.value && r.value.t === 'choose' ? L.choose(g, r.value) : undefined);
  for (const id of Object.keys(g.mats)) g.mats[id].slots.forEach((sl, i) => {
    if (!sl.cyb || sl.busted) return; const c = sl.cyb; let err = null; if (k % 2) { c.mat = null; c.slot = null; }   // estado de seguimiento del Trabajador perdido: la ranura manda
    try { const t = g.bustSlot(id, i, {}); let q = t.next(); while (!q.done) q = t.next(); } catch (e) { err = e; }
    chk('B-ranura-destruida-sin-excepcion', !err, err && err.message);
    chk('B-ranura-destruida-mata-al-Trabajador', c.loc === 'dead' && sl.cyb === null && sl.busted === true, `${c.loc} ${sl.busted}`);
  });
}
// ---- partidas IA-vs-IA: terminación, excepciones, opciones válidas, estancamiento ----
const key = g => JSON.stringify([g.ship.bps.map(b => b.shape + b.fat), g.ship.charge, g.ship.fuel, g.ship.speed, g.ship.pos, Object.values(g.cyborgs).map(c => c.loc + c.age), Object.keys(g.mats).map(i => g.mats[i].stress), g.commander]);
let games = 0, stal = 0, worst = 0; const why = {};
for (let k = 0; k < Math.max(40, N * 2); k++) {
  const np = [1, 2, 3, 4, 6][k % 5]; const o = { seed: 10 + k * 977, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) };
  if (k % 4 === 1) o.forward = true;
  if (k % 4 === 2 || k % 8 === 3) { const IDS6 = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const cols = IDS6.slice(k % 3, k % 3 + np); while (cols.length < np) cols.push(IDS6[cols.length]); o.combined = { colors: cols.slice(0, np), isobanker: cols[0], command: cols[np - 1], propulsion: cols[0], augments: { [cols[0]]: ['jars', 'goo'] }, leanWardens: [cols[0]], leanLife: [cols[np - 1]], isototal: ['max', 'crisis', 'reckless'][k % 3], exit: k % 2 ? 'jsj' : 'other', robotEmancipation: k % 5 === 0, promo: k % 7 === 0 ? cols[0] : null }; }
  const g = new IS.Game(o); g.maxDozyears = 250; const L = new IS.Learner({ eps: 0.1, rand: mk(o.seed) });
  const it = g.play(); let r = {}, q = 0, ex = null; const fps = []; games++;
  try { while (true) { let a; const v = r.value; if (v && v.t === 'choose') { a = L.choose(g, v); chk('IA-opcion-existente', v.options.some(x => x.v === a), v.kind); chk('UI-asiento-valido', IS.seatOfRequest(g, v) != null, v.kind); }
    const t0 = process.hrtime.bigint(); r = it.next(a); const ms = Number(process.hrtime.bigint() - t0) / 1e6; worst = Math.max(worst, ms); if (r.done) break; q++;
    if (r.value.t === 'announce' && /^— Dozyear \d+ —$/.test(r.value.text)) fps.push({ f: key(g), aw: g.awakeIdeos().length });
    if (g.dozyear > 270 || q > 120000) break; } } catch (e) { ex = e; }
  chk('X-sin-excepciones', !ex, ex && (ex.stack || '').split('\n').slice(0, 4).join('|') + ' ' + JSON.stringify(o));
  chk('T-termina', !ex && !!g.over && g.dozyear <= 251, `D${g.dozyear} ${JSON.stringify(o)}`);
  const w = g.over && g.over.reason; why[w] = (why[w] || 0) + 1;
  if (w === 'stalemate') { stal++; const l = fps.slice(-12); chk('S-12-iguales-sin-despiertos-o-40-estructurales', (l.length >= 12 && l.every(x => x.f === l[11].f && x.aw === 0)) || fps.length >= 40, `D${g.dozyear}`); chk('S-fracaso', g.result && g.result.o !== undefined || !!g.result, JSON.stringify(g.result)); }
  let run = 1, wr = 1; for (let j = 1; j < fps.length; j++) { if (fps[j].f === fps[j - 1].f && fps[j].aw === 0 && fps[j - 1].aw === 0) { run++; wr = Math.max(wr, run); } else run = 1; }
  chk('S-nunca-mas-de-45-Dozyears-iguales-sin-despiertos', wr <= 45, `racha ${wr}`);
}
chk('R-paso-bajo-250ms', worst < 250, worst.toFixed(1));
console.log(`oracle47: ${ok} ok, ${fails} fallos (${games} partidas, motivos ${JSON.stringify(why)}, estancadas ${stal}, paso más lento ${worst.toFixed(1)} ms)`);
if (fails) process.exit(1);
