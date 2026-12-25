#!/usr/bin/env node
// MODELO INDEPENDIENTE — Tiros de Workcell (H1) y de Melma (H3), escrito SOLO desde el texto del reglamento y su tabla (p.23, «Workcell & Goo Cell Table»)
// sin reutilizar código del motor (no se llama a workcellDie/gooDie ni a ninguna función de decisión del motor). Interstellar no tiene combate: la resolución más delicada
// es el Tiro de Workcell (éxito total, Ingeniero Jefe, recompensa de Potenciamiento, Estrés/Muerte por 6, Focolaio de Melma) y la pelea contra la Melma.
// Alimenta al motor con el MISMO estado (finanzas, alerta, tipo de aprendizaje, Estrés, aumentos, Trabajadores, dados) y las MISMAS decisiones (desempate de Ingeniero Jefe, ejecutar o no el impacto),
// y compara EXACTAMENTE: éxito, opciones que el motor ofrece en cada pregunta, quién gana Potenciamiento, Estrés final, muertes, focolaios, impacto aplicado, Melma muerta/domesticada, medalla, propagación.
// TABLA (leída de la imagen de la p.23):
//   Tiro de Workcell, fila «isotope» (H1c): dado 1 = éxito; 2 = éxito si Aumentado; 3-5 = fracaso; 6 = fracaso, tiro crítico de Cyborg.
//   Tiro de Workcell, fila «übermensch»:     1-2 = éxito; 3-4 = éxito si Aumentado; 5 = fracaso; 6 = crítico.
//   Tiro de Melma, Alerta ROJA (H3a):        1-2 = éxito (Melma muerta); 3-4 = éxito si Aumentado; 5-6 = fracaso, si lo tira un Cyborg muere.
//   Tiro de Melma, Alerta AMARILLA (H3b):    1 = éxito (Melma domesticada); 2-3 = éxito si Aumentado; 4-6 = fracaso, si lo tira un Cyborg muere.
// LÍMITES (declarados dentro del modelo):
const LIMITES = [
  'Solo se modelan Trabajadores Cyborg/Avatar normales: el Posthumano (dos dados) y las Sabidurías/Medallones que alteran los tiros (Siddhartha, Arduinna, ED02, God Particle) quedan fuera y los cubren otros oráculos.',
  'El orden «Focolaio antes que Estrés por 6» se toma del texto (H1h antes que H1i en el reglamento va al revés en la lista: h=Estrés, i=Focolaio) y del ejemplo H1i, que compara contra el Estrés previo: es una lectura declarada.',
  'La elaboración del impacto de la carta (applyCardEffect) y el Focolaio (gooOutbreak) se sustituyen por registradores: se comprueba CUÁNDO y CUÁNTAS veces se invocan, no su efecto (que vigilan los oráculos de efectos y de Goo).',
  'La tabla se leyó de una imagen (no del texto extraído): si cambiara la imagen, el modelo no lo detectaría; el índice de frases solo vigila el texto.',
  'Mutación (26 mutantes dirigidos del motor, ver RULESAUDIT): 24 detectados; 2 supervivientes clasificados: (a) `crit` de workcellDie es un campo que workcellRoll no lee (el 6 se mira directamente): equivalente; (b) `if (r.w.cyb.loc === \'dead\') continue` (Cyborg ya muerto por el impacto antes de su Estrés por 6): las escenas no matan Cyborgs durante el impacto porque applyCardEffect es un registrador: HUECO del modelo, lo cubren los oráculos de efectos.',
  'Las escenas son aleatorias con semilla y sesgadas a casos frontera (dados 1,2,4,5,6, Estrés igual al dado, empates, Workcell arriesgada, experimento temerario); no son exhaustivas.',
];
const IS = require('../engine/ai.js');
let ok = 0, fails = 0; const seenF = {}; const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
// ---------------- MODELO (solo desde el reglamento) ----------------
const M = {
  // clasificación de un dado en una fila de la tabla: 'S' éxito, 'A' éxito si Aumentado, 'F' fracaso
  wcRow: (fund, d) => fund === 'isotope' ? (d === 1 ? 'S' : d === 2 ? 'A' : 'F') : (d <= 2 ? 'S' : d <= 4 ? 'A' : 'F'),
  gooRow: (alert, d) => alert === 'red' ? (d <= 2 ? 'S' : d <= 4 ? 'A' : 'F') : (d === 1 ? 'S' : d <= 3 ? 'A' : 'F'),
  gooLethal: (alert, d) => alert === 'red' ? d >= 5 : d >= 4,
  hit: (row, aug) => row === 'S' || (row === 'A' && aug),
  // H1: devuelve lo que debe ocurrir
  workcell(sc) {
    const out = { rolled: true, success: false, eligible: [], chiefAsked: null, chief: null, rewarded: [], impact: false, impactAsked: false, outbreaks: 0, stress: {}, dead: [] };
    for (const w of sc.workers) out.stress[w.id] = w.stress;
    if (sc.card.nugget && !sc.nuggetsAvailable) { out.rolled = false; return out; }
    for (const w of sc.workers) { const aug = w.augmented && (w.kind === 'cyborg' || sc.learning === 'redeye'); if (M.hit(M.wcRow(sc.fund, w.die), aug)) out.eligible.push(w.id); }
    out.success = out.eligible.length > 0;
    // Focolaio: tirada del Cyborg < su Estrés (antes del Estrés por 6 de esta misma tirada)
    for (const w of sc.workers) if (w.kind === 'cyborg' && w.die < w.stress) out.outbreaks++;
    if (out.success) {
      if (out.eligible.length === 1) out.chief = out.eligible[0]; else { out.chiefAsked = out.eligible.slice().sort(); out.chief = sc.chiefPick(out.chiefAsked); }
      for (const w of sc.workers) { const gets = sc.learning === 'redeye' ? w.kind === 'avatar' : w.kind === 'cyborg'; if (gets) out.rewarded.push(w.id); }
      if (sc.card.nugget) out.impact = true; else { out.impactAsked = true; out.impact = sc.doImpact; }
    }
    for (const w of sc.workers) if (w.kind === 'cyborg' && w.die === 6) { if (sc.card.risky) out.dead.push(w.id); else out.stress[w.id] = w.stress + 1; }
    return out;
  },
  // H3 + H4
  goo(sc) {
    const out = { win: [], dead: [], killed: false, domesticated: null, medal: null, chiefAsked: null, rewarded: [], spread: false };
    for (const w of sc.workers) if (M.hit(M.gooRow(sc.alert, w.die), w.augmented)) out.win.push(w.id);
    for (const w of sc.workers) if (w.kind === 'cyborg' && M.gooLethal(sc.alert, w.die)) out.dead.push(w.id);
    if (out.win.length) {
      let chief; if (out.win.length === 1) chief = out.win[0]; else { out.chiefAsked = out.win.slice().sort(); chief = sc.chiefPick(out.chiefAsked); }
      if (sc.alert === 'red') { out.killed = true; out.medal = chief; } else out.domesticated = chief;
      for (const w of sc.workers) if (sc.learning === 'redeye' ? w.kind === 'avatar' : w.kind === 'cyborg') out.rewarded.push(w.id);
    } else out.spread = true;
    return out;
  },
};
// ---------------- ESCENAS Y ALIMENTACIÓN DEL MOTOR ----------------
const SHAPES = ['engine', 'batteries', 'jars', 'life', 'wardens'];
function gameAt(seed) { const g = new IS.Game({ seed, players: 3, ai: [0, 1, 2] }); g.maxDozyears = 80; const L = new IS.Learner({ storage: { get: () => null, set: () => { } }, eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 2 && !g.over && g.phase === 'D1') && q++ < 30000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } return g; }
const runv = (gen, ch) => { let r = gen.next(), n = 0; const asked = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const q = r.value; let a; if (q && q.t === 'choose') { asked.push(q); a = ch(q); } r = gen.next(a); } return asked; };
const rnd = mk(424242); const ri = n => Math.floor(rnd() * n);
const FRONTERA = [1, 2, 3, 4, 5, 6, 1, 2, 4, 5, 6];
function escena(kind) {
  const n = 1 + ri(4); const ids = IDS.slice().sort(() => rnd() - .5).slice(0, n);
  const sc = { kind, fund: rnd() < .5 ? 'isotope' : 'ubermensch', alert: rnd() < .5 ? 'red' : 'yellow', learning: rnd() < .7 ? 'blue' : 'redeye', shape: SHAPES[ri(5)], card: { shape: null, risky: rnd() < .3, nugget: rnd() < .15 }, nuggetsAvailable: rnd() < .8, doImpact: rnd() < .5, owner: IDS[ri(6)], workers: [] };
  sc.card.shape = sc.shape;
  for (const id of ids) { const stress = rnd() < .5 ? FRONTERA[ri(FRONTERA.length)] % 5 : ri(6); const die = FRONTERA[ri(FRONTERA.length)]; sc.workers.push({ id, kind: rnd() < .7 ? 'cyborg' : 'avatar', stress, die, augmented: rnd() < .45 }); }
  const pickIdx = ri(4); sc.chiefPick = opts => opts[pickIdx % opts.length]; return sc;
}
function motor(sc, g) {
  const st = { calls: [], asked: [] }; const sv = {};
  const set = (k, v) => { sv[k] = [Object.prototype.hasOwnProperty.call(g, k), g[k]]; g[k] = v; };
  const byId = {}; for (const w of sc.workers) byId[w.id] = w;
  g.ship.funding = sc.fund; g.ship.alert = sc.alert; g.learning = sc.learning;
  for (const w of sc.workers) { g.mats[w.id].stress = w.stress; delete g.mats[w.id].shadows.aug[sc.shape]; g.mats[w.id].shadows.goo[sc.shape] = false; if (w.augmented) g.mats[w.id].shadows.aug[sc.shape] = true; }
  set('workerOf', id => byId[id] ? { kind: byId[id].kind, cyb: { loc: 'slot', posthuman: false, id: 'c-' + id } } : { kind: 'avatar', cyb: null });
  set('rollCyborgDie', id => ({ d: byId[id].die }));
  set('findWorkcell', () => ({ card: sc.card, mat: sc.owner }));
  set('unflippedOutsideCosmos', () => sc.nuggetsAvailable ? [{}] : []);
  set('applyCardEffect', function* (card, chief) { st.calls.push(['impact', chief]); });
  set('launchRadio', function* () { });
  set('gooOutbreak', function* (sh) { st.calls.push(['outbreak', sh]); });
  set('killCyborg', function* (c) { st.calls.push(['dead', c.id.slice(2)]); });
  set('checkPosthumanByAug', function* () { });
  set('wisdom', () => false); set('wisdomActive', () => false); set('riskyIgnored', () => false);
  set('helmIdeo', () => sc.owner); set('killGoo', sh => { st.calls.push(['gooKilled', sh]); }); set('domesticateGoo', (sh, who) => { st.calls.push(['domesticated', who]); });
  set('awardMed', function* (m, who) { st.calls.push(['medal', m, who]); return true; }); set('gooSpread', function* (sh) { st.calls.push(['spread', sh]); });
  set('announce', () => ({ t: 'announce' }));
  const ch = q => { st.asked.push({ kind: q.kind, opts: q.options.map(o => o.v).sort() }); if (q.kind === 'chief') return sc.chiefPick(q.options.map(o => o.v).sort()); if (q.kind === 'performImpact') return sc.doImpact; return q.options[0].v; };
  const svBps = g.ship.bps; g.ship.bps = svBps.filter(b => b.shape !== sc.shape).concat([{ shape: sc.shape, goo: false, cells: [] }]);
  try { runv(sc.kind === 'wc' ? g.workcellRoll({ uid: 1, workers: sc.workers.map(w => w.id) }) : g.gooRoll({ shape: sc.shape, workers: sc.workers.map(w => w.id) }), ch); }
  finally { g.ship.bps = svBps; for (const k in sv) { if (sv[k][0]) g[k] = sv[k][1]; else delete g[k]; } }
  const aug = {}; for (const w of sc.workers) aug[w.id] = !!g.mats[w.id].shadows.aug[sc.shape];
  return { st, aug, stress: Object.fromEntries(sc.workers.map(w => [w.id, g.mats[w.id].stress])) };
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const g = gameAt(7700); if (!g) { console.log('no se pudo preparar la partida'); process.exit(1); }
let nEsc = 0;
for (let i = 0; i < 700; i++) {
  const kind = i % 2 ? 'goo' : 'wc'; const sc = escena(kind);
  // aplicar el estado inicial en el motor y leer el estado de aumentos previo (para el modelo: cuántos ya lo tenían)
  const r = motor(sc, g); nEsc++; const tag = `${kind}#${i}`;
  if (kind === 'wc') {
    const e = M.workcell(sc); const calls = r.st.calls;
    if (!e.rolled) { chk('H1j-sin-Pepitas-no-se-tira-' + tag, calls.length === 0 && r.st.asked.length === 0, JSON.stringify(calls)); continue; }
    chk('H1e-Ingeniero-Jefe-opciones-' + tag, e.chiefAsked ? eq(r.st.asked.find(a => a.kind === 'chief') && r.st.asked.find(a => a.kind === 'chief').opts, e.chiefAsked) : !r.st.asked.some(a => a.kind === 'chief'), JSON.stringify(r.st.asked));
    chk('H1-impacto-preguntado-solo-si-no-es-experimento-' + tag, r.st.asked.some(a => a.kind === 'performImpact') === e.impactAsked, JSON.stringify(r.st.asked));
    chk('H1e-impacto-aplicado-' + tag, calls.filter(c => c[0] === 'impact').length === (e.impact ? 1 : 0) && (!e.impact || calls.find(c => c[0] === 'impact')[1] === e.chief), JSON.stringify(calls) + ' esp=' + JSON.stringify(e));
    chk('H1i-focolaios-' + tag, calls.filter(c => c[0] === 'outbreak').length === e.outbreaks, JSON.stringify(calls));
    chk('H1h-Estres-por-6-' + tag, eq(r.stress, Object.assign({}, ...Object.keys(e.stress).map(k => ({ [k]: e.stress[k] })))) || !sc.workers.some(w => w.kind === 'cyborg'), JSON.stringify(r.stress) + ' esp ' + JSON.stringify(e.stress));
    chk('H1h-muertes-por-6-arriesgado-' + tag, eq(calls.filter(c => c[0] === 'dead').map(c => c[1]).sort(), e.dead.slice().sort()), JSON.stringify(calls));
    const exp = {}; for (const w of sc.workers) exp[w.id] = w.augmented || (e.success && e.rewarded.indexOf(w.id) >= 0);
    chk('H1g-Potenciamiento-solo-con-exito-total-y-segun-aprendizaje-' + tag, eq(r.aug, exp), JSON.stringify(r.aug) + ' esp ' + JSON.stringify(exp));
  } else {
    const e = M.goo(sc); const calls = r.st.calls;
    chk('H3-muertes-de-Cyborg-criticos-' + tag, eq(calls.filter(c => c[0] === 'dead').map(c => c[1]).sort(), e.dead.slice().sort()), JSON.stringify(calls));
    chk('H3-opciones-de-jefe-' + tag, e.chiefAsked ? eq(r.st.asked.find(a => a.kind === 'chief') && r.st.asked.find(a => a.kind === 'chief').opts, e.chiefAsked) : !r.st.asked.some(a => a.kind === 'chief'), JSON.stringify(r.st.asked));
    chk('H3a-Melma-muerta-solo-alerta-roja-con-exito-' + tag, (calls.filter(c => c[0] === 'gooKilled').length === 1) === e.killed, JSON.stringify(calls));
    chk('H3b-Melma-domesticada-alerta-amarilla-por-el-jefe-' + tag, e.domesticated ? calls.some(c => c[0] === 'domesticated' && c[1] === e.domesticated) : !calls.some(c => c[0] === 'domesticated'), JSON.stringify(calls));
    chk('H4b-medalla-Campeon-al-jefe-' + tag, e.medal ? calls.some(c => c[0] === 'medal' && c[2] === e.medal) : !calls.some(c => c[0] === 'medal'), JSON.stringify(calls));
    chk('H4-propagacion-solo-si-fracasa-' + tag, (calls.filter(c => c[0] === 'spread').length === 1) === e.spread, JSON.stringify(calls));
    const exp = {}; for (const w of sc.workers) exp[w.id] = w.augmented || (e.rewarded.indexOf(w.id) >= 0);
    chk('H3e-Potenciamiento-a-todos-los-presentes-si-hay-exito-' + tag, eq(r.aug, exp), JSON.stringify(r.aug) + ' esp ' + JSON.stringify(exp));
  }
}
console.log('MODELO INDEPENDIENTE H1/H3 —', nEsc, 'escenas'); console.log('LÍMITES:'); LIMITES.forEach(l => console.log(' - ' + l));
console.log(`modelo_h1_h3: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
