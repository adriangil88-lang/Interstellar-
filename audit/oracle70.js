// ORÁCULO 70 de Interstellar — E1/E1b-d/E4a/E5: MASA SECA, SNELLIMENTO, REASIGNACIÓN, ESCUDO NUEVO y AVISOS DE MASA (momento y opciones).
// Modelo propio desde el reglamento:
//  E1b: Blueprint grueso = 80 t, delgado = 40 t; masa seca inicial 400 t (5 gruesos); un Escudo en la proa cuenta 40 t.
//  E1c: al snellire (volver delgado un Blueprint grueso) los Trabajadores del lado grueso que AÚN NO HAN CUMPLIDO su Compito los reasigna el COMANDANTE a un Compito de Mantenimiento NO OCUPADO, «incluso el nuevo Proyecto snello» (cualquier celda libre de cualquier Blueprint o Escudo; Decant solo para Avatares, E2e). El que ya lo cumplió no se reasigna ni repite.
//  E1d/E5: el Ingeniero Jefe elige si añade a la proa un Escudo de cualquier color disponible (ranura derecha busted con Escudo); si lo hace, esa ranura se reactiva.
//  E4a: al volverse visible «When first visible: cambia la velocidad 1 paso o mueve la nave 1 espacio» (umbrales 200/120/40 t, una sola vez cada uno) y SUBITO DOPO el movimiento de la nave (D5, no al final de D4) el Comandante, si quiere, cambia la velocidad ±1 (0..4) o mueve la nave 1 espacio AVANTI o INDIETRO sin cambiar de dirección. No es ignición.
// LÍMITES: (1) los umbrales 120 y 40 t salen de las imágenes de los Blueprints (el texto solo cita 200 t); (2) tras mover hacia delante la orientación se decide como en D5k y tras mover hacia atrás la nave sigue mirando en el mismo sentido (el reglamento no dice más);
//   (3) si no queda celda libre el Trabajador pierde su tarea (no previsto); (4) los avisos múltiples se resuelven uno a uno; (5) la tabla de celdas por Blueprint sale de las imágenes.
// Uso: node audit/oracle70.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 1500;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 7070; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const SHP = ['wardens', 'life', 'jars', 'batteries', 'engine'];
const SK = { wardens: ['prospect', 'dustbug'], life: ['wisp', 'outbreak'], jars: ['decant', 'jarspod'], batteries: ['mhd', 'dropstone'], engine: null };
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const drive = (it, answer) => { let r = it.next(), n = 0; const asked = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else r = it.next(); } return { asked, ret: r.value }; };
const newG = seed => { const np = [2, 3, 6][seed % 3]; const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); return g; };
const mass = g => (g.ship.bps.reduce((a, b) => a + (b.fat ? 80 : 40), 0)) + 40 * g.ship.shields.length;
// ---------- A: masa seca y avisos ----------
{ const g = newG(1); chk('E1a-masa-seca-inicial-400-t', g.dryMass() === 400 && g.ship.bps.length === 5 && g.ship.bps.every(b => b.fat) && g.ship.shields.length === 0, String(g.dryMass())); }
for (let k = 0; k < N; k++) {
  const g = newG(10 + k % 9); bump('A');
  g.ship.bps = SHP.filter(() => rnd() < (k % 3 ? 0.6 : 0.9)).map(s => ({ shape: s, fat: rnd() < 0.4 })); g.ship.shields = IDS.filter(() => rnd() < 0.2).map(c => ({ color: c }));
  g.ship.dryNoticesDone = {}; const was = {}; for (const th of [200, 120, 40]) if (rnd() < 0.4) was[th] = g.ship.dryNoticesDone[th] = true; const p0 = g.ship.pendingNotices = ri(0, 2);
  const m = mass(g); chk('E1b-masa-seca-80/40/40', g.dryMass() === m, `${g.dryMass()} vs ${m}`);
  const exp = [200, 120, 40].filter(th => m <= th && !was[th]); g.noteDryMass();
  chk('E4a-un-aviso-por-umbral-200/120/40-alcanzado-y-no-repetido', g.ship.pendingNotices === p0 + exp.length, `${m}: ${g.ship.pendingNotices} vs ${p0 + exp.length}`);
  for (const th of [200, 120, 40]) chk('E4a-umbral-marcado-solo-si-alcanzado', !!g.ship.dryNoticesDone[th] === (!!was[th] || m <= th), `${th}`);
  if (exp.length) bump('Anotice'); const p1 = g.ship.pendingNotices; g.noteDryMass(); chk('E4a-segunda-llamada-no-duplica', g.ship.pendingNotices === p1, '');
}
// ---------- B: snellire ----------
for (let k = 0; k < N; k++) {
  const g = newG(30 + k % 9); bump('B'); const cmdr = pick(IDS); const chief = pick(IDS.filter(x => x !== cmdr)); g.helmIdeo = () => cmdr; g.taskDone = {}; g.assign = {};
  g.ship.shields = IDS.filter(() => rnd() < 0.25).map(c => ({ color: c })); const sel = pick(SHP);
  g.ship.bps = SHP.filter(s => s === sel || rnd() < 0.85).map(s => ({ shape: s, fat: s === sel ? rnd() < 0.85 : rnd() < 0.5, goo: false }));
  for (const bp of g.ship.bps) g.maintCells(bp); for (const sh of g.ship.shields) g.shieldCells(sh);
  for (const i of IDS) { const s = g.mats[i].slots[2]; const has = g.ship.shields.some(x => x.color === i); s.busted = has ? false : rnd() < 0.7; s.shield = has ? false : rnd() < 0.85; }
  const kinds = {}; for (const i of IDS) kinds[i] = rnd() < 0.5 ? 'cyborg' : 'avatar'; g.workerOf = i => ({ kind: kinds[i], cyb: { id: 'c' + i } });
  // ocupantes al azar de celdas (modelo propio: lista de celdas como "forma:celda")
  const occ = {}; const asg = {};
  const place = (i, a) => { const key = a.shape === 'shield' ? 'shield:' + a.color + ':' + a.cell : a.shape + ':' + a.cell; if (occ[key]) return; occ[key] = i; asg[i] = a; g.assign[i] = Object.assign({}, a); g.occupyCell(a, i); };
  for (const i of IDS) { if (rnd() < 0.3) continue; const t = rnd();
    if (t < 0.15 && g.ship.shields.length) { const sh = pick(g.ship.shields); place(i, { k: 'maint', shape: 'shield', color: sh.color, cell: pick(['jettison', 'em']) }); }
    else { const bp = pick(g.ship.bps); const c = pick(g.maintCells(bp)); if (bp.shape === 'jars' && c.id === 'decant' && kinds[i] === 'cyborg') continue; place(i, { k: 'maint', shape: bp.shape, cell: c.id }); } }
  for (const i of IDS) if (asg[i] && rnd() < 0.3) g.taskDone[i] = true;
  const bp0 = g.ship.bps.find(b => b.shape === sel); const wasFat = bp0.fat; const mBefore = mass(g); const preShield = {}; for (const sh of g.ship.shields) preShield[sh.color] = 1;
  const slB = {}; for (const i of IDS) slB[i] = { b: g.mats[i].slots[2].busted, s: g.mats[i].slots[2].shield }; const noSh = rnd() < 0.2; const salt = ri(0, 1e6); const hsh = s => { let h = 2166136261 ^ salt; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const answer = v => { const o = v.options.map(x => JSON.stringify(x.v)); const j = hsh(v.prompt + v.kind) % o.length; return v.options[j].v; };
  const st = JSON.stringify(g.ship.dryNoticesDone), p0 = g.ship.pendingNotices || 0; let res;
  try { res = drive(g.slenderize(sel, chief, noSh ? { noShield: true } : {}), answer); } catch (e) { chk('X-excepcion-B', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  if (!wasFat) { chk('E1c-ya-delgado-no-cambia-nada', res.ret === false && res.asked.length === 0, ''); continue; }
  chk('E1c-pasa-a-delgado', g.ship.bps.find(b => b.shape === sel).fat === false && res.ret === true, '');
  // modelo de reasignación: orden IDEO, ocupación actualizada tras cada liberación
  const skinny = SK[sel]; const validSel = c => (sel === 'engine' ? ['ignition', 'aerogel'] : skinny).indexOf(c) >= 0;
  const FATSKINNY = { wardens: ['prospect', 'dustbug'], life: ['wisp', 'outbreak'], jars: ['decant', 'jarspod'], batteries: ['mhd', 'dropstone'], engine: ['ignition', 'aerogel'] };
  const model = Object.assign({}, asg); const occM = Object.assign({}, occ); let expQ = 0; const rq = res.asked.filter(a => a.kind === 'reassignCell'); let qi = 0; const skipped = [];
  const cellsOf = shape => { const b = g.ship.bps.find(x => x.shape === shape); return (shape === sel ? FATSKINNY[sel] : (b.fat ? { wardens: ['prospect', 'foam'], life: ['wisp', 'foam'], jars: ['decant', 'foam'], batteries: ['mhd', 'foam'], engine: ['ignition', 'foam'] }[shape] : FATSKINNY[shape])); };
  for (const i of IDS) { const a = asg[i]; if (!a || a.shape !== sel || validSel(a.cell)) continue; if (g.taskDone[i]) { skipped.push(i); continue; }
    delete occM[sel + ':' + a.cell]; delete model[i]; const fr = [];
    for (const b of g.ship.bps) for (const c of cellsOf(b.shape)) if (!occM[b.shape + ':' + c] && !(c === 'decant' && kinds[i] === 'cyborg')) fr.push(JSON.stringify({ k: 'maint', shape: b.shape, cell: c }));
    for (const sh of g.ship.shields.filter(x => preShield[x.color])) for (const c of ['jettison', 'em']) if (!occM['shield:' + sh.color + ':' + c]) fr.push(JSON.stringify({ k: 'maint', shape: 'shield', color: sh.color, cell: c }));
    if (!fr.length) continue; const q = rq[qi++]; expQ++; bump('Breassign');
    const got = q ? q.options.map(o => JSON.stringify({ k: o.v.k, shape: o.v.shape, color: o.v.color, cell: o.v.cell })).map(s => s.replace(/,"color":undefined/, '')) : [];
    const norm = s => { const o = JSON.parse(s); const r = { k: o.k, shape: o.shape }; if (o.color) r.color = o.color; r.cell = o.cell; return JSON.stringify(r); };
    chk('E1c-el-Comandante-elige-entre-TODAS-las-celdas-libres-(sin-Decant-para-Cyborg)', !!q && q.who === cmdr && JSON.stringify(q.options.map(o => norm(JSON.stringify(o.v))).sort()) === JSON.stringify(fr.map(norm).sort()), `${i} ${q && q.options.map(o=>o.v.shape+":"+o.v.cell+(o.v.color?"@"+o.v.color:"")).join(",")} vs ${fr.map(x=>JSON.parse(x)).map(o=>o.shape+":"+o.cell+(o.color?"@"+o.color:"")).join(",")} sel=${sel} k=${kinds[i]}`);
    if (q) { const ch = answer(q); const v = Object.assign({}, ch); model[i] = v; occM[(v.shape === 'shield' ? 'shield:' + v.color : v.shape) + ':' + v.cell] = i; } }
  chk('E1c-solo-se-pregunta-por-los-que-no-han-cumplido-y-tienen-hueco', rq.length === expQ, `${rq.length} vs ${expQ}`);
  for (const i of IDS) chk('E1c-asignaciones-resultantes', JSON.stringify(g.assign[i] || null) === JSON.stringify(model[i] || null), `${i}: ${JSON.stringify(g.assign[i])} vs ${JSON.stringify(model[i])}`);
  for (const i of skipped) { bump('Bdone'); chk('E1c-el-que-ya-cumplio-no-se-reasigna', JSON.stringify(g.assign[i]) === JSON.stringify(asg[i]), i); }
  // ocupación coherente: cada celda ocupada corresponde a una asignación
  for (const i of IDS) { const a = g.assign[i]; if (a && a.k === 'maint' && !skipped.includes(i)) chk('E1c-celda-ocupada-por-su-trabajador', g.cellWorker(a) === i, i); }
  // escudo (E1d)
  const expAvail = IDS.filter(i => !preShield[i] && slB[i].b && slB[i].s); const sq = res.asked.find(a => a.kind === 'addShield'); let added = null;
  if (noSh || !expAvail.length) chk('E1d-sin-pregunta-si-no-hay-escudo-disponible-o-se-omite', !sq, ''); else {
    bump('Bshield'); chk('E1d-el-Ingeniero-Jefe-elige-No-o-un-color-disponible', !!sq && sq.who === chief && JSON.stringify(sq.options.map(o => o.v === null ? 'null' : o.v).sort()) === JSON.stringify(['null'].concat(expAvail).sort()), sq && JSON.stringify(sq.options.map(o => o.v)));
    if (sq) { added = answer(sq); if (added) bump('BshieldAdded'); } }
  chk('E1d-escudo-añadido-a-la-proa', added ? g.ship.shields.length === Object.keys(preShield).length + 1 && g.ship.shields[g.ship.shields.length - 1].color === added : g.ship.shields.length === Object.keys(preShield).length, '');
  if (added) chk('E1d-ranura-derecha-reactivada', g.mats[added].slots[2].busted === false && g.mats[added].slots[2].shield === false, added);
  for (const i of IDS) if (i !== added) chk('E1d-otras-ranuras-intactas', g.mats[i].slots[2].busted === slB[i].b && g.mats[i].slots[2].shield === slB[i].s, i);
  const mAfter = mBefore - 40 + (added ? 40 : 0); chk('E5-masa-tras-snellire', g.dryMass() === mAfter && mass(g) === mAfter, `${g.dryMass()} vs ${mAfter}`);
  const th = [200, 120, 40].filter(t => mAfter <= t); chk('E4a-avisos-tras-snellire', (g.ship.pendingNotices || 0) === p0 + th.length, `${g.ship.pendingNotices} vs ${p0 + th.length}`); if (th.length) bump('Bnotice');
}
// ---------- C: D4 ejecuta la asignación VIGENTE una vez y los avisos se resuelven tras el movimiento (D5) ----------
for (let k = 0; k < N; k++) {
  const g = newG(50 + k % 9); bump('C'); const cmdr = pick(IDS); g.helmIdeo = () => cmdr; g.assign = {}; const done = [], log = [];
  const ids = IDS.filter(() => rnd() < 0.6); for (const i of ids) g.assign[i] = { k: 'maint', shape: pick(SHP), cell: pick(['a', 'b']) };
  g.doTask = function* (id, a) { chk('E1c-D4-ejecuta-la-asignacion-VIGENTE', a === g.assign[id], id); chk('E1c-D4-marca-Compito-cumplido-antes-de-ejecutar', g.taskDone[id] === true, id); done.push(id + ':' + a.shape + ':' + a.cell); log.push('task'); if (rnd() < 0.3 && g.assign[id]) { /* el trabajador de ESTA tarea cambia de celda: la siguiente ejecución debe usar lo vigente */ } };
  g.resolveNotices = function* () { log.push('notice'); }; g.endgameCheck = function* () { log.push('end'); }; g.ship.pendingNotices = 1;
  // un tercero cambia la asignación de otro trabajador antes de que le toque (reasignación E1c) o muere
  const victim = pick(ids || [null]); const order = ids.slice(); let mutated = false;
  const first = (v) => v.options[0].v; let firstId = null;
  const ans = v => { if (v.kind === 'maintOrder') { const c = v.options.find(o => o.v.id === order[0]) || v.options[0]; order.shift(); if (!mutated && victim && victim !== c.v.id) { mutated = true; if (rnd() < 0.5) { g.assign[victim] = { k: 'maint', shape: 'life', cell: 'wisp' }; } else delete g.assign[victim]; } return c.v; } return v.options[0].v; };
  const before = JSON.stringify(g.assign); let r; try { r = drive(g.phaseD4(), ans); } catch (e) { chk('X-excepcion-C', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  const exp = ids.filter(i => g.assign[i]);
  chk('E1c-D4-nadie-ejecuta-dos-veces', done.length === new Set(done.map(x => x.split(':')[0])).size, JSON.stringify(done));
  chk('E1c-D4-todos-los-vigentes-ejecutan', exp.every(i => done.some(d => d.startsWith(i + ':'))) , JSON.stringify(done));
  chk('E4a-los-avisos-NO-se-resuelven-en-D4', log.indexOf('notice') < 0 && log[log.length - 1] === 'end', log.join(','));
  const g2 = newG(70 + k % 9); const seq = []; g2.moveRadios = function* () { seq.push('radios'); }; g2.moveWisps = function* () { seq.push('wisps'); }; g2.helmDecisions = function* () { seq.push('helm'); }; g2.moveStarship = function* () { seq.push('move'); }; g2.resolveNotices = function* () { seq.push('notice'); };
  try { drive(g2.phaseD5(), v => v.options[0].v); } catch (e) { chk('X-excepcion-C2', false, e.message); continue; }
  chk('E4a-los-avisos-se-resuelven-justo-despues-del-movimiento-de-la-nave', seq.join(',') === 'radios,wisps,helm,move,notice', seq.join(','));
}
// ---------- D: resolveNotices ----------
for (let k = 0; k < N; k++) {
  const g = newG(90 + k % 9); bump('D'); const cmdr = pick(IDS); g.helmIdeo = () => cmdr; const sh = g.ship; const nodes = Object.keys(g.map.adj);
  const pos = pick(nodes); const nb = g.map.adj[pos]; sh.pos = pos; sh.prev = rnd() < 0.8 ? pick(nb) : null; const fo = nb.filter(n => n !== sh.prev); sh.facing = fo.length && rnd() < 0.9 ? pick(fo) : null; sh.hist = []; sh.speed = ri(0, 4); sh.pendingNotices = ri(1, 2); const total = sh.pendingNotices;
  g.onEnterSpace = function* (n) {}; g.orientShip = function* () { sh.facing = 'ORIENT'; }; sh.ignited = false; const ig0 = sh.ignitedNow, fuel0 = sh.fuel;
  const pos0 = sh.pos, prev0 = sh.prev, face0 = sh.facing, sp0 = sh.speed; let qs = [];
  const choice = rnd(); const ans = v => { qs.push(v); const o = v.options; return o[Math.floor(choice * o.length) % o.length].v; };
  try { drive(g.resolveNotices(), ans); } catch (e) { chk('X-excepcion-D', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  chk('E4a-se-pregunta-un-aviso-cada-vez-al-Comandante', qs.length === total && qs.every(q => q.who === cmdr) && sh.pendingNotices === 0, `${qs.length} vs ${total}`);
  const q0 = qs[0]; const lab = o => o.v === null ? 'n' : o.v === 'up' ? 'u' : o.v === 'down' ? 'd' : o.v.dir === 'fwd' ? 'f:' + o.v.move : 'b:' + o.v.move;
  const expO = ['n']; if (sp0 < 4) expO.push('u'); if (sp0 > 0) expO.push('d'); if (face0 != null && nb.indexOf(face0) >= 0) expO.push('f:' + face0); if (prev0 != null && nb.indexOf(prev0) >= 0 && prev0 !== face0) expO.push('b:' + prev0);
  chk('E4a-opciones-Nada-velocidad±1-0..4-avanti-indietro-solo', JSON.stringify(q0.options.map(lab)) === JSON.stringify(expO), `${q0.options.map(lab)} vs ${expO}`); bump('Dopts');
  chk('E4a-no-es-ignicion-ni-gasta-combustible', sh.fuel === fuel0 && !sh.ignitedNow === !ig0, '');
  chk('E4a-velocidad-siempre-0..4', sh.speed >= 0 && sh.speed <= 4, String(sh.speed));
  // efecto de UN aviso (primer aviso si total=1)
  if (total === 1) { const c = q0.options[Math.floor(choice * q0.options.length) % q0.options.length].v;
    if (c === null) chk('E4a-Nada-no-cambia-nada', sh.speed === sp0 && sh.pos === pos0, '');
    else if (c === 'up') chk('E4a-velocidad+1', sh.speed === sp0 + 1 && sh.pos === pos0, ''); else if (c === 'down') chk('E4a-velocidad-1', sh.speed === sp0 - 1 && sh.pos === pos0, '');
    else if (c.dir === 'fwd') { bump('Dfwd'); chk('E4a-avanti-1-espacio-hacia-donde-mira', sh.pos === face0 && sh.prev === pos0 && sh.speed === sp0, `${sh.pos}`); }
    else { bump('Dback'); chk('E4a-indietro-1-espacio-sin-cambiar-de-direccion', sh.pos === prev0 && sh.facing === pos0 && sh.speed === sp0, `${sh.pos} ${sh.facing}`); } }
}
const covMin = k => N < 1000 || (cnt[k] || 0) >= N * 0.02; for (const k of ['Anotice', 'Breassign', 'Bdone', 'Bshield', 'BshieldAdded', 'Bnotice', 'Dopts', 'Dfwd', 'Dback']) chk('COBERTURA-' + k, covMin(k), `${k}=${cnt[k] || 0}`);
console.log('cobertura', JSON.stringify(cnt));
console.log(`oracle70: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
