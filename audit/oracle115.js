// ORÁCULO 115 de Interstellar — DECIMOTERCER barrido de mutación masiva (semilla 1123581, 300 mutantes nuevos) contra los oráculos 47–114: 267 muertos, 33 supervivientes (89 %). Se cierran los que tienen regla del libro:
//  [C] Estado inicial de la nave: sin ignición ni estatorreactor.   [F3] Votación: cada jugador vota con una ideología que controla (el Comandante si lo controla).   [F6] Posthumano: descarta las Workcells de su ranura no voluntariamente y la ocupa.
//  [ISW05 O] Examinar los mazos: se investiga exactamente la carta elegida (por uid) y solo esa sale de su mazo.   [F1d] taskPossible: Jettison/tareas sin restricción posibles; Blueprint inexistente imposible.
//  [I1] exploreStar devuelve false sin sistema o ya explorado.   [D4] Tareas con baterías: coste 0 no exige carga; con coste ≥1 hace falta carga−coste ≥ 1.
// LÍMITES (sin regla observable o equivalentes): los de 111–114 (guardas de módulo, PRNG/uid, chits, reloj anti-estancamiento phases1:106–132, `canReceiveResearch`, `posthumanIdeo`, asientos de respaldo phases1:8/20/22/42/69, Adán/Eva endgame:39/111, divorcio forzoso, `endMarriage ||`, `dryMass`/`zeppelins`/`shieldBP`, bucles de 12/15 iteraciones, preguntas de opción única, F4c con `<=`, Asimilación `freed` phases2:319) más: etiquetas de texto (`d > 0` en phases3:94, NM, cellName, opciones de Wisp phases3:350).
// Uso: node audit/oracle115.js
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



