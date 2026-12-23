/* Interstellar — D4 Mantenimiento/Stadium, D5 movimiento, exploración, riesgo de plasma, Dustbug, Wisp. */
(function (root) {
'use strict';
const IS = (typeof require !== 'undefined' && typeof module !== 'undefined') ? (require('./effects.js')) : root.IS;
const { Game, IDEO_IDS, SHAPES, DATA, FUEL_TRACK } = IS;
const P = Game.prototype;
const NM = id => IS.IDEOS.find(i => i.id === id).name;
const EXIT_NONE = null;

// ---------- Consultas de mapa ----------
P.nodeType = function (n) { return this.map.nodes[n].type; };
P.starName = function (n) { return n == null ? null : this.map.nodes[n].name; };
P.systemOf = function (n) { const nm = this.starName(n); return nm ? DATA.systems[nm] : null; };
P.hasGoldilocks = function (starNode) { const s = this.systemOf(starNode); if (!s) return false; return (s.slots || []).some(sl => sl.some(w => /^gold/.test(w[0]))) || (s.fixed || []).some(f => f[0] === 'earth'); };
P.hasGasGiant = function (starNode) { const s = this.systemOf(starNode); if (!s) return false; return (s.slots || []).some(sl => sl.some(w => w[0] === 'icy')) || (s.fixed || []).some(f => f[0] === 'icy'); };
P.isHazard = function (n) { const s = this.nodeType(n) === 'star' ? this.systemOf(n) : null; return s ? s.hazard : null; };
P.sunlensStar = function (n) { return this.map.sunlensTarget ? this.map.sunlensTarget[n] : null; };
P.within = function (from, d) { const out = []; for (const n of this.map.nodes) { if (this.dist(from, n.id, d) <= d) out.push(n.id); } return out; };

// ---------- D4 Mantenimiento ----------
const COST = {
  prospect: { fat: 2, skinny: 0 }, dustbug: { skinny: 1 }, wisp: { fat: 3, skinny: 1 }, decant: { fat: 2, skinny: 1 },
  ignition: { fat: 2, skinny: 1 }, em: { any: 4 },
};
P.phaseD4 = function* () {
  this.ship.ignitedNow = false;
  this.ship.zeppelins = false;
  this.taskDone = {};   // E1c: quién ya cumplió su Compito de Mantenimiento este Dozyear
  const cells = [];
  for (const id of IDEO_IDS) { const a = this.assign[id]; if (!a) continue; if (a.k === 'maint') cells.push({ id, a }); else if (a.k === 'stadium') cells.push({ id, a }); }
  let rest = cells.slice();
  // D3b "EASILY MISSED": las tiradas de Goo ya se hicieron en D3 (antes del mantenimiento)
  while (rest.length) {
    let c;
    if (rest.length === 1) c = rest[0];
    else c = yield this.ask(this.helmIdeo(), 'maintOrder', 'Comandante: elige qué celda de mantenimiento se resuelve ahora (D4).', rest.map(x => ({ v: x, label: x.a.k === 'stadium' ? `Stadium (${NM(x.id)})` : `${NM(x.id)}: ${x.a.shape} · ${this.cellName(x.a)}` })));
    rest = rest.filter(x => x !== c);
    const cur = this.assign[c.id];
    if (!cur || cur.k !== c.a.k) { continue; }   // el trabajador pudo morir
    this.taskDone[c.id] = true;
    yield* this.doTask(c.id, cur);   // la asignación VIGENTE (E1c: el Comandante pudo reasignarlo a otra celda)
  }
  // Earth Data ISED01 «MHD Surfing Wings» (Phase D4): el Comandante PUEDE decelerar 1 paso si la nave se ha movido 2 o más espacios (su último movimiento de D5); sin coste de combustible ni baterías y sin Estrés de motor (no es ignición)
  if (this.surfWingsActive() && this.ship.speed > 0 && (this.ship.lastMoved || 0) >= 2) {
    if (yield this.askYesNo(this.helmIdeo(), 'surfWings', 'MHD Surfing Wings (Earth Data): ¿el Comandante decelera 1 paso (la nave se movió 2 o más espacios)?')) { this.setSpeed(this.ship.speed - 1); yield this.announce(null, `MHD Surfing Wings: Exodus decelera 1 paso (velocidad ${this.ship.speed}).`); }
  }
  // E4a: los avisos de masa seca se resuelven «subito dopo il movimento della nave» (final de D5), no antes
  yield* this.endgameCheck();
};
P.surfWingsActive = function () { return Object.values(this.earthData).some(e => e.faceup && e.id === 'ISED01'); };
P.cellName = function (a) { const bp = this.ship.bps.find(b => b.shape === a.shape); const c = bp && this.maintCells(bp).find(x => x.id === a.cell); return c ? c.name : a.cell; };
P.bpOf = function (shape) { return this.ship.bps.find(b => b.shape === shape); };
P.taskCost = function (task, fat) { const c = COST[task]; if (!c) return 0; if (c.any != null) return c.any; return fat ? (c.fat || 0) : (c.skinny || 0); };

// F1d / D1: ¿es posible la Tarea de una Celda de Mantenimiento? Predicado puro (sin efectos) que refleja las condiciones de doTask.
P.taskPossible = function (id, shape, task) {
  const bp = shape === 'shield' ? null : this.bpOf(shape); if (shape !== 'shield' && !bp) return false;
  const cost = this.taskCost(task, bp ? bp.fat : false); const st = this.ship.orbitStar;
  switch (task) {
    case 'ignition': return this.ship.fuel >= 1 && this.hasEngine() && this.canDischarge(cost);
    case 'aerogel': return !!(this.ship.orbitD4 && st != null && this.hasGasGiant(st) && this.domesticatedGooCount() > 0);
    case 'mhd': return !(bp && bp.fat && !this.ship.ignitedNow);
    case 'foam': return this.allAugCount(shape) >= 3;
    case 'dropstone': return !!(this.ship.orbitD4 && st != null && this.hasGoldilocks(st) && this.ship.ignitedNow && this.ship.fuel >= 1 && this.terraCount(st) < 2);
    case 'decant': return this.workerOf(id).kind === 'avatar' && this.ideoCyborgs(id).some(c => c.loc === 'jar') && !!this.bpOf('jars') && this.slotForNewborn(id) && (cost <= 0 || this.canDischarge(cost));
    case 'jarspod': return this.ship.fuel >= 2;
    case 'wisp': case 'dustbug': return cost <= 0 || this.canDischarge(cost);
    case 'outbreak': return this.ship.bps.some(b => !b.goo && this.goo[b.shape].state !== 'domesticated');
    case 'prospect': return this.ship.bow.length > 0 && (cost <= 0 || this.canDischarge(cost));
    case 'em': return this.canDischarge(4);
    case 'jettison': return true;
  }
  return true;
};
P.doTask = function* (id, a) {
  if (a.k === 'stadium') { const s = this.stressOf(id); if (s > 1) this.addStress(id, -(s - 1)); yield this.announce(id, `Game Stadium: ${NM(id)} queda con 1 Estrés como máximo.`); return; }
  const task = a.cell; const bp = a.shape === 'shield' ? null : this.bpOf(a.shape);
  if (a.shape !== 'shield' && !bp) { yield this.announce(id, 'El Blueprint ya no existe.'); return; }
  const fat = bp ? bp.fat : false;
  const cost = this.taskCost(task, fat);
  const fail = function* (self, why) { yield self.announce(id, `Tarea «${task}» de ${NM(id)} no se puede completar: ${why}.`); };
  const needDis = (n) => this.canDischarge(n);
  if (['prospect', 'dustbug', 'wisp', 'decant'].indexOf(task) >= 0 && cost > 0 && !needDis(cost)) { yield* fail(this, 'baterías insuficientes'); return; }
  const w = this.workerOf(id);
  switch (task) {
    case 'ignition': {
      if (this.ship.fuel < 1 || !this.hasEngine()) { yield* fail(this, 'no hay combustible'); return; }
      if (!needDis(cost)) { yield* fail(this, 'baterías insuficientes'); return; }
      this.discharge(cost); this.ship.ignitedNow = true;
      const opts = [];
      const dbl = FUEL_TRACK[this.ship.fuel] <= 65 && this.ship.fuel >= 2;
      const dirs = []; if (this.ship.speed < 4) dirs.push(+1); if (this.ship.speed > 0) dirs.push(-1);
      // En órbita, encender acelera a velocidad 1 saliendo de órbita (E4a "EASILY MISSED")
      for (const d of dirs) { opts.push({ v: { d, n: 1 }, label: d > 0 ? 'Acelerar 1 paso (quema 1 de combustible)' : 'Decelerar 1 paso (quema 1 de combustible)' }); if (dbl && ((d > 0 && this.ship.speed + 2 <= 4) || (d < 0 && this.ship.speed - 2 >= 0))) opts.push({ v: { d, n: 2 }, label: (d > 0 ? 'Acelerar 2 pasos' : 'Decelerar 2 pasos') + ' (Doble Delta-V, quema 2)' }); }
      // E2i: «a menos que la ignición sea para Dropstone o Pod Ricettacolo, cambia la velocidad»: con una de esas tareas asignada este Dozyear el motor se enciende sin cambiar la velocidad
      const forAux = IDEO_IDS.some(i => { const x = this.assign[i]; return x && x.k === 'maint' && (x.cell === 'dropstone' || x.cell === 'jarspod'); });
      if (forAux) { this.burnFuel(1); yield this.announce(null, `Ignición para ${'Dropstone / Pod'}: sin cambio de velocidad. Combustible ${FUEL_TRACK[this.ship.fuel] || 'VACÍO'}.`); yield* this.engineStress(); return; }
      let r = yield this.ask(this.helmIdeo(), 'ignition', 'Comandante: decide la ignición del motor.', opts);
      const pr = yield* this.helmProtest('la ignición del motor');
      if (pr) r = yield this.ask(this.helmIdeo(), 'ignition', 'Nuevo Comandante: decide la ignición del motor.', opts);
      this.burnFuel(r.n); this.setSpeed(this.ship.speed + r.d * r.n); this.ship.decelNow = r.d < 0;
      if (this.ship.speed > 0) this.ship.orbitStar = null;
      yield this.announce(null, `Ignición: velocidad ${this.ship.speed}, combustible ${FUEL_TRACK[this.ship.fuel] || 'VACÍO'}.`);
      yield* this.engineStress();
      return;
    }
    case 'aerogel': { const st = this.ship.orbitStar; if (this.ship.orbitD4 && st != null && this.hasGasGiant(st) && this.domesticatedGooCount() > 0) { this.addFuel(1); yield this.announce(null, 'Zepelines de repostaje (aerogel): +1 paso de combustible.'); } else yield* fail(this, 'se requiere órbita (desde el inicio del Dozyear) de una estrella con gigante gaseoso y ≥1 Goo domesticado'); return; }
    case 'mhd': { if (fat && !this.ship.ignitedNow) { yield* fail(this, 'el motor no está ignitado'); return; } this.ship.charge = 6; yield this.announce(null, 'Recarga MHD: baterías a 6.'); return; }
    case 'foam': {
      if (this.allAugCount(a.shape) < 3) { yield* fail(this, 'se necesitan ≥3 Aumentos de esa forma'); return; }
      yield* this.slenderize(a.shape, id); return;
    }
    case 'dropstone': {
      const st = this.ship.orbitStar;
      if (!this.ship.orbitD4 || st == null || !this.hasGoldilocks(st) || !this.ship.ignitedNow || this.ship.fuel < 1 || this.terraCount(st) >= 2) { yield* fail(this, 'se requiere órbita de Goldilocks con motor ignitado gastando 1 de combustible, y la terraformación solo puede hacerse hasta 2 veces (I3b)'); return; }
      this.burnFuel(1); yield* this.addDrop(st); return;
    }
    case 'decant': {
      if (w.kind !== 'avatar') { yield* fail(this, 'solo un Avatar puede decantar'); return; }
      const emb = this.ideoCyborgs(id).filter(c => c.loc === 'jar');
      if (!emb.length || !this.bpOf('jars')) { yield* fail(this, 'no hay embriones'); return; }
      const free = this.slotForNewborn(id) ? 0 : -1; if (free < 0) { yield* fail(this, 'no hay ranura libre'); return; }
      const pk = emb.length === 1 ? emb[0].id : yield this.ask(id, 'embryo', 'Elige el embrión a decantar:', emb.map(c => ({ v: c.id, label: c.name })));
      this.discharge(cost); yield* this.bearNewborn(this.cyborgs[pk]); this.cyborgs[pk].orphan = true; return;
    }
    case 'jarspod': { if (this.ship.fuel < 2) { yield* fail(this, 'combustible insuficiente'); return; } this.burnFuel(2); yield* this.jarsPod(id); return; }
    case 'wisp': { this.discharge(cost); this.wisps.push({ ideo: id, pos: this.ship.pos }); yield this.announce(id, `${NM(id)} lanza un Wisp desde la posición de Exodus.`); return; }
    case 'outbreak': {
      const c = this.ship.bps.filter(b => !b.goo && this.goo[b.shape].state !== 'domesticated'); if (!c.length) { yield* fail(this, 'no hay Blueprint válido'); return; }
      const s = yield this.ask(id, 'outbreakShape', 'Elige el Blueprint donde brota el Goo:', c.map(b => ({ v: b.shape, label: b.shape })));
      yield* this.gooOutbreak(s); return;
    }
    case 'prospect': {
      if (!this.ship.bow.length) { yield* fail(this, 'no hay Nuggets en la proa'); return; }
      this.discharge(cost); const i = this.ship.bow.length === 1 ? 0 : yield this.ask(id, 'prospect', 'Elige un Nugget de la proa:', this.ship.bow.map((n, k) => ({ v: k, label: 'Nugget ' + (k + 1) + (n.flipped ? ' (' + n.val + ')' : '') })));
      const n = this.ship.bow.splice(i, 1)[0]; this.mats[id].shadows.nuggets.push(n);
      yield this.announce(id, `${NM(id)} reclama un Nugget${n.flipped ? ' (' + n.val + ')' : ''}. Lo examina en privado: ${n.val}.`, { private: id, publicText: `${NM(id)} reclama un Nugget y lo examina en privado.` });
      return;
    }
    case 'dustbug': {
      this.discharge(cost);
      const st = this.ship.orbitStar;
      if (yield* this.deployZeppelins(id)) return;   // I3a: zepelines en lugar del efecto normal
      yield* this.moveDustbug(id); return;
    }
    case 'jettison': {
      const sh = this.ship.shields.find(s => s.color === a.color); if (!sh) return;
      const ok = yield this.askYesNo(a.color, 'jettisonOk', `${NM(id)} quiere descartar el Escudo ${NM(a.color)} de la nave hacia el playmat de ${NM(a.color)}. ¿Permites?`);
      if (ok) { this.ship.shields = this.ship.shields.filter(s => s !== sh); this.mats[a.color].slots[2].busted = true; this.mats[a.color].slots[2].shield = true; this.noteDryMass(); yield this.announce(null, `El Escudo ${NM(a.color)} vuelve a su playmat.`); }
      return;
    }
    case 'em': { if (!needDis(4)) { yield* fail(this, 'baterías insuficientes'); return; } this.discharge(4); this.ship.emShields = (this.ship.emShields || 0) + 1; yield this.announce(null, 'Escudo EM: +1 a todas las tiradas de riesgo de plasma este Dozyear.'); return; }
  }
};
// Protesta contra una decisión de mando (D4b: «se la decisione del Comandante è contestata, tenere votazione (F3)»): el reglamento no limita quién contesta,
// así que puede cualquier Ideología (Despierta o Dormida: sus jugadores votan igual, F3b) distinta de la del Comandante.
P.helmProtest = function* (what) {
  const cmd = this.commander;
  for (const i of IDEO_IDS) {
    if (i === cmd) continue;
    const mar = this.marriedTo(i).find(m => m.ideos.indexOf(cmd) >= 0);
    if (mar && ['monogamy', 'arranged'].indexOf(this.commanderLaw()) >= 0) continue;
    const y = yield this.askYesNo(i, 'helmProtest', `${this.ideoName(i)}: ¿protestas contra ${what} del Comandante? (provoca una elección)`);
    if (y) {
      if (mar) { this.endMarriage(mar); yield this.announce(null, 'Divorcio automático (protesta contra el Comandante).'); }
      this.needElection = 'helm'; yield* this.checkElection(); return true;
    }
  }
  return false;
};
P.engineStress = function* () {
  if (Object.values(this.earthData).some(e => e.faceup && e.id === 'ISED02')) return;
  for (const i of IDEO_IDS) { const c = this.awakeCyborg(i); if (c && !c.newborn) this.addStress(i, 1); }
  yield this.announce(null, 'Radiación de neutrones: cada ideología Despierta sufre 1 Estrés.');
};

// ---------- Dustbug ----------
// I3a: «schierando un Dustbug (per E2b o una cella di lavoro "MHD Dustbug" con successo) aggiunge uno Scudo e 1 di Carburante (invece dell'effetto regolare)»
P.deployZeppelins = function* (id) {
  const st = this.ship.orbitStar;
  if (!(this.ship.orbitD4 && st != null && this.hasGasGiant(st) && this.domesticatedGooCount() > 0)) return false;
  this.addFuel(1); yield this.announce(null, 'Zepelines de repostaje (Dustbug): +1 paso de combustible y un Escudo.');
  const avail = IDEO_IDS.filter(i => !this.ship.shields.find(s => s.color === i) && this.mats[i].slots[2].busted && this.mats[i].slots[2].shield);
  if (avail.length) { const sel = yield this.ask(id, 'addShield', 'Zepelines: ¿qué Escudo añadir a la proa?', avail.map(i => ({ v: i, label: 'Escudo ' + NM(i) }))); this.ship.shields.push({ color: sel }); this.unbustSlot(sel, 2); yield this.announce(sel, `Escudo ${NM(sel)} a la proa.`); }
  return true;
};
// I4h / E2b: «un pianeta Riccioli d'oro DISABITATO»: la Tierra (planeta fijo de Sol) es un mundo habitado, no cuenta.
P.hasUninhabitedGoldilocks = function (n) { const s = this.systemOf(n); return !!s && (s.slots || []).some(sl => sl.some(w => /^gold/.test(w[0]))) && !this.isInhabited(n); };
P.moveDustbug = function* (id) {
  const near = this.within(this.ship.pos, 4).filter(n => { const t = this.nodeType(n); return t === 'lic' || (t === 'star' && (this.isHazard(n) || this.hasUninhabitedGoldilocks(n))); });
  if (!near.length) { yield this.announce(id, 'No hay destino válido para el Dustbug.'); return; }
  const dest = yield this.ask(id, 'dustbug', 'Coloca un Dustbug (a ≤4 espacios):', near.map(n => ({ v: n, label: (this.starName(n) || 'LIC') + ' (' + n + ')', node: n })));
  const bug = this.dustbugs.find(b => b.pos == null) || this.dustbugs[0]; bug.pos = dest;
  // Panspermia: primer Dustbug en una Goldilocks deshabitada
  if (this.nodeType(dest) === 'star' && this.hasUninhabitedGoldilocks(dest) && !this.medallions.panspermia) { yield* this.medalAnnounce('panspermia', id, `${NM(id)} recibe el Medallón Panspermia.`); }
  yield this.announce(null, 'Dustbug colocado en ' + (this.starName(dest) || 'una LIC') + '.');
};
P.isInhabited = function (n) { return (this.adamEve || []).some(p => p.star === n); };
P.dustbugAt = function (n) { return this.dustbugs.find(b => b.pos === n); };

// ---------- Exploración (I1) ----------
// Ficha de aire de la ranura si la hay (una por Goldilocks); rec.air queda como la primera por compatibilidad
P.airOf = function (rec, si) { const sl = rec.slots[si]; return sl && sl.air !== undefined ? sl.air : rec.air; };
P.exploreStar = function* (starNode, opts) {
  opts = opts || {};
  const sys = this.systemOf(starNode); if (!sys) return false;
  if (this.explored[starNode]) return false;
  const rec = { slots: [], air: null };
  // B11/I1: cada Goldilocks lleva su propia ficha de aire (según su color), de izquierda a derecha; 61 Cygni A/B tiene DOS Goldilocks amarillas
  for (const sl of (sys.slots || [])) {
    const gl = sl.find(w => /^gold/.test(w[0]));
    let air = null; if (gl) { const pile = gl[0] === 'gold_y' ? this.chitPiles.yellow : this.chitPiles.red; air = pile.shift() || { kind: 'none' }; }
    const wc = this.chitPiles.water.shift() || { drops: 0, icon: null, glass: null };
    rec.slots.push({ water: wc, worlds: sl, air });
    if (air && !rec.air) rec.air = air;
  }
  this.explored[starNode] = rec;
  if (!rec.slots.length) return rec;   // I1: «una exploración se verifica si hay pianeti inesplorati»: Sol (planetas fijos) no tiene fichas que revelar, no hay exploración que anunciar
  yield this.announce(null, `Exploración de ${this.starName(starNode)}: se revelan las fichas de planeta.${this.chitsPlaceholder ? ' (¡Fichas PROVISIONALES!)' : ''}`, { star: starNode });
  // I2c / glosario «Peep»: cada ficha con lupa revelada de un planeta que EXISTE (regla de coppia I6a) da una Sbirciata a quien explora (dueño del Ultraligero, Ingeniero Jefe o Comandante), con o sin Medalla.
  const peeker = opts.peeker || this.helmIdeo();
  for (const sl of rec.slots) if (sl.water.glass && this.glassValid(starNode, sl)) yield* this.peekNugget(peeker, 'Sbirciata (ficha con lupa)');
  return rec;
};
// Sbirciata / Peep (glosario, D5j, I2c): el que sbircia mira EN PRIVADO el lado de UNA Pepita sin voltear que esté en la proa o en OTRA plancia (nunca en el Cosmo ni en su propia plancia); la Pepita sigue sin voltear.
// Quién elige la Pepita lo decide el jugador (el glosario dice «permite mirar»; el ejemplo Quantum Computing: «sbirciar una de las dos Pepitas de proa»).
P.peekableNuggets = function (ideo) { const out = []; for (const n of this.ship.bow) if (!n.flipped) out.push({ n, where: 'proa' }); for (const i of IDEO_IDS) if (i !== ideo) for (const n of this.mats[i].shadows.nuggets) if (!n.flipped) out.push({ n, where: 'plancha de ' + NM(i) }); return out; };
P.peekNugget = function* (ideo, why) {
  if (!ideo) return null; const c = this.peekableNuggets(ideo); if (!c.length) { yield this.announce(ideo, `${why}: no hay Pepitas sin voltear fuera del Cosmo que sbirciar.`); return null; }
  let pk = c[0]; if (c.length > 1) { const u = yield this.ask(ideo, 'peek', `${why}: elige la Pepita que sbirciar (se te mostrará en privado).`, c.map(x => ({ v: x.n.uid, label: `Pepita en ${x.where}` }))); pk = c.find(x => x.n.uid === u) || c[0]; }
  pk.n.seenBy = pk.n.seenBy || []; if (pk.n.seenBy.indexOf(ideo) < 0) pk.n.seenBy.push(ideo);
  yield this.announce(ideo, `${why}: ${NM(ideo)} mira en privado la Pepita en ${pk.where}: ${pk.n.val}.`, { private: ideo, publicText: `${why}: ${NM(ideo)} mira en privado una Pepita en ${pk.where}.` }); return pk.n;
};
P.snapshotRange = function* (d, peeker) {
  for (const n of this.within(this.ship.pos, d)) if (this.nodeType(n) === 'star') yield* this.exploreStar(n, { noMedal: true, peeker });
};
// Medallones del Wisp (I2): Explorador Wisp / Galáctico / Detective
P.wispExplore = function* (w, starNode, atSunlens, sunlensNode) {
  const rec = starNode != null ? yield* this.exploreStar(starNode, { peeker: w.ideo }) : null;
  if (rec) {
    // I2a: el Explorador (Ultraligero) exige revelar al menos una ficha de planeta nueva de un planeta que EXISTE (I5b, I6a)
    // I2c: Detective = ficha con lupa de un planeta que existe (diamante/hierro/sirena según el tipo; regla de coppia I6a)
    // La Sombra de Explorador (cuadrado) admite una sola ficha (B12): si una instantánea cumple las dos condiciones, el jugador elige cuál toma.
    const cand = [];
    if (rec.slots.some((s, i) => this.slotHasExistingPlanet(rec, i))) cand.push('wispExplorer');
    if (rec.slots.some(s => s.water.glass && this.glassValid(starNode, s))) cand.push('detective');
    const can = cand.filter(k => this.canAwardMedallion(k, w.ideo));
    let pick = can[0];
    if (can.length > 1) pick = yield this.ask(w.ideo, 'explorerMedal', 'La instantánea cumple Explorador y Detective, pero tu Sombra de Explorador sólo admite una medalla. ¿Cuál tomas?', can.map(k => ({ v: k, label: k === 'wispExplorer' ? 'Medallón Explorador' : 'Medallón Detective (y mirar un Nugget)' })));
    if (pick) {
      this.awardMedallion(pick, w.ideo);
      yield this.announce(w.ideo, pick === 'wispExplorer' ? `${NM(w.ideo)} recibe el Medallón Explorador (Wisp).` : `${NM(w.ideo)} recibe el Medallón Detective (y puede mirar un Nugget).`);
    }
  }
  if (atSunlens && this.map.sunlensGalaxy && this.map.sunlensGalaxy.indexOf(sunlensNode) >= 0 && !(this.snapshotDone || (this.snapshotDone = {}))[sunlensNode]) { this.snapshotDone[sunlensNode] = true; yield* this.medalAnnounce('galacticExplorer', w.ideo, `${NM(w.ideo)} recibe el Medallón Galáctico (instantánea a una Lente).`); }
};
// ¿Existe algún planeta en la ranura? Ricciolo d'oro: su ficha de aire no es «ninguno» (I5); Troglodita: el icono de la ficha de agua coincide con la ProtoEstrella del mapa (I6a)
const NEED_ICON = { icy: 'gas', carbon: 'brown', phoenix: 'white' };
P.slotHasExistingPlanet = function (rec, si) {
  const sl = rec.slots[si];
  return sl.worlds.some(w => /^gold/.test(w[0]) ? !!(sl.air && sl.air.kind !== 'none') : NEED_ICON[w[0]] === sl.water.icon);
};
// Lupa (I2c): hay 5 fichas. «nucleo de diamante» sólo en planetas fénix, «lluvia de hierro» sólo en planetas de carbono, «civilización Sirena» sólo en lunas heladas;
// «planeta habitado» exige un Ricciolo d'oro con planeta vivo; «monopolo magnético» exige que algún planeta Troglodita exista por la regla de coppia (I6a).
P.glassValid = function (star, slot) {
  const has = t => slot.worlds.some(w => w[0] === t), ic = slot.water.icon;
  switch (slot.water.glass) {
    case 'diamond': return has('phoenix') && ic === NEED_ICON.phoenix;
    case 'iron': return has('carbon') && ic === NEED_ICON.carbon;
    case 'siren': return has('icy') && ic === NEED_ICON.icy;
    case 'living': return slot.worlds.some(w => /^gold/.test(w[0])) && !!(slot.air && slot.air.kind === 'living');
    case 'monopole': return slot.worlds.some(w => NEED_ICON[w[0]] && NEED_ICON[w[0]] === ic);
  }
  return false;
};

// ---------- Hidratación y habitabilidad (I5, I6) ----------
P.terraCount = function (st) { return (this.terra && this.terra[st]) || 0; };
P.addDrop = function* (starNode) {
  const rec = this.explored[starNode]; if (!rec) return;
  this.terra = this.terra || {}; this.terra[starNode] = (this.terra[starNode] || 0);
  if (this.terra[starNode] >= 2) { yield this.announce(null, 'Máximo 2 gotas de terraformación.'); return; }
  this.terra[starNode]++; yield this.announce(null, 'Terraformación: +1 gota de hidratación en ' + this.starName(starNode) + '.');
};
P.hydration = function (starNode, slotIdx, worldName) {
  const rec = this.explored[starNode]; if (!rec) return 0;
  const s = rec.slots[slotIdx]; const extra = /Earth/i.test(worldName || '') ? 1 : 0;   // TODO: gotas extra del mapa (verificar con imagen)
  return (s.water.drops || 0) + extra + ((this.terra || {})[starNode] || 0);
};
P.rightStuff = function () {
  const goo = this.domesticatedGooCount() + this.pachamamaGoo();
  const nug = this.allNuggets().filter(n => n.flipped).length;
  return { goo, nug };
};
// Estado de un mundo: {kind:'gold'|'troglo'|'none', habitable, reason}
P.worldInfo = function (starNode, slotIdx, wi, party) {
  const rec = this.explored[starNode]; if (!rec) return { kind: 'unknown' };
  const w = rec.slots[slotIdx].worlds[wi]; const type = w[0]; const water = rec.slots[slotIdx].water;
  const habF = this.dozyearFlags.habit; const sys = this.systemOf(starNode);
  if (/^gold/.test(type)) {
    const air = this.airOf(rec, slotIdx) || { kind: 'none' };
    if (air.kind === 'none') return { kind: 'none', habitable: false, reason: 'Sin Goldilocks' };
    const h = this.hydration(starNode, slotIdx, w[1]);
    let ok;
    if (air.kind === 'living') ok = h >= 2; else { const rs = this.rightStuff(); const need = air.need || { goo: 0, nug: 0 }; ok = h >= 2 && rs.goo >= need.goo && (this.dozyearFlags.arrivalNoNuggets || rs.nug >= need.nug); }   // ISJ05: la Llegada de este Dozyear no necesita Pepitas
    if (habF === 'waterworld' && h >= 3) ok = true;
    if (habF === 'flare' && sys.hazard === 'flare') ok = true; if (habF === 'debris' && sys.hazard === 'debris') ok = true;
    return { kind: 'gold', habitable: ok, hydration: h, air, reason: ok ? 'Habitable' : (h < 2 ? 'Desierto (hidratación ' + h + ')' : 'Falta lo necesario (Goo/Nuggets)') };
  }
  const need = { icy: 'gas', carbon: 'brown', phoenix: 'white' }[type];
  const exists = water.icon === need;
  let ok = exists && !!party;   // party: ¿hay Posthumano/Hermafrodita?
  if (habF === 'phoenix' && type === 'phoenix' && exists) ok = true; if (habF === 'carbon' && type === 'carbon' && exists) ok = true;
  if (habF === 'flare' && sys.hazard === 'flare' && exists) ok = true; if (habF === 'debris' && sys.hazard === 'debris' && exists) ok = true;
  return { kind: 'troglo', exists, habitable: ok, reason: !exists ? 'No existe (pareja de iconos no coincide)' : (ok ? 'Habitable' : 'Necesita Posthumano/Hermafrodita') };
};

// ---------- D5 Movimiento ----------
P.phaseD5 = function* () {
  this.ship.ghost = this.isGhost();
  yield* this.moveRadios();
  yield* this.moveWisps();
  yield* this.helmDecisions();
  yield* this.moveStarship();
  yield* this.resolveNotices();
};
P.moveRadios = function* () {
  const sol = this.map.sol;
  for (const id of IDEO_IDS) for (const r of this.radios.filter(x => x.ideo === id)) {
    // 12 espacios por el camino más corto hacia Sol
    const path = this.shortestPath(r.pos, sol);
    const step = Math.min(12, path.length - 1); r.pos = path[step];
    if (r.pos === sol) {
      this.radios = this.radios.filter(x => x !== r); this.ideos[id].radioDome = { where: 'removed' };   // D5a: «Rimuovi la tua cupola dal gioco»
      const gotPB = yield* this.awardMed('paleBlueDot', id);
      const ed = this.earthData[id]; if (ed && !ed.faceup && !ed.lost) ed.faceup = true;
      yield this.announce(id, `¡La señal de ${NM(id)} llega a la Tierra! ` + (gotPB ? 'Medallón Pálido Punto Azul y su ' : 'Su ') + `Earth Data «${ed ? ed.t : ''}» se revela.`);
    }
  }
};
P.shortestPath = function (a, b) {
  const prev = { [a]: null }; let fr = [a];
  while (fr.length && !(b in prev)) { const nx = []; for (const n of fr) for (const m of this.map.adj[n]) if (!(m in prev)) { prev[m] = n; nx.push(m); } fr = nx; }
  const p = []; let c = b; while (c != null) { p.unshift(c); c = prev[c]; } return p[0] === a ? p : [a];
};
P.moveWisps = function* () {
  for (const w of this.wisps.slice()) {
    // hasta 10 espacios; si llega a un Star o Sunlens, una sola exploración. Elegimos destino.
    const cand = this.within(w.pos, 10).filter(n => { const t = this.nodeType(n); return t === 'star' || t === 'sunlens'; });
    const opts = [{ v: null, label: 'No explorar (mover y descartar)' }].concat(cand.map(n => ({ v: n, label: this.nodeType(n) === 'star' ? 'Estrella: ' + this.starName(n) : 'Sunlens → ' + (this.starName(this.sunlensStar(n)) || (this.map.sunlensName && this.map.sunlensName[n]) || '?'), node: n })));
    const d = yield this.ask(w.ideo, 'wispDest', `${NM(w.ideo)}: mueve el Wisp (hasta 10 espacios) y explora.`, opts);
    if (d != null) {
      if (this.nodeType(d) === 'star') yield* this.wispExplore(w, d, false);
      else { const st = this.sunlensStar(d); if (st != null) yield* this.wispExplore(w, st, true, d); else if (this.map.sunlensGalaxy.indexOf(d) >= 0) yield* this.wispExplore(w, null, true, d); }
    }
    this.wisps = this.wisps.filter(x => x !== w); this.unassign(w.ideo);
  }
};
P.helmDecisions = function* () {
  const cmd = this.helmIdeo(); if (!cmd) return;   // F5a: con nave fantasma decide la última Ideología que estuvo al mando
  // a) Erradicar/Domesticar (alerta) para las peleas de Goo del próximo Dozyear
  const a = yield this.ask(cmd, 'alert', 'Comandante: alerta para las peleas de Goo (rojo = erradicar, amarillo = domesticar).', [{ v: 'yellow', label: 'Amarilla (domesticar)' }, { v: 'red', label: 'Roja (erradicar)' }]);
  this.ship.alert = a;
  // Jettison de Blueprints (descartar voluntariamente) - opcional
  while (this.ship.bps.length + this.ship.shields.length > 1) {
    const o = [{ v: null, label: 'No descartar nada' }];
    for (const s of this.ship.shields) o.push({ v: { sh: s.color }, label: 'Descartar Escudo ' + NM(s.color) });
    for (const b of this.ship.bps) o.push({ v: { bp: b.shape }, label: 'Descartar Blueprint ' + b.shape });
    const r = yield this.ask(cmd, 'jettison', 'Comandante: ¿descartas (jettison) algo de la nave para aligerarla?', o);
    if (!r) break;
    if (r.sh) yield* this.loseShield(this.ship.shields.find(s => s.color === r.sh), false); else yield* this.loseBlueprint(r.bp, 'jettison');
    if (!this.ship.bps.length) break;
  }
};
P.moveStarship = function* (fixedSteps) {
  const sh = this.ship; let speed = fixedSteps != null ? fixedSteps : sh.speed;   // C9e: el primer Dozyear de Project Forward mueve sólo 2 espacios
  sh.lastMoved = 0;
  if (speed === 0) { yield* this.arriveAt(sh.pos); yield* this.orientShip(); return; }   // D5f/D5k: a velocidad 0 la nave puede orientarse en cualquier dirección
  // d) ballistic move, siguiendo el camino; en intersecciones decide el Comandante (no volver atrás)
  const passed = [];
  for (let step = 0; step < speed; step++) {
    let nexts = this.map.adj[sh.pos].filter(n => n !== sh.prev);
    if (step === 0 && sh.facing != null && nexts.indexOf(sh.facing) >= 0) nexts = [sh.facing];
    if (!nexts.length) break;   // D5h: al entrar en el espacio con flecha de salida se sale del mapa (los eventos de los espacios recorridos sí se aplican)
    let nx;
    if (nexts.length === 1) nx = nexts[0];
    else nx = yield this.ask(this.helmIdeo(), 'path', 'Comandante: elige el camino en la intersección.', nexts.map(n => ({ v: n, label: 'Hacia espacio ' + n, node: n })));
    (sh.hist = sh.hist || []).push(sh.pos); sh.prev = sh.pos; sh.pos = nx; passed.push(nx);
  }
  sh.lastMoved = passed.length;
  // Eventos tras completar el movimiento
  for (let pi = 0; pi < passed.length; pi++) { yield* this.onEnterSpace(passed[pi], { final: pi === passed.length - 1 }); if (this.over) return; }   // «final» = último espacio del movimiento (no cualquier visita al mismo nodo)
  yield* this.orientShip();
};
// D5k: orientación final (no puede ser de donde vino)
P.orientShip = function* () {
  const sh = this.ship;
  // D5k: «se la velocità è > 0, questa non può essere la direzione da cui proviene»; D5f: a velocidad 0 en una Estrella la nave «può essere rivolta in qualsiasi direzione» (y en una intersección, D5k)
  const adj = this.map.adj[sh.pos]; const anyDir = sh.speed === 0 && (this.nodeType(sh.pos) === 'star' || adj.length > 2);
  const fw = anyDir ? adj.slice() : adj.filter(n => n !== sh.prev);
  if (fw.length > 1) sh.facing = yield this.ask(this.helmIdeo(), 'facing', 'Comandante: orientación final de Exodus (no puede ser de donde vino).', fw.map(n => ({ v: n, label: 'Hacia ' + n, node: n })));
  else sh.facing = fw[0] != null ? fw[0] : null;
  if (!fw.length && sh.speed > 0) yield* this.leaveMap();   // D5h: solo con velocidad ≥ 1
};
P.leaveMap = function* () {
  yield this.announce(null, 'Exodus abandona el vecindario local por el borde del mapa.');
  this.ship.offMap = true;   // D5h: «durante la Fase D4 el juego termina con conteo VP (J3)»: la partida acaba en el control final del D4 siguiente
};
P.arriveAt = function* (n) { if (this.nodeType(n) === 'star') { yield* this.exploreStar(n); this.ship.orbitStar = n; } };
// Eventos de entrada en un espacio (e..j)
P.onEnterSpace = function* (n, o) {
  o = o || {};
  const t = this.nodeType(n); const sh = this.ship;
  if (t === 'lic') {
    const bug = this.dustbugAt(n);
    if (bug) { bug.pos = null; yield this.announce(null, 'Un Dustbug estaba en el LIC: se retira y se niega el efecto.'); }
    else if (!this.dozyearFlags.noLicErosion || true) {
      yield this.announce(null, '¡Exodus entra en una LIC (nube de Oort local)! Erosión.');
      if (this.dozyearFlags.noLicErosion) { const nug = this.addNuggetToBow(); if (nug) yield this.announce(null, 'Be Phase Change Radiators: se crea un Nugget sin erosionar.'); }
      else { yield* this.erode(1, 'LIC'); const ch = this.dozyearFlags.lic2nuggets; if (ch) { const extra = this.nuggetFromCosmos(); if (extra) this.mats[ch].shadows.nuggets.push(extra); } }
    }
  }
  if (t === 'star') {
    yield* this.exploreStar(n);
    const hz = this.isHazard(n);
    if (hz && !this.dozyearFlags.noFlare && !(hz === 'debris' && this.vacuumCleaner && this.vacuumCleaner())) yield* this.plasmaRoll(hz === 'flare' ? 2 : 3, 'Llamarada/Escombros', { dustbug: !!this.dustbugAt(n) });
    if (o.final && sh.speed === 0) sh.orbitStar = n;
  }
  if (t === 'sunlens') {   // F2c/D5g: «entra o termina un movimiento» en una Lente (el tiro, tras el movimiento)
    // g) Oort icebraking opcional
    if (sh.speed > 0 && this.canDischarge(1) && this.hasBatteries()) {
      const ok = yield this.askYesNo(this.helmIdeo(), 'icebrake', 'Oort icebraking: ¿descargar baterías 1 paso y decelerar 1 (riesgo de plasma)?');
      if (ok) { this.discharge(1); this.setSpeed(sh.speed - 1); yield* this.plasmaRoll(4, 'Oort icebraking'); this.mustContinue = true; }
    }
  }
  if (t === 'amat' && this.helmIdeo()) { yield* this.peekNugget(this.helmIdeo(), 'Chorro Amat (D5j)'); }
  if (t === 'star' && o.final && sh.speed > 0 && this.nodeType(n) === 'star' && this.hasSubstar(n) && this.canDischarge(1) && this.hasBatteries()) {
    const ok = yield this.askYesNo(this.helmIdeo(), 'fryby', 'Fryby: ¿descargar baterías 1 paso y sumergirte en la Substar para decelerar 1 (riesgo de plasma)?');
    if (ok) { this.discharge(1); this.setSpeed(sh.speed - 1); yield* this.plasmaRoll(5, 'Fryby'); }
  }
  if (t === 'star' && o.final && sh.speed === 0) { sh.orbitStar = n; yield this.announce(null, 'Exodus entra en órbita de ' + this.starName(n) + '.'); }
};
P.hasSubstar = function (n) { const s = this.systemOf(n); if (!s) return false; return (s.slots || []).some(sl => sl.some(w => ['icy', 'carbon', 'phoenix'].indexOf(w[0]) >= 0)); };

// ---------- Tabla de Riesgo de Plasma (H6) ----------
const PLASMA = P._PLASMA = {
  1: { 1: 'C3', 2: 'C4' },                                 // pod relativista
  2: { 1: 'C1', 2: 'C3', 3: 'C4', 4: 'C5' },              // llamarada
  3: { 1: 'C0', 2: 'C1' },                                  // disco de escombros
  4: { 1: 'C0', 2: 'C2', 3: 'C3', 4: 'C4', 5: 'C5' },     // Oort icebraking
  5: { 1: 'C1', 2: 'C2', 3: 'C4', 4: 'C5', 5: 'C5' },     // fryby
};
P.plasmaColumn = function (row, eff) { return PLASMA[row][Math.min(eff, 6)] || null; };
P.plasmaRoll = function* (row, why, o) {
  o = o || {};
  const rolls = this.isGhost() ? 2 : 1;   // F5a/H6: dos tiradas si es nave fantasma
  const mod = (o.dustbug ? 1 : 0) + (this.ship.emShields || 0) + (this.ship.fieldBubble || 0) + (this.dozyearFlags.podBonus && row === 1 ? this.dozyearFlags.podBonus : 0) + (this.hannoMod ? this.hannoMod() : 0);
  const results = [];
  for (let k = 0; k < rolls; k++) {
    const d = this.d6(); const eff = d + mod; const col = PLASMA[row][Math.min(eff, 6)] || null;
    yield this.announce(null, `Riesgo de plasma (${why}): dado ${d}${mod ? ' +' + mod : ''} → ${col || 'a salvo'}.`);
    if (col) results.push(col);
  }
  for (const col of results) yield* this.plasmaEffect(col, o);
  return results.length > 0;
};
P.plasmaEffect = function* (col, o) {
  const erode = col === 'C0' ? 2 : col === 'C2' ? 1 : 0;   // (el personal de aterrizaje se resuelve en landingDeaths: H6f)
  if (erode) yield* this.erode(erode, 'plasma');
  if (['C0', 'C1', 'C2', 'C5'].indexOf(col) >= 0) yield* this.neutrons();
  if (col === 'C0' || col === 'C2') yield* this.killAllAwake();
  if (col === 'C1') { yield* this.rock(); yield* this.killAllAsleep(); }
  if (col === 'C3') { yield* this.rock(); yield* this.killAllAsleep(); }
  if (col === 'C4') yield* this.killAllOld();
  if (col === 'C1') { const b = this.ship.bps.concat(this.ship.shields.map(s => ({ shield: s }))); if (b.length) { const x = b[Math.floor(this.rand() * b.length)]; yield this.announce(null, `Rayo de plasma: se pierde ${x.shield ? 'el Escudo ' + NM(x.shield.color) : 'el Blueprint ' + x.shape}.`); if (x.shield) yield* this.loseShield(x.shield, true); else yield* this.loseBlueprint(x.shape, 'lightning'); const nug = this.addNuggetToBow(); } }   // H6b: el Rayo se aplica «después de todos los demás resultados»
};
P.neutrons = function* () {
  let n = 0;
  for (const id of IDEO_IDS) for (const w of this.wcsOnMat(id)) if (w.neutron) { yield* this.discardWorkcell(w, false, 'sensible a neutrones'); n++; }
  if (n) yield this.announce(null, `Neutrones: ${n} Workcell(s) sensibles se descartan.`);
};
P.rock = function* () { const aw = this.liveCybs().filter(c => c.loc === 'slot'); if (!aw.length) return; const c = aw[Math.floor(this.rand() * aw.length)]; yield* this.killCyborg(c, 'meteorito'); };
P.killAllAwake = function* () { for (const c of this.liveCybs().filter(c => c.loc === 'slot')) yield* this.killCyborg(c, 'plasma'); };
P.killAllAsleep = function* () { for (const c of Object.values(this.cyborgs)) if (c.loc === 'jar') { c.loc = 'dead'; this.soylent.push(c.id); yield* this.checkFounder(c.ideo); } yield this.announce(null, 'Los durmientes en las Jars mueren.'); };
P.killAllOld = function* () { for (const c of this.liveCybs().filter(c => c.age >= 5 && (c.loc === 'slot' || c.loc === 'jar'))) { if (c.loc === 'jar') { c.loc = 'dead'; this.soylent.push(c.id); yield* this.checkFounder(c.ideo); } else yield* this.killCyborg(c, 'plasma (mayor)'); } };

if (typeof module !== 'undefined' && module.exports) module.exports = IS;
})(typeof self !== 'undefined' ? self : this);
