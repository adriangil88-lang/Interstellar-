// ORÁCULO 75 de Interstellar — I4 LANZAMIENTO DE POD RELATIVISTA y aterrizaje (Pod Workcells ISJ08/ISL07/ISW03, Pod de Jars E2f), Tirada de Riesgo Plasma del Pod (H6f, fila 1) y de semilla (I4e), muertes del personal en sbarco (H6d/e).
// Modelo propio desde el reglamento (I4, I4c–e, H6d–g, E2f, tabla de Plasma de la p.24):
//  I4: 1 o 2 Cyborgs/embriones voluntarios (dormidos o despiertos, cualquier edad); si se puede, al menos una hembra o Posthumano. Estrella destino a ≤4 espacios por delante (sin dar la vuelta); el lanzamiento revela sus fragmentos (exploración); planeta DESHABITADO a elegir.
//  I4c: Vela de microondas: baterías −(1 + velocidad); Freno de empuje/Eddy: motor encendido. Los voluntarios de OTRA Ideología deben aceptar.
//  I4d/H6f: Tirada de Plasma fila 1 (1d6 + mods, 3+ a salvo): 1 → col. 4 (Roca + Matar Dormidos), 2 → col. 5 (Matar Viejos). Solo afecta al personal en sbarco. Despierto = estaba en una ranura al lanzar; Dormido = en Jars. Viejo = edad ≥5.
//   Columnas del Plasma que matan al personal: 1 y 3 → todos los Despiertos; 2 y 4 → todos los Dormidos y, después, UN Despierto al azar (Roca); 5 → todos los Viejos; 6 → nadie. (Erosión/Rayo/Neutrones no afectan a la nave.)
//  I4e: otra tirada si la estrella tiene llamarada (fila 2: 1→c2, 2→c4, 3→c5, 4→c6, 5+ a salvo) o escombros (fila 3: 1→c1, 2→c2, 3+ a salvo).
//  Modificadores: +1 a TODAS las tiradas por Escudo EM y por burbuja de campo; Hanno (lado viejo) «+2 a TODAS las Tiradas de Riesgo de Plasma»; ISJ05 +1 solo a la tirada del Pod relativista (fila 1).
//  I4g: los supervivientes quedan «aterrizados» en el planeta y reciben Medallón de Semilla (cubierto en el oráculo 71); los muertos van a la Soylent Green Pile.
//  E2f Pod de Jars: se expulsa el Blueprint Jars (E4, causa «jettison») con todos los embriones y los Cyborgs de la ranura izquierda; misma tirada relativista y de semilla.
// LÍMITES: (1) «Hembra o Posthumano»: el Ermafrodita no cuenta; (2) el equipo puede ser de 1 solo Cyborg (tarjeta ISL07 «1 or 2»); (3) «por delante» = cualquier camino sin dar media vuelta (no se exige la orientación); (4) la ventaja +1 del Dustbug (H6g) y la doble tirada de nave fantasma no se aplican a la semilla;
//  (5) Adán/Eva (varón/hembra) en los Medallones: oráculo 71; (6) si ya no queda planeta deshabitado el Pod no se lanza pero la descarga de baterías y los voluntarios ya se han gastado/aceptado; (7) la exploración (I1) y worldInfo se sustituyen por registros sintéticos (oráculos 47/54).
// Uso: node audit/oracle75.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 1500;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 7575; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const drive = (it, answer) => { let r = it.next(), n = 0; const asked = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); v._c = answer(v); r = it.next(v._c); } else r = it.next(); } return { asked, ret: r.value }; };
const newG = seed => { const np = [2, 3, 6][seed % 3]; return new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); };
const base = newG(1); const ADJ = base.map.adj; const TYPE = {}; for (const n of base.map.nodes) TYPE[n.id] = n.type; const ALL = base.map.nodes.map(n => n.id);
// estrellas por delante: caminos de 1..4 pasos sin dar media vuelta (modelo propio)
function ahead(pos, prev, maxd) { const out = new Set(); const go = (n, p, d) => { if (d > 0 && TYPE[n] === 'star') out.add(n); if (d >= maxd) return; for (const m of ADJ[n]) if (m !== p) go(m, n, d + 1); }; for (const m of ADJ[pos]) if (m !== prev) go(m, pos, 1); return [...out].sort((a, b) => a - b); }
// ---------- columnas del Plasma (tabla de la p.24, 1..6) ----------
const COLUMN = { 1: e => ({ 1: 4, 2: 5 })[e] || null, 2: e => ({ 1: 2, 2: 4, 3: 5, 4: 6 })[e] || null, 3: e => ({ 1: 1, 2: 2 })[e] || null };
const KILL_AWAKE = c => c === 1 || c === 3, KILL_ASLEEP = c => c === 2 || c === 4, ROCK = c => c === 2 || c === 4, KILL_OLD = c => c === 5;
function setup(g) {
  g.medallionBlocked = true; g.medallions = {}; g.seedships = []; g.adamEve = []; g.assign = {}; g.soylent = []; g.marriages = []; g.needElection = null; g.log = g.log || [];
  let pos = pick(ALL); for (let t = 0; t < 30 && rnd() < 0.9 && !ahead(pos, null, 4).length; t++) pos = pick(ALL); g.ship.pos = pos; const nb = ADJ[pos]; g.ship.prev = rnd() < 0.8 ? pick(nb) : null; g.ship.speed = ri(0, 4); g.ship.charge = ri(2, 6); g.ship.ignitedNow = rnd() < 0.8;
  g.ship.emShields = rnd() < 0.2 ? ri(1, 2) : 0; g.ship.fieldBubble = rnd() < 0.1 ? 1 : 0; g.dozyearFlags = rnd() < 0.2 ? { podBonus: 1 } : {}; const hanno = rnd() < 0.2; g.wisdomActive = k => k === 'hanno' && hanno;
  // cyborgs
  for (const c of Object.values(g.cyborgs)) { c.loc = 'jar'; c.mat = null; c.slot = null; c.newborn = false; c.age = ri(1, 8); if (rnd() < 0.07) c.loc = 'dead'; }
  if (rnd() < 0.04) for (const c of Object.values(g.cyborgs)) if (c.sex === 'F' && rnd() < 0.9) c.loc = 'dead';
  if (rnd() < 0.15) { const ideo = pick(IDS); g.cyborgs.posthuman = { id: 'posthuman', ideo, name: 'Posthumano', posthuman: true, age: 0, loc: 'jar', sex: 'F', phSex: 'F', newborn: false, twin: true }; }
  for (const m of IDS) for (const s of g.mats[m].slots) { s.cyb = null; s.wcs = []; s.busted = false; }
  for (const c of Object.values(g.cyborgs)) if (c.loc === 'jar' && rnd() < 0.55) { const free = g.mats[c.ideo].slots.map((s, i) => i).filter(i => !g.mats[c.ideo].slots[i].cyb); if (free.length) { const i = pick(free); c.loc = 'slot'; c.mat = c.ideo; c.slot = i; g.mats[c.ideo].slots[i].cyb = c; } }
  for (const c of Object.values(g.cyborgs)) if (c.loc === 'dead') g.soylent.push(c.id);
  for (const i of IDS) if (rnd() < 0.5) { const w = Object.values(g.cyborgs).find(c => c.ideo === i && c.loc === 'slot' && !c.newborn); if (w) g.assign[i] = { k: 'maint', shape: 'wardens', cell: 'prospect' }; }
  const cmd = Object.values(g.cyborgs).filter(c => c.loc === 'slot'); g.commanderCyb = cmd.length && rnd() < 0.6 ? pick(cmd).id : null;
  // estrellas sintéticas y peligros
  const hz = {}; g.explored = {}; for (const n of ALL) if (TYPE[n] === 'star') { hz[n] = pick([null, null, 'flare', 'debris']); const ns = ri(0, 3); g.explored[n] = { slots: Array.from({ length: ns }, (_, si) => ({ water: 1, worlds: Array.from({ length: ri(1, 2) }, (_, wi) => ['rock', `W${n}.${si}.${wi}`]) })) }; }
  for (const n of ALL) if (TYPE[n] === 'star' && rnd() < 0.2) g.explored[n].slots.forEach((s, si) => s.worlds.forEach((w, wi) => { if (rnd() < 0.5) g.adamEve.push({ star: n, slot: si, wi, cyb: [] }); }));
  const expl = []; g.exploreStar = function* (n) { expl.push(n); }; g.worldInfo = () => ({ habitable: false, reason: 'x' }); g.isHazard = n => hz[n] || null;
  const medals = []; g.awardSeedMedals = function* (surv) { medals.push(surv.map(c => c.id)); return surv; }; g.loseBlueprint = function* (s, cause) { g.log.push('lose:' + s + ':' + cause); };
  const rolls = []; const dq = []; for (let i = 0; i < 6; i++) dq.push(ri(1, 6)); g.d6 = () => { const v = dq.shift(); rolls.push(v); return v; }; g.rand = () => rnd();
  const ld = g.landingDeaths.bind(g); const lds = []; g.landingDeaths = (col, live) => { const r = ld(col, live); lds.push({ col, live: live.map(c => c.id), dead: r.map(c => c.id), live_: live.slice(), r }); return r; };
  return { hz, expl, medals, rolls, dq0: dq.slice(), lds, hanno };
}
const answerFn = salt => v => { if (v.kind === 'volunteer') return rnd() < 0.8; let h = 2166136261 ^ salt; for (const ch of v.prompt + v.kind) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return v.options[(h >>> 0) % v.options.length].v; };
const fem = c => c.sex === 'F' || !!c.posthuman;
// ---------- núcleo: tiradas del Pod (modelo) y comprobación ----------
function checkRisk(id, g, X, party, star, ctx) {
  // ctx: asleep[id], ages (al lanzar)
  const mod = (g.ship.emShields || 0) + (g.ship.fieldBubble || 0) + (X.hanno ? 2 : 0); const rowsL = [{ row: 1 }]; const hz = X.hz[star]; if (hz) rowsL.push({ row: hz === 'flare' ? 2 : 3 });
  let alive = party.map(c => c.id); let used = 0; const exp = [];
  for (const rw of rowsL) {
    if (!alive.length) break; const d = X.dq0[used++]; const eff = d + mod + (rw.row === 1 ? (g.dozyearFlags.podBonus || 0) : 0); const col = COLUMN[rw.row](Math.min(eff, 6));
    const L = X.lds[exp.length]; chk(id + '-una-llamada-de-muertes-por-tirada', !!L, `${exp.length}`); if (!L) return;
    chk(id + '-columna-del-Plasma-segun-fila-dado-y-modificadores', (col === null && (L.col === null || L.col === undefined)) || ('C' + (col - 1)) === L.col, `${L.col} vs C${col - 1} d${d} mod${mod}`);
    chk(id + '-solo-el-personal-vivo-participa', JSON.stringify(L.live) === JSON.stringify(alive), `${L.live} vs ${alive}`);
    const det = new Set(); if (col !== null) for (const c of alive) { const asleep = ctx.asleep[c]; if (KILL_AWAKE(col) && !asleep) det.add(c); if (KILL_ASLEEP(col) && asleep) det.add(c); if (KILL_OLD(col) && ctx.age[c] >= 5) det.add(c); }
    const deadSet = new Set(L.dead); for (const c of det) chk(id + '-muertes-deterministas-de-la-columna', deadSet.has(c), c);
    const extra = L.dead.filter(c => !det.has(c));
    const eligible = alive.filter(c => !det.has(c) && !ctx.asleep[c]);
    if (col !== null && ROCK(col) && eligible.length) { chk(id + '-Roca-mata-exactamente-a-UN-Despierto-superviviente', extra.length === 1 && eligible.indexOf(extra[0]) >= 0, `${extra} de ${eligible}`); bump('rock'); } else chk(id + '-sin-Roca-no-hay-muertes-extra', extra.length === 0, `${extra}`);
    exp.push(L); alive = alive.filter(c => !deadSet.has(c)); if (col !== null) bump('col' + col); else bump('safe'); if (rw.row > 1) bump('hazardRoll');
  }
  chk(id + '-dados-consumidos', X.rolls.length === used, `${X.rolls.length} vs ${used}`);
  return alive;
}
function landedChecks(id, g, party, alive, star, wd, X, ctx) {
  for (const c of party) { const should = alive.indexOf(c.id) >= 0; chk(id + '-estado-final-del-personal', should ? (c.loc === 'landed' && c.star === star && c.world.slot === wd.slot && c.world.wi === wd.wi) : (c.loc === 'dead'), `${c.id} ${c.loc}`); chk(id + '-nadie-queda-en-la-nave', !g.mats[c.ideo].slots.some(s => s.cyb === c) && !(c.loc === 'party'), c.id); }
  const dead = party.filter(c => alive.indexOf(c.id) < 0); chk(id + '-Soylent-Green-Pile-con-los-muertos', dead.every(c => g.soylent.indexOf(c.id) >= 0), '');
  if (alive.length) { const ae = g.adamEve.filter(p => p.star === star && p.slot === wd.slot && p.wi === wd.wi && p.cyb.length); chk(id + '-Adan-y-Eva-registrados-con-sus-supervivientes', ae.length === 1 && JSON.stringify(ae[0].cyb) === JSON.stringify(alive), JSON.stringify(g.adamEve.slice(-2))); chk(id + '-Medallones-de-Semilla-a-los-supervivientes', X.medals.length === 1 && JSON.stringify(X.medals[0]) === JSON.stringify(alive), JSON.stringify(X.medals)); bump('survive'); }
  else { chk(id + '-nadie-sobrevive-no-hay-Adan-ni-medallas', X.medals.length === 0 && !g.adamEve.some(p => p.star === star && p.slot === wd.slot && p.wi === wd.wi && p.cyb.length), ''); bump('wipe'); }
}
function leaveChecks(id, g, party, snap) {
  for (const c of party) { if (snap.slotOf[c.id] != null) { chk(id + '-la-ranura-queda-vacia', g.mats[c.ideo].slots[snap.slotOf[c.id]].cyb !== c, c.id); if (snap.workerOf[c.ideo] === c.id && snap.assign[c.ideo]) chk(id + '-su-asignacion-desaparece-con-el-Cyborg', !g.assign[c.ideo], c.id); if (snap.cmdr === c.id) chk(id + '-si-era-Comandante-se-convoca-eleccion', g.commanderCyb === null && g.needElection === 'commanderDied', c.id); } }
}
function snapState(g) { const slotOf = {}, workerOf = {}; for (const c of Object.values(g.cyborgs)) if (c.loc === 'slot') slotOf[c.id] = c.slot; for (const i of IDS) { const w = Object.values(g.cyborgs).find(c => c.ideo === i && c.loc === 'slot' && !c.newborn); workerOf[i] = w ? w.id : null; } return { slotOf, workerOf, assign: JSON.parse(JSON.stringify(g.assign)), cmdr: g.commanderCyb, charge: g.ship.charge }; }
// ---------- A: Pod Workcell (podLaunch) ----------
for (let k = 0; k < N; k++) {
  const g = newG(1 + k % 9); bump('A'); const X = setup(g); X.ae0 = g.adamEve.map(p => Object.assign({}, p)); const ch = pick(IDS); const kind = pick(['ignited', 'sail', 'ignited']); const spd = g.ship.speed;
  const o = kind === 'sail' ? { discharge: 1 + spd } : { needIgnited: true }; const snap = snapState(g); const stars = ahead(g.ship.pos, g.ship.prev, 4); const asleep = {}, age = {}; for (const c of Object.values(g.cyborgs)) { asleep[c.id] = c.loc === 'jar'; age[c.id] = c.age; }
  const preCharge = g.ship.charge; const cands = Object.values(g.cyborgs).filter(c => c.loc === 'slot' || c.loc === 'jar'); const salt = ri(0, 999); const ans = answerFn(salt);
  let res; try { res = drive(g.podLaunch(ch, null, o), ans); } catch (e) { chk('X-excepcion-A', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  const A = res.asked; let qi = 0; const gate = (o.needIgnited && !g.ship.ignitedNow) || (o.discharge && !(preCharge - o.discharge >= 1)) || !stars.length || !cands.length;
  if (gate) { chk('I4c-sin-motor-baterias-estrella-o-voluntarios-no-hay-lanzamiento', A.length === 0 && g.ship.charge === preCharge && X.expl.length === 0, `${A.length}`); bump('gate' + (o.needIgnited ? 'I' : 'S')); continue; }
  const combos = []; for (let i = 0; i < cands.length; i++) { combos.push([cands[i]]); for (let j = i + 1; j < cands.length; j++) combos.push([cands[i], cands[j]]); }
  const withF = combos.filter(c => c.some(fem)); const pool = withF.length ? withF : combos; const q0 = A[qi++];
  chk('I4b-equipo-de-1-o-2-voluntarios-con-una-hembra-o-Posthumano-si-es-posible', !!q0 && q0.kind === 'podParty' && q0.who === ch && JSON.stringify(q0.options.map(x => x.v.slice().sort().join('+')).sort()) === JSON.stringify(pool.map(c => c.map(x => x.id).sort().join('+')).sort()), `${q0 && q0.options.length} vs ${pool.length}`);
  if (!q0) continue; const party = q0._c.map(i => g.cyborgs[i]); if (withF.length) bump('withF'); else bump('noF'); if (party.some(c => c.posthuman)) bump('posthuman');
  let cancelled = false; for (const c of party) { if (c.ideo === ch) continue; const q = A[qi++]; chk('I4c-los-voluntarios-de-otra-Ideologia-deben-aceptar', !!q && q.kind === 'volunteer' && q.who === c.ideo, `${q && q.kind}`); if (q && q._c === false) { cancelled = true; break; } }
  if (cancelled) { chk('I4c-si-uno-se-niega-no-hay-lanzamiento', A.length === qi && g.ship.charge === preCharge && X.expl.length === 0 && party.every(c => c.loc === (asleep[c.id] ? 'jar' : 'slot')), ''); bump('refuse'); continue; }
  chk('I4c-descarga-de-1+velocidad-de-la-vela', g.ship.charge === (o.discharge ? preCharge - o.discharge : preCharge), `${g.ship.charge} vs ${preCharge}`);
  let star; if (stars.length > 1) { const q = A[qi++]; chk('I4-estrella-destino-entre-las-de-≤4-espacios-por-delante', !!q && q.kind === 'podStar' && q.who === ch && JSON.stringify(q.options.map(x => x.v).sort((a, b) => a - b)) === JSON.stringify(stars), `${q && q.options.map(x => x.v)} vs ${stars}`); star = q && q._c; bump('multiStar'); } else star = stars[0];
  chk('I4-el-lanzamiento-explora-la-estrella', X.expl.length === 1 && X.expl[0] === star, `${X.expl} vs ${star}`);
  const worlds = []; g.explored[star].slots.forEach((s, si) => s.worlds.forEach((w, wi) => { if (!snapAE(g, star, si, wi, X)) worlds.push({ slot: si, wi }); }));
  if (!worlds.length) { chk('I4-sin-planeta-deshabitado-no-aterriza-nadie', party.every(c => c.loc === (asleep[c.id] ? 'jar' : 'slot')) && X.rolls.length === 0, ''); bump('noWorld'); continue; }
  let wd; if (worlds.length > 1) { const q = A[qi++]; chk('I4-planeta-destino-solo-entre-los-deshabitados', !!q && q.kind === 'podWorld' && q.who === ch && JSON.stringify(q.options.map(x => JSON.stringify(x.v)).sort()) === JSON.stringify(worlds.map(w => JSON.stringify(w)).sort()), `${q && q.options.length} vs ${worlds.length}`); wd = q && q._c; bump('multiWorld'); } else wd = worlds[0];
  chk('I4-sin-preguntas-de-mas', A.length === qi, `${A.length} vs ${qi}`); if (!wd) continue;
  leaveChecks('I4c', g, party, snap); const alive = checkRisk('H6f', g, X, party, star, { asleep, age }); if (!alive) continue; landedChecks('I4g', g, party, alive, star, wd, X, { asleep, age });
  bump('launch');
}
function snapAE(g, star, si, wi, X) { return X.ae0.some(p => p.star === star && p.slot === si && p.wi === wi); }
// ---------- B: Pod de Jars ----------
for (let k = 0; k < N; k++) {
  const g = newG(30 + k % 9); bump('B'); const X = setup(g); X.ae0 = g.adamEve.map(p => Object.assign({}, p)); const id = pick(IDS); const snap = snapState(g); const stars = ahead(g.ship.pos, g.ship.prev, 4); const asleep = {}, age = {}; for (const c of Object.values(g.cyborgs)) { asleep[c.id] = c.loc === 'jar'; age[c.id] = c.age; }
  const party = Object.values(g.cyborgs).filter(c => c.loc === 'jar' || (c.loc === 'slot' && c.slot === 0)); const salt = ri(0, 999); const ans = answerFn(salt);
  let res; try { res = drive(g.jarsPod(id), ans); } catch (e) { chk('X-excepcion-B', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  const A = res.asked; let qi = 0;
  if (!stars.length || !party.length) { chk('E2f-sin-estrella-o-sin-ocupantes-no-hay-Pod', A.length === 0 && !g.log.some(l => /lose/.test(l)) && X.expl.length === 0, ''); bump('gateB'); continue; }
  let star; if (stars.length > 1) { const q = A[qi++]; chk('E2f-estrella-destino-del-Pod-de-Jars', !!q && q.kind === 'podStar' && q.who === id && JSON.stringify(q.options.map(x => x.v).sort((a, b) => a - b)) === JSON.stringify(stars), ''); star = q && q._c; } else star = stars[0];
  chk('E2f-explora-la-estrella', X.expl.length === 1 && X.expl[0] === star, '');
  const worlds = []; g.explored[star].slots.forEach((s, si) => s.worlds.forEach((w, wi) => { if (!snapAE(g, star, si, wi, X)) worlds.push({ slot: si, wi }); }));
  if (!worlds.length) { chk('E2f-sin-planeta-deshabitado-no-se-expulsa', !g.log.some(l => /lose/.test(l)) && party.every(c => c.loc === (asleep[c.id] ? 'jar' : 'slot')), ''); bump('noWorldB'); continue; }
  let wd; if (worlds.length > 1) { const q = A[qi++]; chk('E2f-planeta-destino-entre-los-deshabitados', !!q && q.kind === 'podWorld' && JSON.stringify(q.options.map(x => JSON.stringify(x.v)).sort()) === JSON.stringify(worlds.map(w => JSON.stringify(w)).sort()), ''); wd = q && q._c; } else wd = worlds[0];
  chk('E2f-sin-preguntas-de-mas', A.length === qi, ''); if (!wd) continue;
  chk('E2f-se-expulsa-el-Blueprint-Jars-por-descarte', g.log.filter(l => /lose/.test(l)).join() === 'lose:jars:jettison', g.log.join());
  leaveChecks('E2f', g, party, snap); const alive = checkRisk('H6f-Jars', g, X, party, star, { asleep, age }); if (!alive) continue; landedChecks('I4g-Jars', g, party, alive, star, wd, X, { asleep, age }); bump('launchB');
}
const covMin = (k, f) => N < 1000 || (cnt[k] || 0) >= N * f; for (const [k, f] of [['launch', 0.2], ['launchB', 0.2], ['refuse', 0.01], ['noWorld', 0.002], ['multiStar', 0.05], ['multiWorld', 0.1], ['rock', 0.05], ['survive', 0.2], ['wipe', 0.02], ['hazardRoll', 0.1], ['posthuman', 0.005], ['noF', 0.0005], ['gateI', 0.01], ['gateS', 0.01], ['col4', 0.03], ['col5', 0.03], ['safe', 0.1]]) chk('COBERTURA-' + k, covMin(k, f), `${k}=${cnt[k] || 0}`);
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle75: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
