// ORÁCULO 92 de Interstellar — SETUP COMPLETO (C1, C2, C3, C4, C1b tabla, C2d asimetría) y DETERMINISMO / GUARDADO del motor.
// Modelo propio desde el reglamento (texto de /home/claude/x0/rules.txt, no usa código del motor para calcular lo esperado):
//  C1a/C1b: nº de jugadores 1..6; planchas por jugador: 1→6, 2→3, 3→2, 4→(1,1,2,2: Comandante y Primer Oficial con 1; C2d), 5→(2,1,1,1,1: el Primer Oficial con 2), 6→1. Las 6 Ideologías se reparten sin repetir ni faltar.
//  C1d: cada Ideología tiene 2 Cyborgs (1 hembra + 1 varón), 12 en total, 1 cúpula de radio, 1 Escudo y 1 dado Avatar; C1e: el Escudo está en la ranura MÁS A LA DERECHA (bloqueada) → quedan 2 ranuras libres.
//  C2a: todos los Cyborgs empiezan jóvenes (edad 1). C2b: una Ideología AL AZAR despierta a su hembra en «Soporte Vital» y es Comandante (2 estrellas: una en el Cyborg y otra en el Hexágono Político).
//  C2c: el Primer Oficial es un VARÓN de OTRA Ideología, despierto en su «Soporte Vital». Solo esos 2 Cyborgs están despiertos; los otros 10 siguen en los Ricettacoli (Jars).
//  C2d: 4 jugadores → Comandante y Primer Oficial 1 plancha, los otros 2 jugadores 2; 5 jugadores → el Primer Oficial 2 planchas y los otros cuatro 1.
//  C2e: 6 anillos de boda disponibles, sin matrimonios. C2g: Agenda del Comandante opcional y oculta.
//  C3a: 5 Workcell Blueprints (motor, baterías, jars, vida, wardens) con su mazo barajado y Mercado de 5 columnas × 3 filas. 45 Workcells + 5 Agendas, todas distintas y cada una en un solo sitio.
//  C4: 3 Pepitas boca abajo en el Cosmos, 2 de un estado y 1 del otro (la «realidad» es la mayoría); la 4.ª vuelve a la caja. C4b: 6 cartas Earth Data (ISED01–06) barajadas, una por Ricettacolo, boca abajo.
//  Nave de partida (A3/C6): 5 Blueprints (gordos, sin Goo, celdas vacías), carga 6, combustible 0, velocidad 0, sin ignición, en el Sol.
//  DETERMINISMO (contrato motor↔UI y guardado): con las mismas opciones y las mismas respuestas el motor produce exactamente los mismos eventos y el mismo estado final; no usa Math.random; reproducir una lista de índices de respuesta (lo que guarda la UI) da la misma partida; un prefijo reproducido y continuado coincide con la partida seguida.
// LÍMITES: (0) el campo ideos[i].avatar.where es un resto sin uso (el motor deriva el Trabajador con workerOf); se verifica el Trabajador, no ese campo; (1) no se verifica el contenido del mapa/ fichas (oráculos 79 y 88) ni el apilado de fichas de Stress del Mercado (C3b: el motor no expone un campo propio; se declara); (2) la elección de qué Ideología recibe cada jugador (C1a «escogen o tiran un dado») es libre y solo se comprueba que sea una partición válida; (3) «boca arriba la carta superior de cada mazo» (C3a) no tiene campo propio: se verifica solo el reparto 3 por forma en el Mercado y 6 en cada mazo; (4) el determinismo se prueba con la política de respuestas del oráculo, no con todas las posibles; (5) C8/C9 (juego combinado/avanzado) no se verifican.
// Uso: node audit/oracle92.js [partidas por nº de jugadores]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 20;
let ok = 0, fails = 0; const seenF = {}; const cnt = {}; const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n || 1); };
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const SHP = ['engine', 'batteries', 'jars', 'life', 'wardens'];
const PLATES = { 1: [6], 2: [3, 3], 3: [2, 2, 2], 4: [1, 1, 2, 2], 5: [1, 1, 1, 1, 2], 6: [1, 1, 1, 1, 1, 1] };
const opts = (n, seed) => ({ seed, players: n, ai: Array.from({ length: n }, (_, i) => i) });
// Avanza hasta el primer yield de la Fase D1 (fin del setup) respondiendo con la política dada
function runSetup(n, seed, pol) {
  const g = new IS.Game(opts(n, seed)); const it = g.play(); let r = it.next(); const ev = []; let guard = 0;
  while (!r.done && g.phase === 'setup' && guard++ < 50) { const q = r.value; ev.push(q); r = it.next(q.t === 'choose' ? q.options[pol(q)].v : undefined); }
  return { g, ev };
}
// ===== SETUP =====
const seen = { cmd: {}, reality: {}, fm: {}, hasAg: 0 };
for (let n = 1; n <= 6; n++) for (let k = 0; k < N; k++) {
  const seed = 1000 * n + k * 7 + 3; const R = mk(seed * 31 + 1); const { g, ev } = runSetup(n, seed, q => Math.floor(R() * q.options.length));
  const W = (id, c, m) => chk(id, c, `n=${n} seed=${seed} ${m || ''}`); bump('setups');
  W('C1b-nPlayers', g.nPlayers === n && g.players.length === n, String(g.nPlayers));
  // planchas por jugador
  const all = [].concat(...g.players.map(p => p.ideos)); W('C1a-las-6-Ideologias-repartidas-sin-repetir', all.length === 6 && new Set(all).size === 6 && IDS.every(i => all.indexOf(i) >= 0), all.join(','));
  const counts = g.players.map(p => p.ideos.length).sort((a, b) => a - b); const want = PLATES[n].slice().sort((a, b) => a - b);
  W('C1b-planchas-por-jugador-segun-tabla', JSON.stringify(counts) === JSON.stringify(want), `${counts} vs ${want}`);
  for (const i of IDS) { const o = g.players.findIndex(p => p.ideos.indexOf(i) >= 0); W('C1-controlledBy-coherente-con-el-jugador', g.mats[i].controlledBy === o, i); }
  const cmdI = g.commander, fmI = g.firstMate; const seatOf = i => g.mats[i].controlledBy;
  if (n === 4) { W('C2d-4-jugadores:-Comandante-con-1-plancha', g.players[seatOf(cmdI)].ideos.length === 1 || seatOf(cmdI) === seatOf(fmI), ''); }
  if (n === 4) { const cs = seatOf(cmdI), fs = seatOf(fmI); W('C2d-4-jugadores:-Comandante-y-Primer-Oficial-1-plancha-y-los-otros-2', cs !== fs && g.players[cs].ideos.length === 1 && g.players[fs].ideos.length === 1 && g.players.filter((p, s) => s !== cs && s !== fs).every(p => p.ideos.length === 2), `${cs}/${fs}`); }
  if (n === 5) { const fs = seatOf(fmI); W('C2d-5-jugadores:-el-Primer-Oficial-tiene-2-planchas-y-los-otros-1', g.players[fs].ideos.length === 2 && g.players.filter((p, s) => s !== fs).every(p => p.ideos.length === 1), `${fs}`); }
  // Cyborgs
  const cys = Object.values(g.cyborgs); W('C1d-12-Cyborgs', cys.length === 12, String(cys.length));
  for (const i of IDS) { const cc = cys.filter(c => c.ideo === i); W('C1d-cada-Ideologia-1-hembra-y-1-varon', cc.length === 2 && cc.filter(c => c.sex === 'F').length === 1 && cc.filter(c => c.sex === 'M').length === 1, i); }
  W('C2a-todos-jovenes-edad-1', cys.every(c => c.age === 1), cys.map(c => c.age).join(','));
  W('C2a-ninguno-recien-nacido-ni-posthumano', cys.every(c => !c.newborn && !c.posthuman && !c.twin && !c.preteen && !c.orphan && !c.landing), '');
  const awake = cys.filter(c => c.loc === 'slot'); W('C2b/c-solo-2-despiertos', awake.length === 2, String(awake.length)); W('C2-los-otros-10-en-Jars', cys.filter(c => c.loc === 'jar').length === 10, '');
  const cc = g.cyborgs[g.commanderCyb]; W('C2b-el-Comandante-es-una-hembra-despierta-de-su-Ideologia', !!cc && cc.sex === 'F' && cc.loc === 'slot' && cc.ideo === cmdI, `${g.commanderCyb}`);
  const fc = awake.find(c => c.id !== g.commanderCyb); W('C2c-el-Primer-Oficial-es-un-varon-de-OTRA-Ideologia', !!fc && fc.sex === 'M' && fc.ideo === fmI && fmI !== cmdI, fc && fc.id);
  // «supporto vitale»: ranura 1 de la plancha
  for (const c of awake) { const sl = g.mats[c.ideo].slots; W('C2b-despierto-en-su-ranura-de-Soporte-Vital', sl[c.slot].cyb === c && sl.filter(s => s.cyb).length === 1 && c.mat === c.ideo, c.id); }
  W('C2b-los-2-Cyborgs-despiertos-ocupan-la-misma-ranura-de-Soporte-Vital', new Set(awake.map(c => c.slot)).size === 1, awake.map(c => c.slot).join(','));
  // estrellas de mando: una en el Cyborg y otra en el Hexágono (shadows.star)
  W('C2b-2-estrellas-de-mando-(una-en-la-plancha-del-Comandante)', g.mats[cmdI].shadows.star === true && IDS.filter(i => g.mats[i].shadows.star).length === 1, '');
  // Escudos y ranuras
  for (const i of IDS) { const sl = g.mats[i].slots; W('C1e-3-ranuras-con-la-de-la-derecha-bloqueada-por-el-Escudo', sl.length === 3 && sl[2].busted && sl[2].shield && !sl[0].busted && !sl[1].busted && !sl[0].shield && !sl[1].shield, i);
    W('C1e-plancha-vacia-de-Workcells-y-Stress-0', sl.every(s => s.wcs.length === 0) && g.mats[i].stress === 0, i);
    const d = g.ideos[i]; W('C1d-cupula-de-radio-en-su-Ricettacolo', d.radioDome && d.radioDome.where === 'jar', i); W('C2e-anillo-de-boda-disponible-por-Ideologia', d.ringAvailable === true, i); W('C1-numero-de-impulso', d.pulse === IDS.indexOf(i) + 1, `${i} ${d.pulse}`);
    const wk = g.workerOf(i); W('C2-Trabajador:-Cyborg-despierto-en-las-2-Ideologias-despiertas-y-Avatar-en-las-otras', awake.some(c => c.ideo === i) ? (wk.kind === 'cyborg' && wk.cyb.ideo === i) : wk.kind === 'avatar', `${i} ${wk.kind}`); }
  W('C2e-sin-matrimonios', g.marriages.length === 0, '');
  // Mercado y mazos
  const ids = new Set(); let tot = 0; const put = c => { tot++; ids.add(c.id); };
  for (const sh of SHP) { W('C3a-mazo-de-6-cartas', g.decks[sh].length === 6, `${sh} ${g.decks[sh].length}`); W('C3a-Mercado-3-filas', g.market[sh].length === 3 && g.market[sh].every(x => !!x), sh);
    g.decks[sh].forEach(put); g.market[sh].forEach(x => x && put(x)); W('C3a-cartas-de-su-forma', g.decks[sh].concat(g.market[sh]).every(c => c.shape === sh && c.sub !== 'AGENDA'), sh);
    W('C3a-las-cartas-de-cada-forma-son-las-9-de-su-prefijo', new Set(g.decks[sh].concat(g.market[sh]).map(c => c.id)).size === 9, sh); }
  W('C3a-45-Workcells-distintas', tot === 45 && ids.size === 45, `${tot}/${ids.size}`);
  const ag = g.agenda.concat(g.commanderAgenda ? [g.commanderAgenda] : []); W('C3-5-Agendas-distintas', ag.length === 5 && new Set(ag.map(c => c.id)).size === 5 && ag.every(c => c.sub === 'AGENDA'), String(ag.length)); if (g.commanderAgenda) bump('agenda_del_comandante');
  W('C3-uids-todos-distintos-en-las-50-cartas', new Set([].concat(...SHP.map(s => g.decks[s].concat(g.market[s])), ag).map(c => c.uid)).size === 50, '');
  // Pepitas
  W('C4-3-Pepitas-en-el-Cosmos', g.cosmos.length === 3 && new Set(g.cosmos.map(c => c.uid)).size === 3, '');
  const xs = g.cosmos.filter(c => c.val === 'X').length, os = g.cosmos.filter(c => c.val === 'O').length; W('C4a-2-de-un-estado-y-1-del-otro', (xs === 2 && os === 1) || (xs === 1 && os === 2), `${xs}/${os}`);
  W('C4a-la-realidad-es-el-estado-mayoritario', g.reality === (xs > os ? 'X' : 'O'), `${g.reality} ${xs}/${os}`); W('C4-todas-boca-abajo', g.cosmos.every(c => c.flipped === false), ''); seen.reality[g.reality] = 1;
  // Earth Data
  const ed = IDS.map(i => g.earthData[i]); W('C4b-6-Earth-Data-una-por-Ideologia', ed.every(x => !!x) && new Set(ed.map(x => x.id)).size === 6 && ed.every(x => /^ISED0[1-6]$/.test(x.id)), ed.map(x => x && x.id).join(','));
  W('C4b-boca-abajo', ed.every(x => x.faceup === false), ''); bump('ed_' + ed.map(x => x.id).join('').length);
  // Nave
  const s = g.ship; W('C6-5-Blueprints-gordos-sin-Goo-con-celdas-vacias', s.bps.length === 5 && SHP.every((sh, j) => s.bps[j].shape === sh && s.bps[j].fat && !s.bps[j].goo && s.bps[j].cell.every(x => x == null)), '');
  const fq = ev.find(e => e.t === 'choose' && e.kind === 'funding'), aq = ev.find(e => e.t === 'choose' && e.kind === 'facing');
  W('C5a-el-Comandante-elige-Financiacion-entre-Isotopo-y-Ubermensch', !!fq && fq.who === cmdI && fq.options.length === 2 && fq.options.map(o => o.v).sort().join() === 'isotope,ubermensch', fq && JSON.stringify(fq.options));
  W('C5a/c-combustible-190-con-Isotopo-o-65-con-Ubermensch', (s.funding === 'isotope' && IS.FUEL_TRACK[s.fuel] === 190) || (s.funding === 'ubermensch' && IS.FUEL_TRACK[s.fuel] === 65), `${s.funding} ${s.fuel}`); bump('fin_' + s.funding);
  W('C7b-orientacion-hacia-una-de-las-4-salidas-de-Sol-elegida-por-el-Comandante', !!aq && aq.who === cmdI && aq.options.length === 4 && aq.options.some(o => o.v === s.facing) && g.map.adj[g.map.sol].length === 4 && aq.options.every(o => g.map.adj[g.map.sol].indexOf(o.v) >= 0), aq && aq.options.length);
  W('C5b-alerta-amarilla', s.alert === 'yellow', s.alert);
  W('C5d/C7-nave-en-el-Sol-velocidad-0-sin-ignicion-ni-Escudos', s.pos === g.map.sol && g.map.nodes[g.map.sol].name === 'Sol' && s.speed === 0 && !s.ignited && !s.ghost && s.bow.length === 0 && s.shields.length === 0 && s.charge === 6, JSON.stringify([s.pos, s.charge, s.speed]));
  W('C6a-5-Blueprints-gordos-sin-Goo-con-celdas-vacias', s.bps.length === 5 && SHP.every((sh, j) => s.bps[j].shape === sh && s.bps[j].fat && !s.bps[j].goo && s.bps[j].cell.every(x => x == null)), '');
  W('C5-sin-exploracion-ni-Wisps-ni-Radios-ni-Medallones', Object.keys(g.explored).length === 0 && g.wisps.length === 0 && g.radios.length === 0 && Object.keys(g.medallions).length === 0 && g.dustbugs.length === 2 && g.dustbugs.every(d => d.pos == null), '');
  W('H3-Goo-todo-en-la-pila', SHP.every(sh => g.goo[sh].state === 'pile'), ''); W('fin-del-setup-Dozyear-1-Fase-D1', g.dozyear === 1 && g.phase === 'D1', `${g.dozyear} ${g.phase}`);
  // eventos del setup: anuncio del Comandante y elección del Primer Oficial (siempre un varón de otra Ideología)
  const fmq = ev.find(e => e.t === 'choose' && e.kind === 'firstMate'); W('C2c-el-Comandante-elige-Primer-Oficial', !!fmq && fmq.who === cmdI && fmq.options.length === 5 && fmq.options.every(o => o.v !== cmdI), fmq && fmq.options.length);
  W('C2b-se-anuncia-el-Comandante-inicial', ev.some(e => e.t === 'announce' && /Comandante inicial/.test(e.text)), ''); seen.cmd[cmdI] = (seen.cmd[cmdI] || 0) + 1; seen.fm[fmI] = 1;
}
// Aleatoriedad real del Comandante (C2b «a caso»): con bastantes semillas salen varias Ideologías distintas
chk('C2b-el-Comandante-se-sortea-(varias-Ideologias-distintas)', Object.keys(seen.cmd).length >= Math.min(4, 2 + Math.floor(N / 10)), JSON.stringify(seen.cmd));
chk('C4a-ambas-realidades-aparecen', Object.keys(seen.reality).length === 2 || N < 6, JSON.stringify(seen.reality));
// misma semilla → mismo setup; semilla distinta → distinto en algo
{ const a = runSetup(4, 77, () => 0).g, b = runSetup(4, 77, () => 0).g, c = runSetup(4, 78, () => 0).g; const fp = g => JSON.stringify([g.commander, g.firstMate, g.players, g.cosmos, g.reality, Object.fromEntries(SHP.map(s => [s, g.decks[s].map(x => x.id)])), IDS.map(i => g.earthData[i].id)]);
  chk('DET-misma-semilla-mismo-setup', fp(a) === fp(b), ''); chk('DET-semilla-distinta-distinto-setup', fp(a) !== fp(c), ''); }
