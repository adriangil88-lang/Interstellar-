// ORÁCULO 69 de Interstellar — D1 FASE DE ASIGNACIÓN: opciones de asignación (D1c–h, E2, B2e), restricciones y bucle de D1. (El Mercado/Agenda D1a/b va en el oráculo 61.)
// Modelo propio desde el reglamento:
//  D1: cada Ideología asigna UN Trabajador (su Cyborg Despierto adulto o, si no tiene, su Avatar; un recién nacido no se asigna) y no puede pasar. Orden: el del Número de Pulso (gris→verde).
//  D1c: una Workcell de CUALQUIER plancia (cualquier número de Trabajadores); D1d: cada proyecto tiene 2 celdas de Mantenimiento por lado (E2), con un solo Trabajador por celda; si el proyecto tiene Melma, TODAS las asignaciones a él van a la celda Melma (cualquier número).
//  Celdas por proyecto (E2): Guardianes: Prospección + Metal espumado (grueso) / Prospección + Dustbug (magro); Soporte Vital: Ultraligero + Metal espumado / Ultraligero + Focolaio; Ricettacoli: Decantar + Metal espumado / Decantar + Pod; Baterías: MHD + Metal espumado / MHD + Dropstone; Motor: Ignición + Metal espumado / Ignición + Aerogel.
//  Los Escudos de la proa tienen celdas Jettison y Escudo EM. E2e: «Solo Avatar»: la celda Decantar solo la usa un Avatar (no se ofrece a un Cyborg). D1e: celda Estadio si hay Earth Data «Game Stadium». D1f: celda de Embarazo: una joven (Edad 1–4, mujer o hermafrodita, no Postumana ni recién nacida).
// LÍMITES: (1) la tabla de celdas por proyecto es la de las imágenes de los Blueprints (el texto solo lista las tareas); (2) que una celda cuya tarea no se pueda cumplir (batería, combustible) se ofrezca igualmente es la lectura literal (solo el Peón exige tarea posible, F1d);
//   (3) Long/Eris/Che se verifican en el oráculo 68; (4) la propuesta de matrimonio (F4a) va en el oráculo 66.
// Uso: node audit/oracle69.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 2000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 6969; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const SH = ['guardians', 'life', 'jars', 'batteries', 'engine'];
const CELLS = { wardens: { fat: ['prospect', 'foam'], skinny: ['prospect', 'dustbug'] }, life: { fat: ['wisp', 'foam'], skinny: ['wisp', 'outbreak'] }, jars: { fat: ['decant', 'foam'], skinny: ['decant', 'jarspod'] }, batteries: { fat: ['mhd', 'foam'], skinny: ['mhd', 'dropstone'] }, engine: { fat: ['ignition', 'foam'], skinny: ['ignition', 'aerogel'] } };
const run = (it, answer) => { let r = it.next(), n = 0; const asked = [], said = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else { if (v && v.t === 'announce') said.push(v); r = it.next(); } } return { asked, said, ret: r.value }; };
const newG = (seed) => { const np = [2, 3, 6][seed % 3]; const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; g.over = null; return g; };
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
let UID = 30000;
function world(g) {
  g.wisdomActive = () => false; g.assign = {}; g.marriages = []; g.agenda = []; g.commanderAgenda = null; g.earthData = {};
  for (const sh of Object.keys(g.market)) g.market[sh] = [null, null, null];
  const st = {};
  for (const i of IDS) { g.mats[i].slots.forEach(s => { s.cyb = null; s.busted = rnd() < 0.15; s.wcs = []; }); for (const c of Object.values(g.cyborgs).filter(c => c.ideo === i)) { c.loc = 'jar'; c.newborn = false; c.slot = null; c.sex = pick(['F', 'M']); c.hermaphrodite = rnd() < 0.15; c.posthuman = false; c.age = ri(1, 8); }
    const r = rnd(); st[i] = r < 0.25 ? 'avatar' : r < 0.8 ? 'adult' : 'newborn'; if (st[i] === 'avatar') continue; const s = g.mats[i].slots.find(s => !s.busted) || g.mats[i].slots[0]; s.busted = false; const c = pick(Object.values(g.cyborgs).filter(c => c.ideo === i)); s.cyb = c; c.loc = 'slot'; c.mat = i; c.slot = g.mats[i].slots.indexOf(s); c.newborn = st[i] === 'newborn'; }
  for (const i of IDS) g.mats[i].slots.forEach((s, x) => { if (s.busted || s.cyb) return; for (let t = 0; t < ri(0, 2); t++) s.wcs.push({ uid: ++UID, t: 'W' + UID, shape: pick(SH), tokens: [], mat: i, slot: x, loc: 'mat' }); });
  // proyectos: algunos con Melma, lados, celdas ocupadas
  g.ship.bps = ['wardens', 'life', 'jars', 'batteries', 'engine'].filter(() => rnd() < 0.85).map(sh => ({ shape: sh, fat: rnd() < 0.5, goo: rnd() < 0.25, cells: {} }));
  for (const bp of g.ship.bps) for (const c of g.maintCells(bp)) c.worker = rnd() < 0.3 ? pick(IDS) : null;
  g.ship.shields = IDS.filter(() => rnd() < 0.4).map(c => ({ color: c })); for (const sh of g.ship.shields) for (const c of g.shieldCells(sh)) c.worker = rnd() < 0.3 ? pick(IDS) : null;
  const stad = rnd() < 0.4; if (stad) g.earthData = { x: { faceup: true, id: 'ISEDxx', t: 'Game Stadium' } };
  return { st, stad };
}
const modelWorker = (g, i) => { const c = Object.values(g.cyborgs).find(c => c.ideo === i && c.loc === 'slot' && !c.newborn); return c ? { kind: 'cyborg', cyb: c } : { kind: 'avatar' }; };
// ---------- A: opciones de asignación ----------
for (let k = 0; k < N; k++) {
  const g = newG(10 + k % 9); const { stad } = world(g); const ideo = pick(IDS); const w = modelWorker(g, ideo); const isCyb = w.kind === 'cyborg';
  const exp = [];
  for (const id of IDS) g.mats[id].slots.forEach(s => { if (!s.busted) s.wcs.forEach(c => exp.push('wc:' + c.uid)); });
  for (const bp of g.ship.bps) { if (bp.goo) { exp.push('goo:' + bp.shape); continue; } for (const cid of CELLS[bp.shape][bp.fat ? 'fat' : 'skinny']) { const cell = g.maintCells(bp).find(c => c.id === cid); if (!cell) { exp.push('??:' + bp.shape + cid); continue; } if (cell.worker) continue; if (cid === 'decant' && isCyb) continue; exp.push('maint:' + bp.shape + ':' + cid); } }
  for (const sh of g.ship.shields) for (const cid of ['jettison', 'em']) { const cell = g.shieldCells(sh).find(c => c.id === cid); if (!cell) { exp.push('??:shield' + cid); continue; } if (!cell.worker) exp.push('shield:' + sh.color + ':' + cid); }
  if (stad) exp.push('stadium');
  if (isCyb && w.cyb.age >= 1 && w.cyb.age <= 4 && (w.cyb.sex === 'F' || w.cyb.hermaphrodite) && !w.cyb.posthuman && !w.cyb.newborn) exp.push('preg');
  const got = g.d1Options(ideo).map(o => { const v = o.v; return v.k === 'wc' ? 'wc:' + v.uid : v.k === 'goo' ? 'goo:' + v.shape : v.k === 'maint' ? (v.shape === 'shield' ? 'shield:' + v.color + ':' + v.cell : 'maint:' + v.shape + ':' + v.cell) : v.k; });
  bump('A'); if (isCyb) bump('Acyb'); else bump('Aavatar'); if (g.ship.bps.some(b => b.goo)) bump('Agoo');
  chk('D1-opciones-exactas-Workcells-Melma-Mantenimiento-Escudos-Estadio-Embarazo', JSON.stringify(got.slice().sort()) === JSON.stringify(exp.slice().sort()), `${isCyb ? 'cyborg' : 'avatar'}: ${got.filter(x => exp.indexOf(x) < 0)} sobran / ${exp.filter(x => got.indexOf(x) < 0)} faltan`);
  chk('D1-sin-duplicados', new Set(got).size === got.length, '');
  if (isCyb) chk('E2e-la-celda-Decantar-nunca-se-ofrece-a-un-Cyborg', got.every(x => x !== 'maint:jars:decant'), '');
}
// ---------- B: efecto de cada asignación ----------
for (let k = 0; k < N; k++) {
  const g = newG(40 + k % 9); world(g); const ideo = pick(IDS); const w = g.workerOf(ideo); const opts = g.d1Options(ideo).filter(o => ['wc', 'goo', 'maint', 'stadium', 'preg'].indexOf(o.v.k) >= 0); if (!opts.length) { chk('X-B', true); continue; }
  const o = pick(opts); const before = {}; for (const bp of g.ship.bps) for (const c of g.maintCells(bp)) before[bp.shape + c.id] = c.worker; const sb = {}; for (const sh of g.ship.shields) for (const c of g.shieldCells(sh)) sb[sh.color + c.id] = c.worker;
  let res; try { res = run(g.applyAssignment(ideo, o.v, w), v => v.options[0].v); } catch (e) { chk('X-B-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('B'); bump('B' + o.v.k);
  chk('D1-la-asignacion-queda-registrada', JSON.stringify(g.assign[ideo]) === JSON.stringify(o.v), JSON.stringify(g.assign[ideo]) + JSON.stringify(o.v));
  if (o.v.k === 'maint') {
    chk('E2-la-celda-elegida-tiene-ahora-al-Trabajador-y-ninguna-otra-cambia', (() => { for (const bp of g.ship.bps) for (const c of g.maintCells(bp)) { const exp = (o.v.shape === bp.shape && o.v.cell === c.id) ? ideo : before[bp.shape + c.id]; if (c.worker !== exp) return false; } for (const sh of g.ship.shields) for (const c of g.shieldCells(sh)) { const exp = (o.v.shape === 'shield' && o.v.color === sh.color && o.v.cell === c.id) ? ideo : sb[sh.color + c.id]; if (c.worker !== exp) return false; } return true; })(), '');
  } else chk('D1-solo-las-celdas-de-Mantenimiento-guardan-al-Trabajador', Object.keys(before).every(x => true) && g.ship.bps.every(bp => g.maintCells(bp).every(c => c.worker === before[bp.shape + c.id])), '');
}
// ---------- C: bucle de D1 ----------
for (let k = 0; k < Math.min(N, 800); k++) {
  const g = newG(70 + k % 9); const { st } = world(g); for (const i of IDS) g.ideos[i].ringAvailable = false; g.commanderLaw = () => 'polycule';
  // asegurar al menos una Workcell asignable
  const host = IDS.find(i => g.mats[i].slots.some(s => !s.busted && !s.cyb)); if (!host) { chk('X-C', true); continue; } const hs = g.mats[host].slots.find(s => !s.busted && !s.cyb); if (!hs.wcs.length) hs.wcs.push({ uid: ++UID, t: 'WX', shape: 'engine', tokens: [], mat: host, slot: g.mats[host].slots.indexOf(hs), loc: 'mat' });
  g.ship.bps.forEach(bp => g.maintCells(bp).forEach(c => c.worker = null)); g.ship.resetCells = null;
  const order = [], offered = {}; let res; try { res = run(g.phaseD1(), v => { if (v.kind === 'assign') { order.push(v.who); offered[v.who] = v.options.length; const o = v.options.find(x => x.v.k === 'wc') || v.options[0]; return o.v; } return v.options ? v.options[0].v : true; }); } catch (e) { chk('X-C-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('C');
  const expOrder = IDS.filter(i => modelWorker(g, i).kind === 'avatar' || !modelWorker(g, i).cyb.newborn);
  chk('D1-cada-Ideologia-sin-recien-nacido-asigna-una-vez-en-orden-de-pulso', JSON.stringify(order) === JSON.stringify(expOrder), `${order} vs ${expOrder}`);
  chk('D1h-no-se-puede-pasar-todos-los-no-recien-nacidos-quedan-asignados', expOrder.every(i => g.assign[i]) && IDS.filter(i => expOrder.indexOf(i) < 0).every(i => !g.assign[i]), '');
}
chk('cobertura', N < 1000 || ((cnt.Acyb || 0) > N * 0.5 && (cnt.Aavatar || 0) > N * 0.15 && (cnt.Agoo || 0) > N * 0.4 && (cnt.Bwc || 0) > N * 0.1 && (cnt.Bmaint || 0) > N * 0.1 && (cnt.Bgoo || 0) > N * 0.02 && (cnt.C || 0) > 300), JSON.stringify(cnt));
console.log(`oracle69: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
