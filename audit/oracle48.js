// ORÁCULO 48 de Interstellar — REGULACIONES (F1), PROTESTA (D2b) y MATRIMONIO (F4): modelo propio escrito desde el reglamento.
//  F1b Matrimonio Concertado (sólo Autoridad): el Comandante fuerza un matrimonio o un divorcio. F4c «Si Comprometido»: un Cyborg ya casado que se casa con otro se divorcia automáticamente (sólo la poligamia admite varios).
//  D2b: tras una reasignación o apropiación, la Ideología reasignada/tomada PUEDE protestar (esté Despierta o Dormida): sufre 1 Estrés (gane o pierda) y hay votación (F3). D2c: el casado con el Comandante se divorcia automáticamente si protesta,
//       y NO puede protestar si el matrimonio es monógamo (Honor) o concertado (Autoridad).
//  F1d Peón: el Comandante reasigna un Trabajador a un Experimento Temerario, a una Celda de Mantenimiento (SI LA TAREA ES POSIBLE) o a una Celda de Melma. La Agenda no es destino.
// Uso: node audit/oracle48.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 100;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 4848; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const mk = s => { let a = s | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const LAW = { individuality: 'polygamy', freedom: 'exogamy', honor: 'monogamy', unity: 'heterogamy', authority: 'arranged', equality: 'polycule' };
const run = (gen, f) => { let r = gen.next(); let n = 0; while (!r.done) { if (++n > 5000) throw new Error('bucle'); r = gen.next(r.value && r.value.t === 'choose' ? f(r.value) : undefined); } return r.value; };
function fresh(seed, np) {
  const g = new IS.Game({ seed, players: np || 2, ai: [0, 1] }); const L = new IS.Learner({ eps: 0, rand: mk(seed) }); const it = g.play(); let r = it.next();
  while (!r.done && g.dozyear < 1) r = it.next(r.value && r.value.t === 'choose' ? L.choose(g, r.value) : undefined);
  return g;
}
let f1b = 0;
const adj = (g, a) => g.adjacentIdeos(a);
// despierta (pone en una ranura libre) un Cyborg de cada Ideología que aún no tenga Trabajador Cyborg
function wakeAll(g) { for (const i of IDS) { if (g.workerOf(i).kind === 'cyborg') continue; const c = g.ideoCyborgs(i).find(x => x.loc !== 'dead'); const si = g.mats[i].slots.findIndex(x => !x.busted && !x.cyb); if (!c || si < 0) continue; c.loc = 'slot'; c.mat = i; c.slot = si; c.newborn = false; c.age = c.age || 1; g.mats[i].slots[si].cyb = c; } }
// ---------- F1b: matrimonio concertado ----------
for (let k = 0; k < Math.max(10, N / 4); k++) {
  const g = fresh(100 + k); g.commander = 'authority'; g.marriages = []; for (const i of IDS) g.ideos[i].ringAvailable = true;
  // hacemos que todos los Trabajadores sean Cyborgs adultos para que la boda sea posible
  wakeAll(g); const cy = IDS.filter(i => g.workerOf(i).kind === 'cyborg' && !g.workerOf(i).cyb.newborn); if (cy.length < 3) continue;
  const trip = []; for (const b of cy) { const ns = adj(g, b).filter(x => cy.indexOf(x) >= 0); if (ns.length >= 2) { trip.push([ns[0], b, ns[1]]); break; } } if (!trip.length) continue;
  const [a, b, c] = trip[0]; f1b++;
  g.marriages.push({ ideos: [a, b], cyb: [g.workerOf(a).cyb.id, g.workerOf(b).cyb.id], ring: a }); g.ideos[a].ringAvailable = false;
  run(g.enforceRegulation('arranged'), q => { const o = q.options.find(x => x.v && x.v.wed && x.v.wed.indexOf(b) >= 0 && x.v.wed.indexOf(c) >= 0); return o ? o.v : q.options[0].v; });
  const mb = g.marriages.filter(m => m.ideos.indexOf(b) >= 0);
  chk('F1b-una-sola-pareja-por-Ideologia', IDS.every(i => g.marriages.filter(m => m.ideos.indexOf(i) >= 0).length <= 1), JSON.stringify(g.marriages.map(m => m.ideos)));
  chk('F1b-boda-concertada-realizada', mb.length === 1 && mb[0].ideos.indexOf(c) >= 0, JSON.stringify(g.marriages.map(m => m.ideos)));
  chk('F1b-divorcio-automatico-devuelve-anillo', g.ideos[a].ringAvailable === true, 'anillo de ' + a);
  // divorcio forzoso: ambos anillos vuelven y no queda matrimonio
  const g2 = fresh(200 + k); g2.commander = 'authority'; g2.marriages = [{ ideos: [a, b], cyb: [1, 2], ring: a }]; g2.ideos[a].ringAvailable = false; g2.ideos[b].ringAvailable = true;
  run(g2.enforceRegulation('arranged'), q => (q.options.find(x => x.v && x.v.div === 0) || q.options[0]).v);
  chk('F1b-divorcio-forzoso', g2.marriages.length === 0 && g2.ideos[a].ringAvailable && g2.ideos[b].ringAvailable, JSON.stringify(g2.marriages));
}
// ---------- D2b/D2c: protesta ----------
for (let k = 0; k < Math.max(12, N / 3); k++) {
  const law = pick(IDS); const g = fresh(300 + k); g.commander = law; const cmd = law; const t = pick(IDS.filter(i => i !== cmd)); g.marriages = [];
  const married = rnd() < 0.5; if (married) g.marriages.push({ ideos: [cmd, t], cyb: [1, 2] });
  g.regulationLoop = function* () { return [{ target: t, reg: 'carrot' }]; };
  const before = g.mats[t].stress; let asked = 0, ans = rnd() < 0.7; g.needElection = null;
  try { run(g.phaseD2(), q => { if (q.kind === 'protest') { asked++; chk('D2b-pregunta-a-quien-protesta', IS.seatOfRequest(g, q) === g.mats[t].controlledBy, ''); return ans; } return q.options ? q.options[0].v : true; }); } catch (e) { chk('X-sin-excepcion', false, e.message); }
  const cannot = married && (LAW[cmd] === 'monogamy' || LAW[cmd] === 'arranged');
  chk('D2c-casado-con-Comandante-monogamo-o-concertado-no-protesta', cannot ? asked === 0 : asked === 1, `ley ${LAW[cmd]} casado ${married} preguntas ${asked}`);
  if (!cannot && ans) {
    chk('D2b-protesta-1-estres', g.mats[t].stress >= before + 1 || g.mats[t].stress >= 6, `${before}→${g.mats[t].stress}`);
    if (married) chk('D2c-divorcio-automatico-al-protestar', g.marriages.length === 0, JSON.stringify(g.marriages));
  } else if (!cannot) chk('D2b-sin-protesta-sin-estres', g.mats[t].stress === before, `${before}→${g.mats[t].stress}`);
  if (!cannot && !asked) chk('D2b-Dormida-tambien-protesta', false, 'no se preguntó');
  if (!g.isIdeoAwake(t)) chk('D2b-Ideologia-Dormida-puede-protestar', cannot || asked === 1, 'dormida sin pregunta');
}
// ---------- F1d: Peón y Tareas de Mantenimiento ----------
const COST = { prospect: [2, 0], dustbug: [1, 1], wisp: [3, 1], decant: [2, 1], ignition: [2, 1] };   // [grueso, delgado]
const cellsOf = (shape, fat) => ({ jars: fat ? ['decant', 'foam'] : ['decant', 'jarspod'], life: fat ? ['wisp', 'foam'] : ['wisp', 'outbreak'], wardens: fat ? ['prospect', 'foam'] : ['prospect', 'dustbug'] })[shape];
const model = (g, t, shape, task) => {
  const bp = g.ship.bps.find(b => b.shape === shape); if (!bp) return false; const fat = !!bp.fat; const ch = g.ship.charge; const cost = COST[task] ? COST[task][fat ? 0 : 1] : 0; const disc = n => ch - n >= 1;
  const st = g.ship.orbitStar; const orb = g.ship.orbitD4 && st != null;
  switch (task) {
    case 'decant': return g.workerOf(t).kind === 'avatar' && g.ideoCyborgs(t).some(c => c.loc === 'jar') && g.mats[t].slots.some(s => !s.busted && !s.cyb) && (cost <= 0 || disc(cost));
    case 'jarspod': return g.ship.fuel >= 2;
    case 'foam': return IDS.filter(i => g.hasAug(i, shape)).length >= 3;
    case 'wisp': case 'dustbug': return cost <= 0 || disc(cost);
    case 'prospect': return g.ship.bow.length > 0 && (cost <= 0 || disc(cost));
    case 'outbreak': return g.ship.bps.some(b => !b.goo && g.goo[b.shape].state !== 'domesticated');
  }
  return true;
};
let pawnQs = 0;
for (let k = 0; k < Math.max(30, N); k++) {
  const g = fresh(500 + k); g.commander = pick(['honor', 'unity', 'authority']); const cmd = g.commander; g.marriages = [];
  g.ship.charge = ri(0, 6); g.ship.fuel = ri(0, 8); g.ship.ignitedNow = rnd() < 0.5; g.ship.orbitStar = null; g.ship.orbitD4 = false;
  for (const i of IDS) if (rnd() < 0.5 && !g.mats[i].shadows.aug) g.mats[i].shadows.aug = {};
  for (const i of IDS) for (const sh of ['jars', 'life', 'wardens']) if (rnd() < 0.4) { g.mats[i].shadows.aug = g.mats[i].shadows.aug || {}; g.mats[i].shadows.aug[sh] = true; }
  for (const b of g.ship.bps) if (['jars', 'life', 'wardens'].indexOf(b.shape) >= 0 && rnd() < 0.5) { b.fat = !b.fat; b.cells = null; }
  g.ship.bow = []; for (let q = ri(0, 2); q > 0; q--) g.ship.bow.push({ val: 1, flipped: false });
  const t = pick(IDS.filter(i => i !== cmd)); const bp = g.ship.bps.find(b => b.shape === 'wardens'); if (!bp) continue; const own = pick(g.maintCells(bp)); g.assign[t] = { k: 'maint', shape: 'wardens', cell: own.id }; own.worker = t;
  const expect = []; for (const bp2 of g.ship.bps) { if (!cellsOf(bp2.shape, bp2.fat)) continue; for (const task of cellsOf(bp2.shape, bp2.fat)) { const cell = g.maintCells(bp2).find(c => c.id === task); if (cell && !cell.worker && model(g, t, bp2.shape, task)) expect.push(bp2.shape + '/' + task); } }
  let opts = null, err = null;
  try { run(g.enforceRegulation('pawn'), q => { if (q.kind === 'regReassign') { opts = q.options; return q.options[0].v; } return q.options[0].v; }); } catch (e) { err = e; }
  chk('X-sin-excepcion-peon', !err, err && err.message);
  if (!opts) continue; pawnQs++;
  chk('F1d-la-Agenda-no-es-destino', opts.every(o => o.v.k !== 'agenda'), '');
  for (const o of opts) {
    if (o.v.k !== 'maint') continue; if (o.v.shape === 'shield') continue;
    chk('F1d-solo-Tareas-posibles', model(g, t, o.v.shape, o.v.cell), `${o.v.shape}/${o.v.cell} carga ${g.ship.charge} combustible ${g.ship.fuel}`);
  }
  // y recíprocamente: toda Tarea posible y libre aparece (la propia celda del Trabajador no es destino)
  for (const e of expect) chk('F1d-toda-Tarea-posible-aparece', opts.some(o => o.v.k === 'maint' && o.v.shape + '/' + o.v.cell === e), e);
}
chk('F1d-se-probaron-escenarios', pawnQs > 5, String(pawnQs));
chk('F1b-se-probaron-escenarios', f1b >= 5, String(f1b));
console.log(`oracle48: ${ok} ok, ${fails} fallos (F1b: ${f1b} escenarios, Peón: ${pawnQs})`);
if (fails) process.exit(1);
