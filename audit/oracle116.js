// ORÁCULO 116 de Interstellar — DECIMOCUARTO barrido de mutación masiva (semilla 2236067, 300 mutantes nuevos) contra los oráculos 47–115: 268 muertos, 32 supervivientes (89 %). Se cierran los que tienen regla del libro:
//  [F4] Divorcio automático: polycule disuelve todos; heterogamy solo los del mismo sexo; monogamy ninguno.   [ISW08] Reorganizar Blueprints solo con ≥2 (intercambio de adyacentes).
//  [ISL01 O] Devolver a las Jars al Comandante abre elección (commanderDied); a otro no.   [B] awakeCyborg: el recién nacido en ranura cuenta, en la Jar no.   [ISE05] Deep Hot Fusion exige carga−1 ≥ 1.
//  [D5d] Movimiento balístico: primer paso hacia donde mira sin preguntar; sin dirección o mirando atrás decide el Comandante.   [D6] El Posthumano no envejece ni tira dado.
// LÍMITES (sin regla observable o equivalentes): los de 111–115 (guardas de módulo, PRNG/uid, chits, reloj anti-estancamiento, `canReceiveResearch`, `posthumanIdeo`, `useReqMet` (siempre true), asientos de respaldo, Adán/Eva, divorcio forzoso, `endMarriage ||`, `dryMass`/`zeppelins`/`shieldBP`, bucles de 12/15, opción única, F4c con `<=`, Asimilación `freed`, etiquetas de texto) más: contadores sin lectura `foolSuccess` (effects:26) y `researchedThisDozyear` (phases1:254), Stadium con estrés 1 (`s > 1` vs `>= 1`: `addStress(0)` no hace nada), `Math.min(8, edad)` (endgame:130 y adjustedAge: la edad nunca supera 8), `Math.min(eff,6)` de plasma (phases3:460), texto de «Desierto» en worldInfo (phases3:308).
// Uso: node audit/oracle116.js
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
for (let t = 0; t < 6; t++) { const seed = 39000 + t * 139, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const id0 = IDS[0], id1 = IDS[1], id2 = IDS[2];
    const sh = g.ship;
    // ===== [F4] Divorcio automático por ley: «polycule» disuelve TODOS los matrimonios; «heterogamy» solo los del mismo sexo; «monogamy» ninguno =====
    { const cs = Object.values(g.cyborgs); const M = cs.filter(c => c.sex === 'M'), F = cs.filter(c => c.sex === 'F'); const sv = { m: g.marriages, sx: cs.map(c => c.sex) };
      const mkm = (a, b, i) => ({ ideos: [IDS[i], IDS[i + 1]], cyb: [a.id, b.id], ring: IDS[i] });
      const run1 = (law, pairs) => { g.marriages = pairs.map((p, i) => mkm(p[0], p[1], i * 2)); const ended = []; withStubs(g, { commanderLaw: () => law, endMarriage: function (m) { ended.push(m); g.marriages = g.marriages.filter(x => x !== m); } }, () => runv(g.divorceIllegal())); return { ended: ended.length, left: g.marriages.length }; };
      const same = [M[0], M[1]], diff = [M[0], F[0]];
      const p = run1('polycule', [diff, same]); W('F4-polycule-disuelve-todos', p.ended === 2 && p.left === 0, JSON.stringify(p));
      const h = run1('heterogamy', [diff, same]); W('F4-heterogamy-solo-el-mismo-sexo', h.ended === 1 && h.left === 1 && g.marriages[0].cyb[1] === F[0].id, JSON.stringify(h));
      const m = run1('monogamy', [diff, same]); W('F4-monogamy-no-disuelve', m.ended === 0 && m.left === 2, JSON.stringify(m));
      const n = run1('polycule', []); W('F4-sin-matrimonios-nada-que-disolver', n.ended === 0 && n.left === 0);
      g.marriages = sv.m; bump('divorcio'); }
    // ===== [ISW08] Intercambiar Workcells y luego reorganizar Blueprints: solo si hay ≥2 (se ofrece intercambiar adyacentes) =====
    { const sv = { bps: sh.bps }; const A = { uid: 'a', t: 'WA', mat: id0 }, B = { uid: 'b', t: 'WB', mat: id1 };
      const go = (shapes, pick) => { sh.bps = shapes.map(s => ({ shape: s })); const r = withStubs(g, { wcsOnMat: i => i === id0 ? [A] : (i === id1 ? [B] : []), findWorkcell: u => ({ mat: u === 'a' ? id0 : id1, slot: 0 }), removeWorkcellFromSlot: () => { }, placeWorkcell: () => { } }, () => runv(g._EFFECT.ISW08.call(g, id0), q => q.kind === 'rearrange' ? pick(q) : q.options[0].v)); return { asked: r.asked.filter(q => q.kind === 'rearrange'), order: sh.bps.map(b => b.shape).join() }; };
      const one = go(['engine'], q => null); W('ISW08-1-Blueprint:-no-ofrece-reorganizar', one.asked.length === 0);
      const two = go(['engine', 'life'], q => 0); W('ISW08-2-Blueprints:-ofrece-y-obedece', two.asked.length === 1 && two.asked[0].options.length === 2 && two.order === 'life,engine', two.order + ' ' + two.asked.length);
      const three = go(['engine', 'life', 'jars'], q => 1); W('ISW08-3-Blueprints:-3-opciones-e-intercambia-el-par-elegido', three.asked[0].options.length === 3 && three.order === 'engine,jars,life', three.order);
      const no = go(['engine', 'life'], q => null); W('ISW08-«No»-deja-el-orden', no.order === 'engine,life'); sh.bps = sv.bps; bump('ISW08'); }
    // ===== [ISL01 O] Devolver un Cyborg Despierto a las Jars: si era el Comandante, se abre elección; si no, no =====
    { const c = Object.values(g.cyborgs)[0]; const mat = g.mats[id0]; const sv = { loc: c.loc, mat: c.mat, slot: c.slot, ph: c.posthuman, cc: g.commanderCyb, ne: g.needElection, scyb: mat.slots[0].cyb };
      const go = (isCmd) => { c.loc = 'slot'; c.mat = id0; c.slot = 0; c.posthuman = false; mat.slots[0].cyb = c; g.commanderCyb = isCmd ? c.id : 'otro'; g.needElection = null; withStubs(g, { liveCybs: () => [c], unassign: () => { } }, () => runv(g._FOOL['ISL01:O'].call(g, id0))); return { loc: c.loc, cc: g.commanderCyb, ne: g.needElection, slotCyb: mat.slots[0].cyb }; };
      const a = go(true); W('ISL01-O-Comandante-devuelto:-sin-Comandante-y-elección', a.loc === 'jar' && a.cc === null && a.ne === 'commanderDied' && a.slotCyb === null, JSON.stringify([a.loc, a.cc, a.ne]));
      const b = go(false); W('ISL01-O-otro-Cyborg-devuelto:-el-Comandante-sigue', b.loc === 'jar' && b.cc === 'otro' && b.ne === null, JSON.stringify([b.loc, b.cc, b.ne]));
      Object.assign(c, { loc: sv.loc, mat: sv.mat, slot: sv.slot, posthuman: sv.ph }); g.commanderCyb = sv.cc; g.needElection = sv.ne; mat.slots[0].cyb = sv.scyb; bump('ISL01'); }
    // ===== [B] awakeCyborg: el recién nacido en ranura cuenta como Cyborg despierto de su ideología; en las Jars no =====
    { const mkc = (loc, nb) => ({ id: 'z', ideo: id0, loc, newborn: nb });
      const aw = (c) => withStubs(g, { ideoCyborgs: () => [c], isAwakeCyb: () => false }, () => g.awakeCyborg(id0));
      const nb = mkc('slot', true); W('B-recien-nacido-en-ranura:-cuenta', aw(nb) === nb); W('B-recien-nacido-en-Jar:-no-cuenta', aw(mkc('jar', true)) === null); W('B-Cyborg-en-ranura-no-despierto-ni-recien-nacido:-no', aw(mkc('slot', false)) === null);
      bump('awake'); }
    // ===== [ISE05] Deep Hot Fusion exige poder descargar 1 paso (carga−1 ≥ 1); con carga 2 se ofrece y descarga =====
    { const svs = { ch: sh.charge, os: sh.orbitStar }; sh.orbitStar = 5; const drops = [];
      const go = (charge) => { sh.charge = charge; drops.length = 0; const r = withStubs(g, { hasGoldilocks: () => true, terraCount: () => 0, loseBlueprint: noop, addDrop: function* (s) { drops.push(s); } }, () => runv(g._EFFECT.ISE05.call(g, id0), q => q.kind === 'deepHotFusion' ? true : q.options[0].v)); return { asked: r.asked.filter(q => q.kind === 'deepHotFusion').length, ch: sh.charge, drops: drops.length, msg: r.ev.some(e => e.t === 'announce' && /Baterías insuficientes/.test(e.text)) }; };
      const a = go(1); W('ISE05-carga-1:-baterias-insuficientes', a.asked === 0 && a.msg && a.drops === 0 && a.ch === 1, JSON.stringify(a));
      const b = go(2); W('ISE05-carga-2:-se-ofrece-y-descarga-1', b.asked === 1 && !b.msg && b.drops === 1 && b.ch === 1, JSON.stringify(b));
      sh.charge = svs.ch; sh.orbitStar = svs.os; bump('ISE05'); }
    // ===== [D5d] Movimiento balístico: en el primer paso la nave sigue hacia donde mira (sin preguntar); sin dirección, o si mira hacia atrás, decide el Comandante en la intersección =====
    { const save = { pos: sh.pos, prev: sh.prev, facing: sh.facing, hist: sh.hist, lm: sh.lastMoved, sp: sh.speed };
      const pos = g.map.nodes.map(n => n.id).find(n => (g.map.adj[n] || []).length >= 3); const nb = g.map.adj[pos]; const a = nb[0], c = nb[1], x = nb[2];
      const go = (facing, prev) => { sh.pos = pos; sh.prev = prev; sh.facing = facing; sh.hist = []; sh.speed = 1; const r = withStubs(g, { onEnterSpace: noop, orientShip: noop, helmIdeo: () => id0 }, () => runv(g.moveStarship(), q => q.kind === 'path' ? q.options[q.options.length - 1].v : q.options[0].v)); return { asked: r.asked.filter(q => q.kind === 'path'), pos: sh.pos }; };
      const f = go(c, a); W('D5d-mira-hacia-un-vecino-que-no-es-el-anterior:-sigue-sin-preguntar', f.asked.length === 0 && f.pos === c, JSON.stringify([f.asked.length, f.pos]));
      const n = go(null, a); W('D5d-sin-direccion:-decide-el-Comandante', n.asked.length === 1 && n.asked[0].options.length === nb.length - 1 && n.pos === nb.filter(v => v !== a).pop(), JSON.stringify([n.asked.length, n.pos]));
      const bk = go(a, a); W('D5d-mira-hacia-atras:-decide-el-Comandante-sin-volver', bk.asked.length === 1 && bk.pos !== a, JSON.stringify([bk.asked.length, bk.pos]));
      Object.assign(sh, { pos: save.pos, prev: save.prev, facing: save.facing, hist: save.hist, lastMoved: save.lm, speed: save.sp }); void x; bump('balistico'); }
    // ===== [D6] Desgaste: el Posthumano no envejece ni tira dado; un Cyborg normal envejece 1 paso =====
    { const mkp = (ph) => ({ id: ph ? 'posthuman' : 'zz', ideo: id0, name: 'P', posthuman: ph, age: 6, loc: 'slot', newborn: false, sex: 'F' }); let rolls = 0;
      const d6run = (c) => { rolls = 0; const age0 = c.age; withStubs(g, { liveCybs: () => [c], landingAging: noop, d6: () => { rolls++; return 1; }, isOld: () => false, surviveFaces: () => [1, 2, 3, 4, 5, 6], isAwakeCyb: () => true }, () => runv(g.phaseD6())); return { rolls, age: c.age, age0 }; };
      const p = d6run(mkp(true)); W('D6-Posthumano-no-envejece-ni-tira', p.rolls === 0 && p.age === p.age0, JSON.stringify(p));
      const q = d6run(mkp(false)); W('D6-Cyborg-normal-con-edad≥5:-tira-y-envejece', q.rolls === 1 && q.age === q.age0 + 1, JSON.stringify(q)); bump('D6'); }
    return true;
  });
  if (done == null) bump('partidas-sin-llegar');
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle116: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
