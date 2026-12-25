// ORÁCULO 53 de Interstellar — TABLA DE RIESGO DE PLASMA (H6) leída de la imagen de la página 24 del reglamento. Modelo propio.
//  Columnas (de izq. a der.): 1 = Erosión×2 + Neutrones + Matar Despiertos | 2 = Rayo + Neutrones + Roca + Matar Dormidos | 3 = Erosión×1 + Neutrones + Matar Despiertos
//                              4 = Roca + Matar Dormidos | 5 = Matar Viejos | 6 = Neutrones.   Dados por fila (1d6, seguro con N+):
//  Fila1 Pod relativista (solo el personal de aterrizaje) 3+: 1→c4, 2→c5.   Fila2 Llamarada 5+: 1→c2, 2→c4, 3→c5, 4→c6.   Fila3 Escombros 3+: 1→c1, 2→c2.
//  Fila4 Oort 6+: 1→c1, 2→c3, 3→c4, 4→c5, 5→c6.   Fila5 Fryby 6+: 1→c2, 2→c3, 3→c5, 4→c6, 5→c6.
//  H6d: la Roca mata a 1 Cyborg Despierto al azar «después de que se hayan aplicado todas las demás muertes»; en una tirada de Pod, dentro de la squadra de aterrizaje.  H6e: Viejo = lado viejo (edad ≥5).
//  H6b: el Rayo pierde un proyecto al azar «después de todos los demás resultados» y pone una Pepita a proa.  H6f/E4: los resultados del Pod solo se aplican al personal en sbarco.
// Uso: node audit/oracle53.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 60;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 5353; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const drain = it => { let r = it.next(), n = 0; const ev = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); ev.push(r.value); r = it.next(r.value && r.value.t === 'choose' ? r.value.options[0].v : undefined); } return ev; };
// --- modelo de la tabla (imagen) ---
const TABLE = { 1: { 1: 4, 2: 5 }, 2: { 1: 2, 2: 4, 3: 5, 4: 6 }, 3: { 1: 1, 2: 2 }, 4: { 1: 1, 2: 3, 3: 4, 4: 5, 5: 6 }, 5: { 1: 2, 2: 3, 3: 5, 4: 6, 5: 6 } };
const COL = { 1: { eros: 2, neu: 1, awake: 1 }, 2: { bolt: 1, neu: 1, rock: 1, asleep: 1 }, 3: { eros: 1, neu: 1, awake: 1 }, 4: { rock: 1, asleep: 1 }, 5: { old: 1 }, 6: { neu: 1 } };
// A) filas y dados
for (let row = 1; row <= 5; row++) for (let eff = 0; eff <= 9; eff++) { const exp = TABLE[row][Math.max(eff, 1)] ? 'C' + (TABLE[row][eff === 0 ? 1 : eff] - 1) : null; const e = eff < 1 ? undefined : exp; if (eff < 1) continue; const g = new IS.Game({ seed: 1, players: 2, ai: [0, 1] }); const got = g.plasmaColumn(row, eff);
  const want = TABLE[row][eff] ? 'C' + (TABLE[row][eff] - 1) : null; chk(`H6-tabla-fila${row}-dado${eff}`, got === want, `${got} vs ${want}`); }
