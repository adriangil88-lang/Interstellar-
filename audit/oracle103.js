// ORÁCULO 103 de Interstellar — TERCER barrido de mutación masiva (semilla 4242, 240 mutantes nuevos) contra los oráculos 47–102: 179 muertos, 61 supervivientes. Se cierran los que tienen regla en el libro:
//  [D7d] Reposo: «Se un'ideologia è addormentata (tutti i cyborg sono nei Ricettacoli, neonati o morti), rimuovi uno stress»: exactamente 1, nunca por debajo de 0, y solo las dormidas.
//  [E2j] Aerogel: «Più 1 carburante se in orbita presso un Gigante Gassoso» (requiere órbita D4 y al menos una Melma domesticada); [E2c] Dropstone: órbita D4 en estrella con Goldilocks, motor encendido, 1 de combustible y menos de 2 terraformaciones.
//  [E2m MHD] «Ripiazza il dado batteria a pieno carico (6)»; con Blueprint grueso exige el motor encendido.
//  [Neutrones] Las Workcells con icono de neutrones se descartan de todas las planchas.
//  [B6c/B14] Un Cyborg que muere deja su ranura y su asignación; si era Postumano su carta sale del juego (posthumanGone) y ya no hay Postumano.
//  [C3a] Restaurar un Blueprint lo deja delgado y SIN Goo. [F1a/F3] Un nuevo Comandante quita la estrella al anterior y su Estrés vuelve a 0; si ya era Comandante no cambia nada.
//  [G1d] Investigar una Workcell sobre otra ocupada descarta la anterior (B6e: sus Trabajadores mueren).
// LÍMITES: los 61 supervivientes no cerrados son equivalentes o sin regla observable (guardas de módulo, PRNG, hashes del reloj anti-estancamiento, textos); la habitabilidad ISA02/03 y la sabiduría de Eris quedan declaradas en RULESAUDIT.md.
// Uso: node audit/oracle103.js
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
for (let t = 0; t < 6; t++) { const seed = 20000 + t * 73, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    const baseBps = () => SHAPES.map(s => ({ shape: s, fat: false, goo: false, cell: [null, null, null, null] }));
    // ===== E2j aerogel / E2c dropstone / MHD =====
    { const id = 'honor'; const sv = { bps: g.ship.bps, fuel: g.ship.fuel, orb: g.ship.orbitD4, st: g.ship.orbitStar, ign: g.ship.ignitedNow, charge: g.ship.charge, goo: SHAPES.map(s => g.goo[s].state), terra: g.terra, hgg: g.hasGasGiant, hgl: g.hasGoldilocks, ad: g.addDrop };
      g.ship.bps = baseBps(); g.ship.fuel = 3; g.ship.orbitD4 = true; g.ship.orbitStar = g.map.sol; g.hasGasGiant = () => true; g.hasGoldilocks = () => true; g.ship.ignitedNow = true; g.terra = {}; g.addDrop = function* () {};
      const doA = (cell, shape) => { const f0 = g.ship.fuel; const r = run(g.doTask(id, { k: 'maint', shape, cell })); return { f: g.ship.fuel - f0, txt: r.ev.filter(e => e.t === 'announce').map(e => e.text).join('|') }; };
      SHAPES.forEach(s => g.goo[s].state = 'wild'); let r = doA('aerogel', 'engine'); W('E2j-aerogel-sin-Goo-domesticado:-sin-combustible', r.f === 0, r.txt); W('E2j-aerogel-sin-Goo-domesticado:-tarea-imposible', g.taskPossible(id, 'engine', 'aerogel') === false, '');
      g.goo.engine.state = 'domesticated'; r = doA('aerogel', 'engine'); W('E2j-aerogel-con-1-Goo-domesticado:-+1-de-combustible', r.f === 1, r.txt); W('E2j-aerogel-posible', g.taskPossible(id, 'engine', 'aerogel') === true, '');
      g.hasGasGiant = () => false; r = doA('aerogel', 'engine'); W('E2j-aerogel-sin-Gigante-Gaseoso:-sin-combustible', r.f === 0, ''); g.hasGasGiant = () => true;
      g.ship.orbitD4 = false; r = doA('aerogel', 'engine'); W('E2j-aerogel-fuera-de-orbita-D4:-sin-combustible', r.f === 0, ''); g.ship.orbitD4 = true;
      // dropstone
      let drops = 0; g.addDrop = function* () { drops++; };
      const ds = () => { drops = 0; const f0 = g.ship.fuel; run(g.doTask(id, { k: 'maint', shape: 'engine', cell: 'dropstone' })); return { drops, df: f0 - g.ship.fuel }; };
      let d = ds(); W('E2c-dropstone-con-todas-las-condiciones:-1-gota-y-1-de-combustible', d.drops === 1 && d.df === 1, JSON.stringify(d));
      g.ship.fuel = 3; g.ship.ignitedNow = false; d = ds(); W('E2c-dropstone-sin-motor-encendido-no-se-hace', d.drops === 0, ''); g.ship.ignitedNow = true;
      g.ship.fuel = 0; d = ds(); W('E2c-dropstone-sin-combustible-no-se-hace', d.drops === 0, ''); g.ship.fuel = 3;
      g.hasGoldilocks = () => false; d = ds(); W('E2c-dropstone-sin-Goldilocks-no-se-hace', d.drops === 0, ''); g.hasGoldilocks = () => true;
      g.terra = { [g.map.sol]: 2 }; d = ds(); W('E2c-dropstone-con-2-terraformaciones-no-se-hace', d.drops === 0, ''); g.terra = { [g.map.sol]: 1 }; d = ds(); W('E2c-dropstone-con-1-terraformacion-si', d.drops === 1, ''); g.terra = {};
      g.ship.orbitD4 = false; d = ds(); W('E2c-dropstone-fuera-de-orbita-D4-no-se-hace', d.drops === 0, ''); g.ship.orbitD4 = true;
      // MHD
      g.ship.bps = baseBps(); g.ship.bps.forEach(b => b.fat = true); g.ship.charge = 2; g.ship.ignitedNow = false; run(g.doTask(id, { k: 'maint', shape: 'batteries', cell: 'mhd' })); W('E2m-MHD-con-Blueprint-grueso-sin-motor-encendido:-no-recarga', g.ship.charge === 2, String(g.ship.charge));
      g.ship.ignitedNow = true; run(g.doTask(id, { k: 'maint', shape: 'batteries', cell: 'mhd' })); W('E2m-MHD-con-motor-encendido:-baterias-a-6', g.ship.charge === 6, String(g.ship.charge));
      Object.assign(g.ship, { bps: sv.bps, fuel: sv.fuel, orbitD4: sv.orb, orbitStar: sv.st, ignitedNow: sv.ign, charge: sv.charge }); SHAPES.forEach((s, k) => g.goo[s].state = sv.goo[k]); g.terra = sv.terra; g.hasGasGiant = sv.hgg; g.hasGoldilocks = sv.hgl; g.addDrop = sv.ad; bump('ej_E2j'); }
    // ===== Neutrones =====
    { const NEU = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.neutron && !c.nugget))).slice(0, 2); const NON = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => !c.neutron && !c.nugget && c.sub !== 'SELFISH')))[0];
      for (const id of IDS) for (const sl of g.mats[id].slots) { for (const w of sl.wcs.splice(0)) { w.loc = 'deck'; g.decks[w.shape].push(w); } }
      const put = (data, id) => { const w = g.makeWorkcell(data); g.placeWorkcell(w, id, g.mats[id].slots.indexOf(freeSlot(g, id))); return w; };
      const a = put(NEU[0], 'freedom'), b = NEU[1] ? put(NEU[1], 'honor') : null, c = put(NON, 'unity');
      run(g.neutrons()); W('Neutrones-descarta-la-Workcell-sensible-de-cada-plancha', a.loc === 'deck' && (!b || b.loc === 'deck'), `${a.loc} ${b && b.loc}`); W('Neutrones-no-toca-las-Workcells-no-sensibles', c.loc === 'mat', c.loc); bump('ej_neutron'); }
    // ===== muerte de Cyborg / Postumano =====
    { const sv = { ph: g.posthuman, gone: g.posthumanGone, cp: g.cyborgs.posthuman, cyb: g.cyborgs };
      const id = 'unity'; const slot = freeSlot(g, id); const si = g.mats[id].slots.indexOf(slot); const ph = { id: 'posthuman', ideo: id, name: 'Posthumano', posthuman: true, loc: 'slot', mat: id, slot: si, age: 0, newborn: false }; slot.cyb = ph; g.cyborgs = Object.assign({}, g.cyborgs, { posthuman: ph }); g.posthuman = id; g.posthumanGone = false;
      run(g.killCyborg(ph, 'prueba')); W('Postumano-muerto:-ya-no-hay-Postumano', g.posthuman === null, String(g.posthuman)); W('Postumano-muerto:-su-carta-sale-del-juego-(posthumanGone)', g.posthumanGone === true, ''); W('Postumano-muerto:-libera-su-ranura', slot.cyb === null && ph.loc === 'dead', '');
      slot.cyb = null; g.posthuman = sv.ph; g.posthumanGone = sv.gone; g.cyborgs = sv.cyb; bump('ej_ph'); }
    // ===== restaurar Blueprint / Comandante =====
    { const sv = { bps: g.ship.bps }; g.ship.bps = baseBps().filter(b => b.shape !== 'wardens'); run(g.restoreBlueprint('wardens')); const bp = g.ship.bps.find(b => b.shape === 'wardens'); W('C3a-Blueprint-restaurado:-delgado-y-sin-Goo', !!bp && bp.fat === false && bp.goo === false, JSON.stringify(bp)); W('C3a-Blueprint-restaurado:-mercado-de-3-cartas', g.market.wardens.length === 3, ''); g.ship.bps = sv.bps; bump('ej_restore'); }
    { const sv = { cmd: g.commander, cc: g.commanderCyb, st: IDS.map(i => [g.mats[i].shadows.star, g.mats[i].stress]) }; const A = g.commander; const B = IDS.find(i => i !== A && g.awakeCyborg(i));
      if (A && B) { g.mats[A].stress = 3; g.mats[B].stress = 2; let r = run(g.becomeCommander(A)); W('F1-ser-ya-Comandante:-no-cambia-nada-(sigue-con-su-Estres)', g.commander === A && g.mats[A].stress === 3 && r.ev.length === 0, ''); r = run(g.becomeCommander(B)); W('F1-nuevo-Comandante:-el-anterior-pierde-la-estrella-y-su-Estres-vuelve-a-0', g.commander === B && g.mats[A].shadows.star === false && g.mats[A].stress === 0, `${g.commander} ${g.mats[A].shadows.star} ${g.mats[A].stress}`); W('F1-nuevo-Comandante-tiene-la-estrella-y-conserva-su-Estres', g.mats[B].shadows.star === true && g.mats[B].stress === 2 && g.commanderCyb === g.awakeCyborg(B).id, '');
        const D = IDS.find(i => !g.awakeCyborg(i)); if (D) { const r2 = run(g.becomeCommander(D)); W('F1-ideologia-sin-Cyborg-despierto-no-puede-ser-Comandante', g.commander === B, g.commander); } }
      g.commander = sv.cmd; g.commanderCyb = sv.cc; IDS.forEach((i, k) => { g.mats[i].shadows.star = sv.st[k][0]; g.mats[i].stress = sv.st[k][1]; }); bump('ej_cmd'); }
    // ===== G1d investigar sobre una ranura ocupada =====
    { const NORM = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.sub !== 'SELFISH' && !c.nugget && !c.neutron && !c.risky)));
      const id = 'authority'; for (const sl of g.mats[id].slots) { for (const w of sl.wcs.splice(0)) { w.loc = 'deck'; g.decks[w.shape].push(w); } }
      const old = g.makeWorkcell(NORM[0]), nw = g.makeWorkcell(NORM[1]); const si = g.mats[id].slots.indexOf(freeSlot(g, id)); g.placeWorkcell(old, id, si);
      const sd = g.researchDests; g.researchDests = () => [{ v: { mat: id, slot: si, trash: old.uid }, label: 'sobre la anterior' }];
      const ok2 = run(g.placeResearchedCard(id, nw)); g.researchDests = sd;
      W('G1d-investigar-sobre-una-ocupada:-la-anterior-se-descarta', old.loc === 'deck' && !g.mats[id].slots[si].wcs.includes(old), old.loc); W('G1d-la-nueva-Workcell-queda-en-la-ranura', g.mats[id].slots[si].wcs.includes(nw) && nw.loc === 'mat', nw.loc); bump('ej_G1d'); }
    // ===== D7d Reposo =====
    { const sv = { st: IDS.map(i => g.mats[i].stress), aw: g.isIdeoAwake, ew: g.endOfD7Wisdoms, mar: g.marriages }; const D = IDS[0], E = IDS[1], F = IDS[2];
      g.marriages = []; g.isIdeoAwake = i => i === F; g.endOfD7Wisdoms = function* () {}; IDS.forEach(i => g.mats[i].stress = 0); g.mats[D].stress = 2; g.mats[E].stress = 0; g.mats[F].stress = 2;
      let ok3 = true; try { run(g.phaseD7()); } catch (e) { ok3 = false; W('D7d-la-fase-D7-se-ejecuta', false, String(e.message).slice(0, 80)); }
      if (ok3) { W('D7d-ideologia-dormida:-quita-exactamente-1-Estres', g.mats[D].stress === 1, String(g.mats[D].stress)); W('D7d-ideologia-dormida-sin-Estres:-sigue-en-0', g.mats[E].stress === 0, String(g.mats[E].stress)); W('D7d-ideologia-despierta:-no-se-alivia-por-Reposo', g.mats[F].stress >= 2, String(g.mats[F].stress)); }
      g.isIdeoAwake = sv.aw; g.endOfD7Wisdoms = sv.ew; g.marriages = sv.mar; IDS.forEach((i, k) => g.mats[i].stress = sv.st[k]); bump('ej_D7d'); }
    return true; });
  if (!done) console.log('(sin partida utilizable) seed', seed);
}
console.log('cobertura', JSON.stringify(cnt));
console.log(`oracle103: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
