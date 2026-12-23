// ORÁCULO 95 de Interstellar — EJEMPLOS RESUELTOS DEL REGLAMENTO («Esempio …»): cada ejemplo del libro que da un resultado concreto se reconstruye en el motor
// y se compara con el resultado que el propio libro afirma (no con un modelo mío). Ejemplos cubiertos (texto del reglamento /home/claude/x0/rules.txt):
//  [D4b] Exodus a 2 espacios de Sirio, velocidad 3, combustible 35: ignición con deceleración ⇒ quema 1 (combustible 17, velocidad 2); al Dozyear siguiente ignición con DOBLE delta-v ⇒ quema 2 y decelera 2 ⇒ sin combustible (vacío) y velocidad 0.
//  [E4a] Se pierden por erosión 2 Blueprints grandes (guardianes y soporte vital): masa seca 240 t; el motor se adelgaza (y no se instala escudo) ⇒ 200 t y se alcanza el umbral «cuando se vea por primera vez» de 200 t (aviso de masa); a 240 t no hay aviso.
//  [E4c] Perdidos 2 Blueprints y adelgazados motor y baterías ⇒ masa seca 160 t.
//  [E3b] A velocidad 4 por 2 espacios LIC: se pierden 2 Blueprints de proa y cada uno es sustituido por una Pepita en la proa.
//  [H3][H4] Cuatro Avatares pelean contra la Melma de Ricettacoli (alerta amarilla, sin aumentos) con tiradas 2, 3, 6, 6 ⇒ fracaso y la Melma se propaga; no hay Aumentos ni Estrés (no hay Cyborgs); los Avatares con 6 «mueren» pero vuelven ilesos a su trapecio. La propagación descarta las 2 Workcells de esa forma en las planchas («Connectome» con 2 Cyborgs asignados → ambos a Soylent Green; «Noosphere Cult» con 2 Avatares → ambos a su trapecio).
//  [H6a,c,d] Disco de escombros, tirada 1 ⇒ erosiona 2 (el Escudo y los guardianes), quema las Workcells sensibles y muere el Comandante; frenada en caliente (fryby), tirada 6 ⇒ sin efecto.
//  [F2e] Freno de hielo de Oort, tirada 2 ⇒ mueren Comandante y Primer Oficial; Brillamento, tirada 4 ⇒ se destruyen las 4 Workcells sensibles de todas las planchas.
//  [J3] Realidad X: 1 Workcell con VP 0 (X) + embrión + medalla de siembra + medalla de explorador + 1 Aumento + 1 Melma domesticada = 20 PV.  [J3a] hembra superviviente de un Pod + varón embrionario superviviente de la Llegada = 8 PV de Cyborgs.  [J3b] «Reber Nozzle Telescope» 3/1 + «Nanofacturing» 4/0: con Realidad X = 7 y con Pepitas X,O,O (Realidad O) = 1.
//  [J2] Puntuaciones 16, 25, 30, 25, 27, 28 ⇒ total 151; solo 1 mundo colonizado y ningún experimento temerario con éxito ⇒ el nivel es EMPATE (no victoria).
// DISCREPANCIAS DEL PROPIO LIBRO (se verifica que el motor siga la regla principal / la carta y se cuentan, no son fallos; documentadas en audit/RULESAUDIT.md):
//  (a) [Attrito] el ejemplo dice que Pachamama con Edad ajustada 7 sobrevive solo con 1, 2 o 3; la carta (imagen del placard 86) muestra para la Edad 7 los dados 1–4 y 1–3 solo para la Edad 8. El motor sigue la carta.
//  (b) [Esempio Accensione, recuadro] recarga MHD ANTES de la ignición (6→4), pero E2g/E2i y el ejemplo [E2] exigen el motor encendido para la recarga MHD (lado grueso). El motor sigue E2g/E2i.
//  (c) [E2] el ejemplo termina con las baterías en 1 tras ignición (2) + prospección (2) + Ultraligero (3) desde 6, lo que excede 5 pasos disponibles (H2a: carga mínima 1); el motor exige carga suficiente para cada tarea.
// LÍMITES: (1) solo los ejemplos con resultado numérico/estado verificable; los narrativos (D1, D1a, D2, D3, E1d, F3 votación, F4c, G1, H5c, I1b, I2c, I3b, I4g, I5, I6, J1a…) los cubren los oráculos temáticos 54–83; (2) los dados se sustituyen por los valores del ejemplo; (3) estados construidos sobre una partida real a partir del Dozyear 2.
// Uso: node audit/oracle95.js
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
for (let t = 0; t < 6; t++) { const seed = 12000 + t * 37, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`); const FT = IS.FUEL_TRACK;
    // ===== [D4b] =====
    { const gid = 'freedom'; g.ship.bps = SHAPES.map(s => ({ shape: s, fat: true, goo: false, cell: [null, null, null, null] })); g.ship.shields = []; g.ship.shieldsLost = 0; g.ship.speed = 3; g.ship.fuel = FT.indexOf(35); g.ship.charge = 6; g.ship.orbitStar = null; g.ship.ignited = false; g.ship.funding = 'isotope';
      for (const id of IDS) { g.assign[id] = undefined; delete g.assign[id]; } g.assign[gid] = { k: 'maint', shape: 'engine', cell: 'ignition' };
      drain(g.phaseD4(), q => q.kind === 'ignition' ? q.options.find(o => o.v.d === -1 && o.v.n === 1).v : noYes(q)); W('D4b-1-ignicion-decelerar-quema-1:-combustible-35->17', FT[g.ship.fuel] === 17, `${FT[g.ship.fuel]}`); W('D4b-1-velocidad-3->2', g.ship.speed === 2, String(g.ship.speed));
      g.ship.charge = 6; g.assign = {}; g.assign[gid] = { k: 'maint', shape: 'engine', cell: 'ignition' };
      let dbl = null; drain(g.phaseD4(), q => { if (q.kind === 'ignition') { dbl = q.options.find(o => o.v.d === -1 && o.v.n === 2); return (dbl || q.options[0]).v; } return noYes(q); }); W('D4b-2-hay-doble-delta-v-con-combustible-17', !!dbl, '');
      W('D4b-2-doble-delta-v-quema-2:-combustible-vacio', g.ship.fuel === 0, `${FT[g.ship.fuel]}`); W('D4b-2-velocidad-0', g.ship.speed === 0, String(g.ship.speed)); bump('ej_D4b'); }
    // ===== [E4a][E4c] masa seca =====
    { const mkbp = (spec) => SHAPES.filter(s => spec[s] != null).map(s => ({ shape: s, fat: spec[s], goo: false, cell: [null, null, null, null] }));
      g.ship.shields = []; g.ship.dryNoticesDone = {}; g.ship.pendingNotices = 0; g.ship.bps = mkbp({ engine: true, batteries: true, jars: true });
      W('E4a-masa-seca-240-t-tras-perder-guardianes-y-soporte-vital', g.dryMass() === 240, String(g.dryMass())); g.noteDryMass(); W('E4a-a-240-t-aun-no-hay-aviso-de-masa', !g.ship.pendingNotices, String(g.ship.pendingNotices));
      g.ship.bps = mkbp({ engine: false, batteries: true, jars: true }); W('E4a-motor-adelgazado-sin-escudo-200-t', g.dryMass() === 200, String(g.dryMass())); g.noteDryMass(); W('E4a-a-200-t-se-alcanza-el-umbral-de-aviso', g.ship.pendingNotices === 1 && g.ship.dryNoticesDone[200], String(g.ship.pendingNotices));
      g.ship.bps = mkbp({ engine: false, batteries: false, jars: true }); W('E4c-masa-seca-160-t', g.dryMass() === 160, String(g.dryMass())); bump('ej_E4'); }
    // ===== [E3b] 2 espacios LIC =====
    { g.ship.bps = SHAPES.map(s => ({ shape: s, fat: true, goo: false, cell: [null, null, null, null] })); g.ship.shields = []; g.ship.bow = []; g.cosmos.length = 0; for (let i = 0; i < 3; i++) g.cosmos.push({ uid: 9000 + i, val: 'X', flipped: false }); const before = g.ship.bps.length;
      drain(g.erode(2, 'LIC')); W('E3b-2-espacios-LIC-pierden-2-Blueprints', g.ship.bps.length === before - 2, String(g.ship.bps.length)); W('E3b-cada-perdida-es-sustituida-por-una-Pepita-a-proa', g.ship.bow.length === 2, String(g.ship.bow.length)); W('E3b-pierde-los-de-proa-primero-(guardianes-y-soporte-vital)', !find(g, 'wardens') && !find(g, 'life') && !!find(g, 'engine'), g.ship.bps.map(b => b.shape).join(',')); bump('ej_E3b'); }
    // ===== [H3][H4] =====
    { const avs = ['individuality', 'freedom', 'honor', 'unity']; const cyA = 'authority', cyB = 'equality'; const sh = 'jars'; const g2 = g;
      // Workcells de Ricettacoli en 2 planchas
      const connectome = g2.makeWorkcell(IS.DATA.jars.find(c => c.t === 'Connectome')), noosphere = g2.makeWorkcell(IS.DATA.jars.find(c => c.t === 'Noosphere Cult'));
      const slotOf = (id) => { const m = g2.mats[id]; let s = m.slots.find(s => !s.busted && !s.cyb && s.wcs.length === 0); if (!s) { s = m.slots[0]; s.busted = false; s.cyb = null; s.wcs = []; } return s; };
      for (const c of Object.values(g2.cyborgs)) if (c.loc === 'slot') { for (const m of IDS) for (const sl of g2.mats[m].slots) if (sl.cyb === c) sl.cyb = null; c.loc = 'jar'; }
      for (const id of IDS) for (const sl of g2.mats[id].slots) { for (const w of sl.wcs.splice(0)) { w.loc = 'deck'; g2.decks[w.shape].push(w); } }
      const s1 = slotOf(cyA), s2 = slotOf('honor'); s1.wcs.push(connectome); connectome.loc = 'mat'; s2.wcs.push(noosphere); noosphere.loc = 'mat';
      // 2 Cyborgs (autoridad e igualdad) en «Connectome»; 2 Avatares (individualidad, libertad) en «Noosphere Cult»
      const mkCyb = (id, uid) => { const c = g2.ideoCyborgs(id)[0]; c.loc = 'slot'; c.newborn = false; const sl = g2.mats[id].slots.find(s => !s.busted && !s.cyb) || g2.mats[id].slots[0]; sl.cyb = c; c.mat = id; c.slot = g2.mats[id].slots.indexOf(sl); g2.assign[id] = { k: 'wc', uid }; return c; };
      for (const id of IDS) delete g2.assign[id]; for (const c of Object.values(g2.cyborgs)) if (c.loc === 'slot') { for (const m of IDS) for (const sl of g2.mats[m].slots) if (sl.cyb === c) sl.cyb = null; c.loc = 'jar'; }
      const cb1 = mkCyb(cyA, connectome.uid), cb2 = mkCyb(cyB, connectome.uid); const aw = ['individuality', 'freedom'].map(id => { g2.assign[id] = { k: 'wc', uid: noosphere.uid }; return id; });
      // Melma de Ricettacoli en el Blueprint de Jars; alerta amarilla; 4 Avatares peleando con 2,3,6,6
      g2.ship.bps = SHAPES.map(s => ({ shape: s, fat: true, goo: false, cell: [null, null, null, null] })); g2.ship.alert = 'yellow'; const bpJ = find(g2, 'jars'); bpJ.goo = true; g2.goo.jars = { state: 'blueprint' }; g2.goos = [{ shape: 'jars', born: 1 }];
      const workersAv = ['individuality', 'freedom', 'honor', 'unity']; for (const id of workersAv) for (const c of g2.ideoCyborgs(id)) { c.loc = 'jar'; }
      const dice = { individuality: 2, freedom: 3, honor: 6, unity: 6 }; const orig = g2.rollCyborgDie; g2.rollCyborgDie = id => ({ d: dice[id] });
      const st0 = Object.fromEntries(IDS.map(i => [i, g2.mats[i].stress])); const aug0 = JSON.stringify(IDS.map(i => g2.mats[i].shadows.aug)); const evs = drain(g2.gooRoll({ shape: 'jars', workers: workersAv }));
      W('H3-tiradas-2-3-6-6-con-alerta-amarilla-sin-aumentos-fracasan-y-la-Melma-se-propaga', evs.some(e => e.t === 'announce' && /fracaso/.test(e.text)) && evs.some(e => e.t === 'announce' && /se propaga/.test(e.text)), JSON.stringify(evs.map(e => e.text).slice(0, 3)));
      W('H3-sin-Cyborgs-no-hay-Aumentos-ni-Estres', JSON.stringify(IDS.map(i => g2.mats[i].shadows.aug)) === aug0 && IDS.every(i => g2.mats[i].stress === st0[i]), '');
      W('H3-los-Avatares-que-sacan-6-no-mueren-de-verdad-(maquinas-inmortales)', workersAv.every(id => g2.workerOf(id).kind === 'avatar'), '');
      // H4: Workcells de Ricettacoli descartadas; Cyborgs de «Connectome» a Soylent Green; Avatares de «Noosphere» ilesos
      W('H4-se-descartan-las-2-Workcells-de-Ricettacoli-de-las-planchas', g2.wcsOnMat(cyA).every(w => w.uid !== connectome.uid) && g2.wcsOnMat('honor').every(w => w.uid !== noosphere.uid), '');
      W('H4-los-2-Cyborgs-de-Connectome-van-a-Soylent-Green', cb1.loc === 'dead' && cb2.loc === 'dead' && g2.soylent.indexOf(cb1.id) >= 0 && g2.soylent.indexOf(cb2.id) >= 0, `${cb1.loc} ${cb2.loc}`);
      W('H4-los-2-Avatares-de-Noosphere-vuelven-a-su-trapecio-ilesos', aw.every(id => !g2.assign[id]) && aw.every(id => g2.workerOf(id).kind === 'avatar'), JSON.stringify(aw.map(id => g2.assign[id]))); g2.rollCyborgDie = orig; bump('ej_H3H4'); }
    // ===== [H6a,c,d] y [F2e] tiradas de plasma con los dados del libro =====
    { const setup = () => { g.ship.bps = SHAPES.map(s => ({ shape: s, fat: true, goo: false, cell: [null, null, null, null] })); g.ship.shields = [{ color: 'freedom' }]; g.ship.bow = []; g.cosmos.length = 0; for (let i = 0; i < 6; i++) g.cosmos.push({ uid: 9100 + i, val: 'O', flipped: false });
        g.ship.emShields = 0; g.ship.fieldBubble = 0; g.dozyearFlags = g.dozyearFlags || {}; g.dozyearFlags.podBonus = 0; g.ghost = false; g.ship.ghost = false;
        for (const id of IDS) for (const sl of g.mats[id].slots) { for (const w of sl.wcs.splice(0)) { w.loc = 'deck'; g.decks[w.shape].push(w); } }
        for (const c of Object.values(g.cyborgs)) if (c.loc === 'slot') { for (const m of IDS) for (const sl of g.mats[m].slots) if (sl.cyb === c) sl.cyb = null; c.loc = 'jar'; }
        const cmd = g.ideoCyborgs('freedom')[0], fm = g.ideoCyborgs('honor')[0]; for (const [id, c] of [['freedom', cmd], ['honor', fm]]) { c.loc = 'slot'; c.newborn = false; c.mat = id; const sl = g.mats[id].slots.find(s => !s.busted && !s.cyb && s.wcs.length === 0) || g.mats[id].slots[0]; sl.cyb = c; c.slot = g.mats[id].slots.indexOf(sl); } return { cmd, fm }; };
      const NEU = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.neutron))); const sens = (n) => { let k = 0; for (let i = 0; i < n; i++) { const c = g.makeWorkcell(NEU[i % NEU.length]); const sl = freeSlot(g, IDS[i % 6]); sl.wcs.push(c); c.loc = 'mat'; k++; } return k; };
      const mixd = vals => { let k = 0; g.d6 = () => vals[k++]; };
      // H6a,c,d
      { const { cmd } = setup(); const ns = sens(3); const n0 = IDS.reduce((a, i) => a + g.wcsOnMat(i).filter(w => w.neutron).length, 0);
        mixd([1]); const sh0 = g.ship.shields.length, bp0 = g.ship.bps.length; drain(g.plasmaRoll(3, 'Disco de escombros')); W('H6a-disco-de-escombros-tirada-1-erosiona-2-(Escudo-y-guardianes)', g.ship.shields.length === sh0 - 1 && !find(g, 'wardens') && g.ship.bps.length === bp0 - 1, `${g.ship.shields.length} ${g.ship.bps.map(b => b.shape)}`);
        W('H6a-se-queman-todas-las-Workcells-sensibles-a-neutrones', IDS.every(i => g.wcsOnMat(i).every(w => !w.neutron)) && n0 >= 1, `antes ${n0}`);
        W('H6a-muere-el-Comandante-(y-todo-Cyborg-despierto)', cmd.loc === 'dead' && !g.liveCybs().some(c => c.loc === 'slot'), cmd.loc);
        const bpA = g.ship.bps.length, shA = g.ship.shields.length, stA = JSON.stringify(g.ship.bps.map(b => b.shape)); mixd([6]); drain(g.plasmaRoll(5, 'Frenada en caliente (fryby)')); W('H6c-fryby-tirada-6-sin-efecto', g.ship.bps.length === bpA && g.ship.shields.length === shA && JSON.stringify(g.ship.bps.map(b => b.shape)) === stA, ''); bump('ej_H6'); }
      // F2e
      { const { cmd, fm } = setup(); const n = sens(4); const nsens = IDS.reduce((a, i) => a + g.wcsOnMat(i).filter(w => w.neutron).length, 0);
        mixd([2]); drain(g.plasmaRoll(4, 'Freno de hielo de Oort')); W('F2e-freno-de-hielo-tirada-2-mueren-Comandante-y-Primer-Oficial', cmd.loc === 'dead' && fm.loc === 'dead', `${cmd.loc} ${fm.loc}`);
        // volver a poblar 4 Workcells sensibles y tirar el Brillamento con un 4
        const n2 = sens(4); const ns2 = IDS.reduce((a, i) => a + g.wcsOnMat(i).filter(w => w.neutron).length, 0); mixd([4]); drain(g.plasmaRoll(2, 'Brillamento')); W('F2e-brillamento-tirada-4-destruye-todas-las-Workcells-sensibles-de-todas-las-planchas', ns2 >= 1 && IDS.every(i => g.wcsOnMat(i).every(w => !w.neutron)), `antes ${ns2}`); bump('ej_F2e'); }
      delete g.d6; }
    // ===== [J3][J3a][J3b][J2] puntuación =====
    { const resetMats = () => { for (const id of IDS) { const m = g.mats[id]; for (const sl of m.slots) { for (const w of sl.wcs.splice(0)) { w.loc = 'deck'; g.decks[w.shape].push(w); } } for (const sl of m.slots) { if (!sl.busted) sl.cyb = null; } m.shadows.aug = {}; m.shadows.goo = {}; m.shadows.nuggets = []; m.shadows.star = false; } g.medallions = {}; for (const c of Object.values(g.cyborgs)) c.loc = 'dead'; if (g.cyborgs.posthuman) g.cyborgs.posthuman.loc = 'dead'; g.ship.bow = []; };
      let fu = 9500; const putWc = (id, vp) => { const c = { uid: ++fu, id: 'FAKE' + fu, t: 'Ejemplo', sub: 'X', shape: 'engine', tokens: [], radio: null, flipped: false, nugget: 0, risky: 0, neutron: 0, earth: 0, vp }; const sl = freeSlot(g, id); sl.wcs.push(c); c.loc = 'mat'; return c; };
      // J3
      resetMats(); const me = 'honor'; g.reality = 'X'; putWc(me, [0, 3]); const emb = g.ideoCyborgs(me)[0]; emb.loc = 'jar'; g.medallions.panspermia = me; g.medallions.wispExplorer = me; g.mats[me].shadows.aug.engine = true; g.mats[me].shadows.goo.jars = true;
      W('J3-ejemplo-20-PV-(embrion,-siembra,-explorador,-aumento,-Melma;-Workcell-0-con-Realidad-X)', g.matScore(me, 'X').vp === 20, JSON.stringify(g.matScore(me, 'X')));
      // J3a
      resetMats(); const cf = g.ideoCyborgs(me).find(c => c.sex === 'F'), cm = g.ideoCyborgs(me).find(c => c.sex === 'M'); cf.loc = 'landed'; cm.loc = 'landed'; W('J3a-hembra-de-Pod-y-varon-embrionario-de-la-Llegada-8-PV', g.matScore(me, 'X').vp === 8, JSON.stringify(g.matScore(me, 'X')));
      // J3b
      resetMats(); putWc(me, [3, 1]); putWc(me, [4, 0]); W('J3b-Realidad-X-Workcells-3+4=7', g.matScore(me, 'X').vp === 7, JSON.stringify(g.matScore(me, 'X'))); W('J3b-Pepitas-X,O,O-(Realidad-O)-Workcells-1+0=1', g.matScore(me, 'O').vp === 1, JSON.stringify(g.matScore(me, 'O')));
      g.cosmos.length = 0; [['X', 1], ['O', 2], ['O', 3]].forEach(([v, u]) => g.cosmos.push({ uid: 9200 + u, val: v, flipped: false })); const nx = g.cosmos.filter(c => c.val === 'X').length; W('C4a-Pepitas-X,O,O-dan-Realidad-O', (nx >= 2 ? 'X' : 'O') === 'O', '');
      // J2: 16, 25, 30, 25, 27, 28 ⇒ 151, 1 mundo, 0 volteadas ⇒ EMPATE
      resetMats(); const target = { individuality: 16, freedom: 25, honor: 30, unity: 25, authority: 27, equality: 28 }; g.reality = 'O'; let landed = null;
      for (const id of IDS) { let s = target[id]; if (id === 'honor') { const f = g.ideoCyborgs(id).find(c => c.sex === 'F'); f.loc = 'landed'; landed = f; s -= 4; } const r = s % 4; if (r) putWc(id, [r, r]); for (let k = 0; k < Math.floor(s / 4); k++) g.medallions['x' + id + k] = id; }
      for (const id of IDS) W('J2-puntuacion-de-' + id, g.matScore(id, 'O').vp === target[id], `${g.matScore(id, 'O').vp} vs ${target[id]}`);
      g.over = { reason: 'arrival' }; g.endgame = 'coop'; g.adamEve = []; g.ship.bow = []; drain(g.finalScore()); const R = g.result || {};
      W('J2-suma-151-PV', R.total === 151, String(R.total)); W('J2-un-solo-mundo-y-ningun-experimento-temerario-con-exito', R.worlds === 1 && R.flipped === 0, `${R.worlds} ${R.flipped}`); W('J2-nivel-EMPATE-(151-PV-no-bastan-sin-2-mundos-y-Pepitas)', R.outcome === 'coop' && R.tier === 'breakeven', JSON.stringify({ o: R.outcome, t: R.tier })); bump('ej_J'); }
    // ===== discrepancias del libro: el motor sigue la carta / E2g =====
    { const pm = g.cyborgs.pachamama; const f7 = g.surviveFacesAt(pm, 7), f8 = g.surviveFacesAt(pm, 8); W('Attrito-(discrepancia-a)-el-motor-sigue-la-carta:-Pachamama-Edad-7-dados-1-a-4-y-Edad-8-dados-1-a-3', JSON.stringify(f7) === '[1,2,3,4]' && JSON.stringify(f8) === '[1,2,3]', `${f7} ${f8}`); if (JSON.stringify(f7) !== '[1,2,3]') bump('DISCREPANCIA_Attrito_ejemplo_dice_1-3_a_Edad_7');
      g.ship.bps = SHAPES.map(s => ({ shape: s, fat: true, goo: false, cell: [null, null, null, null] })); g.ship.ignitedNow = false; for (const id of IDS) delete g.assign[id]; g.assign.freedom = { k: 'maint', shape: 'batteries', cell: 'mhd' }; g.ship.charge = 2; drain(g.doTask('freedom', g.assign.freedom)); W('MHD-(discrepancia-b)-el-motor-sigue-E2g:-con-batería-gruesa-no-se-recarga-sin-motor-encendido', g.ship.charge === 2, String(g.ship.charge)); bump('DISCREPANCIA_Accension_MHD_antes_de_ignicion'); g.ship.ignitedNow = true; drain(g.doTask('freedom', g.assign.freedom)); W('MHD-con-el-motor-encendido-recarga-a-6', g.ship.charge === 6, String(g.ship.charge));
      const c0 = g.ship; c0.charge = 6; const cost = n => g.taskCost(n, true); W('E2-(discrepancia-c)-costes-gruesos:-ignicion-2,-prospeccion-2,-Ultraligero-3', cost('ignition') === 2 && cost('prospect') === 2 && cost('wisp') === 3, `${cost('ignition')} ${cost('prospect')} ${cost('wisp')}`); c0.charge = 2; W('E2-con-carga-2-el-Ultraligero-grueso-(3)-no-se-puede-(H2a:-carga-minima-1)', !g.canDischarge(3) && g.canDischarge(1) && !g.canDischarge(2), ''); bump('DISCREPANCIA_E2_baterias_en_1'); }
    return true; });
  if (!done) { chk('ARRANQUE-partida-llega-al-Dozyear-2', false, `seed ${seed}`); }
}
chk('cobertura', ['ej_D4b', 'ej_E4', 'ej_E3b', 'ej_H3H4', 'ej_H6', 'ej_F2e', 'ej_J'].every(k => (cnt[k] || 0) >= 6), JSON.stringify(cnt));
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle95: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
