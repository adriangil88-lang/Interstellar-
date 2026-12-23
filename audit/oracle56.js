// ORÁCULO 56 de Interstellar — PUNTUACIÓN FINAL (J2, J3, B14b). Modelo propio escrito desde el reglamento.
//  J3a Cyborg = 4 PV cada uno vivo (también embriones en Ricettacoli, el Posthumano y los supervivientes de las squadre di sbarco).  J3b Workcell: PV de X u O según la Realidad (mayoría de las 3 Pepitas).
//  J3c cada Segnalino/Token (Melma addomesticada, Medalla, Aumento, Pepita, Estrella de Mando) en la Playmat = 4 PV; un jugador con varias playmats cuenta solo la mejor.  J3d: gana el PV más alto; los empates comparten.
//  J3 (competitivo): solo si la ficha final está del lado «rey» y al menos una hembra o Posthumano sobrevive en un planeta; si no, nadie gana.
//  J2 (cooperativo/solitario): suma de las 6 Ideologías; con una hembra (o Posthumano) tras la Llegada: Derrota 60–100 (≥1 mundo), Empate 101–140 (≥1 mundo), Victoria 141–160 (≥2 mundos, 1–3 Pepitas volteadas), Éxito 161+ (≥2 mundos, 2–3 volteadas).
// Uso: node audit/oracle56.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 8000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 5656; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const SHAPES = ['wardens', 'engine', 'batteries', 'jars', 'life'];
const MEDALS = ['wispExplorer', 'detective', 'galacticExplorer', 'panspermia', 'madScientist', 'isobanker', 'command', 'propulsion', 'guardian', 'seeder'];
function atGame(seed, np, fn) { const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; const L = new IS.Learner({ eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 2 && !g.over) && q++ < 30000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } return fn(g); }
const drain = it => { let r = it.next(), n = 0; const ev = []; while (!r.done) { if (++n > 500) throw new Error('bucle'); ev.push(r.value); r = it.next(); } return ev; };
let cases = 0, tiers = {}, kings = 0, winnersMulti = 0, fails0 = 0;
for (let k = 0; k < N; k++) {
  atGame(8000 + k * 29, [1, 2, 3, 6][k % 4], g => {
    const alive = c => c.loc === 'slot' || c.loc === 'jar' || c.loc === 'landed';
    // --- estado final aleatorio ---
    const all = Object.values(g.cyborgs); all.forEach(c => { c.loc = pick(['slot', 'slot', 'jar', 'landed', 'dead', 'dead', 'party']); c.sex = pick(['F', 'M']); if (rnd() < 0.1) c.posthuman = false; });
    if (g.cyborgs.posthuman && rnd() < 0.5) g.cyborgs.posthuman.loc = 'dead';
    g.reality = pick(['X', 'O']);
    for (const id of IDS) { const m = g.mats[id]; if (!m) continue; SHAPES.forEach(s => { m.shadows.aug[s] = rnd() < 0.3; m.shadows.goo[s] = rnd() < 0.3; }); m.shadows.star = rnd() < 0.2; m.shadows.nuggets = []; }
    g.medallions = {}; MEDALS.forEach(md => { if (rnd() < 0.4) g.medallions[md] = pick(IDS.filter(i => g.mats[i])); });
    if (rnd() < 0.6) { const ids = IDS.filter(i => g.mats[i]); for (let q = 0, n = ri(8, 40); q < n; q++) g.medallions['extra' + q] = pick(ids); }  // puntuaciones altas: cubre Victoria/Éxito
    g.seedships = []; const nug = []; for (let q = 0, n = ri(0, 6); q < n; q++) nug.push({ id: 'N' + q, flipped: false }); g.ship.bow = []; nug.forEach(n => { n.flipped = rnd() < 0.4; if (rnd() < 0.5) g.ship.bow.push(n); else g.mats[pick(IDS.filter(i => g.mats[i]))].shadows.nuggets.push(n); });
    // mundos con colonos
    g.adamEve = []; const hz = {}; const stars = Object.keys(g.map.nodes).filter(n => g.map.nodes[n].type === 'star').slice(0, 6);
    const landedC = all.filter(c => c.loc === 'landed'); for (let i = 0; i < ri(0, 3) && landedC.length; i++) { const cs = landedC.splice(0, ri(1, 2)); const e = { star: stars[i], slot: 0, wi: 0, cyb: cs.map(c => c.id) }; g.adamEve.push(e); hz[stars[i]] = rnd() < 0.75; }
    g.worldInfo = (st) => ({ habitable: !!hz[st] });
    const reason = pick(['arrival', 'arrival', 'return', 'exit', 'abort', 'extinct']); g.over = { reason }; g.endgame = pick(['king', 'king', 'other', null]);
    // --- ajuste a umbrales exactos (59/60, 100/101, 140/141, 160/161) para cubrir los límites ---
    const calc = () => { let t = 0; for (const id of IDS) { if (!g.mats[id]) continue; const m = g.mats[id]; t += 4 * all.filter(c => c.ideo === id && alive(c)).length; for (const w of g.wcsOnMat(id)) t += g.reality === 'X' ? w.vp[0] : w.vp[1]; t += 4 * (SHAPES.filter(x => m.shadows.aug[x]).length + SHAPES.filter(x => m.shadows.goo[x]).length + m.shadows.nuggets.length + (m.shadows.star ? 1 : 0) + Object.keys(g.medallions).filter(x => g.medallions[x] === id).length); } return t; };
    if (rnd() < 0.6) { const T = [59, 60, 100, 101, 140, 141, 160, 161].filter(t => ((t - calc()) % 4 + 4) % 4 === 0); if (T.length) { const t = pick(T); const ids = IDS.filter(i => g.mats[i]); let q = 0; while (calc() < t && q++ < 400) g.medallions['tune' + q] = pick(ids); q = 0; const ks = Object.keys(g.medallions); while (calc() > t && ks.length && q++ < 400) delete g.medallions[ks.pop()];  const lv = all.filter(alive); while (calc() > t && lv.length && q++ < 400) lv.pop().loc = 'dead'; if (calc() > t) for (const id of IDS) if (g.mats[id]) { const m = g.mats[id]; SHAPES.forEach(x => { if (calc() > t) { m.shadows.aug[x] = false; m.shadows.goo[x] = false; } }); } } }
    // --- modelo ---
    const vp = {}; let total = 0;
    for (const id of IDS) { if (!g.mats[id]) continue; let v = 0;
      v += 4 * all.filter(c => c.ideo === id && alive(c) && !c.posthumanObj).length; /* posthumano se cuenta con su Ideología si vive */
      for (const w of g.wcsOnMat(id)) v += g.reality === 'X' ? w.vp[0] : w.vp[1];
      const m = g.mats[id]; v += 4 * (SHAPES.filter(s => m.shadows.aug[s]).length + SHAPES.filter(s => m.shadows.goo[s]).length + m.shadows.nuggets.length + (m.shadows.star ? 1 : 0) + Object.keys(g.medallions).filter(x => g.medallions[x] === id).length);
      vp[id] = v; total += v; }
    // el Posthumano vivo: si ya es uno de los `all` con alive(c) se contó arriba; no se vuelve a contar
    const female = all.some(c => alive(c) && (c.sex === 'F' || (c.posthuman && c.phSex === 'F'))) || (g.cyborgs.posthuman && alive(g.cyborgs.posthuman));
    const arrived = reason === 'arrival' || g.adamEve.some(e => e.cyb.some(i => g.cyborgs[i].loc === 'landed'));
    const worlds = (reason === 'arrival' ? 1 : 0) + g.adamEve.filter(e => hz[e.star] && e.cyb.some(i => g.cyborgs[i].loc === 'landed')).length;
    const flipped = g.allNuggets().filter(n => n.flipped).length;
    let ev; try { ev = drain(g.finalScore()); } catch (e) { chk('X-sin-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); return; } cases++;
    const R = g.result || {};
    if (['extinct', 'abort'].includes(reason)) { chk('J1-extincion-o-aborto-es-fracaso', R.outcome === 'failure', JSON.stringify(R).slice(0, 120)); return; }
    for (const id of IDS) if (g.mats[id] && R.per && R.per[id]) chk('J3-PV-por-Ideologia', R.per[id].vp === vp[id], `${id}: ${R.per[id].vp} vs ${vp[id]} ${JSON.stringify(R.per[id].det)} real ${g.reality}`);
    if (g.endgame === 'king') { kings++;
      if (!female || !arrived) { chk('J3-sin-hembra-o-sin-llegada-nadie-gana', R.outcome === 'failure', JSON.stringify(R).slice(0, 100)); return; }
      const sc = {}; for (const p of g.players) sc[p.seat] = Math.max(...p.ideos.map(i => vp[i])); const best = Math.max(...Object.values(sc)); const win = Object.keys(sc).filter(s => sc[s] === best).map(Number).sort();
      chk('J3d-ganadores-mejor-playmat-y-empates-comparten', R.outcome === 'competitive' && JSON.stringify((R.winners || []).slice().sort()) === JSON.stringify(win) && g.players.every(p => R.scores[p.seat] === sc[p.seat]), `${JSON.stringify(R.winners)} vs ${win} ${JSON.stringify(R.scores)} vs ${JSON.stringify(sc)}`); if (win.length > 1) winnersMulti++;
    } else {
      if (!female || !arrived) { chk('J2-sin-hembra-o-sin-llegada-no-hay-victoria', R.outcome === 'failure', JSON.stringify(R).slice(0, 100)); return; }
      let tier = 'majorLoss';
      if (total >= 161 && worlds >= 2 && flipped >= 2) tier = 'major'; else if (total >= 141 && worlds >= 2 && flipped >= 1) tier = 'victory'; else if (total >= 101 && worlds >= 1) tier = 'breakeven'; else if (total >= 60 && worlds >= 1) tier = 'minorLoss';
      tiers[tier] = (tiers[tier] || 0) + 1; (global.ST = global.ST || []).push([total, worlds, flipped]);
      chk('J2-nivel-cooperativo', R.outcome === 'coop' && R.tier === tier && R.total === total && R.worlds === worlds && R.flipped === flipped, `${R.tier} vs ${tier}; total ${R.total} vs ${total}; mundos ${R.worlds} vs ${worlds}; volteadas ${R.flipped} vs ${flipped}`);
    }
  });
}
chk('cobertura', cases >= N * 0.6 && kings >= N * 0.1, `${cases} casos ${kings} competitivos ${JSON.stringify(tiers)}`);
console.log(`oracle56: ${ok} ok, ${fails} fallos (${cases} finales, ${kings} competitivos (${winnersMulti} con empate), niveles ${JSON.stringify(tiers)})`);
if (fails) process.exit(1);
process.on('exit',()=>{const S=global.ST||[];console.log('tot>=141',S.filter(x=>x[0]>=141).length,'w>=2',S.filter(x=>x[1]>=2).length,'fl>=1',S.filter(x=>x[2]>=1).length,'fl>=2',S.filter(x=>x[2]>=2).length)})
