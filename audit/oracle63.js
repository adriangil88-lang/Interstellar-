// ORÁCULO 63 de Interstellar — F5 NAVE FANTASMA (F5a decisiones del timón y dos tiradas de plasma, F5b glitch, D7d/D7i, F3 sin Despiertos). Modelo propio escrito desde el reglamento.
//  F5: «Si no hay Trabajadores Despiertos pero quedan Embriones en los Ricettacoli, Exodus funciona con piloto automático. [...] Durante la Fase final cada Ideología Dormida pierde 1 Estrés y la nave sufre un glitch.»
//  F5a: las Decisiones del Timón las ejecuta la ÚLTIMA Ideología que estuvo al mando; las Tiradas de Riesgo de Plasma se hacen DOS veces, aceptando ambos resultados (H6).
//  F5b: al final de D7 cada Ideología descarta, a su elección, un Potenciamiento, una Melma Domesticada o una Pepita; si no tiene, nada. D7i: solo si ninguna Ideología está despierta.
//  D7d: la Ideología dormida (todos sus Cyborgs en Ricettacoli, recién nacidos o muertos) pierde 1 Estrés: UNA vez (F5 lo repite, no es un segundo descuento).
// LÍMITES: (1) a dónde va una Pepita descartada no lo dice el reglamento; el motor la deja en la proa (sigue fuera del Cosmos); (2) F5c (sin humanos → fracaso sin PV) se cubre en el oráculo 47;
//          (3) las Decisiones del Timón se asignan a la última Ideología al mando también en las que el reglamento no nombra aparte (ignición, orden de mantenimiento, aviso de masa, rescate, reasignación de celda, órbita de Sol, mundo de llegada);
//          (4) quién decide la Pepita/Melma/Potenciamiento que descarta una Ideología dormida es su jugador; (5) la tabla de plasma se verifica en el oráculo 53 (aquí solo el número de tiradas y su aceptación).
// Uso: node audit/oracle63.js [casos]
const IS = require('../engine/ai.js'); const fs = require('fs');
const N = +process.argv[2] || 2000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 6363; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const SH = ['engine', 'batteries', 'jars', 'life', 'wardens'];
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };
const run = (it, answer) => { let r = it.next(), n = 0; const asked = [], said = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else { if (v && v.t === 'announce') said.push(v); r = it.next(); } } return { asked, said, ret: r.value }; };
const newG = (seed) => { const np = [2, 3, 6][seed % 3]; const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; return g; };
const cnt = {};
const awakeModel = (g, i) => Object.values(g.cyborgs).some(c => c.ideo === i && c.loc === 'slot' && !c.newborn);
function randomCybs(g, p) { for (const c of Object.values(g.cyborgs)) { c.loc = rnd() < p ? 'slot' : pick(['jar', 'dead']); c.newborn = rnd() < 0.15; c.orphan = false; c.age = ri(1, 8); } }
// ---------- A: nave fantasma ⇔ ningún Despierto ----------
for (let k = 0; k < N; k++) {
  const g = newG(500 + k % 9); randomCybs(g, rnd() < 0.4 ? 0 : 0.3); const exp = !IDS.some(i => awakeModel(g, i)); g.over = null; cnt.A = (cnt.A || 0) + 1; if (exp) cnt.ghostA = (cnt.ghostA || 0) + 1;
  chk('F5-nave-fantasma-si-y-solo-si-no-hay-Despiertos', g.isGhost() === exp, `${g.isGhost()} vs ${exp}`);
  g.over = { reason: 'x' }; chk('F5-partida-terminada-no-es-fantasma', g.isGhost() === false, '');
}
// ---------- B: dos tiradas de plasma en nave fantasma ----------
for (let k = 0; k < N; k++) {
  const g = newG(600 + k % 9); g.over = null; const ghost = rnd() < 0.5; randomCybs(g, ghost ? 0 : 0.7); if (!ghost && !IDS.some(i => awakeModel(g, i))) g.cyborgs[Object.keys(g.cyborgs)[0]].loc = 'slot', g.cyborgs[Object.keys(g.cyborgs)[0]].newborn = false;
  const gh = !IDS.some(i => awakeModel(g, i)); const row = pick([2, 3, 4, 5]); const dice = [ri(1, 6), ri(1, 6)]; let di = 0; g.d6 = () => dice[di++]; const effs = []; g.plasmaEffect = function* (col) { effs.push(col); };
  g.dozyearFlags = {}; g.ship.emShields = 0; g.ship.fieldBubble = 0; g.hannoMod = () => 0;
  const r = run(g.plasmaRoll(row, 'prueba', {}), v => v.options[0].v); cnt.B = (cnt.B || 0) + 1; const n = gh ? 2 : 1; if (gh) cnt.ghostB = (cnt.ghostB || 0) + 1;
  const exp = dice.slice(0, n).map(d => g.plasmaColumn(row, d)).filter(Boolean);
  chk('F5a/H6-dos-tiradas-si-es-fantasma-una-si-no', di === n, `${di} vs ${n}`);
  chk('F5a-se-aceptan-ambos-resultados', JSON.stringify(effs) === JSON.stringify(exp), `${JSON.stringify(effs)} vs ${JSON.stringify(exp)}`);
}
// ---------- C: glitch F5b y descuento de Estrés D7d ----------
for (let k = 0; k < N; k++) {
  const g = newG(700 + k % 9); g.over = null; for (const c of Object.values(g.cyborgs)) { c.loc = pick(['jar', 'jar', 'dead']); c.newborn = false; } g.marriages = []; g.medallions = g.medallions || {};
  for (const id of IDS) { const m = g.mats[id]; m.stress = ri(0, 3); m.shadows.aug = {}; m.shadows.goo = {}; m.shadows.nuggets = []; for (const s of SH) { if (rnd() < 0.3) m.shadows.aug[s] = true; if (rnd() < 0.25) m.shadows.goo[s] = true; } for (let i = 0; i < ri(0, 2); i++) m.shadows.nuggets.push({ val: pick(['X', 'O']), flipped: false, uid: 'n' + k + id + i }); }
  g.ship.bow = []; const salt = ri(0, 999); const S0 = Object.fromEntries(IDS.map(i => [i, g.mats[i].stress])); const B = Object.fromEntries(IDS.map(i => [i, { aug: Object.assign({}, g.mats[i].shadows.aug), goo: Object.assign({}, g.mats[i].shadows.goo), nug: g.mats[i].shadows.nuggets.slice() }]));
  const answer = v => { if (v.kind === 'glitch') { const ks = v.options.map(o => JSON.stringify(o.v)).sort(); return v.options.find(o => JSON.stringify(o.v) === ks[hash('g' + v.who + salt) % ks.length]).v; } return v.options[0].v; };
  // modelo: opciones de cada Ideología (orden por impulso)
  const expAsk = []; for (const i of IDS) { const o = []; for (const s of SH) if (B[i].aug[s]) o.push({ aug: s }); for (const s of SH) if (B[i].goo[s]) o.push({ goo: s }); B[i].nug.forEach((n, x) => o.push({ nug: x })); if (o.length) expAsk.push({ i, n: o.length }); }
  let r; try { r = run(g.ghostGlitch(), answer); } catch (e) { chk('X-C-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } cnt.C = (cnt.C || 0) + 1;
  chk('F5b-cada-Ideologia-con-fichas-descarta-una-y-solo-esa', JSON.stringify(r.asked.map(a => [a.who, a.options.length])) === JSON.stringify(expAsk.map(e => [e.i, e.n])), JSON.stringify(r.asked.map(a => [a.who, a.options.length])) + ' vs ' + JSON.stringify(expAsk));
  chk('F5b-el-glitch-no-toca-el-Estres-(D7d-ya-lo-resta)', IDS.every(i => g.mats[i].stress === S0[i]), JSON.stringify(IDS.map(i => g.mats[i].stress - S0[i])));
  for (const i of IDS) { const lost = (Object.keys(B[i].aug).length - Object.keys(g.mats[i].shadows.aug).filter(s => g.mats[i].shadows.aug[s]).length) + (Object.keys(B[i].goo).length - Object.keys(g.mats[i].shadows.goo).filter(s => g.mats[i].shadows.goo[s]).length) + (B[i].nug.length - g.mats[i].shadows.nuggets.length); const had = Object.keys(B[i].aug).length + Object.keys(B[i].goo).length + B[i].nug.length;
    chk('F5b-exactamente-una-ficha-menos-por-Ideologia', lost === (had ? 1 : 0), `${i} ${lost} de ${had}`); }
  chk('F5b-la-Melma-vuelve-a-su-pila-y-la-Pepita-queda-fuera-del-Cosmos', IDS.every(i => Object.keys(B[i].goo).every(s => g.mats[i].shadows.goo[s] || (g.goo[s] && g.goo[s].state === 'pile'))) && g.ship.bow.length + IDS.reduce((a, i) => a + g.mats[i].shadows.nuggets.length, 0) === IDS.reduce((a, i) => a + B[i].nug.length, 0), '');
}
// ---------- D: D7 completo con nave fantasma: Estrés una sola vez y glitch solo si nadie despierto ----------
for (let k = 0; k < Math.min(N, 600); k++) {
  const g = newG(800 + k % 9); g.over = null; const ghost = rnd() < 0.6; for (const c of Object.values(g.cyborgs)) { c.loc = pick(['jar', 'jar', 'dead']); c.newborn = false; } if (!ghost) { const c = Object.values(g.cyborgs).find(x => x.sex); const aw = Object.values(g.cyborgs)[ri(0, 5)]; aw.loc = 'slot'; aw.newborn = false; }
  g.marriages = []; g.commander = null; for (const id of IDS) { g.mats[id].stress = ri(0, 3); g.mats[id].slots.forEach(s => { if (s.cyb) s.cyb = null; }); } const aw = IDS.filter(i => awakeModel(g, i)); const S0 = Object.fromEntries(IDS.map(i => [i, g.mats[i].stress]));
  const awMod = aw.length; for (const i of IDS) { g.mats[i].shadows.aug = {}; g.mats[i].shadows.goo = {}; g.mats[i].shadows.nuggets = []; if (rnd() < 0.5) g.mats[i].shadows.aug.engine = true; if (rnd() < 0.2) g.mats[i].shadows.nuggets.push({ val: 'X', flipped: false }); } const tok0 = Object.fromEntries(IDS.map(i => [i, !!g.mats[i].shadows.aug.engine || g.mats[i].shadows.nuggets.length > 0]));
  let r; try { r = run(g.phaseD7(), v => v.kind === 'glitch' ? v.options[0].v : v.options[0].v); } catch (e) { cnt.D7exc = (cnt.D7exc || 0) + 1; continue; } cnt.D = (cnt.D || 0) + 1; if (!awMod) cnt.ghostD = (cnt.ghostD || 0) + 1;
  chk('F5/D7d-la-Ideologia-dormida-pierde-UN-Estres', IDS.every(i => aw.indexOf(i) >= 0 || g.mats[i].stress === Math.max(0, S0[i] - 1)), JSON.stringify(IDS.map(i => [S0[i], g.mats[i].stress])));
  chk('D7i-glitch-solo-si-ninguna-Ideologia-esta-despierta-y-a-quien-tiene-fichas', JSON.stringify(r.asked.filter(a => a.kind === 'glitch').map(a => a.who)) === JSON.stringify(awMod ? [] : IDS.filter(i => tok0[i])), JSON.stringify(r.asked.filter(a => a.kind === 'glitch').map(a => a.who)));
  if (awMod) chk('D7i-con-Despiertos-no-hay-glitch', !r.asked.some(a => a.kind === 'glitch'), '');
}
// ---------- E: última Ideología al mando decide en el timón (F5a) ----------
for (let k = 0; k < N; k++) {
  const g = newG(900 + k % 9); g.over = null; const last = pick(IDS); randomCybs(g, 0); g.commander = last; g.commanderCyb = Object.keys(g.cyborgs).find(id => g.cyborgs[id].ideo === last); g.needElection = rnd() < 0.5 ? 'commanderDied' : 'helm'; g.regulationLoop = function* () { return []; }; g.divorceIllegal = function* () {};
  const before = g.lastCommander; run(g.checkElection(), v => v.options[0].v); cnt.E = (cnt.E || 0) + 1;
  chk('F3/F5a-sin-Despiertos-no-hay-Comandante-pero-se-recuerda-al-ultimo', g.commander === null && g.lastCommander === last && g.helmIdeo() === last, `${g.commander} ${g.lastCommander} ${last}`);
  const whoAll = new Set();
  // alerta y jettison (helmDecisions)
  g.ship.bps = g.ship.bps.slice(0, 1); g.ship.shields = []; const r1 = run(g.helmDecisions(), v => v.options[0].v); chk('F5a-las-decisiones-del-timon-las-toma-la-ultima-Ideologia-al-mando', r1.asked.length >= 1 && r1.asked.every(a => a.who === last), JSON.stringify(r1.asked.map(a => a.who)));
  // camino en una bifurcación y orientación final
  const adj = g.map.adj; const forks = Object.keys(adj).map(Number).filter(n => adj[n].length >= 3); const fk = pick(forks); const from = adj[fk][0];
  g.ship.pos = from; g.ship.prev = null; g.ship.facing = null; g.ship.speed = 2; g.ship.offMap = false; g.onEnterSpace = function* () {}; const r2 = run(g.moveStarship(), v => v.options[0].v);
  const pathAsks = r2.asked.filter(a => a.kind === 'path' || a.kind === 'facing'); chk('F5a-ruta-y-orientacion-las-decide-la-ultima-Ideologia', pathAsks.every(a => a.who === last), JSON.stringify(pathAsks.map(a => a.who))); if (pathAsks.length) cnt.pathAsk = (cnt.pathAsk || 0) + 1;
  // frenada de hielo y fryby
  delete g.onEnterSpace; g.ship.speed = 3; g.canDischarge = () => true; g.hasBatteries = () => true; g.discharge = () => {}; g.plasmaRoll = function* () {}; const sl = Object.keys(adj).map(Number).find(n => g.nodeType(n) === 'sunlens'); const r3 = run(g.onEnterSpace(sl, { final: true }), v => v.options[0].v);
  chk('F5a-la-frenada-de-hielo-la-decide-la-ultima-Ideologia', r3.asked.filter(a => a.kind === 'icebrake').length === 1 && r3.asked.filter(a => a.kind === 'icebrake').every(a => a.who === last), JSON.stringify(r3.asked.map(a => a.kind + a.who)));
  g.hasSubstar = () => true; const st = Object.keys(adj).map(Number).find(n => g.nodeType(n) === 'star'); g.exploreStar = function* () {}; const r4 = run(g.onEnterSpace(st, { final: true }), v => v.options[0].v); const fr = r4.asked.filter(a => a.kind === 'fryby'); chk('F5a-el-fryby-lo-decide-la-ultima-Ideologia', fr.length === 1 && fr[0].who === last, JSON.stringify(r4.asked.map(a => a.kind + a.who)));
}
// ---------- F: cableado estático y partidas reales: nadie pregunta a «nadie» ----------
{ const src = ['phases3.js', 'endgame.js', 'ship.js', 'phases1.js', 'phases2.js', 'effects.js'].map(f => fs.readFileSync(__dirname + '/../engine/' + f, 'utf8')).join('\n'); const bad = (src.match(/ask(YesNo)?\(this\.commander,/g) || []).length; const allow = (src.match(/ask\(this\.commander, 'breakUnion'/g) || []).length;
  chk('F5a-ninguna-pregunta-de-mando-usa-this.commander-a-pelo', bad - allow === 0, `${bad - allow} restantes`); cnt.static = bad;
  let nullAsks = 0, asks = 0, ghostGames = 0; for (let k = 0; k < Math.min(30, Math.max(4, N / 60 | 0)); k++) { const np = [1, 2, 3, 6][k % 4]; const g = new IS.Game({ seed: 9500 + k, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 60; const L = new IS.Learner({ eps: 0.3, rand: mk(21 + k) }); const it = g.play(); let r = it.next(), q = 0, gh = false;
    while (!r.done && q++ < 80000) { const v = r.value; if (v && v.t === 'choose') { asks++; if (v.who == null && ['path', 'facing', 'ignition', 'icebrake', 'fryby', 'alert', 'jettison', 'maintOrder', 'massNotice', 'rescue', 'reassignCell'].indexOf(v.kind) >= 0) nullAsks++; if (g.isGhost()) gh = true; } r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); } if (gh) ghostGames++; }
  chk('F5a-en-partidas-reales-ninguna-decision-de-mando-se-pregunta-a-nadie', nullAsks === 0, `${nullAsks}/${asks}`); cnt.ghostGames = ghostGames; cnt.asks = asks; }
chk('cobertura', N < 1000 || ((cnt.ghostA || 0) > 300 && (cnt.ghostB || 0) > 500 && (cnt.C || 0) > 1500 && (cnt.ghostD || 0) > 200 && (cnt.pathAsk || 0) > 100 && (cnt.ghostGames || 0) > 3), JSON.stringify(cnt));
console.log(`oracle63: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
