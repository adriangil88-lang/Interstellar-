/* Interstellar — mutadores de estado (muerte, estrés, Workcells, Slots, mercado, ayudas de decisión).
   Todo lo que el motor hace automáticamente se anuncia con yield G.announce(...) (popup + OK para el humano). */
(function (root) {
'use strict';
const IS = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./core.js') : root.IS;
const { Game, IDEO_IDS, SHAPES } = IS;
const P = Game.prototype;

// ---------- Protocolo de decisiones ----------
// options: [{v, label}]; el driver responde con el valor v elegido. who = ideología que decide (o null = el motor/Comandante).
P.ask = function (who, kind, prompt, options, meta) { return { t: 'choose', who, kind, prompt, options, meta: meta || {} }; };
// Un aviso PRIVADO (meta.private = ideología que lo ve) no debe filtrar su contenido en el registro público (G.log, pestaña «Registro»): ahí solo va meta.publicText.
P.announce = function (who, text, meta) { this.say(meta && meta.private ? (meta.publicText || 'Alguien mira información privada.') : text); return { t: 'announce', who, text, meta: meta || {} }; };
P.askYesNo = function (who, kind, prompt, meta) { return this.ask(who, kind, prompt, [{ v: true, label: 'Sí' }, { v: false, label: 'No' }], meta); };
// Quién decide por una ideología: el jugador que la controla.
P.deciderSeat = function (ideo) { return ideo == null ? this.commanderSeat() : this.mats[ideo].controlledBy; };
P.commanderSeat = function () { return this.commander ? this.mats[this.commander].controlledBy : 0; };

// ---------- Cyborgs, Trabajadores, asignaciones ----------
P.cybAt = function (ideo, sex) { return this.ideos[ideo].cyb[sex]; };
P.liveCybs = function () { return Object.values(this.cyborgs).filter(c => c.loc !== 'dead'); };
P.slotOfCyb = function (c) {
  if (c.loc !== 'slot') return null;
  const m = this.mats[c.mat]; return { mat: m, slot: m.slots[c.slot], idx: c.slot };
};
P.workerKey = function (ideo) { return ideo; };
P.assignmentOf = function (ideo) { return this.assign[ideo] || null; };
P.unassign = function (ideo) { delete this.assign[ideo]; };
// ¿es mayor (Edad ≥5)?
P.isOld = function (c) { return c.age >= 5; };
P.isFemale = function (c) { return c.sex === 'F' || (c.posthuman && c.phSex === 'F'); };
// Mata a todos los Trabajadores asignados que cumplan pred(assignment). Cyborgs mueren; Avatares vuelven a su trapecio.
P.killWorkersWhere = function* (pred, why) {
  for (const id of IDEO_IDS) {
    const a = this.assign[id];
    if (!a || !pred(a, id)) continue;
    const w = this.workerOf(id);
    this.unassign(id);
    if (w.kind === 'cyborg') yield* this.killCyborg(w.cyb, why);
  }
};
P.killCyborg = function* (c, why) {
  if (!c || c.loc === 'dead') return;
  const wasCmdr = this.commanderCyb === c.id;
  const prevAssign = this.assign[c.ideo];
  if (c.loc === 'slot') { const s = this.mats[c.mat].slots[c.slot]; if (s.cyb === c) s.cyb = null; }
  if (this.assign[c.ideo] && this.workerOf(c.ideo).cyb === c) delete this.assign[c.ideo];
  if (c.posthuman) { this.posthuman = null; this.posthumanGone = true; c.posthuman = false; }   // su carta sale del juego
  c.loc = 'dead'; c.mat = null; c.slot = null; c.newborn = false;
  if (wasCmdr) { this.commanderCyb = null; this.needElection = 'commanderDied'; }   // el estado de mando se actualiza antes de cualquier aviso
  this.soylent.push(c.id);
  yield this.announce(null, `${c.name} muere (${why || 'causa desconocida'}).`);
  // Matrimonios: viudedad (F4d)
  this.widow(c);
  // Medallón Founder (B12): el último en tener ambos Cyborgs en la Soylent Green Pile
  yield* this.checkFounder(c.ideo);
  return prevAssign;
};
// F4ci: al disolverse un matrimonio (muerte o divorcio) el anillo colocado vuelve a su trapecio (solo ESE anillo: con poligamia otros matrimonios usan otros anillos)
// B12a: «Fundador» al ÚLTIMO que tiene a todos sus Cyborgs (los dos originales y los nacidos; no cuenta el Posthumano) en la Soylent Green Pile; se comprueba cada vez que un Cyborg entra en la pila, muera como muera.
P.checkFounder = function* (ideo) {
  if (this.medallionBlocked) return;
  const cs = this.ideoCyborgs(ideo).filter(x => !x.posthuman && x.id !== 'posthuman');
  if (cs.length && cs.every(x => x.loc === 'dead')) { const ok = yield* this.awardMed('founder', ideo); if (ok) yield this.announce(null, 'Medallón Fundador para ' + this.ideos[ideo].name + ' (todos sus Cyborgs en la Soylent Green Pile).'); }
};
P.endMarriage = function (m) {
  if (!this.marriages) this.marriages = [];
  this.marriages = this.marriages.filter(x => x !== m);
  if (m.ring && this.ideos[m.ring]) this.ideos[m.ring].ringAvailable = true;
};
P.widow = function (c) {
  if (!this.marriages) this.marriages = [];
  for (const m of this.marriages.slice()) if (m.cyb.indexOf(c.id) >= 0) this.endMarriage(m);
};
const MED_CLASS = { founder: 'hero', champion: 'hero', wispExplorer: 'explorer', galacticExplorer: 'explorer', detective: 'explorer', guardian: 'savior', watchdog: 'savior', paleBlueDot: 'broadcast', madScientist: 'scientist', panspermia: 'scientist' };
P.medClass = function (k) { return MED_CLASS[k] || (k.startsWith('seedship_') ? 'seedship' : k); };
// B12: cada Ideología admite solo un Medallón de cada clase; un "latest" se roba al anterior poseedor.
P.awardMedallion = function (kind, ideo) {
  const cls = this.medClass(kind);
  if (this.medallions[kind] === ideo) return true;
  const dup = Object.keys(this.medallions).find(k => k !== kind && this.medallions[k] === ideo && this.medClass(k) === cls);
  if (dup) { return false; }
  this.medallions[kind] = ideo; return true;
};
// B12/I2: una Ideología admite un solo Medallón por clase; si gana un segundo de la misma clase, el jugador ELIGE cuál conserva (el otro vuelve a la reserva). Devuelve true si el nuevo queda en su plancha.
P.awardMed = function* (kind, ideo) {
  if (this.medallions[kind] === ideo) return true;
  const cls = this.medClass(kind); const dup = Object.keys(this.medallions).find(k => k !== kind && this.medallions[k] === ideo && this.medClass(k) === cls);
  if (!dup) { this.medallions[kind] = ideo; return true; }
  const r = yield this.ask(ideo, 'medalKeep', `Tu Sombra solo admite un Medallón de esta clase: ¿cuál conservas?`, [{ v: 'new', label: `Quedarme con «${kind}» (descarto «${dup}»)` }, { v: 'old', label: `Conservar «${dup}» (descarto «${kind}»)` }]);
  if (r === 'old') return false;
  delete this.medallions[dup]; this.medallions[kind] = ideo; return true;
};
// Concede un Medallón y lo ANUNCIA solo si de verdad lo recibe (si el jugador conserva el anterior, no hay medallón nuevo).
P.medalAnnounce = function* (kind, ideo, text) { const got = yield* this.awardMed(kind, ideo); if (got) yield this.announce(ideo, text); return got; };
P.canAwardMedallion = function (kind, ideo) { const cls = this.medClass(kind); return this.medallions[kind] === ideo || !Object.keys(this.medallions).some(k => k !== kind && this.medallions[k] === ideo && this.medClass(k) === cls); };
P.giveMedallion = function (kind, ideo) { return this.awardMedallion(kind, ideo); };
P.addStress = function (ideo, n, why) {
  if (!n) return;
  this.mats[ideo].stress = Math.max(0, this.mats[ideo].stress + n);
};
P.stressOf = function (ideo) { return this.mats[ideo].stress; };

// ---------- Playmats, Slots, Workcells ----------
P.slotFree = function (matId, i) {   // hueco utilizable por una Workcell: no busted, sin Cyborg, ≤1 Workcell
  const s = this.mats[matId].slots[i];
  return !s.busted && !s.cyb && s.wcs.length < 2;
};
P.freeWcSpaces = function (matId) {
  const out = [];
  this.mats[matId].slots.forEach((s, i) => { if (!s.busted && !s.cyb) for (let k = s.wcs.length; k < 2; k++) { out.push(i); break; } });
  return out;
};
P.wcsOnMat = function (matId) { const a = []; this.mats[matId].slots.forEach((s, i) => s.wcs.forEach(w => a.push(w))); return a; };
P.findWorkcell = function (uid) {
  for (const id of IDEO_IDS) { const m = this.mats[id]; for (let i = 0; i < 3; i++) for (const w of m.slots[i].wcs) if (w.uid === uid) return { card: w, mat: id, slot: i }; }
  return null;
};
P.placeWorkcell = function (card, matId, slotIdx) {
  const s = this.mats[matId].slots[slotIdx];
  if (s.busted || s.cyb || s.wcs.length >= 2) throw new Error('slot no válido');
  s.wcs.push(card); card.loc = 'mat'; card.mat = matId; card.slot = slotIdx;
};
P.removeWorkcellFromSlot = function (card) {
  const f = this.findWorkcell(card.uid); if (!f) return;
  const s = this.mats[f.mat].slots[f.slot]; s.wcs = s.wcs.filter(w => w !== card);
  card.mat = null; card.slot = null;
};
// Descartar Workcell/Agenda: va al fondo del mazo de su forma (C3a). Los Trabajadores asignados: voluntario→vuelven; involuntario→mueren.
P.discardWorkcell = function* (card, voluntary, why) {
  const f = this.findWorkcell(card.uid);
  const uid = card.uid;
  const pred = a => a.k === 'wc' && a.uid === uid;
  if (voluntary) { for (const id of IDEO_IDS) if (this.assign[id] && pred(this.assign[id])) this.unassign(id); }
  else yield* this.killWorkersWhere(pred, why || 'Workcell descartada');
  if (f) this.removeWorkcellFromSlot(card);
  // Fichas sobre la carta: cúpula de radio vuelve a su Jars, el resto (Nuggets etc.) no se prevé.
  if (card.radio) { this.ideos[card.radio].radioDome = { where: 'jar' }; card.radio = null; }
  card.loc = 'deck'; card.flipped = false;
  if (card.shape && this.decks[card.shape]) this.decks[card.shape].push(card);
  else if (card.sub === 'AGENDA' || card.agenda) { this.agenda.push(card); }
};
// "Trash" (B6b): descartar voluntariamente una Workcell propia sin fichas
P.trashable = function (card) { return !card.radio && !(card.tokens && card.tokens.length); };

// ---------- Mercado ----------
P.marketRowCost = function (row) { return row; };   // filas 0,1,2 → estrés creativo 0/1/2
P.marketCards = function () { const out = []; for (const sh of SHAPES) this.market[sh].forEach((c, row) => { if (c) out.push({ shape: sh, row, card: c }); }); return out; };
P.takeMarketCard = function (shape, row) { const c = this.market[shape][row]; this.market[shape][row] = null; return c; };

// ---------- Matrimonios ----------
P.marriedTo = function (ideo) { return (this.marriages || []).filter(m => m.ideos.indexOf(ideo) >= 0); };

// ---------- Utilidades de mapa ----------
P.dist = function (a, b, maxd) {   // BFS en espacios
  if (a === b) return 0; const seen = new Set([a]); let fr = [a], d = 0;
  while (fr.length && d < (maxd || 999)) { d++; const nx = []; for (const n of fr) for (const m of this.map.adj[n]) if (!seen.has(m)) { if (m === b) return d; seen.add(m); nx.push(m); } fr = nx; }
  return Infinity;
};

if (typeof module !== 'undefined' && module.exports) module.exports = IS;
})(typeof self !== 'undefined' ? self : this);
