// ORÁCULO 100 de Interstellar — segunda tanda sobre los supervivientes de la mutación masiva (oráculo 99). Modelo independiente desde rules.txt:
//  [D6a] Tiro de Atrito: «solo per i Cyborg di 5 o più Anni»; sobrevive si el d6 coincide con una cara de la carta; edad efectiva = edad + estrés, máx. 8.
//  [D6b] «Un Cyborg alla sua età massima di 8 anni rimane a questa età (non c'è età 9)». «L'invecchiamento viene dopo l'attrito».
//  [D6c/I4f] Un grupo de aterrizaje en planeta NO habitable envejece y hace tiro de Atrito; en planeta habitable «non invecchierà»; el Postumano es inmortal.
//  [C9e] Primer Dozyear de Project Forward: Comandante y Primer Oficial envejecen 1 paso (máx. 8).
//  [E2i] Doble Delta-V: «Se il livello del carburante è di 65 serbatoi o meno… l'accensione può opzionalmente consumare 2 passi (invece di uno) e modificare la velocità di 2 passi»; la velocidad va de 0 a 4.
//  [E2e] Decantar: solo Avatar; embrión en Jars; Blueprint Jars presente; hueco libre; Baterías según coste.
//  [E2d] Brote: solo en un Blueprint sin Goo y no domesticado.
//  [B6e] Una Workcell descartada voluntaria/forzosamente vuelve a su mazo; una carta AGENDA descartada va al montón de agendas.
// LÍMITES: no se prueban lanzamientos de dados reales (se fija g.d6); los equivalentes del oráculo 99 siguen sin prueba posible.
// Uso: node audit/oracle100.js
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
for (let t = 0; t < 6; t++) { const seed = 17000 + t * 61, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    const mkc = (ideo, age, extra) => Object.assign({ id: 'T' + Math.random(), name: 'Prueba', ideo, age, stress: 0, loc: 'landed', sex: 'F' }, extra || {});
    // ===== D6c / I4f envejecimiento en el planeta =====
    { const sv = { adamEve: g.adamEve, worldInfo: g.worldInfo, d6: g.d6, sf: g.surviveFacesAt, cyb: g.cyborgs, soy: g.soylent, cf: g.checkFounder };
      g.cyborgs = Object.assign({}, g.cyborgs); g.soylent = []; g.checkFounder = function* () {}; g.surviveFacesAt = (c, a) => (c.faces || [1, 2, 3]);
      const test = (age, hab, die, extra) => { const c = mkc('freedom', age, Object.assign({ faces: [1, 2, 3] }, extra || {})); g.cyborgs[c.id] = c; g.adamEve = [{ star: 0, slot: 0, wi: 0, cyb: [c.id] }]; g.worldInfo = () => ({ habitable: hab }); let rolls = 0; g.d6 = () => { rolls++; return die; }; run(g.landingAging()); return { c, rolls }; };
      let r = test(4, false, 6); W('D6a-edad-4-no-hace-tiro-de-Atrito', r.rolls === 0 && r.c.loc === 'landed', ''); W('D6b-edad-4-envejece-a-5', r.c.age === 5, String(r.c.age));
      r = test(5, false, 2); W('D6a-edad-5-hace-tiro-y-con-cara-valida-sobrevive', r.rolls === 1 && r.c.loc === 'landed', ''); W('D6b-edad-5-con-supervivencia-envejece-a-6', r.c.age === 6, String(r.c.age));
      r = test(5, false, 5); W('D6a-edad-5-con-cara-no-valida-muere', r.rolls === 1 && r.c.loc === 'dead', r.c.loc);
      r = test(8, false, 1); W('D6b-edad-8-sobrevive-y-NO-pasa-de-8', r.c.loc === 'landed' && r.c.age === 8, String(r.c.age));
      r = test(8, false, 4); W('D6a-edad-8-puede-morir', r.c.loc === 'dead', '');
      r = test(6, false, 2); W('D6b-edad-6-sobrevive-y-pasa-a-7', r.c.age === 7, '');
      r = test(7, false, 3); W('D6b-edad-7-sobrevive-y-pasa-a-8', r.c.age === 8, '');
      r = test(5, true, 6); W('I4f-planeta-habitable:-no-hay-tiro', r.rolls === 0, ''); W('I4f-planeta-habitable:-no-envejece', r.c.age === 5 && r.c.loc === 'landed', '');
      r = test(6, false, 6, { posthuman: true }); W('Postumano-inmortal:-sin-tiro-y-sin-edad', r.rolls === 0 && r.c.loc === 'landed' && r.c.age === 6, '');
      r = test(2, false, 6); W('D6b-edad-2-envejece-sin-tiro', r.rolls === 0 && r.c.age === 3, '');
      g.adamEve = sv.adamEve; g.worldInfo = sv.worldInfo; g.d6 = sv.d6; g.surviveFacesAt = sv.sf; g.cyborgs = sv.cyb; g.soylent = sv.soy; g.checkFounder = sv.cf; bump('ej_D6c'); }
    // ===== C9e primer Dozyear de Project Forward =====
    { const ids = [g.commanderCyb, g.cybAt(g.firstMate, 'M') && g.cybAt(g.firstMate, 'M').id]; const cs = ids.map(i => g.cyborgs[i]); const sv = cs.map(c => c && [c.age, c.loc]); const sm = g.moveStarship;
      if (cs[0] && cs[1] && cs[0] !== cs[1]) { g.moveStarship = function* () {}; cs[0].age = 3; cs[0].loc = 'slot'; cs[1].age = 8; cs[1].loc = 'slot';
        run(g.forwardFirstDozyear()); W('C9e-el-Comandante-envejece-1-paso', cs[0].age === 4, String(cs[0].age)); W('C9e-el-Primer-Oficial-con-edad-8-se-queda-en-8', cs[1].age === 8, String(cs[1].age));
        cs[0].age = 3; cs[0].loc = 'jar'; run(g.forwardFirstDozyear()); W('C9e-un-Comandante-fuera-de-ranura-no-envejece', cs[0].age === 3, '');
        g.moveStarship = sm; cs.forEach((c, k) => { c.age = sv[k][0]; c.loc = sv[k][1]; }); bump('ej_C9e'); } }
    // ===== E2i Doble Delta-V =====
    { const FT = IS.FUEL_TRACK; const sv = { bps: g.ship.bps, fuel: g.ship.fuel, speed: g.ship.speed, charge: g.ship.charge, assign: Object.assign({}, g.assign), orbit: g.ship.orbitStar };
      for (const id of Object.keys(g.assign)) delete g.assign[id]; g.ship.bps = SHAPES.map(s => ({ shape: s, fat: true, goo: false, cell: [null, null, null, null] })); g.ship.orbitStar = null;
      const opts = (fuel, speed) => { g.ship.fuel = fuel; g.ship.speed = speed; g.ship.charge = 6; const r = run(g.doTask('freedom', { k: 'maint', shape: 'engine', cell: 'ignition' }), q => q.kind === 'ignition' ? q.options[0].v : q.options[0].v); const q = r.asked.find(x => x.kind === 'ignition'); return q ? q.options.map(o => `${o.v.d > 0 ? '+' : '-'}${o.v.n}`).sort().join() : 'sin-pregunta'; };
      const f65 = FT.indexOf(65), f112 = FT.indexOf(112), f35 = FT.indexOf(35), f17 = FT.indexOf(17), f6 = FT.indexOf(6);
      W('E2i-combustible-65-velocidad-2:-acelerar-1-o-2-y-frenar-1-o-2', opts(f65, 2) === '+1,+2,-1,-2', opts(f65, 2));
      for (const id of Object.keys(g.assign)) delete g.assign[id];
      W('E2i-combustible-112-(>65):-no-hay-Doble-Delta-V', opts(f112, 2) === '+1,-1', opts(f112, 2));
      W('E2i-combustible-35:-Doble-Delta-V-disponible', opts(f35, 2) === '+1,+2,-1,-2', opts(f35, 2));
      W('E2i-velocidad-0:-solo-acelerar-(+1,+2)', opts(f65, 0) === '+1,+2', opts(f65, 0));
      W('E2i-velocidad-1:-acelerar-+1,+2-frenar-solo--1', opts(f65, 1) === '+1,+2,-1', opts(f65, 1));
      W('E2i-velocidad-3:-acelerar-solo-+1-frenar--1,-2', opts(f65, 3) === '+1,-1,-2', opts(f65, 3));
      W('E2i-velocidad-4:-solo-frenar--1,-2', opts(f65, 4) === '-1,-2', opts(f65, 4));
      W('E2i-combustible-1-paso-(6):-sin-Doble-Delta-V', opts(f6, 2) === '+1,-1', opts(f6, 2));
      g.ship.fuel = f65; g.ship.speed = 2; g.ship.charge = 6; run(g.doTask('freedom', { k: 'maint', shape: 'engine', cell: 'ignition' }), q => q.kind === 'ignition' ? q.options.find(o => o.v.d > 0 && o.v.n === 2).v : q.options[0].v);
      W('E2i-Doble-Delta-V-+2:-velocidad-4-y-combustible-17-(2-pasos)', g.ship.speed === 4 && g.ship.fuel === f65 - 2, `v=${g.ship.speed} f=${g.ship.fuel}`);
      g.ship.bps = sv.bps; g.ship.fuel = sv.fuel; g.ship.speed = sv.speed; g.ship.charge = sv.charge; g.ship.orbitStar = sv.orbit; for (const id of Object.keys(g.assign)) delete g.assign[id]; Object.assign(g.assign, sv.assign); bump('ej_E2i'); }
    // ===== E2e Decantar / E2d Brote: requisitos =====
    { const id = 'honor'; const sv = { bps: g.ship.bps, charge: g.ship.charge, wo: g.workerOf, sn: g.slotForNewborn, cyb: g.cyborgs };
      g.ship.bps = SHAPES.map(s => ({ shape: s, fat: false, goo: false, cell: [null, null, null, null] })); g.ship.charge = 6; g.cyborgs = Object.assign({}, g.cyborgs);
      const emb = mkc(id, 1, { loc: 'jar', id: 'EMB' + seed }); g.cyborgs[emb.id] = emb; g.workerOf = () => ({ kind: 'avatar' }); g.slotForNewborn = () => true;
      W('E2e-Avatar+embrion+Jars+hueco-:-decantar-posible', g.taskPossible(id, 'jars', 'decant') === true, '');
      g.workerOf = () => ({ kind: 'cyborg' }); W('E2e-un-Cyborg-que-no-es-Avatar-no-puede-decantar', g.taskPossible(id, 'jars', 'decant') === false, ''); g.workerOf = () => ({ kind: 'avatar' });
      const jj = g.ideoCyborgs(id).filter(c => c.loc === 'jar'); jj.forEach(c => c.loc = 'dead'); W('E2e-sin-embriones-en-Jars-no-se-puede-decantar', g.taskPossible(id, 'jars', 'decant') === false, ''); jj.forEach(c => c.loc = 'jar');
      g.slotForNewborn = () => false; W('E2e-sin-hueco-para-el-recien-nacido-no-se-puede', !g.taskPossible(id, 'jars', 'decant'), ''); g.slotForNewborn = () => true;
      g.ship.bps = g.ship.bps.filter(b => b.shape !== 'jars'); W('E2e-sin-Blueprint-Jars-no-se-puede-decantar', g.taskPossible(id, 'jars', 'decant') === false, ''); 
      g.ship.bps = SHAPES.map(s => ({ shape: s, fat: false, goo: false, cell: [null, null, null, null] }));
      W('E2d-brote-posible-con-un-Blueprint-sin-Goo', g.taskPossible(id, 'life', 'outbreak') === true, '');
      g.ship.bps.forEach(b => b.goo = true); W('E2d-brote-imposible-si-todos-los-Blueprints-ya-tienen-Goo', g.taskPossible(id, 'life', 'outbreak') === false, '');
      g.ship.bps.forEach(b => b.goo = false); const sg = SHAPES.map(s => g.goo[s].state); SHAPES.forEach(s => g.goo[s].state = 'domesticated'); W('E2d-brote-imposible-si-todos-los-Goos-estan-domesticados', g.taskPossible(id, 'life', 'outbreak') === false, ''); SHAPES.forEach((s, k) => g.goo[s].state = sg[k]);
      g.ship.bps = sv.bps; g.ship.charge = sv.charge; g.workerOf = sv.wo; g.slotForNewborn = sv.sn; g.cyborgs = sv.cyb; bump('ej_E2e'); }
    // ===== B6e Workcell descartada vuelve al mazo / agenda al montón de agendas =====
    { const NORM = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.sub !== 'SELFISH' && !c.nugget && !c.neutron)))[0]; const id = 'unity';
      const w = g.makeWorkcell(NORM); const s = g.mats[id].slots.indexOf(freeSlot(g, id)); g.placeWorkcell(w, id, s); const n0 = g.decks[w.shape].length;
      run(g.discardWorkcell(w, false, 'prueba')); W('B6e-descartar-una-Workcell-la-devuelve-a-su-mazo', w.loc === 'deck' && g.decks[w.shape].length === n0 + 1 && !g.mats[id].slots[s].wcs.includes(w), '');
      const ag = { uid: 99001, sub: 'AGENDA', t: 'x' }; const a0 = g.agenda.length; ag.loc = 'mat'; run(g.discardWorkcell(ag, false, 'prueba')); W('Agenda-descartada-va-al-montón-de-agendas', g.agenda.length === a0 + 1 && g.agenda[g.agenda.length - 1] === ag, ''); g.agenda.pop(); bump('ej_B6e'); }
    return true; });
  if (!done) console.log('(sin partida utilizable) seed', seed);
}
console.log('cobertura', JSON.stringify(cnt));
console.log(`oracle100: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
