// ORÁCULO 59 de Interstellar — D6 EDAD Y DESGASTE, I4f ENVEJECIMIENTO EN TIERRA y D7 RESET. Modelo propio escrito desde el reglamento.
//  D6: para cada Cyborg Despierto (en la plancia, no recién nacido, no Posthumano): si tiene ≥5 años tira Desgaste: edad ajustada = edad + 1 por Estrés (máx. 8; ignora el Estrés
//      si ISED04/ISED05 y el sexo coincide); sobrevive si el d6 está entre las caras de la carta (5:1-6, 6:1-5, 7:1-4, 8:1-2; Pachamama a 8: 1-3); causa: cáncer (F) / Alzheimer (M).
//      DESPUÉS (envejecer va tras el desgaste) la edad sube 1 (máx. 8).  Sangrecytes: ni desgaste ni edad.  Los recién nacidos no envejecen en D6.
//  I4f/D6c: grupo de aterrizaje sin condiciones: envejece y tira desgaste SIN Estrés cada Dozyear; con condiciones no envejece; el Posthumano es inmortal.
//  D7: a) Trabajadores vuelven; b) Archienemigos (individualidad-unidad, libertad-autoridad, honor-igualdad) Despiertos NO recién nacidos: +1 Estrés a ambos (Wophe: sin archienemigos);
//      c) Beatitudine: cada matrimonio quita 1 Estrés; los cónyuges deciden cuál; si discrepan: divorcio (imposible en monogamia/combinados) o 1 Estrés para cada uno; exogamia: ambos quitan 1;
//      d) Reposo: Ideología dormida (sin Cyborg despierto no recién nacido) quita 1 Estrés; e) Sabidurías;  f–h) Mercado: las cartas bajan (fila 0 = abajo) y se rellena desde el mazo hasta 3;
//      i) Nave fantasma si ninguna Ideología está despierta; j) los recién nacidos pasan a adolescentes.
// LÍMITES: las Sabidurías de Nanshe/Confucio (D7e) las cubre otro oráculo (aquí se sustituyen por espías); las caras de supervivencia de las cartas son datos de imagen (se toman de la tabla del reglamento y del ejemplo de Hanno).
// Uso: node audit/oracle59.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 1500;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 5959; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const FACES = { 5: [1, 2, 3, 4, 5, 6], 6: [1, 2, 3, 4, 5], 7: [1, 2, 3, 4], 8: [1, 2] };
const facesOf = (c, a) => (c.id === 'pachamama' && a === 8) ? [1, 2, 3] : FACES[Math.max(5, Math.min(8, a))];
const hash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };
function mkGame(seed, np) { const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; const L = new IS.Learner({ eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 3 && !g.over) && q++ < 30000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } return g; }
const run = (it, answer) => { let r = it.next(), n = 0; const asked = [], ev = []; while (!r.done) { if (++n > 2000) throw new Error('bucle'); const v = r.value; ev.push(v); if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else r = it.next(); } return { asked, ev }; };
const games = []; for (let k = 0; k < 8; k++) { const g = mkGame(11000 + k * 37, [2, 3, 6, 4][k % 4]); if (g) games.push(g); }
const cnt = {};
const setEarth = (g, id, on) => { for (const e of Object.values(g.earthData)) if (e.id === id) e.faceup = on; };
// ---------------- D6 ----------------
for (let k = 0; k < N; k++) {
  const g = pick(games); g.over = null; const all = Object.values(g.cyborgs);
  for (const c of all) { c.loc = pick(['slot', 'slot', 'slot', 'jar', 'dead', 'landed']); c.age = ri(1, 8); c.newborn = rnd() < 0.15; c.sex = pick(['F', 'M']); if (!c.posthuman) c.posthuman = false; }
  if (g.cyborgs.posthuman) { g.cyborgs.posthuman.posthuman = true; g.cyborgs.posthuman.loc = pick(['slot', 'landed', 'dead']); g.cyborgs.posthuman.age = ri(1, 8); }
  const pach = g.cyborgs.pachamama; if (pach) { pach.loc = 'slot'; pach.age = pick([5, 6, 7, 8]); pach.newborn = false; }
  for (const id of IDS) g.mats[id].stress = ri(0, 5);
  const noM = rnd() < 0.2, noF = rnd() < 0.2; setEarth(g, 'ISED04', noM); setEarth(g, 'ISED05', noF);
  const prot = rnd() < 0.2 ? pick(all.filter(c => c.loc === 'slot')) : null; g.sangrecytes = prot ? prot.id : null; g.adamEve = [];
  const seq = Array.from({ length: 40 }, () => ri(1, 6)); const rolls = []; let qi = 0; g.d6 = () => { const v = seq[qi++]; rolls.push(v); return v; };
  const killed = []; g.killCyborg = function* (c, why) { killed.push([c.id, why]); c.loc = 'dead'; };
  const LA = g.landingAging; g.landingAging = function* () {};
  // modelo
  const st0 = Object.fromEntries(IDS.map(i => [i, g.mats[i].stress])); const exp = {}; let qm = 0; const expKilled = [];
  for (const c of all) {
    if (c.loc !== 'slot' || c.posthuman || c.newborn) { exp[c.id] = { loc: c.loc, age: c.age }; continue; }
    if (prot && prot.id === c.id) { exp[c.id] = { loc: c.loc, age: c.age }; continue; }
    let loc = c.loc, age = c.age;
    if (c.age >= 5) { const ign = c.sex === 'M' ? noM : noF; const adj = Math.min(8, c.age + (ign ? 0 : st0[c.ideo])); const d = seq[qm++]; if (facesOf(c, adj).indexOf(d) < 0) { loc = 'dead'; expKilled.push([c.id, c.sex === 'F' ? 'cáncer' : 'Alzheimer']); } }
    if (loc === 'slot' && age < 8) age++;
    exp[c.id] = { loc, age };
  }
  const B = Object.fromEntries(all.map(c => [c.id, { loc: c.loc, age: c.age }]));
  try { run(g.phaseD6(), v => v.options[0].v); } catch (e) { chk('X-D6-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  cnt.d6 = (cnt.d6 || 0) + 1; cnt.d6rolls = (cnt.d6rolls || 0) + rolls.length; cnt.d6dead = (cnt.d6dead || 0) + killed.length;
  for (const c of all) chk('D6-edad-y-estado', c.loc === exp[c.id].loc && c.age === exp[c.id].age, `${c.id} ${JSON.stringify(B[c.id])} -> ${c.loc}/${c.age} esperado ${JSON.stringify(exp[c.id])} estrés ${st0[c.ideo]} sexo ${c.sex} ED ${noM} ${noF}`);
  chk('D6-numero-de-tiradas-de-desgaste', rolls.length === qm, `${rolls.length} vs ${qm}`);
  chk('D6-causa-de-muerte-cancer-hembra-Alzheimer-macho', JSON.stringify(killed.map(x => x[0] + ':' + x[1])) === JSON.stringify(expKilled.map(x => x[0] + ':' + x[1])), JSON.stringify([killed, expKilled]));
  chk('D6-sangrecytes-se-consume', g.sangrecytes === null, ''); g.landingAging = LA; delete g.landingAging;
}
// ---------------- I4f/D6c: grupos de aterrizaje ----------------
for (let k = 0; k < N; k++) {
  const g = pick(games); g.over = null; const fakePH = !g.cyborgs.posthuman; if (fakePH) g.cyborgs.posthuman = { id: 'posthuman', ideo: 'unity', loc: 'dead', age: 8, sex: 'F', name: 'Posthumano' }; const all = Object.values(g.cyborgs);
  for (const c of all) { c.loc = 'dead'; c.age = ri(1, 8); c.posthuman = false; c.sex = pick(['F', 'M']); }
  if (g.cyborgs.posthuman) { g.cyborgs.posthuman.posthuman = true; g.cyborgs.posthuman.age = ri(5, 8); }
  const live = all.filter(c => !(c.id === 'posthuman' && !g.cyborgs.posthuman)); const parties = []; let pool = live.slice(); if (rnd() < 0.5) pool.sort((a, b) => (b.id === 'posthuman') - (a.id === 'posthuman')); g.adamEve = [];
  const hab = {}; for (let i = 0; i < ri(1, 3) && pool.length >= 2; i++) { const cs = pool.splice(0, ri(1, 3)); cs.forEach(c => c.loc = pick(['landed', 'landed', 'landed', 'dead'])); g.adamEve.push({ star: 100 + i, slot: 0, wi: 0, cyb: cs.map(c => c.id) }); hab[100 + i] = rnd() < 0.5; }
  const pach = g.cyborgs.pachamama; if (pach && g.adamEve.length && g.adamEve[0].cyb.indexOf('pachamama') < 0 && rnd() < 0.5) { pach.loc = 'landed'; pach.age = 8; g.adamEve[0].cyb.push('pachamama'); }
  g.worldInfo = (star) => ({ habitable: !!hab[star] });
  g.soylent = []; const seq = Array.from({ length: 40 }, () => ri(1, 6)); let qi = 0, qm = 0; g.d6 = () => seq[qi++];
  const ex = {}; for (const p of g.adamEve) { const cs = p.cyb.map(i => g.cyborgs[i]).filter(c => c.loc === 'landed'); if (!cs.length) continue; for (const c of cs) { let loc = c.loc, age = c.age; if (hab[p.star]) { ex[c.id] = { loc, age }; continue; } if (c.posthuman) { ex[c.id] = { loc, age }; continue; }
      if (c.age >= 5 && facesOf(c, Math.min(8, c.age)).indexOf(seq[qm++]) < 0) { ex[c.id] = { loc: 'dead', age }; continue; } if (age < 8) age++; ex[c.id] = { loc, age }; } }
  try { run(g.landingAging(), v => v.options[0].v); } catch (e) { chk('X-landing-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  cnt.land = (cnt.land || 0) + 1;
  for (const id in ex) chk('I4f-envejecimiento-sin-condiciones', g.cyborgs[id].loc === ex[id].loc && g.cyborgs[id].age === ex[id].age, `${id} -> ${g.cyborgs[id].loc}/${g.cyborgs[id].age} esperado ${JSON.stringify(ex[id])} hab ${JSON.stringify(hab)}`);
  chk('I4f-tiradas-de-desgaste-sin-estres', qi === qm, `${qi} vs ${qm}`); if (fakePH) delete g.cyborgs.posthuman;
}
// ---------------- D7 ----------------
const LAW = { individuality: 'polygamy', freedom: 'exogamy', honor: 'monogamy', unity: 'heterogamy', authority: 'arranged', equality: 'polycule' };
for (let k = 0; k < N; k++) {
  const g = pick(games); g.over = null; const all = Object.values(g.cyborgs);
  for (const c of all) { c.loc = pick(['slot', 'slot', 'slot', 'jar', 'dead']); c.newborn = rnd() < 0.2; c.age = ri(1, 8); c.orphan = false; }
  if (g.cyborgs.wophe) { g.cyborgs.wophe.loc = rnd() < 0.3 ? 'slot' : 'jar'; g.cyborgs.wophe.age = 5; g.cyborgs.wophe.newborn = false; g.cyborgs.wophe.orphan = false; }
  for (const id of IDS) { g.mats[id].stress = ri(0, 5); }
  g.commander = pick(IDS); const law = LAW[g.commander];
  g.marriages = []; if (law !== 'polycule') for (let i = 0; i < ri(0, 3); i++) { const a = pick(IDS), b = pick(IDS.filter(x => x !== a)); g.marriages.push({ ideos: [a, b], cyb: [] }); }
  g.assign = { x: { k: 'maint' } }; g.endOfD7Wisdoms = function* () {}; let ghost = 0; g.ghostGlitch = function* () { ghost++; };
  g.lostShapes = {}; const SH = ['engine', 'batteries', 'jars', 'life', 'wardens']; if (rnd() < 0.2) g.lostShapes[pick(SH)] = true;
  let cn = 0; for (const sh of SH) { g.market[sh] = [0, 1, 2].map(() => rnd() < 0.55 ? { t: 'c' + (cn++) } : null); g.decks[sh] = Array.from({ length: ri(0, 5) }, () => ({ t: 'd' + (cn++) })); }
  const B = { market: JSON.parse(JSON.stringify(g.market)), decks: JSON.parse(JSON.stringify(g.decks)), stress: Object.fromEntries(IDS.map(i => [i, g.mats[i].stress])), marr: g.marriages.map(m => m.ideos.slice()) };
  const awakeNN = i => all.some(c => c.ideo === i && c.loc === 'slot' && !c.newborn);
  const woph = (() => { const c = g.cyborgs.wophe; return !!(c && c.loc === 'slot' && !c.orphan && (c.age >= 5 || !!g.mats[c.ideo].wisdomYoung)); })();
  // modelo
  const S = Object.assign({}, B.stress); const add = (i, n) => { S[i] = Math.max(0, S[i] + n); };
  const pairs = [['individuality', 'unity'], ['freedom', 'authority'], ['honor', 'equality']];
  if (!woph) for (const [a, b] of pairs) if (awakeNN(a) && awakeNN(b)) { add(a, 1); add(b, 1); }
  const ans = v => { const h = hash(v.prompt + v.kind + (v.who || '')); return v.kind === 'blissDivorce' ? (h % 3 !== 0) : v.options[h % v.options.length].v; };
  const asksExp = []; let marr = g.marriages.map(m => m.ideos.slice()); const divorced = [];
  for (const m of g.marriages) { const [A, B2] = m.ideos;
    if (law === 'exogamy') { add(A, -1); add(B2, -1); continue; }
    const pA = `Éxtasis matrimonial de ${nm(A)} y ${nm(B2)}: ¿quién de los dos pierde 1 Estrés? (los cónyuges deben ponerse de acuerdo)`;
    asksExp.push(['bliss', A], ['bliss', B2]);
    const ca = ans({ kind: 'bliss', who: A, prompt: pA, options: [{ v: A }, { v: B2 }] }), cb = ans({ kind: 'bliss', who: B2, prompt: pA, options: [{ v: A }, { v: B2 }] });
    if (ca === cb) { add(ca, -1); continue; }
    if (['monogamy', 'arranged'].indexOf(law) >= 0) { add(A, 1); add(B2, 1); continue; }
    asksExp.push(['blissDivorce', A], ['blissDivorce', B2]); const pD = `${nm(A)} y ${nm(B2)} no se ponen de acuerdo con la Beatitudine: ¿divorciarse? (si no, cada uno toma 1 Estrés)`;
    const da = ans({ kind: 'blissDivorce', who: A, prompt: pD }), db = ans({ kind: 'blissDivorce', who: B2, prompt: pD }); if (da && db) { divorced.push(m); } else { add(A, 1); add(B2, 1); } }
  function nm(i) { return IS.IDEOS.find(x => x.id === i).name; }
  for (const i of IDS) if (!awakeNN(i)) add(i, -1);
  const expMarket = {}; for (const sh of SH) { if (g.lostShapes[sh]) { expMarket[sh] = B.market[sh]; continue; } const cards = B.market[sh].filter(Boolean); const dk = B.decks[sh].slice(); while (cards.length < 3 && dk.length) cards.push(dk.shift()); expMarket[sh] = [cards[0] || null, cards[1] || null, cards[2] || null]; }
  const ghostExp = IDS.some(awakeNN) ? 0 : 1;
  const asked = []; const answer = v => { asked.push(v); return ans(v); };
  // Para comparar con el modelo se necesita el mismo texto de pregunta: se contrasta por clase y cónyuge preguntado.
  let r; try { r = run(g.phaseD7(), answer); } catch (e) { chk('X-D7-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } cnt.d7 = (cnt.d7 || 0) + 1;
  cnt.marr = (cnt.marr || 0) + B.marr.length;
  chk('D7a-Trabajadores-vuelven', JSON.stringify(g.assign) === '{}', JSON.stringify(g.assign));
  for (const i of IDS) chk('D7-Estres-final', g.mats[i].stress === S[i], `${i}: ${B.stress[i]} -> ${g.mats[i].stress} esperado ${S[i]} ley ${law} casados ${JSON.stringify(B.marr)} wophe ${woph}`);
  chk('D7c-preguntas-de-Beatitudine-a-ambos-conyuges-por-matrimonio', JSON.stringify(asked.map(a => [a.kind, a.who])) === JSON.stringify(asksExp), JSON.stringify([asked.map(a => [a.kind, a.who]), asksExp]));
  chk('D7c-divorcio-solo-si-ambos-quieren', g.marriages.length === B.marr.length - divorced.length, `${g.marriages.length} vs ${B.marr.length - divorced.length}`);
  for (const sh of SH) chk('D7f-h-Mercado', JSON.stringify(g.market[sh]) === JSON.stringify(expMarket[sh]), `${sh}: ${JSON.stringify(B.market[sh])} + mazo ${B.decks[sh].length} -> ${JSON.stringify(g.market[sh])} esperado ${JSON.stringify(expMarket[sh])}`);
  chk('D7i-Nave-fantasma-si-nadie-despierto', ghost === ghostExp, `${ghost} vs ${ghostExp}`);
  chk('D7j-recien-nacidos-pasan-a-adolescentes', all.every(c => c.loc === 'dead' || !c.newborn), '');
  chk('D7-reinicia-escudo-EM-burbuja-y-banderas', g.ship.emShields === 0 && g.ship.fieldBubble === 0 && g.ship.ignitedNow === false, '');
}
chk('cobertura', N < 500 || ((cnt.d6dead || 0) > 20 && (cnt.marr || 0) > 100 && (cnt.land || 0) > 100), JSON.stringify(cnt));
console.log(`oracle59: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
