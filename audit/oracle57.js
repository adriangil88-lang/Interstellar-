// ORÁCULO 57 de Interstellar — CONDICIONES DE FIN DE PARTIDA (J1a–d, Guerra Posthumana, salida del mapa D5h). Modelo propio desde el reglamento.
//  J1a Arrivo: velocidad 0 en una Estrella con un mundo habitable (Riccioli d'oro con la materia justa e idratazione, o Troglodita con Postumano/Ermafrodita VIVO A BORDO);
//      obligatorio al final de D4 si queda algún Cyborg a bordo; si hay varios mundos habitables decide el Comandante (I6c); un mundo ya colonizado no cuenta.
//  J1b Aborto: solo por unanimidad (acción del motor `abortMission`).  J1c: volar fuera del mapa (D5h) → fin.
//  J1d Ritorno al Sole: tras haber salido de Sol; con velocidad 0 termina; con velocidad >0 el Comandante decide y la Tierra manda remolcadores (frena a 0 sin combustible).
//      Guerra Posthumana: tirada de Plasma fila 5 si hay Posthumanos A BORDO; si mueren todos → extinción.   Sin humanos (a bordo, en jarras o aterrizados) → fracaso inmediato.
// LÍMITES: «intrappolato in Orbita» (J1c) no está definido con precisión en el texto → no se verifica (ver RULESAUDIT); el reinicio con Cyborgs nuevos de J1d no está implementado.
// Uso: node audit/oracle57.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 3000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 5757; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function mkGame(seed, np) { const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; const L = new IS.Learner({ eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 2 && !g.over) && q++ < 30000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } return g; }
// maneja un generador contestando las preguntas con `answer(ev)`; devuelve eventos
function run(it, answer) { let r = it.next(), n = 0; const ev = []; while (!r.done) { if (++n > 300) throw new Error('bucle'); const v = r.value; ev.push(v); r = it.next(v && v.t === 'choose' ? answer(v) : undefined); } return ev; }
const games = []; for (let k = 0; k < 6; k++) { const g = mkGame(9100 + k * 31, [1, 2, 3, 6][k % 4]); if (g) games.push(g); }
const stars = n => Object.keys(n.map.adj).filter(x => n.map.nodes[x].type === 'star');
let cEnd = {}, cases = 0, tugs = 0, wars = 0, multi = 0, exits = 0, moves = 0;
for (let k = 0; k < N; k++) {
  const g = pick(games); const sh = g.ship; const sol = g.map.sol;
  const bk = JSON.stringify([sh.speed, sh.pos, sh.orbitStar, sh.leftSol, g.dozyear]);
  g.over = null; g.result = null; g.adamEve = []; const ST = stars(g);
  // --- estado aleatorio ---
  const all = Object.values(g.cyborgs); for (const c of all) c.loc = pick(['slot', 'slot', 'jar', 'landed', 'dead']);
  if (rnd() < 0.35) all.forEach(c => c.loc = 'dead');
  if (!g.cyborgs.posthuman) g.cyborgs.posthuman = { id: 'posthuman', ideo: 'unity', loc: 'slot', age: 3, sex: 'F', name: 'Posthumano' };
  const post = g.cyborgs.posthuman; if (post) { post.loc = pick(['slot', 'jar', 'landed', 'dead']); post.posthuman = true; }
  g.posthuman = rnd() < 0.5 ? (post ? post.ideo || 'unity' : 'unity') : null;
  all.forEach(c => { c.hermaphrodite = rnd() < 0.1; if (c !== post) c.posthuman = false; });
  sh.offMap = rnd() < 0.12; g.dozyear = ri(1, 4); sh.speed = ri(0, 4); sh.leftSol = rnd() < 0.7;
  const atSol = rnd() < 0.35; const st = pick(ST); sh.pos = atSol ? sol : st; sh.prev = null;
  sh.orbitStar = atSol ? null : (rnd() < 0.85 ? st : null);
  // mundos
  const NW = ri(0, 3), hab = {}, worlds = [];
  for (let i = 0; i < NW; i++) { worlds.push([0, 'W' + i]); }
  const slots = [{ worlds: worlds.slice(0, 2).map(w => [0, w[1]]) }, { worlds: worlds.slice(2).map(w => [0, w[1]]) }];
  g.explored[st] = rnd() < 0.9 ? { slots } : undefined; if (!g.explored[st]) delete g.explored[st];
  for (let si = 0; si < slots.length; si++) for (let wi = 0; wi < slots[si].worlds.length; wi++) hab[st + ':' + si + ':' + wi] = rnd() < 0.5 ? (rnd() < 0.5 ? 'g' : 't') : '';   // g: Goldilocks; t: Troglodita (requiere Posthumano/Ermafrodita a bordo)
  const trogArgs = []; g.worldInfo = (s, si, wi, tro) => { const h = hab[s + ':' + si + ':' + wi]; trogArgs.push(!!tro); return { habitable: h === 'g' || (h === 't' && !!tro) }; };
  const settled = new Set(); if (rnd() < 0.3 && slots[0].worlds.length) { g.adamEve = [{ star: st, slot: 0, wi: 0, cyb: [] }]; settled.add(st + ':0:0'); }
  // espías
  const rolls = []; g.plasmaRoll = function* (row, why) { rolls.push(row); if (spyKill) for (const c of Object.values(g.cyborgs)) c.loc = 'dead'; };
  const spyKill = rnd() < 0.3;
  const sbefore = { off: sh.offMap, speed: sh.speed, pos: sh.pos, orb: sh.orbitStar, left: sh.leftSol, doz: g.dozyear };
  const live = Object.values(g.cyborgs).filter(c => c.loc !== 'dead'); const humans = live.filter(c => ['slot', 'jar', 'landed'].includes(c.loc)); const aboard = live.filter(c => c.loc === 'slot' || c.loc === 'jar');
  const phAboard = !!(g.posthuman && post && (post.loc === 'slot' || post.loc === 'jar'));
  const tro = aboard.some(c => c.posthuman || c.hermaphrodite);
  const habList = []; if (st in g.explored || g.explored[st]) { const rec = g.explored[st]; for (let si = 0; si < rec.slots.length; si++) for (let wi = 0; wi < rec.slots[si].worlds.length; wi++) { if (settled.has(st + ':' + si + ':' + wi)) continue; const h = hab[st + ':' + si + ':' + wi]; if ((h === 'g' || (h === 't' && tro)) && aboard.length) habList.push({ si, wi, name: rec.slots[si].worlds[wi][1] }); } }
  const asks = []; const policy = rnd() < 0.5 ? 'first' : 'last'; const answer = v => { asks.push(v); let o = v.options; if (v.kind === 'solOrbit') return policy === 'first' ? true : false; return (policy === 'first' ? o[0] : o[o.length - 1]).v; };
  // --- modelo ---
  let exp; // {over, speedAfter, rolls, asks}
  if (!humans.length) exp = { over: 'extinct', rolls: 0 };
  else if (sh.offMap) exp = { over: 'exit', rolls: 0 };
  else {
    let spd = sh.speed, tugged = false;
    if (spd > 0 && sh.pos === sol && g.dozyear > 1 && sh.leftSol) { tugged = true; if (policy === 'first') spd = 0; }
    if (spd === 0 && sh.pos === sol && g.dozyear > 1 && sh.leftSol) { exp = { over: 'sol', rolls: phAboard ? 1 : 0, tug: tugged && policy === 'first' }; if (phAboard && spyKill) exp = { over: 'extinct', rolls: 1, tug: exp.tug }; if (tugged && policy === 'first') tugs++; if (phAboard) wars++; }
    else {
      exp = { over: null, rolls: 0, tug: false, leftSolAfter: sh.pos !== sol ? true : sh.leftSol, ask: tugged ? 1 : 0 };
      if (spd === 0 && sh.orbitStar != null && g.nodeType(sh.orbitStar) === 'star' && g.explored[sh.orbitStar] && habList.length) { exp.over = 'arrival'; exp.world = habList.length === 1 ? habList[0] : (policy === 'first' ? habList[0] : habList[habList.length - 1]); if (habList.length > 1) multi++; }
    }
  }
  let ev; try { ev = run(g.endgameCheck(), answer); } catch (e) { chk('X-sin-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); sh.speed = sbefore.speed; continue; } cases++;
  const got = g.over ? g.over.reason : null; cEnd[got] = (cEnd[got] || 0) + 1;
  const dsc = JSON.stringify({ sbefore, exp, got, rolls, post: post && post.loc, ph: g.posthuman, humans: humans.length });
  chk('J1-resultado-fin', got === exp.over, dsc);
  chk('J1d-Guerra-Posthumana-solo-con-Posthumano-a-bordo', rolls.length === (exp.rolls || 0) && rolls.every(r => r === 5), dsc);
  if (exp.over === 'sol') chk('J1d-remolcadores-frenan-a-0-sin-combustible', sh.speed === 0, dsc);
  if (exp.over === 'sol' && !exp.tug) chk('J1d-sin-remolcadores-si-ya-va-a-0', !asks.some(a => a.kind === 'solOrbit') || sbefore.speed > 0, dsc);
  if (sbefore.speed > 0 && sbefore.pos === sol && sbefore.doz > 1 && sbefore.left && humans.length && !sbefore.off) chk('J1d-el-Comandante-decide-entrar-en-Sol', asks.filter(a => a.kind === 'solOrbit').length === 1 && (policy === 'first' ? g.over && g.over.reason !== 'extinct' ? sh.speed === 0 : true : sh.speed === sbefore.speed && (!g.over || g.over.reason !== 'sol')), dsc);
  chk('J1d-no-hay-remolcadores-fuera-de-condicion', asks.some(a => a.kind === 'solOrbit') === (sbefore.speed > 0 && sbefore.pos === sol && sbefore.doz > 1 && !!sbefore.left && humans.length > 0 && !sbefore.off), dsc);
  if (exp.over === 'exit') chk('D5h-fuera-del-mapa-termina-en-el-D4-sin-tiradas-ni-preguntas', asks.length === 0 && rolls.length === 0, dsc);
  if (exp.over === null && humans.length) { chk('J1-sin-fin-sin-condicion', !g.over, dsc); chk('J1d-leftSol-se-marca-al-salir-de-Sol', sh.leftSol === exp.leftSolAfter || (sbefore.pos === sol), dsc); }
  if (exp.over === 'arrival') {
    chk('J1a-mundo-elegido', g.over.star === sh.orbitStar && g.over.slot === exp.world.si && g.over.wi === exp.world.wi && g.over.world === exp.world.name, dsc + JSON.stringify(g.over));
    chk('J1a-solo-pregunta-con-varios-mundos', asks.filter(a => a.kind === 'arrivalWorld').length === (habList.length > 1 ? 1 : 0), dsc);
    chk('I6-Troglodita-solo-con-Posthumano-Ermafrodito-vivo-a-bordo', trogArgs.every(t => t === tro), dsc);
  }
  if (exp.over === 'extinct' && !humans.length) chk('J1-extincion-no-tira-Plasma', rolls.length === 0, dsc);
  sh.offMap = false; sh.speed = sbefore.speed; sh.pos = sbefore.pos; sh.orbitStar = sbefore.orb; sh.leftSol = sbefore.left; g.dozyear = sbefore.doz;
}
// --- J1b aborto, J1c salida del mapa (D5h) ---
for (let k = 0; k < 60; k++) {
  const g = pick(games); g.over = null; run(g.abortMission(), () => 0); chk('J1b-aborto-es-fracaso-inmediato', g.over && g.over.reason === 'abort');
  g.over = null; g.result = null; g.ship.offMap = false; run(g.leaveMap(), () => 0); chk('J1c-salida-del-mapa-marca-fuera-sin-terminar-antes-del-D4', g.ship.offMap === true && !g.over); g.ship.offMap = false;
  g.over = null;
}
// --- D5h: el movimiento sigue el camino sin volver atrás y sale del mapa al quedarse sin espacios ---
for (let k = 0; k < Math.min(N, 1500); k++) {
  const g = pick(games); const sh = g.ship; g.over = null; const adj = g.map.adj; const nodes = Object.keys(adj);
  const entered = []; g.onEnterSpace = function* (n, o) { entered.push([n, !!o.final]); };
  g.exploreStar = function* () {};
  const start = pick(nodes); sh.pos = start; const nb = adj[start]; sh.prev = rnd() < 0.9 ? pick(nb) : null; sh.facing = rnd() < 0.5 && nb.length ? pick(nb.filter(n => n !== sh.prev).concat([null])) : null; sh.speed = ri(1, 4);
  sh.offMap = false; const sv = { pos: sh.pos, prev: sh.prev, facing: sh.facing, speed: sh.speed };
  const asks = [], choices = []; const answer = v => { asks.push(v); const c = v.kind === 'path' ? pick(v.options).v : v.options[0].v; choices.push(c); return c; };
  let ev; try { ev = run(g.moveStarship(), answer); } catch (e) { chk('X-mov-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  // replay independiente con las mismas elecciones del Comandante
  let pos = sv.pos, prev = sv.prev, exited = false, ci = 0, qn = 0, bad = null; const path = [];
  for (let step = 0; step < sv.speed; step++) {
    let nx = adj[pos].filter(n => n !== prev); if (step === 0 && sv.facing != null && nx.indexOf(sv.facing) >= 0) nx = [sv.facing];
    if (!nx.length) { exited = true; break; }
    let n; if (nx.length === 1) n = nx[0]; else { const a = asks[qn++]; if (!a || a.kind !== 'path' || JSON.stringify(a.options.map(o => o.v).sort()) !== JSON.stringify(nx.slice().sort())) bad = 'opciones de camino ' + JSON.stringify([a && a.options && a.options.map(o => o.v), nx]); n = a ? choices[asks.indexOf(a)] : nx[0]; }
    prev = pos; pos = n; path.push(pos);
  }
  chk('D5h-pregunta-de-camino-solo-en-intersecciones-con-las-salidas-correctas', !bad, bad + JSON.stringify(sv));
  moves++;
  if (exited) { exits++; chk('D5h-entrar-en-la-salida-sale-del-mapa-tras-aplicar-los-eventos', sh.offMap === true && !g.over && JSON.stringify(entered.map(e => e[0])) === JSON.stringify(path) && (!entered.length || entered[entered.length - 1][1] === true), JSON.stringify({ sv, entered, path, off: sh.offMap, over: g.over })); sh.offMap = false; continue; }
  const fw = adj[pos].filter(n => n !== prev);
  chk('D5h-recorrido-igual-al-modelo', JSON.stringify(entered.map(e => e[0])) === JSON.stringify(path) && sh.pos === pos && sh.prev === prev, JSON.stringify({ sv, entered, path, pos: sh.pos }));
  chk('D5h-recorre-exactamente-velocidad-espacios', entered.length === sv.speed, JSON.stringify({ sv, entered, over: g.over }));
  chk('D5h-solo-el-ultimo-es-final', entered.every((e, i) => e[1] === (i === entered.length - 1)), JSON.stringify(entered));
  chk('D5h-sin-salida-adelante-es-fuera-del-mapa', !g.over && (!!sh.offMap) === !fw.length, JSON.stringify({ sv, fw, over: g.over, pos: sh.pos }));
  if (fw.length >= 1) chk('D5h-orientacion-final-adelante', fw.indexOf(sh.facing) >= 0, JSON.stringify({ fw, facing: sh.facing }));
}
chk('cobertura', cases >= N * 0.9 && (N < 1000 || tugs > 0 && wars > 0 && multi > 0 && exits > 0 && (cEnd.arrival || 0) > 0 && (cEnd.sol || 0) > 0 && (cEnd.extinct || 0) > 0), JSON.stringify({ cases, tugs, wars, multi, exits, cEnd }));
console.log(`oracle57: ${ok} ok, ${fails} fallos (${cases} comprobaciones de fin ${JSON.stringify(cEnd)}, remolcadores ${tugs}, guerras posthumanas ${wars}, llegadas con varios mundos ${multi}, movimientos ${moves} (salidas ${exits}))`);
if (fails) process.exit(1);
