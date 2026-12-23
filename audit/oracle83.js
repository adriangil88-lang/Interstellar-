// ORÁCULO 83 de Interstellar — E2 CELDAS DE MANTENIMIENTO Y SUS TAREAS (Fase D4): qué celdas tiene cada Blueprint (grueso/magro), coste en baterías, requisitos y efecto de cada tarea. Modelo propio desde el reglamento (E2a–m, H2a, B6b, B14c):
//   Celdas (E1/E2): Guardianes grueso = Prospección + Metal Espumado; magro = Prospección + Dustbug. Baterías: grueso = MHD + Espumado; magro = MHD + Dropstone. Ricept.: grueso = Decantar + Espumado; magro = Decantar + Pod. Soporte Vital: grueso = Ultraligero(Wisp) + Espumado; magro = Wisp + Brote de Goo. Motor: grueso = Ignición + Espumado; magro = Ignición + Aerogel. Escudos: solo Expulsión + Escudo EM.
//   Coste (bajar las Baterías; H2a: no se puede si la carga quedaría por debajo de 1): Prospección 2 grueso / 0 magro · Dustbug 1 · Wisp 3 grueso / 1 magro · Decantar 2 grueso / 1 magro · Ignición 2 grueso / 1 magro · Escudo EM 4. MHD recarga: sin coste, pone la carga a 6, y en grueso exige el motor encendido. Pod: 2 de combustible sin cambiar la velocidad. Dropstone: motor encendido, órbita, Ricitos de Oro, 1 de combustible. Aerogel: +1 combustible en órbita de gigante gaseoso (I3a: con Goo domesticado). Espumado: ≥3 Aumentos de esa forma (todas las ideologías).
//   Prospección: reclama 1 Nugget de la proa y la pone en TU plancha. Wisp: coloca un Ultraligero (la sonda) en la posición de Exodus. Brote (Life magro): un brote de Goo en un Blueprint a tu elección (no con Goo ya presente ni domesticado). Decantar (SOLO Avatar): despierta un embrión de tu color como Huérfano de Edad 1 en tu plancha, sin poder asignarse; solo en una ranura libre o con Workcells sin fichas (B6b). Escudo EM: +1 a todas las tiradas de riesgo de plasma este Dozyear, acumulable.
//   Predicado de D1 `taskPossible` debe coincidir con lo que realmente ocurre al resolver la tarea (si no, la IA asignaría tareas imposibles).
// LÍMITES: (1) DISCREPANCIA SIN RESOLVER: la carta impresa de Guardianes magro que ilustra el reglamento (p.16) dice «Prospecting: Batteries minus 1» y «Dustbug: Batteries minus 2», pero el TEXTO de E2a/E2b dice 0 pasos (magro) y 1 paso. El motor sigue el TEXTO; este oráculo también. Pendiente de decisión del usuario.
//   (2) La colocación concreta del Dustbug (4 espacios), el Pod, el Dropstone y el Espumado se verifican en los oráculos 58/75/78; aquí solo requisitos y costes; (3) una Workcell con cúpula de radio tampoco se elimina para hacer sitio (el motor trata la cúpula como ficha) — no se usan cúpulas aquí; (4) la ignición (opciones de velocidad, Doble Delta-V, Estrés) la cubre el 55.
// Uso: node audit/oracle83.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 3000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 8383; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const SH = ['engine', 'jars', 'batteries', 'wardens', 'life'];
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const drive = (it, answer) => { let r = it.next(), n = 0; const asked = [], ann = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); v._c = answer(v); r = it.next(v._c); } else { if (v && v.t === 'announce') ann.push(v.text); r = it.next(); } } return { asked, ann, ret: r.value }; };
const newG = seed => { const np = [2, 3, 6][seed % 3]; return new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); };
// ---- modelo de celdas (independiente) ----
const CELL = { wardens: { fat: ['prospect', 'foam'], skinny: ['prospect', 'dustbug'] }, batteries: { fat: ['mhd', 'foam'], skinny: ['mhd', 'dropstone'] }, jars: { fat: ['decant', 'foam'], skinny: ['decant', 'jarspod'] }, life: { fat: ['wisp', 'foam'], skinny: ['wisp', 'outbreak'] }, engine: { fat: ['ignition', 'foam'], skinny: ['ignition', 'aerogel'] } };
const COSTM = (t, fat) => ({ prospect: fat ? 2 : 0, dustbug: 1, wisp: fat ? 3 : 1, decant: fat ? 2 : 1, ignition: fat ? 2 : 1, em: 4 })[t] || 0;
function world(seed) {
  const g = newG(seed); const sh = g.ship; g.over = null; g.assign = {}; sh.batteriesFull = false;
  for (const b of sh.bps) b.fat = rnd() < 0.5; sh.charge = ri(1, 6); sh.fuel = ri(0, 6); sh.speed = ri(0, 4); sh.ignitedNow = rnd() < 0.5; sh.emShields = ri(0, 2);
  const stars = g.map.nodes.filter(n => n.type === 'star').map(n => n.id); sh.orbitStar = rnd() < 0.6 ? pick(stars) : null; sh.orbitD4 = sh.orbitStar != null && rnd() < 0.8; g.terra = {};
  for (const i of IDS) { g.mats[i].shadows.aug = {}; g.mats[i].shadows.goo = {}; for (const s of SH) if (rnd() < 0.35) g.mats[i].shadows.aug[s] = true; }
  for (const s of SH) { const r = rnd(); const bp = sh.bps.find(b => b.shape === s); if (bp) bp.goo = false; g.goo[s] = { state: 'pile' }; if (r < 0.2 && bp) { bp.goo = true; g.goo[s] = { state: 'blueprint' }; g.goos.push({ shape: s, born: 1 }); } else if (r < 0.4) { const o = pick(IDS); g.goo[s] = { state: 'domesticated', owner: o }; g.mats[o].shadows.goo[s] = true; } }
  for (const i of IDS) if (rnd() < 0.5) { const c = g.ideoCyborgs(i).find(x => x.loc === 'jar'); const sl = g.mats[i].slots[0]; if (c && !sl.busted && !sl.cyb) { c.loc = 'slot'; c.mat = i; c.slot = 0; c.newborn = false; c.age = ri(1, 7); sl.cyb = c; } }
  for (const i of IDS) for (let sl = 1; sl < 3; sl++) { const S = g.mats[i].slots[sl]; if (S.cyb || S.busted) continue; if (rnd() < 0.15) { S.busted = true; continue; } if (rnd() < 0.4) { const n = ri(1, 2); for (let q = 0; q < n && S.wcs.length < 2; q++) { const c = g.decks[pick(SH)].shift(); if (c) { g.placeWorkcell(c, i, sl); if (rnd() < 0.3) c.tokens = [{ k: 't' }]; } } } }
  sh.shields = []; if (rnd() < 0.6) { const cols = IDS.slice().sort(() => rnd() - 0.5).slice(0, ri(1, 2)); for (const c of cols) sh.shields.push({ color: c }); }
  if (seed % 5 === 0) for (const b of sh.bps) if (rnd() < 0.7) { b.goo = true; g.goo[b.shape] = { state: 'blueprint' }; if (!g.goos.some(x => x.shape === b.shape)) g.goos.push({ shape: b.shape, born: 1 }); }
  const all = [].concat(g.cosmos, sh.bow, ...IDS.map(i => g.mats[i].shadows.nuggets)); g.cosmos.length = 0; sh.bow.length = 0; for (const i of IDS) g.mats[i].shadows.nuggets.length = 0; const nb = ri(0, 3); all.forEach((n, ix) => { if (ix < nb) sh.bow.push(n); else g.cosmos.push(n); });
  return g;
}
const hasGG = (g, st) => g.hasGasGiant(st), hasGold = (g, st) => g.hasGoldilocks(st);
for (let k = 0; k < N; k++) {
  const g = world(1 + k % 29); const sh = g.ship; bump('T');
  // ---- A: celdas de cada Blueprint ----
  if (k % 7 === 0) for (const b of sh.bps) { const cells = g.maintCells(b).map(c => c.id); chk('E1-E2-celdas-de-' + b.shape + (b.fat ? '-grueso' : '-magro'), JSON.stringify(cells) === JSON.stringify(CELL[b.shape][b.fat ? 'fat' : 'skinny']), cells.join()); }
  if (k % 11 === 0 && sh.shields.length) { const cells = g.shieldCells(sh.shields[0]).map(c => c.id).sort(); chk('E2k-l-Escudos-solo-Expulsion-y-Escudo-EM', JSON.stringify(cells) === JSON.stringify(['em', 'jettison']), cells.join()); }
  // ---- B: resolver una tarea cualquiera ----
  const bps = sh.bps; const bp = pick(bps); const isShield = false; const cellId = pick(CELL[bp.shape][bp.fat ? 'fat' : 'skinny']); const task = cellId; const id = pick(IDS);
  if (k % 5 === 0) for (let sl = 0; sl < 3; sl++) { const S = g.mats[id].slots[sl]; if (S.busted || S.cyb) continue; if (!S.wcs.length) { const c = g.decks[pick(SH)].shift(); if (c) g.placeWorkcell(c, id, sl); } for (const x of S.wcs) x.tokens = [{ k: 't' }]; bump('T_blockedSlots'); }
  const w = g.workerOf(id); const cyb = w.kind === 'cyborg';
  // stubs de los efectos que cubren otros oráculos
  const rec = { dust: 0, pod: 0, drop: 0, foam: 0, zep: 0 };
  g.moveDustbug = function* () { rec.dust++; }; g.jarsPod = function* () { rec.pod++; }; g.addDrop = function* () { rec.drop++; }; g.slenderize = function* () { rec.foam++; }; g.deployZeppelins = function* () { rec.zep++; return false; };
  const ch0 = sh.charge, fu0 = sh.fuel, ig0 = sh.ignitedNow, em0 = sh.emShields, nbow = sh.bow.length, nug0 = g.mats[id].shadows.nuggets.length, wisps0 = g.wisps.length; const emb = g.ideoCyborgs(id).filter(c => c.loc === 'jar');
  const goo0 = sh.bps.filter(b => b.goo).length, goosN0 = g.goos.length;
  const st = sh.orbitStar; const fat = bp.fat; const cost = COSTM(task, fat);
  const dis = n => sh.charge - n >= 1;
  const slotOk = g.mats[id].slots.some(s => !s.busted && !s.cyb && s.wcs.every(x => !(x.tokens && x.tokens.length)));
  let want = true, why = '';
  switch (task) {
    case 'prospect': want = nbow > 0 && dis(cost); break;
    case 'dustbug': want = dis(cost); break;
    case 'wisp': want = dis(cost); break;
    case 'decant': want = !cyb && emb.length > 0 && !!sh.bps.find(b => b.shape === 'jars') && slotOk && dis(cost); break;
    case 'outbreak': want = sh.bps.some(b => !b.goo && g.goo[b.shape].state !== 'domesticated'); break;
    case 'mhd': want = !(fat && !ig0); break;
    case 'aerogel': want = !!(sh.orbitD4 && st != null && hasGG(g, st) && SH.some(s => g.goo[s].state === 'domesticated')); break;
    case 'ignition': want = fu0 >= 1 && dis(cost); break;
    case 'jarspod': want = fu0 >= 2; break;
    case 'foam': want = IDS.filter(i => g.mats[i].shadows.aug[bp.shape]).length >= 3; break;
    case 'dropstone': want = !!(sh.orbitD4 && st != null && hasGold(g, st) && ig0 && fu0 >= 1 && ((g.terra && g.terra[st]) || 0) < 2); break;
  }
  const poss = g.taskPossible(id, bp.shape, task);
  chk('D1-taskPossible-coincide-con-el-modelo:' + task, poss === want, `${task} fat${fat} want${want} poss${poss} ch${ch0} fu${fu0} ig${ig0}`);
  let r; try { r = drive(g.doTask(id, { k: 'maint', shape: bp.shape, cell: task }), v => v.options[0].v); } catch (e) { chk('X-excepcion', false, task + ' ' + e.stack.split('\n').slice(0, 3).join('|')); continue; }
  const failed = r.ann.some(t => /no se puede completar/.test(t));
  chk('E2-la-tarea-se-resuelve-segun-sus-requisitos:' + task, failed === !want, `${task} fat${fat} want${want} failed${failed} ch${ch0} fu${fu0} ig${ig0} cyb${cyb} slotOk${slotOk}`);
  bump('T_' + task + (want ? '_ok' : '_no'));
  if (!want) { chk('E2-tarea-imposible:-no-cambia-baterias,-combustible-ni-fichas:' + task, sh.charge === ch0 && sh.fuel === fu0 && sh.bow.length === nbow && g.mats[id].shadows.nuggets.length === nug0 && g.wisps.length === wisps0 && sh.emShields === em0 && !rec.dust && !rec.pod && !rec.drop && !rec.foam && emb.every(c => c.loc === 'jar'), `${task}`); continue; }
  // efectos de las que se cumplen
  const dec = ch0 - sh.charge;
  switch (task) {
    case 'prospect': chk('E2a-Prospeccion:-coste-y-1-Nugget-de-la-proa-a-TU-plancha', sh.bow.length === nbow - 1 && g.mats[id].shadows.nuggets.length === nug0 + 1 && dec === cost, `${dec} ${cost}`); break;
    case 'dustbug': chk('E2b-Dustbug:-coste-1-y-se-coloca', dec === 1 && rec.dust === 1, `${dec}`); break;
    case 'wisp': chk('E2c-Ultraligero:-coste-3/1-y-sonda-en-la-posicion-de-Exodus', dec === cost && g.wisps.length === wisps0 + 1 && g.wisps[g.wisps.length - 1].ideo === id && g.wisps[g.wisps.length - 1].pos === sh.pos, `${dec} ${cost}`); break;
    case 'decant': { const woke = emb.filter(c => c.loc === 'slot'); chk('E2e-Decantar:-coste,-1-embrion-de-tu-color-Huerfano-Edad-1-sin-poder-asignarse', dec === cost && woke.length === 1 && woke[0].age === 1 && woke[0].newborn === true && woke[0].orphan === true && woke[0].mat === id && g.mats[id].slots[woke[0].slot].cyb === woke[0], `dec${dec} cost${cost} woke${woke.length} ${woke[0] && JSON.stringify([woke[0].age, woke[0].newborn, woke[0].orphan])}`); break; }
    case 'outbreak': { const nowGoo = sh.bps.filter(b => b.goo).length; chk('E2d-Brote:-aparece-exactamente-1-Goo-nuevo-en-un-Blueprint-sin-Goo-ni-domesticado', nowGoo === goo0 + 1 && g.goos.length === goosN0 + 1, `${goo0}->${nowGoo}`); break; }
    case 'mhd': chk('E2g-MHD:-carga-a-6-sin-coste', sh.charge === 6, `${sh.charge}`); break;
    case 'aerogel': chk('E2j-Aerogel:-+1-combustible-(tope-del-track)', sh.fuel === Math.min(fu0 + 1, IS.FUEL_TRACK.length - 1), `${fu0}->${sh.fuel}`); break;
    case 'jarspod': chk('E2f-Pod:-gasta-2-de-combustible-y-lanza-el-pod', sh.fuel === fu0 - 2 && rec.pod === 1, ''); break;
    case 'foam': chk('E2m-Espumado:-snellimento', rec.foam === 1, ''); break;
    case 'dropstone': chk('E2h-Dropstone:-1-combustible-y-1-gota', sh.fuel === fu0 - 1 && rec.drop === 1, ''); break;
    case 'ignition': chk('E2i-Ignicion:-coste-y-1-de-combustible-al-menos', dec === cost && sh.fuel <= fu0 - 1 && sh.ignitedNow === true, `${dec} ${cost} ${fu0}->${sh.fuel}`); break;
  }
  // ---- C: Escudo EM (cumulativo) y expulsion ----
  if (k % 3 === 0 && sh.shields.length) { const col = sh.shields[0].color; const ch1 = sh.charge, em1 = sh.emShields; const can = ch1 - 4 >= 1; const pe = g.taskPossible(id, 'shield', 'em'); const r2 = drive(g.doTask(id, { k: 'maint', shape: 'shield', color: col, cell: 'em' }), v => v.options ? v.options[0].v : undefined); const f2 = r2.ann.some(t => /no se puede completar/.test(t)); chk('E2l-Escudo-EM:-baterias-menos-4-y-+1-acumulativo', f2 === !can && (can ? sh.charge === ch1 - 4 && sh.emShields === em1 + 1 : sh.charge === ch1 && sh.emShields === em1), `${ch1} ${em1}->${sh.emShields}`); chk('E2l-taskPossible-em', pe === can, ''); bump(can ? 'C_em_ok' : 'C_em_no'); }
}
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle83: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