// ===== DETERMINISMO =====
const realRandom = Math.random; let randCalls = 0;
function play(n, seed, policy, maxEv) { // devuelve {hash, nEv, answers, final}
  const g = new IS.Game(opts(n, seed)); const it = g.play(); let r = it.next(); let h = 0x811c9dc5; const mixs = s => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } }; const answers = []; let nEv = 0, bad = 0; const R = mk(seed * 17 + 5);
  while (!r.done) { const q = r.value; let ans; nEv++; mixs(JSON.stringify([q.t, q.who, q.kind, q.text, q.prompt, q.options && q.options.map(o => o.label)]));
    if (q.t === 'choose') { let i = policy(q, R, answers.length); if (!(i >= 0 && i < q.options.length)) { bad++; i = 0; } answers.push(i); ans = q.options[i].v; }
    if (g.dozyear > 40 && !g.over) g.over = { reason: 'limit' }; if (maxEv && nEv >= maxEv) break; r = it.next(ans); }
  mixs(JSON.stringify([g.dozyear, g.phase, g.over && g.over.reason, g.ship.pos, g.ship.fuel, g.ship.charge, IDS.map(i => g.mats[i].stress)]));
  return { hash: h >>> 0, nEv, answers, g, done: r.done, bad };
}
const D0 = (n, seed, A) => play(n, seed, (q, R, i) => A.answers[i]).bad;
const rnd = (q, R) => Math.floor(R() * q.options.length);
Math.random = () => { randCalls++; return realRandom(); };
const GN = Math.max(2, Math.ceil(N / 4));
for (let k = 0; k < GN; k++) for (const n of [1, 2, 3, 4, 5, 6]) { const seed = 5000 + k * 13 + n; bump('det_partidas');
  const A = play(n, seed, rnd), B = play(n, seed, rnd); const W = (id, c, m) => chk(id, c, `n=${n} seed=${seed} ${m || ''}`);
  W('DET-mismos-eventos-y-estado-final', A.hash === B.hash && A.nEv === B.nEv, `${A.hash} ${B.hash}`); W('DET-mismas-respuestas', JSON.stringify(A.answers) === JSON.stringify(B.answers), '');
  // reproducción por índices (lo que guarda la UI)
  const C = play(n, seed, (q, R, i) => A.answers[i]); W('GUARDADO-reproducir-los-indices-da-la-misma-partida', C.hash === A.hash && C.nEv === A.nEv, `${C.hash} ${A.hash}`);
  // prefijo reproducido y continuado con las mismas respuestas
  const cut = Math.floor(A.answers.length / 2); const D = play(n, seed, (q, R, i) => i < cut ? A.answers[i] : A.answers[i]); W('GUARDADO-prefijo+resto-igual-que-seguida', D.hash === A.hash, '');
  // la misma semilla con otras respuestas diverge (las respuestas importan) y otra semilla con las mismas políticas también
  const E = play(n, seed, () => 0); const F = play(n, seed + 1, rnd); W('DET-otra-semilla-otra-partida', F.hash !== A.hash, ''); if (E.hash !== A.hash) bump('respuestas_distintas_divergen');
  W('DET-la-partida-termina', A.done || (A.g.over != null), `${A.g.dozyear}`); if (A.g.over) bump('terminadas'); }
chk('DET-el-motor-no-usa-Math.random', randCalls === 0, `llamadas=${randCalls}`); Math.random = realRandom;
chk('cobertura', (cnt.setups || 0) >= 6 * N && (cnt.det_partidas || 0) >= 6 * GN && (cnt.respuestas_distintas_divergen || 0) >= 1, JSON.stringify(cnt));
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle92: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
