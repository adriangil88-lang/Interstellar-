/* Interstellar — Setup (C1-C7) y D1 Asignación, D2 Regulación y Motín (generadores). */
(function (root) {
'use strict';
const IS = (typeof require !== 'undefined' && typeof module !== 'undefined') ? (require('./core.js'), require('./rules.js')) : root.IS;
const { Game, IDEO_IDS, SHAPES, FUEL_TRACK } = IS;
const P = Game.prototype;

const SEATS = { 1: [6], 2: [3, 3], 3: [2, 2, 2], 4: [1, 1, 2, 2], 5: [1, 2, 1, 1, 1], 6: [1, 1, 1, 1, 1, 1] };
const IDEO_NAME = id => IS.IDEOS.find(i => i.id === id).name;
P.ideoName = IDEO_NAME;

// ---------- SETUP (C1–C7): decisiones del Comandante ----------
P.setupGame = function* () {
  this.phase = 'setup';
  const cb = this.combined;   // C8: {colors:[ideología por asiento], isobanker, command, propulsion, augments:{id:[formas]}, leanWardens:[ids], leanLife:[ids], isototal:'max'|'crisis'|'reckless', exit:'jsj'|'other', robotEmancipation, promo:id}
  const owned = {}; const left = SEATS[this.nPlayers].slice();
  const claim = (id, s) => { if (owned[id] != null) return; owned[id] = s; this.mats[id].controlledBy = s; left[s]--; };
  if (cb) {
    // C8a: cada jugador empieza con la plancia de su color del Módulo 4; las demás se reparten por C1a
    (cb.colors || []).forEach((c, s) => { if (c && s < this.nPlayers && IDEO_IDS.indexOf(c) >= 0) claim(c, s); });
    // las Ideologías de las medallas pentagonales (isobanker, comando) han de tener asiento aunque su color no estuviera en el Módulo 4 o haya un solo jugador
    for (const k of ['command', 'isobanker']) if (cb[k] && IDEO_IDS.indexOf(cb[k]) >= 0 && owned[cb[k]] == null) claim(cb[k], 0);
  }
  // C2: ideología aleatoria con hembra despierta -> Comandante (C8c: quien tenga la medalla de comando)
  const cmdr = cb && cb.command && IDEO_IDS.indexOf(cb.command) >= 0 ? cb.command : this.pick(IDEO_IDS);
  const female = this.cybAt(cmdr, 'F');
  this.commander = cmdr;
  if (owned[cmdr] == null) claim(cmdr, left.findIndex(x => x > 0) >= 0 ? left.findIndex(x => x > 0) : 0);
  const placeAwake = (cyb, mat) => { cyb.loc = 'slot'; cyb.mat = mat; cyb.slot = 1; this.mats[mat].slots[1].cyb = cyb; };
  placeAwake(female, cmdr);
  this.commanderCyb = female.id;
  this.mats[cmdr].shadows.star = true;       // estrella en Commander Shadow del trapecio; la otra está en la placa
  yield this.announce(cmdr, `Comandante inicial: ${female.name} (${IDEO_NAME(cmdr)}). Empieza Despierta en la ranura de Soporte Vital con ambas estrellas de mando.`);
  // Primer Oficial (C2d): un varón de otra ideología. C8b: lo elige quien tenga la medalla de isobanker
  const chooser = cb && cb.isobanker && IDEO_IDS.indexOf(cb.isobanker) >= 0 ? cb.isobanker : cmdr;
  const cands = IDEO_IDS.filter(i => i !== cmdr).map(i => ({ v: i, label: this.cybAt(i, 'M').name + ' (' + IDEO_NAME(i) + ')' }));
  const fm = yield this.ask(chooser, 'firstMate', 'Elige tu Primer Oficial (varón de otra ideología):', cands);
  this.firstMate = fm;
  const male = this.cybAt(fm, 'M');
  placeAwake(male, fm);
  // Asientos
  if (owned[fm] == null) { const s = this.nPlayers > 1 && left[1] > 0 ? 1 : (left.findIndex(x => x > 0) >= 0 ? left.findIndex(x => x > 0) : 0); claim(fm, s); }
  for (const i of IDEO_IDS) if (owned[i] == null) { const s = left.findIndex(x => x > 0); claim(i, s >= 0 ? s : 0); }
  for (const p of this.players) p.ideos = IDEO_IDS.filter(i => this.mats[i].controlledBy === p.seat);
  yield this.announce(fm, `Primer Oficial: ${male.name} (${IDEO_NAME(fm)}), en la ranura de Soporte Vital.`);
  // Estado de dados: Avatares a las Jars, resto en trapecio (representado por assign vacío)
  // C5: Financiación
  const fund = yield this.ask(cmdr, 'funding', 'Financiación (C5): Isótopo (combustible 190, Cyborgs "ojo azul": éxito 1 / 1-2 si aumentado) o Übermensch (combustible 65, éxito 1-2 / 3-4 si aumentado).',
    [{ v: 'isotope', label: 'Isótopo' }, { v: 'ubermensch', label: 'Übermensch' }]);
  this.ship.funding = fund; this.ship.fuel = fund === 'isotope' ? 6 : 4;   // índices de FUEL_TRACK: 190 / 65
  yield this.announce(cmdr, `Financiación: ${fund === 'isotope' ? 'Isótopo — combustible 190' : 'Übermensch — combustible 65'}.`);
  // C7: orientación inicial de la nave: una de 4 salidas de Sol
  const exits = this.map.adj[this.map.sol];
  const face = yield this.ask(cmdr, 'facing', 'Orientación inicial de Exodus (una de las salidas de Sol):', exits.map(e => ({ v: e, label: 'Salida hacia espacio ' + e, node: e })));
  this.ship.facing = face; this.ship.prev = this.map.sol;
  // C2f: Agenda opcional
  if (this.agenda.length) {
    const take = yield this.askYesNo(cmdr, 'agenda', '¿Tomar 1 carta de Agenda al azar, oculta, como Comandante (C2f)?');
    if (take) { this.commanderAgenda = this.agenda.shift(); yield this.announce(cmdr, 'Has tomado una carta de Agenda (oculta).'); }
  }
  if (cb) yield* this.applyCombinedSetup(cb);
  if (this.forward) yield* this.applyForwardSetup();
  yield this.announce(null, 'Preparación completa. Empieza el Dozyear 1.');
};

// ---------- C8: Modificaciones del Setup para una Partida Combinada ----------
const TANKS = { max: 220, crisis: 130, reckless: 80 };
P.applyCombinedSetup = function* (cb) {
  const ok = id => id && IDEO_IDS.indexOf(id) >= 0;
  // b/c/d: medallas pentagonales (4 VP cada una, B12g); no están limitadas a una ficha por Sombra
  if (ok(cb.isobanker)) { this.medallions.isobanker = cb.isobanker; yield this.announce(cb.isobanker, `${IDEO_NAME(cb.isobanker)} traslada la medalla de Isobanker a su Sombra pentagonal (C8b).`); }
  if (ok(cb.command)) { this.medallions.command = cb.command; yield this.announce(cb.command, `${IDEO_NAME(cb.command)} traslada la medalla de Comando a su Sombra pentagonal (C8c).`); }
  if (ok(cb.propulsion)) { this.medallions.propulsion = cb.propulsion; yield this.announce(cb.propulsion, `${IDEO_NAME(cb.propulsion)} traslada la medalla de Propulsión a su Sombra pentagonal (C8d).`); }
  // e: Aumentos de los colonos del Módulo 4 (máximo 1 por tipo y plancia); un Aumento de Melma empieza como Guardianes Domesticados
  for (const id of Object.keys(cb.augments || {})) { if (!ok(id)) continue; for (const sh of new Set(cb.augments[id])) {
    if (sh === 'goo') { this.domesticateGoo('wardens', id); this.mats[id].shadows.goo.wardens = true; yield this.announce(id, `${IDEO_NAME(id)} empieza con Guardianes Domesticados (Aumento de Melma, C8e).`); }
    else if (SHAPES.indexOf(sh) >= 0) this.mats[id].shadows.aug[sh] = true; } }
  // f/g: Guardianes / Soporte Vital delgados si se aportó carga / Bernal promovidos, con un Escudo extra del color a proa (3 ranuras sin busted en vez de 2)
  const lean = (shape, ids) => { for (const id of new Set(ids || [])) { if (!ok(id)) continue; const bp = this.ship.bps.find(b => b.shape === shape); if (bp) bp.fat = false; if (!this.ship.shields.find(x => x.color === id)) { this.ship.shields.push({ color: id }); this.unbustSlot(id, 2); } } };
  lean('wardens', cb.leanWardens); lean('life', cb.leanLife);
  // h: combustible inicial según el Módulo 4 (4C4d): 220 / 130 / 80 tanques; el tablero de combustible los redondea hacia abajo al paso inferior
  if (cb.isototal && TANKS[cb.isototal]) { let i = 0; for (let k = 0; k < FUEL_TRACK.length; k++) if (FUEL_TRACK[k] <= TANKS[cb.isototal]) i = k; this.ship.fuel = i; yield this.announce(null, `Combustible inicial (C8h): ${FUEL_TRACK[i]} (Módulo 4: ${TANKS[cb.isototal]} tanques).`); }
  // i: salida Júpiter-Sol-Júpiter => los Cyborgs Despiertos (Comandante y Primer Oficial) empiezan con 1 de Estrés
  if (cb.exit === 'jsj') for (const id of [this.commander, this.firstMate]) { this.addStress(id, 1); } 
  // j: futuro de emancipación robot => la ficha de aprendizaje empieza «ojos rojos»
  if (cb.robotEmancipation) this.learning = 'redeye';
  // k: con Prometeus/Ada empieza Posthumano con un Goo domesticado al azar
  if (ok(cb.promo) && !this.posthuman) { yield* this.becomePosthuman(cb.promo, 'carta promocional'); if (cb.promo === this.commander) this.commanderCyb = 'posthuman'; const piles = SHAPES.filter(x => this.goo[x].state === 'pile'); if (piles.length) { const sh = this.pick(piles); this.domesticateGoo(sh, cb.promo); yield this.announce(cb.promo, `${IDEO_NAME(cb.promo)} empieza con un Goo domesticado al azar: ${sh} (C8k).`); } }
};
// ---------- C9: Project Forward ----------
P.applyForwardSetup = function* () {
  // a: sin motor; dos Escudos a proa en los colores del Comandante y del Primer Oficial
  this.ship.bps = this.ship.bps.filter(b => b.shape !== 'engine');
  for (const id of [this.commander, this.firstMate]) if (!this.ship.shields.find(x => x.color === id)) { this.ship.shields.push({ color: id }); this.unbustSlot(id, 2); }
  // b: se retiran del mercado y mazo todas las cartas de Motor (triángulo)
  this.market.engine = [null, null, null]; this.decks.engine = [];
  // c: sin combustible; las Finanzas empiezan en übermensch (C5a)
  this.ship.fuel = 0; this.ship.funding = 'ubermensch';
  // d: velocidad inicial 4 (el primer Dozyear sólo se mueve 2)
  this.ship.speed = 4;
  yield this.announce(null, 'Project Forward (C9): sin motor ni combustible; velocidad 4; Escudos del Comandante y del Primer Oficial a proa.');
};
// Huella del estado que puede cambiar con el paso de los Dozyears (sin el número de Dozyear, el registro ni el orden de mazos)
P.stalemateKey = function (structural) {
  const sh = this.ship; const ids = Object.keys(this.mats);
  const base = [sh.bps.map(b => [b.shape, b.fat, !!b.goo]), sh.shields.length, (sh.bow || []).length, sh.charge, sh.fuel, sh.speed, sh.pos, sh.orbitStar,
    Object.values(this.cyborgs).map(c => [c.loc, c.age]), Object.keys(this.medallions || {}).length, (this.cosmos || []).length, this.commander, ids.map(i => this.mats[i].stress)];
  if (structural) return JSON.stringify(base);
  return JSON.stringify([base, ids.map(i => { const m = this.mats[i]; return [m.shadows ? Object.keys(m.shadows.aug || {}).length : 0, m.slots.map(x => (x.wcs || []).length)]; }), Object.values(this.goo || {}).map(x => x && x.state), (this.marriages || []).length]);
};
// ---------- Ciclo principal ----------
P.play = function* () {
  yield* this.setupGame();
  while (!this.over) {
    this.dozyear++; this.phase = this.forward && this.dozyear === 1 ? 'D5' : 'D1';   // D.a: el cilindro de fase empieza cada Dozyear en D1 (el anuncio no puede llevar la fase D7 del Dozyear anterior)
    yield this.announce(null, `— Dozyear ${this.dozyear} —`);
    if (this.forward && this.dozyear === 1) { yield* this.forwardFirstDozyear(); continue; }
    for (const ph of ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7']) {
      this.phase = ph;
      yield* this.runPhase(ph);
      if (this.over) break;
      yield* this.checkElection();
    }
    // Salvaguarda (NO está en el reglamento): nave fantasma estancada. Sin ninguna Ideología Despierta y sin que cambie el estado durante 12 Dozyears seguidos
    // (o la estructura de nave y tripulación durante 40, aunque las Workcells sigan rotando) la partida no terminaría nunca: misión fallida.
    if (!this.over) {
      const awake = this.awakeIdeos().length;
      const fp = this.stalemateKey(false);
      if (!awake && fp === this._stalKey) this._stalN = (this._stalN || 0) + 1; else { this._stalN = 0; this._stalKey = fp; }
      const sk = this.stalemateKey(true);
      if (!awake && sk === this._stalKey2) this._stalN2 = (this._stalN2 || 0) + 1; else { this._stalN2 = 0; this._stalKey2 = sk; }
      if (this._stalN >= 12 || this._stalN2 >= 40) { this.over = { reason: 'stalemate' }; yield this.announce(null, 'Nave fantasma estancada: durante muchos Dozyears no ha cambiado nada y nadie puede actuar. Misión fallida.'); }
    }
  }
  yield* this.finalScore();
};
// C9e: primer Dozyear de Project Forward: se omiten todas las Fases; la nave se mueve 2 espacios y el Comandante y el Primer Oficial envejecen 1 paso
P.forwardFirstDozyear = function* () {
  yield this.announce(null, 'Primer Dozyear de Project Forward (C9e): la tripulación está incapacitada por el flujo láser; se omiten todas las Fases.');
  this.phase = 'D5';
  yield* this.moveStarship(2);
  for (const id of [this.commanderCyb, this.cybAt(this.firstMate, 'M').id]) { const c = this.cyborgs[id]; if (c && c.loc === 'slot' && c.age < 8) c.age++; }
  yield this.announce(null, 'Comandante y Primer Oficial envejecen 1 paso (C9e).');
};
P.runPhase = function* (ph) {
  const f = this['phase' + ph];
  if (!f) { this.say('(fase ' + ph + ' sin implementar)'); return; }
  yield* f.call(this);
};

// ---------- D1 Asignación ----------
// Opciones disponibles para el Trabajador de una ideología (devueltas como lista de {v,label,...}); usado por UI e IA.
P.d1Options = function (ideo) {
  const w = this.workerOf(ideo); const opts = [];
  const isCyb = w.kind === 'cyborg'; const cyb = w.cyb;
  // a/b) Mercado
  for (const mc of this.marketCards()) {
    const c = mc.card;
    const nuggetOk = !(c.nugget && !this.unflippedOutsideCosmos().length);                 // G1b
    const placeOk = this.researchDests(ideo, c).length > 0;                                 // G1a/G1d: debe existir un destino
    if (isCyb) {
      if (!nuggetOk || !placeOk) continue;
      opts.push({ v: { k: 'market', shape: mc.shape, row: mc.row }, label: `Investigar ${c.t}`, card: c });
    } else {
      opts.push({ v: { k: 'library', shape: mc.shape, row: mc.row }, label: `Bibliotecario: ${c.t}`, card: c });
      if (this.computronium() && nuggetOk && placeOk) opts.push({ v: { k: 'market', shape: mc.shape, row: mc.row, avatar: true }, label: `Investigar ${c.t} (Computronium, sin Estrés)`, card: c });
    }
  }
  // c) Workcells en cualquier playmat
  for (const id of IDEO_IDS) for (const wc of this.wcsOnMat(id)) opts.push({ v: { k: 'wc', uid: wc.uid }, label: `Workcell ${wc.t} (${id})`, card: wc });
  // d) Celdas de mantenimiento y de Goo (E2e: «Solo Avatar»: la cella Decantare no se ofrece a un Cyborg)
  for (let bi = 0; bi < this.ship.bps.length; bi++) {
    const bp = this.ship.bps[bi];
    if (bp.goo) { opts.push({ v: { k: 'goo', shape: bp.shape }, label: `Celda de Goo (${bp.shape})` }); continue; }
    for (const cell of this.maintCells(bp)) if ((!cell.worker || this.isLongWorker(ideo)) && !(cell.id === 'decant' && isCyb)) opts.push({ v: { k: 'maint', shape: bp.shape, cell: cell.id }, label: `Mantenimiento ${bp.shape}: ${cell.name}` });
  }
  // Escudos en proa: celdas Jettison / EM
  for (const sh of this.ship.shields) for (const cell of this.shieldCells(sh)) if (!cell.worker || this.isLongWorker(ideo)) opts.push({ v: { k: 'maint', shape: 'shield', color: sh.color, cell: cell.id }, label: `Escudo ${sh.color}: ${cell.name}` });
  // Agenda del Comandante (G1b)
  if (isCyb && ideo === this.commander && cyb.id === this.commanderCyb && this.commanderAgenda && this.researchDests(ideo, this.commanderAgenda).length) opts.push({ v: { k: 'agenda' }, label: 'Jugar la Agenda «' + this.commanderAgenda.t + '» (investigación)', card: this.commanderAgenda });
  // e) Stadium
  if (this.stadiumActive()) opts.push({ v: { k: 'stadium' }, label: 'Celda Game Stadium' });
  // f) Embarazo
  if (isCyb && this.canPregnancy(cyb)) opts.push({ v: { k: 'preg' }, label: 'Celda de Embarazo' });
  return opts;
};
// G1d/G1e/B6b: destinos posibles de una Workcell investigada (huecos libres, o eliminando una Workcell del propio jugador)
P.researchDests = function (ideo, card) {
  const dests = [];
  for (const id of IDEO_IDS) {
    if (card.req && !this.augmented(id, card.req)) continue;   // G1a: la plancia de destino aporta el Potenciamiento (B9f: una Melma Domesticada de esa forma también vale)
    const own = this.playerOfIdeo(id) === this.playerOfIdeo(ideo);
    this.mats[id].slots.forEach((s, i) => {
      if (s.busted || s.cyb) return;
      if (s.wcs.length < 2) dests.push({ v: { mat: id, slot: i }, label: `${IDEO_NAME(id)} · ranura ${i + 1}` });
      else if (own) for (const t of s.wcs) if (this.trashable(t)) dests.push({ v: { mat: id, slot: i, trash: t.uid }, label: `${IDEO_NAME(id)} · ranura ${i + 1} (descartar ${t.t})` });
    });
  }
  return dests;
};
// Coloca una Workcell investigada (G1d) y, si lleva el icono TERRA, elige su cúpula de radio (G1e). Devuelve false si no hay hueco.
P.placeResearchedCard = function* (ideo, card) {
  const dests = this.researchDests(ideo, card); if (!dests.length) return false;
  const d = yield this.ask(ideo, 'researchDest', `Investigas «${card.t}». ¿Dónde se coloca? (se mueve al instante)`, dests, { card });
  if (d.trash) { const tc = this.findWorkcell(d.trash).card; yield* this.discardWorkcell(tc, false, 'descartada'); }   // B6e: los Trabajadores sobre una Workcell descartada mueren
  this.placeWorkcell(card, d.mat, d.slot);
  if (card.earthware) {
    const free = IDEO_IDS.filter(i => this.ideos[i].radioDome.where === 'jar');
    if (free.length) {
      const dm = yield this.ask(ideo, 'dome', 'Earthware: elige una cúpula de radio disponible para colocar en el icono.', free.map(i => ({ v: i, label: 'Cúpula ' + IDEO_NAME(i) })));
      this.ideos[dm].radioDome = { where: 'card', uid: card.uid }; card.radio = dm;
    }
  }
  return d;
};
P.computronium = function () { return Object.values(this.earthData).some(e => e.faceup && e.id === 'ISED06'); };
P.isLongWorker = function (ideo) { const w = this.workerOf(ideo); return w.kind === 'cyborg' && w.cyb.id === 'long' && this.wisdomActive('long'); };
P.canPregnancy = function (c) { return c.age >= 1 && c.age <= 4 && (c.sex === 'F' || c.hermaphrodite) && !c.posthuman && !c.newborn; };
P.stadiumActive = function () { return Object.values(this.earthData).some(e => e.faceup && /Stadium/i.test(e.t)); };
P.canReceiveResearch = function (ideo, destIdeo) { return this.playerOfIdeo(destIdeo) === this.playerOfIdeo(ideo) || true; };

P.phaseD1 = function* () {
  this.ship.orbitD4 = this.ship.orbitStar != null && this.ship.speed === 0;   // I3: misiones orbitales solo si EMPEZÓ el Dozyear en órbita (D1–D4 lo leen)
  this.assign = {};
  this.resetCells();
  for (const ideo of this.pulseOrder()) {
    const w = this.workerOf(ideo);
    if (w.kind === 'cyborg' && w.cyb.newborn) continue;
    // Eris (Sabiduría): un Avatar ya asignado a su Workcell por Eris no vuelve a asignarse (un solo incarico por Dozyear)
    if (this.assign[ideo]) continue;
    // g) Propuesta de matrimonio (F4a), antes de asignar
    yield* this.marriageProposal(ideo);
    const w2 = this.workerOf(ideo);
    const opts = this.d1Options(ideo);
    if (!opts.length) { yield this.announce(ideo, `${IDEO_NAME(ideo)} no tiene asignaciones posibles.`); continue; }
    const choice = yield this.ask(ideo, 'assign', `${IDEO_NAME(ideo)}: asigna a tu ${w2.kind === 'cyborg' ? 'Cyborg ' + w2.cyb.name : 'Avatar'} (no se puede pasar).`, opts, { worker: w2 });
    yield* this.applyAssignment(ideo, choice, w2);
  }
};

P.applyAssignment = function* (ideo, a, w) {
  const isCyb = w.kind === 'cyborg';
  if (a.k === 'market') {
    const card = this.takeMarketCard(a.shape, a.row);
    const d = yield* this.placeResearchedCard(ideo, card);
    if (!d) { this.market[a.shape][a.row] = card; yield this.announce(ideo, 'No hay hueco para la carta investigada; asignación inválida.'); return; }
    const cs = (a.avatar || (w.kind === 'cyborg' && w.cyb.id === 'brokkr' && this.wisdomActive('brokkr'))) ? 0 : a.row;
    this.addStress(ideo, cs, 'estrés creativo');
    if (cs) yield this.announce(ideo, `Estrés creativo: +${cs} Estrés en el playmat de ${IDEO_NAME(ideo)}.`);
    // Wisdom de Brokkr/Computronium: estrés creativo ya aplicado (ajustes más tarde en wisdoms.js)
    this.assign[ideo] = { k: 'researched', done: true };
    this.assign[ideo].done = true;
    yield this.announce(ideo, `${IDEO_NAME(ideo)} investigó «${card.t}» → ${IDEO_NAME(d.mat)}.`);
    this.researchedThisDozyear = (this.researchedThisDozyear || 0) + 1;
    return;
  }
  if (a.k === 'library') {
    const card = this.takeMarketCard(a.shape, a.row);
    card.loc = 'deck'; this.decks[a.shape].push(card);    // fondo del mazo
    this.assign[ideo] = { k: 'library' };
    yield this.announce(ideo, `Bibliotecario: «${card.t}» pasa al fondo del mazo.`);
    return;
  }
  if (a.k === 'agenda') {
    const card = this.commanderAgenda; this.commanderAgenda = null;
    const dd = yield* this.placeResearchedCard(ideo, card); if (!dd) { this.commanderAgenda = card; return; } this.assign[ideo] = { k: 'researched', done: true };
    yield this.announce(ideo, `El Comandante juega la Agenda «${card.t}».`); return;
  }
  if (a.k === 'maint') {
    const prev = this.cellWorker(a);
    if (prev && prev !== ideo) { this.unassign(prev); yield this.announce(prev, `Long expulsa a ${this.ideoName(prev)} de la celda: pierde su tarea este Dozyear.`); }
    this.occupyCell(a, ideo);
  }
  this.assign[ideo] = Object.assign({}, a);
  if (a.k === 'wc' && isCyb) {
    const cid = w.cyb.id;
    // Che: puede mover esa carta a cualquier hueco vacío
    if (cid === 'che' && this.wisdomActive('che')) {
      const f = this.findWorkcell(a.uid); const dests = [];
      for (const id of IDEO_IDS) this.mats[id].slots.forEach((s, i) => { if (!s.busted && !s.cyb && s.wcs.length < 2 && !(id === f.mat && i === f.slot)) dests.push({ v: { mat: id, slot: i }, label: `${this.ideoName(id)} · ranura ${i + 1}` }); });
      if (dests.length) { const d = yield this.ask(ideo, 'cheMove', 'Che: ¿mover esta carta a un hueco vacío?', [{ v: null, label: 'No' }].concat(dests)); if (d) { this.removeWorkcellFromSlot(f.card); this.placeWorkcell(f.card, d.mat, d.slot); } }
    }
    // Eris: puede asignar a esta carta cualquier número de Avatares (reutilizando bibliotecarios)
    if (cid === 'eris' && this.wisdomActive('eris')) {
      for (const o of IDEO_IDS) { if (o === ideo) continue; const wo = this.workerOf(o); if (wo.kind !== 'avatar') continue; const asg = this.assign[o]; if (asg && asg.k !== 'library') continue;
        const yes = yield this.askYesNo(ideo, 'erisAvatar', `Eris: ¿añadir el Avatar de ${this.ideoName(o)} a esta Workcell?`); if (yes) this.assign[o] = { k: 'wc', uid: a.uid }; }
    }
  }
};

// ---------- Celdas de mantenimiento ----------
// Notas: cada Blueprint tiene 2 celdas en su cara delgada y (menos Escudos) 2 más en la gruesa (E2). La distribución exacta se
// verifica contra las imágenes de blueprint (pendiente). Definición actual:
const CELLS = {
  engine:    { fat: [['ignition', 'Ignición'], ['foam', 'Metal espumado']],           skinny: [['ignition', 'Ignición'], ['aerogel', 'Repostaje de aerogel']] },
  batteries: { fat: [['mhd', 'Recarga MHD'], ['foam', 'Metal espumado']],              skinny: [['mhd', 'Recarga MHD'], ['dropstone', 'Piedra de gota']] },
  jars:      { fat: [['decant', 'Decantar'], ['foam', 'Metal espumado']],              skinny: [['decant', 'Decantar'], ['jarspod', 'Pod de Jars']] },
  life:      { fat: [['wisp', 'Wisp'], ['foam', 'Metal espumado']],                    skinny: [['wisp', 'Wisp'], ['outbreak', 'Brote de Goo']] },
  wardens:   { fat: [['prospect', 'Prospección'], ['foam', 'Metal espumado']],         skinny: [['prospect', 'Prospección'], ['dustbug', 'Dustbug']] },
};
P.maintCells = function (bp) {
  const defs = CELLS[bp.shape][bp.fat ? 'fat' : 'skinny'];
  if (!bp.cells) bp.cells = {};
  return defs.map(([id, name]) => { if (!bp.cells[id]) bp.cells[id] = { id, name, worker: null }; bp.cells[id].name = name; return bp.cells[id]; });
};
P.shieldCells = function (sh) { if (!sh.cells) sh.cells = { jettison: { id: 'jettison', name: 'Jettison', worker: null }, em: { id: 'em', name: 'Escudo EM', worker: null } }; return Object.values(sh.cells); };
P.resetCells = function () {
  for (const bp of this.ship.bps) if (bp.cells) for (const k in bp.cells) bp.cells[k].worker = null;
  for (const sh of this.ship.shields) if (sh.cells) for (const k in sh.cells) sh.cells[k].worker = null;
};
P.occupyCell = function (a, ideo) {
  if (a.shape === 'shield') { const sh = this.ship.shields.find(s => s.color === a.color); sh.cells[a.cell].worker = ideo; return; }
  const bp = this.ship.bps.find(b => b.shape === a.shape); this.maintCells(bp); bp.cells[a.cell].worker = ideo;
};
P.cellWorker = function (a) {
  if (a.shape === 'shield') { const sh = this.ship.shields.find(s => s.color === a.color); return sh && sh.cells && sh.cells[a.cell] ? sh.cells[a.cell].worker : null; }
  const bp = this.ship.bps.find(b => b.shape === a.shape); return bp && bp.cells && bp.cells[a.cell] ? bp.cells[a.cell].worker : null;
};

// ---------- Matrimonio (F4) ----------
P.marriageProposal = function* (ideo) {
  const w = this.workerOf(ideo); if (w.kind !== 'cyborg' || w.cyb.newborn) return;
  if (!this.ideos[ideo].ringAvailable) return;
  if (this.commanderLaw() === 'polycule') return;            // F4b: no se permite durante polycule
  if (!this.marriages) this.marriages = [];
  const adj = this.adjacentIdeos(ideo);
  const poly = this.commanderLaw() === 'polygamy';
  const cands = adj.filter(o => {
    const wo = this.workerOf(o); if (wo.kind !== 'cyborg' || wo.cyb.newborn) return false;
    if (this.marriages.some(m => m.ideos.indexOf(ideo) >= 0 && m.ideos.indexOf(o) >= 0)) return false;
    if (!poly && (this.marriedTo(ideo).length || this.marriedTo(o).length)) return false;
    if (this.commanderLaw() === 'heterogamy' && wo.cyb.sex === w.cyb.sex) return false;
    return true;
  });
  if (!cands.length) return;
  const sel = yield this.ask(ideo, 'propose', `${IDEO_NAME(ideo)}: ¿proponer matrimonio (F4a)?`, [{ v: null, label: 'No proponer' }].concat(cands.map(o => ({ v: o, label: 'Proponer a ' + IDEO_NAME(o) }))));
  if (!sel) return;
  const acc = yield this.askYesNo(sel, 'accept', `${IDEO_NAME(sel)}: ${IDEO_NAME(ideo)} te propone matrimonio. ¿Aceptas?`);
  if (!acc) { yield this.announce(ideo, `${IDEO_NAME(sel)} rechaza la propuesta.`); return; }
  this.marriages.push({ ideos: [ideo, sel], cyb: [w.cyb.id, this.workerOf(sel).cyb.id], ring: ideo });
  this.ideos[ideo].ringAvailable = false;
  yield this.announce(null, `¡${IDEO_NAME(ideo)} y ${IDEO_NAME(sel)} se casan!`);
};

// ---------- D2 Regulación y Motín ----------
P.regulationLoop = function* () {
  const cmd = this.commander; const done = []; if (!cmd) return done;
  const actions = [{ v: null, label: 'Terminar / saltar' }];
  if (this.regAllowed('stateSecurity')) actions.push({ v: 'stateSecurity', label: 'Seguridad del Estado: confiscar un Nugget' });
  if (this.regAllowed('arranged')) actions.push({ v: 'arranged', label: 'Matrimonio Concertado' });
  if (this.regAllowed('carrot')) actions.push({ v: 'carrot', label: 'Zanahoria: reasignar de Workcell "egoísta"' });
  if (this.regAllowed('pawn') || this.posthuman === cmd) actions.push({ v: 'pawn', label: 'Peón: reasignar un Trabajador' });
  if (actions.length === 1) return done;
  for (let k = 0; k < 12; k++) {
    const act = yield this.ask(cmd, 'regulation', 'Comandante: ¿aplicar una Regulación? (D2)', actions);
    if (!act) break;
    const r = yield* this.enforceRegulation(act);
    if (r) done.push(r);
  }
  return done;
};
P.phaseD2 = function* () {
  this.regs = { enforced: {} };
  const cmd = this.commander; if (!cmd) return;
  const done = yield* this.regulationLoop();
  // Protestas -> elección motinosa (D2b)
  const protested = []; let mutiny = false;
  for (const r of done) {
    if (!r.target || r.target === cmd || protested.indexOf(r.target) >= 0) continue;
    const t = r.target; protested.push(t);
    const mar = this.marriedTo(t).find(m => m.ideos.indexOf(cmd) >= 0);
    const canProtest = !(mar && ['monogamy', 'arranged'].indexOf(this.commanderLaw()) >= 0);
    if (!canProtest) continue;
    const pr = yield this.askYesNo(t, 'protest', `${IDEO_NAME(t)}: ¿protestas contra la Regulación (motín)? Sufrirás 1 Estrés ganes o pierdas.`);
    if (pr) {
      this.addStress(t, 1);
      if (mar) { this.endMarriage(mar); yield this.announce(null, 'Divorcio automático: el protestante estaba casado con el Comandante.'); }
      yield this.announce(t, `${IDEO_NAME(t)} protesta: +1 Estrés. Habrá elección por motín al final de la Fase.`);
      mutiny = true;
    }
  }
  // F3a: «un'elezione si verifica alla fine di ogni fase in cui ... c'è un ammutinamento» (una sola elección aunque protesten varias Ideologías)
  if (mutiny) { this.needElection = 'mutiny'; yield* this.checkElection(); }
};
// Efectos de cada regulación (F1). Devuelve {target} si hubo reasignación/confiscación.
P.enforceRegulation = function* (reg) {
  const cmd = this.commander;
  if (reg === 'stateSecurity') {
    if (this.mats[cmd].shadows.nuggets.length) { yield this.announce(cmd, 'Seguridad del Estado requiere que el Comandante no tenga Nugget.'); return null; }
    const tgs = IDEO_IDS.filter(i => this.mats[i].shadows.nuggets.length && i !== cmd && i !== this.posthuman);   // el Posthumano es inmune a las Regulaciones
    if (!tgs.length) return null;
    const t = yield this.ask(cmd, 'regTarget', 'Confiscar un Nugget de:', tgs.map(i => ({ v: i, label: IDEO_NAME(i) })));
    const n = this.mats[t].shadows.nuggets.shift(); this.mats[cmd].shadows.nuggets.push(n);
    yield this.announce(t, `${IDEO_NAME(cmd)} confisca un Nugget a ${IDEO_NAME(t)}.`);
    return { target: t, reg };
  }
  if (reg === 'arranged') {
    const opts = []; (this.marriages || []).forEach((m, i) => opts.push({ v: { div: i }, label: `Divorciar a ${m.ideos.map(IDEO_NAME).join(' y ')}` }));
    for (const a of IDEO_IDS) for (const b of this.adjacentIdeos(a)) if (a < b || true) {
      const wa = this.workerOf(a), wb = this.workerOf(b);
      if (a !== this.posthuman && b !== this.posthuman && wa.kind === 'cyborg' && wb.kind === 'cyborg' && !(this.marriages || []).some(m => m.ideos.indexOf(a) >= 0 && m.ideos.indexOf(b) >= 0) && IDEO_IDS.indexOf(a) < IDEO_IDS.indexOf(b) + 0.5)
        opts.push({ v: { wed: [a, b] }, label: `Casar a ${IDEO_NAME(a)} con ${IDEO_NAME(b)}` });
    }
    if (!opts.length) return null;
    const o = yield this.ask(cmd, 'arranged', 'Matrimonio concertado:', opts.concat([{ v: null, label: 'Nada' }]));
    if (!o) return null;
    if (o.div != null) { const m = this.marriages[o.div]; this.endMarriage(m); yield this.announce(null, 'Divorcio forzoso de ' + m.ideos.map(IDEO_NAME).join(' y ') + '.'); return { target: m.ideos.find(i => i !== cmd) || m.ideos[0], reg }; }
    const [a, b] = o.wed;
    // F4c «Si Comprometido»: un Cyborg ya casado que se casa con otro se divorcia automáticamente (sólo la poligamia admite dos matrimonios)
    for (const x of [a, b]) for (const m of this.marriedTo(x).slice()) if (m.ideos.indexOf(a) < 0 || m.ideos.indexOf(b) < 0) { this.endMarriage(m); yield this.announce(null, `Divorcio automático de ${m.ideos.map(IDEO_NAME).join(' y ')} (F4c: ya casado).`); }
    const ringId = this.ideos[a].ringAvailable ? a : b; this.marriages.push({ ideos: [a, b], cyb: [this.workerOf(a).cyb.id, this.workerOf(b).cyb.id], ring: ringId });
    this.ideos[ringId].ringAvailable = false; yield this.announce(null, `Matrimonio concertado: ${IDEO_NAME(a)} y ${IDEO_NAME(b)}.`);
    return { target: b === cmd ? a : b, reg };
  }
  if (reg === 'carrot' || reg === 'pawn') {
    // Reasignar Trabajadores ya asignados (D1). Carrot: de Workcell "egoísta" a cualquier Celda; Pawn: a Experimento temerario, Mantenimiento posible o celda de Goo.
    const cands = IDEO_IDS.filter(i => i !== cmd && this.assign[i] && this.assign[i].k === 'wc' && (reg === 'pawn' || this.isSelfish(this.assign[i].uid)) || (reg === 'pawn' && i !== cmd && this.assign[i] && this.assign[i].k !== 'researched' && this.assign[i].k !== 'library'));
    const avOnly = reg === 'pawn' && !this.regAllowed('pawn');   // Comandante Posthumano: peón solo sobre Avatares
    const uniq = [...new Set(cands)].filter(i => i !== this.posthuman && (!avOnly || this.workerOf(i).kind === 'avatar'));
    if (!uniq.length) { yield this.announce(cmd, 'No hay Trabajadores reasignables.'); return null; }
    const t = yield this.ask(cmd, 'regTarget', 'Reasignar el Trabajador de:', uniq.map(i => ({ v: i, label: IDEO_NAME(i) })));
    let opts = this.d1Options(t).filter(o => o.v.k !== 'market' && o.v.k !== 'library');
    opts = opts.filter(o => o.v.k !== 'agenda');   // la Agenda es del Comandante: no es destino de una reasignación
    if (reg === 'pawn') opts = opts.filter(o => (o.v.k === 'wc' && this.findWorkcell(o.v.uid).card.nugget) || (o.v.k === 'maint' && this.taskPossible(t, o.v.shape, o.v.color ? o.v.cell : o.v.cell)) || o.v.k === 'goo');   // F1d: Mantenimiento sólo si la Tarea es posible
    if (!opts.length) { yield this.announce(cmd, 'No hay destino válido para reasignar.'); return null; }
    const to = yield this.ask(cmd, 'regReassign', `Nuevo destino para el Trabajador de ${IDEO_NAME(t)}:`, opts);
    this.releaseCell(t);
    const w = this.workerOf(t);
    yield* this.applyAssignment(t, to, w);
    yield this.announce(t, `${IDEO_NAME(cmd)} reasigna al Trabajador de ${IDEO_NAME(t)}.`);
    return { target: t, reg };
  }
  return null;
};
P.isSelfish = function (uid) { const f = this.findWorkcell(uid); return !!(f && f.card.sub === 'SELFISH'); };
P.releaseCell = function (ideo) {
  const a = this.assign[ideo]; if (!a) return;
  if (a.k === 'maint') { const bp = a.shape === 'shield' ? this.ship.shields.find(s => s.color === a.color) : this.ship.bps.find(b => b.shape === a.shape); if (bp && bp.cells && bp.cells[a.cell]) bp.cells[a.cell].worker = null; }
  delete this.assign[ideo];
};

if (typeof module !== 'undefined' && module.exports) module.exports = IS;
})(typeof self !== 'undefined' ? self : this);
