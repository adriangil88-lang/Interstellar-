// ORÁCULO 82 de Interstellar — H1 TIRADA DE WORKCELL (Fase D3): tabla de dados por Finanzas (isótopo/übermensch), bonus de Aumento (H1d), Ingeniero Jefe (H1f), recompensa de Aumento con aprendizaje «ojos azules/rojos» (H1g), Posthumano por 4 Aumentos (H1g/E6c), «6» = Estrés o muerte si Riesgo (H1h, ISED02), brote de Goo por tirada < Estrés (H1i), Experimento Temerario (H1j), cúpula de radio (H1k), impacto declinable.
// Modelo propio escrito desde el reglamento (p.22-23) y la imagen de la «Tabla Celdas de Trabajo & Melma» (leída del PDF):
//   Isótopo:    1 = Éxito · 2 = Éxito si Aumentado · 3,4,5 = Fallo · 6 = Fallo y «Tirada Crítica de Cyborg».
//   Übermensch: 1,2 = Éxito · 3,4 = Éxito si Aumentado · 5 = Fallo · 6 = Fallo y Crítica.
//   «Aumentado» = el Trabajador tiene un Aumento de LA MISMA forma que la Workcell (un Cyborg; un Avatar solo si el aprendizaje es «ojos rojos»).
//   Éxito total = algún dado con éxito. Ingeniero Jefe = ideología cuyo dado tuvo éxito; con varias decide el dueño del playmat. El impacto se ejecuta UNA vez y el Jefe puede declinarlo; la cúpula de radio sale con el éxito aunque se decline el impacto.
//   Recompensa (éxito total): un Aumento de esa forma (máx. 1 por forma e ideología) a cada Cyborg participante («ojos azules»); a cada Avatar participante, NO a Cyborgs ni a un Postumano («ojos rojos»). Quien llega a 4 Aumentos y no hay Postumano se convierte en Postumano (empate: menor nº de orden de impulso).
//   Después: cada Cyborg que sacó «6» sufre 1 Estrés, o MUERE si la celda tiene icono Riesgo (salvo Earth Data ISED02 boca arriba: sin muerte). Un Cyborg con tirada < su Estrés provoca un brote de Goo de la forma de la Workcell (salvo que ya haya Goo en el Blueprint o esté domesticado).
//   Postumano: tira 2 dados y elige uno. Una Workcell con Nugget «a investigar o Tirar» solo se tira si hay ≥1 Nugget sin voltear fuera del Cosmos (si no, no se tira nada).
// LÍMITES: (1) «Aumentado» cuenta también el Goo domesticado de esa forma del propio playmat (B9f «sirve como mejora… durante los Tiros»); (2) el Goo domesticado NO impide recibir el Aumento-ficha de la recompensa (solo se comprueba la ficha); (3) Siddhartha/Arduinna se excluyen (oráculo 68); (4) el efecto concreto del impacto lo cubre el 80 (aquí se sustituye por un registro); (5) Estrés máx. 6 al empezar (sin Estrés ≥7);
//          (6) con varios Cyborgs que provocan brote de la misma forma solo el primero cuenta (uno ya está en el Blueprint).
// Uso: node audit/oracle82.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 3000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 8282; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const SH = ['engine', 'jars', 'batteries', 'wardens', 'life'];
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const drive = (it, answer) => { let r = it.next(), n = 0; const asked = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); v._c = answer(v); r = it.next(v._c); } else r = it.next(); } return { asked, ret: r.value }; };
const newG = seed => { const np = [2, 3, 6][seed % 3]; return new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); };
// tabla del PDF (independiente del motor)
const okDie = (fund, d, aug) => fund === 'isotope' ? (d === 1 || (d === 2 && aug)) : (d <= 2 || ((d === 3 || d === 4) && aug));
function world(seed) {
  const g = newG(seed); const sh = g.ship; g.over = null; g.posthuman = null; g.posthumanGone = false; g.endgame = 'coop';
  sh.funding = pick(['isotope', 'ubermensch']); g.learning = pick(['blueeye', 'redeye']);
  for (const i of IDS) { g.mats[i].stress = ri(0, 6); g.mats[i].shadows.aug = {}; g.mats[i].shadows.goo = {}; const na = pick([0, 0, 1, 2, 3, 3]); for (let q = 0; q < na; q++) g.mats[i].shadows.aug[pick(SH)] = true; }
  for (const s of SH) { const r = rnd(); const bp = sh.bps.find(b => b.shape === s); if (r < 0.2 && bp) { bp.goo = true; g.goo[s] = { state: 'blueprint' }; g.goos.push({ shape: s, born: 1 }); } else if (r < 0.35) { const o = pick(IDS); g.goo[s] = { state: 'domesticated', owner: o }; g.mats[o].shadows.goo[s] = true; } }
  for (const e of Object.values(g.earthData)) { e.faceup = false; e.lost = false; } if (rnd() < 0.25) { const e = Object.values(g.earthData).find(x => x.id === 'ISED02'); e.faceup = true; }
  const aw = []; for (const i of IDS) if (rnd() < 0.7) { const c = g.ideoCyborgs(i).find(x => x.loc === 'jar' && x.id !== 'arduinna' && x.id !== 'siddhartha'); const sl = g.mats[i].slots[0]; if (c && !sl.busted && !sl.cyb) { c.loc = 'slot'; c.mat = i; c.slot = 0; c.newborn = false; c.age = ri(1, 7); sl.cyb = c; aw.push(i); } }
  // nuggets sin voltear fuera del Cosmos
  const all = [].concat(g.cosmos, sh.bow, ...IDS.map(i => g.mats[i].shadows.nuggets)); g.cosmos.length = 0; sh.bow.length = 0; for (const i of IDS) g.mats[i].shadows.nuggets.length = 0;
  const free = rnd() < 0.5; for (const n of all) { n.flipped = free ? rnd() < 0.5 : true; const r = rnd(); if (r < 0.3) g.cosmos.push(n); else if (r < 0.6) sh.bow.push(n); else g.mats[pick(IDS)].shadows.nuggets.push(n); }
  if (!free) for (const n of g.cosmos) n.flipped = true;
  return g;
}
const flatCards = IS.DATA.wardens.flat ? IS.DATA.wardens.flat() : [].concat(...Object.values(IS.DATA.wardens));
for (let k = 0; k < N; k++) {
  const g = world(1 + k % 23); bump('W'); const sh = g.ship; const fund = sh.funding;
  // elegir una Workcell de cualquier forma
  const shape = pick(SH); let card = null;
  for (let t = 0; t < 40 && !card; t++) { const c = g.decks[shape].find(x => x.T !== undefined || x.X !== undefined || x.shape === shape); if (c) { g.decks[shape].splice(g.decks[shape].indexOf(c), 1); card = c; } }
  if (!card) continue;
  const mat = pick(IDS); const sl = pick([1, 2]); if (g.mats[mat].slots[sl].busted || g.mats[mat].slots[sl].wcs.length >= 2) continue;
  g.placeWorkcell(card, mat, sl);
  if (rnd() < 0.2) card.risky = 1; else if (rnd() < 0.3) card.risky = 0;
  // Posthumano en algunas partidas
  let phI = null; if (rnd() < 0.15) { const cand = IDS.filter(i => g.ideoCyborgs(i).some(c => c.loc === 'slot')); if (cand.length) { phI = pick(cand); drive(g.becomePosthuman(phI, 'aug'), v => v.options[0].v); if (!g.posthuman) phI = null; else bump('Wph'); } }
  g.endgame = 'coop'; const pre0 = { post: g.posthuman };
  // asignar trabajadores
  const ws = IDS.filter(() => rnd() < 0.5); if (!ws.length) ws.push(pick(IDS)); g.assign = {}; for (const i of ws) g.assign[i] = { k: 'wc', uid: card.uid };
  const wk = {}; for (const i of ws) { const w = g.workerOf(i); wk[i] = { cyb: w.kind === 'cyborg', ph: w.kind === 'cyborg' && !!w.cyb.posthuman, cid: w.kind === 'cyborg' ? w.cyb.id : null }; }
  // dados guionizados
  const q = []; const dice = {}; for (const i of ws) { dice[i] = [ri(1, 6)]; if (wk[i].ph) dice[i].push(ri(1, 6)); q.push(...dice[i]); }
  const queue = q.slice(); g.d6 = () => { if (!queue.length) throw new Error('dados de más'); return queue.shift(); };
  const rec = { impact: [], radio: 0 }; g.applyCardEffect = function* (c, chief, ctx) { rec.impact.push(chief); }; g.launchRadio = function* () { rec.radio++; };
  const hasNug = !!card.nugget; const blocked = hasNug && !g.unflippedOutsideCosmos().length;
  // estado previo
  const pre = { st: Object.fromEntries(IDS.map(i => [i, g.mats[i].stress])), aug: Object.fromEntries(IDS.map(i => [i, SH.filter(s => g.mats[i].shadows.aug[s])])), bpGoo: Object.fromEntries(SH.map(s => [s, !!(g.ship.bps.find(b => b.shape === s) || {}).goo])), gs: Object.fromEntries(SH.map(s => [s, g.goo[s].state])), alive: Object.fromEntries(IDS.map(i => [i, g.ideoCyborgs(i).filter(c => c.loc === 'slot').map(c => c.id)])), ph: g.posthuman, ed2: Object.values(g.earthData).some(e => e.faceup && e.id === 'ISED02') };
  const ansImpact = rnd() < 0.7; let chiefAsk = null;
  let r; try { r = drive(g.workcellRoll({ k: 'wc', uid: card.uid, workers: ws.slice(), label: 'x' }), v => { if (v.kind === 'posthumanDie') return pick(v.options).v; if (v.kind === 'chief') { chiefAsk = v; return pick(v.options).v; } if (v.kind === 'performImpact') return ansImpact; return v.options ? v.options[0].v : undefined; }); } catch (e) { chk('X-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  if (blocked) { chk('H1j-Experimento-Temerario-sin-Nugget-sin-voltear-no-se-tira', queue.length === q.length && r.asked.length === 0 && IDS.every(i => g.mats[i].stress === pre.st[i]) && !rec.impact.length && !rec.radio, `q${queue.length}/${q.length}`); bump('Wblocked'); continue; }
  chk('H1b-cada-Trabajador-tira-sus-dados-(1,-o-2-el-Postumano)', queue.length === 0, `quedan ${queue.length}`);
  // usados: dado elegido del Postumano = uno de sus dos
  const used = {}; const phPick = {}; for (const v of r.asked) if (v.kind === 'posthumanDie') { phPick[v.who] = v._c; chk('H1-Postumano-elige-uno-de-sus-dos-dados', dice[v.who].indexOf(v._c) >= 0 && v.options.length === 2, ''); }
  for (const i of ws) used[i] = wk[i].ph ? phPick[i] : dice[i][0];
  const redeye = g.learning === 'redeye';
  const augd = {}; for (const i of ws) { const hasTok = pre.aug[i].indexOf(card.shape) >= 0; const goo = pre.gs[card.shape] === 'domesticated' && g.mats[i].shadows.goo[card.shape] === true; augd[i] = (hasTok || goo) && (redeye || wk[i].cyb); }
  const succ = ws.filter(i => okDie(fund, used[i], augd[i])); const total = succ.length > 0; if (total) bump('Wsuccess'); else bump('Wfail');
  // Jefe
  if (succ.length > 1) { chk('H1f-con-empate-decide-el-dueno-del-playmat-entre-los-que-tuvieron-exito', !!chiefAsk && chiefAsk.who === mat && chiefAsk.options.length === succ.length && chiefAsk.options.every(o => succ.indexOf(o.v) >= 0), chiefAsk ? chiefAsk.who + '/' + mat : 'sin pregunta'); bump('Wtie'); } else chk('H1f-sin-empate-no-se-pregunta-por-el-Jefe', !chiefAsk, '');
  const chief = succ.length === 1 ? succ[0] : (chiefAsk ? chiefAsk._c : null);
  if (total) {
    { const must = card.nugget ? true : ansImpact; /* E6: el Jefe no puede negar un experimento temerario */ chk('H1f-el-impacto-se-ejecuta-una-sola-vez-y-solo-si-el-Jefe-lo-acepta-(E6:-en-un-experimento-temerario-siempre)', rec.impact.length === (must ? 1 : 0) && (!must || rec.impact[0] === chief), `${rec.impact} ${ansImpact} ${chief}`); }
    chk('H1k-la-cupula-de-radio-sale-con-el-exito-aunque-se-decline-el-impacto', rec.radio === 1, `${rec.radio}`);
  } else chk('H1-fracaso-sin-impacto-ni-cupula-ni-recompensa', rec.impact.length === 0 && rec.radio === 0 && r.asked.every(v => v.kind !== 'performImpact'), '');
  // recompensas
  const rewarded = total ? ws.filter(i => redeye ? !wk[i].cyb : wk[i].cyb) : [];
  const expAug = {}; for (const i of IDS) { const s = new Set(pre.aug[i]); if (rewarded.indexOf(i) >= 0) s.add(card.shape); expAug[i] = s; }
  // posthumano por 4 aumentos
  let newPh = null; if (!pre.ph && !pre0.post) { const c = IDS.filter(i => expAug[i].size >= 4); if (c.length) newPh = c[0]; }
  if (!pre.ph) { const preAny4 = IDS.some(i => pre.aug[i].length >= 4); if (!preAny4) chk('H1g-Postumano-solo-con-4-Aumentos-y-sin-otro-Postumano', (g.posthuman || null) === newPh, `${g.posthuman} vs ${newPh}`); if (newPh) { bump('Wposthuman'); chk('H1g-Postumano-pasa-el-final-a-Competitivo', g.endgame === 'king', ''); } }
  else { const died = !!(g.cyborgs.posthuman === undefined || (g.cyborgs.posthuman && g.cyborgs.posthuman.loc === 'dead')); const phDiedBy6 = ws.indexOf(pre.ph) >= 0 && wk[pre.ph].ph && used[pre.ph] === 6 && !!card.risky && !pre.ed2; chk('Glosario-con-un-Postumano-vivo-no-hay-otro-(salvo-que-muera-por-un-6-de-Riesgo)', phDiedBy6 ? g.posthuman === null : g.posthuman === pre.ph, `${g.posthuman} ${pre.ph} ${phDiedBy6}`); }
  for (const i of IDS) chk('H1g-recompensa-de-Aumento:' + (redeye ? 'ojos-rojos-solo-Avatares' : 'ojos-azules-solo-Cyborgs') + '-max-1-por-forma', SH.every(s => !!g.mats[i].shadows.aug[s] === expAug[i].has(s)), `${i} ${JSON.stringify(g.mats[i].shadows.aug)} vs ${[...expAug[i]]}`);
  // estrés / muerte / brote
  const risky = !!card.risky && !pre.ed2; let outbreak = false;
  for (const i of ws) if (wk[i].cyb && used[i] < pre.st[i]) outbreak = true;
  const bp = sh.bps.find(b => b.shape === card.shape); const canOut = !!bp && !pre.bpGoo[card.shape] && pre.gs[card.shape] !== 'domesticated';
  if (outbreak) bump('Woutbreak');
  chk('H1i-brote-de-Goo-si-un-Cyborg-saca-menos-que-su-Estres', !!(bp && bp.goo) === (pre.bpGoo[card.shape] || (outbreak && canOut)), `ob${outbreak} can${canOut}`);
  chk('H1i-nunca-hay-dos-fichas-de-Goo-de-la-misma-forma', SH.every(x => g.goos.filter(y => y.shape === x).length <= 1) && SH.every(x => !!(g.ship.bps.find(b => b.shape === x) || {}).goo === (g.goos.filter(y => y.shape === x).length === 1) || !g.ship.bps.find(b => b.shape === x)), '');
  for (const i of ws) {
    const six = wk[i].cyb && used[i] === 6; const assim = newPh === i; const cyb = wk[i].cyb ? g.cyborgs[wk[i].cid] : null;
    if (!wk[i].cyb) { chk('H1h-un-Avatar-nunca-sufre-Estres-ni-muere', g.mats[i].stress === pre.st[i] && true, `${i}`); continue; }
    if (assim) continue;
    const wantDead = six && !!card.risky && !pre.ed2; const wantStress = six && !wantDead;
    chk('H1h-un-6-de-Cyborg:-1-Estres-o-muerte-si-Riesgo-(salvo-ISED02)', (cyb.loc === 'dead') === wantDead && g.mats[i].stress === pre.st[i] + (wantStress ? 1 : 0), `${i} d${used[i]} risky${card.risky} ed2${pre.ed2} loc${cyb.loc} st${pre.st[i]}->${g.mats[i].stress}`);
    if (six) bump(wantDead ? 'Wdeath' : 'Wstress');
  }
  chk('H1-no-cambia-el-Estres-de-quien-no-tiro', IDS.filter(i => ws.indexOf(i) < 0 && g.mats[i].stress !== pre.st[i]).length === 0, '');
}
// ---------- tabla exhaustiva por dado ----------
for (const fund of ['isotope', 'ubermensch']) for (let d = 1; d <= 6; d++) for (const aug of [false, true]) { const g = newG(3); g.ship.funding = fund; const r = g.workcellDie(d, aug); chk('H1c-tabla-' + fund + '-d' + d + (aug ? '-aum' : ''), r.ok === okDie(fund, d, aug) && r.crit === (d === 6), JSON.stringify(r)); }
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle82: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
