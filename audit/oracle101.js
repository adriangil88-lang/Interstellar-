// ORÁCULO 101 de Interstellar — tercera tanda sobre los supervivientes de la mutación masiva. Modelo independiente desde rules.txt:
//  [H5a] Tirada de Maternidad (mujeres de Edad 1–4): éxito si el d6 está entre los dados de fertilidad de la carta (Edad 2: 1–4; Edad 3: 1–2; Edad 4: 1). Con un «6» la madre sufre 1 Estrés.
//  [H5a·Ermafroditas] sus dados de fertilidad son siempre 1, 2, 3.
//  [H5b] Casada y falla: se permite UN solo reintento. Con policultura legal el reintento vale para todas las tiradas de maternidad (también sin casar).
//  [Meskhenet] «All Motherhood Rolls on Exodus succeed» (cara vieja, Edad ≥5, en ranura, no huérfana). [ISL05] «este Dozyear todas las tiradas de Maternidad tienen éxito» (solo ese Dozyear).
//  [Siddhartha] «No Cyborgs onboard suffer Stress with a Cell roll of 6» (misma condición de sabiduría).
//  [ISJ09] Decantar un Cyborg que se convierte en Comandante, no Huérfano, Edad 1, no recién nacido; se descarta lo que ocupe su ranura; luego mueve hasta 2 Workcells de otros playmats (sin fichas) a su plancha.
//  [C2d] Asimetría: 4 jugadores = Comandante y Primer Oficial 1 plancha y los otros 2 plazas de 2 planchas; 5 jugadores = el Primer Oficial 2 planchas y el resto 1; 6 planchas en total siempre.
// LÍMITES: fertilidad de cada edad según DATA.fertility (tabla impresa en la carta; se compara con valores literales del libro/cartas); no se prueba la sabiduría de Eris (phases1:284).
// Uso: node audit/oracle101.js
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


