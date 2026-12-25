// ORÁCULO 64 de Interstellar — GOO: tabla H3 (imagen p.23), peleas H3, propagación H4, brote H1i / B9, y la tabla de Tiradas de Workcell H1 (bonus de Potenciamiento, 6 = Estrés/Muerte, brote por tirada < Estrés),
//  más G1a/B9f (la Melma Domesticada vale como Potenciamiento al investigar) y el montaje de D3 (qué celdas se resuelven, Goo sin Trabajadores). Modelo propio escrito desde el reglamento.
//  Tabla (imagen): Goo ROJO: éxito 1-2 (3-4 si Aumentado), fallo 5-6 con «Cyborg = muerto»; Goo AMARILLO: éxito 1 (2-3 si Aumentado), fallo 4-6 con «Cyborg = muerto».
//   Workcell Isótopo: éxito 1 (2 si Aum.), fallo 3-5, crítico 6; Übermensch: éxito 1-2 (3-4 si Aum.), fallo 5, crítico 6.
//  H3a rojo éxito: la Melma muere (ficha descartada), el Ingeniero Jefe recibe «Campeón»; H3b amarillo éxito: Melma Domesticada, ficha a la sombra de la plancia del éxito (el Comandante desempata);
//  H3e: con éxito, todos los Cyborgs presentes (todos los Avatares si «ojos rojos») ganan Potenciamiento de esa forma si no lo tienen; H3f: fallo → propagación H4.
//  H4: la Melma se come TODAS las Workcells de su forma (los Cyborgs que las ocupaban mueren); si no hay Workcells: Blueprint perdido y la Melma se extingue; Melma de Baterías o de Motor (B9d/B9e): si queda carburante, se pierde TODO el carburante en su lugar.
//  H1d: el bonus de Potenciamiento vale para un Cyborg (o un Avatar si «ojos rojos»). H1h: un 6 de Cyborg → 1 Estrés (muerte si Arriesgada). H1i: tirada de Cyborg < su Estrés → brote (salvo si ya hay Melma o está Domesticada).
// LÍMITES: (1) el resumen de D3 dice «los Potenciamientos no ayudan en un Tiro Melma», pero H3c y la tabla sí los dan: se sigue el detalle (H3c+tabla); (2) H4 dice que mueren «los que la combaten»: se interpreta
//          como los Cyborgs sobre las Workcells comidas (los combatientes mueren solo con el crítico de la tabla); (3) H3e «presentes» se aplica a todos los que tiraron, incluidos los muertos por crítico;
//          (4) la Melma-Motor devora carburante según B9e aunque la viñeta de H4a solo nombre las Baterías; (5) la Melma Domesticada como Potenciamiento solo cuenta para investigar (G1a) y Tiros Workcell (B9f), no para los 4 Potenciamientos del Postumano;
//          (6) el resumen D3b «6 del Cyborg lo mata la Melma» se ignora a favor de la tabla (crítico 5-6 rojo, 4-6 amarillo).
// Uso: node audit/oracle64.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 2000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 6464; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const SH = ['engine', 'batteries', 'jars', 'life', 'wardens'];
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };
const run = (it, answer) => { let r = it.next(), n = 0; const asked = [], said = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else { if (v && v.t === 'announce') said.push(v); r = it.next(); } } return { asked, said }; };
const newG = (seed) => { const np = [2, 3, 6][seed % 3]; const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; g.over = null; return g; };
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
// ---------- A: tablas de dados (imagen p.23) ----------
{ const g = newG(1); for (const red of [true, false]) for (const aug of [true, false]) for (let d = 1; d <= 6; d++) { g.ship.alert = red ? 'red' : 'yellow'; const r = g.gooDie(d, aug);
    const okE = red ? (d <= 2 || (aug && d <= 4)) : (d === 1 || (aug && d <= 3)); const critE = red ? d >= 5 : d >= 4;
    chk('H3-tabla-Goo-' + (red ? 'roja' : 'amarilla'), r.ok === okE && r.crit === critE, `d${d} aug${aug}: ${JSON.stringify(r)}`); }
  for (const fund of ['isotope', 'ubermensch']) for (const aug of [true, false]) for (let d = 1; d <= 6; d++) { g.ship.funding = fund; const r = g.workcellDie(d, aug); const okE = fund === 'isotope' ? (d === 1 || (aug && d === 2)) : (d <= 2 || (aug && d <= 4));
    chk('H1-tabla-Workcell-' + fund, r.ok === okE && r.crit === (d === 6), `d${d} aug${aug}: ${JSON.stringify(r)}`); } }
