// ORÁCULO 99 de Interstellar — MUTACIÓN MASIVA del motor (160 mutantes aleatorios: operadores de comparación, &&/||, true/false y constantes pequeñas en phases1-3, ship, effects, endgame, rules, core).
// Resultado del barrido: 127 muertos por los oráculos 47–98 y 33 SUPERVIVIENTES. Se analizó cada uno: equivalentes/código de arranque (PRNG, guardas de módulo, `&& true`, `extra || {}`) o huecos reales.
// Este oráculo cierra los huecos reales con la regla del libro (texto de /home/claude/x0/rules.txt):
//  [E6c] «Posthuman se NON vi è maggioranza»: con empate de X y O no hay mayoría X ni O: sin Postumano el Ingeniero Jefe lo es (resultados de la carta IGNORADOS); con Postumano ya existente NO se aplica ningún resultado
//        (antes el motor aplicaba el lado «O»: defecto corregido). Mayoría X ⇒ lado «X» («subjetiva»); mayoría O ⇒ lado «O» («objetiva»).
//  [J3a] «Ogni Cyborg vivente vale 4 VP (inclusi embrioni addormentati, il Postumano e i membri sopravvissuti delle squadre di sbarco)»: el Postumano cuenta UNA vez.
//  [E2f] Pod de Jars: «Spendi 2 step di carburante, che non fanno variare la velocità»: con combustible 1 no se puede; con ≥2 quema exactamente 2 y la velocidad no cambia.
//  [Glosario Restore, ISE01:O] «ripristinare un progetto PERDUTO (lato magro)… deve eliminare uno scudo»: solo se ofrecen los Blueprints perdidos; descarta el Escudo elegido; el Blueprint vuelve delgado; si era Jars/Life Support
//        se reabre su ranura de plancha.
//  [ISW08] Transposition: intercambia una Workcell tuya con la de otro jugador y «puede reorganizar Blueprints» (intercambio de dos adyacentes): se ofrecen exactamente n−1 intercambios y se aplica el elegido.
// LÍMITES: (1) los 33 supervivientes se clasifican en RULESAUDIT.md; los equivalentes no tienen prueba posible; (2) el barrido usó semilla fija 12345 y 160 de 1.878 sitios de mutación (8,5 %).
// Uso: node audit/oracle99.js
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
for (let t = 0; t < 6; t++) { const seed = 16000 + t * 53, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    const setNug = (vals) => { g.ship.bow.length = 0; for (const id of IDS) g.mats[id].shadows.nuggets.length = 0; vals.forEach((v, k) => g.ship.bow.push({ uid: 9500 + k, val: v, flipped: false })); };
    const baseBps = () => SHAPES.map(s => ({ shape: s, fat: true, goo: false, cell: [null, null, null, null] }));
    // ===== E6c mayoría / empate =====
    { const NUG = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.id === 'ISE04')))[0]; const chief = 'freedom'; const sv = [g.posthuman, g.posthumanGone, g.endgame];
      g.posthuman = null; g.posthumanGone = false;
      let r;
      setNug(['X', 'X', 'O']); r = run(g.foolhardy(NUG, chief)); W('E6a-mayoria-X-aplica-el-lado-X-(subjetiva)', r.ev.some(e => e.t === 'announce' && /Mayoría X \(subjetiva\)/.test(e.text)), '');
      setNug(['X', 'O', 'O']); r = run(g.foolhardy(NUG, chief)); W('E6b-mayoria-O-aplica-el-lado-O-(objetiva)', r.ev.some(e => e.t === 'announce' && /Mayoría O \(objetiva\)/.test(e.text)), '');
      setNug(['X']); r = run(g.foolhardy(NUG, chief)); W('E6a-una-sola-Pepita-X-es-mayoria-X', r.ev.some(e => e.t === 'announce' && /Mayoría X/.test(e.text)), '');
      setNug(['O']); r = run(g.foolhardy(NUG, chief)); W('E6b-una-sola-Pepita-O-es-mayoria-O', r.ev.some(e => e.t === 'announce' && /Mayoría O/.test(e.text)), '');
      g.posthuman = null; g.endgame = 'coop'; setNug(['X', 'O']); r = run(g.foolhardy(NUG, chief));
      W('E6c-empate-sin-Postumano:-resultados-de-la-carta-ignorados', !r.ev.some(e => e.t === 'announce' && /Mayoría/.test(e.text)) && r.ev.some(e => e.t === 'announce' && /se ignora el resultado/.test(e.text)), '');
      W('E6c-empate-sin-Postumano:-el-Ingeniero-Jefe-es-Postumano-y-el-final-pasa-a-competitivo', g.posthuman === chief && g.endgame === 'king', `${g.posthuman} ${g.endgame}`);
      g.endgame = 'coop'; setNug(['X', 'O']); r = run(g.foolhardy(NUG, 'honor')); // ya existe Postumano (freedom)
      W('E6c-empate-CON-Postumano-existente:-no-hay-mayoria-X-ni-O-y-no-se-aplica-ningun-resultado', !r.ev.some(e => e.t === 'announce' && /Mayoría/.test(e.text)) && g.endgame === 'coop' && g.posthuman === chief && r.ev.some(e => e.t === 'announce' && /ya existe un Posthumano/.test(e.text)), JSON.stringify(r.ev.filter(e => e.t === 'announce').map(e => e.text)));
      { const r2 = run(g.becomePosthuman('honor', 'prueba')); W('E6c-un-segundo-Posthumano-no-se-crea-(solo-uno-por-partida)', g.posthuman === chief && r2.ev.length === 0, ''); }
      [g.posthuman, g.posthumanGone, g.endgame] = sv; bump('ej_E6c'); }
    // ===== J3a el Postumano cuenta una vez =====
    { const id = 'honor'; const cy = g.ideoCyborgs(id); const sv = cy.map(c => c.loc); const svPh = [g.posthuman, g.cyborgs.posthuman && g.cyborgs.posthuman.loc, g.cyborgs.posthuman && g.cyborgs.posthuman.ideo];
      for (const c of cy) c.loc = 'dead'; cy[0].loc = 'jar'; const base = g.matScore(id, 'X').det.cyborgs; W('J3a-1-Cyborg-vivo-en-Ricettacoli-=-4-VP', base === 4, String(base));
      cy[1].loc = 'slot'; W('J3a-2-Cyborgs-vivos-=-8-VP', g.matScore(id, 'X').det.cyborgs === 8, '');
      if (g.cyborgs.posthuman) { g.cyborgs.posthuman.ideo = id; g.cyborgs.posthuman.loc = 'slot'; g.posthuman = id; W('J3a-el-Postumano-vale-4-VP-(una-vez)', g.matScore(id, 'X').det.cyborgs === 12, String(g.matScore(id, 'X').det.cyborgs)); g.cyborgs.posthuman.loc = 'dead'; W('J3a-un-Postumano-muerto-no-cuenta', g.matScore(id, 'X').det.cyborgs === 8, ''); }
      cy.forEach((c, k) => c.loc = sv[k]); if (g.cyborgs.posthuman) { g.posthuman = svPh[0]; g.cyborgs.posthuman.loc = svPh[1]; g.cyborgs.posthuman.ideo = svPh[2]; } bump('ej_J3a'); }
    // ===== E2f Pod de Jars: 2 pasos de combustible =====
    { const id = 'honor'; g.ship.bps = baseBps(); for (const x of IDS) delete g.assign[x];
      g.ship.fuel = 1; W('E2f-Pod-de-Jars-con-1-de-combustible:-tarea-imposible', g.taskPossible(id, 'jars', 'jarspod') === false, '');
      g.ship.fuel = 2; W('E2f-Pod-de-Jars-con-2-de-combustible:-tarea-posible', g.taskPossible(id, 'jars', 'jarspod') === true, '');
      g.ship.fuel = 4; g.ship.speed = 3; g.ship.charge = 6; const asked = []; g.assign[id] = { k: 'maint', shape: 'jars', cell: 'jarspod' };
      run(g.doTask(id, { k: 'maint', shape: 'jars', cell: 'jarspod' }), q => q.options.length === 2 && q.options.every(o => typeof o.v === 'boolean') ? false : q.options[0].v);
      W('E2f-Pod-de-Jars:-quema-exactamente-2-pasos-de-combustible', g.ship.fuel === 2, String(g.ship.fuel)); W('E2f-Pod-de-Jars:-no-cambia-la-velocidad', g.ship.speed === 3, String(g.ship.speed)); bump('ej_E2f'); }
    // ===== Restore (ISE01:O) =====
    { const NUG = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.id === 'ISE01')))[0]; const ch = 'unity';
      g.ship.bps = baseBps().filter(b => b.shape !== 'jars' && b.shape !== 'life'); g.ship.shields = [{ color: 'authority' }, { color: 'equality' }]; setNug(['O']); for (const id of IDS) { g.mats[id].slots[0].busted = true; g.mats[id].slots[1].busted = true; }
      const r = run(g.foolhardy(NUG, ch), q => q.kind === 'restore' ? 'life' : q.kind === 'shield' ? 'equality' : q.options[0].v); const rq = r.asked.find(q => q.kind === 'restore');
      W('Restore-solo-se-ofrecen-los-Blueprints-PERDIDOS', !!rq && rq.options.map(o => o.v).sort().join() === 'jars,life', JSON.stringify(rq && rq.options.map(o => o.v)));
      W('Restore-el-Blueprint-vuelve-DELGADO', !!find(g, 'life') && find(g, 'life').fat === false, '');
      W('Restore-se-descarta-el-Escudo-elegido-(conservacion-de-la-masa)', !g.ship.shields.some(s => s.color === 'equality') && g.ship.shields.some(s => s.color === 'authority'), JSON.stringify(g.ship.shields));
      W('Restore-Life-Support:-se-reabre-la-ranura-2-de-todas-las-planchas', IDS.every(id => !g.mats[id].slots[1].busted), '');
      W('Restore-Life-Support:-la-ranura-1-(Ricettacoli)-sigue-rota-(Jars-no-restaurado)', IDS.every(id => g.mats[id].slots[0].busted), '');
      setNug(['O']); g.ship.shields = [{ color: 'authority' }]; const r2 = run(g.foolhardy(NUG, ch), q => q.kind === 'restore' ? 'jars' : q.options[0].v); W('Restore-Jars:-se-reabre-la-ranura-1', IDS.every(id => !g.mats[id].slots[0].busted) && !!find(g, 'jars'), '');
      g.ship.bps = baseBps(); g.ship.shields = [{ color: 'authority' }]; setNug(['O']); const r3 = run(g.foolhardy(NUG, ch)); W('Restore-sin-Blueprints-perdidos-no-se-descarta-ningun-Escudo', g.ship.shields.length === 1 && r3.ev.some(e => e.t === 'announce' && /No hay Escudo/.test(e.text)), ''); bump('ej_restore'); }
    // ===== ISW08 Transposition =====
    { const SWAP = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.id === 'ISW08')))[0]; const NORM = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.sub !== 'SELFISH' && !c.nugget && !c.neutron)));
      for (const id of IDS) for (const sl of g.mats[id].slots) { for (const w of sl.wcs.splice(0)) { w.loc = 'deck'; g.decks[w.shape].push(w); } }
      const put = (data, id) => { const w = g.makeWorkcell(data); const s = freeSlot(g, id); g.placeWorkcell(w, id, g.mats[id].slots.indexOf(s)); return w; };
      const a = put(NORM[0], 'freedom'), b = put(NORM[1], 'honor'); g.ship.bps = baseBps(); const order0 = g.ship.bps.map(x => x.shape).join();
      const r = run(g.applyCardEffect(SWAP, 'freedom', {}), q => q.kind === 'swapMine' ? a : q.kind === 'swapTheirs' ? b : q.kind === 'rearrange' ? 2 : q.options[0].v); const rq = r.asked.find(q => q.kind === 'rearrange');
      W('ISW08-ofrece-«No»-mas-n-1-intercambios-de-Blueprints-adyacentes', !!rq && rq.options.length === 1 + (g.ship.bps.length - 1), JSON.stringify(rq && rq.options.length));
      W('ISW08-las-Workcells-se-intercambian-entre-las-planchas', g.wcsOnMat('freedom').some(w => w.uid === b.uid) && g.wcsOnMat('honor').some(w => w.uid === a.uid), '');
      const o1 = g.ship.bps.map(x => x.shape); const exp = order0.split(','); [exp[2], exp[3]] = [exp[3], exp[2]]; W('ISW08-el-intercambio-elegido-(2)-cambia-los-Blueprints-3-y-4', o1.join() === exp.join(), o1.join()); bump('ej_ISW08'); }
    return true; });
  if (!done) console.log('(sin partida utilizable) seed', seed);
}
console.log('cobertura', JSON.stringify(cnt));
console.log(`oracle99: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
