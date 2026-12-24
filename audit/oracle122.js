// ORÁCULO 122 de Interstellar — cierra límites declarados en 111–121 que SÍ tienen regla o salida observable:
//  [C8h] combustible inicial de la Partida Combinada (220/130/80 tanques → 190/112/65, el paso de la pista inferior).   [F4] Matrimonio concertado: divorcio forzoso, casar y divorcio automático F4c.
//  [H1g] Posthumano: ocupa el lugar de un Cyborg sustituido; sin ninguno en ranura, cualquier ranura libre.   [J2] mundos colonizados = Llegada + Pods de Adán/Eva aterrizados en planeta habitable (parámetro Posthumano/Hermafrodita).   [I6] destinos del Pod de Jars sin los planetas ya usados por Adán/Eva.
// LÍMITES restantes (equivalentes demostrados o sin salida observable): `FUEL_TRACK[k] <= TANKS` con `<` (ningún tanque coincide con un paso de la pista), `k < FUEL_TRACK.length` con `<=` (el paso 7 es undefined), F4c `indexOf < 0` con `<= 0` (si la pareja completa ya existiera no se ofrecería casarla; con un solo extremo ya basta `indexOf(b)<0`), reloj anti-estancamiento, PRNG/uid, guardas de módulo.
// Uso: node audit/oracle122.js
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
class Stop { }
// ===== [C8h] Combustible inicial de la Partida Combinada: 220 / 130 / 80 tanques → el paso de la pista de combustible inferior o igual (190 / 112 / 65) =====
for (const [iso, want] of [['max', 190], ['crisis', 112], ['reckless', 65]]) {
  const g = new IS.Game({ seed: 4600, players: 2, ai: [0, 1], combined: { colors: [IDS[3], IDS[1]], command: IDS[3], isototal: iso } }); g.maxDozyears = 80; const L = new IS.Learner({ storage: { get: () => null, set: () => { } }, eps: 0.2, rand: mk(4600) }); const it = g.play(); let r = {}, q = 0;
  while (q++ < 3000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done || (g.phase !== 'setup' && g.phase)) break; }
  chk('C8h-isototal-' + iso + '-fuel=' + want, IS.FUEL_TRACK[g.ship.fuel] === want, IS.FUEL_TRACK[g.ship.fuel]); bump('isototal'); }