const seeds = [2, 3, 4, 5, 6, 4, 5];
for (let t = 0; t < 7; t++) { const seed = 18000 + t * 67, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    // ===== H5 Maternidad =====
    { const id = 'equality'; const sv = { wo: g.workerOf, d6: g.d6, nc: g.newbornCandidates, mt: g.marriedTo, cl: g.commanderLaw, as: g.addStress, wa: g.wisdomActive, am: g.autoMother, dz: g.dozyear, cy: g.cyborgs };
      const mom = { id: 'MOM', ideo: id, age: 2, loc: 'slot', hermaphrodite: false, name: 'Madre', orphan: false };
      let stress = 0, law = 'x', married = false, rolls = 0, seq = [];
      g.workerOf = () => ({ kind: 'cyborg', cyb: mom }); g.newbornCandidates = () => []; g.marriedTo = () => married ? [1] : []; g.commanderLaw = () => law; g.addStress = (i, n) => { stress += n; }; g.d6 = () => { rolls++; return seq.shift(); }; g.cyborgs = Object.assign({}, g.cyborgs); g.autoMother = null;
      g.wisdomActive = () => false;
      const go = (age, dice, o) => { o = o || {}; mom.age = age; mom.hermaphrodite = !!o.herm; married = !!o.married; law = o.law || 'x'; stress = 0; rolls = 0; seq = dice.slice(); const r = run(g.motherhoodRoll({ workers: [id] })); const txt = r.ev.filter(e => e.t === 'announce').map(e => e.text).join('|'); return { ok: /ÉXITO/.test(txt), stress, rolls, txt }; };
      const FERT = { 2: [1, 2, 3, 4], 3: [1, 2], 4: [1] };
      for (const age of [2, 3, 4]) for (let d = 1; d <= 6; d++) { const r = go(age, [d]); W(`H5a-edad-${age}-dado-${d}-${FERT[age].includes(d) ? 'exito' : 'fracaso'}`, r.ok === FERT[age].includes(d) && r.rolls === 1, r.txt); W(`H5a-edad-${age}-dado-${d}-estres-solo-con-6`, r.stress === (d === 6 ? 1 : 0), String(r.stress)); }
      for (let d = 1; d <= 6; d++) { const r = go(4, [d], { herm: true }); W(`H5a-ermafrodita-dado-${d}`, r.ok === (d <= 3), r.txt); }
      let r = go(4, [3, 1], { married: true }); W('H5b-casada-fallo-y-reintento-exitoso', r.ok && r.rolls === 2, r.txt);
      r = go(4, [3, 3, 1], { married: true }); W('H5b-casada-solo-UN-reintento', !r.ok && r.rolls === 2, r.txt);
      r = go(4, [1], { married: true }); W('H5b-casada-con-exito-no-reintenta', r.ok && r.rolls === 1, r.txt);
      r = go(4, [3, 1]); W('H5b-soltera-no-reintenta', !r.ok && r.rolls === 1, r.txt);
      r = go(4, [3, 1], { law: 'polycule' }); W('H5b-policultura-legal:-reintento-tambien-sin-casar', r.ok && r.rolls === 2, r.txt);
      r = go(4, [6, 6], { married: true }); W('H5a-dos-6-seguidos-=-2-de-Estres-(un-6-por-dado)', r.stress === 2, String(r.stress));
      g.dozyear = 7; g.autoMother = 7; r = go(4, [6]); W('ISL05-este-Dozyear-la-maternidad-siempre-tiene-exito', r.ok && /automático/.test(r.txt), r.txt);
      g.autoMother = 6; r = go(4, [3]); W('ISL05-de-otro-Dozyear-no-vale', !r.ok, r.txt); g.autoMother = null;
      // sabidurías (condiciones de wisdomActive reales)
      g.wisdomActive = sv.wa; const mes = g.cyborgs.meskhenet, sid = g.cyborgs.siddhartha; const so = [mes && [mes.age, mes.loc, mes.orphan], sid && [sid.age, sid.loc, sid.orphan]];
      if (mes) { mes.age = 5; mes.loc = 'slot'; mes.orphan = false; g.mats[mes.ideo].wisdomYoung = false; r = go(4, [3]); W('Meskhenet-sabiduria-activa:-todas-las-maternidades-tienen-exito', r.ok, r.txt);
        mes.age = 4; r = go(4, [3]); W('Meskhenet-con-Edad-4-(cara-joven):-sin-sabiduria', !r.ok, r.txt); mes.age = 5; mes.orphan = true; r = go(4, [3]); W('Meskhenet-huerfana:-sin-sabiduria', !r.ok, r.txt); mes.orphan = false; mes.loc = 'jar'; r = go(4, [3]); W('Meskhenet-fuera-de-ranura:-sin-sabiduria', !r.ok, r.txt); mes.loc = 'dead'; r = go(4, [3]); W('Meskhenet-muerta:-sin-sabiduria', !r.ok, r.txt); }
      if (sid) { sid.age = 5; sid.loc = 'slot'; sid.orphan = false; r = go(4, [6]); W('Siddhartha-activo:-un-6-no-causa-Estres', r.stress === 0, String(r.stress)); sid.age = 3; r = go(4, [6]); W('Siddhartha-joven:-un-6-si-causa-Estres', r.stress === 1, String(r.stress)); }
      if (mes) { mes.age = so[0][0]; mes.loc = so[0][1]; mes.orphan = so[0][2]; } if (sid) { sid.age = so[1][0]; sid.loc = so[1][1]; sid.orphan = so[1][2]; }
      g.workerOf = sv.wo; g.d6 = sv.d6; g.newbornCandidates = sv.nc; g.marriedTo = sv.mt; g.commanderLaw = sv.cl; g.addStress = sv.as; g.wisdomActive = sv.wa; g.autoMother = sv.am; g.dozyear = sv.dz; g.cyborgs = sv.cy; bump('ej_H5'); }
    // ===== ISJ09 =====
    { const sv = { cyb: g.cyborgs, cmd: g.commander, cc: g.commanderCyb }; const CARD = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.id === 'ISJ09')))[0];
      const free = IDS.filter(i => !g.isIdeoAwake(i) && g.ideoCyborgs(i).some(c => c.loc === 'jar'));
      if (free.length) { const ideo = free[0]; const cy = g.ideoCyborgs(ideo).find(c => c.loc === 'jar'); cy.orphan = true; cy.age = 3; cy.newborn = true;
        const expect = Object.values(g.cyborgs).filter(x => x.loc === 'jar' && !g.isIdeoAwake(x.ideo)).map(x => x.id); const r = run(g.applyCardEffect(CARD, 'unity', {}), q => q.kind === 'decant' ? cy.id : q.options[0].v);
        W('ISJ09-el-Cyborg-decantado-esta-en-una-ranura-de-su-plancha', cy.loc === 'slot' && g.mats[ideo].slots[cy.slot].cyb === cy, cy.loc);
        W('ISJ09-no-es-Huerfano-y-tiene-Edad-1-y-no-es-recien-nacido', cy.orphan === false && cy.age === 1 && cy.newborn === false, JSON.stringify([cy.orphan, cy.age, cy.newborn]));
        W('ISJ09-se-convierte-en-Comandante', g.commander === ideo && g.commanderCyb === cy.id, g.commander);
        const dq = r.asked.filter(q => q.kind === 'decant'); W('ISJ09-solo-se-ofrecen-Cyborgs-en-Jars-de-ideologias-dormidas', dq.length === 1 && dq[0].options.map(o => o.v).sort().join() === expect.sort().join(), JSON.stringify(dq.map(q => q.options.map(o => o.v)))); bump('ej_ISJ09'); }
      g.commander = sv.cmd; g.commanderCyb = sv.cc; }
    // ===== C2d asientos =====
    { const owned = {}; for (const id of IDS) owned[g.mats[id].controlledBy] = (owned[g.mats[id].controlledBy] || 0) + 1; const seats = Object.keys(owned).length; const counts = Object.values(owned).sort().join();
      W('C1-el-numero-de-jugadores-coincide-con-los-asientos', seats === np, `${seats} vs ${np}`); W('C1-las-6-planchas-estan-controladas', IDS.every(i => g.mats[i].controlledBy != null) && Object.values(owned).reduce((a, b) => a + b, 0) === 6, JSON.stringify(owned));
      const exp = { 2: '3,3', 3: '2,2,2', 4: '1,1,2,2', 5: '1,1,1,1,2', 6: '1,1,1,1,1,1' }[np];
      W('C2d-reparto-de-planchas-por-jugador-segun-el-libro', counts === exp, `${counts} esperado ${exp}`);
      bump('ej_C2d'); }
    return true; });
  // C2d: Comandante y Primer Oficial iniciales, en una partida recién montada
  { const g2 = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); const it = g2.play(); let r = it.next(), n = 0; while (!r.done && !g2.firstMate && n++ < 400) r = it.next(r.value && r.value.t === 'choose' ? r.value.options[0].v : undefined);
    if (g2.firstMate && g2.commander) { const own = id => Object.values(g2.mats).filter(m => m.controlledBy === g2.mats[id].controlledBy).length; const o = [own(g2.commander), own(g2.firstMate)];
      if (np === 4) chk('C2d-4-jugadores:-Comandante-y-Primer-Oficial-iniciales-tienen-1-plancha', o[0] === 1 && o[1] === 1, `seed=${seed} ${o}`);
      if (np === 5) chk('C2d-5-jugadores:-el-Primer-Oficial-inicial-tiene-2-planchas', o[1] === 2 && o[0] === 1, `seed=${seed} ${o}`);
      if (np === 6) chk('C2d-6-jugadores:-todos-1-plancha', o[0] === 1 && o[1] === 1, `seed=${seed} ${o}`);
      if (np === 3) chk('C2d-3-jugadores:-2-planchas-cada-uno', o[0] === 2 && o[1] === 2, `seed=${seed} ${o}`);
      bump('ej_C2d_ini'); } }
  if (!done) console.log('(sin partida utilizable) seed', seed);
}
console.log('cobertura', JSON.stringify(cnt));
console.log(`oracle101: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
