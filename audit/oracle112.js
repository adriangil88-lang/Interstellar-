// ORÁCULO 112 de Interstellar — DÉCIMO barrido de mutación masiva (semilla 5772156, 300 mutantes nuevos) contra los oráculos 47–111: 261 muertos, 39 supervivientes (87 %). Se cierran los que tienen regla del libro:
//  [Arduinna] Sabiduría: designa cualquier tirada de Workcell para crear Goo SOLO si está en una ranura, su Sabiduría está activa, hay Blueprint de esa forma sin Goo y el Goo no está domesticado.
//  [E4a] Aviso de masa: mover la nave 1 espacio hacia atrás deshace UN paso del historial (prev = el anterior; sin historial, prev vacío) y no cambia la dirección; hacia delante añade el espacio de origen.
//  [D2b] Protestas: cada Ideología protesta una sola vez por fase (aunque tenga varias Regulaciones reasignadas), +1 Estrés una vez, y una sola elección por motín.
//  [E5/I2] Prospectar: con UN Nugget en la proa se reclama sin preguntar; con varios elige el jugador cuál.
//  [ISE01 O] Descartar un Escudo NO es erosionarlo: no da el Medallón Guardián y se anuncia el descarte.
//  [J1] humansLeft: Cyborgs vivos en ranura, Jar o aterrizados.   [F1] isHazard: solo las Estrellas.   [B4/H1] slotOfCyb, slotFree (tabla de verdad), liveCybs.
//  [I1] Wisp a una Lente solar de galaxia (también la primera de la lista) explora y se descarta.   [F3] becomeCommander: ya Comandante = sin cambios; el anterior pierde todo su Estrés.
//  [D7e] Confucio bibliotecario: solo en ranura con Sabiduría activa.   [E] Estrella al terminar con velocidad 0 = órbita.   [A] Por omisión 2 jugadores.
// LÍMITES (sin regla observable o equivalentes): guardas de módulo, PRNG/uid, chits provisionales, reloj anti-estancamiento (phases1:131), `canReceiveResearch` (`|| true` deliberado), `a < b || true` (phases1:399), `decelNow` ±1 (phases3:101), asientos de respaldo (phases1:8/28/69: con el reparto del libro nunca se usan), `impactDone` (variable sin lectura), `rec.slots` Adán/Eva (endgame:111/199/201), `launchParty` con Posthumano/hermafrodita en el aterrizaje (endgame:78), `seedships ||` (inicializada), restablecimiento de `ignitedNow/decelNow` (phases2:396), Estrés de Dormidas con `>0` (addStress ya recorta a 0, equivalente), `becomeCommander`/`endMarriage` `||` (equivalente: ring/ideos indefinidos), Asimilación `freed` con `<=`/`&&` (phases2:319, una ranura no puede repetirse), empate X/O en `foolhardy` (efectos:39, ya devuelto antes), `eligible` de preguntas de opción única (phases2:46), textos/etiquetas.
// Uso: node audit/oracle112.js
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
for (let t = 0; t < 6; t++) { const seed = 31000 + t * 113, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const id0 = IDS[0], id1 = IDS[1], id2 = IDS[2];
    // ===== [Arduinna] «designa cualquier tirada de Workcell para crear Goo»: solo si está en una ranura, su Sabiduría está activa, hay Blueprint de esa forma sin Goo y el Goo no está domesticado =====
    { const arduCase = (o) => {
        const orig = g.cyborgs.arduinna ? { ...g.cyborgs.arduinna } : null; const had = !!g.cyborgs.arduinna; const bps = g.ship.bps; const gs = g.goo.engine.state;
        if (o.absent) delete g.cyborgs.arduinna; else g.cyborgs.arduinna = Object.assign(g.cyborgs.arduinna || { id: 'arduinna', ideo: id0 }, { loc: o.loc || 'slot' });
        g.ship.bps = o.nobp ? [] : [{ shape: 'engine', goo: !!o.goo }]; g.goo.engine.state = o.dom ? 'domesticated' : 'none';
        const outbreaks = [];
        try {
          const r = withStubs(g, { findWorkcell: () => ({ card: { shape: 'engine', t: 'T' }, mat: id0 }), workerOf: () => ({ kind: 'cyborg' }), rollCyborgDie: () => ({ d: 3 }), workcellDie: () => ({ ok: false }), stressOf: () => 0, wisdomActive: () => o.wis !== false, gooOutbreak: function* (s) { outbreaks.push(s); } }, () => runv(g.workcellRoll({ uid: 1, workers: [id0] }), q => q.kind === 'arduinnaGoo' ? true : q.options[0].v));
          return { asked: r.asked.filter(q => q.kind === 'arduinnaGoo').length, outbreaks: outbreaks.slice() };
        } finally { if (had) { Object.keys(g.cyborgs.arduinna || {}); } g.ship.bps = bps; g.goo.engine.state = gs; if (orig) g.cyborgs.arduinna = orig; else delete g.cyborgs.arduinna; }
      };
      const pos = arduCase({}); W('Arduinna-en-ranura-con-Blueprint:-ofrece-Goo', pos.asked === 1 && pos.outbreaks.join() === 'engine', JSON.stringify(pos));
      const neg = { 'fuera-de-ranura': { loc: 'dead' }, 'Sabiduria-inactiva': { wis: false }, 'sin-Blueprint': { nobp: true }, 'Blueprint-con-Goo': { goo: true }, 'Goo-domesticado': { dom: true }, 'sin-Arduinna': { absent: true } };
      for (const k in neg) { const r = arduCase(neg[k]); W('Arduinna-' + k + ':-no-ofrece-Goo', r.asked === 0 && r.outbreaks.length === 0, JSON.stringify(r)); } }
    // ===== [E4a] Aviso de masa: «mover la nave 1 espacio hacia atrás» deshace UN paso del historial: prev pasa a ser el espacio anterior y la nave sigue mirando hacia delante =====
    { const sh = g.ship; const save = { pos: sh.pos, prev: sh.prev, facing: sh.facing, hist: sh.hist, pn: sh.pendingNotices };
      const pos = g.map.nodes.map(n => n.id).find(n => (g.map.adj[n] || []).length >= 3); const nb = g.map.adj[pos]; const a = nb[0], c = nb[1], x = nb[2];
      const go = (hist, dir) => { sh.pos = pos; sh.prev = a; sh.facing = c; sh.hist = hist.slice(); sh.pendingNotices = 1; const moves = [];
        withStubs(g, { onEnterSpace: function* (n) { moves.push(n); }, orientShip: noop }, () => runv(g.resolveNotices(), q => q.kind === 'massNotice' ? (q.options.find(o => o.v && o.v.dir === dir) || q.options[0]).v : q.options[0].v));
        return { pos: sh.pos, prev: sh.prev, facing: sh.facing, hist: sh.hist.slice(), moves }; };
      const b1 = go([x, a], 'back'); W('E4a-atras-con-2-pasos:-prev-es-el-anterior', b1.pos === a && b1.prev === x && b1.hist.length === 1 && b1.hist[0] === x && b1.facing === pos && b1.moves.join() === String(a), JSON.stringify(b1));
      const b2 = go([a], 'back'); W('E4a-atras-con-1-paso:-prev-vacio', b2.pos === a && b2.prev === null && b2.hist.length === 0 && b2.facing === pos, JSON.stringify(b2));
      const f1 = go([x, a], 'fwd'); W('E4a-adelante:-prev-es-donde-estaba', f1.pos === c && f1.prev === pos && f1.hist.length === 3 && f1.hist[2] === pos && f1.moves.join() === String(c), JSON.stringify(f1));
      Object.assign(sh, { pos: save.pos, prev: save.prev, facing: save.facing, hist: save.hist, pendingNotices: save.pn }); bump('aviso-masa'); }
    // ===== [D2b] Protestas: cada Ideología protesta UNA sola vez por fase aunque varias de sus Regulaciones fueran reasignadas; el motín provoca una sola elección =====
    { const cmd0 = g.commander, ne = g.needElection; const st = { [id1]: g.stressOf(id1), [id2]: g.stressOf(id2) }; const savedMar = g.marriages; g.marriages = [];
      const run1 = (done, yes) => { let elections = 0; const r = withStubs(g, { regulationLoop: function* () { return done; }, checkElection: function* () { elections++; } }, () => runv(g.phaseD2(), q => q.kind === 'protest' ? yes : q.options[0].v)); return { asked: r.asked.filter(q => q.kind === 'protest'), elections }; };
      g.commander = id0;
      const dup = run1([{ target: id1 }, { target: id1 }], false); W('D2b-mismo-objetivo-dos-veces:-se-pregunta-una-vez', dup.asked.length === 1 && dup.asked[0].who === id1, dup.asked.length);
      const two = run1([{ target: id1 }, { target: id2 }, { target: id1 }, { target: id2 }], false); W('D2b-dos-objetivos:-se-pregunta-a-cada-uno-una-vez', two.asked.length === 2 && two.asked.map(q => q.who).sort().join() === [id1, id2].sort().join(), two.asked.length);
      const s0 = g.stressOf(id1); const yes = run1([{ target: id1 }, { target: id1 }], true); W('D2b-protesta-repetida:-solo-+1-Estres', g.stressOf(id1) === s0 + 1, g.stressOf(id1) - s0); W('D2b-motin:-una-sola-eleccion', yes.elections === 1 && g.needElection === 'mutiny', yes.elections);
      const self = run1([{ target: id0 }, { target: null }], true); W('D2b-el-propio-Comandante-y-sin-objetivo-no-protestan', self.asked.length === 0 && self.elections === 0, self.asked.length);
      g.commander = cmd0; g.needElection = ne; g.marriages = savedMar; g.mats[id1].stress = st[id1]; g.mats[id2].stress = st[id2]; bump('protestas'); }
    // ===== [E5/I2] Prospectar: con UN Nugget en la proa se reclama sin preguntar; con varios, el jugador elige cuál =====
    { const sh = g.ship; const saved = { bow: sh.bow, ch: sh.charge, sh: g.mats[id0].shadows.nuggets.slice() }; const shape = sh.bps[0].shape; sh.charge = 12;
      const mkN = (v, f) => ({ val: v, flipped: f });
      const doP = (bow, pick) => { sh.bow = bow.slice(); g.mats[id0].shadows.nuggets = []; const r = runv(g.doTask(id0, { k: 'task', cell: 'prospect', shape }), q => q.kind === 'prospect' ? pick : q.options[0].v); return { asked: r.asked.filter(q => q.kind === 'prospect'), bow: sh.bow.slice(), got: g.mats[id0].shadows.nuggets.slice() }; };
      const n1 = mkN('X', false), n2 = mkN('O', false), n3 = mkN('X', true);
      const one = doP([n1], 0); W('E5-un-Nugget-en-proa:-sin-pregunta', one.asked.length === 0 && one.got.length === 1 && one.got[0] === n1 && one.bow.length === 0);
      const two = doP([n1, n2], 1); W('E5-dos-Nuggets:-pregunta-y-obedece', two.asked.length === 1 && two.asked[0].options.length === 2 && two.got.length === 1 && two.got[0] === n2 && two.bow.length === 1 && two.bow[0] === n1, two.asked.length);
      const three = doP([n1, n2, n3], 0); W('E5-tres-Nuggets:-pregunta-y-obedece', three.asked.length === 1 && three.asked[0].options.length === 3 && three.got[0] === n1 && three.bow.length === 2, three.asked.length);
      sh.bow = saved.bow; sh.charge = saved.ch; g.mats[id0].shadows.nuggets = saved.sh; bump('prospectar'); }
    // ===== [ISE01 O] «descarta un Escudo y restaura un Blueprint»: el Escudo se DESCARTA (no se erosiona): no da Medallón Guardián =====
    { const sh = g.ship; const sv = { bps: sh.bps, shields: sh.shields, gm: g.medallions.guardian };
      sh.bps = sh.bps.filter(b => b.shape !== 'life'); sh.shields = [{ color: id1 }]; g.medallions.guardian = null; const restored = [];
      const r = withStubs(g, { bustSlot: noop, noteDryMass: () => { }, restoreBlueprint: function* (s) { restored.push(s); } }, () => runv(g._FOOL['ISE01:O'].call(g, id0), q => q.kind === 'restore' ? 'life' : q.options[0].v));
      W('ISE01-O-Escudo-descartado-y-Blueprint-restaurado', sh.shields.length === 0 && restored.join() === 'life', restored.join());
      W('ISE01-O-descartar-NO-es-erosionar:-sin-Medallon-Guardian', g.medallions.guardian == null, String(g.medallions.guardian));
      W('ISE01-O-anuncia-el-descarte-del-Escudo', r.ev.some(e => e.t === 'announce' && /se descarta/.test(e.text)));
      sh.bps = sv.bps; sh.shields = sv.shields; g.medallions.guardian = sv.gm; bump('ISE01-O'); }
    // ===== [J1] Humanos que quedan: Cyborgs vivos en ranura, Jar o aterrizados (los demás no cuentan) =====
    { const all = Object.values(g.cyborgs); const sv = all.map(c => c.loc); const ids = all.slice(0, 5);
      all.forEach(c => { c.loc = 'dead'; }); W('J1-todos-muertos:-no-quedan-humanos', g.humansLeft().length === 0);
      for (const lc of ['slot', 'jar', 'landed']) { ids[0].loc = lc; W('J1-un-Cyborg-' + lc + ':-cuenta', g.humansLeft().length === 1 && g.humansLeft()[0] === ids[0], lc); ids[0].loc = 'dead'; }
      ids[0].loc = 'orbita-inventada'; W('J1-Cyborg-en-otro-lugar:-no-cuenta', g.humansLeft().length === 0);
      ids[0].loc = 'slot'; ids[1].loc = 'jar'; ids[2].loc = 'landed'; ids[3].loc = 'dead'; W('J1-tres-en-juego-uno-muerto:-3', g.humansLeft().length === 3 && g.humansLeft().indexOf(ids[3]) < 0);
      all.forEach((c, i) => { c.loc = sv[i]; }); bump('humanos'); }
    // ===== [F1/I1] Peligro solar: solo las ESTRELLAS tienen Llamarada/Escombros =====
    { withStubs(g, { systemOf: () => ({ hazard: 'flare' }) }, () => { for (const n of g.map.nodes) { const exp = n.type === 'star' ? 'flare' : null; W('F1-isHazard-solo-en-Estrellas', g.isHazard(n.id) === exp, n.id + ' ' + n.type); } }); bump('isHazard'); }
    // ===== [B4] slotOfCyb / slotFree / liveCybs =====
    { const c = Object.values(g.cyborgs)[0]; const svc = { loc: c.loc, mat: c.mat, slot: c.slot }; c.loc = 'slot'; c.mat = id0; c.slot = 1; const so = g.slotOfCyb(c); W('B4-slotOfCyb:-Cyborg-en-ranura', so && so.idx === c.slot && so.mat === g.mats[c.mat] && so.slot === g.mats[c.mat].slots[c.slot]);
      Object.assign(c, svc); for (const lc of ['jar', 'landed', 'dead', 'deck']) W('B4-slotOfCyb:-Cyborg-' + lc + '-no-tiene-ranura', g.slotOfCyb({ loc: lc, mat: id0, slot: 0 }) === null);
      const s = g.mats[id0].slots[0]; const sv = { b: s.busted, c: s.cyb, w: s.wcs };
      for (const b of [false, true]) for (const cy of [null, { x: 1 }]) for (const n of [0, 1, 2]) { s.busted = b; s.cyb = cy; s.wcs = new Array(n).fill({}); W('H1-slotFree-tabla-de-verdad', g.slotFree(id0, 0) === (!b && !cy && n < 2), `${b} ${!!cy} ${n}`); }
      s.busted = sv.b; s.cyb = sv.c; s.wcs = sv.w;
      const all = Object.values(g.cyborgs); const sl = all.map(x => x.loc); all.forEach((x, i) => { x.loc = i === 0 ? 'jar' : 'dead'; }); W('liveCybs-excluye-muertos', g.liveCybs().length === 1 && g.liveCybs()[0] === all[0]); all.forEach((x, i) => { x.loc = sl[i]; }); bump('slots'); }
    // ===== [I1] Wisps: la Lente solar de la galaxia (sin Estrella destino) también permite explorar, incluso la primera de la lista =====
    { const gal = g.map.sunlensGalaxy || []; W('I1-el-mapa-tiene-Lentes-de-galaxia', gal.length > 0);
      for (const d of gal.slice(0, 3)) { const calls = []; const w = { ideo: id0, pos: d }; const sv = g.wisps; g.wisps = [w];
        withStubs(g, { sunlensStar: () => null, wispExplore: function* (ww, st, lens, dd) { calls.push([ww, st, lens, dd]); }, unassign: () => { } }, () => runv(g.moveWisps(), q => q.kind === 'wispDest' ? d : q.options[0].v));
        W('I1-Wisp-a-Lente-de-galaxia-explora', calls.length === 1 && calls[0][0] === w && calls[0][1] === null && calls[0][2] === true && calls[0][3] === d, d + ' ' + calls.length); W('I1-el-Wisp-se-descarta-tras-explorar', g.wisps.length === 0); g.wisps = sv; } bump('lentes'); }
    // ===== [F3] becomeCommander: si ya es el Comandante no cambia nada y devuelve true =====
    if (g.commander && g.awakeCyborg(g.commander)) { const cur = g.commander; const stress0 = g.stressOf(cur); const r0 = runv(g.becomeCommander(cur)); W('F3-ya-es-Comandante:-true-sin-cambios', r0.ret === true && r0.ev.length === 0 && g.commander === cur && g.stressOf(cur) === stress0);
      const other = IDS.find(i => i !== cur && g.awakeCyborg(i)); if (other) { g.mats[cur].stress = 3; const r1 = runv(g.becomeCommander(other)); W('F3-nuevo-Comandante:-true,-anuncio-y-el-anterior-pierde-todo-su-Estres', r1.ret === true && g.commander === other && g.commanderCyb === g.awakeCyborg(other).id && g.stressOf(cur) === 0 && g.mats[cur].shadows.star === false && g.mats[other].shadows.star === true && r1.ev.length === 1); g.commander = cur; g.commanderCyb = g.awakeCyborg(cur).id; g.mats[cur].shadows.star = true; g.mats[other].shadows.star = false; }
      const none = IDS.find(i => !g.awakeCyborg(i)); if (none) W('F3-sin-Cyborg-despierto-no-puede-ser-Comandante', runv(g.becomeCommander(none)).ret === false && g.commander === cur);
      bump('comandante'); }
    // ===== [D7e] Confucio bibliotecario: solo si está en una ranura con Sabiduría activa =====
    { const hadC = !!g.cyborgs.confucius; const orig = hadC ? { ...g.cyborgs.confucius } : null;
      const cc = (loc, wis) => { g.cyborgs.confucius = Object.assign(g.cyborgs.confucius || { id: 'confucius', ideo: id1 }, { loc }); const r = withStubs(g, { wisdomActive: () => wis, marketCards: () => [], }, () => runv(g.endOfD7Wisdoms(), q => q.options[0].v)); return r.asked.filter(q => q.kind === 'librarian').length; };
      const cards = [{ shape: 'engine', row: 0, card: { t: 'c' } }]; let ask1 = 0;
      const run2 = (loc, wis) => { g.cyborgs.confucius = Object.assign(g.cyborgs.confucius || { id: 'confucius', ideo: id1 }, { loc }); ask1 = 0; return withStubs(g, { wisdomActive: () => wis, marketCards: () => ask1++ < 1 ? cards : [], takeMarketCard: () => ({ t: 'c' }) }, () => { const r = runv(g.endOfD7Wisdoms(), q => q.kind === 'librarian' ? null : q.options[0].v); return r.asked.filter(q => q.kind === 'librarian').length; }); };
      W('D7e-Confucio-en-ranura-con-Sabiduria:-pregunta', run2('slot', true) === 1); W('D7e-Confucio-fuera-de-ranura:-no-pregunta', run2('dead', true) === 0); W('D7e-Confucio-sin-Sabiduria:-no-pregunta', run2('slot', false) === 0);
      if (orig) g.cyborgs.confucius = orig; else delete g.cyborgs.confucius; void cc; bump('confucio'); }
    // ===== [E] Entrar en una Estrella con la nave detenida al final del movimiento = órbita =====
    { const sh = g.ship; const star = g.map.nodes.find(n => n.type === 'star').id; const sv = { os: sh.orbitStar, sp: sh.speed };
      const ent = (final, speed) => { sh.orbitStar = null; sh.speed = speed; withStubs(g, { exploreStar: noop, isHazard: () => null }, () => runv(g.onEnterSpace(star, { final }))); return sh.orbitStar; };
      W('E-final-y-velocidad-0:-queda-en-orbita', ent(true, 0) === star); W('E-no-final:-no-orbita', ent(false, 0) == null); W('E-final-con-velocidad>0:-no-orbita', ent(true, 1) == null);
      sh.orbitStar = sv.os; sh.speed = sv.sp; bump('orbita'); }
    // ===== [A] Por omisión la partida es de 2 jugadores =====
    { const g2 = new IS.Game({ seed: seed }); W('A-por-omision-2-jugadores', g2.nPlayers === 2 && g2.players.length === 2); bump('defecto'); }
    return true;
  });
  if (done == null) bump('partidas-sin-llegar');
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle112: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
