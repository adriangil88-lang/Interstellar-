// ORÁCULO 123 de Interstellar — vigésimo barrido de mutación masiva (semilla 1259921, 300 mutantes) contra los oráculos 47–121: 273 muertos, 27 supervivientes (91 %). Los de 407/410/319/323/438 ya los cierra el 122. Se cierran aquí los que tienen regla o salida observable:
//  [C8e] Aumento de Melma de la combinada = Guardianes Domesticados; Aumentos de forma en la Sombra.   [E1] hasEngine.   [F1d] taskPossible: coste 0 sin baterías es posible.   [ISW08] ofrecidas propias/ajenas.
// LÍMITES (equivalentes o sin salida observable): `canReceiveResearch` (`|| true` deliberado), `decelNow` con `<=` (d es ±1), etiquetas Acelerar/Decelerar y nombres (phases3:7/51/94), `shuffle` `i>=0` (Fisher–Yates: el último paso intercambia consigo mismo), `chits` placeholder (core:173), `&&`→`||` de guardas de módulo (phases1:4, phases2:444, core:225), asientos de respaldo (phases1:28/42), claves del reloj anti-estancamiento (phases1:107/109/129/132), empate X/O `nx>no` (effects:39), `sl=-1` (phases2:323, solo valor interno), `freed` (phases2:319, equivalente: un Cyborg en ranura siempre tiene ranura y no hay dos en la misma), `Math.min(eff,6)` (phases3:460), `impactDone` (phases2:163).
// Uso: node audit/oracle123.js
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
// ===== [C8e] Partida combinada: un Aumento de Melma empieza como Guardianes Domesticados; los demás Aumentos de forma se marcan en la Sombra (máx. 1 por forma); ideologías desconocidas se ignoran =====
{ const shp = SHAPES.find(x => x !== 'goo'); const g = new IS.Game({ seed: 4700, players: 2, ai: [0, 1], combined: { colors: [IDS[3], IDS[1]], command: IDS[3], augments: { [IDS[3]]: ['goo', shp, shp], [IDS[1]]: [shp], zzz: ['goo'] } } }); g.maxDozyears = 80; const L = new IS.Learner({ storage: { get: () => null, set: () => { } }, eps: 0.2, rand: mk(4700) }); const it = g.play(); let r = {}, q = 0;
  while (q++ < 3000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done || (g.phase !== 'setup' && g.phase)) break; }
  chk('C8e-Aumento-de-Melma:-Guardianes-Domesticados-en-la-Sombra', g.mats[IDS[3]].shadows.goo.wardens === true, JSON.stringify(g.mats[IDS[3]].shadows.goo));
  chk('C8e-Aumento-de-Melma:-el-Goo-wardens-esta-domesticado', g.goo.wardens && g.goo.wardens.state === 'domesticated', JSON.stringify(g.goo.wardens));
  chk('C8e-Aumento-de-forma-marcado-en-la-Sombra', g.mats[IDS[3]].shadows.aug[shp] === true && g.mats[IDS[1]].shadows.aug[shp] === true);
  chk('C8e-la-otra-plancia-no-recibe-Guardianes', !g.mats[IDS[1]].shadows.goo.wardens, JSON.stringify(g.mats[IDS[1]].shadows.goo)); bump('C8e'); }
for (let t = 0; t < 6; t++) { const seed = 48000 + t * 181, np = seeds[t];
  atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const A = IDS[0], B = IDS[1], sh = g.ship;
    // ===== [E1] hasEngine: hay un Blueprint de motor =====
    { const sv = sh.bps; sh.bps = [{ shape: 'jars' }, { shape: 'engine' }]; W('E1-hasEngine-con-motor', g.hasEngine() === true); sh.bps = [{ shape: 'jars' }]; W('E1-hasEngine-sin-motor', g.hasEngine() === false); sh.bps = []; W('E1-hasEngine-sin-Blueprints', g.hasEngine() === false); sh.bps = sv; bump('hasEngine'); }
    // ===== [F1d] taskPossible: tareas de coste 0 son posibles aunque no queden baterías; con coste > 0 exigen poder descargar =====
    { const svC = sh.charge, svBow = sh.bow; sh.bow = [{ uid: 'b', val: 1 }];
      for (const [task, cost, charge, exp] of [['wisp', 0, 0, true], ['wisp', 1, 0, false], ['wisp', 1, 2, true], ['dustbug', 0, 0, true], ['dustbug', 2, 1, false], ['dustbug', 2, 3, true], ['prospect', 0, 0, true], ['prospect', 2, 2, false], ['prospect', 2, 3, true]]) {
        sh.charge = charge; const got = withStubs(g, { bpOf: s => ({ shape: s, fat: false }), taskCost: () => cost }, () => g.taskPossible(A, 'engine', task)); W(`F1d-taskPossible-${task}-coste=${cost}-carga=${charge}`, !!got === exp, String(got)); bump('taskPossible'); }
      sh.charge = svC; sh.bow = svBow; }
    // ===== [ISW08] Intercambio: tu Workcell por una ajena; las ofrecidas como ajenas nunca son las tuyas =====
    { const mk2 = (u, mat) => ({ uid: u, t: u, mat }); const mine = [mk2('m1', A)], theirs = [mk2('t1', B), mk2('t2', B)];
      const r = withStubs(g, { wcsOnMat: id => id === A ? mine : id === B ? theirs : [], findWorkcell: u => ({ mat: u[0] === 'm' ? A : B, slot: 0 }), removeWorkcellFromSlot: () => { }, placeWorkcell: () => { } }, () => runv(g._EFFECT.ISW08.call(g, A)));
      const qm = r.asked.find(q => q.kind === 'swapMine'), qt = r.asked.find(q => q.kind === 'swapTheirs');
      W('ISW08-ofrece-solo-las-propias-como-propias', qm && qm.options.map(o => o.v.uid).join() === 'm1', qm && qm.options.map(o => o.v.uid).join());
      W('ISW08-ofrece-solo-las-ajenas-como-ajenas', qt && qt.options.map(o => o.v.uid).join() === 't1,t2', qt && qt.options.map(o => o.v.uid).join()); bump('ISW08'); }
    return true;
  });
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle123: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
