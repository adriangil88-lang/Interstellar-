// ORÁCULO 105 de Interstellar — quinta tanda sobre los supervivientes de los barridos de mutación. Modelo independiente desde rules.txt y los textos de las cartas:
//  [G1b/G1d/B3] Investigar del mercado: estrés creativo = fila (0 si lo hace un Avatar o Brokkr con sabiduría); Bibliotecario: la carta va al fondo de su mazo; Agenda del Comandante: se juega como una investigación, sin Estrés; si no hay hueco, se conserva.
//  [Che] «puede mover esa carta a un hueco vacío»; [Eris] «Assigning her to a task may assign any number of Avatars (any color) to that task»: solo Avatares de otras ideologías que estén libres o de bibliotecarios.
//  [ISL04 Deepfake] Roba un Medallón de otro jugador (no Guardián, Panspermia ni naves-semilla) y puede voltear UNA ficha de estado (aprendizaje o final).
//  [ISL07/ISJ08] Pod con motor encendido: si el motor no está ignitado el Pod no puede lanzarse. [ISW06] mover una Workcell a una ranura propia libre.
//  [ISA01..05, I5a/I5b] Agendas de habitabilidad del Dozyear: enanas blancas (phoenix), llamarada, discos de escombros, enanas marrones (carbon), mundos acuáticos (≥3 gotas); no afectan a otros sistemas.
// LÍMITES: la habitabilidad se prueba con sistemas/aire/hidratación simulados; el resto de límites de los oráculos 99–104 siguen en RULESAUDIT.md.
// Uso: node audit/oracle105.js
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
for (let t = 0; t < 6; t++) { const seed = 22000 + t * 83, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    const cardOf = id => [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.id === id)))[0];
    // ===== investigar: estrés creativo, bibliotecario, agenda =====
    { const id = 'freedom'; const sv = { prc: g.placeResearchedCard, wa: g.wisdomActive, as: Object.assign({}, g.assign), st: g.mats[id].stress, rt: g.researchedThisDozyear, ca: g.commanderAgenda };
      g.placeResearchedCard = function* () { return { mat: id, slot: 0 }; }; g.wisdomActive = () => false;
      const mkt = (row, w, av) => { const sh = SHAPES.find(s => g.market[s] && g.market[s][row]); if (!sh) return null; g.mats[id].stress = 0; g.researchedThisDozyear = 0; const c0 = g.market[sh][row]; run(g.applyAssignment(id, { k: 'market', shape: sh, row, avatar: !!av }, w)); return { st: g.mats[id].stress, n: g.researchedThisDozyear, card: c0, sh, row }; };
      for (const row of [0, 1, 2]) { const r = mkt(row, { kind: 'cyborg', cyb: { id: 'x' } }); if (r) { W(`G1b-fila-${row}:-estres-creativo-=-${row}`, r.st === row, String(r.st)); W(`G1b-fila-${row}:-cuenta-una-investigacion`, r.n === 1, ''); W(`G1b-fila-${row}:-asignacion-hecha`, g.assign[id] && g.assign[id].done === true, ''); } }
      { const r = mkt(2, { kind: 'avatar' }, true); if (r) W('G1b-Computronium:-el-Avatar-investiga-sin-estres-creativo', r.st === 0, String(r.st)); }
      g.wisdomActive = x => x === 'brokkr'; { const r = mkt(2, { kind: 'cyborg', cyb: { id: 'brokkr' } }); if (r) W('Brokkr-con-sabiduria:-sin-estres-creativo', r.st === 0, String(r.st)); const r2 = mkt(2, { kind: 'cyborg', cyb: { id: 'otro' } }); if (r2) W('Brokkr-con-sabiduria:-otro-Cyborg-si-sufre-estres', r2.st === 2, String(r2.st)); } g.wisdomActive = () => false;
      // sin hueco: se devuelve la carta al mercado
      g.placeResearchedCard = function* () { return false; }; { const sh = SHAPES.find(s => g.market[s] && g.market[s][1]); if (sh) { const c0 = g.market[sh][1]; g.mats[id].stress = 0; run(g.applyAssignment(id, { k: 'market', shape: sh, row: 1 }, { kind: 'cyborg', cyb: { id: 'x' } })); W('G1d-sin-hueco:-la-carta-vuelve-al-mercado-y-no-hay-estres', g.market[sh][1] === c0 && g.mats[id].stress === 0, ''); } }
      // bibliotecario
      { const sh = SHAPES.find(s => g.market[s] && g.market[s][0]); if (sh) { const c0 = g.market[sh][0]; const n0 = g.decks[sh].length; run(g.applyAssignment(id, { k: 'library', shape: sh, row: 0 }, { kind: 'cyborg', cyb: { id: 'x' } })); W('G2-Bibliotecario:-la-carta-va-al-fondo-del-mazo', g.decks[sh].length === n0 + 1 && g.decks[sh][g.decks[sh].length - 1] === c0 && c0.loc === 'deck', ''); W('G2-Bibliotecario:-queda-asignado-como-biblioteca', g.assign[id].k === 'library', ''); } }
      // agenda
      const ag = { uid: 99100, t: 'agenda prueba', sub: 'AGENDA' }; g.commanderAgenda = ag; g.placeResearchedCard = function* () { return false; }; run(g.applyAssignment(id, { k: 'agenda' }, { kind: 'cyborg', cyb: { id: 'x' } })); W('C2f-Agenda-sin-hueco:-se-conserva', g.commanderAgenda === ag, '');
      g.placeResearchedCard = function* () { return { mat: id, slot: 0 }; }; g.mats[id].stress = 0; run(g.applyAssignment(id, { k: 'agenda' }, { kind: 'cyborg', cyb: { id: 'x' } })); W('C2f-Agenda-jugada:-ya-no-es-del-Comandante-y-no-causa-Estres', g.commanderAgenda === null && g.mats[id].stress === 0 && g.assign[id].done === true, '');
      g.placeResearchedCard = sv.prc; g.wisdomActive = sv.wa; for (const k of Object.keys(g.assign)) delete g.assign[k]; Object.assign(g.assign, sv.as); g.mats[id].stress = sv.st; g.researchedThisDozyear = sv.rt; g.commanderAgenda = sv.ca; bump('ej_inv'); }
    // ===== Che y Eris =====
    { const id = 'freedom'; const sv = { wa: g.wisdomActive, as: Object.assign({}, g.assign), wo: g.workerOf, fw: g.findWorkcell };
      const NORM = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.sub !== 'SELFISH' && !c.nugget && !c.neutron && !c.risky)));
      for (const m of IDS) for (const sl of g.mats[m].slots) { for (const w of sl.wcs.splice(0)) { w.loc = 'deck'; g.decks[w.shape].push(w); } }
      const wc = g.makeWorkcell(NORM[0]); const sl0 = g.mats[id].slots.indexOf(freeSlot(g, id)); g.placeWorkcell(wc, id, sl0);
      const others = IDS.filter(i => i !== id); const kinds = {}; others.forEach((o, k) => kinds[o] = k === 0 ? 'avatar' : k === 1 ? 'avatar' : k === 2 ? 'avatar' : 'cyborg');
      g.workerOf = o => o === id ? { kind: 'cyborg', cyb: { id: 'eris' } } : (kinds[o] === 'avatar' ? { kind: 'avatar' } : { kind: 'cyborg', cyb: { id: 'z' } });
      for (const k of Object.keys(g.assign)) delete g.assign[k]; g.assign[others[1]] = { k: 'wc', uid: 12345 }; g.assign[others[2]] = { k: 'library' };
      g.wisdomActive = x => x === 'eris'; const yesAll = q => q.kind === 'erisAvatar' ? true : q.options[0].v;
      const r = run(g.applyAssignment(id, { k: 'wc', uid: wc.uid }, { kind: 'cyborg', cyb: { id: 'eris' } }), yesAll);
      const offered = r.asked.filter(q => q.kind === 'erisAvatar').length; W('Eris-ofrece-solo-Avatares-libres-o-bibliotecarios-(2-de-las-otras-5)', offered === 2, String(offered));
      W('Eris-el-Avatar-libre-se-asigna-a-la-Workcell', g.assign[others[0]] && g.assign[others[0]].k === 'wc' && g.assign[others[0]].uid === wc.uid, JSON.stringify(g.assign[others[0]]));
      W('Eris-el-bibliotecario-se-reutiliza', g.assign[others[2]] && g.assign[others[2]].k === 'wc' && g.assign[others[2]].uid === wc.uid, JSON.stringify(g.assign[others[2]]));
      W('Eris-un-Avatar-ya-ocupado-en-otra-Workcell-no-se-toca', g.assign[others[1]].uid === 12345, '');
      W('Eris-un-Cyborg-no-se-ofrece', !g.assign[others[3]] || g.assign[others[3]].uid !== wc.uid, '');
      for (const k of Object.keys(g.assign)) delete g.assign[k]; g.wisdomActive = () => false; const r0 = run(g.applyAssignment(id, { k: 'wc', uid: wc.uid }, { kind: 'cyborg', cyb: { id: 'eris' } }), yesAll); W('Eris-sin-sabiduria-activa-no-hay-Avatares-extra', r0.asked.filter(q => q.kind === 'erisAvatar').length === 0, '');
      // Che
      g.workerOf = () => ({ kind: 'cyborg', cyb: { id: 'che' } }); for (const k of Object.keys(g.assign)) delete g.assign[k]; g.wisdomActive = x => x === 'che';
      const dest = IDS.flatMap(m => g.mats[m].slots.map((s, i) => ({ m, i, s }))).find(x => !x.s.busted && !x.s.cyb && x.s.wcs.length < 2 && !(x.m === id && x.i === sl0));
      if (dest) { const rc = run(g.applyAssignment(id, { k: 'wc', uid: wc.uid }, { kind: 'cyborg', cyb: { id: 'che' } }), q => q.kind === 'cheMove' ? { mat: dest.m, slot: dest.i } : q.options[0].v);
        const q = rc.asked.find(x => x.kind === 'cheMove'); W('Che-ofrece-solo-huecos-vacios-distintos-del-actual', !!q && q.options.filter(o => o.v).every(o => { const s = g.mats[o.v.mat].slots[o.v.slot]; return !s.busted && !s.cyb && s.wcs.length < 2 && !(o.v.mat === id && o.v.slot === sl0); }), '');
        W('Che-mueve-la-carta-al-hueco-elegido', g.mats[dest.m].slots[dest.i].wcs.includes(wc) && !g.mats[id].slots[sl0].wcs.includes(wc), ''); }
      g.wisdomActive = sv.wa; g.workerOf = sv.wo; for (const k of Object.keys(g.assign)) delete g.assign[k]; Object.assign(g.assign, sv.as); bump('ej_eris'); }
    // ===== ISL04 Deepfake =====
    { const CARD = cardOf('ISL04'); const sv = { med: g.medallions, lr: g.learning, eg: g.endgame }; const ch = 'freedom';
      g.medallions = { founder: 'honor', guardian: 'unity', panspermia: 'unity', seedship_a: 'equality' }; g.learning = 'blueeye'; g.endgame = 'coop';
      let r = run(g.applyCardEffect(CARD, ch, {}), q => q.kind === 'medallion' ? 'founder' : q.kind === 'flipChit' ? 'learning' : q.options[0].v); const q = r.asked.find(x => x.kind === 'medallion');
      W('ISL04-no-se-pueden-robar-Guardian,-Panspermia-ni-naves-semilla', !!q && q.options.map(o => o.v).sort().join() === 'founder', JSON.stringify(q && q.options.map(o => o.v)));
      W('ISL04-roba-el-Medallon-elegido', g.medallions.founder === ch, JSON.stringify(g.medallions)); W('ISL04-voltea-la-ficha-de-aprendizaje-(blueeye→redeye)', g.learning === 'redeye' && g.endgame === 'coop', `${g.learning} ${g.endgame}`);
      g.learning = 'redeye'; g.endgame = 'coop'; r = run(g.applyCardEffect(CARD, ch, {}), q2 => q2.kind === 'flipChit' ? 'endgame' : q2.options[0].v); W('ISL04-voltea-el-final-(coop→king)-y-solo-una-ficha', g.endgame === 'king' && g.learning === 'redeye', `${g.learning} ${g.endgame}`);
      g.learning = 'redeye'; g.endgame = 'king'; r = run(g.applyCardEffect(CARD, ch, {}), q2 => q2.kind === 'flipChit' ? 'learning' : q2.options[0].v); W('ISL04-aprendizaje-(redeye→blueeye)', g.learning === 'blueeye' && g.endgame === 'king', `${g.learning} ${g.endgame}`);
      g.endgame = 'king'; r = run(g.applyCardEffect(CARD, ch, {}), q2 => q2.kind === 'flipChit' ? 'endgame' : q2.options[0].v); W('ISL04-final-(king→coop)', g.endgame === 'coop', g.endgame);
      g.medallions = { founder: 'honor', paleBlueDot: 'unity', champion: ch }; g.learning = 'blueeye'; r = run(g.applyCardEffect(CARD, ch, {})); { const q3 = r.asked.find(x => x.kind === 'medallion'); W('ISL04-no-se-puede-robar-un-Medallon-de-una-clase-que-ya-tienes', !!q3 && q3.options.map(o => o.v).sort().join() === 'paleBlueDot', JSON.stringify(q3 && q3.options.map(o => o.v))); }
      g.medallions = {}; r = run(g.applyCardEffect(CARD, ch, {})); W('ISL04-sin-medallones-ajenos:-no-pregunta-por-robar', !r.asked.some(x => x.kind === 'medallion'), '');
      g.medallions = sv.med; g.learning = sv.lr; g.endgame = sv.eg; bump('ej_ISL04'); }
    // ===== Pod con motor encendido =====
    { const sv = { ign: g.ship.ignitedNow, sa: g.starsAhead }; let called = 0; g.starsAhead = () => { called++; return []; };
      for (const id of ['ISL07', 'ISJ08']) { const CARD = cardOf(id); if (!CARD) continue; g.ship.ignitedNow = false; called = 0; const r = run(g.applyCardEffect(CARD, 'unity', {})); W(`${id}-motor-apagado:-el-Pod-no-puede-lanzarse`, called === 0 && r.ev.some(e => e.t === 'announce' && /no está ignitado/.test(e.text)), ''); g.ship.ignitedNow = true; called = 0; run(g.applyCardEffect(CARD, 'unity', {})); W(`${id}-motor-encendido:-el-Pod-sigue-adelante`, called === 1, String(called)); }
      g.ship.ignitedNow = sv.ign; g.starsAhead = sv.sa; bump('ej_pod'); }
    // ===== ISW06 =====
    { const CARD = cardOf('ISW06'); const ch = 'authority'; const NORM = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.sub !== 'SELFISH' && !c.nugget && !c.neutron && !c.risky)));
      for (const m of IDS) for (const sl of g.mats[m].slots) { for (const w of sl.wcs.splice(0)) { w.loc = 'deck'; g.decks[w.shape].push(w); } }
      const w = g.makeWorkcell(NORM[0]); g.placeWorkcell(w, 'honor', g.mats.honor.slots.indexOf(freeSlot(g, 'honor'))); const freeI = g.mats[ch].slots.indexOf(freeSlot(g, ch));
      const r = run(g.applyCardEffect(CARD, ch, {}), q => q.kind === 'moveWc' ? w : q.kind === 'moveWcDest' ? freeI : q.options[0].v); const qd = r.asked.find(x => x.kind === 'moveWcDest');
      W('ISW06-solo-se-ofrecen-ranuras-propias-libres', !!qd && qd.options.every(o => { const s = g.mats[ch].slots[o.v]; return !s.busted && !s.cyb && s.wcs.length < 2; }), ''); W('ISW06-la-Workcell-ajena-pasa-a-tu-plancha', g.mats[ch].slots[freeI].wcs.includes(w) && w.mat === ch, String(w.mat)); bump('ej_ISW06'); }
    // ===== ISA habitabilidad =====
    { const sv = { ex: g.explored, so: g.systemOf, hy: g.hydration, ao: g.airOf, rs: g.rightStuff, fl: g.dozyearFlags }; const star = 5; let haz = 'none', hyd = 1, air = { kind: 'living' };
      g.systemOf = () => ({ hazard: haz }); g.hydration = () => hyd; g.airOf = () => air; g.rightStuff = () => ({ goo: 0, nug: 0 });
      const world = (type, icon, party) => { g.explored = { [star]: { slots: [{ worlds: [[type, 'w']], water: { icon } }] } }; return g.worldInfo(star, 0, 0, party); };
      const hab = (flag, type, o) => { o = o || {}; g.dozyearFlags = { habit: flag }; haz = o.haz || 'none'; hyd = o.h == null ? 1 : o.h; air = o.air || { kind: 'living' }; const r = world(type || 'gold', o.icon || 'gas', o.party); return r.habitable; };
      W('I5a-sin-agenda:-desierto-(hidratacion-1)-no-es-habitable', hab(null) === false, '');
      W('I5a-hidratacion-2-con-aire-vivo:-habitable', hab(null, 'gold', { h: 2 }) === true, '');
      W('ISA02-llamarada:-Goldilocks-alrededor-de-estrella-de-llamarada-habitable', hab('flare', 'gold', { haz: 'flare' }) === true, ''); W('ISA02-llamarada:-no-afecta-a-un-sistema-de-escombros', hab('flare', 'gold', { haz: 'debris' }) === false, ''); W('ISA02-llamarada:-no-afecta-a-un-sistema-sin-peligro', hab('flare', 'gold', { haz: 'none' }) === false, '');
      W('ISA03-escombros:-Goldilocks-en-disco-de-escombros-habitable', hab('debris', 'gold', { haz: 'debris' }) === true, ''); W('ISA03-escombros:-no-afecta-a-llamarada', hab('debris', 'gold', { haz: 'flare' }) === false, '');
      const rich = { kind: 'goo', need: { goo: 5, nug: 5 } };
      W('ISA05-mundo-acuatico:-3-gotas-habitable-aunque-falte-lo-necesario', hab('waterworld', 'gold', { h: 3, air: rich }) === true, ''); W('ISA05-mundo-acuatico:-2-gotas-no-basta-si-falta-lo-necesario', hab('waterworld', 'gold', { h: 2, air: rich }) === false, '');
      W('I5b-sin-agenda:-3-gotas-pero-falta-lo-necesario-no-habitable', hab(null, 'gold', { h: 3, air: rich }) === false, '');
      W('ISA01-Phoenix:-Troglodita-en-enana-blanca-existente-habitable-sin-Postumano', hab('phoenix', 'phoenix', { icon: 'white' }) === true, ''); W('ISA01-Phoenix:-no-habilita-si-el-icono-no-coincide', hab('phoenix', 'phoenix', { icon: 'gas' }) === false, ''); W('ISA01-Phoenix:-no-habilita-otro-tipo-de-mundo', hab('phoenix', 'carbon', { icon: 'brown' }) === false, '');
      W('ISA04-Carbon:-Troglodita-en-enana-marron-habitable', hab('carbon', 'carbon', { icon: 'brown' }) === true, ''); W('ISA04-Carbon:-no-habilita-Phoenix', hab('carbon', 'phoenix', { icon: 'white' }) === false, '');
      W('I6a-Troglodita-sin-agenda-y-sin-Postumano:-no-habitable', hab(null, 'phoenix', { icon: 'white' }) === false, ''); W('I6a-Troglodita-con-Postumano:-habitable', hab(null, 'phoenix', { icon: 'white', party: true }) === true, ''); W('I6a-Troglodita-con-icono-que-no-coincide:-no-existe', hab(null, 'phoenix', { icon: 'gas', party: true }) === false, '');
      W('ISA02-llamarada:-Troglodita-existente-en-estrella-de-llamarada-habitable', hab('flare', 'phoenix', { icon: 'white', haz: 'flare' }) === true, ''); W('ISA03-escombros:-Troglodita-existente-en-escombros-habitable', hab('debris', 'carbon', { icon: 'brown', haz: 'debris' }) === true, ''); W('ISA02-llamarada:-Troglodita-inexistente-no-habilita', hab('flare', 'phoenix', { icon: 'gas', haz: 'flare' }) === false, '');
      g.explored = sv.ex; g.systemOf = sv.so; g.hydration = sv.hy; g.airOf = sv.ao; g.rightStuff = sv.rs; g.dozyearFlags = sv.fl; bump('ej_ISA'); }
    return true; });
  if (!done) console.log('(sin partida utilizable) seed', seed);
}
console.log('cobertura', JSON.stringify(cnt));
console.log(`oracle105: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
