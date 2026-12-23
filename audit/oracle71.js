// ORÁCULO 71 de Interstellar — B12 MEDALLAS: clases, límite de una por Sombra, robo del «último», «primero», Fundador, Guardián/Perro guardián, Inseminación, puntuación.
// Modelo propio desde el reglamento:
//  B12: 7 clases (Héroe: Fundador/Campeón; Explorador: Ultraligero/Galáctico/Detective; Salvador: Guardián/Perro guardián; Comunicación; Ciencia: Científico loco/Panspermia(/Propulsión); Inseminación (4); Experiencia pentagonal).
//   «Cuando se gana una medalla que indica "último", una Ideología puede robarla»: la medalla se mueve a quien la gana (solo un poseedor por medalla).
//   J3c/I2/H4b: una Ideología solo admite UNA medalla por clase (Sombra): si gana una segunda de la misma clase, el jugador ELIGE cuál conserva (la otra vuelve a la reserva). Pentagonales no limitadas.
//   B12a Fundador: al ÚLTIMO que tiene a todos sus Cyborgs en la Soylent Green Pile (cualquiera que sea la causa de la muerte). B12c Guardián: al PRIMERO al que se erosiona su Escudo; Perro guardián: al ÚLTIMO.
//   B12f/I4g Inseminación: solo 4 medallones; cada superviviente del aterrizaje recibe uno; si no alcanzan decide el Ingeniero Jefe; «pueden morir de vejez pero conservan su medallón» (cuenta para VP aunque el Cyborg muera).
//   J3c: cada medalla vale 4 VP en la plancha de su Ideología.
// LÍMITES: (1) la cabecera de B12 dice que Inseminación y «Experiencia» valen 6 PV pero B12g y J3c dicen 4: el motor usa 4 (interpretación abierta); (2) el reparto Adán/Eva entre 4 medallones (¿2+2?) no se modela: solo el tope de 4 en total; (3) «Ingeniero Jefe» del aterrizaje = Comandante; (4) Fundador: «todos» sus Cyborgs (no solo los 2 iniciales); la Asimilación posthumana no da Fundador (medallionBlocked); (5) los medallones de Explorador/Comunicación se cubren en los oráculos 51/62.
// Uso: node audit/oracle71.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 1500;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 7171; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const CLS = { founder: 'H', champion: 'H', wispExplorer: 'E', galacticExplorer: 'E', detective: 'E', guardian: 'S', watchdog: 'S', paleBlueDot: 'C', madScientist: 'Sc', panspermia: 'Sc' };
const KINDS = Object.keys(CLS);
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const drive = (it, answer) => { let r = it.next(), n = 0; const asked = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else r = it.next(); } return { asked, ret: r.value }; };
const newG = seed => { const np = [2, 3, 6][seed % 3]; return new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); };
// ---------- A: awardMed ----------
for (let k = 0; k < N; k++) {
  const g = newG(1 + k % 9); g.medallions = {}; const M = {}; bump('A');
  for (let s = 0; s < ri(1, 12); s++) {
    const kind = pick(KINDS), ideo = pick(IDS); const dup = KINDS.find(x => x !== kind && M[x] === ideo && CLS[x] === CLS[kind]); const keepNew = rnd() < 0.5;
    const r = drive(g.awardMed(kind, ideo), v => keepNew ? 'new' : 'old'); let exp;
    if (M[kind] === ideo) { exp = true; chk('B12-ya-la-tiene-no-pregunta', r.asked.length === 0, ''); }
    else if (!dup) { exp = true; M[kind] = ideo; chk('B12-sin-duplicado-no-pregunta', r.asked.length === 0, ''); if (Object.keys(M).length) bump('Aplain'); }
    else { bump('Adup'); chk('B12-clase-repetida-pregunta-al-jugador-de-la-Ideologia', r.asked.length === 1 && r.asked[0].kind === 'medalKeep' && r.asked[0].who === ideo && r.asked[0].options.length === 2, JSON.stringify(r.asked.map(a => a.kind))); if (keepNew) { delete M[dup]; M[kind] = ideo; exp = true; } else exp = false; }
    chk('B12-valor-devuelto', r.ret === exp, `${kind} ${ideo} ${r.ret} vs ${exp}`);
    // robo del último: otro poseedor lo pierde automáticamente porque la medalla solo tiene un dueño (ver M)
    chk('B12-estado-de-medallas', JSON.stringify(Object.keys(M).sort().map(x => x + '=' + M[x])) === JSON.stringify(Object.keys(g.medallions).sort().map(x => x + '=' + g.medallions[x])), JSON.stringify(g.medallions) + ' vs ' + JSON.stringify(M));
    for (const i of IDS) { const cl = {}; for (const x of Object.keys(g.medallions)) if (g.medallions[x] === i) { chk('B12-una-por-clase-y-Sombra', !cl[CLS[x]], x); cl[CLS[x]] = 1; } }
    if (Object.keys(M).some(x => x !== kind && false)) {}
  }
}
// ---------- B: Fundador ----------
for (let k = 0; k < N; k++) {
  const g = newG(20 + k % 9); g.medallions = {}; g.medallionBlocked = false; const ideo = pick(IDS); const cs = g.ideoCyborgs(ideo).filter(c => !c.posthuman); bump('B');
  if (rnd() < 0.3) { const nb = { id: 'nb' + k, ideo, name: 'Bebé', age: 0, loc: 'slot', mat: ideo, slot: 0, newborn: true, sex: 'F' }; g.cyborgs[nb.id] = nb; cs.push(nb); }
  const phAlive = rnd() < 0.2; if (phAlive) g.cyborgs.posthuman = { id: 'posthuman', ideo, name: 'Posthumano', posthuman: true, age: 0, loc: 'slot', mat: ideo, slot: 2, newborn: false };
  const blocked = rnd() < 0.15; g.medallionBlocked = blocked;
  let sl = 0; for (const c of cs) { c.loc = pick(['slot', 'jar']); if (c.loc === 'slot') { c.mat = ideo; c.slot = sl++ % 3; g.mats[ideo].slots[c.slot].cyb = c; } } const prev = rnd() < 0.3 ? pick(IDS.filter(i => i !== ideo)) : null; if (prev) g.medallions.founder = prev;
  let simPrev, simExp; const mode = pick(['kill', 'kill', 'asleep']); let killed = 0;
  if (mode === 'kill') { for (const c of cs) { if (rnd() < 0.8) { drive(g.killCyborg(c, 'test'), v => v.options[0].v); killed++; } } }
  else { for (const c of cs) if (c.loc === 'slot' && rnd() < 0.7) { drive(g.killCyborg(c, 'test'), v => v.options[0].v); } const snap = {}; for (const c of Object.values(g.cyborgs)) snap[c.id] = c.loc; simPrev = g.medallions.founder; drive(g.killAllAsleep(), v => v.options[0].v); simExp = simPrev; const loc = Object.assign({}, snap); for (const c of Object.values(g.cyborgs)) if (snap[c.id] === 'jar') { loc[c.id] = 'dead'; const grp = Object.values(g.cyborgs).filter(x => x.ideo === c.ideo && !x.posthuman && x.id !== 'posthuman'); if (grp.every(x => loc[x.id] === 'dead')) simExp = c.ideo; } }
  const dead = i => { const x = g.ideoCyborgs(i).filter(c => !c.posthuman && c.id !== 'posthuman'); return x.length > 0 && x.every(c => c.loc === 'dead'); }; const allDead = dead(ideo); bump(allDead ? 'Bfounder' : 'Bnofounder'); const h = g.medallions.founder;
  if (mode === 'kill') chk('B12a-Fundador-si-y-solo-si-todos-sus-Cyborgs-estan-en-la-pila-(el-Posthumano-vivo-no-cuenta-y-la-Asimilacion-lo-bloquea)', allDead && !blocked ? h === ideo : h === (prev || undefined), `${allDead} ${h} ${prev}`);
  else if (!blocked) chk('B12a-Fundador-al-ultimo-grupo-que-completa-la-pila-con-los-durmientes', h === simExp, `${h} vs ${simExp}`);
}
// ---------- F: muertes en el aterrizaje y pérdida de Jars también cuentan para el Fundador ----------
for (let k = 0; k < N; k++) {
  const g = newG(100 + k % 9); g.medallions = {}; g.medallionBlocked = false; const ideo = pick(IDS); const cs = g.ideoCyborgs(ideo).filter(c => !c.posthuman); bump('F'); const old = rnd() < 0.5; let sl = 0;
  const mode = pick(['land', 'jars']);
  if (mode === 'land') {
    for (const c of cs) { c.loc = 'slot'; c.mat = ideo; c.slot = sl++; g.mats[ideo].slots[c.slot].cyb = c; c.age = old ? 6 : 2; c.asleepAtLaunch = false; }
    g.d6 = () => 2; g.isHazard = () => false; g.plasmaColumn = () => null; g.ship.emShields = 0; g.ship.fieldBubble = 0; g.dozyearFlags = g.dozyearFlags || {}; g.explored = { 7: { slots: [{ worlds: [['x', 'Mundo']] }] } }; g.worldInfo = () => ({ habitable: false, reason: 'x' });
    try { drive(g.launchParty(cs.slice(), 7, { slot: 0, wi: 0 }), v => v.options[0].v); } catch (e) { chk('X-excepcion-F', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
    const allDead = cs.every(c => c.loc === 'dead'); chk('B12a-muertes-en-el-aterrizaje-cuentan-para-el-Fundador', allDead ? g.medallions.founder === ideo : g.medallions.founder === undefined, `${allDead} ${g.medallions.founder}`); bump(allDead ? 'Fland' : 'Fsurv'); }
  else {
    for (const c of cs) c.loc = 'jar'; for (const i of IDS) for (const c of g.ideoCyborgs(i)) if (i !== ideo && !c.posthuman) { c.loc = 'slot'; c.mat = i; c.slot = 0; g.mats[i].slots[0].cyb = c; }
    if (!g.ship.bps.find(b => b.shape === 'jars')) g.ship.bps.push({ shape: 'jars', fat: true });
    try { drive(g.loseBlueprint('jars', 'jettison'), v => v.options[0].v); } catch (e) { chk('X-excepcion-F2', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
    chk('B12a-perder-Jars-mata-embriones-y-da-Fundador-a-quien-tenga-todos-muertos', cs.every(c => c.loc === 'dead') ? g.medallions.founder === ideo : true, `${g.medallions.founder}`); chk('B12a-solo-recibe-quien-tiene-todos-los-Cyborgs-muertos', g.medallions.founder === undefined || g.ideoCyborgs(g.medallions.founder).filter(c => !c.posthuman).every(c => c.loc === 'dead'), `${g.medallions.founder}`); bump('Fjars'); }
}
// ---------- C: Inseminación y puntuación ----------
for (let k = 0; k < N; k++) {
  const g = newG(40 + k % 9); g.medallions = {}; g.seedships = []; const cmdr = pick(IDS); g.helmIdeo = () => cmdr; bump('C');
  const pre = ri(0, 4); for (let i = 0; i < pre; i++) { g.seedships.push({ ideo: pick(IDS), cyb: 'x' + i }); g.medallions['seedship_x' + i] = g.seedships[i].ideo; }
  const sv = []; const nS = ri(1, 5); for (let i = 0; i < nS; i++) { const ideo = pick(IDS); const c = { id: 's' + k + '_' + i, ideo, name: 'S' + i, loc: 'landed', age: 1 }; g.cyborgs[c.id] = c; sv.push(c); }
  const salt = ri(0, 99); const r = drive(g.awardSeedMedals(sv), v => v.options[(salt) % v.options.length].v);
  const remain = 4 - pre; const exp = Math.min(remain, nS); chk('B12f-solo-hay-4-medallones-de-Inseminacion', g.seedships.length === pre + exp && g.seedships.length <= 4, `${g.seedships.length} vs ${pre + exp}`);
  chk('B12f-si-no-alcanzan-decide-el-jefe', (remain > 0 && nS > remain) === (r.asked.length > 0) && r.asked.every(q => q.kind === 'seedMedal' && q.who === cmdr), `${nS} ${remain} ${r.asked.length}`); if (nS > remain && remain > 0) bump('Cshort');
  chk('B12f-cada-receptor-es-superviviente-y-recibe-uno-solo', g.seedships.slice(pre).every(s => sv.some(c => c.id === s.cyb)) && new Set(g.seedships.map(s => s.cyb)).size === g.seedships.length && (nS > remain || g.seedships.length === pre + nS), '');
  if (nS <= remain) chk('B12f-sin-escasez-todos-reciben', sv.every(c => g.medallions['seedship_' + c.id] === c.ideo), '');
  // VP: la medalla se conserva aunque el Cyborg muera de vejez
  for (const c of sv) if (rnd() < 0.5) c.loc = 'dead';
  for (const i of IDS) { const m = g.mats[i]; const s0 = g.matScore(i, 'X').det.tokens; const expTok = (g.seedships.filter(s => s.ideo === i).length + Object.keys(g.medallions).filter(x => g.medallions[x] === i && !x.startsWith('seedship_')).length) * 4; const base = (Object.keys(m.shadows.aug).filter(q => m.shadows.aug[q]).length + Object.keys(m.shadows.goo).filter(q => m.shadows.goo[q]).length + m.shadows.nuggets.length + (m.shadows.star ? 1 : 0)) * 4; chk('B12f/J3c-Inseminacion-cuenta-4-VP-aunque-el-Cyborg-muera', s0 === expTok + base, `${i} ${s0} vs ${expTok + base}`); }
}
// ---------- D: puntuación de medallas normales y votos ----------
for (let k = 0; k < N; k++) {
  const g = newG(60 + k % 9); bump('D'); g.medallions = {}; g.seedships = []; const M = {};
  for (const kind of KINDS) if (rnd() < 0.5) { const ideo = pick(IDS); const dup = KINDS.find(x => M[x] === ideo && CLS[x] === CLS[kind]); if (!dup) { M[kind] = ideo; g.medallions[kind] = ideo; } }
  for (const i of IDS) { const m = g.mats[i]; const base = (Object.keys(m.shadows.aug).filter(q => m.shadows.aug[q]).length + Object.keys(m.shadows.goo).filter(q => m.shadows.goo[q]).length + m.shadows.nuggets.length + (m.shadows.star ? 1 : 0)) * 4; const n = Object.keys(M).filter(x => M[x] === i).length; chk('J3c-cada-medalla-4-VP', g.matScore(i, 'X').det.tokens === base + 4 * n, `${i} ${g.matScore(i, 'X').det.tokens} vs ${base + 4 * n}`); }
}
// ---------- E: Guardián / Perro guardián por erosión del Escudo ----------
for (let k = 0; k < N; k++) {
  const g = newG(80 + k % 9); bump('E'); g.medallions = {}; const order = IDS.slice().sort(() => rnd() - 0.5).slice(0, ri(1, 4)); const M = {}; g.ship.shields = order.map(c => ({ color: c })); g.ship.bps = g.ship.bps.slice(0, 1); g.ship.bow = g.ship.bow || [];
  for (const i of IDS) { const s = g.mats[i].slots[2]; s.busted = false; s.shield = false; s.cyb = null; s.wcs = []; }
  g.workerOf = i => ({ kind: 'avatar' }); const keepNew = rnd() < 0.5;
  for (const col of order) {
    const sh = g.ship.shields.find(s => s.color === col); const r = drive(g.loseShield(sh, true), v => v.kind === 'medalKeep' ? (keepNew ? 'new' : 'old') : v.options[0].v);
    let asked = 0; if (!M.guardian) M.guardian = col;                      // B12c: Guardián al primero (mientras nadie lo tenga)
    if (M.guardian === col) { asked = 1; if (keepNew) { delete M.guardian; M.watchdog = col; } }   // misma clase: elige el jugador
    else M.watchdog = col;                                                  // Perro guardián al último (roba)
    chk('B12c-pregunta-solo-si-el-mismo-recibe-las-dos-medallas', r.asked.filter(a => a.kind === 'medalKeep').length === asked, `${col} ${r.asked.map(a => a.kind)} ${asked}`); bump('Eero');
  }
  chk('B12c-Guardian-al-primero-y-Perro-guardian-al-ultimo-con-limite-de-clase', JSON.stringify(Object.keys(g.medallions).sort().map(x => x + '=' + g.medallions[x])) === JSON.stringify(Object.keys(M).sort().map(x => x + '=' + M[x])), `${JSON.stringify(g.medallions)} vs ${JSON.stringify(M)} ${order} ${keepNew}`);
}
const covMin = k => N < 1000 || (cnt[k] || 0) >= N * 0.02; for (const k of ['Adup', 'Bfounder', 'Bnofounder', 'Cshort', 'Fland', 'Fsurv', 'Fjars']) chk('COBERTURA-' + k, covMin(k), `${k}=${cnt[k] || 0}`);
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle71: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
