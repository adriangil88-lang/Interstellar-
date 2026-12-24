// ORÁCULO 108 de Interstellar — SEXTO barrido de mutación masiva (semilla 8675309, 280 mutantes nuevos) contra los oráculos 47–107: 232 muertos, 48 supervivientes (83 %). Se cierran los que tienen regla del libro:
//  [D7b/glosario] Arcinemigo = la Ideología OPUESTA del hexágono político (simétrico, nunca uno mismo; pares 0-3, 1-4, 2-5).
//  [F4a] Propuesta de matrimonio: no se puede proponer a quien ya está casado CON UNO MISMO (en cualquier orden del par), ni siquiera en poligamia.
//  [D2/F1d] Comandante Posthumano: puede usar «Peón» aunque la ley no lo permita; otro Comandante no.
//  [E2/MHD] Tarea MHD: imposible solo con Blueprint grueso (fat) sin ignición este Dozyear; posible con Blueprint normal o con ignición.
//  [F2c/D5g] Oort icebraking en Lente solar: solo con velocidad ≥1, 1 paso descargable y Baterías; aceptar: -1 velocidad, descarga 1, Plasma fila 4; rechazar: nada.
//  [ISW06] Mover Workcell: solo a ranuras no rotas, sin Cyborg y con MENOS de 2 Workcells.
//  [J3] Fin FRACASO por extinción, misión abortada o nave estancada (sin puntuación).
//  [B6/F1] Comandante sin Cyborg despierto: becomeCommander devuelve falso y no cambia nada. Ranura para recién nacido: solo no rota, vacía y con Workcells descartables (sin cúpula de radio ni fichas). cellWorker sin Blueprint/Escudo: nulo.
//  [B12] awardMed con el mismo Medallón ya en la plancha: lo conserva.
// LÍMITES: equivalentes y sin regla (reloj anti-estancamiento, PRNG, guardas de módulo, textos/etiquetas, `useReqMet`, tope 12 de bucles, `isototal` con pasos de pista sin empates, preguntas de una sola opción) y los efectos de `discardWorkcell(voluntario)` en asimilación/decantado quedan declarados en RULESAUDIT.md.
// Uso: node audit/oracle108.js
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


