// ORÁCULO 110 de Interstellar — OCTAVO barrido de mutación masiva (semilla 1618033, 300 mutantes nuevos) contra los oráculos 47–109: 244 muertos, 46 supervivientes (84 %). Se cierran los que tienen regla del libro:
//  [F4a] Heterogamia: no se propone matrimonio a un Cyborg del mismo sexo; sí al de distinto sexo.
//  [ISL06] Cortesana: tras quitar todo el Estrés, propone matrimonio solo si el Anillo está disponible y la ley no es Policule.
//  [F1d] Peón con Comandante Posthumano: solo sobre Avatares; con la ley, sobre cualquier Trabajador reasignable.
//  [B6b] freeWcSpaces: ranuras no rotas, sin Cyborg, con <2 Workcells.
//  [H6/D6] Tabla de supervivencia: edades <5 usan la fila 5; >8 usan la 8.
//  [E] Tarea EM: descarga 4 pasos (la carga nunca baja de 1).
//  [I3a] deployZeppelins devuelve verdadero solo si se despliegan (ISW04: entonces no se mueve el Dustbug).
//  [D5e/f/g] arriveAt solo explora y orbita en estrellas; peligros: Llamarada fila 2, Escombros fila 3 (anulados por la Aspiradora, solo Escombros), noFlare anula ambos.
//  [B6b/glosario] discardWorkcell deja la carta boca abajo y en el mazo.
//  [H6b/D4] Escudo perdido voluntariamente (Jettison) no da Medallón Guardián; erosionado sí.
//  [E3/ISL] leaveWithPod no borra la asignación de otro Cyborg de la Ideología; wisdomActive nulo/muerto: falso; flipLearningRedeye idempotente; gooActive por forma.
// LÍMITES: equivalentes y sin regla (reloj anti-estancamiento, PRNG, guardas de módulo, textos/etiquetas, preguntas de opción única, `decelNow` ±1, `Stadium` con estrés 1, tabla de plasma >6, `ship:82` rescate y `endgame:111/201` (cubiertos por partidas completas)) quedan declarados en RULESAUDIT.md.
// Uso: node audit/oracle110.js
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
const CARD = id => [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.id === id)))[0];
for (let t = 0; t < 6; t++) { const seed = 27000 + t * 107, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    // ===== Heterogamia =====
    { const sv = { wo: g.workerOf, cl: g.commanderLaw, mar: g.marriages, ring: IDS.map(i => g.ideos[i].ringAvailable), mt: g.marriedTo };
      const me = IDS[2], adj = g.adjacentIdeos(me), a0 = adj[0], a1 = adj[1]; let law = 'heterogamy'; const SEX = {}; IDS.forEach(i => SEX[i] = 'F'); SEX[a1] = 'M';
      g.workerOf = i => ({ kind: 'cyborg', cyb: { id: 'c' + i, sex: SEX[i], newborn: false } }); g.commanderLaw = () => law; g.marriages = []; g.marriedTo = () => []; IDS.forEach(i => g.ideos[i].ringAvailable = true);
      const cands = () => { const r = run(g.marriageProposal(me), q => q.kind === 'propose' ? null : q.options[0].v); const q = r.asked.find(x => x.kind === 'propose'); return q ? q.options.filter(x => x.v).map(x => x.v).sort().join() : ''; };
      W('F4a-heterogamia:-solo-el-de-distinto-sexo', cands() === a1, cands()); SEX[me] = 'M'; SEX[a1] = 'M'; SEX[a0] = 'F'; W('F4a-heterogamia:-proponente-M:-solo-la-F', cands() === a0, cands());
      law = 'x'; SEX[a0] = 'M'; W('F4a-sin-heterogamia:-mismo-sexo-permitido', cands() === adj.slice().sort().join(), cands());
      g.workerOf = sv.wo; g.commanderLaw = sv.cl; g.marriages = sv.mar; g.marriedTo = sv.mt; IDS.forEach((i, k) => g.ideos[i].ringAvailable = sv.ring[k]); bump('ej_het'); }
    // ===== ISL06 Cortesana =====
    { const sv = { aw: g.awakeIdeos, cl: g.commanderLaw, mp: g.marriageProposal, ring: g.ideos[IDS[1]].ringAvailable, st: g.mats[IDS[1]].stress }; let called = 0; g.awakeIdeos = () => [IDS[1]]; g.marriageProposal = function* () { called++; };
      const go = (law, ring) => { called = 0; g.commanderLaw = () => law; g.ideos[IDS[1]].ringAvailable = ring; g.mats[IDS[1]].stress = 3; run(g.applyCardEffect(CARD('ISL06'), IDS[0], {}), q => IDS[1]); return { called, st: g.stressOf(IDS[1]) }; };
      let x = go('monogamy', true); W('ISL06-propone-matrimonio-con-Anillo-y-ley-normal', x.called === 1 && x.st === 0, JSON.stringify(x));
      x = go('polycule', true); W('ISL06-Policule:-no-propone', x.called === 0 && x.st === 0, JSON.stringify(x));
      x = go('monogamy', false); W('ISL06-sin-Anillo:-no-propone', x.called === 0 && x.st === 0, JSON.stringify(x));
      g.awakeIdeos = sv.aw; g.commanderLaw = sv.cl; g.marriageProposal = sv.mp; g.ideos[IDS[1]].ringAvailable = sv.ring; g.mats[IDS[1]].stress = sv.st; bump('ej_isl06'); }
    // ===== Peón con Comandante Posthumano =====
    { const sv = { cmd: g.commander, ph: g.posthuman, ra: g.regAllowed, as: g.assign, wo: g.workerOf, iss: g.isSelfish }; const C = IDS[0], B1 = IDS[1], B2 = IDS[2]; g.commander = C; g.posthuman = C; let allowed = false; g.regAllowed = a => allowed && a === 'pawn'; g.assign = {}; g.assign[B1] = { k: 'wc', uid: 'u1' }; g.assign[B2] = { k: 'wc', uid: 'u2' }; g.workerOf = i => ({ kind: i === B1 ? 'avatar' : 'cyborg', cyb: {} });
      const tg = () => { let seen = null; try { run(g.regulationLoop(), q => { if (q.kind === 'regTarget') { seen = q.options.map(o => o.v).sort().join(); throw new Error('stop'); } return q.options.find(o => o.v === 'pawn') ? 'pawn' : q.options[0].v; }); } catch (e) { if (e.message !== 'stop') throw e; } return seen; };
      W('F1d-Peon-Posthumano:-solo-sobre-Avatares', tg() === B1, String(tg())); allowed = true; g.posthuman = null; W('F1d-Peon-con-la-ley:-sobre-todos-los-reasignables', tg() === [B1, B2].sort().join(), String(tg()));
      Object.assign(g, { commander: sv.cmd, posthuman: sv.ph, regAllowed: sv.ra, assign: sv.as, workerOf: sv.wo }); bump('ej_pawn2'); }
    // ===== freeWcSpaces =====
    { const A = IDS[3]; const sl = g.mats[A].slots; const sv = sl.map(s => ({ b: s.busted, c: s.cyb, w: s.wcs })); const set = defs => sl.forEach((s, i) => { const d = defs[i] || 'busted'; s.busted = d === 'busted'; s.cyb = d === 'cyb' ? { id: 'x' } : null; s.wcs = d === 'two' ? [{}, {}] : d === 'one' ? [{}] : []; });
      set(['zero', 'one', 'two', 'cyb', 'busted']); W('B6b-freeWcSpaces:-vacia-y-con-1-si;-con-2,-Cyborg-o-rota-no', g.freeWcSpaces(A).join() === '0,1', g.freeWcSpaces(A).join());
      set(['two', 'two']); W('B6b-freeWcSpaces-todas-llenas:-ninguna', g.freeWcSpaces(A).length === 0, '');
      sl.forEach((s, i) => { s.busted = sv[i].b; s.cyb = sv[i].c; s.wcs = sv[i].w; }); bump('ej_fws'); }
    // ===== tabla de supervivencia =====
    { const c = { age: 5 }; const f = a => g.surviveFacesAt(c, a); const T = IS.DATA.survive;
      W('D6-supervivencia-edad-<5-usa-la-fila-5', f(1).join() === (T['5'] || []).join() && f(4).join() === (T['5'] || []).join(), '');
      W('D6-supervivencia-edad->8-usa-la-fila-8', f(9).join() === (T['8'] || []).join() && f(15).join() === (T['8'] || []).join() && (T['8'] || []).length >= 0, '');
      for (const a of [5, 6, 7, 8]) W(`D6-supervivencia-edad-${a}`, f(a).join() === (T[String(a)] || []).join(), ''); bump('ej_surv'); }
    // ===== tarea EM =====
    { const sv = { bps: g.ship.bps, ch: g.ship.charge }; g.ship.bps = SHAPES.map(s => ({ shape: s, fat: false, goo: false, cell: [null, null, null, null] }));
      g.ship.charge = 5; W('E-tarea-EM-con-carga-5:-posible-(5→1)', g.taskPossible('honor', 'engine', 'em') === true, ''); g.ship.charge = 4; W('E-tarea-EM-con-carga-4:-imposible', g.taskPossible('honor', 'engine', 'em') === false, ''); g.ship.charge = 6; W('E-tarea-EM-con-carga-6:-posible', g.taskPossible('honor', 'engine', 'em') === true, '');
      g.ship.bps = sv.bps; g.ship.charge = sv.ch; bump('ej_em'); }
    // ===== deployZeppelins / ISW04 =====
    { const sv = { hg: g.hasGasGiant, dg: g.domesticatedGooCount, od: g.ship.orbitD4, os: g.ship.orbitStar, fu: g.ship.fuel, dz: g.deployZeppelins, md: g.moveDustbug };
      const shv = IDS.map(i => g.mats[i].slots[2].shield); IDS.forEach(i => g.mats[i].slots[2].shield = false); g.hasGasGiant = () => true; g.domesticatedGooCount = () => 1; g.ship.orbitD4 = true; g.ship.orbitStar = g.map.sol; g.ship.fuel = 2;
      const r = f => { const it = f(); let s = it.next(); while (!s.done) s = it.next(); return s.value; };
      W('I3a-deployZeppelins-posible:-devuelve-verdadero-y-+1-combustible', r(() => g.deployZeppelins('honor')) === true && g.ship.fuel === 3, String(g.ship.fuel));
      g.domesticatedGooCount = () => 0; W('I3a-deployZeppelins-sin-Goo-domesticada:-falso', r(() => g.deployZeppelins('honor')) === false, ''); g.domesticatedGooCount = () => 1; g.ship.orbitD4 = false; W('I3a-deployZeppelins-sin-orbita-D4:-falso', r(() => g.deployZeppelins('honor')) === false, '');
      g.ship.orbitD4 = true; let md = 0; g.moveDustbug = function* () { md++; }; run(g.applyCardEffect(CARD('ISW04'), 'honor', {})); W('ISW04-con-zepelines:-no-mueve-Dustbug', md === 0, String(md));
      g.hasGasGiant = () => false; md = 0; run(g.applyCardEffect(CARD('ISW04'), 'honor', {})); W('ISW04-sin-zepelines:-mueve-Dustbug', md === 1, String(md));
      g.hasGasGiant = sv.hg; g.domesticatedGooCount = sv.dg; g.ship.orbitD4 = sv.od; g.ship.orbitStar = sv.os; g.ship.fuel = sv.fu; g.moveDustbug = sv.md; IDS.forEach((i, k) => g.mats[i].slots[2].shield = shv[k]); bump('ej_zep'); }
    // ===== arriveAt y peligros =====
    { const sv = { nt: g.nodeType, ex: g.exploreStar, os: g.ship.orbitStar, ih: g.isHazard, pr: g.plasmaRoll, vc: g.vacuumCleaner, fl: g.dozyearFlags, dba: g.dustbugAt }; let expl = 0; g.exploreStar = function* () { expl++; };
      g.nodeType = () => 'lic'; g.ship.orbitStar = null; run(g.arriveAt(5)); W('D5-arriveAt-no-estrella:-no-explora-ni-orbita', expl === 0 && g.ship.orbitStar === null, '');
      g.nodeType = () => 'star'; run(g.arriveAt(5)); W('D5-arriveAt-estrella:-explora-y-orbita', expl === 1 && g.ship.orbitStar === 5, '');
      let rows = []; g.plasmaRoll = function* (row) { rows.push(row); }; g.nodeType = () => 'star'; let hz = null, vac = false; g.isHazard = () => hz; g.vacuumCleaner = () => vac; g.dozyearFlags = {}; g.dustbugAt = () => null;
      const go = (h, v, nf) => { hz = h; vac = v; rows = []; g.dozyearFlags = nf ? { noFlare: true } : {}; run(g.onEnterSpace(5, {})); return rows.join(); };
      W('D5-llamarada:-plasma-fila-2', go('flare', false, false) === '2', go('flare', false, false)); W('D5-escombros:-plasma-fila-3', go('debris', false, false) === '3', '');
      W('D5-escombros-con-Aspiradora:-sin-plasma', go('debris', true, false) === '', ''); W('D5-llamarada-con-Aspiradora:-sigue-habiendo-plasma', go('flare', true, false) === '2', '');
      W('D5-noFlare:-sin-plasma-en-ninguno', go('flare', false, true) === '' && go('debris', false, true) === '', ''); W('D5-sin-peligro:-sin-plasma', go(null, false, false) === '', '');
      Object.assign(g, { nodeType: sv.nt, exploreStar: sv.ex, isHazard: sv.ih, plasmaRoll: sv.pr, vacuumCleaner: sv.vc, dozyearFlags: sv.fl, dustbugAt: sv.dba }); g.ship.orbitStar = sv.os; bump('ej_arr'); }
    // ===== discardWorkcell / gooActive / wisdomActive / flipLearningRedeye =====
    { const card = { uid: 'zzz', flipped: true, loc: 'mat', t: 'fake' }; run(g.discardWorkcell(card, true, 'x')); W('B6b-discardWorkcell:-carta-al-mazo-y-boca-abajo', card.loc === 'deck' && card.flipped === false, JSON.stringify(card));
      const sg = g.goos; g.goos = [{ shape: 'engine', k: 1 }, { shape: 'life', k: 2 }]; W('B4-gooActive-por-forma', g.gooActive('life') && g.gooActive('life').k === 2 && !g.gooActive('batteries') && g.gooActive('engine').k === 1, ''); g.goos = sg;
      W('ISL-wisdomActive-ciborg-inexistente:-falso-sin-error', (() => { try { return g.wisdomActive('no-existe') === false; } catch (e) { return false; } })(), '');
      const dead = Object.values(g.cyborgs)[0]; if (dead) { const l = dead.loc; dead.loc = 'dead'; W('ISL-wisdomActive-muerto:-falso', g.wisdomActive(dead.id) === false, ''); dead.loc = l; }
      const sl = g.learning; g.learning = 'x'; const e1 = run(g.flipLearningRedeye()).ev.length; const e2 = run(g.flipLearningRedeye()).ev.length; W('ISL-flipLearningRedeye:-primera-vez-anuncia,-segunda-no', g.learning === 'redeye' && e1 > e2 && e2 === 0, `${e1} ${e2}`); g.learning = sl; bump('ej_misc'); }
    // ===== Escudo: perdido voluntariamente vs erosionado =====
    { const sv = { sh: g.ship.shields, md: g.medallions.guardian, bs: g.bustSlot, ma: g.medalAnnounce, nd: g.noteDryMass, am: g.awardMed }; const C = IDS[2]; let aw = []; g.bustSlot = function* () {}; g.medalAnnounce = function* () {}; g.noteDryMass = () => {}; g.awardMed = function* (k, i) { aw.push(k); g.medallions[k] = i; return true; };
      for (const [er, exp] of [[false, 0], [true, 1]]) { g.medallions.guardian = null; aw = []; const sh = { color: C, cells: {} }; g.ship.shields = [sh]; run(g.loseShield(sh, er)); W(`H6b-loseShield-eroded=${er}:-Medallon-Guardian-${exp ? 'si' : 'no'}`, aw.length === exp && g.ship.shields.length === 0, aw.join()); }
      { const sh = { color: C, cells: {} }; g.medallions.guardian = null; aw = []; g.ship.shields = [sh]; const ev = run(g.loseShield(sh, false)).ev; W('H6b-Escudo-descartado-voluntariamente:-se-anuncia-su-descarte', JSON.stringify(ev).indexOf('se descarta') >= 0, '');
        const sh2 = { color: C, cells: {} }; g.ship.shields = [sh2]; const ev2 = run(g.loseShield(sh2, true)).ev; W('H6b-Escudo-erosionado:-no-se-anuncia-como-descarte-(ya-se-anuncio-en-erode)', JSON.stringify(ev2).indexOf('se descarta') < 0, '');
        g.medallions.guardian = null; aw = []; const sh3 = { color: C, cells: {} }; g.ship.shields = [sh3]; run(g._FOOL['ISE02:O'].call(g, C), q => q.options[0].v); W('ISE02:O-descartar-Escudo:-no-da-Medallon-Guardian', aw.length === 0 && g.ship.shields.length === 0, aw.join()); }
      g.ship.shields = sv.sh; g.medallions.guardian = sv.md; Object.assign(g, { bustSlot: sv.bs, medalAnnounce: sv.ma, noteDryMass: sv.nd, awardMed: sv.am }); bump('ej_shield'); }
    // ===== leaveWithPod =====
    { const A = IDS[0]; const mat = g.mats[A]; const sv = { as: g.assign[A], wo: g.workerOf, cc: g.commanderCyb, ne: g.needElection, s0: mat.slots[0].cyb };
      const c = { id: 'pc', ideo: A, loc: 'slot', mat: A, slot: 0 }, other = { id: 'oc', ideo: A, loc: 'slot', mat: A, slot: 1 }; mat.slots[0].cyb = c;
      g.assign[A] = { k: 'researched' }; g.workerOf = () => ({ cyb: other }); g.commanderCyb = 'zz'; g.leaveWithPod(c);
      W('E3-leaveWithPod:-el-trabajador-asignado-es-otro:-se-conserva-la-asignacion', !!g.assign[A], ''); W('E3-leaveWithPod:-sale-a-party-y-libera-la-ranura', c.loc === 'party' && mat.slots[0].cyb === null && c.slot === null, c.loc);
      const c2 = { id: 'pc2', ideo: A, loc: 'slot', mat: A, slot: 0 }; mat.slots[0].cyb = c2; g.workerOf = () => ({ cyb: c2 }); g.commanderCyb = 'pc2'; g.leaveWithPod(c2);
      W('E3-leaveWithPod:-el-propio-trabajador:-se-borra-la-asignacion', !g.assign[A], ''); W('E3-leaveWithPod:-el-Comandante-que-se-va:-hay-eleccion', g.commanderCyb === null && g.needElection === 'commanderDied', String(g.needElection));
      const c3 = { id: 'pc3', ideo: A, loc: 'jar' }; g.leaveWithPod(c3); W('E3-leaveWithPod-desde-tarro:-asleepAtLaunch', c3.asleepAtLaunch === true && c3.loc === 'party', '');
      if (sv.as) g.assign[A] = sv.as; else delete g.assign[A]; g.workerOf = sv.wo; g.commanderCyb = sv.cc; g.needElection = sv.ne; mat.slots[0].cyb = sv.s0; bump('ej_pod'); }
    return true; });
  chk('partida-' + t, !!done, `seed=${seed} np=${np}`); }
console.log(`oracle110: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
