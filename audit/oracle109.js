// ORÁCULO 109 de Interstellar — SÉPTIMO barrido de mutación masiva (semilla 424242, 300 mutantes nuevos) contra los oráculos 47–108: 259 muertos, 39 supervivientes (87 %). Se cierran los que tienen regla del libro:
//  [D7b] Arcinemigos: se suma 1 Estrés a ambos si las dos Ideologías opuestas están despiertas, también cuando una es la primera de la lista de despiertas (índice 0).
//  [I3/E2] Goldilocks = mundo «gold…» en una ranura o la Tierra fija; Gigante Gaseoso = mundo «icy» en ranura o fijo; no se confunden entre sí.
//  [ISED01] MHD Surfing Wings: el Comandante puede decelerar 1 paso solo con la carta boca arriba, velocidad >0 y últimas casillas movidas ≥ 2.
//  [H6/C4] Plasma C4 mata a todos los Cyborgs de edad ≥5 de la nave (plaza o tarro), no a los jóvenes ni a los aterrizados.
//  [B1/D4] Perder un Blueprint mata a los Trabajadores de SU mantenimiento y de SU Goo, no de otros.
//  [B6b] placeWorkcell: ranura rota, con Cyborg o con 2 Workcells no es válida; con 1 sí.
//  [I5] airOf: la ficha de aire propia de la ranura (incluso nula) manda sobre la del sistema.
//  [E6/H1] takeNuggetFrom: saca exactamente 1 Nugget (proa o plancha ajena) y lo pone en la Sombra del Ingeniero.
//  [H1g/E6c] Asimilación Posthumana: la placa va a una ranura liberada no rota ni ocupada; si no hay, a cualquier ranura libre no rota.
// LÍMITES: equivalentes y sin regla (reloj anti-estancamiento, PRNG, guardas de módulo, textos/etiquetas, `dryMass` duplicado de core.js, tope 12 de bucles, `isototal` sin empates, preguntas de opción única, `rules:23`) quedan declarados en RULESAUDIT.md.
// Uso: node audit/oracle109.js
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


