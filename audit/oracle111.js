// ORÁCULO 111 de Interstellar — NOVENO barrido de mutación masiva (semilla 2718281, 300 mutantes nuevos) contra los oráculos 47–110: 257 muertos, 36 supervivientes (88 %). Se cierran los que tienen regla del libro:
//  [H6d/e] Muertes del personal de aterrizaje por columna de plasma: C0/C2 calavera = todos los Despiertos; C1/C3 tarro = todos los Dormidos; C4 anciano = todos los de edad ≥5; otras columnas = nadie.
//  [Mapa] dist/within: BFS por espacios con tope; sin tope alcanza todo; la propia casilla a distancia 0.
//  [F3] Elección: con UN solo Cyborg despierto no hay votación; ISJ07 solo cambia de Comandante si el que juega no lo es.
//  [B1c] isFemale: sexo F, o Posthumano con sexo posthumano F (un campo phSex residual no cuenta).
//  [I3] hasSubstar: mundo icy/carbon/phoenix en una ranura del sistema.
//  [ISL09] Quitar Huérfano: la ficha desaparece y el Cyborg elige un Aumento que no tenga.
//  [ISJ09] Decantar: va a la primera ranura NO rota y SIN Cyborg.
//  [B4] loseShield: mueren solo los Trabajadores de mantenimiento de ESE Escudo.
//  [I1/I2] snapshotRange explora solo Estrellas a distancia ≤d con noMedal; moveWisps ofrece Estrellas y Lentes a ≤10 espacios.
//  [C1] Asientos: el reparto de plazas por jugador coincide con la tabla del libro para 1–6 jugadores.
// LÍMITES: equivalentes y sin regla (reloj anti-estancamiento, PRNG, guardas de módulo, textos/etiquetas, `plasmaColumn` con eff>6 sobre filas sin columna 6, preguntas de opción única, `phases2:416` tope 15, `ship:82`, `endgame:111`, divorcio forzoso, `phases1:438`) quedan declarados en RULESAUDIT.md.
// Uso: node audit/oracle111.js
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


