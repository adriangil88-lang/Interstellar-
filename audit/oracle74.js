// ORÁCULO 74 de Interstellar — E4 PÉRDIDA/EXPULSIÓN de Blueprints y Escudos, EROSIÓN (E3), Rescate del Comandante (E4c), ranuras rotas (E4d, B6e) y Medallones Salvatore (B12c).
// Modelo propio desde el reglamento (E4, B4, B6, H4a, glosario «Loss»):
//  E4a: el proyecto perdido se descarta con lo que lleve encima (los Trabajadores en sus celdas de Mantenimiento mueren) y los huecos se cierran hacia popa. Un proyecto perdido por erosión/rayo/LIC se SUSTITUYE por un Nugget del Cosmos a proa (si queda).
//  E4b: el Mercado de esa forma se descarta entero y ese mazo sale del juego. E4c: se eliminan TODAS las Workcells/Agendas de esa forma en cualquier plancha; sus Trabajadores (Cyborgs) mueren (descarte involuntario).
//  Glosario «Loss»: Ricettacoli (Jars) perdido: rompe la ranura IZQUIERDA de cada plancha y mata todos los Cyborgs/embriones en Jars; Soporte vital perdido: rompe la ranura CENTRAL de cada plancha; Motor perdido: se pierde todo el carburante.
//  Escudo perdido: no se descarta, se coloca en su plancha rompiendo la ranura DERECHA (B6e) y matando a los Trabajadores de sus celdas. Si fue erosionado: Medallón Salvatore (B12c): «Guardián» al PRIMero cuyo Escudo se erosiona, «Perro guardián» al ÚLTIMO.
//  E4c/E4d Rescate del Comandante: si el proyecto se pierde por erosión de ESCUDO o por EXPULSIÓN, el Comandante puede salvar al Cyborg de la ranura rota moviéndolo a otra ranura de la misma plancha (si está ocupada por Workcells se descartan).
//  Ranura rota: mueren los Cyborgs y se descartan las Workcells que contenga. Cada Ideología solo admite un Medallón por clase (B12): el jugador elige cuál conserva.
//  Erosión (E3): pierde primero el Escudo de más a proa y después el Blueprint de proa; cada pérdida pone un Nugget del Cosmos a proa si no se indicó lo contrario.
// LÍMITES: (1) el rescate solo se ofrece en Escudo y expulsión (causa «jettison»); la erosión de un Blueprint (LIC, rayo, Melma) no rescata; (2) Baterías perdidas ponen la carga a 0 (el reglamento solo dice que se pierde el proyecto; sin Baterías no hay descarga posible);
//  (3) el Medallón Fundador y los Fundadores muertos se cubren en el oráculo 71 (aquí desactivados); (4) los Nuggets ya a proa mantienen su orden relativo: solo se comprueba su número; (5) el orden de las Workcells devueltas al fondo de un mazo es indiferente (se compara el conjunto);
//  (6) el modelo toma como Trabajador de una Ideología al primer Cyborg suyo despierto en una ranura (glosario Worker); (7) el Rescate no se ofrece si no hay ranura de destino (libre u ocupada solo por Workcells).
// Uso: node audit/oracle74.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 1500;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 7474; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const SHP = ['engine', 'batteries', 'jars', 'life', 'wardens'];
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const drive = (it, answer) => { let r = it.next(), n = 0; const asked = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); v._c = answer(v); r = it.next(v._c); } else r = it.next(); } return { asked, ret: r.value }; };
const newG = seed => { const np = [2, 3, 6][seed % 3]; return new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); };
const CLASS = { guardian: 'savior', watchdog: 'savior', champion: 'hero', founder: 'hero', panspermia: 'scientist', madScientist: 'scientist' };
// ---------- construcción de un estado aleatorio ----------
function setup(g, o) {
  g.medallionBlocked = true; g.commanderCyb = null; g.medallions = {}; const cmdr = pick(IDS); g.helmIdeo = () => cmdr;
  g.ship.bps = SHP.filter(s => rnd() < 0.8 || (o.keep && s === o.keep)).map(s => ({ shape: s, fat: rnd() < 0.5, goo: rnd() < 0.08 }));
  if (!g.ship.bps.length) g.ship.bps = [{ shape: pick(SHP), fat: true, goo: false }];
  g.goos = g.ship.bps.filter(b => b.goo).map(b => ({ shape: b.shape })); g.ship.shields = IDS.filter(() => rnd() < (o.shieldP || 0.3)).map(c => ({ color: c }));
  g.ship.dryNoticesDone = {}; for (const th of [200, 120, 40]) if (rnd() < 0.2) g.ship.dryNoticesDone[th] = true; g.ship.pendingNotices = ri(0, 2);
  for (const bp of g.ship.bps) g.maintCells(bp); for (const sh of g.ship.shields) g.shieldCells(sh);
  g.ship.fuel = ri(0, 6); g.ship.ignited = rnd() < 0.5; g.ship.charge = ri(1, 6);
  for (const i of IDS) { const s = g.mats[i].slots[2]; const has = g.ship.shields.some(x => x.color === i); s.busted = has ? false : rnd() < 0.8; s.shield = s.busted; if (rnd() < 0.15) { g.mats[i].slots[0].busted = true; } if (rnd() < 0.1) g.mats[i].slots[1].busted = true; }
  // cyborgs
  const used = {}; for (const c of Object.values(g.cyborgs)) { c.loc = 'jar'; c.mat = null; c.slot = null; c.newborn = false; }
  g.soylent = []; for (const c of Object.values(g.cyborgs)) if (rnd() < 0.08) { c.loc = 'dead'; g.soylent.push(c.id); }
  for (const i of IDS) {
    const mine = g.ideoCyborgs(i).filter(c => c.loc === 'jar'); const m = g.mats[i];
    m.slots.forEach((s, idx) => { if (s.busted) return; const t = rnd(); if (t < 0.4 && mine.length) { const c = mine.shift(); c.loc = 'slot'; c.mat = i; c.slot = idx; s.cyb = c; } else if (t < 0.85) { const nn = ri(1, 2); for (let k = 0; k < nn; k++) { const sh = pick(SHP); const src = (rnd() < 0.1 && g.agenda.length) ? g.agenda : g.decks[sh]; const card = src.shift(); if (card) { g.placeWorkcell(card, i, idx); if (rnd() < 0.12) card.tokens = [{ k: 'x' }]; if (rnd() < 0.08) card.radio = pick(IDS); } } } });
    g.ideos[i].radioDome = { where: rnd() < 0.6 ? 'jar' : 'lost' }; const ed = g.earthData[i]; if (ed) { ed.faceup = rnd() < 0.5; ed.lost = false; }
  }
  // asignaciones
  g.assign = {}; const wcs = []; for (const i of IDS) for (const w of g.wcsOnMat(i)) wcs.push(w);
  for (const i of IDS) { if (rnd() < 0.35) continue; const t = rnd(); let a = null;
    if (t < 0.35 && wcs.length) a = { k: 'wc', uid: pick(wcs).uid };
    else if (t < 0.6 && g.ship.shields.length) { const sh = pick(g.ship.shields); a = { k: 'maint', shape: 'shield', color: sh.color, cell: pick(['jettison', 'em']) }; if (sh.cells[a.cell].worker) a = null; }
    else if (t < 0.7 && g.goos.length) a = { k: 'goo', shape: pick(g.goos).shape };
    else { const bp = pick(g.ship.bps); const c = pick(g.maintCells(bp)); if (!c.worker && !(c.id === 'decant' && g.workerOf(i).kind === 'cyborg')) a = { k: 'maint', shape: bp.shape, cell: c.id }; }
    if (a) { g.assign[i] = a; if (a.k === 'maint') g.occupyCell(a, i); } }
  g.cosmos = g.cosmos.slice(0, ri(0, 3)); return cmdr;
}
// ---------- modelo ----------
function snapModel(g) {
  const S = { slots: {}, cy: {}, order: {}, assign: JSON.parse(JSON.stringify(g.assign)), bps: g.ship.bps.map(b => ({ shape: b.shape, fat: b.fat, goo: b.goo })), shields: g.ship.shields.map(s => s.color), cellsW: {}, wcShape: {}, wcTok: {}, wcRadio: {}, deckAdds: [], soy: new Set(g.soylent),
    fuel: g.ship.fuel, ign: g.ship.ignited, charge: g.ship.charge, dome: {}, earth: {}, goo: g.goos.map(x => x.shape), med: Object.assign({}, g.medallions), nug: g.ship.bow.length, cosmos: g.cosmos.length, lost: {}, market: {}, notices: g.ship.pendingNotices, done: Object.assign({}, g.ship.dryNoticesDone), qs: [], ok: true };
  for (const i of IDS) { S.slots[i] = g.mats[i].slots.map(s => ({ b: s.busted, sh: s.shield, cyb: s.cyb ? s.cyb.id : null, wcs: s.wcs.map(w => w.uid) })); for (const s of g.mats[i].slots) for (const w of s.wcs) { S.wcShape[w.uid] = w.shape; S.wcTok[w.uid] = !!(w.radio || (w.tokens && w.tokens.length)); if (w.radio) S.wcRadio[w.uid] = w.radio; } S.dome[i] = g.ideos[i].radioDome.where; const ed = g.earthData[i]; S.earth[i] = ed ? { faceup: ed.faceup, lost: !!ed.lost } : null; S.order[i] = g.ideoCyborgs(i).map(c => c.id); }
  for (const c of Object.values(g.cyborgs)) S.cy[c.id] = { ideo: c.ideo, loc: c.loc, mat: c.mat, slot: c.slot, nb: c.newborn };
  for (const b of g.ship.bps) for (const c of g.maintCells(b)) if (c.worker) S.cellsW['bp:' + b.shape + ':' + c.id] = c.worker;
  return S;
}
const workerCyb = (S, i) => S.order[i].find(id => S.cy[id].loc === 'slot' && !S.cy[id].nb) || null;
const killM = (S, id) => { const c = S.cy[id]; if (c.loc === 'dead') return; if (c.loc === 'slot') { const s = S.slots[c.mat][c.slot]; if (s.cyb === id) s.cyb = null; } if (S.assign[c.ideo] && workerCyb(S, c.ideo) === id) delete S.assign[c.ideo]; c.loc = 'dead'; c.mat = null; c.slot = null; S.soy.add(id); };
const killWM = (S, pred) => { for (const i of IDS) { const a = S.assign[i]; if (!a || !pred(a)) continue; const w = workerCyb(S, i); delete S.assign[i]; if (w) killM(S, w); } };
const discardM = (S, uid, vol) => { if (vol) { for (const i of IDS) if (S.assign[i] && S.assign[i].k === 'wc' && S.assign[i].uid === uid) delete S.assign[i]; } else killWM(S, a => a.k === 'wc' && a.uid === uid); if (S.wcRadio[uid]) { S.dome[S.wcRadio[uid]] = 'jar'; delete S.wcRadio[uid]; } for (const i of IDS) for (const s of S.slots[i]) s.wcs = s.wcs.filter(u => u !== uid); S.deckAdds.push(uid); };
function bustM(S, asks, mat, idx, rescue, shield) {
  const s = S.slots[mat][idx]; if (s.b) { if (shield) s.sh = true; return; }
  let rescued = false;
  if (s.cyb && rescue) {
    const sl = S.slots[mat]; const free = [], trash = [];
    sl.forEach((x, j) => { if (j === idx || x.b || x.cyb) return; if (x.wcs.length === 0) free.push(j); else if (x.wcs.every(u => !S.wcTok[u])) trash.push(j); });
    if (free.length || trash.length) {
      const exp = [null].concat(free.map(j => ({ to: j })), trash.map(j => ({ to: j, trash: true }))).map(v => JSON.stringify(v)).sort(); const q = asks.shift();
      if (!q || q.kind !== 'rescue' || q.who !== S.cmdr || JSON.stringify(q.options.map(o => JSON.stringify(o.v)).sort()) !== JSON.stringify(exp)) { S.ok = false; S.why = 'rescue ' + JSON.stringify(q && q.options.map(o => o.v)) + ' vs ' + exp; return; }
      S.qs.push('rescue'); const r = q._c; if (r) { if (r.trash) for (const u of sl[r.to].wcs.slice()) discardM(S, u, true); const cid = s.cyb; s.cyb = null; sl[r.to].cyb = cid; S.cy[cid].slot = r.to; rescued = true; }
    } else if (asks.length && asks[0].kind === 'rescue' && false) { }
  }
  if (s.cyb && !rescued) { killM(S, s.cyb); s.cyb = null; }
  for (const u of s.wcs.slice()) discardM(S, u);
  s.b = true; if (shield) s.sh = true;
}
function awardM(S, asks, kind, ideo) {
  if (S.med[kind] === ideo) return; const cls = CLASS[kind]; const dup = Object.keys(S.med).find(k => k !== kind && S.med[k] === ideo && CLASS[k] === cls);
  if (!dup) { S.med[kind] = ideo; return; }
  const q = asks.shift(); if (!q || q.kind !== 'medalKeep' || q.who !== ideo) { S.ok = false; S.why = 'medalKeep ' + (q && q.kind); return; } S.qs.push('medalKeep');
  if (q._c === 'old') return; delete S.med[dup]; S.med[kind] = ideo;
}
function loseBpM(S, asks, shape, cause) {
  const bi = S.bps.findIndex(b => b.shape === shape); if (bi < 0) return; const bp = S.bps[bi]; const rescue = cause === 'jettison';
  killWM(S, a => (a.k === 'maint' && a.shape === shape) || (a.k === 'goo' && a.shape === shape));
  S.bps.splice(bi, 1); if (bp.goo) S.goo = S.goo.filter(x => x !== shape);
  S.market[shape] = true; S.lost[shape] = true;
  for (const i of IDS) for (const s of S.slots[i]) for (const u of s.wcs.slice()) if (S.wcShape[u] === shape) discardM(S, u);
  if (shape === 'jars') {
    for (const i of IDS) { bustM(S, asks, i, 0, rescue, false); if (!S.ok) return; }
    for (const id of Object.keys(S.cy)) if (S.cy[id].loc === 'jar') { S.cy[id].loc = 'dead'; S.soy.add(id); }
    for (const i of IDS) { if (S.dome[i] === 'jar') S.dome[i] = 'lost'; if (S.earth[i] && !S.earth[i].faceup) S.earth[i].lost = true; }
  }
  if (shape === 'life') for (const i of IDS) { bustM(S, asks, i, 1, rescue, false); if (!S.ok) return; }
  if (shape === 'engine') { S.fuel = 0; S.ign = false; }
  if (shape === 'batteries') S.charge = 0;
}
function loseShM(S, asks, color, eroded) {
  S.shields = S.shields.filter(c => c !== color); killWM(S, a => a.k === 'maint' && a.shape === 'shield' && a.color === color);
  bustM(S, asks, color, 2, true, true); if (!S.ok) return;
  if (eroded) { if (!S.med.guardian) awardM(S, asks, 'guardian', color); if (!S.ok) return; awardM(S, asks, 'watchdog', color); }
}
const massM = S => (S.bps.reduce((a, b) => a + (b.fat ? 2 : 1), 0) + S.shields.length) * 40;
function finishM(S) { const m = massM(S); for (const th of [200, 120, 40]) if (m <= th && !S.done[th]) { S.done[th] = true; S.notices++; } }
// ---------- comparación ----------
function compare(id, g, S, res, asks0) {
  if (!S.ok) { chk(id + '-preguntas-de-rescate-y-medallas', false, S.why); return; }
  chk(id + '-preguntas-exactas', asks0.length === 0 && res.asked.length === S.qs.length, `${res.asked.length} vs ${S.qs.length}`);
  chk(id + '-Blueprints-restantes-en-orden', JSON.stringify(g.ship.bps.map(b => b.shape)) === JSON.stringify(S.bps.map(b => b.shape)), g.ship.bps.map(b => b.shape) + ' vs ' + S.bps.map(b => b.shape));
  chk(id + '-Escudos-restantes', JSON.stringify(g.ship.shields.map(s => s.color)) === JSON.stringify(S.shields), '');
  for (const i of IDS) { const got = g.mats[i].slots.map(s => ({ b: s.busted, sh: s.shield, cyb: s.cyb ? s.cyb.id : null, wcs: s.wcs.map(w => w.uid).sort() })); const exp = S.slots[i].map(s => ({ b: s.b, sh: s.sh, cyb: s.cyb, wcs: s.wcs.slice().sort() }));
    chk(id + '-ranuras-rotas-Cyborgs-y-Workcells-de-la-plancha', JSON.stringify(got) === JSON.stringify(exp), i + ' ' + JSON.stringify(got) + ' vs ' + JSON.stringify(exp)); }
  for (const c of Object.values(g.cyborgs)) { const m = S.cy[c.id]; chk(id + '-estado-de-cada-Cyborg', c.loc === m.loc && (m.loc !== 'slot' || (c.mat === m.mat && c.slot === m.slot)), `${c.id} ${c.loc}/${c.mat}/${c.slot} vs ${m.loc}/${m.mat}/${m.slot}`); }
  chk(id + '-Soylent-Green-Pile', JSON.stringify(g.soylent.slice().sort()) === JSON.stringify([...S.soy].sort()) && g.soylent.length === new Set(g.soylent).size, '');
  chk(id + '-asignaciones-de-Trabajadores', JSON.stringify(Object.keys(g.assign).sort().map(k => [k, g.assign[k]])) === JSON.stringify(Object.keys(S.assign).sort().map(k => [k, S.assign[k]])), JSON.stringify(g.assign) + ' vs ' + JSON.stringify(S.assign));
  chk(id + '-carburante-igniccion-y-carga', g.ship.fuel === S.fuel && g.ship.ignited === S.ign && g.ship.charge === S.charge, `${g.ship.fuel}/${g.ship.ignited}/${g.ship.charge} vs ${S.fuel}/${S.ign}/${S.charge}`);
  for (const sh of SHP) { const lost = !!S.lost[sh]; chk(id + '-Mercado-y-mazo-de-la-forma-perdida-desaparecen', !lost || (g.market[sh].every(x => x === null) && g.decks[sh].length === 0), sh);
    if (!lost) { const adds = S.deckAdds.filter(u => S.wcShape[u] === sh); const tail = g.decks[sh].slice(g.decks[sh].length - adds.length).map(c => c.uid).sort(); chk(id + '-Workcells-descartadas-al-fondo-de-su-mazo', JSON.stringify(tail) === JSON.stringify(adds.slice().sort()), sh + ' ' + tail + ' vs ' + adds); } }
  for (const i of IDS) chk(id + '-Cupula-de-radio-y-Earth-Data-por-perdida-de-Jars', g.ideos[i].radioDome.where === S.dome[i] && (!S.earth[i] || (!!g.earthData[i].lost === S.earth[i].lost)), `${i} ${g.ideos[i].radioDome.where} vs ${S.dome[i]}`);
  for (const sh of SHP) chk(id + '-forma-marcada-como-perdida', !!(g.lostShapes && g.lostShapes[sh]) === !!S.lost[sh] || !!(g.lostShapes && g.lostShapes[sh]) === false && !S.lost[sh], sh);
  chk(id + '-Goo-y-Melma-del-proyecto-perdido', JSON.stringify(g.goos.map(x => x.shape).sort()) === JSON.stringify(S.goo.slice().sort()), '');
  chk(id + '-avisos-de-masa-seca-200-120-40', (g.ship.pendingNotices || 0) === S.notices && JSON.stringify(g.ship.dryNoticesDone) === JSON.stringify(S.done), `${g.ship.pendingNotices} vs ${S.notices}`);
  chk(id + '-Nuggets-a-proa', g.ship.bow.length === S.nug && g.cosmos.length === S.cosmos, `${g.ship.bow.length}/${g.cosmos.length} vs ${S.nug}/${S.cosmos}`);
  chk(id + '-Medallones-Salvatore', JSON.stringify(Object.keys(g.medallions).sort().map(k => [k, g.medallions[k]])) === JSON.stringify(Object.keys(S.med).sort().map(k => [k, S.med[k]])), JSON.stringify(g.medallions) + ' vs ' + JSON.stringify(S.med));
}
const answer = salt => v => { let h = 2166136261 ^ salt; for (const ch of v.prompt + v.kind) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } const j = (h >>> 0) % v.options.length; return v.options[j].v; };
// ---------- A: pérdida de un Blueprint ----------
for (let k = 0; k < N; k++) {
  const g = newG(1 + k % 9); bump('A'); const target = pick(SHP); const cause = pick(['jettison', 'jettison', 'LIC', 'lightning', 'goo']);
  const cmdr = setup(g, { keep: rnd() < 0.85 ? target : null }); const S = snapModel(g); S.cmdr = cmdr; S.notices = S.notices;
  const present = g.ship.bps.some(b => b.shape === target); const hasCyb = Object.values(g.cyborgs).some(c => c.loc === 'slot');
  let res; try { res = drive(g.loseBlueprint(target, cause), answer(ri(0, 99))); } catch (e) { chk('X-excepcion-A', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  const asks = res.asked.slice(); loseBpM(S, asks, target, cause); if (present) finishM(S); compare('E4-Blueprint', g, S, { asked: res.asked }, asks);
  if (!present) bump('Aabsent'); else { bump('A_' + target); if (cause === 'jettison') bump('Ajet'); if (res.asked.some(a => a.kind === 'rescue')) bump('Arescue'); if (res.asked.some(a => a.kind === 'rescue' && a._c && a._c.trash)) bump('Atrash'); if (res.asked.some(a => a.kind === 'rescue' && a._c === null)) bump('Aremove'); }
  if (present && !res.asked.length && S.soy.size > 0) bump('Adeath');
}
// ---------- B: pérdida de un Escudo ----------
for (let k = 0; k < N; k++) {
  const g = newG(20 + k % 9); bump('B'); const cmdr = setup(g, { shieldP: 0.6 }); if (!g.ship.shields.length) { g.ship.shields.push({ color: pick(IDS) }); const s = g.mats[g.ship.shields[0].color].slots[2]; g.unbustSlot(g.ship.shields[0].color, 2); g.shieldCells(g.ship.shields[0]); }
  if (rnd() < 0.4) { g.medallions = {}; if (rnd() < 0.7) g.medallions.guardian = pick(IDS); if (rnd() < 0.7) g.medallions.watchdog = pick(IDS); if (rnd() < 0.3) g.medallions.champion = pick(IDS); }
  const sh = pick(g.ship.shields); { const s2 = g.mats[sh.color].slots[2]; if (rnd() < 0.25) { s2.busted = true; s2.shield = rnd() < 0.5; s2.cyb = null; for (const w of s2.wcs.slice()) g.removeWorkcellFromSlot(w); for (const c of Object.values(g.cyborgs)) if (c.loc === 'slot' && c.mat === sh.color && c.slot === 2) { c.loc = 'jar'; c.mat = null; c.slot = null; } for (const i of IDS) if (g.assign[i] && g.assign[i].k === 'wc' && !g.findWorkcell(g.assign[i].uid)) delete g.assign[i]; } } const eroded = rnd() < 0.7; const S = snapModel(g); S.cmdr = cmdr;
  let res; try { res = drive(g.loseShield(sh, eroded), answer(ri(0, 99))); } catch (e) { chk('X-excepcion-B', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  const asks = res.asked.slice(); loseShM(S, asks, sh.color, eroded); finishM(S); compare('E4-Escudo', g, S, { asked: res.asked }, asks);
  chk('E4-Escudo-queda-en-su-plancha-rompiendo-la-ranura-derecha', g.mats[sh.color].slots[2].busted && g.mats[sh.color].slots[2].shield, ''); bump(eroded ? 'Beroded' : 'Bjet');
  if (res.asked.some(a => a.kind === 'medalKeep')) bump('BmedalKeep'); if (res.asked.some(a => a.kind === 'rescue')) bump('Brescue');
}
// ---------- C: erosión ----------
for (let k = 0; k < N; k++) {
  const g = newG(40 + k % 9); bump('C'); const cmdr = setup(g, { shieldP: 0.35 }); const S0n = g.ship.bps.length + g.ship.shields.length; const n = ri(1, 4); const noNug = rnd() < 0.2; const S = snapModel(g); S.cmdr = cmdr;
  if (rnd() < 0.3) { g.medallions = { guardian: pick(IDS) }; S.med = Object.assign({}, g.medallions); }
  let res; try { res = drive(g.erode(n, 'LIC', noNug ? { noNugget: true } : {}), answer(ri(0, 99))); } catch (e) { chk('X-excepcion-C', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  const asks = res.asked.slice();
  for (let j = 0; j < n && S.ok; j++) { let f = null; if (S.shields.length) f = { sh: S.shields[S.shields.length - 1] }; else if (S.bps.length) f = { bp: S.bps[S.bps.length - 1].shape }; if (!f) break; const before = S.bps.length + S.shields.length;
    if (f.sh) loseShM(S, asks, f.sh, true); else loseBpM(S, asks, f.bp, 'LIC'); if (!S.ok) break; if (!noNug && S.cosmos > 0) { S.cosmos--; S.nug++; } }
  if (g.ship.bps.length + g.ship.shields.length < S0n) finishM(S); compare('E3-erosion', g, S, { asked: res.asked }, asks); if (S.shields.length < IDS.length) bump('Cshield'); bump(noNug ? 'CnoNug' : 'Cnug');
}
const covMin = (k, f) => N < 1000 || (cnt[k] || 0) >= N * f; for (const [k, f] of [['Aabsent', 0.005], ['A_engine', 0.02], ['A_batteries', 0.02], ['A_jars', 0.02], ['A_life', 0.02], ['A_wardens', 0.02], ['Ajet', 0.03], ['Arescue', 0.01], ['Atrash', 0.003], ['Aremove', 0.003], ['Adeath', 0.003], ['Beroded', 0.1], ['Bjet', 0.05], ['BmedalKeep', 0.005], ['Brescue', 0.03], ['Cshield', 0.05], ['CnoNug', 0.05], ['Cnug', 0.3]]) chk('COBERTURA-' + k, covMin(k, f), `${k}=${cnt[k] || 0}`);
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle74: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
