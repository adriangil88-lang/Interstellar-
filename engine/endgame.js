/* Interstellar — Pods y aterrizajes (I4), Llegada y fin de partida (J1), puntuación (J2/J3). */
(function (root) {
'use strict';
const IS = (typeof require !== 'undefined' && typeof module !== 'undefined') ? (require('./phases3.js')) : root.IS;
const { Game, IDEO_IDS, SHAPES, DATA } = IS;
const P = Game.prototype;
const NM = id => IS.IDEOS.find(i => i.id === id).name;

// ---------- Estrellas alcanzables hacia delante (≤4 espacios, sin volver atrás) ----------
P.starsAhead = function (maxd) {
  const out = new Set(); const sh = this.ship;
  const dfs = (n, prev, d) => { if (d > 0 && this.nodeType(n) === 'star') out.add(n); if (d >= maxd) return; for (const m of this.map.adj[n]) if (m !== prev) dfs(m, n, d + 1); };
  const start = sh.pos; for (const m of this.map.adj[start]) if (m !== sh.prev) dfs(m, start, 1);
  return [...out];
};
P.vacuumCleaner = function () { return !!this.ship.decelNow; };

// ---------- Lanzamiento de Pod relativista (I4) ----------
P.podLaunch = function* (ch, card, o) {
  o = o || {};
  if (o.needIgnited && !this.ship.ignitedNow) { yield this.announce(ch, 'El motor no está ignitado: el Pod no puede lanzarse.'); return; }
  if (o.discharge && !this.canDischarge(o.discharge)) { yield this.announce(ch, 'Baterías insuficientes para el Pod.'); return; }
  const stars = this.starsAhead(4);
  if (!stars.length) { yield this.announce(ch, 'No hay ninguna estrella a ≤4 espacios por delante.'); return; }
  const cands = this.liveCybs().filter(c => c.loc === 'slot' || c.loc === 'jar');
  if (!cands.length) return;
  // Voluntarios: 1 o 2; debe incluir (si es posible) una hembra o Posthumano
  const combos = [];
  for (let i = 0; i < cands.length; i++) { combos.push([cands[i]]); for (let j = i + 1; j < cands.length; j++) combos.push([cands[i], cands[j]]); }
  const okF = combos.filter(c => c.some(x => this.isFemale(x)));
  const pool = (okF.length ? okF : combos).filter(c => c.length === 2 || okF.length === 0 || c.some(x => this.isFemale(x)));
  const pick = yield this.ask(ch, 'podParty', 'Ingeniero Jefe: elige 1 o 2 Cyborgs voluntarios para el aterrizaje.', pool.map(c => ({ v: c.map(x => x.id), label: c.map(x => `${x.name}${x.loc === 'jar' ? ' (en Jars)' : ''}`).join(' + ') })));
  const party = pick.map(id => this.cyborgs[id]);
  for (const c of party) if (c.ideo !== ch) { const yes = yield this.askYesNo(c.ideo, 'volunteer', `${NM(c.ideo)}: ¿${c.name} se ofrece voluntario para el Pod?`); if (!yes) { yield this.announce(ch, 'Un voluntario se niega: el aterrizaje se cancela.'); return; } }
  if (o.discharge) this.discharge(o.discharge);
  const star = stars.length === 1 ? stars[0] : yield this.ask(ch, 'podStar', 'Estrella de destino (≤4 espacios por delante):', stars.map(n => ({ v: n, label: this.starName(n), node: n })));
  yield* this.exploreStar(star);
  const worlds = [];
  const rec = this.explored[star]; rec.slots.forEach((s, si) => s.worlds.forEach((w, wi) => { if (!(this.adamEve || []).some(p => p.star === star && p.slot === si && p.wi === wi)) worlds.push({ v: { slot: si, wi }, label: `${w[1]}` }); }));
  if (!worlds.length) { yield this.announce(ch, 'No hay planeta deshabitado.'); return; }
  const wd = worlds.length === 1 ? worlds[0].v : yield this.ask(ch, 'podWorld', 'Planeta de destino (deshabitado):', worlds);
  yield* this.launchParty(party, star, wd);
};
// Realiza la tirada de plasma (fila 1) y coloca a los supervivientes
P.launchParty = function* (party, star, wd) {
  for (const c of party) {
    c.asleepAtLaunch = c.loc === 'jar';
    if (c.loc === 'slot') { this.mats[c.mat].slots[c.slot].cyb = null; if (this.assign[c.ideo] && this.workerOf(c.ideo) && this.workerOf(c.ideo).cyb === c) delete this.assign[c.ideo]; if (this.commanderCyb === c.id) { this.commanderCyb = null; this.needElection = 'commanderDied'; } }
    c.loc = 'party'; c.mat = null; c.slot = null;
  }
  const modAll = (this.ship.emShields || 0) + (this.ship.fieldBubble || 0);   // «+1 a todas las tiradas de plasma»
  const hz = this.isHazard(star);   // I4e: la seedship hace otra tirada si entra en un espacio de llamarada/escombros
  const rowsList = [{ why: 'riesgo relativista del Pod (fila 1)' }];
  if (hz) { const hr = hz === 'flare' ? 2 : 3; rowsList.push({ why: `Seedship en ${hz === 'flare' ? 'llamarada' : 'escombros'} (fila ${hr})`, row: hr }); }
  for (const rw of rowsList) {
    const live = party.filter(c => c.loc === 'party'); if (!live.length) break;
    const mod = modAll + (rw.row ? 0 : (this.dozyearFlags.podBonus || 0));   // ISJ05: +1 solo a la tirada del Pod relativista (fila 1)
    const d = this.d6(); const eff = d + mod;
    const col = rw.row ? this.plasmaColumn(rw.row, eff) : ({ 1: 'C3', 2: 'C4' }[Math.min(eff, 6)] || null);
    yield this.announce(null, `Tirada de ${rw.why}: dado ${d}${mod ? ' +' + mod : ''} → ${col || 'a salvo'}.`);
    const dead = new Set(this.landingDeaths(col, live));
    for (const c of live) if (dead.has(c)) { c.loc = 'dead'; this.soylent.push(c.id); this.widow(c); yield this.announce(null, `${c.name} muere en el aterrizaje.`); yield* this.checkFounder(c.ideo); }
  }
  const surv = party.filter(c => c.loc === 'party');
  if (!surv.length) { yield this.announce(null, 'Nadie sobrevive al aterrizaje.'); return; }
  for (const c of surv) { c.loc = 'landed'; c.star = star; c.world = wd; }
  this.adamEve = this.adamEve || []; this.adamEve.push({ star, slot: wd.slot, wi: wd.wi, cyb: surv.map(c => c.id) });
  this.seedships = this.seedships || [];
  const gotMed = yield* this.awardSeedMedals(surv);
  yield this.announce(null, `¡${surv.map(c => c.name).join(' y ')} aterrizan en ${this.explored[star].slots[wd.slot].worlds[wd.wi][1]}! Reciben Medallón Seedship.`);
  const info = this.worldInfo(star, wd.slot, wd.wi, surv.some(c => c.posthuman || c.hermaphrodite));
  yield this.announce(null, `Estado del mundo: ${info.reason}.`);
  // Plasma extra si el sistema tiene llamarada/escombros (I4e)
};
// B12f/I4g: solo hay 4 Medallones de Inseminación (Adán/Eva); a cada superviviente del aterrizaje le toca uno; si no alcanzan para todos decide el Ingeniero Jefe (aquí: el Comandante). Se conservan aunque mueran después de vejez.
P.awardSeedMedals = function* (surv) {
  this.seedships = this.seedships || []; let left = surv.slice(); const got = [];
  while (left.length && this.seedships.length < 4) {
    let c = left[0];
    if (left.length > 4 - this.seedships.length) c = yield this.ask(this.helmIdeo(), 'seedMedal', 'No hay Medallones de Inseminación para todos: elige quién recibe uno.', left.map(x => ({ v: x.id, label: x.name })));
    if (typeof c === 'string') c = left.find(x => x.id === c) || left[0];
    left = left.filter(x => x !== c); this.seedships.push({ ideo: c.ideo, cyb: c.id }); this.medallions['seedship_' + c.id] = c.ideo; got.push(c);
  }
  return got;
};
// H6d/e + tabla: muertes del personal de aterrizaje para una columna del Plasma (solo se aplican a la squadra). Devuelve los Cyborgs que mueren.
P.landingDeaths = function (col, live) {
  const out = new Set(), awake = c => !c.asleepAtLaunch;
  if (col === 'C0' || col === 'C2') live.filter(awake).forEach(c => out.add(c));      // calavera: todos los Despiertos
  if (col === 'C1' || col === 'C3') live.filter(c => !awake(c)).forEach(c => out.add(c));   // tarro: todos los Dormidos
  if (col === 'C4') live.filter(c => c.age >= 5).forEach(c => out.add(c));            // anciano: todos los Viejos
  if (col === 'C1' || col === 'C3') { const sv = live.filter(c => awake(c) && !out.has(c)); if (sv.length) out.add(sv[Math.floor(this.rand() * sv.length)]); }   // roca: 1 Despierto al azar, después de las demás muertes
  return [...out];
};
// Jars Pod (E2f)
P.jarsPod = function* (id) {
  const stars = this.starsAhead(4); if (!stars.length) { yield this.announce(id, 'No hay estrella a ≤4 espacios por delante.'); return; }
  const party = [];
  for (const c of this.liveCybs()) if (c.loc === 'jar' || (c.loc === 'slot' && c.slot === 0)) party.push(c);
  if (!party.length) return;
  const star = stars.length === 1 ? stars[0] : yield this.ask(id, 'podStar', 'Estrella de destino del Pod de Jars:', stars.map(n => ({ v: n, label: this.starName(n), node: n })));
  yield* this.exploreStar(star);
  const worlds = []; const rec = this.explored[star];
  rec.slots.forEach((s, si) => s.worlds.forEach((w, wi) => { if (!(this.adamEve || []).some(p => p.star === star && p.slot === si && p.wi === wi)) worlds.push({ v: { slot: si, wi }, label: w[1] }); }));
  if (!worlds.length) return;
  const wd = worlds.length === 1 ? worlds[0].v : yield this.ask(id, 'podWorld', 'Planeta de destino:', worlds);
  // Los embriones y cyborgs salen con el Blueprint
  for (const c of party) { c.asleepAtLaunch = c.loc === 'jar'; if (c.loc === 'slot') { this.mats[c.mat].slots[c.slot].cyb = null; } c.loc = 'party'; if (this.commanderCyb === c.id) { this.commanderCyb = null; this.needElection = 'commanderDied'; } if (this.assign[c.ideo] && this.workerOf(c.ideo).cyb === c) delete this.assign[c.ideo]; }
  yield* this.loseBlueprint('jars', 'jettison');
  const mod = (this.dozyearFlags.podBonus || 0) + (this.ship.emShields || 0) + (this.ship.fieldBubble || 0);
  const d = this.d6(); const col = { 1: 'C3', 2: 'C4' }[Math.min(d + mod, 6)] || null;
  yield this.announce(null, `Pod de Jars — riesgo relativista: ${d} → ${col || 'a salvo'}.`);
  const dead = new Set(this.landingDeaths(col, party));
  for (const c of party) if (dead.has(c)) { c.loc = 'dead'; this.soylent.push(c.id); this.widow(c); yield* this.checkFounder(c.ideo); }
  const surv = party.filter(c => c.loc === 'party'); for (const c of surv) { c.loc = 'landed'; c.star = star; c.world = wd; }
  if (surv.length) { this.adamEve.push({ star, slot: wd.slot, wi: wd.wi, cyb: surv.map(c => c.id) }); yield* this.awardSeedMedals(surv); }
  yield this.announce(null, `Pod de Jars: sobreviven ${surv.length} Cyborgs y aterrizan.`);
};
// Envejecimiento de los grupos de aterrizaje que no tienen condiciones (I4f)
P.landingAging = function* () {
  for (const p of this.adamEve || []) {
    const cs = p.cyb.map(i => this.cyborgs[i]).filter(c => c.loc === 'landed'); if (!cs.length) continue;
    const info = this.worldInfo(p.star, p.slot, p.wi, cs.some(c => c.posthuman || c.hermaphrodite));
    if (info.habitable) continue;
    for (const c of cs) {
      if (c.posthuman) continue;   // el Posthumano es inmortal
      if (c.age >= 5) { const f = this.surviveFacesAt(c, Math.min(8, c.age)); const d = this.d6(); if (f.indexOf(d) < 0) { c.loc = 'dead'; this.soylent.push(c.id); yield this.announce(null, `${c.name} muere de viejo en el planeta sin condiciones.`); yield* this.checkFounder(c.ideo); continue; } }
      if (c.age < 8) c.age++;
    }
  }
};

// ---------- J1 Fin de partida ----------
P.humansLeft = function () { return this.liveCybs().filter(c => c.loc === 'slot' || c.loc === 'jar' || c.loc === 'landed'); };
P.endgameCheck = function* () {
  const sh = this.ship;
  if (!this.humansLeft().length) { this.over = { reason: 'extinct' }; yield this.announce(null, 'No quedan humanos: misión fallida (sin puntuación).'); return; }
  if (sh.offMap) { this.over = { reason: 'exit' }; yield this.announce(null, 'Exodus está fuera del mapa: la partida termina con el conteo de PV (D5h).'); return; }
  // J1d: «Si el Comandante quiere entrar en la órbita del Sol, la Tierra enviará remolcadores para frenar la nave si va demasiado rápido»
  if (sh.speed > 0 && sh.pos === this.map.sol && this.dozyear > 1 && sh.leftSol) {
    const r = yield this.ask(this.helmIdeo(), 'solOrbit', 'Exodus está en Sol con velocidad > 0. ¿Entrar en la órbita del Sol? La Tierra enviará remolcadores para frenar la nave (sin combustible).', [{ v: true, label: 'Sí: remolcadores, velocidad 0 y fin de la partida' }, { v: false, label: 'No: seguir en movimiento' }]);
    if (r) { this.setSpeed(0); sh.decelNow = true; yield this.announce(null, 'Remolcadores de la Tierra frenan a Exodus hasta velocidad 0 en la órbita de Sol.'); }
  }
  if (sh.speed === 0 && sh.pos === this.map.sol && this.dozyear > 1 && sh.leftSol) {
    const phAboard = this.posthuman && this.cyborgs.posthuman && (this.cyborgs.posthuman.loc === 'slot' || this.cyborgs.posthuman.loc === 'jar');   // J1d: «si hay Posthumanos a bordo» (no los ya aterrizados)
    if (phAboard) { yield this.announce(null, 'Guerra Posthumana: la Tierra ataca a Exodus (Tabla de Riesgo de Plasma, fila 5) por llevar un Posthumano.'); yield* this.plasmaRoll(5, 'Guerra Posthumana'); if (!this.humansLeft().length) { this.over = { reason: 'extinct' }; return; } }
    this.over = { reason: 'sol' }; yield this.announce(null, 'Exodus regresa a la órbita de Sol: la partida termina.'); return; }
  if (sh.pos !== this.map.sol) sh.leftSol = true;
  if (sh.speed === 0 && sh.orbitStar != null && this.nodeType(sh.orbitStar) === 'star') {
    const st = sh.orbitStar; const rec = this.explored[st];
    if (rec) {
      const aboard = this.liveCybs().filter(c => c.loc === 'slot' || c.loc === 'jar');
      const troglo = aboard.some(c => c.posthuman || c.hermaphrodite);
      const hab = [];
      for (let si = 0; si < rec.slots.length; si++) for (let wi = 0; wi < rec.slots[si].worlds.length; wi++) {
        if ((this.adamEve || []).some(p => p.star === st && p.slot === si && p.wi === wi)) continue;
        const info = this.worldInfo(st, si, wi, troglo);
        if (info.habitable && aboard.length) hab.push({ v: { slot: si, wi }, label: rec.slots[si].worlds[wi][1] });
      }
      if (hab.length) {
        // I6c: si hay varios mundos habitables (Goldilocks y Troglodita), el Comandante decide
        const pick = hab.length === 1 ? hab[0].v : yield this.ask(this.helmIdeo(), 'arrivalWorld', 'Llegada obligatoria: el Comandante elige el mundo donde aterrizar.', hab);
        this.over = { reason: 'arrival', star: st, slot: pick.slot, wi: pick.wi, world: rec.slots[pick.slot].worlds[pick.wi][1] };
        yield this.announce(null, `¡LLEGADA! Todos los Cyborgs supervivientes llegan a ${this.over.world}. La partida termina.`);
        return;
      }
    }
  }
};
P.abortMission = function* () { this.over = { reason: 'abort' }; yield this.announce(null, 'Misión abortada por consenso: fracaso.'); };

// ---------- J2/J3 Puntuación ----------
P.cybAlive = function (c) { return c.loc === 'slot' || c.loc === 'jar' || c.loc === 'landed' || c.loc === 'party'; };
P.matScore = function (id, reality) {
  const m = this.mats[id]; let vp = 0; const det = {};
  const cyb = this.ideoCyborgs(id).filter(c => this.cybAlive(c) && c.loc !== 'party').length + (this.cyborgs.posthuman && this.cyborgs.posthuman.ideo === id && this.cybAlive(this.cyborgs.posthuman) ? 1 : 0);
  det.cyborgs = cyb * 4; vp += det.cyborgs;
  let wc = 0; for (const w of this.wcsOnMat(id)) wc += reality === 'X' ? w.vp[0] : w.vp[1]; det.workcells = wc; vp += wc;
  let tok = 0;
  tok += Object.keys(m.shadows.aug).filter(k => m.shadows.aug[k]).length; tok += Object.keys(m.shadows.goo).filter(k => m.shadows.goo[k]).length;
  tok += m.shadows.nuggets.length; tok += m.shadows.star ? 1 : 0;
  tok += Object.keys(this.medallions).filter(k => this.medallions[k] === id && !k.startsWith('seedship_')).length;
  tok += (this.seedships || []).filter(s => s.ideo === id).length;   // medallones seedship
  det.tokens = tok * 4; vp += det.tokens;
  return { vp, det };
};
P.realityFinal = function () { const nuggets = this.allNuggets().concat(this.cosmos); return this.reality; };
P.finalScore = function* () {
  const o = this.over || {}; const rea = this.reality;
  if (o.reason === 'extinct' || o.reason === 'abort' || o.reason === 'stalemate') { this.result = { outcome: 'failure', reason: o.reason }; yield this.announce(null, 'Fin de la misión: FRACASO.'); return; }
  const female = this.liveCybs().some(c => (c.loc === 'slot' || c.loc === 'jar' || c.loc === 'landed') && this.isFemale(c)) || (this.cyborgs.posthuman && this.cybAlive(this.cyborgs.posthuman));
  const arrived = o.reason === 'arrival' || (this.adamEve || []).some(p => p.cyb.some(i => this.cyborgs[i].loc === 'landed'));
  const per = {}; let total = 0;
  for (const id of IDEO_IDS) { per[id] = this.matScore(id, rea); total += per[id].vp; }
  const flipped = this.allNuggets().filter(n => n.flipped).length;
  // mundos colonizados: Llegada + Pods habitables
  let worlds = o.reason === 'arrival' ? 1 : 0;
  for (const p of this.adamEve || []) { const cs = p.cyb.map(i => this.cyborgs[i]).filter(c => c.loc === 'landed'); if (cs.length && this.worldInfo(p.star, p.slot, p.wi, cs.some(c => c.posthuman || c.hermaphrodite)).habitable) worlds++; }
  if (this.endgame === 'king') {
    if (!female || !arrived) { this.result = { outcome: 'failure', reason: 'sin hembra/llegada', per }; yield this.announce(null, 'Final competitivo: no hay Hembra/Posthumano en un planeta; nadie gana.'); return; }
    // varios playmats por jugador: solo cuenta el de mayor puntuación
    const sc = {}; for (const p of this.players) { const m = p.ideos.map(i => per[i].vp); sc[p.seat] = Math.max(...m); }
    const best = Math.max(...Object.values(sc)); const win = Object.keys(sc).filter(s => sc[s] === best);
    this.result = { outcome: 'competitive', scores: sc, winners: win.map(Number), per };
    yield this.announce(null, `Final competitivo — ganador(es): jugador ${win.map(s => (+s) + 1).join(', ')} con ${best} PV.`);
    return;
  }
  if (!female || !arrived) { this.result = { outcome: 'failure', total, per }; yield this.announce(null, `Fin cooperativo: ${total} PV pero sin Hembra/Posthumano aterrizado: no hay victoria.`); return; }
  let tier = 'majorLoss';
  if (total >= 161 && worlds >= 2 && flipped >= 2) tier = 'major';
  else if (total >= 141 && worlds >= 2 && flipped >= 1) tier = 'victory';
  else if (total >= 101 && worlds >= 1) tier = 'breakeven';   // J2: Empate 101–140 exige ≥1 mundo colonizado
  else if (total >= 60 && worlds >= 1) tier = 'minorLoss';   // J2: Derrota 60–100 exige ≥1 mundo colonizado
  this.result = { outcome: 'coop', total, tier, worlds, flipped, per };
  const names = { major: 'VICTORIA MAYOR', victory: 'VICTORIA', breakeven: 'EMPATE', minorLoss: 'derrota menor', majorLoss: 'derrota mayor' };
  yield this.announce(null, `Fin cooperativo: ${total} PV, ${worlds} mundo(s), ${flipped} Nugget(s) volteados → ${names[tier]}.`);
};

if (typeof module !== 'undefined' && module.exports) module.exports = IS;
})(typeof self !== 'undefined' ? self : this);
