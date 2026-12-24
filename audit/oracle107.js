// ORÁCULO 107 de Interstellar — QUINTO barrido de mutación masiva (semilla 31337, 260 mutantes nuevos) contra los oráculos 47–106: 209 muertos, 51 supervivientes (80 %). Se cierran los que tienen regla del libro:
//  [J1d] Regreso al Sol: con velocidad ≥1, Dozyear ≥2 y habiendo salido ya del Sol se pregunta si entrar en órbita (remolcadores → velocidad 0 y fin); a velocidad 0 termina sin preguntar; en el Dozyear 1 o sin haber salido del Sol no termina. Guerra Posthumana (Plasma fila 5) solo con Posthumano A BORDO (plaza o tarro), no aterrizado.
//  [ISB05] Burbuja de campo invertido: descarga EXACTAMENTE 1 paso (la carga nunca baja de 1) y suma 1 al riesgo de plasma.
//  [ISE05] Deep Hot Fusion: nada sin órbita de Goldilocks o con 2 terraformaciones ya hechas.
//  [I3b] Dropstone: imposible con 2 terraformaciones.
//  [F4a] Anillo matrimonial: lo gasta quien propone (no quien acepta); rechazo no lo gasta.
//  [D6c/I4f] Aterrizados: solo envejecen/arriesgan desgaste si el mundo no es habitable; la habitabilidad troglodita usa la presencia de Posthumano/Hermafrodita; el Posthumano es inmortal.
// LÍMITES: equivalentes y sin regla (reloj anti-estancamiento, PRNG, guardas de módulo, textos/etiquetas, `canReceiveResearch`, `useReqMet`, `zeppelins` —campo sin uso—, min(8,edad) con edad ≤8, `aug && true`, preguntas con una única opción) quedan declarados en RULESAUDIT.md.
// Uso: node audit/oracle107.js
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
const CARD = id => [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.id === id)))[0];
for (let t = 0; t < 6; t++) { const seed = 24000 + t * 97, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    // ===== J1d regreso al Sol y remolcadores =====
    { const sv = { pos: g.ship.pos, sp: g.ship.speed, left: g.ship.leftSol, dn: g.ship.decelNow, doz: g.dozyear, over: g.over, pr: g.plasmaRoll, ph: g.posthuman, hl: g.humansLeft, off: g.ship.offMap };
      g.humansLeft = () => [1]; let rolls = []; g.plasmaRoll = function* (row) { rolls.push(row); };
      const sol = g.map.sol; const other = g.map.nodes.findIndex((n, i) => i !== sol);
      const go = (o, yes) => { g.over = null; g.ship.pos = o.pos == null ? sol : o.pos; g.ship.speed = o.sp; g.ship.leftSol = o.left !== false; g.ship.decelNow = false; g.dozyear = o.doz == null ? 3 : o.doz; rolls = []; g.ship.offMap = false;
        const r = run(g.endgameCheck(), q => q.kind === 'solOrbit' ? yes : q.options[0].v); return { r, ask: r.asked.filter(q => q.kind === 'solOrbit').length, over: g.over && g.over.reason, sp: g.ship.speed }; };
      let x = go({ sp: 2 }, true); W('J1d-Sol-con-velocidad->0:-se-pregunta-si-entrar-en-la-orbita', x.ask === 1, JSON.stringify(x));
      W('J1d-aceptar:-remolcadores-frenan-a-0-y-termina-en-Sol', x.sp === 0 && x.over === 'sol' && g.ship.decelNow === true, JSON.stringify(x));
      x = go({ sp: 1 }, true); W('J1d-Sol-con-velocidad-1:-tambien-se-pregunta', x.ask === 1 && x.over === 'sol', JSON.stringify(x));
      x = go({ sp: 3 }, false); W('J1d-rechazar:-sigue-en-movimiento-sin-fin', x.over == null && x.sp === 3 && x.ask === 1, JSON.stringify(x));
      x = go({ sp: 0 }, true); W('J1d-Sol-a-velocidad-0:-sin-pregunta-y-termina', x.ask === 0 && x.over === 'sol', JSON.stringify(x));
      x = go({ sp: 2, doz: 1 }, true); W('J1d-Dozyear-1-no-cuenta-como-regreso-(velocidad->0)', x.ask === 0 && x.over == null, JSON.stringify(x));
      x = go({ sp: 0, doz: 1 }, true); W('J1d-Dozyear-1-no-cuenta-como-regreso-(velocidad-0)', x.over == null, JSON.stringify(x));
      x = go({ sp: 0, doz: 2 }, true); W('J1d-Dozyear-2-ya-cuenta', x.over === 'sol', JSON.stringify(x));
      x = go({ sp: 2, doz: 2 }, true); W('J1d-Dozyear-2-ya-pregunta', x.ask === 1 && x.over === 'sol', JSON.stringify(x));
      x = go({ sp: 0, left: false }, true); W('J1d-sin-haber-salido-del-Sol:-no-termina', x.over == null && x.ask === 0, JSON.stringify(x));
      x = go({ sp: 2, left: false }, true); W('J1d-sin-haber-salido-del-Sol-con-velocidad:-no-pregunta', x.ask === 0 && x.over == null, JSON.stringify(x));
      x = go({ sp: 0, pos: other }, true); W('J1d-fuera-del-Sol-no-termina-y-marca-que-salio', x.over == null && g.ship.leftSol === true, JSON.stringify(x));
      // Guerra Posthumana: fila 5 solo con Posthumano A BORDO (slot o tarro), no aterrizado
      const hadPc = !!g.cyborgs.posthuman; if (!hadPc) g.cyborgs.posthuman = { id: 'posthuman', loc: 'slot', ideo: 'honor' }; const pc = g.cyborgs.posthuman; const svp = { loc: pc.loc };
      if (pc) { g.posthuman = 'honor';
        for (const [loc, exp] of [['slot', 1], ['jar', 1], ['landed', 0], ['dead', 0]]) { pc.loc = loc; g.humansLeft = () => [1]; x = go({ sp: 0 }, true); W(`J1d-Guerra-Posthumana-con-Posthumano-en-${loc}`, rolls.length === exp && (exp === 0 || rolls[0] === 5) && x.over === 'sol', JSON.stringify([rolls, x.over])); }
        g.humansLeft = sv.hl; g.posthuman = null; pc.loc = 'slot'; g.humansLeft = () => [1]; x = go({ sp: 0 }, true); W('J1d-sin-Posthumano-declarado:-sin-guerra', rolls.length === 0, JSON.stringify(rolls)); pc.loc = svp.loc; if (!hadPc) delete g.cyborgs.posthuman; bump('ej_posthuman'); }
      Object.assign(g.ship, { pos: sv.pos, speed: sv.sp, leftSol: sv.left, decelNow: sv.dn, offMap: sv.off }); g.dozyear = sv.doz; g.over = sv.over; g.plasmaRoll = sv.pr; g.posthuman = sv.ph; g.humansLeft = sv.hl; bump('ej_sol'); }
    // ===== ISB05 Burbuja de campo invertido: descargar EXACTAMENTE 1 paso =====
    { const sv = { ch: g.ship.charge, fb: g.ship.fieldBubble }; const c = CARD('ISB05');
      g.ship.charge = 2; g.ship.fieldBubble = 0; run(g.applyCardEffect(c, 'honor', {})); W('ISB05-descarga-1-paso-y-suma-1-al-riesgo-de-plasma', g.ship.charge === 1 && g.ship.fieldBubble === 1, `${g.ship.charge} ${g.ship.fieldBubble}`);
      g.ship.charge = 1; g.ship.fieldBubble = 0; run(g.applyCardEffect(c, 'honor', {})); W('ISB05-sin-carga-para-descargar-1-paso:-no-hace-nada', g.ship.charge === 1 && g.ship.fieldBubble === 0, `${g.ship.charge} ${g.ship.fieldBubble}`);
      g.ship.charge = 6; g.ship.fieldBubble = 1; run(g.applyCardEffect(c, 'honor', {})); W('ISB05-acumula-+1-sobre-lo-ya-dado', g.ship.charge === 5 && g.ship.fieldBubble === 2, `${g.ship.charge} ${g.ship.fieldBubble}`);
      g.ship.charge = sv.ch; g.ship.fieldBubble = sv.fb; bump('ej_isb05'); }
    // ===== ISE05 Deep Hot Fusion: solo en órbita de Goldilocks y con < 2 terraformaciones =====
    { const sv = { st: g.ship.orbitStar, hg: g.hasGoldilocks, tc: g.terraCount, bps: g.ship.bps, ch: g.ship.charge, orb: g.ship.orbitD4 }; const c = CARD('ISE05');
      const bps0 = JSON.stringify(g.ship.bps); g.ship.charge = 6; const star = g.map.nodes.findIndex((n, i) => g.nodeType(i) === 'star');
      const eff = (st, hg, tc) => { g.ship.orbitStar = st; g.hasGoldilocks = () => hg; g.terraCount = () => tc; g.ship.charge = 6; const ch0 = g.ship.charge; const r = run(g.applyCardEffect(c, 'honor', {}), q => q.options[0].v); return { moved: g.ship.charge !== ch0 || JSON.stringify(g.ship.bps) !== bps0, asked: r.asked.length }; };
      let e = eff(null, true, 0); W('ISE05-sin-orbitar-ninguna-estrella:-no-hace-nada', !e.moved && e.asked === 0, JSON.stringify(e));
      e = eff(star, false, 0); W('ISE05-estrella-sin-Goldilocks:-no-hace-nada', !e.moved && e.asked === 0, JSON.stringify(e));
      e = eff(star, true, 2); W('ISE05-ya-terraformada-2-veces:-no-hace-nada', !e.moved && e.asked === 0, JSON.stringify(e));
      Object.assign(g.ship, { orbitStar: sv.st, bps: sv.bps, charge: sv.ch, orbitD4: sv.orb }); g.hasGoldilocks = sv.hg; g.terraCount = sv.tc; bump('ej_ise05'); }
    // ===== Dropstone con 2 terraformaciones ya hechas: imposible (I3b) =====
    { const id = 'honor'; const sv = { bps: g.ship.bps, fuel: g.ship.fuel, orb: g.ship.orbitD4, st: g.ship.orbitStar, ign: g.ship.ignitedNow, hg: g.hasGoldilocks, tc: g.terraCount, as: g.assign };
      g.ship.bps = SHAPES.map(s => ({ shape: s, fat: false, goo: false, cell: [null, null, null, null] })); g.ship.orbitD4 = true; g.ship.orbitStar = g.map.sol; g.ship.ignitedNow = true; g.ship.fuel = 3; g.hasGoldilocks = () => true;
      let tcv = 0; g.terraCount = () => tcv;
      for (const v of [0, 1]) { tcv = v; W(`I3b-Dropstone-con-${v}-terraformaciones:-posible`, g.taskPossible(id, 'engine', 'dropstone') === true, ''); }
      tcv = 2; W('I3b-Dropstone-con-2-terraformaciones:-imposible', g.taskPossible(id, 'engine', 'dropstone') === false, '');
      Object.assign(g.ship, { bps: sv.bps, fuel: sv.fuel, orbitD4: sv.orb, orbitStar: sv.st, ignitedNow: sv.ign }); g.hasGoldilocks = sv.hg; g.terraCount = sv.tc; bump('ej_drop2'); }
    // ===== F4a el anillo: lo gasta quien propone; no lo gasta quien acepta =====
    { const sv = { wo: g.workerOf, cl: g.commanderLaw, mar: g.marriages, ring: IDS.map(i => g.ideos[i].ringAvailable), mt: g.marriedTo };
      const SEX = {}; IDS.forEach((i, k) => SEX[i] = k % 2 ? 'M' : 'F'); g.workerOf = i => ({ kind: 'cyborg', cyb: { id: 'c' + i, sex: SEX[i], newborn: false } }); g.commanderLaw = () => 'x'; g.marriedTo = () => [];
      const me = IDS[2], other = g.adjacentIdeos(me)[0]; g.marriages = []; IDS.forEach(i => g.ideos[i].ringAvailable = true);
      run(g.marriageProposal(me), q => q.kind === 'propose' ? other : (q.kind === 'accept' ? true : q.options[0].v));
      W('F4a-aceptada:-el-matrimonio-existe', g.marriages.length === 1 && g.marriages[0].ring === me, JSON.stringify(g.marriages));
      W('F4a-aceptada:-el-anillo-del-que-propone-se-gasta', g.ideos[me].ringAvailable === false, '');
      W('F4a-aceptada:-el-anillo-del-que-acepta-sigue-disponible', g.ideos[other].ringAvailable === true, '');
      g.marriages = []; g.ideos[me].ringAvailable = true; run(g.marriageProposal(me), q => q.kind === 'propose' ? other : (q.kind === 'accept' ? false : q.options[0].v));
      W('F4a-rechazada:-no-hay-matrimonio-y-el-anillo-sigue', g.marriages.length === 0 && g.ideos[me].ringAvailable === true, '');
      g.ideos[me].ringAvailable = false; const r = run(g.marriageProposal(me)); W('F4a-sin-anillo:-no-puede-proponer', r.asked.length === 0 && g.marriages.length === 0, '');
      g.workerOf = sv.wo; g.commanderLaw = sv.cl; g.marriages = sv.mar; g.marriedTo = sv.mt; IDS.forEach((i, k) => g.ideos[i].ringAvailable = sv.ring[k]); bump('ej_ring'); }
    // ===== D6c/I4f: aterrizados envejecen/sufren desgaste solo si el mundo NO es habitable; con Posthumano/Hermafrodita cuenta la habitabilidad troglodita =====
    { const sv = { ae: g.adamEve, wi: g.worldInfo, d6: g.d6, cy: g.cyborgs, kc: g.killCyborg };
      const mkc = (id, o) => Object.assign({ id, name: id, loc: 'landed', age: 3, sex: 'F', ideo: 'honor' }, o);
      let calls = []; g.worldInfo = (a, b, c, party) => { calls.push(!!party); return { habitable: false }; };
      const A = mkc('t1', {}), B = mkc('t2', { hermaphrodite: true, age: 5 }), P = mkc('t3', { posthuman: true, age: 8 }), D = mkc('t4', { age: 7 });
      g.cyborgs = Object.assign({}, g.cyborgs, { t1: A, t2: B, t3: P, t4: D }); g.adamEve = [{ star: 0, slot: 0, wi: 0, cyb: ['t1'] }, { star: 0, slot: 0, wi: 1, cyb: ['t2'] }, { star: 0, slot: 0, wi: 2, cyb: ['t3'] }, { star: 0, slot: 0, wi: 3, cyb: ['t4'] }];
      g.d6 = () => 99; // fuera de toda cara: los de edad ≥5 mueren; la regla se mide con las caras reales
      const dv = g.d6; g.d6 = () => (g.surviveFacesAt(D, 7) || [1])[0]; // para D: una cara de supervivencia
      run(g.landingAging());
      W('D6c-worldInfo-recibe-party-segun-Posthumano/Hermafrodita-(sin,-con,-con-Posthumano,-sin)', calls.join() === 'false,true,true,false', calls.join());
      W('D6c-aterrizada-joven-no-habitable:-envejece-1', A.age === 4, String(A.age));
      W('D6c-Posthumano-es-inmortal-y-no-envejece-por-esta-via', P.loc === 'landed', P.loc);
      const f5 = g.surviveFacesAt(B, 5), f7 = g.surviveFacesAt(D, 7);
      W('D6c-edad-≥5:-d6-en-las-caras-salva-(B-y-D)', B.loc === 'landed' && D.loc === 'landed' && B.age === 6, `${f5} ${B.loc} ${f7} ${D.loc} ${B.age}`); W('D6c-superviviente-de-edad-7-llega-a-8-y-no-pasa-de-ahi', D.age === 8, String(D.age)); D.loc = 'landed'; run(g.landingAging()); W('D6c-edad-8-se-queda-en-8-(si-sobrevive)', D.loc === 'dead' || D.age === 8, String(D.age)); const f8 = g.surviveFacesAt(D, 8), out = [1, 2, 3, 4, 5, 6].find(x => f8.indexOf(x) < 0); if (out) { D.loc = 'landed'; D.age = 8; g.d6 = () => out; run(g.landingAging()); W('D6c-edad-8-con-d6-fuera-de-las-caras:-muere', D.loc === 'dead', D.loc); }
            calls = []; g.worldInfo = () => ({ habitable: true }); const a0 = A.age; A.loc = 'landed'; run(g.landingAging()); W('D6c-mundo-habitable:-no-envejecen', A.age === a0, String(A.age));
      g.worldInfo = sv.wi; g.adamEve = sv.ae; g.cyborgs = sv.cy; g.d6 = sv.d6; bump('ej_aging'); }
    return true; });
  chk('partida-' + t, !!done, `seed=${seed} np=${np}`); }
console.log(`oracle107: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
