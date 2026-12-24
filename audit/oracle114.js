// ORÁCULO 114 de Interstellar — DUODÉCIMO barrido de mutación masiva (semilla 3141592, 300 mutantes nuevos) contra los oráculos 47–113: 260 muertos, 40 supervivientes (87 %). Se cierran los que tienen regla del libro:
//  [B4] Al inicio la ranura derecha de cada playmat está busted (sin Escudo). LÍMITE: `ideos[].shieldBP` es un campo sin uso (core:80).   [H6b] Rayo de plasma (C1): se pierde al azar UN Blueprint o Escudo, el Escudo erosionado, +1 Nugget en la proa.
//  [D3] Jettison: mientras queden ≥2 piezas el Comandante puede descartar (Escudo sin erosión; Blueprint por jettison); con 1 no se pregunta.
//  [J2] Medallones de Inseminación: máximo 4, el Comandante elige a quién si no hay para todos y se respeta su elección.   [Fundador] El Posthumano no cuenta entre los Cyborgs que deben estar muertos.
//  [B6] Recién nacido: las Workcells de la ranura se descartan NO voluntariamente.   [ISE01 X] Crea y domestica Goo: solo formas con Blueprint y Goo no domesticado.   [I2c] Lupa desconocida nunca vale.
// LÍMITES (sin regla observable o equivalentes): los de 111–113 (guardas de módulo, PRNG/uid, chits, reloj anti-estancamiento phases1:106–132, `canReceiveResearch`, `posthumanIdeo`, asientos de respaldo phases1:8/20/42, Adán/Eva endgame:111, divorcio forzoso phases1:407, `endMarriage ||`, `dryMass` duplicado en core, `zeppelins`, preguntas de opción única) más: `Math.min(8, edad)` en endgame:130 (la edad nunca supera 8), etiqueta `cellName` y `NM` (texto).
// Uso: node audit/oracle114.js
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
// ===== [B4] Al inicio, la ranura derecha de cada playmat está busted (sin Escudo en la proa) =====
for (const np of [2, 3, 4, 5, 6]) { const g0 = new IS.Game({ seed: 77 + np, players: np }); chk('B4-inicio:-ranura-derecha-busted-sin-Escudo-en-todos-los-playmats', IDS.every(i => g0.mats[i].slots[2].busted === true && g0.mats[i].slots[0].busted !== true) && g0.ship.shields.length === 0, 'np=' + np); bump('inicio'); }
for (let t = 0; t < 6; t++) { const seed = 35000 + t * 131, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const id0 = IDS[0], id1 = IDS[1], id2 = IDS[2];
    const sh = g.ship;
    // ===== [H6b] Rayo de plasma (C1): se pierde al azar UN Blueprint o Escudo; el Escudo se pierde ERosionado (cuenta como erosión); se crea un Nugget en la proa =====
    { const sv = { bps: sh.bps, shields: sh.shields }; const run1 = (bps, shields) => { sh.bps = bps; sh.shields = shields; const lost = [], nug = []; const r = withStubs(g, { rand: () => 0, loseShield: function* (s, er) { lost.push(['sh', s.color, er]); }, loseBlueprint: function* (s, c) { lost.push(['bp', s, c]); }, addNuggetToBow: () => { nug.push(1); } }, () => runv(g.plasmaEffect('C1', {}))); return { lost, nug: nug.length, ev: r.ev }; };
      const a = run1([], [{ color: id1 }]); W('H6b-Rayo-solo-Escudo:-se-pierde-erosionado', a.lost.length === 1 && a.lost[0].join() === 'sh,' + id1 + ',true' && a.nug === 1, JSON.stringify(a.lost));
      const b = run1([{ shape: 'engine' }], []); W('H6b-Rayo-solo-Blueprint:-se-pierde-por-rayo', b.lost.length === 1 && b.lost[0].join() === 'bp,engine,lightning' && b.nug === 1, JSON.stringify(b.lost));
      const c = run1([], []); W('H6b-Rayo-sin-nada:-no-pasa-nada', c.lost.length === 0 && c.nug === 0);
      const d = withStubs(g, { rand: () => 0.99 }, () => { sh.bps = [{ shape: 'engine' }, { shape: 'life' }]; sh.shields = [{ color: id1 }]; const lost = []; withStubs(g, { loseShield: function* (s, er) { lost.push(['sh', er]); }, loseBlueprint: function* (s) { lost.push(['bp', s]); }, addNuggetToBow: () => { } }, () => runv(g.plasmaEffect('C1', {}))); return lost; });
      W('H6b-Rayo:-el-azar-elige-entre-Blueprints-y-Escudos', d.length === 1 && d[0][0] === 'sh' && d[0][1] === true, JSON.stringify(d));
      sh.bps = sv.bps; sh.shields = sv.shields; bump('rayo'); }
    // ===== [D3] Jettison: mientras queden 2 o más piezas (Blueprints + Escudos) el Comandante puede descartar; con 1 no se pregunta =====
    { const sv = { bps: sh.bps, shields: sh.shields, alert: sh.alert }; const cmdStub = { helmIdeo: () => id0 };
      const jt = (bps, shields, pick) => { sh.bps = bps; sh.shields = shields; const lost = []; const r = withStubs(g, Object.assign({ loseShield: function* (s, er) { lost.push(['sh', s.color, er]); sh.shields = sh.shields.filter(x => x !== s); }, loseBlueprint: function* (s, c) { lost.push(['bp', s, c]); sh.bps = sh.bps.filter(b => b.shape !== s); } }, cmdStub), () => runv(g.helmDecisions(), q => q.kind === 'jettison' ? pick(q) : q.options[0].v)); return { asked: r.asked.filter(q => q.kind === 'jettison'), lost }; };
      const one = jt([{ shape: 'engine' }], [], q => null); W('D3-Jettison-con-1-pieza:-no-pregunta', one.asked.length === 0 && one.lost.length === 0);
      const oneSh = jt([], [{ color: id1 }], q => null); W('D3-Jettison-con-1-Escudo:-no-pregunta', oneSh.asked.length === 0);
      const two = jt([{ shape: 'engine' }, { shape: 'life' }], [], q => null); W('D3-Jettison-con-2-piezas:-pregunta-y-«nada»-termina', two.asked.length === 1 && two.lost.length === 0, two.asked.length);
      const three = jt([{ shape: 'engine' }, { shape: 'life' }], [{ color: id1 }], q => (q.options.find(o => o.v && o.v.sh) || q.options[0]).v); W('D3-Jettison-Escudo:-se-descarta-sin-erosionar-y-vuelve-a-preguntar', three.lost.length === 1 && three.lost[0].join() === 'sh,' + id1 + ',false' && three.asked.length === 2, JSON.stringify(three.lost) + three.asked.length);
      const bpj = jt([{ shape: 'engine' }, { shape: 'life' }], [], q => q.options.find(o => o.v && o.v.bp === 'life').v); W('D3-Jettison-Blueprint:-cause-jettison', bpj.lost.length === 1 && bpj.lost[0].join() === 'bp,life,jettison' && bpj.asked.length === 1, JSON.stringify(bpj.lost) + bpj.asked.length);
      sh.bps = sv.bps; sh.shields = sv.shields; sh.alert = sv.alert; bump('jettison'); }
    // ===== [J2] Medallones de Inseminación: máximo 4; si no hay para todos el Comandante elige quién y se respeta su elección =====
    { const sv = { ss: g.seedships, med: { ...g.medallions } }; const mkc = (i) => ({ id: 'c' + i, ideo: IDS[i], name: 'C' + i });
      g.seedships = [{ ideo: id0, cyb: 'x' }]; const surv = [mkc(1), mkc(2), mkc(3), mkc(4)];
      const r = withStubs(g, { helmIdeo: () => id0 }, () => runv(g.awardSeedMedals(surv), q => q.kind === 'seedMedal' ? 'c3' : q.options[0].v));
      const got = r.ret; W('J2-elige-el-Comandante:-recibe-el-elegido', got[0].id === 'c3' && got.length === 3 && r.asked[0].kind === 'seedMedal', got.map(c => c.id).join());
      W('J2-maximo-4-Seedships', g.seedships.length === 4, g.seedships.length);
      g.seedships = []; const surv2 = [mkc(1), mkc(2)]; const r2 = withStubs(g, { helmIdeo: () => id0 }, () => runv(g.awardSeedMedals(surv2))); W('J2-hay-para-todos:-no-pregunta-y-todos-reciben', r2.asked.length === 0 && r2.ret.length === 2 && g.seedships.length === 2);
      g.seedships = sv.ss; g.medallions = sv.med; bump('seedmed'); }
    // ===== [J2/F] Medallón Fundador: todos los Cyborgs «normales» de la ideología muertos; el Cyborg Posthumano no cuenta =====
    { const cs = Object.values(g.cyborgs).filter(c => c.ideo === id1); if (cs.length >= 2) { const sv = cs.map(c => ({ loc: c.loc, ph: c.posthuman })); const aw = [];
        const fnd = (locs, phs) => { cs.forEach((c, i) => { c.loc = locs[i]; c.posthuman = !!phs[i]; }); aw.length = 0; withStubs(g, { medallionBlocked: false, awardMed: function* (k, i) { aw.push(k + ':' + i); return true; } }, () => runv(g.checkFounder(id1))); return aw.slice(); };
        W('Fundador-todos-muertos', fnd(['dead', 'dead'], [0, 0]).join() === 'founder:' + id1);
        W('Fundador-uno-vivo:-no', fnd(['dead', 'slot'], [0, 0]).length === 0);
        W('Fundador-el-vivo-es-Posthumano:-no-cuenta-y-se-concede', fnd(['dead', 'slot'], [0, 1]).join() === 'founder:' + id1, fnd(['dead', 'slot'], [0, 1]).join());
        cs.forEach((c, i) => { c.loc = sv[i].loc; c.posthuman = sv[i].ph; }); bump('fundador'); } }
    // ===== [B6] Recién nacido en una ranura con Workcells: se descartan NO voluntariamente =====
    { const id = id1; const mat = g.mats[id]; const svs = mat.slots.map(s => ({ b: s.busted, c: s.cyb, w: s.wcs })); mat.slots.forEach((s, i) => { s.busted = i !== 1; s.cyb = null; s.wcs = i === 1 ? [{ t: 'w' }] : []; });
      const disc = []; const nb = { id: 'nbX', ideo: id, name: 'Recien', loc: 'dead' }; const sl = g.soylent.slice();
      withStubs(g, { trashable: () => true, discardWorkcell: function* (w, vol, why) { disc.push([w.t, vol]); } }, () => runv(g.bearNewborn(nb), q => q.options.find(o => o.v && o.v.trash).v));
      W('B6-recien-nacido-descarta-las-Workcells-no-voluntariamente', disc.length === 1 && disc[0][0] === 'w' && disc[0][1] === false, JSON.stringify(disc));
      W('B6-recien-nacido-en-la-ranura-elegida', nb.loc === 'slot' && nb.slot === 1 && nb.newborn === true && nb.age === 1 && mat.slots[1].cyb === nb);
      mat.slots.forEach((s, i) => { s.busted = svs[i].b; s.cyb = svs[i].c; s.wcs = svs[i].w; }); g.soylent = sl; bump('recien'); }
    // ===== [ISE01 X] «Crea y domestica un Goo»: solo formas con Blueprint a bordo y Goo no domesticado =====
    { const sv = { bps: sh.bps, gs: {} }; for (const s of SHAPES) sv.gs[s] = g.goo[s];
      sh.bps = [{ shape: 'engine' }, { shape: 'life' }, { shape: 'wardens' }]; for (const s of SHAPES) g.goo[s] = { state: 'pile' }; g.goo.life = { state: 'domesticated' };
      const made = []; const r = withStubs(g, { killGoo: s => { made.push('kill:' + s); }, domesticateGoo: (s, ch) => { made.push('dom:' + s + ':' + ch); } }, () => runv(g._FOOL['ISE01:X'].call(g, id0), q => q.options[q.options.length - 1].v));
      const q = r.asked[0]; W('ISE01-X-solo-formas-con-Blueprint-y-sin-Goo-domesticado', q && q.options.map(o => o.v).sort().join() === 'engine,wardens', q && q.options.map(o => o.v).join());
      W('ISE01-X-crea-y-domestica-la-elegida', made.join() === 'kill:wardens,dom:wardens:' + id0, made.join());
      sh.bps = sv.bps; for (const s of SHAPES) g.goo[s] = sv.gs[s]; bump('ISE01X'); }
    // ===== [I2c] Lupa: un valor de lupa desconocido o vacío nunca es válido =====
    { const slot = { worlds: [['phoenix']], water: { icon: 'white', glass: null } }; for (const gl of [null, undefined, 'x', 'ninguna']) { slot.water.glass = gl; W('I2c-glassValid-desconocida-no-vale', g.glassValid(0, slot) === false, String(gl)); }
      slot.water.glass = 'diamond'; W('I2c-diamante-con-fenix-y-icono-blanco', g.glassValid(0, slot) === true); slot.water.icon = 'gas'; W('I2c-diamante-con-icono-distinto:-no', g.glassValid(0, slot) === false); bump('lupa'); }
    return true;
  });
  if (done == null) bump('partidas-sin-llegar');
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle114: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
