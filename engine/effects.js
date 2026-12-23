/* Interstellar — efectos de las 45 Workcells, Agendas, Earth Data y Sabidurías. */
(function (root) {
'use strict';
const IS = (typeof require !== 'undefined' && typeof module !== 'undefined') ? (require('./phases2.js')) : root.IS;
const { Game, IDEO_IDS, SHAPES, DATA } = IS;
const P = Game.prototype;
const NM = id => IS.IDEOS.find(i => i.id === id).name;
const ideoOpts = (ids) => ids.map(i => ({ v: i, label: NM(i) }));

// ---------- Sabidurías (placa vieja, Edad ≥5, no Huérfano) ----------
P.wisdomActive = function (cybId) {
  const c = this.cyborgs[cybId]; if (!c || c.loc === 'dead') return false;
  if (c.loc !== 'slot') return false;
  if (c.orphan) return false;
  return c.age >= 5 || !!this.mats[c.ideo].wisdomYoung;
};
P.wisdom = function (cybId) { return this.wisdomActive(cybId); };
P.wisdomOf = function (ideo) { const c = this.awakeCyborg(ideo); return c && this.wisdomActive(c.id) ? c.id : null; };
P.hannoMod = function () { return this.wisdomActive('hanno') ? 2 : 0; };
P.anyWisdom = function (cybId) { return this.wisdomActive(cybId); };

// ---------- Foolhardy Experiment (E6) ----------
P.foolhardy = function* (card, chief) {
  const outs = this.unflippedOutsideCosmos();
  for (const n of this.allNuggets()) if (!n.flipped) { n.flipped = true; }
  this.foolSuccess = (this.foolSuccess || 0) + 1;
  const gotMS = yield* this.awardMed('madScientist', chief);
  const fl = this.allNuggets().filter(n => n.flipped);
  const nx = fl.filter(n => n.val === 'X').length, no = fl.filter(n => n.val === 'O').length;
  yield this.announce(null, `¡Experimento temerario con éxito! Todos los Nuggets fuera del Cosmos se voltean: ${nx}×X, ${no}×O.` + (gotMS ? ` ${NM(chief)} recibe el Medallón Científico Loco.` : ''));
  if (nx === no) {
    // E6c: «Posthuman se NON vi è maggioranza»: con empate de X y O no hay mayoría X ni O, así que NO se aplica ningún resultado de la carta; si aún no existe Postumano el Ingeniero Jefe lo es (irreversible).
    if (!this.posthuman) {
      yield this.announce(chief, 'Empate X/O sin Posthumano: se ignora el resultado de la carta. El Ingeniero Jefe se convierte en Posthumano.');
      yield* this.becomePosthuman(chief, 'experimento');
    } else yield this.announce(chief, 'Empate X/O: no hay mayoría (ni X ni O) y ya existe un Posthumano: no se aplica ningún resultado de la carta.');
    return;
  }
  const side = nx > no ? 'X' : 'O';
  yield this.announce(null, `Mayoría ${side} (${side === 'X' ? 'subjetiva' : 'objetiva'}): se aplica el resultado "${side} =" de «${card.t}».`);
  const h = FOOL[card.id + ':' + side];
  if (h) yield* h.call(this, chief, card);
  else yield this.announce(null, '(Efecto sin implementar: ' + card.id + ':' + side + ')');
};

// ---------- utilidades de efectos ----------
P.flipEndgameKing = function* () { if (this.endgame !== 'king') { this.endgame = 'king'; yield this.announce(null, 'La ficha de final pasa a la cara Competitiva (rey).'); } };
P.flipLearningRedeye = function* () { if (this.learning !== 'redeye') { this.learning = 'redeye'; yield this.announce(null, 'La ficha de aprendizaje pasa a «ojo rojo» (máquina).'); } };
P.stealMedallion = function* (chief, prompt) {
  const owned = Object.keys(this.medallions).filter(k => this.medallions[k] && this.medallions[k] !== chief && !['guardian', 'panspermia'].includes(k) && !k.startsWith('seedship_') && !Object.keys(this.medallions).some(j => this.medallions[j] === chief && this.medClass(j) === this.medClass(k)));
  if (!owned.length) return null;
  const k = yield this.ask(chief, 'medallion', prompt || 'Roba un Medallón:', owned.map(m => ({ v: m, label: `${m} (de ${NM(this.medallions[m])})` })));
  this.medallions[k] = chief; yield this.announce(chief, `${NM(chief)} roba el Medallón «${k}».`); return k;
};
P.takeNuggetFrom = function* (chief, includeBow, includeOthers) {
  const opts = [];
  if (includeBow) this.ship.bow.forEach((n, i) => opts.push({ v: { bow: i }, label: 'Nugget en la proa' }));
  if (includeOthers) for (const id of IDEO_IDS) if (id !== chief) this.mats[id].shadows.nuggets.forEach((n, i) => opts.push({ v: { mat: id, i }, label: 'Nugget de ' + NM(id) }));
  if (!opts.length) return null;
  const r = yield this.ask(chief, 'nugget', 'Elige un Nugget:', opts);
  const n = r.bow != null ? this.ship.bow.splice(r.bow, 1)[0] : this.mats[r.mat].shadows.nuggets.splice(r.i, 1)[0];
  this.mats[chief].shadows.nuggets.push(n); return n;
};
P.becomeCommander = function* (ideo) {
  const c = this.awakeCyborg(ideo); if (!c) return false;
  const old = this.commander; if (old === ideo) return true;
  if (old) { this.mats[old].shadows.star = false; this.addStress(old, -this.stressOf(old)); }
  this.commander = ideo; this.commanderCyb = c.id; this.mats[ideo].shadows.star = true;
  yield this.announce(ideo, `${c.name} (${NM(ideo)}) es el nuevo Comandante.`); return true;
};
P.chooseBlueprint = function* (who, prompt, filter) {
  const bps = this.ship.bps.filter(filter || (() => true));
  if (!bps.length) return null;
  return yield this.ask(who, 'blueprint', prompt, bps.map(b => ({ v: b.shape, label: b.shape + (b.fat ? ' (grueso)' : ' (delgado)') })));
};

// ---------- Efectos X/O (Experimentos temerarios) ----------
const FOOL = {
  'ISE01:X': function* (ch) { const c = SHAPES.filter(s => this.goo[s].state !== 'domesticated' && this.ship.bps.find(b => b.shape === s)); if (!c.length) return; const s = yield this.ask(ch, 'gooShape', 'Crea y domestica un Goo:', c.map(x => ({ v: x, label: x }))); this.killGoo(s); this.domesticateGoo(s, ch); yield this.announce(ch, `Goo ${s} creado y domesticado por ${NM(ch)}.`); },
  'ISE01:O': function* (ch) {
    const lost = SHAPES.filter(s => !this.ship.bps.find(b => b.shape === s));
    if (!lost.length || !this.ship.shields.length) { yield this.announce(ch, 'No hay Escudo que descartar o Blueprint perdido que restaurar.'); return; }
    const sh = yield this.ask(ch, 'shield', 'Descarta un Escudo:', this.ship.shields.map(s => ({ v: s.color, label: 'Escudo ' + NM(s.color) })));
    const bp = yield this.ask(ch, 'restore', 'Restaura (delgado) el Blueprint:', lost.map(x => ({ v: x, label: x })));
    yield* this.loseShield(this.ship.shields.find(s => s.color === sh), false);
    yield* this.restoreBlueprint(bp);
  },
  'ISE02:X': function* (ch) { this.ship.funding = 'ubermensch'; yield this.announce(null, 'Financiación: übermensch.'); },
  'ISE02:O': function* (ch) {
    const opts = this.ship.shields.map(s => ({ v: { sh: s.color }, label: 'Escudo ' + NM(s.color) }));
    if (!opts.length) for (const b of this.ship.bps) opts.push({ v: { bp: b.shape }, label: b.shape });
    if (!opts.length) return;
    const r = yield this.ask(ch, 'jettison', 'Descarta 1 Blueprint (Escudo si es posible) para ganar 1 paso de combustible:', opts);
    if (r.sh) yield* this.loseShield(this.ship.shields.find(s => s.color === r.sh), false); else yield* this.loseBlueprint(r.bp, 'jettison');
    this.addFuel(1);
  },
  'ISE04:X': function* () { yield* this.flipEndgameKing(); },
  'ISE04:O': function* () { this.ship.batteriesFull = true; this.ship.charge = 6; yield this.announce(null, 'Las baterías están siempre completamente cargadas.'); },
  'ISE06:X': function* (ch) { yield* this.becomeCommander(ch); yield* this.stealMedallion(ch); },
  'ISE06:O': function* (ch) { yield* this.takeNuggetFrom(ch, false, true); yield* this.flipEndgameKing(); },
  'ISJ01:X': function* () { yield* this.flipEndgameKing(); },
  'ISJ01:O': function* () { yield* this.flipLearningRedeye(); },
  'ISJ02:X': function* () { yield* this.flipLearningRedeye(); },
  'ISJ02:O': function* (ch) {
    const males = Object.values(this.cyborgs).filter(c => c.sex === 'M' && c.loc === 'jar');
    if (!males.length) return;
    const m = yield this.ask(ch, 'decantMale', 'Decanta un varón (Edad 0) con celda de Embarazo:', males.map(c => ({ v: c.id, label: `${c.name} (${NM(c.ideo)})` })));
    const c = this.cyborgs[m]; c.hermaphrodite = true; yield* this.bearNewborn(c);
  },
  'ISL01:X': function* () { yield* this.flipEndgameKing(); },
  'ISL01:O': function* (ch) {
    const aw = this.liveCybs().filter(c => c.loc === 'slot' && !c.posthuman); if (!aw.length) return;
    const c = yield this.ask(ch, 'toJars', 'Devuelve un Cyborg Despierto a las Jars:', aw.map(c => ({ v: c.id, label: `${c.name} (${NM(c.ideo)})` })));
    const cy = this.cyborgs[c]; this.mats[cy.mat].slots[cy.slot].cyb = null; cy.loc = 'jar'; cy.mat = null; cy.slot = null; this.unassign(cy.ideo);
    if (this.commanderCyb === cy.id) { this.commanderCyb = null; this.needElection = 'commanderDied'; }
  },
  'ISL02:X': function* () { yield* this.flipLearningRedeye(); },
  'ISL02:O': function* () { this.ship.funding = 'ubermensch'; yield this.announce(null, 'Financiación: übermensch.'); },
  'ISW01:X': function* () { yield* this.flipEndgameKing(); },
  'ISW01:O': function* () { for (const id of IDEO_IDS) if (this.earthData[id] && !this.earthData[id].lost) this.earthData[id].faceup = true; /* un Earth Data perdido con sus Ricettacolos (E4) ya no existe */ yield this.announce(null, 'Todos los Earth Data se revelan (sin Medallón de difusión).'); },
  'ISW05:X': function* () { yield* this.flipEndgameKing(); },
  'ISW05:O': function* (ch) {
    const pickable = SHAPES.filter(s => this.decks[s].length).flatMap(s => this.decks[s].map(c => ({ v: { s, uid: c.uid }, label: `${c.t} (${s})` })));
    if (!pickable.length) { yield this.announce(ch, 'No queda ninguna carta en los mazos: el resultado no tiene efecto.'); return; }   // sin mazos (formas perdidas, E4b) no hay nada que examinar
    const sh = yield this.ask(ch, 'deckPick', 'Examina los mazos: investiga la carta que quieras (0 Estrés).', pickable);
    const i = this.decks[sh.s].findIndex(c => c.uid === sh.uid); const card = this.decks[sh.s].splice(i, 1)[0];
    yield* this.placeResearched(ch, card);
  },
};
// Coloca una Workcell investigada en el playmat del investigador
P.placeResearched = function* (ideo, card) {
  const d = yield* this.placeResearchedCard(ideo, card);
  if (!d) { card.loc = 'deck'; this.decks[card.shape].push(card); }
};
P.restoreBlueprint = function* (shape) {
  const order = ['engine', 'batteries', 'jars', 'life', 'wardens'];
  const bp = { shape, fat: false, goo: false, cells: {} };
  this.ship.bps.push(bp); this.ship.bps.sort((a, b) => order.indexOf(a.shape) - order.indexOf(b.shape));
  if (this.lostShapes) delete this.lostShapes[shape];
  const all = DATA[shape].map(c => this.makeWorkcell(c)); const sh = this.shuffle(all);
  this.market[shape] = [sh.shift(), sh.shift(), sh.shift()]; this.decks[shape] = sh;
  // restaurar ranuras destruidas por ese Blueprint
  if (shape === 'jars') for (const id of IDEO_IDS) this.unbustSlot(id, 0);
  if (shape === 'life') for (const id of IDEO_IDS) this.unbustSlot(id, 1);
  yield this.announce(null, `Blueprint «${shape}» restaurado (delgado) con su mazo.`);
  this.noteDryMass();
};

// ---------- Efectos de impacto de las Workcells (texto T) ----------
const EFFECT = {
  ISE03: function* (ch) {
    if (this.ship.ignitedNow) { yield this.announce(ch, 'Reber Nozzle: el motor está ignitado; sin efecto.'); return; }
    const cs = IDEO_IDS.flatMap(i => this.wcsOnMat(i)).filter(w => w.radio);
    if (!cs.length) return;
    const w = cs.length === 1 ? cs[0] : yield this.ask(ch, 'radioCard', 'Mueve una cúpula de radio a la ubicación de Exodus:', cs.map(c => ({ v: c, label: `${c.t} (cúpula ${NM(c.radio)})` })));
    this.radios.push({ ideo: w.radio, pos: this.ship.pos }); this.ideos[w.radio].radioDome = { where: 'map' }; w.radio = null; yield this.announce(null, 'Se envía una señal de radio hacia la Tierra.');
  },
  ISE05: function* (ch) {
    const st = this.ship.orbitStar; if (!st || !this.hasGoldilocks(st)) { yield this.announce(ch, 'Deep Hot Fusion: Exodus no está en órbita de una Goldilocks.'); return; }
    if (this.terraCount(st) >= 2) { yield this.announce(ch, 'Deep Hot Fusion: la terraformación ya se hizo 2 veces (I3b).'); return; }
    if (!this.canDischarge(1)) { yield this.announce(ch, 'Baterías insuficientes.'); return; }
    if (!(yield this.askYesNo(ch, 'deepHotFusion', 'Deep Hot Fusion («puede»): ¿descargar las baterías 1 paso y expulsar el motor para aumentar 1 gota la hidratación de la Goldilocks?'))) return;
    this.discharge(1); yield* this.loseBlueprint('engine', 'jettison'); yield* this.addDrop(st);
  },
  ISE07: function* () { this.dozyearFlags.noLicErosion = true; yield this.announce(null, 'Este Dozyear, entrar en una LIC crea Nuggets pero no erosiona Blueprints.'); },
  ISE08: function* () { this.gooPassive = { dozyear: this.dozyear }; yield this.announce(null, 'Este Dozyear el Goo no puede matar ni comer.'); },
  ISE09: function* (ch) { yield* this.takeNuggetFrom(ch, true, true); },
  ISB01: function* () { const n = this.addNuggetToBow(); if (n) yield this.announce(null, 'Un Nugget del Cosmos pasa a la proa.'); },
  ISB02: function* (ch) { yield* this.snapshotRange(10, ch); },
  ISB03: function* (ch) { yield* this.slenderPick(ch); },
  ISL08: function* (ch) { yield* this.slenderPick(ch); },
  ISB04: function* () { this.ship.charge = 6; yield this.announce(null, 'Baterías cargadas a 6.'); },
  ISB05: function* (ch) { if (this.canDischarge(1)) { this.discharge(1); this.ship.fieldBubble = (this.ship.fieldBubble || 0) + 1; yield this.announce(null, '+1 a todas las tiradas de riesgo de plasma este Dozyear.'); } },
  ISB06: function* (ch) {
    const opts = []; for (const id of IDEO_IDS) if (id !== ch) for (const s of SHAPES) if (this.mats[id].shadows.aug[s] && !this.mats[ch].shadows.aug[s]) opts.push({ v: s, label: `${s} de ${NM(id)}` });
    if (!opts.length) return; const s = yield this.ask(ch, 'augCopy', 'Copia un Aumento:', opts); this.grantAug(ch, s); yield* this.checkPosthumanByAug();
  },
  ISB07: function* (ch) { yield* this.takeNuggetFrom(ch, true, true); yield* this.flipLearningRedeye(); },
  ISB08: function* (ch) { this.ship.alert = 'red'; for (const g of this.goos.slice()) if (this.goo[g.shape].state !== 'domesticated') this.killGoo(g.shape); yield this.announce(null, 'Alerta roja. Todo el Goo no domesticado a bordo muere.'); if (yield* this.awardMed('champion', ch)) yield this.announce(ch, 'Medallón Campeón para ' + NM(ch) + '.'); },
  ISB09: function* (ch) { if (!this.canDischarge(1)) return; if (this.ideos[ch].radioDome.where !== 'jar') { yield this.announce(ch, 'No tienes cúpula de radio disponible.'); return; } this.discharge(1); this.radios.push({ ideo: ch, pos: this.ship.pos }); this.ideos[ch].radioDome = { where: 'map' }; yield this.announce(null, 'Señal enviada hacia la Tierra.'); },
  ISJ03: function* (ch, card, ctx) { yield* this.flipEndgameKing(); const f = ctx.workcell; this.mats[f.mat].wisdomYoung = true; yield this.announce(null, 'Los Cyborgs de este playmat tienen su Sabiduría aun siendo jóvenes.'); },
  ISJ04: function* (ch) { const aw = this.liveCybs().filter(c => c.loc === 'slot'); if (!aw.length) return; const c = yield this.ask(ch, 'sangre', 'Elige un Cyborg que no envejecerá ni hará tirada de desgaste:', aw.map(c => ({ v: c.id, label: c.name }))); this.sangrecytes = c; },
  ISJ05: function* () { this.dozyearFlags.podBonus = (this.dozyearFlags.podBonus || 0) + 1; this.dozyearFlags.arrivalNoNuggets = true; yield this.announce(null, 'Este Dozyear: +1 a la tirada de pod relativista y la Llegada no necesita Nuggets.'); },
  ISJ06: function* (ch) { if (this.ship.speed > 1 && this.canDischarge(1)) { this.discharge(1); this.setSpeed(this.ship.speed - 1); yield this.announce(null, 'Exodus decelera 1 paso.'); } },
  ISJ07: function* (ch) { if (ch !== this.commander) yield* this.becomeCommander(ch); yield* this.flipLearningRedeye(); },
  ISJ08: function* (ch, card) { yield* this.podLaunch(ch, card, { needIgnited: true }); },
  ISL07: function* (ch, card) { yield* this.podLaunch(ch, card, { needIgnited: true }); },
  ISW03: function* (ch, card) { yield* this.podLaunch(ch, card, { discharge: 1 + this.ship.speed }); },
  ISJ09: function* (ch) {
    const c = Object.values(this.cyborgs).filter(x => x.loc === 'jar' && !this.isIdeoAwake(x.ideo)); if (!c.length) return;
    const pk = yield this.ask(ch, 'decant', 'Decanta un Cyborg que se convierte en Comandante (no Huérfano):', c.map(x => ({ v: x.id, label: `${x.name} (${NM(x.ideo)})` })));
    const cy = this.cyborgs[pk]; const free = this.mats[cy.ideo].slots.findIndex(s => !s.busted && !s.cyb);
    if (free < 0) return; const mat = this.mats[cy.ideo];
    for (const w of mat.slots[free].wcs.slice()) yield* this.discardWorkcell(w, false, 'descartada');
    cy.loc = 'slot'; cy.mat = cy.ideo; cy.slot = free; mat.slots[free].cyb = cy; cy.orphan = false; cy.age = 1; cy.newborn = false;
    yield* this.becomeCommander(cy.ideo);
    for (let k = 0; k < 2; k++) {
      const wcs = IDEO_IDS.filter(i => i !== cy.ideo).flatMap(i => this.wcsOnMat(i)).filter(w => !w.tokens || !w.tokens.length);
      const dests = mat.slots.map((s, i) => ({ s, i })).filter(({ s }) => !s.busted && !s.cyb && s.wcs.length < 2);
      if (!wcs.length || !dests.length) break;
      const pk2 = yield this.ask(cy.ideo, 'stealWc', 'Mueve una Workcell de otro playmat al tuyo (o ninguna):', [{ v: null, label: 'Ninguna' }].concat(wcs.map(w => ({ v: w, label: w.t }))));
      if (!pk2) break; this.removeWorkcellFromSlot(pk2); const d = dests[0]; this.placeWorkcell(pk2, cy.ideo, d.i);
    }
  },
  ISL03: function* () { for (const i of IDEO_IDS) this.addStress(i, -1 * (this.stressOf(i) > 0 ? 1 : 0)); yield this.announce(null, 'Cada ideología pierde 1 Estrés.'); },
  ISL04: function* (ch) { yield* this.stealMedallion(ch); const o = yield this.ask(ch, 'flipChit', '¿Voltear una ficha de estado?', [{ v: null, label: 'No' }, { v: 'learning', label: 'Aprendizaje' }, { v: 'endgame', label: 'Final' }]); if (o === 'learning') { this.learning = this.learning === 'blueeye' ? 'redeye' : 'blueeye'; } else if (o === 'endgame') { this.endgame = this.endgame === 'coop' ? 'king' : 'coop'; } },
  ISL05: function* () { this.autoMother = this.dozyear; yield this.announce(null, 'Este Dozyear todas las tiradas de Maternidad tienen éxito.'); },
  ISL06: function* (ch) {
    const aw = this.awakeIdeos(); if (!aw.length) return;
    const t = yield this.ask(ch, 'courtesan', 'Elige una ideología Despierta que pierde todo su Estrés:', ideoOpts(aw));
    this.addStress(t, -this.stressOf(t));
    if (this.ideos[t].ringAvailable && this.commanderLaw() !== 'polycule') { yield* this.marriageProposal(t); }
  },
  ISL09: function* (ch) {
    const o = this.liveCybs().filter(c => c.orphan); if (!o.length) return;
    const pk = yield this.ask(ch, 'orphan', 'Quita la ficha de Huérfano a:', o.map(c => ({ v: c.id, label: c.name })));
    const c = this.cyborgs[pk]; c.orphan = false;
    const a = SHAPES.filter(s => !this.mats[c.ideo].shadows.aug[s]); if (a.length) { const s = yield this.ask(c.ideo, 'aug', 'Elige un Aumento:', a.map(x => ({ v: x, label: x }))); this.grantAug(c.ideo, s); yield* this.checkPosthumanByAug(); }
  },
  ISW02: function* () { this.ship.ramjet = true; yield this.announce(null, 'Bussard Ramjet activo: puede descargar las baterías 3 pasos para cambiar la velocidad 1 paso sin quemar combustible.'); },
  ISW04: function* (ch) { if (yield* this.deployZeppelins(ch)) return; yield* this.moveDustbug(ch); },
  ISW06: function* (ch) {
    const dests = this.mats[ch].slots.map((s, i) => ({ s, i })).filter(({ s }) => !s.busted && !s.cyb && s.wcs.length < 2);
    const wcs = IDEO_IDS.flatMap(i => this.wcsOnMat(i)); if (!dests.length || !wcs.length) return;
    const w = yield this.ask(ch, 'moveWc', 'Mueve una Workcell a una de tus ranuras:', wcs.map(w => ({ v: w, label: w.t })));
    const d = yield this.ask(ch, 'moveWcDest', 'Ranura de destino:', dests.map(x => ({ v: x.i, label: 'Ranura ' + (x.i + 1) })));
    this.removeWorkcellFromSlot(w); this.placeWorkcell(w, ch, d);
  },
  ISW07: function* (ch) { this.dozyearFlags.lic2nuggets = ch; yield this.announce(null, 'Este Dozyear, los Blueprints erosionados por una LIC dan 2 Nuggets y el extra es para ' + NM(ch) + '.'); },
  ISW08: function* (ch) {
    const mine = this.wcsOnMat(ch), theirs = IDEO_IDS.filter(i => i !== ch).flatMap(i => this.wcsOnMat(i));
    if (!mine.length || !theirs.length) return;
    const a = yield this.ask(ch, 'swapMine', 'Elige una Workcell tuya para intercambiar:', mine.map(w => ({ v: w, label: w.t })));
    const b = yield this.ask(ch, 'swapTheirs', 'Elige la Workcell ajena:', theirs.map(w => ({ v: w, label: `${w.t} (${NM(w.mat)})` })));
    const fa = this.findWorkcell(a.uid), fb = this.findWorkcell(b.uid);
    this.removeWorkcellFromSlot(a); this.removeWorkcellFromSlot(b); this.placeWorkcell(a, fb.mat, fb.slot); this.placeWorkcell(b, fa.mat, fa.slot);
    // Reorganizar Blueprints (opcional): intercambiar dos adyacentes
    if (this.ship.bps.length > 1) {
      const o = [{ v: null, label: 'No' }]; for (let i = 0; i + 1 < this.ship.bps.length; i++) o.push({ v: i, label: `Intercambiar ${this.ship.bps[i].shape} y ${this.ship.bps[i + 1].shape}` });
      const s = yield this.ask(ch, 'rearrange', '¿Reorganizar Blueprints?', o);
      if (s != null) { const t = this.ship.bps[s]; this.ship.bps[s] = this.ship.bps[s + 1]; this.ship.bps[s + 1] = t; }
    }
  },
  ISW09: function* () { this.dozyearFlags.noFlare = true; yield this.announce(null, 'Este Dozyear no se hacen tiradas de Llamarada/Escombros.'); },
  // Agendas: planetas habitables este Dozyear
  ISA01: function* () { this.dozyearFlags.habit = 'phoenix'; yield this.announce(null, 'Este Dozyear todos los planetas alrededor de enanas blancas son habitables.'); },
  ISA02: function* () { this.dozyearFlags.habit = 'flare'; yield this.announce(null, 'Este Dozyear todos los planetas alrededor de estrellas de llamarada son habitables.'); },
  ISA03: function* () { this.dozyearFlags.habit = 'debris'; yield this.announce(null, 'Este Dozyear todos los planetas en sistemas con disco de escombros son habitables.'); },
  ISA04: function* () { this.dozyearFlags.habit = 'carbon'; yield this.announce(null, 'Este Dozyear todos los planetas alrededor de enanas marrones son habitables.'); },
  ISA05: function* () { this.dozyearFlags.habit = 'waterworld'; yield this.announce(null, 'Este Dozyear todos los planetas con 3+ gotas son habitables.'); },
};
P.dozyearFlags = {};
P.slenderPick = function* (ch) {
  const fat = this.ship.bps.filter(b => b.fat); if (!fat.length) return;
  const s = yield this.ask(ch, 'slender', 'Esbeltece un Blueprint grueso:', fat.map(b => ({ v: b.shape, label: b.shape })));
  yield* this.slenderize(s, ch);
};
// Aplica el efecto de una Workcell con éxito. Los Experimentos temerarios pasan por foolhardy().
P.applyCardEffect = function* (card, chief, ctx) {
  if (card.nugget) { yield* this.foolhardy(card, chief); return; }
  const f = EFFECT[card.id];
  if (f) yield* f.call(this, chief, card, ctx);
  else yield this.announce(null, '(Efecto sin implementar: ' + card.id + ')');
};
// Ambas ranuras (X/O) y de texto T cubiertas: ver FOOL y EFFECT.
P._FOOL = FOOL; P._EFFECT = EFFECT;

if (typeof module !== 'undefined' && module.exports) module.exports = IS;
})(typeof self !== 'undefined' ? self : this);
