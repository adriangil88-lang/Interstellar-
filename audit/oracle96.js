// ORÁCULO 96 de Interstellar — REGLAS DEL LIBRO QUE NINGÚN ORÁCULO ANTERIOR NOMBRABA (trazabilidad frase a frase).
// Método: se extrajeron del reglamento (/home/claude/x0/rules.txt) los 185 identificadores de regla citados (A2c, E6, H1e…) y se buscaron en el código de audit/*.js y en RULESAUDIT.md;
// quedaron 43 sin mencionar. Este oráculo verifica contra el motor las que tienen efecto de juego comprobable, con el texto del libro como único modelo:
//  [E6, H1j, B2c] experimento temerario: solo se puede tirar si queda ≥1 Pepita sin voltear fuera del Cosmos; con éxito se voltean TODAS las Pepitas de planchas y proa; el Ingeniero Jefe NO puede negar el resultado
//                 (no se le pregunta «¿ejecutar el impacto?»; sí se le pregunta en una Workcell normal, H1f); [B12e] «Científico Loco» pasa al ÚLTIMO Ingeniero Jefe que tiene éxito en uno.
//  [E2m, H2c] Metal Espumado: tarea posible solo con ≥3 Aumentos de la forma del Proyecto sumando TODAS las ideologías.
//  [J2, J2c] Tabla de niveles cooperativos: Derrota 60–100 PV ≥1 mundo 0 pepitas; Empate 101–140 ≥1 mundo 0; Victoria 141–160 ≥2 mundos ≥1 pepita; Éxito 161+ ≥2 mundos ≥2 pepitas. Si no se cumplen los mínimos
//                 de un nivel se baja al siguiente (ejemplo [J2]: 151 PV con 1 mundo y 0 pepitas = EMPATE). Rejilla completa total × mundos × pepitas contra una tabla escrita aparte.
//  [I6a, E4e] Trogloditas: un mundo Troglodita solo existe si el icono de agua coincide con la ProtoEstrella, y solo es habitable con Postumano/Hermafrodita a bordo.
//  [I4h, E2b] Panspermia: la primera ideología que manda un Dustbug a un mundo Ricciolo d'oro deshabitado recibe el medallón; el segundo Dustbug no lo roba; la Tierra (Sol) NO es un mundo deshabitado; una LIC o una estrella de riesgo no lo da.
//  [D6b] Vejez: el Cyborg de edad 4 pasa a 5 (cara vieja) sin tirada de desgaste ese Dozyear; el de edad ≥5 hace la tirada con su edad ANTES de envejecer («el envejecimiento viene después del desgaste»);
//                 la edad máxima es 8 (no hay edad 9).
//  [A2c…A2l, B1h/j/l/p/q, B14a/d, B2b/f/g/h, B3a, B4d, B8d, A4a/l, D4c, D5c/j, E4h, E5a, E6b/d, F1c, F2a/f, F3f, H1e, I6b…] resto de los identificadores: ver la sección del oráculo 96 de audit/RULESAUDIT.md (clasificados como
//                 descriptivos —inventario, datos físicos de la nave— o cubiertos por otro oráculo bajo otro nombre).
// LÍMITES: (1) los datos físicos de A2 (potencia, diámetros…) y el inventario B1 no tienen efecto en el juego; (2) F3f (Agenda del nuevo Comandante) y F3g (Mandato democrático) dependen de la votación F3 y no se
//  pueden reproducir con dados fijos sin reescribir la fase; (3) el movimiento balístico D5d y las frenadas F1c/F2 los cubre el oráculo 73; (4) dados sustituidos; (5) con la Llegada siempre hay ≥1 mundo, así que la fila «Derrota exige ≥1 mundo» no es alcanzable en la rejilla (mutación superviviente documentada).
// Uso: node audit/oracle96.js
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
for (let t = 0; t < 6; t++) { const seed = 13000 + t * 41, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const clearMats = () => { for (const id of IDS) for (const sl of g.mats[id].slots) { for (const w of sl.wcs.splice(0)) { w.loc = 'deck'; g.decks[w.shape].push(w); } } };
    // ===== [E6][H1j][B2c][B12e] experimento temerario =====
    { const NUG = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.nugget)))[0]; const NOR = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => !c.nugget && !c.neutron)))[0];
      clearMats(); const gid = 'freedom';
      const place = (data, id) => { const w = g.makeWorkcell(data); const s = freeSlot(g, id); s.wcs.push(w); w.loc = 'mat'; return w; };
      const roll1 = (w, who) => { const asked = []; g.rollCyborgDie = () => ({ d: 1 }); for (const c of Object.values(g.cyborgs)) if (c.loc === 'slot') { for (const m of IDS) for (const sl of g.mats[m].slots) if (sl.cyb === c) sl.cyb = null; c.loc = 'jar'; }
        for (const id of IDS) delete g.assign[id]; g.assign[who] = { k: 'wc', uid: w.uid };
        const ev = drain(g.workcellRoll({ k: 'wc', uid: w.uid, workers: [who], label: 'x' }), q => { asked.push(q.kind); if (q.kind === 'performImpact') return false; return q.options[0].v; }); return { ev, asked }; };
      // sin Pepitas sin voltear: no se puede tirar
      for (const id of IDS) g.mats[id].shadows.nuggets.length = 0; g.ship.bow.length = 0;
      let w = place(NUG, gid); let r = roll1(w, gid);
      W('E6-sin-Pepitas-sin-voltear-no-se-puede-tirar', r.ev.some(e => e.t === 'announce' && /no se puede tirar/.test(e.text)) && !r.asked.includes('performImpact'), JSON.stringify(r.asked));
      // con Pepitas sin voltear en plancha y proa: éxito ⇒ se voltean todas; el Ingeniero Jefe no puede negar
      g.mats['honor'].shadows.nuggets.push({ uid: 9001, val: 'X', flipped: false }); g.ship.bow.push({ uid: 9002, val: 'O', flipped: false }); g.ship.bow.push({ uid: 9003, val: 'X', flipped: true });
      g.medallions.madScientist = undefined; delete g.medallions.madScientist;
      r = roll1(w, gid);
      W('E6-no-se-pregunta-al-Ingeniero-Jefe-si-ejecuta-el-impacto-(no-puede-negarlo)', !r.asked.includes('performImpact'), JSON.stringify(r.asked));
      W('E6-con-exito-se-voltean-TODAS-las-Pepitas-de-plancha-y-proa', g.allNuggets().every(n => n.flipped), JSON.stringify(g.allNuggets().map(n => n.flipped)));
      W('B12e-Cientifico-Loco-al-Ingeniero-Jefe-que-tiene-exito', g.medallions.madScientist === gid, String(g.medallions.madScientist));
      // «último»: otro Ingeniero Jefe con éxito posterior se lo queda
      g.ship.bow.push({ uid: 9004, val: 'O', flipped: false }); const w2 = place(NUG, 'unity'); r = roll1(w2, 'unity');
      W('B12e-Cientifico-Loco-pasa-al-ULTIMO-Ingeniero-Jefe-con-exito', g.medallions.madScientist === 'unity', String(g.medallions.madScientist));
      // control: una Workcell normal SÍ pregunta al Ingeniero Jefe (H1f decide cómo aplicar el impacto)
      const wn = place(NOR, 'honor'); r = roll1(wn, 'honor');
      W('H1f-en-una-Workcell-normal-el-Ingeniero-Jefe-si-decide-el-impacto', r.asked.includes('performImpact'), JSON.stringify(r.asked)); bump('ej_E6'); }
    // ===== [E2m][H2c] Metal Espumado: ≥3 Aumentos de la forma, sumando todas las ideologías =====
    { for (const sh of SHAPES) { if (!g.bpOf(sh)) g.ship.bps.push({ shape: sh, fat: true, goo: false, cell: [null, null, null, null] }); g.bpOf(sh).fat = true; }
      for (const sh of SHAPES) { for (let n = 0; n <= 6; n++) { for (const id of IDS) g.mats[id].shadows.aug[sh] = false; for (let k = 0; k < n; k++) g.mats[IDS[k]].shadows.aug[sh] = true;
        W(`E2m-foam-${sh}-con-${n}-Aumentos-posible=${n >= 3}`, g.taskPossible('freedom', sh, 'foam') === (n >= 3), `n=${n} got ${g.taskPossible('freedom', sh, 'foam')}`); } }
      for (const sh of SHAPES) for (const id of IDS) g.mats[id].shadows.aug[sh] = false; bump('ej_E2m'); }
    // ===== [J2] rejilla completa de niveles =====
    { const arrived = { reason: 'arrival' }; const tierOf = (tot, w, f) => tot >= 161 && w >= 2 && f >= 2 ? 'major' : tot >= 141 && w >= 2 && f >= 1 ? 'victory' : tot >= 101 && w >= 1 ? 'breakeven' : tot >= 60 && w >= 1 ? 'minorLoss' : 'majorLoss';
      const savedMat = g.matScore, savedOver = g.over, savedAE = g.adamEve, savedEnd = g.endgame, savedFem = g.isFemale;
      const FK = []; for (let k = 0; k < 3; k++) FK.push({ id: 'fake' + k, loc: 'landed', sex: 'F', posthuman: false, hermaphrodite: false });
      const fakeJar = { id: 'fakeJ', loc: 'jar', sex: 'F' }; const svC = {}; for (const f of FK.concat([fakeJar])) { svC[f.id] = g.cyborgs[f.id]; g.cyborgs[f.id] = f; }
      const sw = g.worldInfo, sLive = g.liveCybs, sFem = g.isFemale;
      for (const tot of [0, 59, 60, 100, 101, 140, 141, 160, 161, 250]) for (const wl of [1, 2, 3]) for (const fl of [0, 1, 2, 3]) {
        g.endgame = 'coop'; g.over = arrived; g.matScore = (id) => ({ vp: id === 'freedom' ? tot : 0, det: {} }); g.isFemale = () => true;
        const cybs = FK.slice(0, wl - 1); g.adamEve = cybs.map((c, i) => ({ star: 5000 + i, slot: 0, wi: 0, cyb: [c.id] })); g.worldInfo = () => ({ habitable: true });
        g.liveCybs = () => [fakeJar].concat(cybs);
        while (g.allNuggets().length < 3) g.ship.bow.push({ uid: 9100 + g.allNuggets().length, val: 'X', flipped: false }); g.allNuggets().forEach((n, i) => n.flipped = i < fl);
        drain(g.finalScore());
        const exp = tierOf(tot, wl, fl);
        W(`J2-rejilla-PV${tot}-mundos${wl}-pepitas${fl}->${exp}`, g.result && g.result.tier === exp && g.result.total === tot && g.result.worlds === wl && g.result.flipped === fl, JSON.stringify(g.result && { t: g.result.tier, tot: g.result.total, w: g.result.worlds, f: g.result.flipped })); }
      g.worldInfo = sw; g.liveCybs = sLive; g.isFemale = sFem; for (const f of FK.concat([fakeJar])) { if (svC[f.id] === undefined) delete g.cyborgs[f.id]; else g.cyborgs[f.id] = svC[f.id]; } delete g.liveCybs; g.liveCybs = sLive; if (Object.prototype.hasOwnProperty.call(g, 'liveCybs') && sLive === Object.getPrototypeOf(g).liveCybs) delete g.liveCybs;
      g.matScore = savedMat; g.over = savedOver; g.adamEve = savedAE; g.endgame = savedEnd; g.isFemale = savedFem; delete g.result; bump('ej_J2'); }
    // ===== [I6a][E4e] Trogloditas =====
    { const n = 205; const sv = g.explored[n]; const NEEDI = { icy: 'gas', carbon: 'brown', phoenix: 'white' };
      for (const type of ['icy', 'carbon', 'phoenix']) for (const icon of ['gas', 'brown', 'white']) for (const party of [false, true]) {
        g.explored[n] = { slots: [{ worlds: [[type, 'T']], water: { icon }, air: null }] }; const wi = g.worldInfo(n, 0, 0, party); const exists = NEEDI[type] === icon;
        W(`I6a-troglodita-${type}-con-icono-${icon}-existe=${exists}`, wi.kind === 'troglo' && wi.exists === exists, JSON.stringify(wi));
        W(`I6a-slotHasExistingPlanet-${type}-${icon}=${exists}`, g.slotHasExistingPlanet(g.explored[n], 0) === exists, '');
        W(`E4e-troglodita-${type}-${icon}-party=${party}-habitable=${exists && party}`, wi.habitable === (exists && party), JSON.stringify(wi)); }
      if (sv === undefined) delete g.explored[n]; else g.explored[n] = sv; bump('ej_I6'); }
    // ===== [I4h][E2b] Dustbug y Panspermia =====
    { const stars = []; for (let i = 0; i < 400; i++) { let t; try { t = g.nodeType(i); } catch (e) { continue; } if (t === 'star') stars.push(i); }
      const gold = n => { const sy = g.systemOf(n); return !!sy && (sy.slots || []).some(sl => sl.some(w => /^gold/.test(w[0]))); };
      const hazard = n => { const sy = g.systemOf(n); return !!sy && !!sy.hazard; };
      const savedPos = g.ship.pos, savedAE = g.adamEve; const savedMed = g.medallions.panspermia;
      W('I4h-Sol-(Tierra-habitada)-no-es-un-mundo-Ricciolo-d-oro-deshabitado', !g.hasUninhabitedGoldilocks(204), 'Sol');
      let goldStar = null;
      for (const pos of stars.concat([stars[0]])) { g.ship.pos = pos; g.adamEve = []; delete g.medallions.panspermia; let opts = null;
        drain(g.moveDustbug('freedom'), q => { if (q.kind === 'dustbug') { opts = q.options.map(o => o.v); return q.options[0].v; } return q.options[0].v; });
        const near = g.within(pos, 4).filter(n => { const t = g.nodeType(n); return t === 'lic' || (t === 'star' && (hazard(n) || (gold(n) && n !== 204))); });
        W(`E2b-destinos-del-Dustbug-desde-${pos}`, opts === null ? near.length === 0 : (opts.length === near.length && near.every(n => opts.indexOf(n) >= 0)), JSON.stringify({ opts, near }));
        W(`E2b-Sol-nunca-es-destino-de-Dustbug-por-Goldilocks-desde-${pos}`, opts === null || opts.indexOf(204) < 0 || hazard(204), '');
        if (opts && !goldStar) { const gs = opts.find(n => g.nodeType(n) === 'star' && gold(n) && !hazard(n)); if (gs != null) goldStar = { pos, gs }; } }
      if (goldStar) { g.ship.pos = goldStar.pos; g.adamEve = []; delete g.medallions.panspermia;
        drain(g.moveDustbug('freedom'), q => q.kind === 'dustbug' ? goldStar.gs : q.options[0].v); W('I4h-el-primer-Dustbug-a-un-Goldilocks-deshabitado-recibe-Panspermia', g.medallions.panspermia === 'freedom', String(g.medallions.panspermia));
        drain(g.moveDustbug('honor'), q => q.kind === 'dustbug' ? goldStar.gs : q.options[0].v); W('I4h-el-segundo-Dustbug-no-la-roba', g.medallions.panspermia === 'freedom', String(g.medallions.panspermia));
        delete g.medallions.panspermia; g.adamEve = [{ star: goldStar.gs, slot: 0, wi: 0, cyb: [] }];
        let o2 = null; drain(g.moveDustbug('freedom'), q => { if (q.kind === 'dustbug') o2 = q.options.map(o => o.v); return q.options[0].v; });
        W('I4h-un-mundo-ya-habitado-(Adan-y-Eva)-no-es-destino-por-Goldilocks', !o2 || o2.indexOf(goldStar.gs) < 0 || hazard(goldStar.gs), JSON.stringify(o2)); bump('ej_I4h'); }
      const lic = stars.length ? null : null;
      g.ship.pos = savedPos; g.adamEve = savedAE; if (savedMed === undefined) delete g.medallions.panspermia; else g.medallions.panspermia = savedMed; }
    // ===== [D6b] vejez =====
    { for (const c of Object.values(g.cyborgs)) if (c.loc === 'slot') { for (const m of IDS) for (const sl of g.mats[m].slots) if (sl.cyb === c) sl.cyb = null; c.loc = 'jar'; }
      const cand = Object.values(g.cyborgs).filter(c => !c.posthuman && c.id !== 'pachamama');
      const mkSlot = (c, age, stress) => { for (const m of IDS) for (const sl of g.mats[m].slots) if (sl.cyb === c) sl.cyb = null; c.loc = 'slot'; c.newborn = false; c.age = age; g.mats[c.ideo].stress = stress; const sl = freeSlot(g, c.ideo); sl.cyb = c; };
      const run = (c, age, stress, d) => { for (const x of Object.values(g.cyborgs)) if (x.loc === 'slot' && x !== c) { for (const m of IDS) for (const sl of g.mats[m].slots) if (sl.cyb === x) sl.cyb = null; x.loc = 'jar'; } mkSlot(c, age, stress); g.sangrecytes = null; g.landingAging = null; const d6 = g.d6; g.d6 = () => d; const ev = drain(g.phaseD6()); g.d6 = d6; return ev; };
      const c4 = cand[0]; let ev = run(c4, 4, 0, 1);
      W('D6b-edad-4-no-hace-tirada-de-desgaste', !ev.some(e => e.t === 'announce' && /Desgaste/.test(e.text)), '');
      W('D6b-edad-4-pasa-a-5-y-queda-del-lado-viejo', c4.age === 5 && g.isOld(c4), `age ${c4.age}`);
      const c5 = cand[1]; ev = run(c5, 5, 0, 1); const des5 = ev.filter(e => e.t === 'announce' && /Desgaste/.test(e.text));
      W('D6b-edad-5-hace-UNA-tirada-con-edad-5-(antes-de-envejecer)', des5.length === 1 && /edad ajustada 5\)/.test(des5[0].text), JSON.stringify(des5.map(e => e.text)));
      W('D6b-el-envejecimiento-viene-despues-del-desgaste:-5-sobrevive-y-pasa-a-6', c5.loc === 'slot' && c5.age === 6, `${c5.loc} ${c5.age}`);
      const c6 = cand[2]; ev = run(c6, 5, 3, 1); const des6 = ev.filter(e => e.t === 'announce' && /Desgaste/.test(e.text));
      W('D6b-el-desgaste-usa-edad-ajustada-por-Estres-(5+3=8)-y-la-edad-real-pasa-a-6', des6.length === 1 && /edad ajustada 8\)/.test(des6[0].text) && (c6.loc !== 'slot' || c6.age === 6), JSON.stringify(des6.map(e => e.text)) + ` age ${c6.age}`);
      const c8 = cand[3]; ev = run(c8, 8, 0, 1); W('D6b-edad-maxima-8-(no-hay-edad-9)', c8.loc !== 'slot' || c8.age === 8, `${c8.loc} ${c8.age}`); bump('ej_D6b'); }
    return true; });
  if (!done) console.log('(sin partida utilizable) seed', seed);
}
console.log('cobertura', JSON.stringify(cnt));
console.log(`oracle96: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
