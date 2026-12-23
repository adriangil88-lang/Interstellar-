// ORÁCULO 67 de Interstellar — D4b PROTESTA CONTRA LA DECISIÓN DEL COMANDANTE (timón) y su integración con la Ignición (E2i/D4b) y la elección F3.
// Modelo propio desde el reglamento:
//  D4b: «Se la decisione del Comandante è contestata, tenere votazione (F3)». El reglamento no limita quién contesta: cualquier Ideología (Despierta o Dormida, F3b) distinta de la del Comandante.
//  F3e: el nuevo Comandante empieza inmediatamente, incluida la decisión sobre la acción que causó la protesta (la Ignición se decide otra vez por el nuevo timón).
//  F4b/F4c: los casados con el Comandante no pueden protestar si la ley es Monogamia o Matrimonios Combinados; en las demás leyes pueden y, al protestar, se divorcian (devuelve SOLO el anillo colocado).
//  A diferencia de D2b, D4b NO dice que el protestante sufra 1 Estrés: no se aplica. La elección se celebra una vez; tras ella los matrimonios ilegales se divorcian (F3g/F4c: lo hace checkElection).
// LÍMITES: (1) D4b no dice cuántas veces se puede contestar: la decisión del NUEVO Comandante no se vuelve a contestar (evita un bucle sin fin); (2) la restricción matrimonial y el divorcio de D2c se extienden a la protesta de D4b (el reglamento los formula solo para Regulaciones);
//   (3) que la protesta no cuesta Estrés es lectura literal de D4b; (4) solo la Ignición es una decisión contestable del timón en el reglamento (D4b); camino/orientación (D5) no mencionan protesta; (5) el orden de consulta es el de las Ideologías (el reglamento no fija orden: el primero en protestar provoca la elección).
// Uso: node audit/oracle67.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 2000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 6767; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const LAWN = { individuality: 'polygamy', freedom: 'exogamy', honor: 'monogamy', unity: 'heterogamy', authority: 'arranged', equality: 'polycule' };
const run = (it, answer) => { let r = it.next(), n = 0; const asked = [], said = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else { if (v && v.t === 'announce') said.push(v); r = it.next(); } } return { asked, said, ret: r.value }; };
const newG = (seed) => { const np = [2, 3, 6][seed % 3]; const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; g.over = null; return g; };
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
function world(g) {
  g.assign = {}; g.marriages = [];
  for (const i of IDS) { g.ideos[i].ringAvailable = true; for (const c of Object.values(g.cyborgs).filter(c => c.ideo === i)) { c.loc = 'jar'; c.newborn = false; c.slot = null; } g.mats[i].slots.forEach(s => { s.cyb = null; s.busted = false; s.wcs = []; }); }
  for (const i of IDS) { if (rnd() < 0.3) continue; const c = pick(Object.values(g.cyborgs).filter(c => c.ideo === i)); g.mats[i].slots[0].cyb = c; c.loc = 'slot'; c.mat = i; c.slot = 0; c.newborn = rnd() < 0.15; }
}
const awake = (g, i) => g.workerOf(i).kind === 'cyborg';
// ---------- A: helmProtest aislado ----------
for (let k = 0; k < N; k++) {
  const g = newG(10 + k % 9); world(g); const cmd = pick(IDS); g.commander = cmd; const law = LAWN[cmd]; g.commanderLaw = () => law;
  for (let t = 0; t < ri(0, 4); t++) { const a = pick(IDS), b = pick(IDS.filter(x => x !== a)); if (g.marriages.some(m => m.ideos.indexOf(a) >= 0 && m.ideos.indexOf(b) >= 0)) continue; const rg = [a, b].filter(x => g.ideos[x].ringAvailable); if (!rg.length) continue; const r = pick(rg); g.ideos[r].ringAvailable = false; g.marriages.push({ ideos: [a, b], cyb: [], ring: r }); }
  let electionCalls = 0; g.checkElection = function* () { electionCalls++; };
  const yesSet = {}; IDS.forEach(i => yesSet[i] = rnd() < 0.3); const S0 = IDS.map(i => g.mats[i].stress); const ring0 = IDS.map(i => g.ideos[i].ringAvailable); const marr0 = g.marriages.map(m => ({ ideos: m.ideos.slice(), ring: m.ring }));
  // modelo
  const expAsk = []; let expYes = null; for (const i of IDS) { if (i === cmd) continue; const mar = marr0.find(m => m.ideos.indexOf(i) >= 0 && m.ideos.indexOf(cmd) >= 0); if (mar && (law === 'monogamy' || law === 'arranged')) continue; expAsk.push(i); if (yesSet[i]) { expYes = i; break; } }
  let res; try { res = run(g.helmProtest('la ignición del motor'), v => v.kind === 'helmProtest' ? yesSet[v.who] : v.options[0].v); } catch (e) { chk('X-A-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('A');
  chk('D4b-quien-puede-contestar-orden-y-corte-al-primero', JSON.stringify(res.asked.filter(a => a.kind === 'helmProtest').map(a => a.who)) === JSON.stringify(expAsk), `${law}: ${res.asked.map(a => a.who)} vs ${expAsk}`);
  chk('D4b-devuelve-si-hubo-protesta', res.ret === !!expYes, `${res.ret} vs ${expYes}`);
  chk('D4b-la-protesta-no-cuesta-Estres', IDS.every((i, x) => g.mats[i].stress === S0[x]), '');
  if (!expYes) { bump('Ano'); chk('D4b-sin-protesta-no-hay-elecion-ni-divorcio', electionCalls === 0 && !g.needElection && JSON.stringify(g.marriages.map(m => ({ ideos: m.ideos, ring: m.ring }))) === JSON.stringify(marr0), ''); continue; }
  bump('Ayes'); const mar = marr0.find(m => m.ideos.indexOf(expYes) >= 0 && m.ideos.indexOf(cmd) >= 0); if (mar) bump('Amar');
  chk('F3a-una-sola-elecion-por-protesta', electionCalls === 1 && g.needElection === 'helm', `${electionCalls} ${g.needElection}`);
  const expM = marr0.filter(m => m !== mar);
  chk('F4c-el-casado-con-el-Comandante-que-protesta-se-divorcia', JSON.stringify(g.marriages.map(m => ({ ideos: m.ideos, ring: m.ring }))) === JSON.stringify(expM), '');
  chk('F4ci-el-divorcio-devuelve-solo-su-anillo', IDS.every((i, x) => g.ideos[i].ringAvailable === (ring0[x] || (!!mar && mar.ring === i))), '');
}
// ---------- B: integración con la Ignición ----------
for (let k = 0; k < N; k++) {
  const g = newG(40 + k % 9); world(g); const cmd = pick(IDS); g.commander = cmd; const law = LAWN[cmd]; g.commanderLaw = () => law; const newCmd = pick(IDS.filter(i => i !== cmd));
  g.mats[cmd].slots[0].cyb = g.mats[cmd].slots[0].cyb || (() => { const c = Object.values(g.cyborgs).find(c => c.ideo === cmd); c.loc = 'slot'; c.mat = cmd; c.slot = 0; return c; })(); g.commanderCyb = g.mats[cmd].slots[0].cyb.id;
  const bp = g.ship.bps.find(b => b.shape === 'engine'); if (!bp) { chk('X-sin-motor', true); continue; }
  g.ship.fuel = ri(1, 6); g.ship.speed = ri(0, 4); g.ship.charge = 6; g.ship.orbitStar = null; g.ship.ignitedNow = false;
  const who = IDS.find(i => i !== cmd && awake(g, i)) || null; g.assign = {}; const id = cmd; g.assign[id] = { k: 'maint', cell: 'ignition', shape: 'engine' };
  const protest = rnd() < 0.5; const spoke = []; g.helmIdeo = () => (spoke.length ? newCmd : cmd);
  g.helmProtest = function* () { spoke.push('p'); if (protest) { g.commander = newCmd; } return protest; };
  const asks = [], chosen = []; const f0 = g.ship.fuel, sp0 = g.ship.speed; let res; try { res = run(g.doTask(id, g.assign[id]), v => { if (v.kind === 'ignition') { asks.push(v.who); const o = v.options; const c = o[asks.length === 1 ? 0 : o.length - 1].v; chosen.push(c); return c; } return v.options[0].v; }); } catch (e) { chk('X-B-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('B');
  const igAsks = res.asked.filter(a => a.kind === 'ignition');
  if (!igAsks.length) { bump('Bskip'); continue; }
  chk('D4b-la-ignicion-la-decide-el-Comandante-y-solo-se-repite-si-hay-protesta', igAsks.length === (protest ? 2 : 1) && igAsks[0].who === cmd && (!protest || igAsks[1].who === newCmd), `${igAsks.map(a => a.who)} protest ${protest}`);
  if (protest) bump('Bprot'); const fin = chosen[chosen.length - 1];
  chk('F3e-se-aplica-solo-la-decision-final-velocidad-y-combustible', g.ship.speed === Math.max(0, Math.min(4, sp0 + fin.d * fin.n)) && g.ship.fuel === Math.max(0, f0 - fin.n) && (fin.n === 1 || (fin.n === 2 && f0 >= 2)), `${sp0}->${g.ship.speed} ${f0}->${g.ship.fuel} ${JSON.stringify(chosen)}`);
}
chk('cobertura', N < 1000 || ((cnt.Ayes || 0) > N * 0.2 && (cnt.Ano || 0) > N * 0.05 && (cnt.Amar || 0) > N * 0.03 && (cnt.Bprot || 0) > N * 0.1), JSON.stringify(cnt));
console.log(`oracle67: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