const seeds = [2, 3, 6, 2, 3, 6];
for (let t = 0; t < 6; t++) { const seed = 26000 + t * 103, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    // ===== Arcinemigos con la pareja en cualquier posición de la lista de despiertas =====
    { const sv = { aw: g.awakeIdeos, ia: g.isIdeoAwake, wis: g.wisdom, mar: g.marriages, st: IDS.map(i => g.mats[i].stress), el: g.endOfD7Wisdoms, rm: g.resetMarket, gg: g.ghostGlitch };
      g.marriages = []; g.wisdom = () => false; g.endOfD7Wisdoms = function* () {}; g.resetMarket = () => {}; g.ghostGlitch = function* () {};
      const trial = awake => { IDS.forEach(i => g.mats[i].stress = 0); g.awakeIdeos = () => awake.slice(); g.isIdeoAwake = i => awake.indexOf(i) >= 0; run(g.phaseD7()); return IDS.map(i => g.mats[i].stress).join(''); };
      for (const [a, b] of [[0, 3], [1, 4], [2, 5]]) {
        const exp = IDS.map((_, k) => (k === a || k === b) ? 1 : 0).join('');
        W(`D7b-arcinemigos-${a}-${b}-despiertas`, trial([IDS[a], IDS[b]]) === exp, trial([IDS[a], IDS[b]]));
        W(`D7b-arcinemigos-${a}-${b}-despiertas-en-orden-inverso`, trial([IDS[b], IDS[a]]) === exp, trial([IDS[b], IDS[a]]));
        W(`D7b-solo-una-del-par-despierta:-sin-Estres-${a}`, trial([IDS[a]]) === '000000' && trial([IDS[b]]) === '000000', trial([IDS[a]]));
      }
      W('D7b-no-arcinemigos-(adyacentes)-despiertas:-sin-Estres', trial([IDS[0], IDS[1]]) === '000000', trial([IDS[0], IDS[1]]));
      W('D7b-los-tres-pares-despiertos', trial(IDS.slice()) === '111111', trial(IDS.slice()));
      Object.assign(g, { awakeIdeos: sv.aw, isIdeoAwake: sv.ia, wisdom: sv.wis, marriages: sv.mar, endOfD7Wisdoms: sv.el, resetMarket: sv.rm, ghostGlitch: sv.gg }); IDS.forEach((i, k) => g.mats[i].stress = sv.st[k]); bump('ej_arch'); }
    // ===== hasGoldilocks / hasGasGiant =====
    { const so = g.systemOf; let sys = null; g.systemOf = () => sys;
      sys = null; W('I3-sin-sistema:-ni-Goldilocks-ni-Gigante', g.hasGoldilocks(1) === false && g.hasGasGiant(1) === false, '');
      sys = { slots: [[['gold1', 'x']]], fixed: [] }; W('I3-mundo-gold-en-ranura:-Goldilocks-sin-Gigante', g.hasGoldilocks(1) === true && g.hasGasGiant(1) === false, '');
      sys = { slots: [], fixed: [['earth']] }; W('I3-Tierra-fija:-cuenta-como-Goldilocks-y-no-como-Gigante', g.hasGoldilocks(1) === true && g.hasGasGiant(1) === false, '');
      sys = { slots: [[['icy', 'x']]], fixed: [] }; W('I3-mundo-icy-en-ranura:-Gigante-sin-Goldilocks', g.hasGasGiant(1) === true && g.hasGoldilocks(1) === false, '');
      sys = { slots: [], fixed: [['icy']] }; W('I3-icy-fijo:-Gigante-sin-Goldilocks', g.hasGasGiant(1) === true && g.hasGoldilocks(1) === false, '');
      sys = { slots: [[['carbon', 'x'], ['phoenix', 'y']]], fixed: [['star']] }; W('I3-otros-mundos:-ni-uno-ni-otro', g.hasGasGiant(1) === false && g.hasGoldilocks(1) === false, '');
      sys = { slots: [], fixed: [] }; W('I3-sistema-vacio:-ni-uno-ni-otro', g.hasGasGiant(1) === false && g.hasGoldilocks(1) === false, '');
      g.systemOf = so; bump('ej_hg'); }
    // ===== MHD Surfing Wings =====
    { const sv = { sw: g.surfWingsActive, ec: g.endgameCheck, sp: g.ship.speed, lm: g.ship.lastMoved, as: g.assign, helm: g.helmIdeo }; g.endgameCheck = function* () {}; g.assign = {}; let active = true; g.surfWingsActive = () => active; g.helmIdeo = () => 'honor';
      const go = (sp, lm, act, yes) => { active = act; g.ship.speed = sp; g.ship.lastMoved = lm; const r = run(g.phaseD4(), q => q.kind === 'surfWings' ? yes : (q.options && q.options[0] ? q.options[0].v : null)); return { n: r.asked.filter(q => q.kind === 'surfWings').length, sp: g.ship.speed }; };
      let x = go(2, 2, true, true); W('ISED01-lastMoved-2-velocidad-2:-se-ofrece-y-decelera-1', x.n === 1 && x.sp === 1, JSON.stringify(x));
      x = go(2, 3, true, false); W('ISED01-aceptado-no:-sin-cambio', x.n === 1 && x.sp === 2, JSON.stringify(x));
      x = go(2, 1, true, true); W('ISED01-movio-solo-1:-no-se-ofrece', x.n === 0 && x.sp === 2, JSON.stringify(x));
      x = go(0, 3, true, true); W('ISED01-velocidad-0:-no-se-ofrece', x.n === 0, JSON.stringify(x));
      x = go(2, 3, false, true); W('ISED01-carta-no-boca-arriba:-no-se-ofrece', x.n === 0 && x.sp === 2, JSON.stringify(x));
      Object.assign(g, { surfWingsActive: sv.sw, endgameCheck: sv.ec, assign: sv.as, helmIdeo: sv.helm }); g.ship.speed = sv.sp; g.ship.lastMoved = sv.lm; bump('ej_surf'); }
    // ===== plasma C4: mata a los mayores a bordo =====
    { const sv = { lc: g.liveCybs, kc: g.killCyborg, cf: g.checkFounder, soy: g.soylent }; g.soylent = []; const killed = [];
      const mk = (id, age, loc) => ({ id, name: id, age, loc, ideo: 'honor' }); const cs = [mk('a5s', 5, 'slot'), mk('a8j', 8, 'jar'), mk('a4s', 4, 'slot'), mk('a4j', 4, 'jar'), mk('a8l', 8, 'landed'), mk('a6s', 6, 'slot')];
      g.liveCybs = () => cs; g.killCyborg = function* (c) { killed.push(c.id); c.loc = 'dead'; }; g.checkFounder = function* () {};
      run(g.killAllOld());
      W('H6-C4-mata-a-los-de-edad->=5-en-plaza', killed.slice().sort().join() === 'a5s,a6s', killed.join());
      W('H6-C4-mata-a-los-de-edad->=5-en-tarro-(y-van-al-soylent)', cs[1].loc === 'dead' && g.soylent.indexOf('a8j') >= 0, cs[1].loc);
      W('H6-C4-no-toca-a-los-de-edad-4-ni-a-los-aterrizados', cs[2].loc === 'slot' && cs[3].loc === 'jar' && cs[4].loc === 'landed' && g.soylent.length === 1, g.soylent.join());
      g.liveCybs = sv.lc; g.killCyborg = sv.kc; g.checkFounder = sv.cf; g.soylent = sv.soy; bump('ej_c4'); }
    // ===== perder un Blueprint =====
    { const sv = { kw: g.killWorkersWhere, bps: g.ship.bps }; let pred = null; g.killWorkersWhere = function* (p) { if (!pred) pred = p; };
      g.ship.bps = SHAPES.map(s => ({ shape: s, fat: false, goo: false, cell: [null, null, null, null] })); run(g.loseBlueprint('engine', 'test'));
      W('B1-perder-Blueprint:-mueren-los-del-mantenimiento-de-ese-Blueprint', !!pred && pred({ k: 'maint', shape: 'engine' }) === true, '');
      W('B1-perder-Blueprint:-mueren-los-de-su-Goo', !!pred && pred({ k: 'goo', shape: 'engine' }) === true, '');
      W('B1-perder-Blueprint:-no-mueren-los-de-otro-Blueprint', !!pred && pred({ k: 'maint', shape: 'life' }) === false && pred({ k: 'goo', shape: 'life' }) === false, '');
      W('B1-perder-Blueprint:-no-mueren-los-de-Workcell', !!pred && pred({ k: 'wc', uid: 'x', shape: 'engine' }) === false, '');
      g.killWorkersWhere = sv.kw; g.ship.bps = sv.bps; bump('ej_lbp'); }
    // ===== placeWorkcell =====
    { const A = IDS[0]; const sl = g.mats[A].slots; const sv = sl.map(s => ({ b: s.busted, c: s.cyb, w: s.wcs })); const tries = (b, c, n) => { sl[0].busted = b; sl[0].cyb = c ? { id: 'x' } : null; sl[0].wcs = Array.from({ length: n }, (_, i) => ({ uid: 'p' + i })); try { g.placeWorkcell({ uid: 'new' }, A, 0); return 'ok:' + sl[0].wcs.length; } catch (e) { return 'err'; } };
      W('B6b-placeWorkcell-ranura-vacia', tries(false, false, 0) === 'ok:1', tries(false, false, 0)); W('B6b-placeWorkcell-ranura-con-1', tries(false, false, 1) === 'ok:2', ''); W('B6b-placeWorkcell-ranura-con-2:-error', tries(false, false, 2) === 'err', '');
      W('B6b-placeWorkcell-ranura-rota:-error', tries(true, false, 0) === 'err', ''); W('B6b-placeWorkcell-ranura-con-Cyborg:-error', tries(false, true, 0) === 'err', '');
      sl.forEach((s, i) => { s.busted = sv[i].b; s.cyb = sv[i].c; s.wcs = sv[i].w; }); bump('ej_pw'); }
    // ===== airOf =====
    { const rec = { slots: [{ air: 'A' }, {}, { air: null }], air: 'R' }; W('I5-airOf-aire-propio-de-la-ranura', g.airOf(rec, 0) === 'A', ''); W('I5-airOf-sin-aire-propio:-el-del-sistema', g.airOf(rec, 1) === 'R', ''); W('I5-airOf-aire-propio-nulo:-manda-el-nulo', g.airOf(rec, 2) === null, String(g.airOf(rec, 2))); W('I5-airOf-ranura-inexistente:-el-del-sistema', g.airOf(rec, 7) === 'R', ''); bump('ej_air'); }
    // ===== takeNuggetFrom =====
    { const A = IDS[0], B = IDS[1]; const sv = { bow: g.ship.bow, na: g.mats[A].shadows.nuggets, nb: g.mats[B].shadows.nuggets };
      const n1 = { k: 'n1' }, n2 = { k: 'n2' }, n3 = { k: 'n3' }, n4 = { k: 'n4' }; g.ship.bow = [n1, n2, n3]; g.mats[A].shadows.nuggets = []; g.mats[B].shadows.nuggets = [n4, { k: 'n5' }];
      let r = run(g.takeNuggetFrom(A, true, false), q => q.options[1].v); W('E6-takeNuggetFrom-proa-elegida:-sale-exactamente-1', g.ship.bow.length === 2 && g.ship.bow[0] === n1 && g.ship.bow[1] === n3 && g.mats[A].shadows.nuggets.length === 1 && g.mats[A].shadows.nuggets[0] === n2, JSON.stringify(g.ship.bow));
      r = run(g.takeNuggetFrom(A, false, true), q => q.options.find(o => o.v.mat === B && o.v.i === 0).v); W('E6-takeNuggetFrom-de-otra-plancha:-sale-exactamente-1', g.mats[B].shadows.nuggets.length === 1 && g.mats[A].shadows.nuggets.length === 2 && g.mats[A].shadows.nuggets[1] === n4, '');
      r = run(g.takeNuggetFrom(A, false, false)); W('E6-takeNuggetFrom-sin-fuentes:-nada', r.asked.length === 0, '');
      g.ship.bow = sv.bow; g.mats[A].shadows.nuggets = sv.na; g.mats[B].shadows.nuggets = sv.nb; bump('ej_tn'); }
    // ===== Asimilación Posthumana: ranura de la placa =====
    { const A = IDS[4]; const mat = g.mats[A]; const sv = { ph: g.posthuman, eg: g.endgame, cp: g.cyborgs.posthuman, ip: g.ideos[A].cyb.P, ic: g.ideoCyborgs, kc: g.killCyborg, sl: mat.slots.map(s => ({ b: s.busted, c: s.cyb, w: s.wcs })), pg: g.posthumanGone };
      const trial = (busted, ask) => { g.posthuman = null; g.posthumanGone = false; mat.slots.forEach((s, i) => { s.busted = busted.indexOf(i) >= 0; s.cyb = null; s.wcs = []; });
        const c1 = { id: 'k1', ideo: A, loc: 'slot', slot: 0, mat: A }, c2 = { id: 'k2', ideo: A, loc: 'slot', slot: 1, mat: A }; mat.slots[0].cyb = busted.indexOf(0) >= 0 ? null : c1; mat.slots[1].cyb = busted.indexOf(1) >= 0 ? null : c2;
        g.ideoCyborgs = () => [c1, c2]; g.killCyborg = function* (c) { c.loc = 'dead'; if (mat.slots[c.slot]) mat.slots[c.slot].cyb = null; };
        const r = run(g.becomePosthuman(A, 'prueba'), q => q.kind === 'posthumanSlot' ? (ask ? ask(q) : q.options[0].v) : q.options[0].v); const q = r.asked.find(x => x.kind === 'posthumanSlot'); return { q: q ? q.options.map(o => o.v).join() : null, slot: mat.slots.findIndex(s => s.cyb && s.cyb.posthuman) }; };
      let x = trial([0]); W('H1g-Asimilacion:-ranura-liberada-rota-se-excluye-(queda-1,-sin-pregunta)', x.q === null && x.slot === 1, JSON.stringify(x));
      x = trial([]); W('H1g-Asimilacion:-dos-ranuras-liberadas-validas:-pregunta-por-ambas', x.q === '0,1' && x.slot === 0, JSON.stringify(x));
      x = trial([0, 1]); const nonBusted = mat.slots.map((s, i) => i).filter(i => i > 1 && !mat.slots[i].busted);
      W('H1g-Asimilacion:-liberadas-rotas:-cualquier-ranura-libre-no-rota', (nonBusted.length === 0) || (x.q === nonBusted.join() || (nonBusted.length === 1 && x.q === null)) && x.slot >= 2, JSON.stringify([x, nonBusted]));
      g.posthuman = sv.ph; g.posthumanGone = sv.pg; g.endgame = sv.eg; if (sv.cp) g.cyborgs.posthuman = sv.cp; else delete g.cyborgs.posthuman; g.ideos[A].cyb.P = sv.ip; g.ideoCyborgs = sv.ic; g.killCyborg = sv.kc; mat.slots.forEach((s, i) => { s.busted = sv.sl[i].b; s.cyb = sv.sl[i].c; s.wcs = sv.sl[i].w; }); bump('ej_ph'); }
    return true; });
  chk('partida-' + t, !!done, `seed=${seed} np=${np}`); }
console.log(`oracle109: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
