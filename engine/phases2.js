/* Interstellar — Elecciones (F3), D3 tiradas de celda, D6 desgaste y envejecimiento, D7 refresco. */
(function (root) {
'use strict';
const IS = (typeof require !== 'undefined' && typeof module !== 'undefined') ? (require('./ship.js')) : root.IS;
const { Game, IDEO_IDS, SHAPES, DATA } = IS;
const P = Game.prototype;
const NM = id => IS.IDEOS.find(i => i.id === id).name;

// ---------- F3 Elecciones ----------
// Votos de un JUGADOR (no ideología): Medallones + la estrella del Comandante en todos sus playmats.
P.votesOf = function (seat) {
  let v = 0;
  for (const id of IDEO_IDS) if (this.mats[id].controlledBy === seat) v += Object.keys(this.medallions).filter(k => this.medallions[k] === id).length;
  if (this.commander && this.mats[this.commander].controlledBy === seat) v += 1;   // la estrella del Comandante vale 1 voto
  return v;
};
P.checkElection = function* () {
  if (!this.needElection) return;
  const why = this.needElection; this.needElection = null;
  // F3: «Un candidato può essere qualsiasi Cyborg Risvegliato» (en la plancia y no recién nacido); no hace falta elección si hay uno solo
  const cybsOf = i => this.ideoCyborgs(i).filter(c => c.loc === 'slot' && !c.newborn);
  const cands = this.awakeIdeos();
  const awakeC = cands.reduce((a, i) => a.concat(cybsOf(i)), []);
  if (awakeC.length === 0) { yield this.announce(null, 'Nadie despierto: no hay elección (nave fantasma).'); if (this.commander) this.lastCommander = this.commander; this.commander = null; return; }
  let winnerCyb;
  const seatsWith = [...new Set(cands.map(i => this.mats[i].controlledBy))];
  const woC = awakeC.find(c => c.id === 'wophe' && this.wisdomActive('wophe'));
  if (awakeC.length === 1) winnerCyb = awakeC[0];
  else if (woC) { winnerCyb = woC; yield this.announce(woC.ideo, 'Sabiduría de Wophe: gana siempre las elecciones.'); }
  else {
    yield this.announce(null, `Elección de Comandante (${why === 'mutiny' ? 'motín' : 'muerte del Comandante'}). Cada jugador, despierto o dormido, entrega TODOS sus votos señalando a un jugador que controle un candidato.`);
    const tally = {};
    for (const p of this.players) {
      const v = this.votesOf(p.seat);
      const opts = seatsWith.map(s => ({ v: s, label: `Jugador ${s + 1} (${cands.filter(i => this.mats[i].controlledBy === s).map(i => NM(i) + ': ' + cybsOf(i).map(c => c.name).join('/')).join(', ')})` }));
      const who = this.commander && this.mats[this.commander].controlledBy === p.seat ? this.commander : p.ideos[0];
      const pick = yield this.ask(who, 'vote', `Elección: señala con el dedo a un candidato. Tienes ${v} voto(s).`, opts, { seat: p.seat, votes: v });
      tally[pick] = (tally[pick] || 0) + v;
    }
    const max = Math.max(...seatsWith.map(s => tally[s] || 0));
    const tied = seatsWith.filter(s => (tally[s] || 0) === max);
    if (tied.length > 1) {
      // empate: el candidato empatado con menor Número de Orden de Pulso
      const tc = cands.filter(i => tied.indexOf(this.mats[i].controlledBy) >= 0).sort((a, b) => IDEO_IDS.indexOf(a) - IDEO_IDS.indexOf(b))[0];
      const cs = cybsOf(tc);
      winnerCyb = cs.length === 1 ? cs[0] : this.cyborgs[yield this.ask(tc, 'newCommander', 'Empate: ganas por Número de Orden de Pulso; elige a tu Cyborg Comandante.', cs.map(c => ({ v: c.id, label: NM(c.ideo) + ' · ' + c.name })))];
    } else {
      // el jugador con más votos elige al nuevo Comandante entre los Cyborgs Despiertos que controla
      const seat = tied[0]; const mine = cands.filter(i => this.mats[i].controlledBy === seat).reduce((a, i) => a.concat(cybsOf(i)), []);
      winnerCyb = mine.length === 1 ? mine[0] : this.cyborgs[yield this.ask(mine[0].ideo, 'newCommander', 'Has ganado la elección: elige a tu Cyborg Comandante.', mine.map(c => ({ v: c.id, label: NM(c.ideo) + ' · ' + c.name })))];
    }
  }
  const winnerIdeo = winnerCyb.ideo;
  // e) transferencia de estrellas
  const old = this.commander;
  if (old) this.mats[old].shadows.star = false;
  this.commander = winnerIdeo; this.commanderCyb = winnerCyb.id; this.mats[winnerIdeo].shadows.star = true;
  yield this.announce(winnerIdeo, `${winnerCyb.name} (${NM(winnerIdeo)}) es el nuevo Comandante.`);
  // f) la Agenda del Comandante sigue en su mano (pasa al nuevo si aún la tiene)
  // g) Mandato democrático (solo tras un motín): cancelar regulaciones y aplicar nuevas, sin posibilidad de motín
  if (why === 'mutiny') {
    yield this.announce(winnerIdeo, 'Mandato democrático: el nuevo Comandante puede aplicar nuevas Regulaciones (no pueden ser objeto de motín).');
    this.regs = { enforced: {} };
    yield* this.regulationLoop();
  }
  if (why === 'mutiny' || why === 'commanderDied' || why === 'helm') yield* this.divorceIllegal();
};
P.divorceIllegal = function* () {
  const law = this.commanderLaw(); if (!this.marriages) return;
  const keep = [];
  for (const m of this.marriages) {
    let illegal = false;
    if (law === 'polycule') illegal = true;
    else if (law === 'heterogamy') { const a = this.cyborgs[m.cyb[0]], b = this.cyborgs[m.cyb[1]]; illegal = !!(a && b && a.sex === b.sex); }
    if (illegal) { this.endMarriage(m); yield this.announce(null, `Divorcio automático (ilegal): ${m.ideos.map(NM).join(' y ')}.`); } else keep.push(m);
  }
  this.marriages = keep;
  // F4b: «il matrimonio con più di un partner è permesso solo durante la poligamia, e se la poligamia non è più legale, il Comandante sceglie quali unioni poligame sono rotte»
  if (law !== 'polygamy') {
    for (let g = 0; g < 12; g++) {
      const multi = IDEO_IDS.find(i => this.marriedTo(i).length > 1); if (!multi) break;
      const ms = this.marriedTo(multi);
      const m = yield this.ask(this.commander, 'breakUnion', `La poligamia ya no es legal: ${NM(multi)} tiene ${ms.length} matrimonios. El Comandante elige cuál se rompe.`, ms.map((x, k) => ({ v: k, label: `Romper ${x.ideos.map(NM).join(' y ')}` })));
      const br = ms[m]; this.endMarriage(br);
      yield this.announce(null, `Divorcio (poligamia ilegal): ${br.ideos.map(NM).join(' y ')}.`);
    }
  }
};

// ---------- Tablas (notes 12) ----------
// Workcell: fila Isótopo / Übermensch. Devuelve {ok, crit} para un dado y estado de aumento.
P.workcellDie = function (d, aug) {
  const f = this.ship.funding;
  if (f === 'isotope') return { ok: d === 1 || (aug && d === 2), crit: d === 6 };
  return { ok: d <= 2 || (aug && d <= 4), crit: d === 6 };
};
P.gooDie = function (d, aug) {
  const red = this.ship.alert === 'red';
  if (red) return { ok: d <= 2 || (aug && d <= 4), crit: d >= 5 };
  return { ok: d === 1 || (aug && d <= 3), crit: d >= 4 };
};
P.rollCyborgDie = function (ideo) {
  const w = this.workerOf(ideo);
  if (w.kind === 'cyborg' && w.cyb.posthuman) { const a = this.d6(), b = this.d6(); return { d: a, d2: b }; }
  return { d: this.d6() };
};

// ---------- D3 Tiradas de celda ----------
P.phaseD3 = function* () {
  // Orden decidido por el Comandante entre las celdas con trabajadores
  const pend = [];
  const wcAssign = {}; const gooAssign = {}; const preg = [];
  for (const id of IDEO_IDS) {
    const a = this.assign[id]; if (!a) continue;
    if (a.k === 'wc') (wcAssign[a.uid] = wcAssign[a.uid] || []).push(id);
    else if (a.k === 'goo') (gooAssign[a.shape] = gooAssign[a.shape] || []).push(id);
    else if (a.k === 'preg') preg.push(id);
  }
  // D3b "EASILY MISSED": las tiradas de Goo van antes de las celdas de Mantenimiento (D4); aquí van todas las tiradas
  const jobs = [];
  for (const uid in wcAssign) jobs.push({ k: 'wc', uid: +uid, workers: wcAssign[uid], label: 'Workcell ' + (this.findWorkcell(+uid) || { card: { t: '?' } }).card.t });
  for (const sh in gooAssign) jobs.push({ k: 'goo', shape: sh, workers: gooAssign[sh], label: 'Goo ' + sh });
  for (const id of preg) jobs.push({ k: 'preg', workers: [id], label: 'Embarazo de ' + NM(id) });
  // Goo sin trabajadores se propaga (H4): cualquier Goo que ya existía desde un Dozyear anterior
  for (const g of this.goos) if (g.born < this.dozyear && !gooAssign[g.shape]) jobs.push({ k: 'goo', shape: g.shape, workers: [], label: 'Goo ' + g.shape + ' (sin Trabajadores)' });
  let rest = jobs.slice();
  while (rest.length) {
    let job;
    if (rest.length === 1) job = rest[0];
    else job = yield this.ask(this.helmIdeo(), 'rollOrder', 'Comandante: elige la siguiente celda a resolver (D3).', rest.map(j => ({ v: j, label: j.label })));
    rest = rest.filter(j => j !== job);
    if (job.k === 'wc') yield* this.workcellRoll(job);
    else if (job.k === 'goo') yield* this.gooRoll(job);
    else yield* this.motherhoodRoll(job);
    if (this.over) return;
  }
};

// ---------- H1 Tirada de Workcell ----------
P.workcellRoll = function* (job) {
  const f = this.findWorkcell(job.uid); if (!f) return;
  const card = f.card; const shape = card.shape;
  if (card.nugget && !this.unflippedOutsideCosmos().length) { yield this.announce(null, `«${card.t}»: sin Nuggets sin voltear fuera del Cosmos; no se puede tirar.`); return; }
  if (card.useReq && !this.useReqMet(card)) { yield this.announce(null, `«${card.t}»: no se cumplen los requisitos de uso.`); return; }
  const redeye = this.learning === 'redeye';
  const rolls = [];
  for (const id of job.workers) {
    const w = this.workerOf(id);
    const isCyb = w.kind === 'cyborg';
    const rd = this.rollCyborgDie(id);
    let d = rd.d; if (rd.d2 != null) { const ch = yield this.ask(id, 'posthumanDie', `Posthumano: dados ${rd.d} y ${rd.d2}; elige uno.`, [{ v: rd.d, label: String(rd.d) }, { v: rd.d2, label: String(rd.d2) }]); d = ch; }
    const aug = this.augmented(id, shape) && (redeye || isCyb);   // H1d: «un Cyborg (o un Avatar, si «ojos rojos») Aumentado»
    rolls.push({ id, isCyb, w, d, aug, ...this.workcellDie(d, aug) });
  }
  const eligible = rolls.filter(r => r.ok);
  yield this.announce(null, `Tirada de «${card.t}»: ` + rolls.map(r => `${NM(r.id)} ${r.d}${r.ok ? '✓' : ''}`).join(', ') + (eligible.length ? ' → ÉXITO' : ' → fracaso'));
  // Estrés y muertes por 6, y brotes de Goo por tirada < Estrés (solo Cyborgs)
  const ideoCrit = [];
  for (const r of rolls) if (r.isCyb) {
    if (r.d === 6) ideoCrit.push(r);
    if (r.d < this.stressOf(r.id)) { yield* this.gooOutbreak(shape); }
  }
  let impactDone = false;
  if (eligible.length) {
    // f) Ingeniero Jefe
    let chief;
    const ids = eligible.map(r => r.id);
    if (ids.length === 1) chief = ids[0];
    else { const owner = f.mat; chief = yield this.ask(owner, 'chief', `Empate: ${NM(owner)} (dueño del playmat) elige al Ingeniero Jefe.`, ids.map(i => ({ v: i, label: NM(i) }))); }
    // g) Recompensa de aumento (antes del impacto en el texto; orden no relevante)
    const rewardTo = rolls.filter(r => (this.learning === 'redeye' ? !r.isCyb : r.isCyb));
    for (const r of rewardTo) if (this.grantAug(r.id, shape)) yield this.announce(r.id, `${NM(r.id)} gana un Aumento de «${shape}».`);
    yield* this.checkPosthumanByAug();
    // Impacto (puede declinarse)
    // E6: los resultados de un experimento temerario (Workcell con Pepita «por investigar») NO pueden ser negados por el Ingeniero Jefe.
    const doIt = card.nugget ? true : yield this.askYesNo(chief, 'performImpact', `${NM(chief)} es el Ingeniero Jefe de «${card.t}». ¿Ejecutar el impacto?`);
    if (doIt) { yield* this.applyCardEffect(card, chief, { rolls, workcell: f }); impactDone = true; }
    // Éxito de Workcell con cúpula de radio (H1k)
    yield* this.launchRadio(card);
  }
  // Arduinna: designa cualquier tirada de Workcell para crear Goo
  const ard = this.cyborgs.arduinna;
  if (ard && ard.loc === 'slot' && this.wisdomActive('arduinna') && this.ship.bps.find(b => b.shape === shape && !b.goo) && this.goo[shape].state !== 'domesticated') {
    const y = yield this.askYesNo(ard.ideo, 'arduinnaGoo', `Arduinna: ¿crear Goo (${shape}) con esta tirada?`); if (y) yield* this.gooOutbreak(shape);
  }
  // h) post-recompensa: cada Cyborg con 6 sufre Estrés; si Risky, muere (salvo ED02)
  for (const r of ideoCrit) {
    if (r.w.cyb.loc === 'dead') continue;
    // Siddhartha: sin estrés en tirada 6 de Celda (Sabiduría)
    // Siddhartha: «No Cyborgs onboard suffer Stress with a Cell roll of '6'» solo quita el ESTRÉS; la muerte de una Workcell con RISCO (D3a/H1g) sigue en pie
    if (this.wisdom('siddhartha', r.id) && !(card.risky && !this.riskyIgnored())) { continue; }
    if (card.risky && !this.riskyIgnored()) yield* this.killCyborg(r.w.cyb, 'Workcell Arriesgada (6)');
    else { this.addStress(r.id, 1); yield this.announce(r.id, `${NM(r.id)} sufre 1 Estrés (6 en tirada).`); }
  }
  // Las Workcells con éxito vuelven los dados al trapecio en D7
};
P.riskyIgnored = function () { return Object.values(this.earthData).some(e => e.faceup && e.id === 'ISED02'); };
P.useReqMet = function (card) { return true; };
P.checkPosthumanByAug = function* () {
  if (this.posthuman) return;
  const c = IDEO_IDS.filter(i => this.countAug(i) >= 4);
  if (c.length) yield* this.becomePosthuman(c[0], 'aug');
};

// ---------- H3 Tirada de Goo ----------
P.gooRoll = function* (job) {
  const shape = job.shape;
  const bp = this.ship.bps.find(b => b.shape === shape); if (!bp) return;
  const rolls = [];
  for (const id of job.workers) {
    const w = this.workerOf(id);
    const rd = this.rollCyborgDie(id);
    let d = rd.d; if (rd.d2 != null) d = yield this.ask(id, 'posthumanDie', `Posthumano: dados ${rd.d} y ${rd.d2}; elige uno.`, [{ v: rd.d, label: String(rd.d) }, { v: rd.d2, label: String(rd.d2) }]);
    rolls.push({ id, w, d, aug: this.augmented(id, shape) && true, ...this.gooDie(d, this.augmented(id, shape)) });
  }
  const red = this.ship.alert === 'red';
  const noEat = this.gooPassive && this.gooPassive.dozyear === this.dozyear;
  const win = rolls.filter(r => r.ok);
  yield this.announce(null, `Pelea contra Goo (${shape}, ${red ? 'alerta roja' : 'alerta amarilla'}): ` + rolls.map(r => `${NM(r.id)} ${r.d}${r.ok ? '✓' : ''}`).join(', ') + (win.length ? ' → ÉXITO' : ' → fracaso'));
  // d) Cyborgs con tirada crítica mueren
  for (const r of rolls) if (r.w.kind === 'cyborg' && r.crit) yield* this.killCyborg(r.w.cyb, 'muerto por el Goo');
  if (win.length) {
    if (red) {
      const chief = win.length === 1 ? win[0].id : yield this.ask(this.helmIdeo(), 'chief', 'Elige el Ingeniero Jefe de la pelea de Goo.', win.map(r => ({ v: r.id, label: NM(r.id) })));
      this.killGoo(shape);
      const gotCh = yield* this.awardMed('champion', chief);
      yield this.announce(chief, `Goo (${shape}) eliminado.` + (gotCh ? ` ${NM(chief)} recibe el Medallón Campeón.` : ''));
    } else {
      const chief = win.length === 1 ? win[0].id : yield this.ask(this.helmIdeo(), 'chief', 'Elige quién se queda el Goo domesticado.', win.map(r => ({ v: r.id, label: NM(r.id) })));
      this.domesticateGoo(shape, chief);
      yield this.announce(chief, `Goo (${shape}) domesticado por ${NM(chief)}.`);
    }
    const rewardTo = rolls.filter(r => (this.learning === 'redeye' ? r.w.kind === 'avatar' : r.w.kind === 'cyborg'));
    for (const r of rewardTo) if (this.grantAug(r.id, shape)) yield this.announce(r.id, `${NM(r.id)} gana un Aumento de «${shape}».`);
    yield* this.checkPosthumanByAug();
  } else if (!noEat) {
    yield* this.gooSpread(shape);
  } else yield this.announce(null, 'God Particle: este Dozyear el Goo no puede matar ni comer.');
};
// H4 Propagación
P.gooSpread = function* (shape) {
  yield this.announce(null, `¡El Goo (${shape}) se propaga!`);
  const eat = [];
  for (const id of IDEO_IDS) for (const w of this.wcsOnMat(id)) if (w.shape === shape) eat.push(w);
  if (eat.length) {
    for (const w of eat) {
      // mueren los Cyborgs en esas Workcells (incluyendo peleadores)
      yield* this.discardWorkcell(w, false, 'comida por el Goo');
    }
    // los Cyborgs de las ranuras con Workcells comidas también mueren (H4: "kills all Cyborgs on those Workcells")
    yield this.announce(null, `El Goo se come ${eat.length} Workcell(s) de ${shape}.`);
  } else {
    const fuelEater = (shape === 'batteries' || shape === 'engine') && this.ship.fuel > 0;   // B9d/B9e/H4a: la Melma de Baterías o de Motor se come el carburante en vez del Blueprint
    if (fuelEater) { this.ship.fuel = 0; yield this.announce(null, 'Goo comedor de combustible: se pierden TODOS los pasos de combustible.'); }
    else if (this.wisdomActive('arduinna')) { yield this.announce(null, 'Sabiduría de Arduinna: el Goo no puede comerse un Blueprint.'); }
    else { yield* this.loseBlueprint(shape, 'goo'); this.goos = this.goos.filter(g => g.shape !== shape); }
    // Goo se extingue al consumir el Blueprint
    if (!fuelEater) { /* extinguido */ }
  }
};

// ---------- H5 Tirada de Maternidad ----------
P.motherhoodRoll = function* (job) {
  const id = job.workers[0]; const w = this.workerOf(id);
  if (w.kind !== 'cyborg') return;
  const m = w.cyb;
  const fertile = m.hermaphrodite ? [1, 2, 3] : (DATA.fertility[String(m.age)] || []);
  const auto = (this.autoMother && this.autoMother === this.dozyear) || this.wisdom('meskhenet', id);
  const rolled = []; let d = this.d6(); rolled.push(d); let ok = auto || fertile.indexOf(d) >= 0;
  const married = this.marriedTo(id).length > 0;
  if (!ok && (married || this.commanderLaw() === 'polycule')) { const d2 = this.d6(); rolled.push(d2); yield this.announce(id, `Reintento por matrimonio/polycule: ${d} → ${d2}`); d = d2; ok = fertile.indexOf(d) >= 0; }
  yield this.announce(id, `Tirada de Maternidad de ${m.name}: ${d}${auto ? ' (automático)' : ''} → ${ok ? 'ÉXITO' : 'fracaso'}`);
  // H5a: «Si se tira un 6, la madre sufre 1 Estrés» (cada dado tirado)
  for (const x of rolled) if (x === 6 && !this.wisdom('siddhartha', id)) { this.addStress(id, 1); yield this.announce(id, `${NM(id)} sufre 1 Estrés (6 en Maternidad).`); }
  if (!ok) return;
  // H5: «un Cyborg de cualquier ideología Dormida a su elección» (Ricettacoli o Soylent Green); H5c: la Ideología no puede tener ya un Cyborg Despierto ni un recién nacido (A3b) y debe poder hacer sitio (B6b)
  const cands = this.newbornCandidates(id);
  if (!cands.length) { yield this.announce(id, 'No hay Cyborgs disponibles para nacer.'); return; }
  const pick = yield this.ask(id, 'newborn', `${m.name} da a luz: elige un Cyborg de una ideología Dormida.`, cands.map(c => ({ v: c.id, label: `${c.name} (${NM(c.ideo)}) ${c.loc === 'dead' ? '— de la Soylent Green Pile' : '— de las Jars'}` })));
  const nb = this.cyborgs[pick];
  yield* this.bearNewborn(nb);
};
P.slotForNewborn = function (ideo) { return this.mats[ideo].slots.some(s => !s.busted && !s.cyb && s.wcs.every(w => this.trashable(w))); };
P.newbornCandidates = function (motherIdeo) {
  const out = [];
  for (const c of Object.values(this.cyborgs)) {
    if (c.loc !== 'jar' && c.loc !== 'dead') continue;
    if (this.isIdeoAwake(c.ideo) || c.ideo === motherIdeo || this.posthumanIdeo(c.ideo)) continue;
    if (Object.values(this.cyborgs).some(x => x.ideo === c.ideo && x.loc === 'slot' && x.newborn)) continue;   // A3b: un solo Trabajador por Ideología
    if (!this.slotForNewborn(c.ideo)) continue;
    out.push(c);
  }
  return out;
};
P.posthumanIdeo = function (ideo) { return this.posthuman === ideo && false; };
P.bearNewborn = function* (nb) {
  const id = nb.ideo; const mat = this.mats[id];
  const freeSlots = mat.slots.map((s, i) => ({ s, i })).filter(({ s }) => !s.busted && !s.cyb && s.wcs.every(w => this.trashable(w)));   // B6b: solo se eliminan Workcells sin fichas
  if (!freeSlots.length) { yield this.announce(id, 'No hay ranura libre para el recién nacido.'); return; }
  const opts = [];
  for (const { s, i } of freeSlots) { if (!s.wcs.length) opts.push({ v: { slot: i }, label: `Ranura ${i + 1}` }); else opts.push({ v: { slot: i, trash: true }, label: `Ranura ${i + 1} (descartando sus Workcells)` }); }
  const d = yield this.ask(id, 'newbornSlot', `${NM(id)}: dónde se coloca ${nb.name}.`, opts);
  if (d.trash) for (const w of mat.slots[d.slot].wcs.slice()) yield* this.discardWorkcell(w, false, 'descartada por el recién nacido');
  nb.loc = 'slot'; nb.mat = id; nb.slot = d.slot; nb.newborn = true; nb.age = 1; nb.orphan = false;
  this.soylent = this.soylent.filter(x => x !== nb.id);
  mat.slots[d.slot].cyb = nb;
  yield this.announce(id, `${nb.name} nace y se coloca en ${NM(id)} (no puede asignarse hasta el próximo Dozyear).`);
};

// ---------- Hacerse Posthumano (E6c, H1g) ----------
P.becomePosthuman = function* (ideo, how) {
  if (this.posthuman || this.posthumanGone) return;
  this.posthuman = ideo;
  yield this.announce(ideo, `${NM(ideo)} se convierte en Posthumano (${how}). La partida pasa a Competitiva.`);
  this.endgame = 'king';
  // Asimilación: matar a los dos Cyborgs de la ideología (si viven) y poner la placa Posthumana
  // Glosario Posthuman: «Usa la carta Postumano per sostituire i Cyborg ... in uno slot sul tappetino, distruggendo le celle di lavoro se necessario»: ocupa el lugar de un Cyborg sustituido; si ninguno estaba en una ranura, el jugador elige cualquier ranura no destruida (se descartan sus Workcells).
  const mat = this.mats[ideo]; const freed = [];
  for (const c of this.ideoCyborgs(ideo)) if (c.loc === 'slot' && c.slot != null && freed.indexOf(c.slot) < 0) freed.push(c.slot);
  for (const c of this.ideoCyborgs(ideo)) if (c.loc !== 'dead') { this.medallionBlocked = true; if (c.loc === 'jar') { c.loc = 'dead'; this.soylent.push(c.id); } else yield* this.killCyborg(c, 'Asimilación posthumana'); this.medallionBlocked = false; }
  let cand = freed.filter(i => !mat.slots[i].busted && !mat.slots[i].cyb);
  if (!cand.length) cand = mat.slots.map((s, i) => i).filter(i => !mat.slots[i].busted && !mat.slots[i].cyb);
  let sl = -1;
  if (cand.length === 1) sl = cand[0]; else if (cand.length > 1) sl = yield this.ask(ideo, 'posthumanSlot', 'Posthumano: ¿en qué ranura se coloca su carta?', cand.map(i => ({ v: i, label: `Ranura ${i + 1}` + (mat.slots[i].wcs.length ? ' (se descartan sus Workcells)' : '') })));
  const ph = { id: 'posthuman', ideo, name: 'Posthumano', posthuman: true, age: 0, loc: 'slot', mat: ideo, slot: sl, sex: 'F', phSex: 'F', newborn: false, twin: true };
  if (sl >= 0) { for (const w of mat.slots[sl].wcs.slice()) yield* this.discardWorkcell(w, false, 'descartada por el Posthumano'); this.cyborgs.posthuman = ph; this.ideos[ideo].cyb.P = ph; mat.slots[sl].cyb = ph; }
};

// ---------- D6 Desgaste y envejecimiento ----------
P.phaseD6 = function* () {
  const protectedCyb = this.sangrecytes || null;
  for (const c of this.liveCybs().filter(x => x.loc === 'slot' && !x.posthuman)) {
    if (c.loc !== 'slot') continue;
    if (c.newborn) { continue; }
    if (protectedCyb === c.id) { yield this.announce(c.ideo, `${c.name} no envejece ni hace tirada de desgaste (Sangrecytes).`); continue; }
    const ageAdj = this.isOld(c) ? this.adjustedAge(c) : null;
    if (c.age >= 5) {
      const surv = this.surviveFaces(c);
      const d = this.d6(); const ok = surv.indexOf(d) >= 0;
      yield this.announce(c.ideo, `Desgaste de ${c.name} (edad ajustada ${ageAdj}): ${d} → ${ok ? 'sobrevive' : 'muere'}.`);
      if (!ok) { yield* this.killCyborg(c, c.sex === 'F' ? 'cáncer' : 'Alzheimer'); continue; }
    }
    if (c.loc === 'slot' && !this.landingParty(c)) { if (c.age < 8) c.age++; }
  }
  this.sangrecytes = null;
  // Cyborgs de los aterrizajes: envejecen si faltan condiciones (se gestiona en pods.js)
  if (this.landingAging) yield* this.landingAging();
};
P.adjustedAge = function (c) {
  const noMale = Object.values(this.earthData).some(e => e.faceup && e.id === 'ISED04');
  const noFem = Object.values(this.earthData).some(e => e.faceup && e.id === 'ISED05');
  const ignore = c.sex === 'M' ? noMale : noFem;
  const st = ignore ? 0 : this.stressOf(c.ideo);
  return Math.min(8, c.age + st);
};
P.surviveFacesAt = function (c, a) {   // dados de supervivencia de la carta del Cyborg para la edad (ajustada) a
  const ov = DATA.surviveOverride[c.id];
  if (ov && ov[a]) return ov[a];
  return DATA.survive[String(Math.max(5, Math.min(8, a)))] || [];
};
P.surviveFaces = function (c) { return this.surviveFacesAt(c, this.adjustedAge(c)); };
P.landingParty = function (c) { return false; };

// ---------- D7 Refresco ----------
P.phaseD7 = function* () {
  // a) los Trabajadores vuelven (excepto recién nacidos, que se gestiona en j)
  this.assign = {}; this.resetCells();
  // b) Archienemigos
  const aw = this.awakeIdeos();   // Despiertas con algún Cyborg NO recién nacido (awakeCyborg() puede devolver al recién nacido aunque haya un adulto)
  const pairs = [[0, 3], [1, 4], [2, 5]];
  for (const [a, b] of pairs) { const A = IDEO_IDS[a], B = IDEO_IDS[b]; if (aw.indexOf(A) >= 0 && aw.indexOf(B) >= 0 && !this.wisdom('wophe', A) && !this.wisdom('wophe', B)) { this.addStress(A, 1); this.addStress(B, 1); yield this.announce(null, `Archienemigos ${NM(A)}–${NM(B)}: +1 Estrés a cada uno.`); } }
  // c) Éxtasis marital
  if (this.marriages) for (const m of this.marriages.slice()) {
    if (this.commanderLaw() === 'exogamy') { for (const i of m.ideos) if (this.stressOf(i) > 0) this.addStress(i, -1); yield this.announce(null, `Éxtasis matrimonial (exogamia): ${m.ideos.map(NM).join(' y ')} pierden 1 Estrés.`); continue; }
    // D7c: «i coniugi devono decidere tra loro quale di essi ottiene questo beneficio. Se non sono d'accordo, devono divorziare (F4c) o ciascuno prende uno stress»
    const [A, B] = m.ideos; const cho = {};
    for (const i of m.ideos) cho[i] = yield this.ask(i, 'bliss', `Éxtasis matrimonial de ${NM(A)} y ${NM(B)}: ¿quién de los dos pierde 1 Estrés? (los cónyuges deben ponerse de acuerdo)`, m.ideos.map(x => ({ v: x, label: NM(x) })));
    if (cho[A] === cho[B]) { this.addStress(cho[A], -1); yield this.announce(null, `Éxtasis matrimonial: ${NM(cho[A])} pierde 1 Estrés (acuerdo de los cónyuges).`); continue; }
    // desacuerdo: divorcio (F4c; imposible en matrimonios monógamos o combinados) o 1 Estrés para cada uno
    let div = false;
    if (['monogamy', 'arranged'].indexOf(this.commanderLaw()) < 0) { const d = {}; for (const i of m.ideos) d[i] = yield this.askYesNo(i, 'blissDivorce', `${NM(A)} y ${NM(B)} no se ponen de acuerdo con la Beatitudine: ¿divorciarse? (si no, cada uno toma 1 Estrés)`); div = d[A] && d[B]; }
    if (div) { this.endMarriage(m); yield this.announce(null, `Divorcio de ${NM(A)} y ${NM(B)}.`); }
    else { for (const i of m.ideos) this.addStress(i, 1); yield this.announce(null, `Desacuerdo conyugal: ${NM(A)} y ${NM(B)} toman 1 Estrés cada uno.`); }
  }
  // d) Dormidas
  for (const i of IDEO_IDS) if (!this.isIdeoAwake(i) && this.stressOf(i) > 0) this.addStress(i, -1);
  // e) Sabidurías (Nanshe, Confucius) y Mimarobe
  yield* this.endOfD7Wisdoms();
  // f-h) Refrescar mercado
  this.resetMarket();
  // i) nave fantasma
  if (!this.awakeIdeos().length) { yield* this.ghostGlitch(); }
  // j) recién nacidos pasan a adolescentes
  for (const c of this.liveCybs()) if (c.newborn) { c.newborn = false; }
  this.researchedThisDozyear = 0;
  this.autoMother = null; this.ship.emShields = 0; this.ship.fieldBubble = 0; this.dozyearFlags = {}; this.ship.decelNow = false; this.ship.ignitedNow = false;
};
// D7f–h: las cartas bajan para tapar huecos (fila 0 = la más baja, 0 Estrés), se roba del tope del mazo en el hueco más bajo; sin mazo, los huecos quedan arriba
P.resetMarket = function () {
  for (const sh of SHAPES) {
    if (this.lostShapes && this.lostShapes[sh]) continue;
    const cards = this.market[sh].filter(Boolean); while (cards.length < 3) { if (this.decks[sh].length) cards.push(this.decks[sh].shift()); else break; }
    this.market[sh] = [cards[0] || null, cards[1] || null, cards[2] || null];
  }
};
// H1k/G1e: el primer Tiro Workcell con éxito lanza la cúpula de la carta (una sola vez); si la carta ya no está en un slot, no hay lanzamiento
P.launchRadio = function* (card) {
  if (!card.radio || !this.findWorkcell(card.uid)) return;
  this.radios.push({ ideo: card.radio, pos: this.ship.pos }); this.ideos[card.radio].radioDome = { where: 'map' }; card.radio = null;
  yield this.announce(null, 'Se lanza una señal de radio hacia la Tierra.');
};
P.pachamamaGoo = function () { const c = this.cyborgs.pachamama; return c && c.loc === 'slot' && this.wisdomActive('pachamama') ? 1 : 0; };
P.endOfD7Wisdoms = function* () {
  const conf = this.cyborgs.confucius;
  if (conf && conf.loc === 'slot' && this.wisdomActive('confucius')) {
    for (let k = 0; k < 15; k++) {
      const mc = this.marketCards(); if (!mc.length) break;
      const r = yield this.ask(conf.ideo, 'librarian', 'Confucio bibliotecario: ¿mandar una carta del mercado al fondo de su mazo?', [{ v: null, label: 'Terminar' }].concat(mc.map(x => ({ v: x, label: x.card.t, card: x.card }))));
      if (!r) break; const c = this.takeMarketCard(r.shape, r.row); this.decks[r.shape].push(c);
      this.market[r.shape] = this.market[r.shape].filter(Boolean); while (this.market[r.shape].length < 3) this.market[r.shape].push(null);
    }
  }
  const nan = this.cyborgs.nanshe;
  if (nan && nan.loc === 'slot' && this.wisdomActive('nanshe')) {
    for (let k = 0; k < 2; k++) {
      const o = IDEO_IDS.filter(i => this.stressOf(i) > 0); if (!o.length) break;
      const r = yield this.ask(nan.ideo, 'nanshe', 'Nanshe: quita 1 Estrés a una ideología.', o.map(i => ({ v: i, label: NM(i) + ' (' + this.stressOf(i) + ')' })));
      this.addStress(r, -1);
    }
  }
};
P.ghostGlitch = function* () {   // F5b (el −1 Estrés de las Ideologías dormidas ya lo da D7d)
  for (const i of IDEO_IDS) {
    const opts = [];
    for (const s of SHAPES) if (this.mats[i].shadows.aug[s]) opts.push({ v: { aug: s }, label: 'Aumento ' + s });
    for (const s of SHAPES) if (this.mats[i].shadows.goo[s]) opts.push({ v: { goo: s }, label: 'Goo domesticado ' + s });
    this.mats[i].shadows.nuggets.forEach((n, k) => opts.push({ v: { nug: k }, label: 'Nugget' }));
    if (!opts.length) continue;
    const r = yield this.ask(i, 'glitch', 'Fallo de nave fantasma: descarta una ficha.', opts);
    if (r.aug) delete this.mats[i].shadows.aug[r.aug]; else if (r.goo) { delete this.mats[i].shadows.goo[r.goo]; this.goo[r.goo] = { state: 'pile' }; } else this.ship.bow.push(this.mats[i].shadows.nuggets.splice(r.nug, 1)[0]);
  }
};

if (typeof module !== 'undefined' && module.exports) module.exports = IS;
})(typeof self !== 'undefined' ? self : this);
