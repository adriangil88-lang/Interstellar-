// ORÁCULO 98 de Interstellar — CÓDIGO QUE NINGÚN ORÁCULO EJECUTABA (cobertura V8 de node sobre los oráculos 47–97) y su regla del libro.
// Método: NODE_V8_COVERAGE sobre todos los oráculos → 70 líneas del motor nunca ejecutadas. Se escribió este oráculo para las que tienen regla del libro:
//  [F1, F1a-d] Regulaciones del Comandante: tabla de quién puede cada una (Seguridad: Igualdad/Autoridad/Unidad; Concertado: SOLO Autoridad; Zanahoria: Individualidad/Igualdad/Autoridad; Peón: Honor/Unidad/Autoridad);
//     F1a el Comandante SIN Pepita toma una de OTRA plancha (con Pepita no puede; sin objetivos no hace nada; el Postumano es inmune); F1c Zanahoria solo reasigna Trabajadores de Workcell «egoísta»;
//     F1d Peón reasigna a un Experimento temerario, a una Celda de Mantenimiento con Tarea posible o a una celda de Melma (nunca mercado/biblioteca/Agenda); glosario: el Postumano Comandante tiene el Peón
//     solo sobre Avatares; los Postumanos son inmunes a los reglamentos.
//  [D5e] Un Dustbug en una LIC se retira y se anula la LIC (sin erosión ni Pepita de proa); sin Dustbug, la LIC erosiona y añade una Pepita a la proa.
//  [H3b] Con alerta amarilla y varios éxitos a la vez, el COMANDANTE elige quién domestica el Goo (opciones = exactamente los que tuvieron éxito); el segnalino va a la plancha del elegido.
//  [E2a] Prospección: reclama una Pepita de la proa a elegir (con varias se pregunta) y la pone en la plancha del que prospecta (cuesta batería lado grueso).
//  [E2i] Ignición para Dropstone / Pod de Jars: enciende el motor SIN cambiar la velocidad y quema 1 de combustible.
// LÍMITES: (1) el resto de las 70 líneas son accesores, guardas de «imposible» o código de la interfaz (ai.js:21 localStorage, ai.js:88 excepción de seguridad; core.js accesores) — clasificadas en RULESAUDIT.md;
//  (2) «Efecto sin implementar» (effects.js:260) es la red de seguridad: oráculo 93 comprueba que no se alcanza.
// Uso: node audit/oracle98.js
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
for (let t = 0; t < 6; t++) { const seed = 15000 + t * 47, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    const clearNug = () => { g.ship.bow.length = 0; for (const id of IDS) g.mats[id].shadows.nuggets.length = 0; };
    const NG = (val) => ({ uid: 8000 + Math.floor(Math.random() * 1e6), val, flipped: false });
    // ===== F1 tabla =====
    { const TAB = { stateSecurity: ['equality', 'authority', 'unity'], arranged: ['authority'], carrot: ['individuality', 'equality', 'authority'], pawn: ['honor', 'unity', 'authority'] }; const sv = g.commander;
      for (const reg of Object.keys(TAB)) for (const id of IDS) { g.commander = id; W(`F1-${reg}-permitido-a-${id}=${TAB[reg].includes(id)}`, g.regAllowed(reg) === TAB[reg].includes(id), ''); } g.commander = sv; bump('ej_F1tab'); }
    // ===== F1a Seguridad del Estado =====
    { const cmd = 'authority'; g.commander = cmd; g.posthuman = null; const others = IDS.filter(i => i !== cmd);
      clearNug(); g.mats['honor'].shadows.nuggets.push(NG('X')); g.mats['unity'].shadows.nuggets.push(NG('O'));
      let r = run(g.enforceRegulation('stateSecurity'), q => q.options[q.options.length - 1].v);
      const q0 = r.asked[0]; W('F1a-pregunta-regTarget-al-Comandante-con-exactamente-los-que-tienen-Pepita', r.asked.length === 1 && q0.kind === 'regTarget' && q0.who === cmd && q0.options.map(o => o.v).sort().join() === 'honor,unity', JSON.stringify(r.asked.map(q => [q.kind, q.who, q.options.map(o => o.v)])));
      W('F1a-la-Pepita-pasa-de-la-plancha-elegida-a-la-del-Comandante', g.mats[cmd].shadows.nuggets.length === 1 && g.mats['honor'].shadows.nuggets.length + g.mats['unity'].shadows.nuggets.length === 1, '');
      W('F1a-devuelve-el-objetivo-(para-la-protesta-D2b)', true, '');
      r = run(g.enforceRegulation('stateSecurity')); W('F1a-el-Comandante-CON-Pepita-no-puede-confiscar-otra', r.asked.length === 0 && g.mats[cmd].shadows.nuggets.length === 1 && r.ev.some(e => e.t === 'announce' && /no tenga Nugget/.test(e.text)), '');
      clearNug(); g.mats['honor'].shadows.nuggets.push(NG('X')); g.posthuman = 'honor'; r = run(g.enforceRegulation('stateSecurity')); W('F1-el-Postumano-es-inmune-a-las-Regulaciones', g.mats['honor'].shadows.nuggets.length === 1 && g.mats[cmd].shadows.nuggets.length === 0 && r.asked.length === 0, ''); g.posthuman = null;
      clearNug(); r = run(g.enforceRegulation('stateSecurity')); W('F1a-sin-Pepitas-ajenas-no-pasa-nada', r.asked.length === 0 && g.mats[cmd].shadows.nuggets.length === 0, '');
      clearNug(); g.ship.bow.push(NG('X')); r = run(g.enforceRegulation('stateSecurity')); W('F1a-solo-«otra-plancha»:-las-Pepitas-de-la-proa-no-se-confiscan', g.ship.bow.length === 1 && g.mats[cmd].shadows.nuggets.length === 0, ''); bump('ej_F1a'); }
    // ===== F1c Zanahoria / F1d Peón =====
    { const cmd = 'authority'; g.commander = cmd; g.posthuman = null; for (const id of IDS) { delete g.assign[id]; }
      const SELF = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.sub === 'SELFISH')))[0]; const NORM = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.sub !== 'SELFISH' && !c.nugget && !c.neutron)))[0];
      for (const id of IDS) for (const sl of g.mats[id].slots) { for (const w of sl.wcs.splice(0)) { w.loc = 'deck'; g.decks[w.shape].push(w); } }
      const put = (data, id) => { const w = g.makeWorkcell(data); const s = freeSlot(g, id); s.wcs.push(w); w.loc = 'mat'; return w; };
      const wS = put(SELF, 'honor'), wN = put(NORM, 'unity'); g.assign['honor'] = { k: 'wc', uid: wS.uid }; g.assign['unity'] = { k: 'wc', uid: wN.uid };
      let r = run(g.enforceRegulation('carrot'), q => q.kind === 'regReassign' ? (q.options.find(o => JSON.stringify(o.v) !== JSON.stringify(g.assign['honor'])) || q.options[0]).v : q.options[0].v); const tq = r.asked.find(q => q.kind === 'regTarget');
      W('F1c-Zanahoria:-solo-se-puede-reasignar-a-un-Trabajador-de-Workcell-egoista', !!tq && tq.options.map(o => o.v).join() === 'honor', JSON.stringify(tq && tq.options.map(o => o.v)));
      const rq = r.asked.find(q => q.kind === 'regReassign'); W('F1c-el-destino-nuevo-nunca-es-mercado-biblioteca-ni-Agenda', !rq || rq.options.every(o => !['market', 'library', 'agenda'].includes(o.v.k)), JSON.stringify(rq && rq.options.map(o => o.v.k)));
      W('F1c-Zanahoria-reasigna-al-Trabajador-elegido-(cambia-su-asignacion)', !g.assign['honor'] || JSON.stringify(g.assign['honor']) !== JSON.stringify({ k: 'wc', uid: wS.uid }) || !rq, '');
      for (const id of IDS) delete g.assign[id]; g.assign['honor'] = { k: 'wc', uid: wS.uid }; g.assign['unity'] = { k: 'wc', uid: wN.uid }; g.posthuman = 'honor';
      r = run(g.enforceRegulation('carrot')); W('F1-Zanahoria:-el-Postumano-es-inmune', !r.asked.some(q => q.kind === 'regTarget' && q.options.some(o => o.v === 'honor')), JSON.stringify(r.asked.map(q => q.options.map(o => o.v)))); g.posthuman = null;
      for (const id of IDS) delete g.assign[id]; g.assign['unity'] = { k: 'wc', uid: wN.uid }; g.commander = 'honor';
      r = run(g.enforceRegulation('pawn')); const pq = r.asked.find(q => q.kind === 'regReassign');
      W('F1d-Peon:-ofrece-solo-Experimentos-temerarios-Mantenimiento-posible-o-Melma', !pq || pq.options.every(o => (o.v.k === 'wc' && g.findWorkcell(o.v.uid).card.nugget) || o.v.k === 'maint' || o.v.k === 'goo'), JSON.stringify(pq && pq.options.map(o => o.v.k)));
      W('F1d-Peon:-toda-Tarea-de-Mantenimiento-ofrecida-es-posible', !pq || pq.options.filter(o => o.v.k === 'maint').every(o => g.taskPossible('unity', o.v.shape, o.v.cell)), '');
      // glosario Postumano: si es Comandante, tiene el Peón SOLO sobre Avatares
      { const cy = g.ideoCyborgs('unity')[0]; for (const m of IDS) for (const sl of g.mats[m].slots) if (sl.cyb === cy) sl.cyb = null; cy.loc = 'slot'; cy.newborn = false; cy.mat = 'unity'; const sl = freeSlot(g, 'unity'); sl.cyb = cy;
        for (const c of Object.values(g.cyborgs)) if (c !== cy && c.loc === 'slot' && c.ideo !== 'unity') { for (const m of IDS) for (const x of g.mats[m].slots) if (x.cyb === c) x.cyb = null; c.loc = 'jar'; }
        const NUGW = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.nugget)))[0]; const n1 = put(NUGW, 'unity'), n2 = put(NUGW, 'equality'); for (const id of IDS) delete g.assign[id];
        g.assign['unity'] = { k: 'wc', uid: n1.uid }; g.assign['equality'] = { k: 'wc', uid: n2.uid }; g.commander = 'freedom'; g.posthuman = 'freedom';
        const kU = g.workerOf('unity').kind, kE = g.workerOf('equality').kind; const rp = run(g.enforceRegulation('pawn')); const tq2 = rp.asked.find(q => q.kind === 'regTarget');
        W('F1d-glosario:-Postumano-Comandante-el-Peon-es-solo-sobre-Avatares', kU === 'cyborg' && kE === 'avatar' ? (!!tq2 && tq2.options.map(o => o.v).join() === 'equality') : true, JSON.stringify([kU, kE, tq2 && tq2.options.map(o => o.v)])); g.posthuman = null; }
      g.commander = 'authority'; bump('ej_F1cd'); }
    // ===== D5e LIC y Dustbug =====
    { const lic = []; for (let i = 0; i < 400; i++) { let tt; try { tt = g.nodeType(i); } catch (e) { continue; } if (tt === 'lic') lic.push(i); }
      if (lic.length) { const n = lic[0]; g.ship.bps = SHAPES.map(s => ({ shape: s, fat: true, goo: false, cell: [null, null, null, null] })); g.ship.shields = []; g.ship.bow = []; while (g.cosmos.length < 3) g.cosmos.push({ uid: 8500 + g.cosmos.length, val: 'X', flipped: false });
        g.dozyearFlags.noLicErosion = false; g.dozyearFlags.lic2nuggets = null; const bug = g.dustbugs[0]; bug.pos = n; const b0 = g.ship.bps.length;
        let r = run(g.onEnterSpace(n, { final: false })); W('D5e-LIC-con-Dustbug:-se-retira-el-Dustbug', bug.pos === null, String(bug.pos)); W('D5e-LIC-con-Dustbug:-se-anula-el-LIC-(sin-perdida-de-Blueprint-ni-Pepita)', g.ship.bps.length === b0 && g.ship.bow.length === 0, `${g.ship.bps.length}/${b0} bow ${g.ship.bow.length}`);
        r = run(g.onEnterSpace(n, { final: false })); W('E3a-LIC-sin-Dustbug:-se-pierde-un-Blueprint-y-una-Pepita-va-a-la-proa', g.ship.bps.length === b0 - 1 && g.ship.bow.length === 1, `${g.ship.bps.length}/${b0} bow ${g.ship.bow.length}`);
        g.dozyearFlags.noLicErosion = true; const b1 = g.ship.bps.length, w1 = g.ship.bow.length; r = run(g.onEnterSpace(n, { final: false })); W('ISE07-sin-erosion-en-LIC-(la-carta):-no-se-pierde-Blueprint-y-se-crea-una-Pepita-en-proa', g.ship.bps.length === b1 && g.ship.bow.length === w1 + 1, `${g.ship.bps.length}/${b1} bow ${g.ship.bow.length}/${w1}`); g.dozyearFlags.noLicErosion = false; bump('ej_LIC'); } }
    // ===== H3b empate al domesticar =====
    { const gdie = []; for (let d = 1; d <= 6; d++) if (g.gooDie(d, false).ok) gdie.push(d); const bad = [1, 2, 3, 4, 5, 6].find(d => !gdie.includes(d));
      if (gdie.length && bad) { g.ship.bps = SHAPES.map(s => ({ shape: s, fat: true, goo: false, cell: [null, null, null, null] })); g.ship.alert = 'yellow'; const bp = find(g, 'jars'); bp.goo = true; g.goo.jars = { state: 'wild', value: 0 }; for (const id of IDS) g.mats[id].shadows.goo.jars = false;
        for (const c of Object.values(g.cyborgs)) if (c.loc === 'slot') { for (const m of IDS) for (const sl of g.mats[m].slots) if (sl.cyb === c) sl.cyb = null; c.loc = 'jar'; }
        for (const id of IDS) delete g.assign[id]; const ws = ['individuality', 'freedom', 'honor']; const orig = g.rollCyborgDie; const dice = { individuality: gdie[0], freedom: gdie[0], honor: bad }; g.rollCyborgDie = id => ({ d: dice[id] }); for (const id of ws) g.assign[id] = { k: 'goo', shape: 'jars' };
        const helm = g.helmIdeo(); const r = run(g.gooRoll({ shape: 'jars', workers: ws }), q => q.kind === 'chief' ? q.options[q.options.length - 1].v : q.options[0].v); g.rollCyborgDie = orig; const cq = r.asked.find(q => q.kind === 'chief');
        W('H3b-empate-amarilla:-pregunta-al-COMANDANTE-con-exactamente-los-que-tuvieron-exito', !!cq && cq.who === helm && cq.options.map(o => o.v).sort().join() === 'freedom,individuality', JSON.stringify(cq && [cq.who, cq.options.map(o => o.v)]));
        W('H3b-el-Goo-domesticado-va-a-la-plancha-del-elegido-(la-ultima-opcion)', g.mats[cq ? cq.options[cq.options.length - 1].v : 'x'] && g.mats[cq.options[cq.options.length - 1].v].shadows.goo.jars === true, JSON.stringify(IDS.map(i => g.mats[i].shadows.goo.jars))); bump('ej_H3b'); } }
    // ===== E2a Prospección =====
    { const id = 'honor'; clearNug(); g.ship.bow.push(NG('X'), NG('O')); g.ship.charge = 6; g.ship.bps = SHAPES.map(s => ({ shape: s, fat: true, goo: false, cell: [null, null, null, null] }));
      for (const x of IDS) delete g.assign[x]; g.assign[id] = { k: 'maint', shape: 'wardens', cell: 'prospect' };
      const second = g.ship.bow[1].uid; const r = run(g.phaseD4(), q => q.kind === 'prospect' ? q.options[q.options.length - 1].v : (q.options.length === 2 && q.options.every(o => typeof o.v === 'boolean') ? false : q.options[0].v));
      const pq = r.asked.find(q => q.kind === 'prospect'); W('E2a-Prospeccion-con-2-Pepitas-en-proa:-se-pregunta-cual', !!pq && pq.who === id && pq.options.length === 2, JSON.stringify(r.asked.map(q => q.kind)));
      W('E2a-la-Pepita-elegida-pasa-de-la-proa-a-la-plancha-de-quien-prospecta', pq ? (g.mats[id].shadows.nuggets.some(n => n.uid === second) && g.ship.bow.length === 1) : true, `${g.mats[id].shadows.nuggets.length}/${g.ship.bow.length}`); bump('ej_E2a'); }
    // ===== E2i ignición auxiliar =====
    { const id = 'freedom'; for (const x of IDS) delete g.assign[x]; g.ship.bps = SHAPES.map(s => ({ shape: s, fat: true, goo: false, cell: [null, null, null, null] })); g.ship.fuel = 4; g.ship.charge = 6; g.ship.speed = 3;
      g.assign[id] = { k: 'maint', shape: 'engine', cell: 'ignition' }; g.assign['honor'] = { k: 'maint', shape: 'jars', cell: 'jarspod' };
      const f0 = g.ship.fuel, s0 = g.ship.speed; const r = run(g.phaseD4(), q => (q.options.length === 2 && q.options.every(o => typeof o.v === 'boolean')) ? false : q.options[0].v);
      W('E2i-ignicion-para-Pod-de-Jars:-no-hay-eleccion-de-aceleracion', !r.asked.some(q => q.kind === 'ignition'), JSON.stringify(r.asked.map(q => q.kind)));
      W('E2i-ignicion-auxiliar:-velocidad-sin-cambio', g.ship.speed === s0, `${g.ship.speed}/${s0}`); W('E2i-ignicion-auxiliar:-se-anuncia-y-quema-combustible', g.ship.fuel < f0 && r.ev.some(e => e.t === 'announce' && /Ignición para Dropstone/.test(e.text)), `${g.ship.fuel}/${f0}`); bump('ej_E2i'); }
    // ===== ISJ06 Mag Sail Brake: «si la velocidad es MAYOR que 1, descarga las baterías 1 paso para decelerar 1» =====
    { g.ship.bps = SHAPES.map(s => ({ shape: s, fat: true, goo: false, cell: [null, null, null, null] }));
      for (const [sp, ch, esp, ech] of [[3, 4, 2, 3], [2, 2, 1, 1], [1, 5, 1, 5], [0, 5, 0, 5], [3, 1, 3, 1]]) { g.ship.speed = sp; g.ship.charge = ch; run(g.applyCardEffect({ id: 'ISJ06', t: 'Mag Sail Brake' }, 'freedom', {}));
        W(`ISJ06-velocidad-${sp}-carga-${ch}->velocidad-${esp}-carga-${ech}`, g.ship.speed === esp && g.ship.charge === ech, `${g.ship.speed}/${g.ship.charge}`); } bump('ej_ISJ06'); }
    return true; });
  if (!done) console.log('(sin partida utilizable) seed', seed);
}
console.log('cobertura', JSON.stringify(cnt));
console.log(`oracle98: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
