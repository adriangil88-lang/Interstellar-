// ORÁCULO 68 de Interstellar — SABIDURÍAS (B3c, glosario «Wisdom», texto del lado viejo de las 12 cartas Cyborg).
// Modelo propio desde el reglamento y las cartas:
//  B3c: el lado VIEJO (Edades 5–8) de cada Cyborg da una Sabiduría; glosario: está inactiva si el Cyborg es huérfano. Solo cuenta un Cyborg Despierto (en la plancia). ISJ03: los Cyborgs de ese playmat la tienen aun siendo jóvenes.
//  Brokkr: nunca sufre Estrés creativo al investigar. Siddhartha: ningún Cyborg sufre ESTRÉS con un 6 de tirada de Celda (la muerte de una Workcell con RISCO no es Estrés y sigue en pie).
//  Arduinna: puede designar CUALQUIER tirada de Workcell para crear Goo (si no está domesticado y el Blueprint existe sin Melma). Confucio: bibliotecario sobre cualquier carta del Mercado. Nanshe: quita 2 Estrés donde quiera.
//  Eris: al asignarla a una Workcell, puede asignar cualquier número de Avatares (de cualquier color) a ella; cada Trabajador hace un solo incarico por Dozyear (un Avatar así asignado no actúa de nuevo).
//  Long: al asignarlo a Mantenimiento expulsa al que estaba (pierde su tarea el Dozyear): vale para las celdas de los Blueprints Y las de los Escudos. Che: al asignarlo a una carta de Tableau puede moverla a cualquier hueco libre.
//  Hanno: +2 a TODAS las tiradas de riesgo de plasma. Pachamama: cuenta como 1 Melma Domesticada para el «right stuff» de los Ricitos de Oro.
// LÍMITES: (1) Nanshe y Confucio no tienen fase impresa (ph None): el motor los ofrece una vez por Dozyear al final de D7 (interpretación); (2) Eris se limita a Workcells (glosario: «assegnandola ad una Workcell»), aunque la carta dice «task»; (3) «hueco libre» de Che = ranura sin Cyborg ni rota con sitio para una carta (B6d);
//   (4) la negociación de beneficios de la Sabiduría con otros jugadores (glosario) no está implementada; (5) Wophe (elección/arquienemigos), Meskhenet (maternidad) y la parte «no come Blueprints» de Arduinna se verifican en los oráculos 59/60, 65 y 64.
// Uso: node audit/oracle68.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 1500;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 6868; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const WIS = ['meskhenet', 'brokkr', 'arduinna', 'confucius', 'wophe', 'nanshe', 'hanno', 'eris', 'long', 'pachamama', 'che', 'siddhartha'];
const WIDEO = { meskhenet: 'freedom', brokkr: 'freedom', arduinna: 'honor', confucius: 'honor', wophe: 'unity', siddhartha: 'unity', nanshe: 'individuality', hanno: 'individuality', eris: 'authority', long: 'authority', pachamama: 'equality', che: 'equality' };
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };
const run = (it, answer) => { let r = it.next(), n = 0; const asked = [], said = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else { if (v && v.t === 'announce') said.push(v); r = it.next(); } } return { asked, said, ret: r.value }; };
const newG = (seed) => { const np = [2, 3, 6][seed % 3]; const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; g.over = null; return g; };
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
let UID = 9000;
// Estado aleatorio: a lo sumo un Cyborg adulto por Ideología en la plancia; el resto en Jars/muertos; edades, huérfanos y Sabiduría joven aleatorios
function world(g, force) {
  g.assign = {}; g.marriages = [];
  for (const i of IDS) { g.mats[i].wisdomYoung = rnd() < 0.1; g.mats[i].slots.forEach(s => { s.cyb = null; s.busted = false; s.wcs = []; }); for (const c of Object.values(g.cyborgs).filter(c => c.ideo === i)) { c.loc = pick(['jar', 'jar', 'dead']); c.newborn = false; c.orphan = false; c.slot = null; c.age = ri(1, 8); } }
  for (const i of IDS) { const cs = Object.values(g.cyborgs).filter(c => c.ideo === i); const forced = force && cs.find(c => c.id === force && true); if (!forced && rnd() < 0.25) continue; const c = forced || pick(cs); g.mats[i].slots[0].cyb = c; c.loc = 'slot'; c.mat = i; c.slot = 0; c.orphan = rnd() < 0.15; c.age = ri(1, 8); }
}
const wisModel = (g, id) => { const c = g.cyborgs[id]; return !!c && c.loc === 'slot' && !c.orphan && (c.age >= 5 || !!g.mats[c.ideo].wisdomYoung); };
// ---------- A: activación ----------
for (let k = 0; k < N; k++) {
  const g = newG(10 + k % 9); world(g); bump('A');
  for (const id of WIS) { chk('B3c-Sabiduria-activa-solo-Despierto-no-huerfano-y-viejo-o-ISJ03', !!g.wisdomActive(id) === wisModel(g, id), `${id} ${JSON.stringify([g.cyborgs[id].loc, g.cyborgs[id].orphan, g.cyborgs[id].age, g.mats[g.cyborgs[id].ideo].wisdomYoung])}`); if (wisModel(g, id)) bump('Aact'); }
  chk('Hanno-suma-2-solo-si-su-Sabiduria-esta-activa', g.hannoMod() === (wisModel(g, 'hanno') ? 2 : 0), '');
  chk('Pachamama-cuenta-como-1-Melma-Domesticada-solo-si-esta-activa', g.pachamamaGoo() === (wisModel(g, 'pachamama') ? 1 : 0), '');
}
// ---------- B: Brokkr — Estrés creativo ----------
for (let k = 0; k < N; k++) {
  const g = newG(30 + k % 9); const who = pick(IDS); world(g, who === 'freedom' ? 'brokkr' : null); const w = g.workerOf(who); if (w.kind !== 'cyborg') { chk('X-B', true); continue; } const row = ri(0, 2); const shape = 'engine';
  const card = { uid: ++UID, t: 'RC', shape, req: null, nugget: false, sub: 'X', tokens: [] }; g.market[shape] = [null, null, null]; g.market[shape][row] = card; for (const i of IDS) g.mats[i].shadows.aug = {};
  g.mats[who].slots.forEach((s, i) => { if (i > 0) { s.cyb = null; s.busted = false; s.wcs = []; } });
  const S0 = g.mats[who].stress; const expZero = w.cyb.id === 'brokkr' && wisModel(g, 'brokkr'); bump('B'); if (expZero) bump('Bbrokkr');
  let res; try { res = run(g.applyAssignment(who, { k: 'market', shape, row }, w), v => v.options[0].v); } catch (e) { chk('X-B-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  chk('Brokkr-sin-Estres-creativo-solo-el-activo-los-demas-pagan-la-fila', g.mats[who].stress === S0 + (expZero ? 0 : row), `${w.cyb.id} fila ${row}: ${S0}->${g.mats[who].stress} brokkr ${expZero}`);
}
// ---------- C: tirada de Workcell: Siddhartha (6) y Arduinna (designar Goo) ----------
const SH = ['guardians', 'life', 'jars', 'batteries', 'engine'];
for (let k = 0; k < N; k++) {
  const g = newG(60 + k % 9); world(g); const shape = pick(g.ship.bps.map(b => b.shape)); const risky = rnd() < 0.4; const sid = wisModel(g, 'siddhartha'); const ard = wisModel(g, 'arduinna');
  g.ship.funding = 'isotope'; g.learning = 'blueeye'; g.medallions = {};
  const card = { uid: ++UID, t: 'T', shape, id: 'XXNONE', risky, nugget: false, useReq: false, tokens: [] }; const owner = pick(IDS); const s0 = g.mats[owner].slots[1]; s0.busted = false; s0.cyb = null; s0.wcs = [card]; card.mat = owner; card.slot = 1; card.loc = 'mat';
  const ws = IDS.filter(i => g.workerOf(i).kind === 'cyborg' && rnd() < 0.8); if (!ws.length) { chk('X-C-sin-cyborgs', true); continue; }
  const dice = {}; for (const i of ws) { dice[i] = ri(1, 6); g.mats[i].stress = ri(0, 5); g.mats[i].shadows.aug = {}; g.mats[i].shadows.goo = {}; } const q = ws.slice(); const dd = ws.map(i => dice[i]); let di = 0; g.d6 = () => dd[di++];
  const dom = rnd() < 0.2; g.goo[shape] = { state: dom ? 'domesticated' : 'pile' }; const bp = g.ship.bps.find(b => b.shape === shape); bp.goo = rnd() < 0.2; const stress0 = Object.fromEntries(ws.map(i => [i, g.mats[i].stress]));
  const killed = [], outs = []; g.killCyborg = function* (c) { killed.push(c.ideo); }; g.gooOutbreak = function* (s) { outs.push(s); }; g.applyCardEffect = function* () { }; g.launchRadio = function* () { }; g.checkPosthumanByAug = function* () { }; g.riskyIgnored = () => false;
  let res; try { res = run(g.workcellRoll({ uid: card.uid, workers: ws }), v => { if (v.kind === 'chief') return v.options[0].v; if (v.kind === 'performImpact') return true; if (v.kind === 'arduinnaGoo') return true; return v.options[0].v; }); } catch (e) { chk('X-C-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('C');
  for (const i of ws) if (dice[i] === 6) { bump('C6'); if (risky) { bump('C6risky'); chk('D3a-RISCO-el-6-mata-aunque-haya-Siddhartha', killed.indexOf(i) >= 0 && g.mats[i].stress === stress0[i], `${i} sid ${sid}`); } else chk('Siddhartha-el-6-da-1-Estres-salvo-con-su-Sabiduria-activa', killed.indexOf(i) < 0 && g.mats[i].stress === stress0[i] + (sid ? 0 : 1), `${i} sid ${sid} ${stress0[i]}->${g.mats[i].stress}`); if (sid && !risky) bump('Csid'); }
    else chk('Workcell-sin-6-ni-Estres-ni-muerte', killed.indexOf(i) < 0 && g.mats[i].stress === stress0[i], '');
  const askA = res.asked.filter(a => a.kind === 'arduinnaGoo'); const expA = ard && !bp.goo && !dom; if (expA) bump('Card');
  chk('Arduinna-puede-designar-cualquier-tirada-de-Workcell-si-hay-Blueprint-sin-Melma-y-Goo-no-domesticado', askA.length === (expA ? 1 : 0) && (!askA.length || askA[0].who === g.cyborgs.arduinna.ideo), `${askA.length} exp ${expA} ard ${ard} goo ${bp.goo} dom ${dom}`);
  const expOut = ws.filter(i => dice[i] < stress0[i]).length + (expA ? 1 : 0); chk('Melma-por-tiradas-menores-que-el-Estres-mas-la-designada', outs.length === expOut && outs.every(s => s === shape), `${outs.length} vs ${expOut}`);
}
// ---------- D: Long (expulsa), Eris (Avatares), Che (mover) ----------
for (let k = 0; k < N; k++) {
  const g = newG(100 + k % 9); const wiz = pick(['long', 'eris', 'che']); const who = WIDEO[wiz]; world(g, wiz); for (const i of IDS) { g.ideos[i].ringAvailable = true; }
  const w = g.workerOf(who); const active = wisModel(g, wiz) && w.kind === 'cyborg' && w.cyb.id === wiz;
  // Workcells en algunas plancas
  const wcs = []; for (const i of IDS) g.mats[i].slots.forEach((s, x) => { if (s.cyb) return; if (rnd() < 0.5) { for (let t = 0; t < ri(1, 2); t++) { const c = { uid: ++UID, t: 'W' + UID, shape: pick(SH), tokens: [], mat: i, slot: x, loc: 'mat' }; s.wcs.push(c); wcs.push(c); } } if (rnd() < 0.15) s.busted = true; });
  if (wiz === 'long') {
    // celdas de Mantenimiento ocupadas por otras ideologías
    const cells = []; for (const bp of g.ship.bps) { bp.goo = false; for (const c of g.maintCells(bp)) { c.worker = null; cells.push({ bp, c }); } } const shieldCells = []; g.ship.shields = IDS.filter(() => rnd() < 0.5).map(c => ({ color: c })); for (const sh of g.ship.shields) for (const c of g.shieldCells(sh)) { c.worker = null; shieldCells.push({ sh, c }); }
    const others = IDS.filter(i => i !== who); for (const { c } of cells.concat(shieldCells)) if (rnd() < 0.5) { c.worker = pick(others); g.assign[c.worker] = { k: 'maint', x: 1 }; }
    const opt = g.d1Options(who).filter(o => o.v.k === 'maint').map(o => (o.v.shape === 'shield' ? 's:' + o.v.color : 'b:' + o.v.shape) + ':' + o.v.cell).sort();
    const exp = cells.map(x => 'b:' + x.bp.shape + ':' + x.c.id).concat(shieldCells.map(x => 's:' + x.sh.color + ':' + x.c.id)).filter((x, i, arr) => true); const expF = (cells.concat(shieldCells)).filter(x => !(x.bp && x.c.id === 'decant')).filter(x => active || !x.c.worker).map(x => x.bp ? 'b:' + x.bp.shape + ':' + x.c.id : 's:' + x.sh.color + ':' + x.c.id).sort();
    bump('D'); if (active) bump('Dlong'); chk('Long-solo-el-activo-puede-elegir-celdas-de-Mantenimiento-ocupadas-(Blueprints-y-Escudos)', JSON.stringify(opt) === JSON.stringify(expF), `${active}: ${opt.length} vs ${expF.length}`);
    if (active) { const pickO = g.d1Options(who).filter(o => o.v.k === 'maint' && ((o.v.shape === 'shield' ? g.shieldCells(g.ship.shields.find(s => s.color === o.v.color)) : g.maintCells(g.ship.bps.find(b => b.shape === o.v.shape))).find(c => c.id === o.v.cell).worker)); if (pickO.length) { const o = pickO[ri(0, pickO.length - 1)]; const cell = (o.v.shape === 'shield' ? g.shieldCells(g.ship.shields.find(s => s.color === o.v.color)) : g.maintCells(g.ship.bps.find(b => b.shape === o.v.shape))).find(c => c.id === o.v.cell); const prev = cell.worker; run(g.applyAssignment(who, o.v, w), v => v.options[0].v); bump('Deject');
        chk('Long-expulsa-al-que-estaba-que-pierde-su-tarea-y-ocupa-la-celda', cell.worker === who && !g.assign[prev] && g.assign[who] && g.assign[who].k === 'maint', `${prev} ${cell.worker}`); } }
  } else if (wiz === 'eris') {
    if (w.kind !== 'cyborg') { chk('X-eris', true); continue; } const wc = wcs[0]; if (!wc) { chk('X-eris-sin-wc', true); continue; }
    const states = {}; for (const i of IDS) { if (i === who) continue; const r = rnd(); states[i] = r < 0.34 ? 'none' : r < 0.67 ? 'library' : 'other'; if (states[i] === 'library') g.assign[i] = { k: 'library' }; else if (states[i] === 'other') g.assign[i] = { k: 'wc', uid: -5 }; }
    const yes = {}; for (const i of IDS) yes[i] = rnd() < 0.5; const before = JSON.stringify(g.assign);
    const expAsk = active ? IDS.filter(i => i !== who && g.workerOf(i).kind === 'avatar' && (states[i] === 'none' || states[i] === 'library')) : [];
    let res; try { res = run(g.applyAssignment(who, { k: 'wc', uid: wc.uid }, w), v => v.kind === 'erisAvatar' ? yes[IDS.find(i => v.prompt.indexOf(g.ideoName(i)) >= 0)] : v.options[0].v); } catch (e) { chk('X-D-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
    bump('D'); if (active) bump('Deris');
    chk('Eris-se-ofrece-solo-activa-y-solo-para-Avatares-libres-o-bibliotecarios', JSON.stringify(res.asked.filter(a => a.kind === 'erisAvatar').map(a => IDS.find(i => a.prompt.indexOf(g.ideoName(i)) >= 0)).sort()) === JSON.stringify(expAsk.slice().sort()), `${res.asked.length} vs ${expAsk.length}`);
    const bf = JSON.parse(before); chk('Eris-los-que-aceptan-quedan-en-su-Workcell-y-los-demas-no-cambian', IDS.every(i => { const a = g.assign[i]; if (i === who) return a && a.k === 'wc' && a.uid === wc.uid; if (expAsk.indexOf(i) >= 0 && yes[i]) return a && a.k === 'wc' && a.uid === wc.uid; return JSON.stringify(a || null) === JSON.stringify(bf[i] || null); }), '');
  } else {
    if (w.kind !== 'cyborg') { chk('X-che', true); continue; } const mine = wcs.find(c => true); if (!mine) { chk('X-che-sin-wc', true); continue; }
    const f = g.findWorkcell(mine.uid); const dests = []; for (const i of IDS) g.mats[i].slots.forEach((s, x) => { if (!s.busted && !s.cyb && s.wcs.length < 2 && !(i === f.mat && x === f.slot)) dests.push(i + ':' + x); });
    let q = null; let res; const target = dests.length && rnd() < 0.6 ? pick(dests) : null; try { res = run(g.applyAssignment(who, { k: 'wc', uid: mine.uid }, w), v => { if (v.kind === 'cheMove') { q = v; return target ? v.options.find(o => o.v && o.v.mat + ':' + o.v.slot === target).v : null; } return v.options[0].v; }); } catch (e) { chk('X-D2-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
    bump('D'); if (active) bump('Dche');
    if (!active || !dests.length) { chk('Che-sin-Sabiduria-activa-o-sin-hueco-no-pregunta', !q, ''); continue; }
    chk('Che-ofrece-exactamente-los-huecos-libres-de-cualquier-plancha', !!q && JSON.stringify(q.options.filter(o => o.v).map(o => o.v.mat + ':' + o.v.slot).sort()) === JSON.stringify(dests.slice().sort()), '');
    const now = g.findWorkcell(mine.uid); chk('Che-mueve-la-carta-al-hueco-elegido-o-la-deja', target ? (now.mat + ':' + now.slot === target) : (now.mat === f.mat && now.slot === f.slot), '');
  }
}
// ---------- E: fin de D7: Confucio y Nanshe ----------
for (let k = 0; k < N; k++) {
  const g = newG(150 + k % 9); world(g); const conf = wisModel(g, 'confucius'), nan = wisModel(g, 'nanshe');
  for (const sh of ['guardians', 'life', 'jars', 'batteries', 'engine']) { g.market[sh] = [null, null, null]; for (let r = 0; r < 3; r++) if (rnd() < 0.6) g.market[sh][r] = { uid: ++UID, t: 'M' + UID, shape: sh, tokens: [] }; }
  for (const i of IDS) g.mats[i].stress = ri(0, 3); const S0 = IDS.map(i => g.mats[i].stress); const mc0 = []; for (const sh of Object.keys(g.market)) g.market[sh].forEach(c => { if (c) mc0.push(c); }); const dk0 = Object.fromEntries(Object.keys(g.decks).map(s => [s, g.decks[s].length]));
  const nr = ri(0, 3), take = mc0.length ? Math.min(nr, mc0.length) : 0; const chosen = []; const salt = ri(0, 99); let nq = 0, cq = 0;
  let res; try { res = run(g.endOfD7Wisdoms(), v => { if (v.kind === 'librarian') { cq++; const o = v.options.filter(x => x.v); if (chosen.length >= take || !o.length) return null; const x = o[hash('c' + salt + chosen.length) % o.length]; chosen.push(x.card); return x.v; } if (v.kind === 'nanshe') { nq++; const o = v.options; return o[hash('n' + salt + nq) % o.length].v; } return v.options[0].v; }); } catch (e) { chk('X-E-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('E');
  if (conf) { bump('Econf'); chk('Confucio-bibliotecario-cada-carta-elegida-va-al-fondo-de-su-mazo-y-sale-del-Mercado', chosen.every(c => g.decks[c.shape][g.decks[c.shape].length - 1 - chosen.filter((x, i) => x.shape === c.shape && i > chosen.indexOf(c)).length] === c) && Object.keys(g.decks).every(s => g.decks[s].length === dk0[s] + chosen.filter(c => c.shape === s).length) && chosen.every(c => !Object.values(g.market).some(r => r.indexOf(c) >= 0)), ''); chk('Confucio-no-toca-las-cartas-no-elegidas', mc0.filter(c => chosen.indexOf(c) < 0).every(c => g.market[c.shape].indexOf(c) >= 0), ''); } else chk('Confucio-inactivo-no-pregunta', cq === 0, '');
  const removed = IDS.reduce((a, i, x) => a + (S0[x] - g.mats[i].stress), 0);
  if (nan) { bump('Enan'); const poss = Math.min(2, S0.reduce((a, b) => a + b, 0)); chk('Nanshe-quita-exactamente-2-Estres-donde-quiera-(o-todo-el-que-haya)', removed === poss && IDS.every((i, x) => g.mats[i].stress >= 0 && g.mats[i].stress <= S0[x]) && nq === poss, `${removed} vs ${poss} ${nq}`); } else chk('Nanshe-inactiva-no-quita-Estres', removed === 0 && nq === 0, '');
}
// ---------- F: Eris en el bucle de D1 (un solo incarico por Dozyear) ----------
for (let k = 0; k < Math.min(N, 600); k++) {
  const g = newG(200 + k % 9); world(g, 'eris'); const who = 'authority'; const w = g.workerOf(who); if (!(w.kind === 'cyborg' && w.cyb.id === 'eris' && wisModel(g, 'eris'))) { chk('X-F', true); continue; }
  for (const i of IDS) { g.ideos[i].ringAvailable = false; g.mats[i].slots.forEach((s, x) => { if (!s.cyb) { s.wcs = []; s.busted = x > 0; } }); } const sl = g.mats['equality'].slots[0]; if (!sl.cyb) { sl.busted = false; }
  const card = { uid: ++UID, t: 'WE', shape: 'engine', tokens: [], mat: 'equality', slot: 0, loc: 'mat' }; const host = IDS.find(i => g.mats[i].slots[0].cyb === null) || null; if (!host) { chk('X-F-sin-host', true); continue; } g.mats[host].slots[0].wcs = [card]; card.mat = host; card.slot = 0; g.mats[host].slots[0].busted = false;
  for (const sh of Object.keys(g.market)) g.market[sh] = [null, null, null]; g.agenda = []; g.commanderAgenda = null; g.ship.shields = []; g.earthData = {};
  const asked = [], pre = []; let res; try { res = run(g.phaseD1(), v => { if (v.kind === 'assign') { asked.push(v.who); if (g.assign[v.who]) pre.push(v.who); const o = v.options.find(x => x.v.k === 'wc' && x.v.uid === card.uid); return o ? o.v : v.options[0].v; } if (v.kind === 'erisAvatar') return true; return v.options[0].v; }); } catch (e) { chk('X-F-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('F');
  chk('Eris-ningun-Trabajador-asigna-dos-veces-en-D1', new Set(asked).size === asked.length, asked.join()); const avatarsWith = IDS.filter(i => i !== who && g.workerOf(i).kind === 'avatar');
  chk('Eris-un-Avatar-ya-asignado-por-ella-no-vuelve-a-ser-preguntado', pre.length === 0, pre.join());
  const erisGot = IDS.filter(i => i !== who && g.assign[i] && g.assign[i].k === 'wc' && g.assign[i].uid === card.uid && g.workerOf(i).kind === 'avatar'); if (erisGot.length) bump('Fgot');
}
chk('cobertura', N < 1000 || ((cnt.Aact || 0) > N * 2 && (cnt.Bbrokkr || 0) > N * 0.03 && (cnt.C6risky || 0) > N * 0.2 && (cnt.Csid || 0) > N * 0.03 && (cnt.Card || 0) > N * 0.05 && (cnt.Dlong || 0) > N * 0.05 && (cnt.Deject || 0) > N * 0.03 && (cnt.Deris || 0) > N * 0.03 && (cnt.Dche || 0) > N * 0.03 && (cnt.Econf || 0) > N * 0.1 && (cnt.Enan || 0) > N * 0.1), JSON.stringify(cnt));
console.log(`oracle68: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
