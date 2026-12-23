/* Interstellar — nave: Blueprints, Escudos, Nuggets, combustible/velocidad/baterías, pérdidas (E1-E4), Goo (H3/H4). */
(function (root) {
'use strict';
const IS = (typeof require !== 'undefined' && typeof module !== 'undefined') ? (require('./core.js'), require('./rules.js'), require('./phases1.js')) : root.IS;
const { Game, IDEO_IDS, SHAPES, FUEL_TRACK } = IS;
const P = Game.prototype;
const NM = id => IS.IDEOS.find(i => i.id === id).name;

// ---------- Masa seca (E1) ----------
P.dryMass = function () { return (this.ship.bps.reduce((a, b) => a + (b.fat ? 2 : 1), 0) + this.ship.shields.length) * 40; };
P.dryMassUnits = function () { return this.dryMass() / 40; };
// Avisos "When first visible" a 200/120/40 t: se acumulan y el Comandante resuelve (E4a)
P.noteDryMass = function () {
  const m = this.dryMass();
  for (const th of [200, 120, 40]) if (m <= th && !this.ship.dryNoticesDone[th]) { this.ship.dryNoticesDone[th] = true; this.ship.pendingNotices = (this.ship.pendingNotices || 0) + 1; }
};
// ---------- Baterías (H2a) ----------
P.chargeOf = function () { return this.ship.charge; };
P.canDischarge = function (n) { return this.ship.charge - n >= 1; };
P.discharge = function (n) { if (this.ship.batteriesFull) return; /* ISE04 «O»: sin dados de carga las baterías siempre están completamente cargadas (el coste de descarga se paga pero nunca baja) */ this.ship.charge = Math.max(1, this.ship.charge - n); };
P.hasBatteries = function () { return !!this.ship.bps.find(b => b.shape === 'batteries'); };
// ---------- Combustible/velocidad ----------
P.fuelNow = function () { return this.ship.fuel; };          // índice 0..6
P.hasEngine = function () { return !!this.ship.bps.find(b => b.shape === 'engine'); };
P.burnFuel = function (n) { this.ship.fuel = Math.max(0, this.ship.fuel - n); };
P.addFuel = function (n) { this.ship.fuel = Math.min(FUEL_TRACK.length - 1, this.ship.fuel + n); };
P.setSpeed = function (v) { this.ship.speed = Math.max(0, Math.min(4, v)); };

// ---------- Nuggets ----------
P.nuggetFromCosmos = function () { const i = this.cosmos.findIndex(n => true); if (i < 0) return null; return this.cosmos.splice(i, 1)[0]; };
P.addNuggetToBow = function () { const n = this.nuggetFromCosmos(); if (n) this.ship.bow.push(n); return n; };

// ---------- Orden de proa ----------
P.foremost = function () {   // último elemento de popa→proa: escudos antes que el Blueprint de proa
  if (this.ship.shields.length) return { type: 'shield', ref: this.ship.shields[this.ship.shields.length - 1] };
  if (this.ship.bps.length) return { type: 'bp', ref: this.ship.bps[this.ship.bps.length - 1] };
  return null;
};
// Erosión: pierde el elemento de proa y se sustituye por un Nugget del Cosmos (E3)
P.erode = function* (n, cause, opts) {
  opts = opts || {};
  for (let i = 0; i < n; i++) {
    const f = this.foremost(); if (!f) return;
    yield this.announce(null, `Erosión (${cause}): se pierde ${f.type === 'shield' ? 'el Escudo ' + f.ref.color : 'el Blueprint ' + f.ref.shape}.`);
    if (f.type === 'shield') yield* this.loseShield(f.ref, true); else yield* this.loseBlueprint(f.ref.shape, cause);
    if (!opts.noNugget) { const nug = this.addNuggetToBow(); if (nug) yield this.announce(null, 'Un Nugget del Cosmos pasa a la proa de Exodus.'); }
    if (this.hasWWNugget && this.hasWWNugget()) {}
  }
};
// ---------- Pérdida de un Escudo (E4a, E4d) ----------
P.loseShield = function* (sh, eroded) {
  this.ship.shields = this.ship.shields.filter(s => s !== sh);
  if (!eroded) yield this.announce(sh.color, `El Escudo ${NM(sh.color)} se descarta y vuelve a su playmat.`);   // la erosión ya se anunció en erode()
  if (sh.cells) for (const k in sh.cells) { const w = sh.cells[k].worker; if (w) { yield* this.killWorkersWhere(a => a.k === 'maint' && a.shape === 'shield' && a.color === sh.color, 'Escudo perdido'); } }
  const m = this.mats[sh.color];
  // el Escudo se coloca en la ranura derecha de su playmat (Busted)
  yield* this.bustSlot(sh.color, 2, { rescue: true, shield: true });
  if (eroded) {
    if (!this.medallions.guardian) { yield* this.awardMed('guardian', sh.color); yield this.announce(sh.color, `${NM(sh.color)} recibe el Medallón Guardián (primer Escudo erosionado).`); }
    yield* this.medalAnnounce('watchdog', sh.color, `${NM(sh.color)} recibe el Medallón Perro Guardián (último Escudo erosionado).`);
  }
  this.noteDryMass();
};
// ---------- Busting de Slots (E4d) ----------
// Commander Rescue (E4c): solo si el Blueprint se pierde por erosión de Escudo o descarte.
P.bustSlot = function* (matId, idx, o) {
  o = o || {};
  const m = this.mats[matId]; const s = m.slots[idx];
  if (s.busted) { if (o.shield) s.shield = true; return; }
  const cyb = s.cyb;
  let rescued = false;
  if (cyb && o.rescue) {
    const dest = m.slots.map((x, i) => ({ x, i })).filter(({ x, i }) => i !== idx && !x.busted && !x.cyb && x.wcs.length === 0);
    const destTrash = m.slots.map((x, i) => ({ x, i })).filter(({ x, i }) => i !== idx && !x.busted && !x.cyb && x.wcs.length > 0 && x.wcs.every(w => this.trashable(w)));   // B6b: solo se pueden eliminar Workcells SIN fichas
    if (dest.length || destTrash.length) {
      const opts = [{ v: null, label: 'No rescatar' }];
      for (const d of dest) opts.push({ v: { to: d.i }, label: `Rescatar a ${cyb.name} → ranura ${d.i + 1}` });
      for (const d of destTrash) opts.push({ v: { to: d.i, trash: true }, label: `Rescatar a ${cyb.name} → ranura ${d.i + 1} (descartando sus Workcells)` });
      const r = yield this.ask(this.helmIdeo(), 'rescue', `Rescate del Comandante: ${cyb.name} está en una ranura que se pierde.`, opts);
      if (r) {
        if (r.trash) for (const w of m.slots[r.to].wcs.slice()) yield* this.discardWorkcell(w, true, 'descartada por rescate');   // B6b/glosario Discard: la eliminación es voluntaria, sus Trabajadores vuelven al trapecio
        s.cyb = null; m.slots[r.to].cyb = cyb; cyb.slot = r.to; rescued = true;
        yield this.announce(null, `${cyb.name} es rescatado a la ranura ${r.to + 1}.`);
      }
    }
  }
  // La ranura queda busted: mueren Trabajadores y se descartan Workcells
  if (s.cyb && !rescued) { const c = s.cyb; s.cyb = null; c.loc = 'slot'; c.mat = matId; c.slot = idx; yield* this.killCyborg(c, 'ranura destruida'); }
  for (const w of s.wcs.slice()) yield* this.discardWorkcell(w, false, 'ranura destruida');
  s.busted = true; if (o.shield) s.shield = true;
};
P.unbustSlot = function (matId, idx) { const s = this.mats[matId].slots[idx]; s.busted = false; s.shield = false; };

// ---------- Pérdida de Blueprint (E4) ----------
P.loseBlueprint = function* (shape, cause) {
  const bi = this.ship.bps.findIndex(b => b.shape === shape); if (bi < 0) return;
  const bp = this.ship.bps[bi];
  // a) Se descarta con lo que tenga encima; Trabajadores en sus celdas mueren
  yield* this.killWorkersWhere(a => (a.k === 'maint' && a.shape === shape) || (a.k === 'goo' && a.shape === shape), 'Blueprint perdido');
  this.ship.bps.splice(bi, 1);
  if (bp.goo) { this.goos = this.goos.filter(g => g.shape !== shape); this.goo[shape] = { state: 'pile' }; }
  yield this.announce(null, `Blueprint «${shape}» perdido.`);
  // b) mercado
  for (let r = 0; r < 3; r++) this.market[shape][r] = null;
  this.decks[shape] = [];
  // c) Workcells y Agenda de esa forma
  for (const id of IDEO_IDS) for (const w of this.wcsOnMat(id)) if (w.shape === shape) yield* this.discardWorkcell(w, false, 'forma perdida');
  this.decks[shape] = this.decks[shape].filter(c => false);   // las descartadas quedan fuera de juego (la forma ya no existe)
  // E4c: «Eliminare tutte le Workcell e le Carte Agenda con un progetto di Workcell di un Progetto perso»: también la Agenda aún en la mano del Comandante y las del mazo de Agenda
  if (this.commanderAgenda && this.commanderAgenda.shape === shape) this.commanderAgenda = null;
  this.agenda = this.agenda.filter(c => c.shape !== shape);
  this.lostShapes = (this.lostShapes || {}); this.lostShapes[shape] = true;
  // d) efectos específicos
  if (shape === 'jars') {
    for (const id of IDEO_IDS) yield* this.bustSlot(id, 0, { rescue: cause === 'jettison' });
    for (const c of Object.values(this.cyborgs)) if (c.loc === 'jar') { c.loc = 'dead'; this.soylent.push(c.id); yield* this.checkFounder(c.ideo); }
    for (const id of IDEO_IDS) { if (this.ideos[id].radioDome.where === 'jar') this.ideos[id].radioDome = { where: 'lost' }; const ed = this.earthData[id]; if (ed && !ed.faceup) { ed.lost = true; } }
    yield this.announce(null, 'Jars perdido: los embriones, cúpulas y Earth Data boca abajo se pierden; las ranuras izquierdas quedan destruidas.');
  }
  if (shape === 'life') { for (const id of IDEO_IDS) yield* this.bustSlot(id, 1, { rescue: cause === 'jettison' }); yield this.announce(null, 'Soporte vital perdido: las ranuras centrales de todos los playmats quedan destruidas.'); }
  if (shape === 'engine') { this.ship.fuel = 0; this.ship.ignited = false; yield this.announce(null, 'Motor perdido: todo el combustible se pierde.'); }
  if (shape === 'batteries') { this.ship.charge = 0; }
  this.noteDryMass();
  // Nuggets: se mueven delante del siguiente Blueprint (implícito en this.ship.bow)
};

// ---------- Esbeltez (E1c) y Escudos opcionales (E1d) ----------
P.slenderize = function* (shape, chief, opts) {
  opts = opts || {};
  const bp = this.ship.bps.find(b => b.shape === shape); if (!bp || !bp.fat) return false;
  bp.fat = false; bp.cells = bp.cells || {};
  yield this.announce(chief, `El Blueprint «${shape}» se vuelve delgado (esbelto).`);
  // Trabajadores en celdas gruesas que ya no existen: el Comandante los reasigna (E1c)
  const valid = new Set(this.maintCells(bp).map(c => c.id));
  for (const id of IDEO_IDS) {
    const a = this.assign[id];
    if (a && a.k === 'maint' && a.shape === shape && !valid.has(a.cell)) {
      if (this.taskDone && this.taskDone[id]) continue;   // E1c: solo los que NO han cumplido aún su Compito
      this.releaseCell(id);
      // E1c: «un nuovo Compito di Manutenzione non occupato, incluso il Nuovo Progetto Snello»: cualquier celda libre de cualquier Blueprint o Escudo
      const isCyb = this.workerOf(id).kind === 'cyborg'; const free = [];
      for (const b of this.ship.bps) { if (b.goo) continue; for (const c of this.maintCells(b)) if (!c.worker && !(c.id === 'decant' && isCyb)) free.push({ v: { k: 'maint', shape: b.shape, cell: c.id }, label: `${b.shape}: ${c.name}` }); }
      for (const sh of this.ship.shields) for (const c of this.shieldCells(sh)) if (!c.worker) free.push({ v: { k: 'maint', shape: 'shield', color: sh.color, cell: c.id }, label: `Escudo ${sh.color}: ${c.name}` });
      if (free.length) { const as = yield this.ask(this.helmIdeo(), 'reassignCell', `El Comandante reasigna al Trabajador de ${NM(id)} a una celda de Mantenimiento libre.`, free); this.assign[id] = Object.assign({}, as); this.occupyCell(as, id); }
    }
  }
  if (!opts.noShield) {
    const avail = IDEO_IDS.filter(i => !this.ship.shields.find(s => s.color === i) && this.mats[i].slots[2].busted && this.mats[i].slots[2].shield);
    if (avail.length) {
      const sel = yield this.ask(chief, 'addShield', 'Ingeniero Jefe: ¿añadir un Escudo a la proa?', [{ v: null, label: 'No (la nave se aligera)' }].concat(avail.map(i => ({ v: i, label: 'Escudo ' + NM(i) }))));
      if (sel) { this.ship.shields.push({ color: sel }); this.unbustSlot(sel, 2); yield this.announce(sel, `Escudo ${NM(sel)} a la proa; la ranura derecha de ${NM(sel)} se reactiva.`); }
    }
  }
  this.noteDryMass();
  return true;
};

// ---------- Avisos de masa (E4a) ----------
P.resolveNotices = function* () {
  while (this.ship.pendingNotices > 0) {
    this.ship.pendingNotices--;
    const o = [{ v: null, label: 'Nada' }];
    if (this.ship.speed < 4) o.push({ v: 'up', label: 'Velocidad +1' });
    if (this.ship.speed > 0) o.push({ v: 'down', label: 'Velocidad −1' });
    // E4a: «spostare l'astronave di 1 spazio (avanti o indietro, senza cambiare direzione)»: avanti = hacia donde mira, atrás = el espacio del que vino
    const sh = this.ship; const nb = this.map.adj[sh.pos] || [];
    const fwd = sh.facing != null && nb.indexOf(sh.facing) >= 0 ? sh.facing : null; const back = sh.prev != null && nb.indexOf(sh.prev) >= 0 ? sh.prev : null;
    if (fwd != null) o.push({ v: { move: fwd, dir: 'fwd' }, label: 'Mover la nave 1 espacio hacia delante → ' + fwd, node: fwd });
    if (back != null && back !== fwd) o.push({ v: { move: back, dir: 'back' }, label: 'Mover la nave 1 espacio hacia atrás → ' + back, node: back });
    const r = yield this.ask(this.helmIdeo(), 'massNotice', 'Aviso de masa seca: cambia la velocidad 1 paso o mueve la nave 1 espacio (no es ignición).', o);
    if (r === 'up') this.setSpeed(this.ship.speed + 1); else if (r === 'down') this.setSpeed(this.ship.speed - 1);
    else if (r && r.move != null) {
      const old = this.ship.pos; this.ship.hist = this.ship.hist || [];
      if (r.dir === 'back') { this.ship.hist.pop(); this.ship.prev = this.ship.hist.length ? this.ship.hist[this.ship.hist.length - 1] : null; this.ship.pos = r.move; this.ship.facing = old; }   // sin cambiar de dirección: sigue mirando hacia delante
      else { this.ship.hist.push(old); this.ship.prev = old; this.ship.pos = r.move; }
      yield this.announce(null, 'La nave se desplaza 1 espacio.'); yield* this.onEnterSpace(r.move, { noPhaseMove: true });
      if (r.dir !== 'back' && !this.over) yield* this.orientShip();
    }
  }
};

// ---------- Goo (H1i, H3, H4) ----------
P.gooOutbreak = function* (shape) {
  const bp = this.ship.bps.find(b => b.shape === shape); if (!bp) return;
  if (bp.goo) return; if (this.goo[shape].state === 'domesticated') return;
  bp.goo = true; this.goo[shape] = { state: 'blueprint' }; this.goos.push({ shape, born: this.dozyear });
  yield this.announce(null, `¡Brote de Goo (${shape})! Emboscada: los Trabajadores de Mantenimiento de ese Blueprint mueren. Las peleas empiezan el próximo Dozyear.`);
  yield* this.killWorkersWhere(a => a.k === 'maint' && a.shape === shape, 'emboscada de Goo');
};
P.gooActive = function (shape) { return this.goos.find(g => g.shape === shape); };
P.killGoo = function (shape) {
  const bp = this.ship.bps.find(b => b.shape === shape); if (bp) bp.goo = false;
  this.goos = this.goos.filter(g => g.shape !== shape); this.goo[shape] = { state: 'pile' };
};
P.domesticateGoo = function (shape, ideo) {
  const bp = this.ship.bps.find(b => b.shape === shape); if (bp) bp.goo = false;
  this.goos = this.goos.filter(g => g.shape !== shape);
  this.goo[shape] = { state: 'domesticated', owner: ideo }; this.mats[ideo].shadows.goo[shape] = true;
};
P.domesticatedGooCount = function () { return SHAPES.filter(s => this.goo[s].state === 'domesticated').length; };

// ---------- Augmentaciones ----------
P.grantAug = function (ideo, shape) {
  if (this.mats[ideo].shadows.aug[shape]) return false;
  this.mats[ideo].shadows.aug[shape] = true; return true;
};
P.augmented = function (ideo, shape) { return !!this.mats[ideo].shadows.aug[shape] || (this.mats[ideo].shadows.goo[shape] === true); };   // Goo domesticado actúa como aumento de su forma (B9)

if (typeof module !== 'undefined' && module.exports) module.exports = IS;
})(typeof self !== 'undefined' ? self : this);