const CARD = id => [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.id === id)))[0];
const fw = k => ({ uid: 'fw' + k, t: 'fake' + k, k: 'wc' });
const seeds = [2, 3, 6, 2, 3, 6];
for (let t = 0; t < 6; t++) { const seed = 25000 + t * 101, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    // ===== arcinemigo =====
    IDS.forEach((id, k) => { const a = g.archenemy(id); W('D7b-arcinemigo-es-el-opuesto-del-hexagono', a === IDS[(k + 3) % 6], `${id}→${a}`); W('D7b-arcinemigo-simetrico', g.archenemy(a) === id, ''); W('D7b-arcinemigo-no-es-uno-mismo', a !== id, ''); });
    bump('ej_arch');
    // ===== F4a: pareja ya casada entre sí, en cualquier orden, incluso en poligamia =====
    { const sv = { wo: g.workerOf, cl: g.commanderLaw, mar: g.marriages, ring: IDS.map(i => g.ideos[i].ringAvailable), mt: g.marriedTo };
      const SEX = {}; IDS.forEach((i, k) => SEX[i] = k % 2 ? 'M' : 'F'); let law = 'polygamy'; g.workerOf = i => ({ kind: 'cyborg', cyb: { id: 'c' + i, sex: SEX[i], newborn: false } }); g.commanderLaw = () => law; g.marriedTo = ide => (g.marriages || []).filter(m => m.ideos.indexOf(ide) >= 0);
      const me = IDS[2], adj = g.adjacentIdeos(me), a0 = adj[0], a1 = adj[1]; IDS.forEach(i => g.ideos[i].ringAvailable = true);
      const cands = m => { g.marriages = m; const r = run(g.marriageProposal(me), q => q.kind === 'propose' ? null : q.options[0].v); const q = r.asked.find(x => x.kind === 'propose'); return q ? q.options.filter(x => x.v).map(x => x.v).sort().join() : ''; };
      W('F4a-poligamia-sin-matrimonios:-las-dos-adyacentes', cands([]) === adj.slice().sort().join(), cands([]));
      W('F4a-poligamia-casada-con-a0-(propone-en-indice-0):-solo-a1', cands([{ ideos: [me, a0], cyb: [] }]) === a1, cands([{ ideos: [me, a0], cyb: [] }]));
      W('F4a-poligamia-casada-con-a0-(propone-en-indice-1):-solo-a1', cands([{ ideos: [a0, me], cyb: [] }]) === a1, cands([{ ideos: [a0, me], cyb: [] }]));
      W('F4a-poligamia-casada-con-a1-(indice-0-y-1)', cands([{ ideos: [me, a1], cyb: [] }]) === a0 && cands([{ ideos: [a1, me], cyb: [] }]) === a0, '');
      W('F4a-poligamia-casada-con-ambas:-ninguna', cands([{ ideos: [me, a0], cyb: [] }, { ideos: [a1, me], cyb: [] }]) === '', cands([{ ideos: [me, a0], cyb: [] }, { ideos: [a1, me], cyb: [] }]));
      law = 'x'; const far = IDS.find(x => x !== me && x !== a0 && x !== a1); W('F4a-sin-poligamia:-la-casada-con-otra-no-es-candidata', cands([{ ideos: [a0, far], cyb: [] }]) === a1, cands([{ ideos: [a0, far], cyb: [] }]));
      g.workerOf = sv.wo; g.commanderLaw = sv.cl; g.marriages = sv.mar; g.marriedTo = sv.mt; IDS.forEach((i, k) => g.ideos[i].ringAvailable = sv.ring[k]); bump('ej_marr2'); }
    // ===== Peón: Comandante Posthumano =====
    { const sv = { cmd: g.commander, ph: g.posthuman, ra: g.regAllowed }; const A = IDS[0], B = IDS[1]; g.commander = A; g.regAllowed = () => false;
      const opts = () => { const r = run(g.regulationLoop(), q => q.options[0].v); const q = r.asked[0]; return q ? q.options.map(o => o.v) : []; };
      g.posthuman = A; W('F1d-Comandante-Posthumano:-ofrece-Peon-aunque-la-ley-no-lo-permita', opts().indexOf('pawn') >= 0, opts().join());
      g.posthuman = B; W('F1d-Posthumano-es-otra-Ideologia:-no-ofrece-Peon', opts().indexOf('pawn') < 0, opts().join());
      g.posthuman = null; W('F1d-sin-Posthumano-ni-ley:-no-ofrece-Peon', opts().indexOf('pawn') < 0, opts().join());
      g.regAllowed = a => a === 'pawn'; W('F1d-con-la-ley-de-Peon:-lo-ofrece', opts().indexOf('pawn') >= 0, opts().join());
      g.commander = sv.cmd; g.posthuman = sv.ph; g.regAllowed = sv.ra; bump('ej_pawn'); }
    // ===== tarea MHD =====
    { const sv = { bps: g.ship.bps, ign: g.ship.ignitedNow, ch: g.ship.charge }; const id = 'honor';
      const mkb = fat => SHAPES.map(s => ({ shape: s, fat: s === 'engine' ? fat : false, goo: false, cell: [null, null, null, null] })); g.ship.charge = 6;
      g.ship.bps = mkb(false); g.ship.ignitedNow = false; W('E2-MHD-Blueprint-normal-sin-ignicion:-posible', g.taskPossible(id, 'engine', 'mhd') === true, '');
      g.ship.ignitedNow = true; W('E2-MHD-Blueprint-normal-con-ignicion:-posible', g.taskPossible(id, 'engine', 'mhd') === true, '');
      g.ship.bps = mkb(true); g.ship.ignitedNow = false; W('E2-MHD-Blueprint-grueso-sin-ignicion:-imposible', g.taskPossible(id, 'engine', 'mhd') === false, '');
      g.ship.ignitedNow = true; W('E2-MHD-Blueprint-grueso-con-ignicion:-posible', g.taskPossible(id, 'engine', 'mhd') === true, '');
      g.ship.bps = g.ship.bps.filter(b => b.shape !== 'engine'); W('E2-MHD-sin-Blueprint-de-motor:-imposible', g.taskPossible(id, 'engine', 'mhd') === false, '');
      Object.assign(g.ship, { bps: sv.bps, ignitedNow: sv.ign, charge: sv.ch }); bump('ej_mhd'); }
    // ===== Oort icebraking en Lente solar =====
    { const sv = { nt: g.nodeType, pr: g.plasmaRoll, hb: g.hasBatteries, sp: g.ship.speed, ch: g.ship.charge, cmd: g.commander, mc: g.mustContinue, hi: g.helmIdeo };
      let rows = []; g.plasmaRoll = function* (row) { rows.push(row); }; g.nodeType = () => 'sunlens'; g.hasBatteries = () => true; g.helmIdeo = () => 'honor';
      const go = (sp, ch, yes, hb) => { rows = []; g.ship.speed = sp; g.ship.charge = ch; g.mustContinue = false; g.hasBatteries = () => hb !== false; const r = run(g.onEnterSpace(0, {}), q => q.kind === 'icebrake' ? yes : q.options[0].v); return { n: r.asked.filter(q => q.kind === 'icebrake').length, sp: g.ship.speed, ch: g.ship.charge, rows: rows.join(), mc: g.mustContinue }; };
      let x = go(2, 4, true); W('F2c-icebraking-aceptado:-velocidad-1,-descarga-1,-plasma-fila-4', x.n === 1 && x.sp === 1 && x.ch === 3 && x.rows === '4' && x.mc === true, JSON.stringify(x));
      x = go(2, 4, false); W('F2c-icebraking-rechazado:-nada-cambia', x.n === 1 && x.sp === 2 && x.ch === 4 && x.rows === '', JSON.stringify(x));
      x = go(0, 4, true); W('F2c-velocidad-0:-no-se-ofrece', x.n === 0 && x.sp === 0 && x.rows === '', JSON.stringify(x));
      x = go(2, 1, true); W('F2c-sin-carga-para-descargar-1-paso:-no-se-ofrece', x.n === 0 && x.sp === 2, JSON.stringify(x));
      x = go(2, 2, true); W('F2c-con-carga-justa-(2→1):-se-ofrece', x.n === 1 && x.sp === 1 && x.ch === 1, JSON.stringify(x));
      x = go(2, 4, true, false); W('F2c-sin-Baterias:-no-se-ofrece', x.n === 0 && x.sp === 2, JSON.stringify(x));
      g.nodeType = sv.nt; g.plasmaRoll = sv.pr; g.hasBatteries = sv.hb; g.helmIdeo = sv.hi; Object.assign(g.ship, { speed: sv.sp, charge: sv.ch }); g.mustContinue = sv.mc; bump('ej_icebrake'); }
    // ===== ISW06 mover Workcell =====
    { const A = IDS[0]; const sv = { sl: g.mats[A].slots.map(s => ({ b: s.busted, c: s.cyb, w: s.wcs })) }; 
      const setSlots = defs => g.mats[A].slots.forEach((s, i) => { const d = defs[i] || 'busted'; s.busted = d === 'busted'; s.cyb = d === 'cyb' ? { id: 'x' } : null; s.wcs = d === 'two' ? [fw(1), fw(2)] : d === 'one' ? [fw(3)] : d === 'zero' ? [] : []; });
      const asked = () => run(g.applyCardEffect(CARD('ISW06'), A, {}), q => q.options[0].v).asked.filter(q => q.kind === 'moveWc').length;
      setSlots(['two']); W('ISW06-unica-ranura-con-2-Workcells:-no-hay-destino', asked() === 0, '');
      setSlots(['one']); W('ISW06-ranura-con-1-Workcell:-hay-destino', asked() === 1, '');
      setSlots(['zero', 'two']); W('ISW06-ranura-vacia-(con-otra-llena):-hay-destino', asked() === 1, ''); setSlots(['two', 'two']); W('ISW06-todas-con-2-Workcells:-no-hay-destino', asked() === 0, '');
      setSlots(['cyb']); W('ISW06-ranura-con-Cyborg:-no-hay-destino', asked() === 0, ''); setSlots([]); W('ISW06-todas-rotas:-no-hay-destino', asked() === 0, '');
      g.mats[A].slots.forEach((s, i) => { s.busted = sv.sl[i].b; s.cyb = sv.sl[i].c; s.wcs = sv.sl[i].w; }); bump('ej_isw06'); }
    // ===== fin FRACASO =====
    { const sv = { over: g.over, res: g.result }; for (const rs of ['extinct', 'abort', 'stalemate']) { g.over = { reason: rs }; g.result = null; run(g.finalScore()); W(`J3-fin-por-${rs}:-FRACASO-sin-puntuacion`, g.result && g.result.outcome === 'failure' && g.result.reason === rs, JSON.stringify(g.result)); }
      g.over = sv.over; g.result = sv.res; bump('ej_fail'); }
    // ===== becomeCommander sin Cyborg despierto =====
    { const sv = { ac: g.awakeCyborg, cmd: g.commander }; g.awakeCyborg = () => null; const A = IDS[3], other = IDS[4]; g.commander = other; let r = null; const it = g.becomeCommander(A); let s = it.next(); while (!s.done) s = it.next(); r = s.value;
      W('F3-becomeCommander-sin-Cyborg-despierto:-devuelve-falso', r === false, String(r)); W('F3-becomeCommander-sin-Cyborg-despierto:-el-Comandante-no-cambia', g.commander === other, g.commander);
      g.awakeCyborg = sv.ac; g.commander = sv.cmd; bump('ej_bc'); }
    // ===== slotForNewborn =====
    { const A = IDS[1]; const sl = g.mats[A].slots; const sv = sl.map(s => ({ b: s.busted, c: s.cyb, w: s.wcs }));
      const set = defs => sl.forEach((s, i) => { const d = defs[i] || { busted: true }; s.busted = !!d.busted; s.cyb = d.cyb || null; s.wcs = d.wcs || []; });
      set([{ busted: true }]); W('H5-ranura-newborn-todo-roto:-no', g.slotForNewborn(A) === false, '');
      set([{ cyb: { id: 'x' } }]); W('H5-ranura-newborn-ocupada-por-Cyborg:-no', g.slotForNewborn(A) === false, '');
      set([{ wcs: [{ radio: 'honor' }] }]); W('H5-ranura-newborn-con-cupula-de-radio-no-descartable:-no', g.slotForNewborn(A) === false, '');
      set([{ wcs: [{ tokens: [1] }] }]); W('H5-ranura-newborn-con-fichas-no-descartable:-no', g.slotForNewborn(A) === false, '');
      set([{ wcs: [{}] }]); W('H5-ranura-newborn-con-Workcell-descartable:-si', g.slotForNewborn(A) === true, '');
      set([{ wcs: [] }]); W('H5-ranura-newborn-vacia:-si', g.slotForNewborn(A) === true, '');
      set([{ busted: true, wcs: [{}] }, { wcs: [{ radio: 'x' }, {}] }]); W('H5-ranura-newborn-rota-con-descartable-y-otra-no-descartable:-no', g.slotForNewborn(A) === false, '');
      sl.forEach((s, i) => { s.busted = sv[i].b; s.cyb = sv[i].c; s.wcs = sv[i].w; }); bump('ej_sfn'); }
    // ===== cellWorker sin Blueprint/Escudo =====
    { const sv = { bps: g.ship.bps, sh: g.ship.shields }; g.ship.bps = []; g.ship.shields = [];
      let r1, r2, ex = null; try { r1 = g.cellWorker({ shape: 'engine', cell: 0 }); r2 = g.cellWorker({ shape: 'shield', color: 'honor', cell: 0 }); } catch (e) { ex = e.message; }
      W('B8-cellWorker-sin-Blueprint-ni-Escudo:-nulo-sin-error', ex === null && r1 == null && r2 == null, String(ex));
      g.ship.bps = SHAPES.map(s => ({ shape: s, fat: false, goo: false, cell: [null, null, null, null], cells: [{ worker: 'honor' }] })); W('B8-cellWorker-con-Blueprint:-devuelve-el-trabajador-de-la-celda', g.cellWorker({ shape: 'engine', cell: 0 }) === 'honor' && g.cellWorker({ shape: 'engine', cell: 5 }) == null, '');
      g.ship.shields = [{ color: 'honor', cells: [{ worker: 'unity' }] }]; W('B8-cellWorker-con-Escudo:-devuelve-el-trabajador-de-la-celda', g.cellWorker({ shape: 'shield', color: 'honor', cell: 0 }) === 'unity', '');
      g.ship.bps = sv.bps; g.ship.shields = sv.sh; bump('ej_cw'); }
    // ===== awardMed con el mismo Medallón =====
    { const kind = Object.keys(g.medallions)[0]; if (kind) { const sv = g.medallions[kind]; g.medallions[kind] = 'honor'; const it = g.awardMed(kind, 'honor'); let s = it.next(); while (!s.done) s = it.next(); W('B12-awardMed-mismo-Medallon-ya-en-su-plancha:-lo-conserva', s.value === true && g.medallions[kind] === 'honor', String(s.value)); g.medallions[kind] = sv; bump('ej_am'); } }
    return true; });
  chk('partida-' + t, !!done, `seed=${seed} np=${np}`); }
console.log(`oracle108: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
