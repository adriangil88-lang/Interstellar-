// ORÁCULO 60 de Interstellar — F3 ELECCIONES, D2b MOTÍN y F4b/F4c DIVORCIO POR CAMBIO DE LEY. Modelo propio escrito desde el reglamento.
//  F3: candidato = cualquier Cyborg Despierto (en la plancia, no recién nacido); sin elección si hay uno solo; cada JUGADOR (despierto o dormido) da TODOS sus votos (Medallas + estrella del Comandante en sus playmats)
//      señalando a un jugador que controle un candidato; el jugador con más votos elige al Comandante entre los Cyborgs Despiertos que controla; empate → el candidato empatado con menor Número de Orden de Pulso
//      (gris1 rojo2 blanco3 amarillo4 violeta5 verde6); Wophe (Sabiduría activa) gana siempre; sin Despiertos → nave fantasma; la estrella pasa del antiguo al nuevo; tras motín/muerte/timón: divorcio de los matrimonios ilegales.
//  D2b: la Ideología reasignada/confiscada puede protestar (un cónyuge del Comandante no puede si la ley es monogamia o combinados; si protesta se divorcia); protestar cuesta 1 Estrés ganes o pierdas;
//       la elección se celebra UNA vez al final de la Fase aunque protesten varias Ideologías.
//  F4b: polycule anula todos los matrimonios; heterogamia anula los del mismo sexo; sin poligamia, con más de una unión el Comandante elige cuáles se rompen.
// LÍMITES: (1) las Medallas «seedship» cuentan como Medallas para los votos (el texto no las excluye); (2) «el nuevo Comandante decide la acción que causó la sfida» (F3e) no está implementado;
//          (3) el nuevo Comandante tras un motín exitoso puede anular Regulaciones y aplicar otras (F3g): la parte de Regulaciones se sustituye aquí por un espía (la cubren los oráculos 48/49).
// Uso: node audit/oracle60.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 2000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 6060; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const LAW = { individuality: 'polygamy', freedom: 'exogamy', honor: 'monogamy', unity: 'heterogamy', authority: 'arranged', equality: 'polycule' };
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };
const NMS = Object.fromEntries(IS.IDEOS.map(i => [i.id, i.name]));
function mkGame(seed, np) { const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; const L = new IS.Learner({ eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 3 && !g.over) && q++ < 30000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } return g; }
const run = (it, answer) => { let r = it.next(), n = 0; const asked = []; while (!r.done) { if (++n > 2000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else r = it.next(); } return { asked }; };
const games = []; for (let k = 0; k < 10; k++) { const g = mkGame(13000 + k * 41, [2, 3, 6, 4, 1][k % 5]); if (g) games.push(g); }
// respuestas deterministas e independientes del orden de las opciones
const ansElection = (v, seatSalt) => {
  if (v.kind === 'vote') { const seats = v.options.map(o => o.v).sort((a, b) => a - b); return seats[hash('vote' + v.meta.seat + seatSalt) % seats.length]; }
  if (v.kind === 'newCommander') return v.options.map(o => o.v).sort()[0];
  return v.options[0].v;
};
const cnt = {};
// ---------------- F3 ----------------
for (let k = 0; k < N; k++) {
  const g = pick(games); delete g.divorceIllegal; delete g.regulationLoop; delete g.checkElection; g.over = null; const salt = ri(0, 999); const all = Object.values(g.cyborgs);
  for (const c of all) { c.loc = pick(['slot', 'slot', 'slot', 'jar', 'dead']); c.newborn = rnd() < 0.2; c.orphan = false; c.age = ri(1, 8); }
  if (rnd() < 0.2) all.forEach(c => { if (c.id !== all[0].id) c.loc = 'dead'; });
  if (g.cyborgs.wophe && rnd() < 0.3) { g.cyborgs.wophe.loc = 'slot'; g.cyborgs.wophe.newborn = false; g.cyborgs.wophe.age = ri(4, 8); }
  g.medallions = {}; for (let i = 0; i < ri(0, 9); i++) g.medallions['m' + i] = pick(IDS);
  const oldCmd = rnd() < 0.9 ? pick(IDS) : null; g.commander = oldCmd; for (const id of IDS) g.mats[id].shadows.star = id === oldCmd;
  const why = pick(['mutiny', 'commanderDied', 'helm']); g.needElection = why; let divorced = 0, regLoop = 0; g.divorceIllegal = function* () { divorced++; }; g.regulationLoop = function* () { regLoop++; return []; };
  const seats = g.players.map(p => p.seat); const seatOf = i => g.mats[i].controlledBy;
  // --- modelo ---
  const adult = c => c.loc === 'slot' && !c.newborn; const awake = all.filter(adult);
  const wo = g.cyborgs.wophe; const woActive = !!(wo && wo.loc === 'slot' && !wo.orphan && (wo.age >= 5 || !!g.mats[wo.ideo].wisdomYoung)) && adult(wo);
  let expCyb = null, expNone = false; const pulse = i => IDS.indexOf(i);
  if (!awake.length) expNone = true;
  else if (awake.length === 1) expCyb = awake[0].id;
  else if (woActive) expCyb = 'wophe';
  else {
    const candIdeos = [...new Set(awake.map(c => c.ideo))]; const candSeats = [...new Set(candIdeos.map(seatOf))];
    const votesOf = s => IDS.filter(i => seatOf(i) === s).reduce((a, i) => a + Object.values(g.medallions).filter(x => x === i).length, 0) + (oldCmd && seatOf(oldCmd) === s ? 1 : 0);
    const tally = {}; for (const s of seats) { const sorted = candSeats.slice().sort((a, b) => a - b); const t = sorted[hash('vote' + s + salt) % sorted.length]; tally[t] = (tally[t] || 0) + votesOf(s); }
    const mx = Math.max(...candSeats.map(s => tally[s] || 0)); const tied = candSeats.filter(s => (tally[s] || 0) === mx);
    if (tied.length > 1) { const ti = candIdeos.filter(i => tied.indexOf(seatOf(i)) >= 0).sort((a, b) => pulse(a) - pulse(b))[0]; const cs = awake.filter(c => c.ideo === ti).map(c => c.id).sort(); expCyb = cs[0]; cnt.tie = (cnt.tie || 0) + 1; }
    else { const mine = awake.filter(c => seatOf(c.ideo) === tied[0]).map(c => c.id).sort(); expCyb = mine[0]; cnt.vote = (cnt.vote || 0) + 1; }
  }
  const before = { cmd: g.commander };
  let res; try { res = run(g.checkElection(), v => ansElection(v, salt)); } catch (e) { chk('X-F3-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } cnt.f3 = (cnt.f3 || 0) + 1;
  chk('F3-se-consume-la-peticion', g.needElection === null, '');
  if (expNone) { chk('F3-sin-Despiertos-no-hay-Comandante', g.commander === null, String(g.commander)); continue; }
  const exp = g.cyborgs[expCyb];
  chk('F3-nuevo-Comandante', g.commanderCyb === expCyb && g.commander === exp.ideo, `${g.commanderCyb}/${g.commander} esperado ${expCyb}/${exp.ideo} (${awake.length} despiertos, wophe ${woActive}, motivo ${why})`);
  chk('F3e-la-estrella-pasa-al-nuevo', IDS.every(i => !!g.mats[i].shadows.star === (i === exp.ideo)), JSON.stringify(IDS.map(i => g.mats[i].shadows.star)));
  chk('F3-nadie-vota-sin-eleccion-necesaria', !(awake.length === 1 || (woActive && awake.length > 1)) || res.asked.filter(a => a.kind === 'vote').length === 0, '');
  if (awake.length > 1 && !woActive) chk('F3b-cada-jugador-vota-una-vez-con-sus-votos', res.asked.filter(a => a.kind === 'vote').length === seats.length && res.asked.filter(a => a.kind === 'vote').every(a => a.meta.votes === (IDS.filter(i => seatOf(i) === a.meta.seat).reduce((x, i) => x + Object.values(g.medallions).filter(m => m === i).length, 0) + (oldCmd && seatOf(oldCmd) === a.meta.seat ? 1 : 0))), JSON.stringify(res.asked.filter(a => a.kind === 'vote').map(a => a.meta)));
  chk('F3-el-recien-nacido-nunca-es-Comandante', !exp.newborn && exp.loc === 'slot', '');
  chk('F3g/F4c-tras-motin-muerte-o-timon-se-revisan-los-matrimonios', divorced === 1, `${divorced}`);
  chk('F3g-Mandato-democratico-solo-tras-motin', regLoop === (why === 'mutiny' ? 1 : 0), `${regLoop} ${why}`);
}
// ---------------- F4b/F4c: divorcio por cambio de ley ----------------
for (let k = 0; k < N; k++) {
  const g = pick(games); delete g.divorceIllegal; delete g.regulationLoop; delete g.checkElection; g.over = null; const all = Object.values(g.cyborgs); for (const c of all) c.sex = pick(['F', 'M']);
  g.commander = pick(IDS); const law = LAW[g.commander]; g.marriages = []; for (const i of IDS) g.ideos[i].ringAvailable = false;
  const mcount = ri(0, 5); const seen = new Set(); for (let i = 0; i < mcount; i++) { const a = pick(IDS); const adj = [IDS[(IDS.indexOf(a) + 1) % 6], IDS[(IDS.indexOf(a) + 5) % 6]]; const b = pick(adj); const key = [a, b].sort().join(); if (seen.has(key)) continue; seen.add(key); const ca = pick(all), cb = pick(all.filter(c => c !== ca)); const ringC = [a, b].filter(x => !g.marriages.some(m => m.ring === x)); if (!ringC.length) continue; const rg = pick(ringC); g.marriages.push({ ideos: [a, b], cyb: [ca.id, cb.id], ring: rg }); }
  const B = g.marriages.map(m => ({ ideos: m.ideos.slice(), cyb: m.cyb.slice(), ring: m.ring }));
  // modelo
  let keep = B.filter(m => !(law === 'polycule') && !(law === 'heterogamy' && g.cyborgs[m.cyb[0]].sex === g.cyborgs[m.cyb[1]].sex)); const freed = new Set(); B.filter(m => keep.indexOf(m) < 0).forEach(m => freed.add(m.ring));
  const lbl = m => `Romper ${m.ideos.map(i => NMS[i]).join(' y ')}`; let asks = 0;
  if (law !== 'polygamy') for (;;) { const multi = IDS.find(i => keep.filter(m => m.ideos.indexOf(i) >= 0).length > 1); if (!multi) break; const ms = keep.filter(m => m.ideos.indexOf(multi) >= 0); const br = ms.slice().sort((a, b) => lbl(a) < lbl(b) ? 1 : -1)[0]; keep = keep.filter(m => m !== br); freed.add(br.ring); asks++; }
  const answer = v => v.kind === 'breakUnion' ? v.options.slice().sort((a, b) => a.label < b.label ? 1 : -1)[0].v : v.options[0].v;
  let res; try { res = run(g.divorceIllegal(), answer); } catch (e) { chk('X-F4-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } cnt.div = (cnt.div || 0) + 1; cnt.divAsks = (cnt.divAsks || 0) + asks;
  const norm = ms => ms.map(m => m.ideos.slice().sort().join('+')).sort().join('|');
  chk('F4b-matrimonios-que-quedan', norm(g.marriages) === norm(keep), `${law}: ${norm(B)} -> ${norm(g.marriages)} esperado ${norm(keep)}`);
  chk('F4b-el-Comandante-elige-las-uniones-poligamas-que-se-rompen', res.asked.filter(a => a.kind === 'breakUnion').length === asks, `${res.asked.length} vs ${asks}`);
  chk('F4c-ninguna-Ideologia-con-varias-uniones-sin-poligamia', law === 'polygamy' || IDS.every(i => g.marriages.filter(m => m.ideos.indexOf(i) >= 0).length <= 1), '');
  chk('F4c-viudez-divorcio-devuelve-el-anillo', [...freed].every(i => g.ideos[i].ringAvailable === true), JSON.stringify([...freed]));
  if (res.asked.some(a => a.kind === 'breakUnion')) chk('F4b-pregunta-al-Comandante', res.asked.filter(a => a.kind === 'breakUnion').every(a => a.who === g.commander), '');
}
// ---------------- D2b: protestas ----------------
for (let k = 0; k < N; k++) {
  const g = pick(games); delete g.divorceIllegal; delete g.regulationLoop; delete g.checkElection; g.over = null; g.commander = pick(IDS); const law = LAW[g.commander]; const cmd = g.commander;
  for (const i of IDS) { g.mats[i].stress = ri(0, 4); g.ideos[i].ringAvailable = false; } g.marriages = [];
  const nreg = ri(0, 4); const done = []; for (let i = 0; i < nreg; i++) done.push({ target: rnd() < 0.15 ? null : pick(IDS), reg: pick(['carrot', 'pawn', 'stateSecurity', 'arranged']) });
  for (let i = 0; i < ri(0, 3); i++) { const a = pick(IDS), b = pick(IDS.filter(x => x !== a)); if (!g.marriages.some(m => m.ideos.indexOf(a) >= 0 && m.ideos.indexOf(b) >= 0)) g.marriages.push({ ideos: [cmd, b], cyb: [] }); }
  g.regulationLoop = function* () { return done; }; let elec = 0, why = null; g.checkElection = function* () { elec++; why = g.needElection; g.needElection = null; };
  const B = { st: Object.fromEntries(IDS.map(i => [i, g.mats[i].stress])), marr: g.marriages.map(m => m.ideos.slice()) };
  const yes = t => hash('protest' + t + k) % 2 === 0; const answer = v => v.kind === 'protest' ? yes(v.who) : v.options[0].v;
  // modelo
  const S = Object.assign({}, B.st); let marr = B.marr.map(m => m.slice()); const seen = []; const askExp = []; let mutiny = false;
  for (const r of done) { if (!r.target || r.target === cmd || seen.indexOf(r.target) >= 0) continue; const t = r.target; seen.push(t);
    const mar = marr.find(m => m.indexOf(t) >= 0 && m.indexOf(cmd) >= 0); if (mar && ['monogamy', 'arranged'].indexOf(law) >= 0) continue;
    askExp.push(t); if (yes(t)) { S[t]++; if (mar) marr = marr.filter(m => m !== mar); mutiny = true; } }
  let res; try { res = run(g.phaseD2(), answer); } catch (e) { chk('X-D2-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } cnt.d2 = (cnt.d2 || 0) + 1; if (mutiny) cnt.mut = (cnt.mut || 0) + 1;
  chk('D2b-quien-puede-protestar-y-orden', JSON.stringify(res.asked.filter(a => a.kind === 'protest').map(a => a.who)) === JSON.stringify(askExp), `${law}: ${JSON.stringify(res.asked.filter(a => a.kind === 'protest').map(a => a.who))} vs ${JSON.stringify(askExp)}`);
  for (const i of IDS) chk('D2b-1-Estres-por-protestar', g.mats[i].stress === S[i], `${i} ${B.st[i]}->${g.mats[i].stress} esperado ${S[i]}`);
  chk('D2b-una-sola-eleccion-al-final-de-la-Fase', elec === (mutiny ? 1 : 0) && (!mutiny || why === 'mutiny'), `${elec} ${why}`);
  chk('D2c-el-cónyuge-del-Comandante-que-protesta-se-divorcia', JSON.stringify(g.marriages.map(m => m.ideos.slice().sort().join('+')).sort()) === JSON.stringify(marr.map(m => m.slice().sort().join('+')).sort()), JSON.stringify([g.marriages.map(m => m.ideos), marr]));
}
chk('cobertura', N < 500 || ((cnt.tie || 0) > 20 && (cnt.vote || 0) > 100 && (cnt.divAsks || 0) > 20 && (cnt.mut || 0) > 50), JSON.stringify(cnt));
console.log(`oracle60: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