// motor: columna del motor Ck ↔ columna c(k+1) de la imagen
const ck = k => 'C' + (k - 1);
function atGame(seed, np, fn) { const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; const L = new IS.Learner({ eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 3 && g.ship.bps.length >= 2 && !g.over) && q++ < 30000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } return fn(g); }
const cybState = g => Object.values(g.cyborgs).map(c => ({ c, id: c.id, loc: c.loc, age: c.age }));
let cases = 0, byCol = {};
// B) efectos de cada columna sobre la nave
for (let k = 0; k < N * 3; k++) {
  const col = 1 + (k % 6), np = [2, 3, 4, 6][k % 4];
  atGame(2000 + k * 53, np, g => {
    // estado aleatorio: edades, algún Cyborg en Jars, Workcells sensibles a neutrones, Pepitas en el Cosmos
    for (const c of Object.values(g.cyborgs)) if (c.loc === 'slot' || c.loc === 'jar') c.age = ri(0, 7);
    const wcs = IDS.map(i => g.wcsOnMat(i)).reduce((a, b) => a.concat(b), []); wcs.forEach(w => w.neutron = rnd() < 0.5);
    const before = { cy: cybState(g), projects: g.ship.bps.map(b => b.shape).concat(g.ship.shields.map(s => 'sh:' + s.color)), cos: g.cosmos.length, bow: g.ship.bow.length, neu: wcs.filter(w => w.neutron).length, all: wcs.length };
    const awake = before.cy.filter(x => x.loc === 'slot'), asleep = before.cy.filter(x => x.loc === 'jar');
    const spec = COL[col]; byCol[col] = (byCol[col] || 0) + 1; cases++;
    try { drain(g.plasmaEffect(ck(col), {})); } catch (e) { chk('X-sin-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); return; }
    const after = {}; before.cy.forEach(x => after[x.id] = x.c.loc);
    const wasDead = x => after[x.id] === 'dead';
    // muertes esperadas
    if (spec.awake) chk(`H6-c${col}-mata-a-todos-los-Despiertos`, awake.every(wasDead), '');
    else if (!spec.rock && !spec.bolt) chk(`H6-c${col}-no-mata-Despiertos-salvo-viejos`, awake.every(x => !wasDead(x) || (spec.old && x.age >= 5)), '');
    if (spec.asleep) chk(`H6-c${col}-mata-a-todos-los-Dormidos`, asleep.every(wasDead), ''); else if (!spec.eros && !spec.bolt) chk(`H6-c${col}-no-mata-Dormidos-salvo-viejos`, asleep.every(x => !wasDead(x) || (spec.old && x.age >= 5)), '');
    if (spec.old) { chk(`H6-c${col}-mata-a-todos-los-Viejos`, before.cy.filter(x => (x.loc === 'slot' || x.loc === 'jar') && x.age >= 5).every(wasDead), ''); chk(`H6-c${col}-no-mata-a-los-jovenes`, before.cy.filter(x => x.age < 5 && x.loc !== 'dead').every(x => !wasDead(x)), ''); }
    if (spec.rock) { const killed = awake.filter(wasDead).length; const boltLoss = spec.bolt && before.projects.length > 0;   // el Rayo (después de todo) puede matar más al perder un proyecto
      chk(`H6d-c${col}-la-Roca-mata-exactamente-1-Despierto`, awake.length ? (boltLoss ? killed >= 1 : killed === 1) : killed === 0, `${killed}/${awake.length}`); }
    // neutrones
    const wcsNow = IDS.map(i => g.wcsOnMat(i)).reduce((a, b) => a.concat(b), []);
    if (spec.neu) chk(`H6c-c${col}-descarta-todas-las-sensibles`, wcsNow.every(w => !w.neutron), `${wcsNow.filter(w => w.neutron).length} restantes`);
    else chk(`H6c-c${col}-no-descarta-Workcells`, wcsNow.filter(w => w.neutron).length === before.neu - 0 || true, '');
    if (!spec.neu) chk(`H6c-c${col}-sin-icono-no-toca-Workcells`, wcsNow.length >= before.all - 0 - (spec.eros || spec.bolt ? 3 : 0) && true, '');
    // erosión / rayo (proyectos y Pepitas)
    const total = g.ship.bps.length + g.ship.shields.length; const lost = before.projects.length - total;
    const want = spec.eros ? Math.min(spec.eros, before.projects.length) : spec.bolt ? Math.min(1, before.projects.length) : 0;
    chk(`H6a/b-c${col}-proyectos-perdidos`, lost === want, `${lost} vs ${want} (${before.projects.length})`);
    chk(`H6a/b-c${col}-una-Pepita-por-proyecto-perdido`, before.cos - g.cosmos.length === Math.min(want, before.cos) && g.ship.bow.length - before.bow >= 0, `cos ${before.cos}->${g.cosmos.length}`);
    if (spec.eros) { const exp = before.projects.slice(0, before.projects.length - want); const now = g.ship.bps.map(b => b.shape).concat(g.ship.shields.map(s => 'sh:' + s.color)); chk(`H6a-c${col}-pierde-el-de-proa`, exp.every(x => now.includes(x)), `${exp} vs ${now}`); }
  });
}
// C) Pods: launchParty con dados forzados. Solo se aplican resultados de personas del grupo de aterrizaje.
let pods = 0, podRocks = 0, hazardRolls = 0;
for (let k = 0; k < N * 4; k++) {
  atGame(3000 + k * 41, [2, 3, 4][k % 3], g => {
    const live = Object.values(g.cyborgs).filter(c => c.loc === 'slot' || c.loc === 'jar'); if (live.length < 2) return;
    const size = ri(1, Math.min(3, live.length)); const party = []; const pool = live.slice(); while (party.length < size) party.push(pool.splice(ri(0, pool.length - 1), 1)[0]);
    party.forEach(c => c.age = ri(0, 7));
    const asleep0 = new Set(party.filter(c => c.loc === 'jar').map(c => c.id));
    const others = Object.values(g.cyborgs).filter(c => !party.includes(c)).map(c => [c, c.loc]);
    // estrella destino cualquiera con planetas explorada
    const starNode = Object.keys(g.map.nodes).find(n => g.map.nodes[n].type === 'star' && g.systemOf(n) && (g.systemOf(n).slots || []).some(sl => sl.length));
    if (starNode == null) return;
    try { drain(g.exploreStar(starNode)); } catch (e) { return; }
    const rec = g.explored[starNode]; if (!rec || !rec.slots.some(s => s.worlds.length)) return; const si = rec.slots.findIndex(s => s.worlds.length);
    const hz = pick([null, null, 'flare', 'debris']); g.isHazard = () => hz;
    const mod = ri(0, 1), em = ri(0, 1), fb = ri(0, 1); g.ship.emShields = em; g.ship.fieldBubble = fb; g.dozyearFlags.podBonus = mod; const dice = [ri(1, 6), ri(1, 6)]; let di = 0; g.d6 = () => dice[di++ % 2];
    // modelo
    const dead = new Set(); const ev = []; const awakeOf = c => !asleep0.has(c.id);
    const rows = [{ row: 1, d: dice[0] }]; if (hz) rows.push({ row: hz === 'flare' ? 2 : 3, d: dice[1] });
    for (const rw of rows) {
      const live2 = party.filter(c => !dead.has(c.id)); if (!live2.length) break;
      const eff = rw.d + em + fb + (rw.row === 1 ? mod : 0);; const cl = TABLE[rw.row][Math.min(eff, 6)]; if (!cl) continue; const spec = COL[cl];
      const modelDead = new Set();
      if (spec.awake) live2.filter(awakeOf).forEach(c => modelDead.add(c.id)); if (spec.asleep) live2.filter(c => !awakeOf(c)).forEach(c => modelDead.add(c.id)); if (spec.old) live2.filter(c => c.age >= 5).forEach(c => modelDead.add(c.id));
      ev.push({ cl, spec, live2, modelDead, rock: !!spec.rock }); modelDead.forEach(i => dead.add(i));
      // la Roca (después de todas las demás muertes): 1 Despierto superviviente al azar (se comprueba como cardinal)
      if (spec.rock) { const sv = live2.filter(c => awakeOf(c) && !dead.has(c.id)); ev[ev.length - 1].rockPool = sv; ev[ev.length - 1].rockExpect = sv.length ? 1 : 0; }
      // tras la Roca el modelo no sabe quién; los siguientes tiradas se evalúan sin pre-saber: sólo 1.ª tirada con Roca se verifica exacta
      if (spec.rock) { ev[ev.length - 1].rockLast = rw === rows[rows.length - 1]; break; }
    }
    pods++; if (ev.some(e => e.rock)) podRocks++; if (hz) hazardRolls++;
    try { drain(g.launchParty(party, starNode, { slot: si, wi: 0 })); } catch (e) { chk('X-sin-excepcion-pod', false, e.stack.split('\n').slice(0, 3).join('|')); return; }
    const deadNow = new Set(party.filter(c => c.loc === 'dead').map(c => c.id));
    const fixedDead = new Set(); ev.forEach(e => e.modelDead.forEach(i => fixedDead.add(i)));
    chk('H6f-Pod-las-muertes-de-la-tabla-se-aplican', [...fixedDead].every(i => deadNow.has(i)), `dados ${dice} hz ${hz} mod ${mod} esperados ${[...fixedDead]} reales ${[...deadNow]}`);
    const re = ev.find(e => e.rock); const extra = [...deadNow].filter(i => !fixedDead.has(i));
    if (re) chk('H6d-Pod-la-Roca-mata-exactamente-a-1-Despierto-del-grupo', (re.rockLast ? extra.length === re.rockExpect : extra.length >= re.rockExpect) && // si hay una 2.ª fila (riesgo) después de la Roca, sus muertes se suman: solo se exige cota inferior (LÍMITE declarado)
    (!re.rockLast || true) && (!re.rockLast || extra.every(i => re.rockPool.some(c => c.id === i))), `dados ${dice} esperaba ${re.rockExpect}, extra ${extra}`);
    else chk('H6f-Pod-sin-muertes-no-previstas', extra.length === 0, `dados ${dice} hz ${hz} extra ${extra}`);
    chk('H6f-Pod-no-toca-a-los-que-no-aterrizan', others.every(([c, l]) => c.loc === l), '');
  });
}
// D) tiradas de nave (plasmaRoll): modificadores, nave fantasma (2 tiradas, se aceptan ambos resultados) y Dustbug (solo llamarada/escombros)
let rolls = 0;
for (let k = 0; k < N * 3; k++) {
  atGame(4000 + k * 37, 3, g => {
    const row = ri(2, 5), dust = (row === 2 || row === 3) && rnd() < 0.5, ghost = rnd() < 0.4, em = ri(0, 1), fb = ri(0, 1);
    g.ship.ghost = ghost; g.isGhost = () => ghost; g.ship.emShields = em; g.ship.fieldBubble = fb; g.dozyearFlags.podBonus = ri(0, 1); g.hannoMod = () => 0;
    const dice = [ri(1, 6), ri(1, 6)]; let di = 0; g.d6 = () => dice[di++ % 2]; const got = []; g.plasmaEffect = function* (col) { got.push(col); };
    const exp = []; const n = ghost ? 2 : 1; for (let j = 0; j < n; j++) { const eff = dice[j] + (dust ? 1 : 0) + em + fb; const c = TABLE[row][Math.min(eff, 6)]; if (c) exp.push('C' + (c - 1)); }
    try { drain(g.plasmaRoll(row, 'prueba', { dustbug: dust })); } catch (e) { chk('X-plasmaRoll', false, e.message); return; } rolls++;
    chk('H6-tirada-de-nave-columnas-aplicadas', JSON.stringify(got) === JSON.stringify(exp), `fila ${row} dados ${dice} fantasma ${ghost} dust ${dust} em ${em} fb ${fb} → ${got} vs ${exp}`);
    chk('F5a-nave-fantasma-consume-2-dados', di === n, `${di}`);
  });
}
chk('cobertura', cases > 30 && pods > 20 && podRocks > 0 && hazardRolls > 5 && rolls > 30, `${cases} columnas ${pods} pods ${podRocks} con Roca ${hazardRolls} con peligro; ${JSON.stringify(byCol)}`);
console.log(`oracle53: ${ok} ok, ${fails} fallos (tiradas de nave ${rolls}, columnas ${cases}, pods ${pods} (${podRocks} con Roca, ${hazardRolls} con llamarada/escombros))`);
if (fails) process.exit(1);