for (let t = 0; t < 6; t++) { const seed = 47000 + t * 179, np = seeds[t];
  atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const A = IDS[0], B = IDS[1], C = IDS[2];
    // ===== [F4] Matrimonio concertado: el Comandante puede DIVORCIAR por la fuerza (el objetivo es el otro cónyuge) o CASAR; un Cyborg ya casado que se casa con otro se divorcia automáticamente =====
    { const ended = []; const sv = { cmd: g.commander, mar: g.marriages };
      const fake = (id) => ({ kind: 'cyborg', cyb: { id: 'c' + id } });
      const base = { adjacentIdeos: i => IDS.filter(x => x !== i), workerOf: id => fake(id), endMarriage: m => ended.push(m.ideos.join('+')) };
      g.commander = A; const m1 = { ideos: [A, C], cyb: ['x', 'y'], ring: A }; g.marriages = [m1];
      let r = withStubs(g, Object.assign({}, base, { marriedTo: () => [m1] }), () => runv(g.enforceRegulation('arranged'), q => { const o = q.options.find(o => o.v && o.v.div === 0); return o.v; }));
      W('F4-divorcio-forzoso:-termina-el-matrimonio', ended.join() === A + '+' + C, ended.join()); W('F4-divorcio-forzoso:-objetivo-el-otro-cónyuge', r.ret && r.ret.target === C, JSON.stringify(r.ret));
      ended.length = 0; g.marriages = [m1];
      r = withStubs(g, Object.assign({}, base, { marriedTo: x => x === A ? [m1] : [] }), () => runv(g.enforceRegulation('arranged'), q => q.options.find(o => o.v && o.v.wed && o.v.wed[0] === A && o.v.wed[1] === B).v));
      W('F4c-ya-casado-que-se-casa-con-otro:-divorcio-automático', ended.join() === A + '+' + C, ended.join()); W('F4-casar-objetivo-el-otro', r.ret && r.ret.target === B, JSON.stringify(r.ret));
      W('F4-el-nuevo-matrimonio-se-registra', g.marriages.some(m => m.ideos[0] === A && m.ideos[1] === B), JSON.stringify(g.marriages.map(m => m.ideos)));
      const asked = withStubs(g, Object.assign({}, base, { marriedTo: () => [] }), () => runv(g.enforceRegulation('arranged'), q => null)).asked[0];
      W('F4-solo-se-ofrece-casar-pares-no-casados-ya-y-sin-Posthumano', asked && !asked.options.some(o => o.v && o.v.wed && o.v.wed[0] === A && o.v.wed[1] === C), '');
      g.commander = sv.cmd; g.marriages = sv.mar; bump('arreglado'); }
    // ===== [H1g] Posthumano: ocupa el lugar de un Cyborg sustituido; sin ninguno en ranura elige cualquier ranura libre =====
    { const mat = g.mats[A]; const svS = mat.slots; const svP = [g.posthuman, g.posthumanGone, g.endgame, g.cyborgs.posthuman];
      const NS = mat.slots.length, LS = NS - 1; for (const [locs, expOpts] of [[[['slot', 0], ['slot', LS]], [0, LS]], [[['jar', null], ['jar', null]], Array.from({ length: NS }, (_, i) => i)], [[['slot', 1], ['jar', null]], [1]]]) {
        mat.slots = mat.slots.map(x => Object.assign({}, x, { busted: false, cyb: null, wcs: [] })); g.posthuman = null; g.posthumanGone = false;
        const cyb = locs.map(([loc, slot], i) => ({ id: 'ph' + i, ideo: A, loc, slot, mat: loc === 'slot' ? A : null }));
        let asked = null; const killed = [];
        try { withStubs(g, { ideoCyborgs: () => cyb, killCyborg: function* (c) { killed.push(c.id); c.loc = 'dead'; }, checkPosthumanByAug: noop }, () => runv(g.becomePosthuman(A, 'oráculo'), q => { if (q.kind === 'posthumanSlot') { asked = q.options.map(o => o.v); return q.options[q.options.length - 1].v; } return q.options[0].v; })); } catch (e) { asked = 'ERR ' + e.message; }
        const nslots = mat.slots.length; const exp = expOpts.filter(i => i < nslots);
        if (exp.length === 1) W('H1g-Posthumano-un-hueco-directo-' + locs.map(l => l.join(':')).join(','), asked === null && mat.slots[exp[0]].cyb && mat.slots[exp[0]].cyb.posthuman, JSON.stringify(asked));
        else W('H1g-Posthumano-opciones-' + locs.map(l => l.join(':')).join(','), Array.isArray(asked) && asked.join() === exp.join() && mat.slots[exp[exp.length - 1]].cyb && mat.slots[exp[exp.length - 1]].cyb.posthuman, JSON.stringify(asked) + ' esp ' + exp.join());
        bump('posthuman'); }
      mat.slots = svS; g.posthuman = svP[0]; g.posthumanGone = svP[1]; g.endgame = svP[2]; if (svP[3] === undefined) delete g.cyborgs.posthuman; else g.cyborgs.posthuman = svP[3]; }
    // ===== [J2] Puntuación final: los mundos colonizados = Llegada + Pods de Adán/Eva con Cyborgs ATERRIZADOS en un planeta habitable (se pasa Posthumano/Hermafrodita a worldInfo) =====
    { const sv = { over: g.over, ae: g.adamEve, eg: g.endgame, res: g.result }; const cy = { l1: { loc: 'landed', posthuman: true }, l2: { loc: 'landed' }, d1: { loc: 'jar' } };
      const run = (ae, hab) => { const argsSeen = []; g.over = { reason: 'arrival' }; g.adamEve = ae; g.endgame = 'coop'; const cs0 = g.cyborgs; g.cyborgs = Object.assign({}, cs0, cy);
        withStubs(g, { matScore: () => ({ vp: 50 }), worldInfo: (st, sl, wi, ph) => { argsSeen.push(ph); return { habitable: hab }; }, liveCybs: () => [{ loc: 'slot', f: 1 }], isFemale: () => true, allNuggets: () => [] }, () => runv(g.finalScore())); g.cyborgs = cs0; const w = g.result && g.result.worlds; return { w, argsSeen }; };
      const a = run([{ star: 's', slot: 0, wi: 0, cyb: ['l1'] }], true); W('J2-mundos=Llegada+Pod-aterrizado-habitable', a.w === 2 && a.argsSeen[0] === true, JSON.stringify(a));
      const b = run([{ star: 's', slot: 0, wi: 0, cyb: ['l2'] }], true); W('J2-Pod-sin-Posthumano-pasa-false-a-worldInfo', b.w === 2 && b.argsSeen[0] === false, JSON.stringify(b));
      const c = run([{ star: 's', slot: 0, wi: 0, cyb: ['l2'] }], false); W('J2-Pod-en-planeta-no-habitable-no-cuenta', c.w === 1, JSON.stringify(c));
      const d = run([{ star: 's', slot: 0, wi: 0, cyb: ['d1'] }], true); W('J2-Pod-sin-Cyborgs-aterrizados-no-cuenta', d.w === 1 && d.argsSeen.length === 0, JSON.stringify(d));
      g.over = sv.over; g.adamEve = sv.ae; g.endgame = sv.eg; g.result = sv.res; bump('finalScore'); }
    // ===== [I6] Pod de Jars: los planetas que ya tienen un Pod de Adán/Eva no son destino =====
    { const star = g.map.nodes.find(x => x.type === 'star'); const rec = { slots: [{ worlds: [['a', 'Mundo A'], ['b', 'Mundo B']] }, { worlds: [['c', 'Mundo C']] }] }; const sv = { ae: g.adamEve, ex: g.explored[star ? star.id : 'x'] };
      const sid = star ? star.id : 'x'; g.explored[sid] = rec; let seen = null; const lc = [{ id: 'jj', loc: 'jar' }];
      for (const [ae, exp] of [[[], ['Mundo A', 'Mundo B', 'Mundo C']], [[{ star: sid, slot: 0, wi: 1 }], ['Mundo A', 'Mundo C']], [[{ star: 'otra', slot: 0, wi: 0 }], ['Mundo A', 'Mundo B', 'Mundo C']], [[{ star: sid, slot: 1, wi: 0 }, { star: sid, slot: 0, wi: 0 }], ['Mundo B']]]) {
        g.adamEve = ae; seen = 'noask';
        try { withStubs(g, { starsAhead: () => [sid], liveCybs: () => lc, exploreStar: noop, leaveWithPod: () => { throw new Stop(); } }, () => runv(g.jarsPod(A), q => { if (q.kind === 'podWorld') { seen = q.options.map(o => o.label); } return q.options[0].v; })); } catch (e) { if (!(e instanceof Stop)) throw e; }
        if (exp.length === 1) W('I6-un-solo-destino-libre-no-pregunta', seen === 'noask', JSON.stringify(seen)); else W('I6-destinos-libres-' + exp.join(), Array.isArray(seen) && seen.join() === exp.join(), JSON.stringify(seen)); bump('podWorld'); }
      g.adamEve = sv.ae; if (sv.ex === undefined) delete g.explored[sid]; else g.explored[sid] = sv.ex; }

    // ===== [I4] Pod de Jars: se aterriza con éxito → worldInfo recibe si hay Posthumano/Hermafrodita entre los supervivientes =====
    { const star2 = g.map.nodes.find(x => x.type === 'star'); const sid = star2 ? star2.id : 'x'; const svE = g.explored[sid], svAE = g.adamEve, svCy = g.cyborgs;
      g.explored[sid] = { slots: [{ worlds: [['a', 'Mundo A']] }] };
      for (const [flags, exp] of [[{ posthuman: true }, true], [{ hermaphrodite: true }, true], [{}, false]]) {
        const c = Object.assign({ id: 'pj', name: 'PJ', loc: 'jar' }, flags); let got = 'nada'; g.adamEve = [];
        try { withStubs(g, { leaveWithPod: x => { x.loc = 'party'; }, podRisk: noop, awardSeedMedals: function* () { return []; }, worldInfo: (a, b, d, ph) => { got = ph; throw new Stop(); } }, () => runv(g.launchParty([c], sid, { slot: 0, wi: 0 }))); } catch (e) { if (!(e instanceof Stop)) throw e; }
        W('I4-worldInfo-recibe-Posthumano/Hermafrodita=' + exp + '-' + Object.keys(flags).join(''), got === exp, String(got)); W('I4-el-Pod-queda-registrado-en-adamEve', g.adamEve.length === 1 && g.adamEve[0].cyb.join() === 'pj' && c.loc === 'landed', JSON.stringify(g.adamEve)); bump('podLand'); }
      g.adamEve = svAE; if (svE === undefined) delete g.explored[sid]; else g.explored[sid] = svE; }
    // ===== [H1g] Posthumano: sin ranura posible (todas destruidas) no se coloca la carta =====
    { const mat = g.mats[A]; const svS = mat.slots; const svP = [g.posthuman, g.posthumanGone, g.endgame, g.cyborgs.posthuman, g.ideos[A].cyb && g.ideos[A].cyb.P];
      mat.slots = mat.slots.map(x => Object.assign({}, x, { busted: true, cyb: null, wcs: [] })); g.posthuman = null; g.posthumanGone = false; delete g.cyborgs.posthuman;
      withStubs(g, { ideoCyborgs: () => [], killCyborg: noop, checkPosthumanByAug: noop }, () => runv(g.becomePosthuman(A, 'oráculo')));
      W('H1g-Posthumano-sin-ranura-posible:-no-se-coloca-la-carta', !mat.slots.some(x => x.cyb && x.cyb.posthuman) && g.cyborgs.posthuman === undefined, ''); W('H1g-Posthumano-sin-ranura:-sigue-siendo-Posthumano-la-ideologia', g.posthuman === A);
      mat.slots = svS; g.posthuman = svP[0]; g.posthumanGone = svP[1]; g.endgame = svP[2]; if (svP[3] === undefined) delete g.cyborgs.posthuman; else g.cyborgs.posthuman = svP[3]; bump('sinSlot'); }
    return true;
  });
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle122: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