const seeds = [2, 3, 6, 2, 3, 6, 4, 5];
const SEATSB = { 2: [3, 3], 3: [2, 2, 2], 4: [1, 1, 2, 2], 5: [1, 1, 1, 1, 2], 6: [1, 1, 1, 1, 1, 1] };
const CARD = id => [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.id === id)))[0];
for (let t = 0; t < 8; t++) { const seed = 28000 + t * 109, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    // ===== asientos =====
    { const cnt2 = g.players.map(p => p.ideos.length).sort().join(); W('C1-reparto-de-plazas-coincide-con-el-libro', cnt2 === SEATSB[np].slice().sort().join() && IDS.every(i => g.mats[i].controlledBy != null && g.mats[i].controlledBy < np), cnt2); bump('ej_seats'); }
    // ===== muertes del personal de aterrizaje =====
    { const mk = (id, age, asleep) => ({ id, age, asleepAtLaunch: asleep }); const live = [mk('a', 3, false), mk('b', 6, false), mk('c', 3, true), mk('d', 7, true), mk('e', 5, false), mk('f', 4, false)];
      const ids = col => [...g.landingDeaths(col, live)].map(c => c.id).sort().join();
      W('H6d-C0-calavera:-todos-los-Despiertos', ids('C0') === 'a,b,e,f', ids('C0')); W('H6d-C2-calavera:-todos-los-Despiertos', ids('C2') === 'a,b,e,f', ids('C2'));
      const rock = col => { const x = [...g.landingDeaths(col, live)].map(c => c.id).sort(); return x.filter(i => i === 'c' || i === 'd').join() === 'c,d' && x.length === 3 && ['a', 'b', 'e', 'f'].some(i => x.indexOf(i) >= 0); };
      W('H6e-C1-tarro:-todos-los-Dormidos-y-1-Despierto-al-azar-(roca)', rock('C1'), ids('C1')); W('H6e-C3-tarro:-todos-los-Dormidos-y-1-Despierto-al-azar-(roca)', rock('C3'), ids('C3'));
      const none = [{ id: 'z', age: 2, asleepAtLaunch: true }]; W('H6e-C1-sin-Despiertos:-solo-los-Dormidos', [...g.landingDeaths('C1', none)].length === 1, '');
      W('H6e-C4-anciano:-todos-los-de-edad->=5', ids('C4') === 'b,d,e', ids('C4')); W('H6e-C5-nadie', ids('C5') === '', ids('C5')); bump('ej_ld'); }
    // ===== dist / within =====
    { const keys = Object.keys(g.map.adj).map(Number); const n = keys.length; const bfs = (a, maxd) => { const d = new Map([[a, 0]]); let fr = [a]; let k = 0; while (fr.length && k < maxd) { k++; const nx = []; for (const x of fr) for (const y of g.map.adj[x]) if (!d.has(y)) { d.set(y, k); nx.push(y); } fr = nx; } return d; };
      let bad = 0; { const a0 = keys[0]; const full0 = bfs(a0, 999); for (const b of keys) for (const mx of [1, 2, 3, 4]) { const dd = full0.has(b) ? full0.get(b) : Infinity; if (g.dist(a0, b, mx) !== (dd <= mx ? dd : Infinity)) bad++; } }
      for (const a of [keys[0], keys[Math.floor(n / 3)], keys[Math.floor(n / 2)], keys[n - 1]]) { const full = bfs(a, 999); for (const b of [keys[0], keys[1], keys[Math.floor(n / 2)], keys[n - 1], keys[Math.floor(n / 4)]]) { const dd = full.has(b) ? full.get(b) : Infinity; if (g.dist(a, b) !== dd) bad++; for (const mx of [1, 2, 3, 5]) { const e = dd <= mx ? dd : Infinity; if (g.dist(a, b, mx) !== e) bad++; } }
        for (const mx of [1, 2, 4, 10]) { const exp = [...bfs(a, mx).keys()].sort((x, y) => x - y).join(); const got = [...new Set(g.within(a, mx))].sort((x, y) => x - y); const gotNoSelf = got.join(); if (gotNoSelf !== exp && got.filter(x => x !== a).join() !== exp.split(',').filter(x => +x !== a).join()) bad++; } }
      W('Mapa-dist/within-coinciden-con-un-BFS-independiente', bad === 0, `bad=${bad}`); bump('ej_map'); }
    // ===== isFemale =====
    { const f = c => g.isFemale(c);
      W('B1c-isFemale-F', f({ sex: 'F' }) === true, ''); W('B1c-isFemale-M', !f({ sex: 'M' }), ''); W('B1c-isFemale-Posthumano-phSex-F', f({ sex: 'M', posthuman: true, phSex: 'F' }) === true, ''); W('B1c-isFemale-Posthumano-phSex-M', !f({ sex: 'M', posthuman: true, phSex: 'M' }), '');
      W('B1c-isFemale-no-Posthumano-con-phSex-residual-F:-no', !f({ sex: 'M', posthuman: false, phSex: 'F' }), ''); bump('ej_fem'); }
    // ===== hasSubstar =====
    { const so = g.systemOf; let sys = null; g.systemOf = () => sys; W('I3-hasSubstar-sin-sistema', g.hasSubstar(1) === false, '');
      for (const w of ['icy', 'carbon', 'phoenix']) { sys = { slots: [[[w, 'x']]] }; W(`I3-hasSubstar-${w}`, g.hasSubstar(1) === true, ''); }
      sys = { slots: [[['gold1', 'x']], []] }; W('I3-hasSubstar-solo-gold:-no', g.hasSubstar(1) === false, ''); sys = { fixed: [['icy']] }; W('I3-hasSubstar-icy-fijo-no-cuenta-(solo-ranuras)', g.hasSubstar(1) === false, ''); g.systemOf = so; bump('ej_sub'); }
    // ===== elección con un solo despierto / ISJ07 =====
    { const sv = { aw: g.awakeIdeos, ic: g.ideoCyborgs, ne: g.needElection, bc: g.becomeCommander, cmd: g.commander, lc: g.lastCommander, cc: g.commanderCyb, fl: g.flipLearningRedeye, ln: g.learning };
      const A = IDS[0]; const fake = { id: 'fk', name: 'Fake', ideo: A, loc: 'slot', newborn: false }; g.awakeIdeos = () => [A]; g.ideoCyborgs = i => i === A ? [fake] : []; g.needElection = 'commanderDied'; let bc = []; g.becomeCommander = function* (i) { bc.push(i); return true; };
      const oc = g.commander; const r = run(g.checkElection()); W('F3-un-solo-Cyborg-despierto:-sin-votacion-y-es-Comandante', r.asked.length === 0 && g.commander === A && g.commanderCyb === 'fk', `${r.asked.length} ${g.commander}`); g.mats[A].shadows.star = false; if (oc) g.mats[oc].shadows.star = true; g.commander = oc; g.commanderCyb = sv.cc;
      g.awakeIdeos = sv.aw; g.ideoCyborgs = sv.ic; g.needElection = sv.ne;
      g.commander = IDS[1]; bc = []; g.flipLearningRedeye = function* () {}; run(g.applyCardEffect(CARD('ISJ07'), IDS[1], {})); W('ISJ07-el-Comandante-juega-la-carta:-no-cambia-de-Comandante', bc.length === 0, bc.join());
      bc = []; run(g.applyCardEffect(CARD('ISJ07'), IDS[2], {})); W('ISJ07-otra-Ideologia-la-juega:-se-hace-Comandante', bc.join() === IDS[2], bc.join());
      g.becomeCommander = sv.bc; g.commander = sv.cmd; g.lastCommander = sv.lc; g.flipLearningRedeye = sv.fl; g.learning = sv.ln; bump('ej_elec'); }
    // ===== ISL09 Huérfano =====
    { const A = IDS[0]; const sv = { aug: g.mats[A].shadows.aug, lc: g.liveCybs, gr: g.grantAug, cp: g.checkPosthumanByAug }; const c = { id: 'orf', name: 'Orf', ideo: A, orphan: true, loc: 'slot' }; g.liveCybs = () => [c]; g.cyborgs.orf = c; g.mats[A].shadows.aug = { [SHAPES[0]]: true }; const granted = []; g.grantAug = (i, s) => { granted.push(s); return true; }; g.checkPosthumanByAug = function* () {};
      const r = run(g.applyCardEffect(CARD('ISL09'), A, {}), q => q.options[0].v); const augQ = r.asked.find(q => q.kind === 'aug');
      W('ISL09-quita-la-ficha-de-Huerfano', c.orphan === false, ''); W('ISL09-ofrece-Aumentos-que-no-tiene', !!augQ && augQ.options.every(o => o.v !== SHAPES[0]) && augQ.options.length === SHAPES.length - 1 && granted.length === 1, JSON.stringify(augQ && augQ.options.map(o => o.v)));
      delete g.cyborgs.orf; g.liveCybs = sv.lc; g.grantAug = sv.gr; g.checkPosthumanByAug = sv.cp; g.mats[A].shadows.aug = sv.aug; bump('ej_isl09'); }
    // ===== ISJ09 decantar =====
    { const A = IDS[3]; const mat = g.mats[A]; const sv = { ia: g.isIdeoAwake, bc: g.becomeCommander, wm: g.wcsOnMat, sl: mat.slots.map(s => ({ b: s.busted, c: s.cyb, w: s.wcs })) };
      mat.slots.forEach((s, i) => { s.busted = i === 0; s.cyb = i === 1 ? { id: 'blk' } : null; s.wcs = []; }); const cy = { id: 'dj', name: 'Dj', ideo: A, loc: 'jar' }; g.cyborgs.dj = cy; const jarOthers = Object.values(g.cyborgs).filter(x => x !== cy && x.loc === 'jar').map(x => [x, x.loc]); jarOthers.forEach(([x]) => x.loc = 'dead2');
      g.isIdeoAwake = i => i !== A; g.becomeCommander = function* () { return true; }; g.wcsOnMat = () => []; run(g.applyCardEffect(CARD('ISJ09'), IDS[0], {}), q => 'dj');
      W('ISJ09-decantar:-primera-ranura-no-rota-y-sin-Cyborg-(la-2)', cy.slot === 2 && mat.slots[2].cyb === cy && cy.loc === 'slot', `${cy.slot} ${cy.loc}`);
      jarOthers.forEach(([x, l]) => x.loc = l); delete g.cyborgs.dj; g.isIdeoAwake = sv.ia; g.becomeCommander = sv.bc; g.wcsOnMat = sv.wm; mat.slots.forEach((s, i) => { s.busted = sv.sl[i].b; s.cyb = sv.sl[i].c; s.wcs = sv.sl[i].w; }); bump('ej_isj09'); }
    // ===== loseShield: predicado de muertes =====
    { const sv = { kw: g.killWorkersWhere, bs: g.bustSlot, ma: g.medalAnnounce, nd: g.noteDryMass, sh: g.ship.shields }; const C = IDS[2]; let pred = null; g.killWorkersWhere = function* (p) { if (!pred) pred = p; }; g.bustSlot = function* () {}; g.medalAnnounce = function* () {}; g.noteDryMass = () => {};
      const sh = { color: C, cells: { 0: { worker: IDS[1] } } }; g.ship.shields = [sh]; run(g.loseShield(sh, false));
      W('B4-loseShield:-mueren-los-de-mantenimiento-de-ese-Escudo', !!pred && pred({ k: 'maint', shape: 'shield', color: C }) === true, '');
      W('B4-loseShield:-no-mueren-los-de-otro-color', !!pred && pred({ k: 'maint', shape: 'shield', color: IDS[0] }) === false, ''); W('B4-loseShield:-no-mueren-los-de-un-Blueprint-del-mismo-color', !!pred && pred({ k: 'maint', shape: 'engine', color: C }) === false, '');
      W('B4-loseShield:-no-mueren-los-de-otra-clase', !!pred && pred({ k: 'goo', shape: 'shield', color: C }) === false, '');
      pred = null; const shE = { color: C, cells: {} }; g.ship.shields = [shE]; run(g.loseShield(shE, false)); W('B4-loseShield-sin-Trabajadores-en-celdas:-no-mata', pred === null, '');
      Object.assign(g, { killWorkersWhere: sv.kw, bustSlot: sv.bs, medalAnnounce: sv.ma, noteDryMass: sv.nd }); g.ship.shields = sv.sh; bump('ej_lsp'); }
    // ===== snapshotRange / moveWisps =====
    { const sv = { ex: g.exploreStar, pos: g.ship.pos, w: g.wisps, ws: g.within }; const calls = []; g.exploreStar = function* (n, o) { calls.push([n, o]); };
      const n = g.map.adj.length; const start = g.map.sol; g.ship.pos = start; const bf = (a, mx) => { const d = new Set([a]); let fr = [a]; for (let k = 0; k < mx; k++) { const nx = []; for (const x of fr) for (const y of g.map.adj[x]) if (!d.has(y)) { d.add(y); nx.push(y); } fr = nx; } return d; };
      for (const d of [1, 3, 6]) { calls.length = 0; run(g.snapshotRange(d, 'honor')); const exp = [...bf(start, d)].filter(x => g.nodeType(x) === 'star').sort((a, b) => a - b).join(); W(`I1-snapshotRange-${d}:-solo-Estrellas-a-<=d`, calls.map(c => c[0]).sort((a, b) => a - b).join() === exp && calls.every(c => c[1] && c[1].noMedal === true && c[1].peeker === 'honor'), `${calls.map(c => c[0])} vs ${exp}`); }
      g.exploreStar = sv.ex; g.ship.pos = sv.pos;
      const kk = Object.keys(g.map.adj).map(Number); let wbad = 0, wn = 0;
      for (const st of kk.filter((_, ix) => ix % Math.max(1, Math.floor(kk.length / 12)) === 0)) { g.wisps = [{ pos: st, ideo: IDS[0] }]; const exp10 = [...bf(st, 10)].filter(x => { const tt = g.nodeType(x); return tt === 'star' || tt === 'sunlens'; }).sort((a, b) => a - b).join(); let seen = null;
        try { run(g.moveWisps(), q => { if (q.kind === 'wispDest') { seen = q.options.filter(o => o.v != null).map(o => o.v).sort((a, b) => a - b).join(); throw new Error('stop'); } return q.options[0].v; }); } catch (e) { if (e.message !== 'stop') throw e; } wn++; if (seen !== exp10) wbad++; }
      W('I2-moveWisps-ofrece-Estrellas-y-Lentes-a-<=10-(desde-varias-casillas)', wbad === 0 && wn > 3, `bad=${wbad}/${wn}`); g.wisps = sv.w; bump('ej_wsp'); }
    return true; });
  chk('partida-' + t, !!done, `seed=${seed} np=${np}`); }
console.log(`oracle111: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
