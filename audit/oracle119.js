// ORÁCULO 119 de Interstellar — DECIMOSÉPTIMO barrido de mutación masiva (semilla 2718281, 300 mutantes) contra los oráculos 47–118: 276 muertos, 24 supervivientes (92 %). Se cierran los que tienen regla del libro:
//  [F3] Elección con empate de votos: gana el candidato empatado con menor Número de Orden de Pulso; solo se pregunta qué Cyborg es Comandante si controla varios.
//  [E4c] Rescate del Comandante al perder su ranura: rescatado no muere; sin rescate muere.   [Wisp] shortestPath.
// LÍMITES (equivalentes o sin regla observable): los de 111–118 más: empate X/O `nx > no` (effects:39, equivalente: el empate se resuelve antes), `uid=1` inicial (core:55), `shortestPath` `&&`→`||` (equivalente: calcula todo el BFS), etiquetas de medalla/Sunlens/habitable (phases3:249/308/350), `PLASMA[row][Math.min(eff,6)]` (phases3:460), SEATS (phases1:8/42), `isototal` (phases1:82), divorcio forzoso (phases1:407/410), `freed` (phases2:319), reloj anti-estancamiento (phases1:106/131/132), Adán/Eva (endgame:111), `&& true` de gooDie, bucle 15 (phases2:416), `maint &&` (phases1:438, equivalente), `rescued` de bustSlot (equivalente: s.cyb ya es null tras rescatar).
// Uso: node audit/oracle119.js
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



const seeds = [2, 2, 2, 3, 4, 2];
const runv = (gen, ch) => { let r = gen.next(), n = 0; const ev = [], asked = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const q = r.value; ev.push(q); let ans; if (q && q.t === 'choose') { asked.push(q); ans = ch ? ch(q) : q.options[0].v; } r = gen.next(ans); } return { ev, asked, ret: r.value }; };
const withStubs = (g, defs, fn) => { const had = {}, old = {}; for (const k in defs) { had[k] = Object.prototype.hasOwnProperty.call(g, k); old[k] = g[k]; g[k] = defs[k]; } try { return fn(); } finally { for (const k in defs) { if (had[k]) g[k] = old[k]; else delete g[k]; } } };
const noop = function* () { };
for (let t = 0; t < 6; t++) { const seed = 44000 + t * 163, np = seeds[t];
  atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const sh = g.ship;
    // ===== [F3] Empate de votos: gana el candidato empatado con menor Número de Orden de Pulso; si solo tiene UN Cyborg despierto no se pregunta nada =====
    if (np === 2) { const seatOf = i => g.mats[i].controlledBy; const A = IDS.find(i => seatOf(i) === 0), B = IDS.find(i => seatOf(i) === 1);
      const mk1 = (i, n) => ({ id: 'fk' + n, ideo: i, loc: 'slot', newborn: false, name: 'Fake' + n, posthuman: false });
      for (const [two, rev] of [[false, false], [true, false], [false, true], [true, true]]) { const fa = [mk1(A, 'a')], fb = [mk1(B, 'b')]; if (two) fa.push(mk1(A, 'a2'));
        const sv = { nc: g.needElection, cmd: g.commander, cc: g.commanderCyb }; g.needElection = 'commanderDied'; g.commander = null; let n = 0; const first = IDS.indexOf(A) < IDS.indexOf(B) ? A : B; const exp = first === A ? fa : fb;
        const cyborgsSv = g.cyborgs; g.cyborgs = Object.assign({}, g.cyborgs); [...fa, ...fb].forEach(c => g.cyborgs[c.id] = c);
        let r; try { r = withStubs(g, { awakeIdeos: () => rev ? [B, A] : [A, B], ideoCyborgs: i => i === A ? fa : i === B ? fb : [], votesOf: () => 1, wisdomActive: () => false, announce: function (w, tx, m) { return { t: 'announce', who: w, text: tx, meta: m }; } }, () => runv(g.checkElection(), q => q.kind === 'vote' ? (n++ % 2 === 0 ? 0 : 1) : q.options[0].v)); } catch (e) { r = { err: e.message, asked: [] }; }
        const nq = r.asked.filter(q => q.kind === 'newCommander').length;
        const wantQ = exp.length > 1 ? 1 : 0;
        W('F3-empate-' + (rev ? 'inv-' : '') + (two ? 'varios' : 'un') + '-Cyborg:-preguntas-newCommander=' + wantQ, !r.err && nq === wantQ, (r.err || '') + ' nq=' + nq);
        W('F3-empate-gana-el-de-menor-orden-de-pulso', !r.err && g.commander === first, g.commander + ' vs ' + first);
        g.cyborgs = cyborgsSv; g.needElection = sv.nc; g.commander = sv.cmd; g.commanderCyb = sv.cc; bump('empate'); } }
    // ===== [E4c] Rescate del Comandante: si se elige una ranura destino, el Cyborg se salva y no muere; si no se rescata, muere =====
    { const id = IDS[0], m = g.mats[id]; const svSl = m.slots; const cyb = { id: 'rescM', name: 'Resc', ideo: id, loc: 'slot', mat: id, slot: 0, newborn: false };
      for (const pickDest of [true, false]) { m.slots = m.slots.map((x, i) => Object.assign({}, x, { busted: i >= 2, cyb: null, wcs: [], busted0: 0 })); m.slots[0].busted = false; m.slots[1].busted = false; m.slots[0].cyb = cyb; cyb.loc = 'slot'; cyb.slot = 0;
        const killed = [];
        const r = withStubs(g, { helmIdeo: () => id, killCyborg: function* (c, why) { killed.push(c.id); }, noteDryMass: () => { } }, () => runv(g.bustSlot(id, 0, { rescue: true }), q => q.kind === 'rescue' ? (pickDest ? q.options.find(o => o.v && o.v.to === 1).v : null) : q.options[0].v));
        const askedR = r.asked.find(q => q.kind === 'rescue');
        W('E4c-se-ofrece-el-rescate-' + pickDest, !!askedR && askedR.options.some(o => o.v && o.v.to === 1));
        if (pickDest) { W('E4c-rescatado:-no-muere', killed.length === 0 && m.slots[1].cyb === cyb && cyb.slot === 1 && m.slots[0].cyb === null, killed.join() + ' ' + cyb.slot); }
        else W('E4c-sin-rescate:-muere-en-la-ranura-destruida', killed.join() === 'rescM' && m.slots[0].busted === true, killed.join());
        bump('rescate'); }
      m.slots = svSl; }
    // ===== [Wisp] shortestPath: camino más corto por adyacencia =====
    { const svMap = g.map; g.map = { adj: { a: ['b', 'd'], b: ['a', 'c'], c: ['b', 'e'], d: ['a', 'e'], e: ['d', 'c', 'f'], f: ['e'] }, nodes: svMap.nodes };
      const p = g.shortestPath('a', 'f'); W('shortestPath-a→f-por-d,e-(3-pasos)', p.join('') === 'adef', p.join(''));
      W('shortestPath-a→a', g.shortestPath('a', 'a').join('') === 'a'); W('shortestPath-a→c-2-pasos', g.shortestPath('a', 'c').join('') === 'abc', g.shortestPath('a', 'c').join('')); g.map = svMap; bump('shortestPath'); }
    return true;
  });
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle119: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