const seeds = [2, 3, 4, 6, 2, 5];
const runv = (gen, ch) => { let r = gen.next(), n = 0; const ev = [], asked = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const q = r.value; ev.push(q); let ans; if (q && q.t === 'choose') { asked.push(q); ans = ch ? ch(q) : q.options[0].v; } r = gen.next(ans); } return { ev, asked, ret: r.value }; };
const withStubs = (g, defs, fn) => { const had = {}, old = {}; for (const k in defs) { had[k] = Object.prototype.hasOwnProperty.call(g, k); old[k] = g[k]; g[k] = defs[k]; } try { return fn(); } finally { for (const k in defs) { if (had[k]) g[k] = old[k]; else delete g[k]; } } };
const noop = function* () { };
// ===== [C] Estado inicial de la nave: sin ignición ni estatorreactor =====
for (const np of [2, 3, 4, 5, 6]) { const g0 = new IS.Game({ seed: 91 + np, players: np }); chk('C-inicio:-la-nave-no-esta-encendida-ni-es-estatorreactor', g0.ship.ignited === false && g0.ship.ramjet === false, 'np=' + np); bump('inicio'); }
for (let t = 0; t < 6; t++) { const seed = 37000 + t * 137, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const id0 = IDS[0], id1 = IDS[1], id2 = IDS[2];
    const sh = g.ship; const shape0 = sh.bps[0] ? sh.bps[0].shape : 'engine';
    // ===== [F3] Votación: cada jugador vota a través de una ideología que CONTROLA (el Comandante si la controla; si no, su primera) =====
    { const A = IDS.find(i => g.mats[i].controlledBy != null); const B = IDS.find(i => i !== A && g.mats[i].controlledBy !== g.mats[A].controlledBy);
      if (A && B) { const cmd0 = g.commander, ne = g.needElection; g.commander = A; g.needElection = 'mutiny'; const cy = i => ({ id: 'f' + i, ideo: i, loc: 'slot', newborn: false, name: i }); const whos = [];
        try { withStubs(g, { awakeIdeos: () => [A, B], ideoCyborgs: i => [cy(i)], wisdomActive: () => false }, () => runv(g.checkElection(), q => { if (q.kind === 'vote') { whos.push([q.who, q.meta.seat]); } if (q.kind === 'vote' && whos.length >= g.players.length) throw new Error('STOP'); return q.options[0].v; })); } catch (e) { if (e.message !== 'STOP') throw e; }
        W('F3-un-voto-por-jugador', whos.length === g.players.length, whos.length);
        for (const [who, seat] of whos) W('F3-cada-jugador-vota-con-una-ideologia-que-controla', g.mats[who].controlledBy === seat, who + ' seat ' + seat);
        const pA = g.mats[A].controlledBy; const mine = whos.find(w => w[1] === pA); W('F3-el-jugador-del-Comandante-vota-con-el-Comandante', mine && mine[0] === A, JSON.stringify(mine));
        g.commander = cmd0; g.needElection = ne; bump('votacion'); } }
    // ===== [F6] Posthumano: sus Workcells de la ranura se descartan NO voluntariamente =====
    { const ideo = id1; const mat = g.mats[ideo]; const svs = mat.slots.map(s => ({ b: s.busted, c: s.cyb, w: s.wcs })); mat.slots.forEach((s, i) => { s.busted = i !== 0; s.cyb = null; s.wcs = i === 0 ? [{ t: 'w' }] : []; });
      const svpost = [g.posthuman, g.posthumanGone]; g.posthuman = null; g.posthumanGone = false; const disc = []; const svPh = g.cyborgs.posthuman, svP = g.ideos[ideo].cyb && g.ideos[ideo].cyb.P;
      withStubs(g, { ideoCyborgs: () => [], discardWorkcell: function* (w, vol) { disc.push([w.t, vol]); } }, () => runv(g.becomePosthuman(ideo, 'oraculo')));
      W('F6-Posthumano-descarta-Workcells-no-voluntariamente', disc.length === 1 && disc[0][0] === 'w' && disc[0][1] === false, JSON.stringify(disc));
      W('F6-Posthumano-ocupa-la-ranura', g.cyborgs.posthuman && g.cyborgs.posthuman.slot === 0 && mat.slots[0].cyb === g.cyborgs.posthuman && g.cyborgs.posthuman.posthuman === true);
      mat.slots.forEach((s, i) => { s.busted = svs[i].b; s.cyb = svs[i].c; s.wcs = svs[i].w; }); if (svPh) g.cyborgs.posthuman = svPh; else delete g.cyborgs.posthuman; if (g.ideos[ideo].cyb) g.ideos[ideo].cyb.P = svP; g.posthuman = svpost[0]; g.posthumanGone = svpost[1]; bump('posthumano'); }
    // ===== [ISW05 O] Examinar los mazos: se investiga EXACTAMENTE la carta elegida (por uid) y sale de su mazo =====
    { const svd = {}; for (const s of SHAPES) svd[s] = g.decks[s]; const mkc = (u, s) => ({ uid: u, t: 'C' + u, shape: s });
      g.decks.engine = [mkc('u1', 'engine'), mkc('u2', 'engine'), mkc('u3', 'engine')]; g.decks.life = [mkc('u4', 'life')]; for (const s of SHAPES) if (s !== 'engine' && s !== 'life') g.decks[s] = [];
      const got = []; withStubs(g, { placeResearched: function* (ch, card) { got.push(card.uid); } }, () => runv(g._FOOL['ISW05:O'].call(g, id0), q => q.options.find(o => o.v.uid === 'u2').v));
      W('ISW05-O-investiga-la-carta-elegida', got.join() === 'u2', got.join()); W('ISW05-O-sale-de-su-mazo-solo-esa', g.decks.engine.map(c => c.uid).join() === 'u1,u3' && g.decks.life.length === 1, g.decks.engine.map(c => c.uid).join());
      const got2 = []; withStubs(g, { placeResearched: function* (ch, card) { got2.push(card.uid); } }, () => runv(g._FOOL['ISW05:O'].call(g, id0), q => q.options.find(o => o.v.uid === 'u4').v)); W('ISW05-O-otra-forma:-la-elegida', got2.join() === 'u4' && g.decks.life.length === 0, got2.join());
      for (const s of SHAPES) g.decks[s] = [];
      const r = withStubs(g, { placeResearched: noop }, () => runv(g._FOOL['ISW05:O'].call(g, id0))); W('ISW05-O-sin-cartas:-no-pregunta', r.asked.length === 0 && r.ev.some(e => e.t === 'announce' && /No queda ninguna carta/.test(e.text)));
      for (const s of SHAPES) g.decks[s] = svd[s]; bump('ISW05'); }
    // ===== [F1d] taskPossible: tarea desconocida o Jettison siempre posible; Blueprint inexistente imposible =====
    { W('F1d-Jettison-siempre-posible', g.taskPossible(id0, shape0, 'jettison') === true); W('F1d-tarea-sin-restricciones-posible', g.taskPossible(id0, shape0, 'zzz') === true);
      W('F1d-Blueprint-inexistente:-imposible', g.taskPossible(id0, 'noexiste', 'ignition') === false); bump('taskPossible'); }
    // ===== [I1] exploreStar devuelve false si no hay sistema o ya está explorado =====
    { const star = g.map.nodes.find(n => n.type === 'star').id; const r0 = withStubs(g, { systemOf: () => null }, () => runv(g.exploreStar(star))); W('I1-exploreStar-sin-sistema:-false', r0.ret === false);
      const had = g.explored[star]; g.explored[star] = { slots: [] }; const r1 = runv(g.exploreStar(star)); W('I1-exploreStar-ya-explorada:-false', r1.ret === false && r1.ev.length === 0); if (had) g.explored[star] = had; else delete g.explored[star]; bump('explore'); }
    // ===== [D4] Tareas con baterías: coste 0 no exige carga; coste ≥1 exige poder descargar (carga−coste ≥ 1) =====
    { const svc = sh.charge; const bow0 = sh.bow; const trial = (task, cost, charge) => { sh.charge = charge; sh.bow = [{ val: 'X', flipped: false }]; const nug0 = g.mats[id0].shadows.nuggets.length; const r = withStubs(g, { taskCost: () => cost, jarsPod: noop, spawnDustbug: noop }, () => runv(g.doTask(id0, { k: 'task', cell: task, shape: shape0 }))); return { fail: r.ev.some(e => e.t === 'announce' && /baterías insuficientes/.test(e.text)) }; };
      W('D4-prospectar-coste-0-con-carga-0:-no-falla', trial('prospect', 0, 0).fail === false);
      W('D4-prospectar-coste-1-con-carga-1:-falla', trial('prospect', 1, 1).fail === true); W('D4-prospectar-coste-1-con-carga-2:-no-falla', trial('prospect', 1, 2).fail === false);
      W('D4-Wisp-coste-1-con-carga-1:-falla', trial('wisp', 1, 1).fail === true);
      sh.charge = svc; sh.bow = bow0; bump('baterias'); }
    return true;
  });
  if (done == null) bump('partidas-sin-llegar');
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle115: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