// ---------- B: pelea contra Goo (H3) ----------
for (let k = 0; k < N; k++) {
  const g = newG(100 + k % 9); const shape = pick(SH); const red = rnd() < 0.5; g.ship.alert = red ? 'red' : 'yellow'; const redeye = rnd() < 0.3; g.learning = redeye ? 'redeye' : 'blueeye'; g.noEat = false;
  g.ship.bps = SH.map(s => ({ shape: s, fat: false, goo: s === shape, cells: {} })); g.goo = Object.fromEntries(SH.map(s => [s, { state: s === shape ? 'blueprint' : 'pile' }])); g.goos = [{ shape, born: 0 }]; g.mats && IDS.forEach(i => { g.mats[i].shadows.aug = {}; g.mats[i].shadows.goo = {}; if (rnd() < 0.4) g.mats[i].shadows.aug[shape] = true; });
  g.medallions = {}; if (rnd() < 0.3) g.medallions.founder = pick(IDS); g.gooPassive = rnd() < 0.2 ? { dozyear: g.dozyear } : null; const noEat = !!g.gooPassive;
  const ws = IDS.filter(() => rnd() < 0.5); if (!ws.length) ws.push(pick(IDS)); const kinds = {}, dice = {}; const killed = []; for (const i of ws) { kinds[i] = rnd() < 0.55 ? 'cyborg' : 'avatar'; dice[i] = ri(1, 6); }
  g.workerOf = i => kinds[i] === 'cyborg' ? { kind: 'cyborg', cyb: { id: 'c' + i, ideo: i, loc: 'slot' } } : { kind: 'avatar' }; g.rollCyborgDie = i => ({ d: dice[i] }); g.killCyborg = function* (c) { killed.push(c.ideo); };
  let spread = 0; g.gooSpread = function* (s) { spread++; chk('H3f-propaga-la-forma-correcta', s === shape, s); }; g.checkPosthumanByAug = function* () {}; g.hasPosthuman = () => false;
  const salt = ri(0, 99); const before = Object.fromEntries(IDS.map(i => [i, !!g.mats[i].shadows.aug[shape]]));
  let res; try { res = run(g.gooRoll({ shape, workers: ws }), v => { if (v.kind === 'chief') { const o = v.options.map(x => x.v).sort(); return o[hash('c' + salt) % o.length]; } return v.options[0].v; }); } catch (e) { chk('X-B-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('B');
  const rs = ws.map(i => { const aug = !!g.mats[i].shadows.aug[shape] || before[i] && true; const a = before[i]; return { i, a, ok: red ? (dice[i] <= 2 || (a && dice[i] <= 4)) : (dice[i] === 1 || (a && dice[i] <= 3)), crit: red ? dice[i] >= 5 : dice[i] >= 4 }; });
  const win = rs.filter(r => r.ok).map(r => r.i);
  chk('H3d-el-Cyborg-con-tirada-critica-muere-el-Avatar-no', JSON.stringify(killed.sort()) === JSON.stringify(rs.filter(r => r.crit && kinds[r.i] === 'cyborg').map(r => r.i).sort()), `${killed} vs ${rs.filter(r => r.crit && kinds[r.i] === 'cyborg').map(r => r.i)}`);
  if (win.length) { bump(red ? 'Bred' : 'Byellow'); if (win.length > 1) bump('Btie');
    const chief = win.length === 1 ? win[0] : win.slice().sort()[hash('c' + salt) % win.length];
    chk('H3b-el-Comandante-desempata-entre-exitos', win.length === 1 ? res.asked.filter(a => a.kind === 'chief').length === 0 : (res.asked.filter(a => a.kind === 'chief').length === 1 && res.asked.find(a => a.kind === 'chief').who === g.helmIdeo() && JSON.stringify(res.asked.find(a => a.kind === 'chief').options.map(o => o.v).sort()) === JSON.stringify(win.slice().sort())), JSON.stringify(res.asked.map(a=>[a.kind,a.who])) + ' helm=' + g.helmIdeo());
    chk('H3f-con-exito-no-se-propaga', spread === 0, '');
    if (red) { chk('H3a-Melma-muerta-ficha-descartada', g.goo[shape].state === 'pile' && !g.ship.bps.find(b => b.shape === shape).goo && g.goos.length === 0, JSON.stringify(g.goo[shape])); const holdsHero = g.medallions.founder === chief; chk('H3a/B12a-Campeon-al-Ingeniero-Jefe', holdsHero ? g.medallions.champion === undefined : g.medallions.champion === chief, `${g.medallions.champion} ${chief}`); }
    else { chk('H3b-Melma-domesticada-en-la-plancia-del-Ingeniero-Jefe', g.goo[shape].state === 'domesticated' && g.goo[shape].owner === chief && g.mats[chief].shadows.goo[shape] === true && IDS.filter(i => g.mats[i].shadows.goo[shape]).length === 1 && !g.ship.bps.find(b => b.shape === shape).goo && g.goos.length === 0, JSON.stringify(g.goo[shape])); chk('H3b-amarillo-no-da-Campeon', g.medallions.champion === undefined, ''); }
    const rewarded = ws.filter(i => redeye ? kinds[i] === 'avatar' : kinds[i] === 'cyborg'); const wantAug = IDS.filter(i => before[i] || rewarded.indexOf(i) >= 0);
    chk('H3e-Potenciamiento-a-los-Cyborgs-presentes-(Avatares-si-ojos-rojos)', IDS.every(i => !!g.mats[i].shadows.aug[shape] === wantAug.indexOf(i) >= 0), JSON.stringify(IDS.map(i => !!g.mats[i].shadows.aug[shape])) + ' vs ' + JSON.stringify(IDS.map(i => wantAug.indexOf(i) >= 0)));
  } else { bump('Bfail'); chk('H3f/H4-fallo-propaga-salvo-God-Particle', spread === (noEat ? 0 : 1), `${spread} ${noEat}`); chk('H3-fallo-no-cambia-la-Melma', g.goo[shape].state === 'blueprint' && g.ship.bps.find(b => b.shape === shape).goo, ''); chk('H3e-sin-exito-nadie-gana-Potenciamiento', IDS.every(i => !!g.mats[i].shadows.aug[shape] === before[i]), ''); }
}
// ---------- C: propagación H4 ----------
for (let k = 0; k < N; k++) {
  const g = newG(200 + k % 9); const shape = pick(SH); const sc = rnd() < 0.7;
  g.ship.bps = SH.map(s => ({ shape: s, fat: false, goo: s === shape, cells: {} })); g.goos = [{ shape, born: 0 }]; g.goo[shape] = { state: 'blueprint' }; g.ship.fuel = ri(0, 4); g.assign = {};
  const eaten = [], kept = []; let u = 1; for (const id of IDS) { const m = g.mats[id]; m.slots.forEach((s, i) => { s.busted = false; s.cyb = null; s.wcs = []; if (rnd() < 0.5) for (let x = 0; x < ri(1, 2); x++) { const w = { uid: 9000 + u++, t: 'W', shape: pick(SH), loc: 'mat', mat: id, slot: i, tokens: [] }; if (!sc && rnd() < 0.7) w.shape = pick(SH.filter(x => x !== shape)); s.wcs.push(w); (w.shape === shape ? eaten : kept).push(w); } }); }
  const wk = {}; for (const id of IDS) if (rnd() < 0.5) { const ws = [...eaten, ...kept]; if (ws.length) { const w = pick(ws); g.assign[id] = { k: 'wc', uid: w.uid }; wk[id] = w; } }
  const arduinna = rnd() < 0.25; g.wisdomActive = c => c === 'arduinna' ? arduinna : false; g.cyborgs.arduinna = g.cyborgs.arduinna || { id: 'arduinna', loc: 'slot', ideo: 'honor' };
  const killedFor = []; g.killWorkersWhere = function* (pred) { for (const id of IDS) if (g.assign[id] && pred(g.assign[id])) killedFor.push(id); }; let lost = 0; g.loseBlueprint = function* (s, why) { lost++; chk('H4a-pierde-el-Blueprint-de-la-Melma', s === shape && why === 'goo', s + why); };
  const fuel0 = g.ship.fuel; const hadEaten = eaten.length > 0; const expKilled = IDS.filter(id => g.assign[id] && eaten.indexOf(wk[id]) >= 0);
  let res; try { res = run(g.gooSpread(shape), v => v.options[0].v); } catch (e) { chk('X-C-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('C');
  if (hadEaten) { bump('Ceat'); chk('H4-se-comen-TODAS-las-Workcells-de-su-forma-y-solo-esas', IDS.every(i => g.mats[i].slots.every(s => s.wcs.every(w => w.shape !== shape))) && kept.every(w => g.findWorkcell(w.uid)), ''); chk('H4-mueren-los-Cyborgs-sobre-las-Workcells-comidas', JSON.stringify(killedFor.sort()) === JSON.stringify(expKilled.sort()), `${killedFor} vs ${expKilled}`);
    chk('H4-con-Workcells-no-se-pierde-ni-Blueprint-ni-carburante', lost === 0 && g.ship.fuel === fuel0 && g.goos.length === 1, `${lost} ${g.ship.fuel}`); }
  else if ((shape === 'batteries' || shape === 'engine') && fuel0 > 0) { bump('Cfuel'); chk('B9d/B9e/H4a-la-Melma-de-Baterias-o-Motor-se-come-TODO-el-carburante', g.ship.fuel === 0 && lost === 0, `${g.ship.fuel} ${lost}`); }
  else if (arduinna) { bump('Card'); chk('Arduinna-el-Goo-no-puede-comerse-un-Blueprint', lost === 0 && g.goos.length === 1, ''); }
  else { bump('Cbp'); chk('H4a-sin-Workcells-se-pierde-el-Blueprint-y-la-Melma-se-extingue', lost === 1 && g.goos.length === 0, `${lost} ${g.goos.length}`); }
}
// ---------- D: brote (H1i / B9) ----------
for (let k = 0; k < N; k++) {
  const g = newG(300 + k % 9); const shape = pick(SH); const has = rnd() < 0.85; const goo = rnd() < 0.2; const dom = rnd() < 0.2; g.ship.bps = SH.filter(s => has || s !== shape).map(s => ({ shape: s, fat: false, goo: goo && s === shape, cells: {} })); g.goo = Object.fromEntries(SH.map(s => [s, { state: dom && s === shape ? 'domesticated' : (goo && s === shape ? 'blueprint' : 'pile') }])); g.goos = goo && has ? [{ shape, born: 0 }] : []; g.assign = {};
  const ids = IDS.filter(() => rnd() < 0.5); for (const i of ids) g.assign[i] = { k: 'maint', shape: pick(SH), cell: 'x' }; const killed = []; g.killWorkersWhere = function* (pred) { for (const i of IDS) if (g.assign[i] && pred(g.assign[i])) killed.push(i); };
  const exp = has && !goo && !dom; const expKilled = exp ? IDS.filter(i => g.assign[i] && g.assign[i].k === 'maint' && g.assign[i].shape === shape) : [];
  run(g.gooOutbreak(shape), v => v.options[0].v); bump('D');
  chk('H1i-el-brote-solo-si-hay-Blueprint-sin-Melma-ni-Domesticada', exp ? (g.ship.bps.find(b => b.shape === shape).goo === true && g.goo[shape].state === 'blueprint' && g.goos.length === 1) : (g.goos.length === (goo && has ? 1 : 0) && g.goo[shape].state === (dom ? 'domesticated' : (goo ? 'blueprint' : 'pile'))), '');
  chk('H1i-emboscada-mueren-los-de-Mantenimiento-de-ese-Blueprint', JSON.stringify(killed.sort()) === JSON.stringify(expKilled.sort()), `${killed} vs ${expKilled}`);
}
// ---------- E: Tirada de Workcell (H1d,e,g,h,i) ----------
for (let k = 0; k < N; k++) {
  const g = newG(400 + k % 9); const shape = pick(SH); const fund = pick(['isotope', 'ubermensch']); g.ship.funding = fund; const redeye = rnd() < 0.3; g.learning = redeye ? 'redeye' : 'blueeye'; const risky = rnd() < 0.4;
  const card = { uid: 777, t: 'T', shape, id: 'XXNONE', risky, nugget: false, useReq: false, tokens: [] }; const owner = pick(IDS); const s0 = g.mats[owner].slots[0]; s0.busted = false; s0.cyb = null; s0.wcs = [card]; card.mat = owner; card.slot = 0; card.loc = 'mat';
  const ws = IDS.filter(() => rnd() < 0.5); if (!ws.length) ws.push(pick(IDS)); const kinds = {}, dice = {}; for (const i of ws) { kinds[i] = rnd() < 0.55 ? 'cyborg' : 'avatar'; dice[i] = ri(1, 6); g.mats[i].shadows.aug = {}; g.mats[i].shadows.goo = {}; if (rnd() < 0.5) g.mats[i].shadows.aug[shape] = true; if (rnd() < 0.1) g.mats[i].shadows.goo[shape] = true; g.mats[i].stress = ri(0, 7); }
  g.medallions = {}; const killed = []; const stress0 = Object.fromEntries(ws.map(i => [i, g.mats[i].stress])); const augPre = Object.fromEntries(ws.map(i => [i, !!g.mats[i].shadows.aug[shape] || !!g.mats[i].shadows.goo[shape]])); const augOnly0 = Object.fromEntries(IDS.map(i => [i, !!g.mats[i].shadows.aug[shape]])); g.workerOf = i => kinds[i] === 'cyborg' ? { kind: 'cyborg', cyb: { id: 'c' + i, ideo: i, loc: 'slot' } } : { kind: 'avatar' }; g.rollCyborgDie = i => ({ d: dice[i] }); g.killCyborg = function* (c) { killed.push(c.ideo); c.loc = 'dead'; }; g.checkPosthumanByAug = function* () {}; g.wisdom = () => false; g.riskyIgnored = () => false;
  const outs = []; g.gooOutbreak = function* (s) { outs.push(s); }; let impact = 0; g.applyCardEffect = function* () { impact++; }; g.launchRadio = function* () {}; g.cyborgs.arduinna = { id: 'arduinna', loc: 'dead', ideo: 'honor' };
  const salt = ri(0, 99); let res; try { res = run(g.workcellRoll({ uid: 777, workers: ws }), v => { if (v.kind === 'chief') { const o = v.options.map(x => x.v).sort(); return o[hash('h' + salt) % o.length]; } if (v.kind === 'performImpact') return true; return v.options[0].v; }); } catch (e) { chk('X-E-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('E');
  const rs = ws.map(i => { const a = augPre[i]; const eff = a && (kinds[i] === 'cyborg' || redeye); return { i, ok: fund === 'isotope' ? (dice[i] === 1 || (eff && dice[i] === 2)) : (dice[i] <= 2 || (eff && dice[i] <= 4)) }; });
  const win = rs.filter(r => r.ok).map(r => r.i); if (win.length) bump('Ewin');
  chk('H1-solo-hay-impacto-con-algun-exito-y-una-sola-vez', impact === (win.length ? 1 : 0), `${impact} ${win}`);
  if (win.length) { const aug0 = {}; chk('H1d-el-Ingeniero-Jefe-es-un-color-con-exito', res.asked.some(a => a.kind === 'performImpact') && win.indexOf(res.asked.find(a => a.kind === 'performImpact').who) >= 0, ''); if (win.length > 1) { const q = res.asked.find(a => a.kind === 'chief'); chk('H1f-el-dueno-del-playmat-desempata', !!q && q.who === owner, `${q && q.who} ${owner} win ${win} kinds ${JSON.stringify(kinds)} dice ${JSON.stringify(dice)} fund ${fund} redeye ${redeye} asked ${res.asked.map(a=>a.kind)} said ${res.said.map(a=>a.text).join(' / ')} aug ${JSON.stringify(ws.map(i=>[i,g.mats[i].shadows.aug,g.mats[i].shadows.goo]))}`); } }
  const expOut = ws.filter(i => kinds[i] === 'cyborg' && dice[i] < stress0[i]).length; chk('H1i-brote-por-cada-tirada-de-Cyborg-menor-que-su-Estres', outs.length === expOut && outs.every(s => s === shape), `${outs.length} vs ${expOut}`); if (expOut) bump('Eoutbreak');
  for (const i of ws) if (kinds[i] === 'cyborg' && dice[i] === 6) { bump('E6'); if (risky) chk('H1h-Rieso-el-6-mata-al-Cyborg', killed.indexOf(i) >= 0 && g.mats[i].stress === stress0[i], `${i}`); else chk('H1h-el-6-da-1-Estres', killed.indexOf(i) < 0 && g.mats[i].stress === stress0[i] + 1, `${i} ${g.mats[i].stress} ${stress0[i]}`); }
    else if (kinds[i] === 'cyborg') chk('H1h-sin-6-no-hay-Estres-ni-muerte', killed.indexOf(i) < 0 && g.mats[i].stress === stress0[i], '');
    else chk('H1h-el-Avatar-nunca-sufre-Estres-ni-muere', killed.indexOf(i) < 0 && g.mats[i].stress === stress0[i], '');
  const rewarded = win.length ? ws.filter(i => redeye ? kinds[i] === 'avatar' : kinds[i] === 'cyborg') : []; chk('H1g-Potenciamiento-a-los-Cyborgs-(Avatares-si-ojos-rojos)-solo-con-exito', IDS.every(i => !!g.mats[i].shadows.aug[shape] === (augOnly0[i] || rewarded.indexOf(i) >= 0)), '');
}
// ---------- F: Melma Domesticada vale como Potenciamiento al investigar (B9f/G1a) ----------
for (let k = 0; k < N; k++) {
  const g = newG(500 + k % 9); const shape = pick(SH); const card = { uid: 'R' + k, t: 'R', shape: 'engine', req: shape, nugget: false }; for (const id of IDS) { g.mats[id].shadows.aug = {}; g.mats[id].shadows.goo = {}; g.mats[id].slots.forEach(s => { s.busted = false; s.cyb = null; s.wcs = []; }); }
  const withAug = IDS.filter(() => rnd() < 0.2), withGoo = IDS.filter(() => rnd() < 0.2); for (const i of withAug) g.mats[i].shadows.aug[shape] = true; for (const i of withGoo) g.mats[i].shadows.goo[shape] = true;
  const dests = g.researchDests(pick(IDS), card); const mats = [...new Set(dests.map(d => d.v.mat))].sort(); const exp = [...new Set([...withAug, ...withGoo])].sort(); bump('F'); chk('G1a/B9f-Potenciamiento-o-Melma-Domesticada-de-esa-forma', JSON.stringify(mats) === JSON.stringify(exp), `${mats} vs ${exp}`);
}
// ---------- G: montaje de D3 (qué se resuelve) ----------
for (let k = 0; k < N; k++) {
  const g = newG(600 + k % 9); g.dozyear = ri(2, 9); g.assign = {}; g.goos = []; const gshapes = SH.filter(() => rnd() < 0.5); for (const s of gshapes) g.goos.push({ shape: s, born: rnd() < 0.5 ? g.dozyear : g.dozyear - ri(1, 2) });
  const wcUids = [11, 12]; const exp = new Set(); for (const id of IDS) if (rnd() < 0.6) { const t = pick(['wc', 'goo', 'preg', 'maint']); if (t === 'wc') { g.assign[id] = { k: 'wc', uid: pick(wcUids) }; } else if (t === 'goo' && gshapes.length) g.assign[id] = { k: 'goo', shape: pick(gshapes) }; else if (t === 'preg') g.assign[id] = { k: 'preg' }; else g.assign[id] = { k: 'maint', shape: 'engine', cell: 'x' }; }
  const eWc = new Set(), eGoo = new Set(); for (const id of IDS) { const a = g.assign[id]; if (!a) continue; if (a.k === 'wc') eWc.add(a.uid); if (a.k === 'goo') eGoo.add(a.shape); } for (const gg of g.goos) if (gg.born < g.dozyear) eGoo.add(gg.shape);
  const ePreg = IDS.filter(id => g.assign[id] && g.assign[id].k === 'preg'); const seen = { wc: [], goo: [], preg: [] }; g.findWorkcell = u => ({ card: { t: 'x' } }); g.workcellRoll = function* (j) { seen.wc.push(j.uid); }; g.gooRoll = function* (j) { seen.goo.push([j.shape, j.workers.length]); }; g.motherhoodRoll = function* (j) { seen.preg.push(j.workers[0]); };
  const salt = ri(0, 99); const r = run(g.phaseD3(), v => { const o = v.options.map(x => x.label).sort(); return v.options.find(x => x.label === o[hash('o' + salt) % o.length]).v; }); bump('G');
  chk('D3-se-resuelven-las-Workcells-con-Trabajadores-una-vez-cada-una', JSON.stringify(seen.wc.sort()) === JSON.stringify([...eWc].sort()), `${seen.wc} vs ${[...eWc]}`);
  chk('D3/H4-peleas-de-Goo-y-Goo-viejo-sin-Trabajadores-que-se-propaga', JSON.stringify(seen.goo.map(x => x[0]).sort()) === JSON.stringify([...eGoo].sort()) && seen.goo.every(([s, n]) => n === IDS.filter(id => g.assign[id] && g.assign[id].k === 'goo' && g.assign[id].shape === s).length), JSON.stringify(seen.goo));
  chk('H5-cada-Embarazo-se-resuelve', JSON.stringify(seen.preg.sort()) === JSON.stringify(ePreg.slice().sort()), '');
  const jobs = seen.wc.length + seen.goo.length + seen.preg.length; chk('D3-el-Comandante-elige-el-orden-si-hay-mas-de-una-celda', r.asked.filter(a => a.kind === 'rollOrder').length === Math.max(0, jobs - 1) && r.asked.every(a => a.who === g.helmIdeo()), `${r.asked.length} ${jobs}`);
}
chk('cobertura', N < 1000 || ((cnt.Bred || 0) > 100 && (cnt.Byellow || 0) > 100 && (cnt.Btie || 0) > 50 && (cnt.Bfail || 0) > 100 && (cnt.Ceat || 0) > 300 && (cnt.Cfuel || 0) > 100 && (cnt.Card || 0) > 30 && (cnt.Cbp || 0) > 100 && (cnt.Ewin || 0) > 300 && (cnt.Eoutbreak || 0) > 100 && (cnt.E6 || 0) > 100), JSON.stringify(cnt));
console.log(`oracle64: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
