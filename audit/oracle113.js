// ORÁCULO 113 de Interstellar — UNDÉCIMO barrido de mutación masiva (semilla 9920417, 300 mutantes nuevos) contra los oráculos 47–112: 274 muertos, 26 supervivientes (91 %). Se cierran los que tienen regla del libro:
//  [Tarea Jars-Pod] cuesta 2 de combustible: con ≥2 se lanza y gasta 2; con menos falla sin gastar.   [Brote de Goo] solo Blueprints sin Goo y con Goo no domesticado.
//  [H6] plasmaRoll devuelve si hubo resultado; nave fantasma = 2 tiradas.   [Posthumano] si muere su carta sale del juego (ya no hay Posthumano).   [ISB08] Alerta roja: muere solo el Goo no domesticado.
//  [chooseBlueprint] filtro opcional; sin candidatos devuelve null sin preguntar.   [ISJ09] decantar + mover hasta 2 Workcells sin fichas de otros playmats a ranuras con hueco (<2).
// LÍMITES (sin regla observable o equivalentes): los de los oráculos 111/112 (guardas de módulo, PRNG/uid, chits, reloj anti-estancamiento, `canReceiveResearch`, `decelNow`, asientos de respaldo phases1:8/20/42, Adán/Eva, divorcio forzoso phases1:407, bucle de Confucio 15, `endMarriage ||`) más: BFS `shortestPath` con `||` (mismo resultado, solo más trabajo), etiqueta de `explorerMedal` (texto), `wcs` de ISJ09 con `tokens` indefinido/array (equivalente), `chooseBlueprint` con `filter ||` (sin filtro lanzaría excepción: detectado por fallo), F4c divorcio automático con `<=` (la pareja casada entre sí no se ofrece, equivalente).
// Uso: node audit/oracle113.js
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
for (let t = 0; t < 6; t++) { const seed = 33000 + t * 127, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const id0 = IDS[0], id1 = IDS[1], id2 = IDS[2];
    const sh = g.ship; const shape0 = sh.bps[0] ? sh.bps[0].shape : 'engine';
    // ===== [Tarea Jars-Pod] cuesta 2 de combustible: con exactamente 2 se lanza; con menos falla sin gastar =====
    { const sv = sh.fuel; const doJ = f => { sh.fuel = f; const calls = []; const bp0 = sh.bps.find(b => b.shape === shape0) || (sh.bps.push({ shape: shape0, goo: false }), sh.bps[sh.bps.length - 1]);
        const r = withStubs(g, { jarsPod: function* (id) { calls.push(id); } }, () => runv(g.doTask(id0, { k: 'task', cell: 'jarspod', shape: shape0 }))); return { calls, fuel: sh.fuel, ev: r.ev }; };
      const a = doJ(2); W('JarsPod-con-combustible-2:-se-lanza-y-gasta-2', a.calls.length === 1 && a.fuel === 0, JSON.stringify([a.calls, a.fuel]));
      const b = doJ(1); W('JarsPod-con-combustible-1:-falla-sin-gastar', b.calls.length === 0 && b.fuel === 1 && b.ev.some(e => e.t === 'announce' && /combustible insuficiente/.test(e.text)));
      const c = doJ(5); W('JarsPod-con-combustible-5:-gasta-solo-2', c.calls.length === 1 && c.fuel === 3);
      sh.fuel = sv; bump('jarspod'); }
    // ===== [Brote de Goo] el jugador solo puede elegir un Blueprint sin Goo y cuyo Goo no esté domesticado =====
    { const sv = { bps: sh.bps, gs: {} }; for (const s of SHAPES) sv.gs[s] = g.goo[s];
      sh.bps = [{ shape: 'engine', goo: false }, { shape: 'jars', goo: true }, { shape: 'life', goo: false }, { shape: 'wardens', goo: false }]; for (const s of SHAPES) g.goo[s] = { state: 'pile' }; g.goo.life = { state: 'domesticated' };
      const outs = []; const r = withStubs(g, { gooOutbreak: function* (s) { outs.push(s); } }, () => runv(g.doTask(id0, { k: 'task', cell: 'outbreak', shape: 'engine' }), q => q.kind === 'outbreakShape' ? q.options[q.options.length - 1].v : q.options[0].v));
      const q = r.asked.find(x => x.kind === 'outbreakShape'); W('Brote-solo-Blueprints-sin-Goo-ni-domesticado', q && q.options.map(o => o.v).sort().join() === 'engine,wardens', q && q.options.map(o => o.v).join());
      W('Brote-se-aplica-al-elegido', outs.join() === 'wardens', outs.join());
      sh.bps = sv.bps; for (const s of SHAPES) g.goo[s] = sv.gs[s]; bump('brote'); }
    // ===== [H6] plasmaRoll devuelve si hubo algún resultado (columna); con «a salvo» no =====
    { const find = (wantCol) => { for (let row = 0; row <= 6; row++) for (let eff = 1; eff <= 6; eff++) { let col = null; try { col = g.plasmaColumn(row, eff); } catch (e) { continue; } if (!!col === wantCol) return { row, eff, col }; } return null; };
      for (const want of [true, false]) { const f = find(want); if (!f) continue; const fx = []; const sv = { em: sh.emShields, fb: sh.fieldBubble, df: g.dozyearFlags };
        sh.emShields = 0; sh.fieldBubble = 0; g.dozyearFlags = {};
        const r = withStubs(g, { d6: () => f.eff, isGhost: () => false, hannoMod: () => 0, plasmaEffect: function* (c) { fx.push(c); } }, () => runv(g.plasmaRoll(f.row, 'oraculo', {})));
        W('H6-plasmaRoll-devuelve-' + want, r.ret === want && fx.length === (want ? 1 : 0), JSON.stringify([f, r.ret, fx]));
        sh.emShields = sv.em; sh.fieldBubble = sv.fb; g.dozyearFlags = sv.df; }
      const f2 = find(true); if (f2) { const fx = []; const r = withStubs(g, { d6: () => f2.eff, isGhost: () => true, hannoMod: () => 0, plasmaEffect: function* (c) { fx.push(c); } }, () => runv(g.plasmaRoll(f2.row, 'oraculo', {}))); W('H6-nave-fantasma:-dos-tiradas-dos-efectos', fx.length === 2 && r.ret === true, fx.length); }
      bump('plasma'); }
    // ===== [Posthumano] si muere, su carta sale del juego: ya no hay Posthumano y el Cyborg deja de serlo =====
    { const c = Object.values(g.cyborgs)[0]; const sv = { loc: c.loc, mat: c.mat, slot: c.slot, ph: c.posthuman, gp: g.posthuman, gone: g.posthumanGone, nb: c.newborn };
      c.loc = 'jar'; c.posthuman = true; g.posthuman = c.ideo; g.posthumanGone = false;
      runv(g.killCyborg(c, 'oraculo')); W('Posthumano-muerto:-el-Cyborg-deja-de-ser-Posthumano', c.posthuman === false && g.posthuman === null && g.posthumanGone === true && c.loc === 'dead', JSON.stringify([c.posthuman, g.posthuman, g.posthumanGone, c.loc]));
      const c2 = Object.values(g.cyborgs)[1]; const sv2 = { loc: c2.loc, ph: c2.posthuman, gp: g.posthuman, gone: g.posthumanGone }; c2.loc = 'jar'; c2.posthuman = false; g.posthuman = id1; g.posthumanGone = false;
      runv(g.killCyborg(c2, 'oraculo')); W('Cyborg-normal-muerto:-no-toca-al-Posthumano-existente', g.posthuman === id1 && g.posthumanGone === false && c2.posthuman === false);
      Object.assign(c, { loc: sv.loc, mat: sv.mat, slot: sv.slot, posthuman: sv.ph, newborn: sv.nb }); Object.assign(c2, { loc: sv2.loc, posthuman: sv2.ph }); g.posthuman = sv.gp; g.posthumanGone = sv.gone; bump('posthumano'); }
    // ===== [ISB08] «Alerta roja»: muere todo el Goo NO domesticado =====
    { const sv = { goos: g.goos, gs: {}, alert: sh.alert }; for (const s of SHAPES) sv.gs[s] = g.goo[s];
      g.goos = [{ shape: 'engine' }, { shape: 'jars' }, { shape: 'life' }]; for (const s of SHAPES) g.goo[s] = { state: 'pile' }; g.goo.jars = { state: 'domesticated' }; const killed = [];
      withStubs(g, { killGoo: s => { killed.push(s); }, awardMed: function* () { return false; } }, () => runv(g._EFFECT.ISB08.call(g, id0)));
      W('ISB08-mata-solo-el-Goo-no-domesticado', killed.sort().join() === 'engine,life', killed.join()); W('ISB08-alerta-roja', sh.alert === 'red');
      g.goos = sv.goos; for (const s of SHAPES) g.goo[s] = sv.gs[s]; sh.alert = sv.alert; bump('ISB08'); }
    // ===== chooseBlueprint: sin filtro ofrece todos; con filtro solo los que cumplen; sin ninguno devuelve null sin preguntar =====
    { const sv = sh.bps; sh.bps = [{ shape: 'engine', fat: true }, { shape: 'life', fat: false }, { shape: 'jars', fat: true }];
      const all = runv(g.chooseBlueprint(id0, 'p')); W('chooseBlueprint-sin-filtro:-todos', all.asked.length === 1 && all.asked[0].options.map(o => o.v).join() === 'engine,life,jars');
      const fat = runv(g.chooseBlueprint(id0, 'p', b => b.fat)); W('chooseBlueprint-filtro-grueso', fat.asked[0].options.map(o => o.v).join() === 'engine,jars');
      const none = runv(g.chooseBlueprint(id0, 'p', b => b.shape === 'x')); W('chooseBlueprint-ninguno:-null-sin-preguntar', none.ret === null && none.asked.length === 0);
      sh.bps = sv; bump('chooseBlueprint'); }
    // ===== [ISJ09] Decantar: el Cyborg ocupa la 1ª ranura libre; luego puede mover hasta 2 Workcells SIN fichas de otros playmats a ranuras de su playmat con hueco (<2 Workcells) =====
    { const A = IDS.find(i => i !== id0); const B = IDS.find(i => i !== A && i !== id0); const cy = Object.values(g.cyborgs).find(c => c.ideo === A); const mat = g.mats[A];
      const setup = (fullSlot1) => { mat.slots.forEach((s, i) => { s.busted = i >= 2; s.cyb = null; s.wcs = []; }); mat.slots[1].wcs = fullSlot1 ? [{ t: 'a' }, { t: 'b' }] : [{ t: 'a' }]; cy.loc = 'jar'; cy.mat = null; cy.slot = null; cy.orphan = true;
        const mb = g.mats[B]; mb.slots.forEach(s => { s.wcs = []; }); mb.slots[0].wcs = [{ t: 'libre1', tokens: [] }, { t: 'libre2' }, { t: 'conficha', tokens: ['x'] }]; return mb; };
      const origAwake = g.isIdeoAwake.bind(g); const go = (full) => { const mb = setup(full); let moved = [];
        const r = withStubs(g, { isIdeoAwake: i => i !== A && origAwake(i), becomeCommander: noop, discardWorkcell: noop, placeWorkcell: (card, m, i) => { moved.push([card.t, m, i]); }, removeWorkcellFromSlot: () => { } }, () => runv(g._EFFECT.ISJ09.call(g, id0), q => q.kind === 'decant' ? cy.id : q.kind === 'stealWc' ? (q.options.find(o => o.v) || q.options[0]).v : q.options[0].v));
        return { asked: r.asked.filter(q => q.kind === 'stealWc'), moved, cyLoc: cy.loc, cySlot: cy.slot }; };
      const full = go(true); W('ISJ09-Cyborg-decantado-a-la-1a-ranura-libre', full.cyLoc === 'slot' && full.cySlot === 0, JSON.stringify([full.cyLoc, full.cySlot]));
      W('ISJ09-ranura-con-2-Workcells-no-admite-mas:-no-pregunta', full.asked.length === 0 && full.moved.length === 0, full.asked.length);
      const hole = go(false); W('ISJ09-hay-hueco:-pregunta-por-Workcells', hole.asked.length >= 1, hole.asked.length);
      const q1 = hole.asked[0]; W('ISJ09-solo-ofrece-Workcells-sin-fichas', q1 && q1.options.filter(o => o.v).every(o => !o.v.tokens || !o.v.tokens.length) && q1.options.some(o => o.v && o.v.t === 'libre1') && q1.options.some(o => o.v && o.v.t === 'libre2') && !q1.options.some(o => o.v && o.v.t === 'conficha'), q1 && q1.options.map(o => o.v && o.v.t).join());
      W('ISJ09-la-Workcell-va-a-la-ranura-con-hueco', hole.moved.length >= 1 && hole.moved[0][1] === A && hole.moved[0][2] === 1, JSON.stringify(hole.moved)); bump('ISJ09'); }
    return true;
  });
  if (done == null) bump('partidas-sin-llegar');
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle113: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
