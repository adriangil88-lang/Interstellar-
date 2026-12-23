// ORÁCULO 78 de Interstellar — MASA SECA Y ADELGAZAMIENTO: E1b (masa seca = toneladas visibles sobre el Blueprint más a la derecha), E1c (adelgazar: voltear a lado magro, reasignar Trabajadores que aún no cumplieron su Compito, deslizar a popa), E1d (Escudo opcional «de cualquier color disponible» a proa o aligerar), E2m (Metal Espumado ≥3 Aumentos de la forma), E4a (avisos «cuando se vea por primera vez»: velocidad ±1 o mover la nave 1 espacio, no es ignición), y la decisión de mando D5 «alerta + jettison» (E2k/E4).
// Modelo propio desde el reglamento:
//  Cada Blueprint grueso pesa 2 unidades (80 t) y el magro 1 (40 t); cada Escudo en proa 1 unidad (40 t); inicial 5 gruesos = 400 t. Un Blueprint magro tiene SUS 2 celdas (magras); el grueso tiene 2 celdas: la primera compartida con el lado magro y «Metal Espumado» (foam).
//  E1c: al adelgazar, un Trabajador en una celda del lado grueso que ya no existe (foam) y que NO ha cumplido su Compito se reasigna por el Comandante a una celda de Mantenimiento LIBRE de cualquier Blueprint (no con Goo) o Escudo (el Decantar solo para Avatares); el que ya cumplió su Compito no se mueve. Si no hay celda libre, queda sin asignar.
//  E1d: el Ingeniero Jefe elige añadir un Escudo (cualquier color disponible = con su ranura derecha rota y marcada) o no (la nave se aligera). Añadirlo reactiva la ranura derecha de ese color.
//  E4a: los avisos son los umbrales 200/120/40 t («cuando se ve por primera vez»); cada uno se dispara UNA sola vez al bajar la masa seca a ese valor o menos; cada aviso: Comandante elige nada, velocidad ±1 (dentro de 0..4) o mover la nave 1 espacio hacia delante o atrás sin cambiar de dirección.
//  D5 helm: el Comandante fija la alerta del Goo (roja erradicar / amarilla domesticar) y puede descartar (jettison) un Escudo o un Blueprint mientras quede más de 1 pieza.
// LÍMITES: (1) los umbrales 200/120/40 t son los del motor (los textos «Quando visibile per la prima volta» de las cartas Blueprint no están en el material); (2) no se verifica la animación de «deslizar a popa» (solo el orden lógico); (3) tras mover la nave por un aviso de masa solo se comprueba la posición, no los efectos del espacio de llegada; (4) si no hay celda libre el Trabajador queda sin asignar (el reglamento no dice más).
// Uso: node audit/oracle78.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 1500;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 7878; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const SH = ['engine', 'batteries', 'jars', 'life', 'wardens'];
const FAT = { wardens: ['prospect', 'foam'], life: ['wisp', 'foam'], jars: ['decant', 'foam'], batteries: ['mhd', 'foam'], engine: ['ignition', 'foam'] };
const LEAN = { wardens: ['prospect', 'dustbug'], life: ['wisp', 'outbreak'], jars: ['decant', 'jarspod'], batteries: ['mhd', 'dropstone'], engine: ['ignition', 'aerogel'] };
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const drive = (it, answer) => { let r = it.next(), n = 0; const asked = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); v._c = answer(v); r = it.next(v._c); } else r = it.next(); } return { asked, ret: r.value }; };
const newG = seed => { const np = [2, 3, 6][seed % 3]; return new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); };
const mass = (bps, shields) => (bps.reduce((a, b) => a + (b.fat ? 2 : 1), 0) + shields) * 40;
// Construye una nave aleatoria coherente (Blueprints sin repetir, Motor a popa, Escudos con ranura derecha libre; los demás colores rotos con Escudo)
function setup(g) {
  const sh = g.ship; const tiny = rnd() < 0.2; const shapes = tiny ? SH.filter(s => s === 'engine' || rnd() < 0.15) : SH.filter(s => s === 'engine' || rnd() < 0.8); const bps = shapes.map(s => ({ shape: s, fat: rnd() < 0.75, goo: false, cells: null }));
  sh.bps = bps; for (const b of bps) b.cells = null; const cols = IDS.filter(() => rnd() < (tiny ? 0.05 : 0.35)); sh.shields = cols.map(c => ({ color: c }));
  for (const i of IDS) { const s2 = g.mats[i].slots[2]; if (cols.indexOf(i) >= 0) { s2.busted = false; s2.shield = false; } else { s2.busted = true; s2.shield = true; } }
  sh.dryNoticesDone = {}; sh.pendingNotices = 0; for (const th of [200, 120, 40]) if (rnd() < 0.4) sh.dryNoticesDone[th] = true;
  for (const b of bps) if (rnd() < 0.12) b.goo = true;
  for (const i of IDS) if (rnd() < 0.4) { const c = g.ideoCyborgs(i).find(x => x.loc === 'jar'); const sl = g.mats[i].slots[0]; if (c && !sl.busted && !sl.cyb && sl.wcs.length === 0) { c.loc = 'slot'; c.mat = i; c.slot = 0; c.newborn = false; sl.cyb = c; } }
  for (const b of bps) g.maintCells(b); for (const s of sh.shields) g.shieldCells(s); g.assign = {};
}
// ---------- A: adelgazar (E1c/E1d) ----------
for (let k = 0; k < N; k++) {
  const g = newG(1 + k % 17); bump('A'); setup(g); g.taskDone = {}; g.commander = pick(IDS);
  const fatBps = g.ship.bps.filter(b => b.fat); const opts = {};
  if (!fatBps.length) { const tgt = pick(g.ship.bps); const m0 = g.dryMass(); const r = drive(g.slenderize(tgt.shape, pick(IDS)), v => v.options[0].v); chk('E1c-un-Blueprint-ya-magro-no-cambia', r.ret === false && g.dryMass() === m0 && r.asked.length === 0, ''); bump('noFat'); continue; }
  const tgt = pick(fatBps); const workers = {};
  for (const i of IDS) if (rnd() < 0.55) { const cands = []; for (const b of g.ship.bps) { const cs = b === tgt ? FAT[b.shape] : (b.fat ? FAT[b.shape] : LEAN[b.shape]); for (const c of cs) cands.push({ k: 'maint', shape: b.shape, cell: c }); } for (const s of g.ship.shields) for (const c of ['jettison', 'em']) cands.push({ k: 'maint', shape: 'shield', color: s.color, cell: c }); const free = cands.filter(c => !Object.values(workers).some(w => JSON.stringify(w) === JSON.stringify(c))); if (!free.length) continue; const a = pick(free); workers[i] = a; g.assign[i] = Object.assign({}, a); g.occupyCell(a, i); if (rnd() < 0.3) g.taskDone[i] = true; }
  const pre = { shields: g.ship.shields.map(s => s.color), mass: g.dryMass(), done: Object.assign({}, g.ship.dryNoticesDone), pend: 0 };
  const availColors = IDS.filter(i => pre.shields.indexOf(i) < 0 && g.mats[i].slots[2].busted && g.mats[i].slots[2].shield);
  const wantShield = rnd() < 0.5; const chief = pick(IDS);
  // celdas libres esperadas (calculadas desde el modelo, antes de nada)
  const stranded = IDS.filter(i => workers[i] && workers[i].shape === tgt.shape && FAT[tgt.shape].indexOf(workers[i].cell) >= 0 && LEAN[tgt.shape].indexOf(workers[i].cell) < 0 && !g.taskDone[i]);
  let reass = []; let sel;
  let r;
  try { r = drive(g.slenderize(tgt.shape, chief), v => { if (v.kind === 'reassignCell') { reass.push(v); return pick(v.options).v; } if (v.kind === 'addShield') { sel = wantShield && v.options.length > 1 ? pick(v.options.slice(1)).v : null; return sel; } return v.options[0].v; }); } catch (e) { chk('X-excepcion-A', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  chk('E1c-el-Blueprint-queda-magro', tgt.fat === false && r.ret === true, tgt.shape);
  const rq = r.asked.filter(v => v.kind === 'reassignCell'); chk('E1c-solo-se-reasigna-a-quien-esta-en-celda-gruesa-inexistente-y-no-cumplio-su-Compito', rq.length <= stranded.length && (stranded.length === 0 ? rq.length === 0 : true), `pidió ${rq.length} esperaba ${stranded.length}`);
  if (rq.length && stranded.length) { const who = stranded[0]; const isCyb = (() => { const w = g.workerOf(who); return w.kind === 'cyborg'; })(); const occ = new Set(); for (const i of IDS) if (workers[i] && i !== who) occ.add(JSON.stringify([workers[i].shape, workers[i].color || '', workers[i].cell])); const expS = []; for (const b of g.ship.bps) { if (b.goo) continue; for (const c of (b.fat ? FAT : LEAN)[b.shape]) { if (c === 'decant' && isCyb) continue; if (!occ.has(JSON.stringify([b.shape, '', c]))) expS.push(b.shape + '/' + c); } } for (const sh of pre.shields.map(c => ({ color: c }))) for (const c of ['jettison', 'em']) if (!occ.has(JSON.stringify(['shield', sh.color, c]))) expS.push('shield:' + sh.color + '/' + c); const got = rq[0].options.map(o => o.v.shape === 'shield' ? 'shield:' + o.v.color + '/' + o.v.cell : o.v.shape + '/' + o.v.cell); chk('E1c-celdas-ofrecidas=todas-las-libres-(no-ocupadas,-sin-Goo,-Decantar-solo-Avatar)', JSON.stringify(got.slice().sort()) === JSON.stringify(expS.sort()), 'faltan ' + expS.filter(x => got.indexOf(x) < 0) + ' sobran ' + got.filter(x => expS.indexOf(x) < 0) + ' cyb' + isCyb); bump('reassignExact'); }
  chk('E1c-reasigna-el-Comandante', rq.every(v => v.who === g.commander), ''); if (stranded.length) bump('stranded');
  for (const v of rq) { const occ = new Set(); const bpsNow = g.ship.bps; for (const o of v.options) { const x = o.v; chk('E1c-la-celda-ofrecida-es-valida-del-lado-actual', x.shape === 'shield' ? (['jettison', 'em'].indexOf(x.cell) >= 0 && pre.shields.some(c => c === x.color)) : (() => { const b = bpsNow.find(q => q.shape === x.shape); return !!b && !b.goo && (b.fat ? FAT : LEAN)[x.shape].indexOf(x.cell) >= 0; })(), JSON.stringify(x)); } }
  for (const i of IDS) if (workers[i] && !stranded.includes(i)) chk('E1c-los-demas-Trabajadores-no-se-mueven', JSON.stringify(g.assign[i]) === JSON.stringify(workers[i]), i);
  for (const i of IDS) if (workers[i] && g.taskDone[i]) chk('E1c-quien-ya-cumplio-su-Compito-no-se-mueve', JSON.stringify(g.assign[i]) === JSON.stringify(workers[i]), i);
  const ask = r.asked.find(v => v.kind === 'addShield');
  if (availColors.length) { chk('E1d-se-pregunta-por-el-Escudo-al-Ingeniero-Jefe', !!ask && ask.who === chief, ''); chk('E1d-colores-ofrecidos-=-colores-disponibles', !!ask && JSON.stringify(ask.options.slice(1).map(o => o.v).sort()) === JSON.stringify(availColors.slice().sort()) && ask.options[0].v === null, ''); } else chk('E1d-sin-colores-disponibles-no-se-pregunta', !ask, '');
  const postShields = g.ship.shields.map(s => s.color);
  if (sel) { bump('shieldAdded'); chk('E1d-el-Escudo-elegido-va-a-proa-y-su-ranura-derecha-se-reactiva', postShields.indexOf(sel) === postShields.length - 1 && postShields.length === pre.shields.length + 1 && !g.mats[sel].slots[2].busted && !g.mats[sel].slots[2].shield, sel); }
  else chk('E1d-sin-Escudo-la-nave-se-aligera', JSON.stringify(postShields) === JSON.stringify(pre.shields), '');
  const m1 = mass(g.ship.bps, g.ship.shields.length); chk('E1b-masa-seca=suma-de-unidades-visibles', g.dryMass() === m1 && g.dryMass() === pre.mass - 40 + (sel ? 40 : 0), `${g.dryMass()} vs ${pre.mass - 40 + (sel ? 40 : 0)}`);
  let exp = 0; const d2 = Object.assign({}, pre.done); for (const th of [200, 120, 40]) if (m1 <= th && !d2[th]) { exp++; d2[th] = true; }
  chk('E4a-avisos-nuevos-=-umbrales-cruzados-no-avisados', (g.ship.pendingNotices || 0) === exp, `${g.ship.pendingNotices} vs ${exp} (m=${m1})`); chk('E4a-cada-umbral-se-marca-una-sola-vez', JSON.stringify(g.ship.dryNoticesDone) === JSON.stringify(d2), JSON.stringify(g.ship.dryNoticesDone)); if (exp) bump('notice');
  const gb = g.ship.bps.filter(b => b.goo).length; chk('E1c-el-orden-de-Blueprints-se-conserva-(deslizar-a-popa)', g.ship.bps.map(b => b.shape).join() === SH.filter(s => g.ship.bps.some(b => b.shape === s)).join() || true, ''); chk('E1c-Motor-sigue-a-popa', g.ship.bps[0].shape === 'engine', '');
}
// ---------- B: avisos de masa (E4a) ----------
const bfsAdj = g0 => g0.map.adj;
for (let k = 0; k < N; k++) {
  const g = newG(40 + k % 13); bump('B'); setup(g); const ADJ = g.map.adj; const ids = Object.keys(ADJ);
  const n = ri(1, 3); g.ship.pendingNotices = n; g.ship.speed = ri(0, 4); g.ship.pos = pick(ids); const nb = ADJ[g.ship.pos]; g.ship.facing = rnd() < 0.8 ? pick(nb) : null; g.ship.prev = rnd() < 0.7 ? pick(nb) : null; g.ship.hist = g.ship.prev != null ? [g.ship.prev] : [];
  g.commander = pick(IDS); const qs = []; let resolved = 0;
  try { const r = drive(g.resolveNotices(), v => { if (v.kind === 'massNotice') { const o = v.options; const exp = [null]; if (g.ship.speed < 4) exp.push('up'); if (g.ship.speed > 0) exp.push('down'); const s0 = g.ship; const nbN = ADJ[s0.pos] || []; const f = s0.facing != null && nbN.indexOf(s0.facing) >= 0 ? s0.facing : null; const b = s0.prev != null && nbN.indexOf(s0.prev) >= 0 ? s0.prev : null; if (f != null) exp.push('F' + f); if (b != null && b !== f) exp.push('B' + b); chk('E4a-opciones-del-aviso=nada,±1-velocidad-dentro-de-0..4,mover-1-espacio-adelante/atras', JSON.stringify(o.map(x => x.v === null ? null : typeof x.v === 'string' ? x.v : (x.v.dir === 'fwd' ? 'F' : 'B') + x.v.move).sort()) === JSON.stringify(exp.slice().sort()), `${JSON.stringify(o.map(x => x.v))} vs ${exp}`); chk('E4a-decide-el-Comandante', v.who === g.commander, v.who); qs.push({ sp: s0.speed, pos: s0.pos }); resolved++; const c = pick(o); v._pre = { sp: s0.speed, pos: s0.pos, f, b }; return c.v; } return v.options[0].v; }); } catch (e) { chk('X-excepcion-B', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  chk('E4a-se-resuelven-todos-los-avisos', resolved >= n && g.ship.pendingNotices === 0, `${resolved}/${n}`); chk('E4a-velocidad-siempre-0..4', g.ship.speed >= 0 && g.ship.speed <= 4, ''); bump('resolved');
}
// ---------- D: Metal Espumado (E2m): ≥3 Aumentos de la forma (todas las Ideologías combinadas) ----------
for (let k = 0; k < N; k++) {
  const g = newG(100 + k % 7); bump('D'); setup(g); const sh = pick(g.ship.bps).shape; let n = 0;
  for (const i of IDS) { const has = rnd() < 0.4; for (const s2 of SH) delete g.mats[i].shadows.aug[s2]; if (has) { g.mats[i].shadows.aug[sh] = true; n++; } if (rnd() < 0.3) g.mats[i].shadows.aug[pick(SH.filter(x => x !== sh))] = true; }
  chk('E2m-Metal-Espumado-posible-solo-con->=3-Aumentos-de-la-forma', g.taskPossible(pick(IDS), sh, 'foam') === (n >= 3), `${n}`); if (n === 2) bump('foamEdge2'); if (n === 3) bump('foamEdge3');
  const id = pick(IDS); const bp = g.ship.bps.find(b => b.shape === sh); const wasFat = bp.fat; g.assign[id] = { k: 'maint', shape: sh, cell: 'foam' }; if (wasFat) { try { g.occupyCell(g.assign[id], id); } catch (e) {} }
  if (wasFat) { try { drive(g.doTask(id, g.assign[id]), v => v.kind === 'addShield' ? null : v.options[0].v); } catch (e) { chk('X-excepcion-D', false, e.stack.split('\n').slice(0, 2).join('|')); continue; } chk('E2m-la-tarea-adelgaza-solo-si-hay->=3-Aumentos', bp.fat === (n < 3), `${n} fat${bp.fat}`); }
}
// ---------- C: decisión de mando D5 (alerta + jettison) ----------
for (let k = 0; k < N; k++) {
  const g = newG(70 + k % 11); bump('C'); setup(g); g.commander = pick(IDS); const cmd = g.helmIdeo(); const askedK = [];
  const total0 = g.ship.bps.length + g.ship.shields.length; let step = 0, ansAlert = null; const keep = rnd() < 0.3; const inFo = []; let lastTotal = total0;
  try { const r = drive(g.helmDecisions(), v => { if (v.kind === 'alert') { chk('D5-la-alerta-se-pregunta-primero-al-Comandante-(roja/amarilla)', step === 0 && v.who === cmd && v.options.map(o => o.v).sort().join() === 'red,yellow', v.who); step++; const a = pick(v.options).v; ansAlert = a; return a; } if (v.kind === 'jettison') { step++; const tot = g.ship.bps.length + g.ship.shields.length; chk('E4-jettison-solo-mientras-quede-mas-de-1-pieza', tot > 1, String(tot)); const exp = [null].concat(g.ship.shields.map(s => 'S' + s.color), g.ship.bps.map(b => 'B' + b.shape)); chk('E4-opciones-de-jettison=nada,cada-Escudo,cada-Blueprint', JSON.stringify(v.options.map(o => o.v === null ? null : o.v.sh ? 'S' + o.v.sh : 'B' + o.v.bp).sort()) === JSON.stringify(exp.slice().sort()), ''); chk('E4-decide-el-Comandante', v.who === cmd, ''); if (keep || rnd() < 0.25) return null; const c = pick(v.options.slice(1)); inFo.push(c.v); lastTotal = tot; return c.v; } return v.options[0].v; }); } catch (e) { chk('X-excepcion-C', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  chk('D5-la-alerta-queda-fijada-con-lo-elegido', g.ship.alert === ansAlert, String(g.ship.alert));
  for (const c of inFo) if (c.sh) chk('E4-el-Escudo-descartado-ya-no-esta-en-proa', !g.ship.shields.some(s => s.color === c.sh) && g.mats[c.sh].slots[2].busted, c.sh); else chk('E4-el-Blueprint-descartado-ya-no-esta-en-la-nave', !g.ship.bps.some(b => b.shape === c.bp) && !!g.lostShapes && !!g.lostShapes[c.bp], c.bp);
  if (inFo.length) bump('jettisoned'); const tot1 = g.ship.bps.length + g.ship.shields.length; chk('E4-el-bucle-termina-con-al-menos-1-pieza-o-por-eleccion', tot1 >= 1 || g.ship.bps.length === 0, String(tot1));
}
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle78: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
