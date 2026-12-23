// ORÁCULO 61 de Interstellar — G1 INVESTIGACIÓN (Cyborg en el Market), G2 BIBLIOTECARIO (Avatar) y D7f–h RESET DEL MARKET. Modelo propio escrito desde el reglamento.
//  G1: un Cyborg asignado a una carta Market la investiga: pasa al instante a un slot (no roto, sin Cyborg) con menos de 2 Workcells, en CUALQUIER plancia; puede eliminar (B6b) una Workcell sin fichas de SU Playmat (jugador propietario)
//      para hacer sitio. G1a: «da Ricercare» (Potenciamiento): la plancia de destino debe tener ese Potenciamiento. G1b: «da Ricercare o Tiro WorkCell» (Pepita): debe haber ≥1 Pepita sin voltear fuera del Cosmos.
//      G1c: la fila del Market cuesta Estrés (fila inferior 0, media 1, superior 2: imagen C3, p.11) en la plancia del Cyborg que investiga. Brokkr (Sabiduría) y Computronium (Avatar) investigan sin Estrés.
//      G1e: Workcell con icono TERRA → se coloca una cúpula de radio disponible (sin cúpula libre, nada). Agenda: solo el Comandante, con sus dados Cyborg, en cualquier slot; después es una Workcell.
//      No se ofrece una asignación que no pueda cumplirse (no hay destino).
//  G2: un Avatar en una carta Market la manda al FONDO del mazo de su columna (el Avatar vuelve al trapecio).
//  D7f–h: las cartas bajan (fila 0 = la más baja) para tapar huecos, se roba del TOPE del mazo en el hueco más bajo; sin mazo los huecos quedan arriba; una columna perdida no se toca.
// LÍMITES: (1) «Eris»/Hacker (reutilizar Avatares bibliotecarios) no se prueba aquí; (2) el estrés «según los números de los segnalini» es 0/1/2 por imagen (el texto no da los números);
//          (3) ni «Che» (mover una Workcell) ni la regla del Dropstone dependen de este bloque; (4) el reparto de Workcells entre jugadores se modela con el propietario de la plancia (`controlledBy`); (4) Confucio bibliotecario (D7e) se cubre en el oráculo 59.
// Uso: node audit/oracle61.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 3000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 6161; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const SH = ['engine', 'batteries', 'jars', 'life', 'wardens'];
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };
function mkGame(seed, np) { const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; const L = new IS.Learner({ eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 2 && !g.over) && q++ < 30000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } return g; }
const run = (it, answer) => { let r = it.next(), n = 0; const asked = [], said = []; while (!r.done) { if (++n > 2000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else { if (v && v.t === 'announce') said.push(v); r = it.next(); } } return { asked, said }; };
const games = []; for (let k = 0; k < 8; k++) { const g = mkGame(15000 + k * 37, [2, 3, 6, 4][k % 4]); if (g) games.push(g); }
let uid = 1; const mkCard = (shape, extra) => Object.assign({ uid: 'T' + (uid++), t: 'Carta' + uid, shape, req: rnd() < 0.3 ? pick(SH) : null, nugget: rnd() < 0.2, earthware: rnd() < 0.25, tokens: [], radio: null }, extra || {});
const cnt = {};
function build(g, tight) {
  g.over = null; g.assign = {}; g.researchedThisDozyear = 0; g.lostShapes = {};
  for (const sh of SH) { g.market[sh] = [0, 1, 2].map(() => rnd() < 0.2 ? null : mkCard(sh)); g.decks[sh] = Array.from({ length: ri(0, 4) }, () => mkCard(sh)); }
  for (const id of IDS) { const m = g.mats[id]; m.stress = ri(0, 3); for (const sh of SH) m.shadows.aug[sh] = rnd() < 0.5; g.ideos[id].radioDome = { where: rnd() < 0.55 ? 'jar' : pick(['map', 'card', 'lost']) };
    m.slots.forEach(s => { s.busted = rnd() < 0.1; s.cyb = rnd() < 0.12 ? 'x' : null; s.wcs = s.cyb ? [] : Array.from({ length: ri(0, 2) }, () => { const w = mkCard(pick(SH), { req: null, nugget: false }); w.loc = 'mat'; if (rnd() < 0.2) w.tokens = [1]; if (rnd() < 0.1) w.radio = 'x'; return w; }); });
    m.slots.forEach((s, i) => s.wcs.forEach(w => { w.mat = id; w.slot = i; })); }
  if (tight) for (const id of IDS) g.mats[id].slots.forEach((s, i) => { if (rnd() < 0.8) { s.busted = false; s.cyb = null; s.wcs = [mkCard('engine', { req: null, nugget: false, tokens: [1], loc: 'mat', mat: id, slot: i }), mkCard('engine', { req: null, nugget: false, radio: 'x', loc: 'mat', mat: id, slot: i })]; } else if (rnd() < 0.5) { s.busted = true; s.wcs = []; } else { s.cyb = 'x'; s.wcs = []; } });
  const nug = rnd() < 0.7; g.unflippedOutsideCosmos = () => nug ? [1] : []; const comp = rnd() < 0.4; g.computronium = () => comp;
  g.commander = pick(IDS); g.commanderCyb = 'cmd'; g.commanderAgenda = rnd() < 0.6 ? mkCard('engine', { sub: 'AGENDA', req: rnd() < 0.3 ? pick(SH) : null, nugget: false }) : null;
  const brok = rnd() < 0.3; g.wisdomActive = id => id === 'brokkr' && brok; return { nug, comp, brok };
}
const seatOf = (g, i) => g.mats[i].controlledBy;
function modelDests(g, ideo, card) { const out = [];
  for (const id of IDS) { if (card.req && !g.mats[id].shadows.aug[card.req]) continue; const own = seatOf(g, id) === seatOf(g, ideo);
    g.mats[id].slots.forEach((s, i) => { if (s.busted || s.cyb) return; if (s.wcs.length < 2) out.push(`${id}/${i}`); else if (own) for (const t of s.wcs) if (!t.radio && !(t.tokens && t.tokens.length)) out.push(`${id}/${i}/${t.uid}`); }); }
  return out.sort(); }
const keyOf = v => v.mat + '/' + v.slot + (v.trash ? '/' + v.trash : '');
// ---------- A: opciones de asignación (G1a, G1b, agenda, G2) ----------
for (let k = 0; k < N; k++) {
  const g = pick(games), st = build(g, rnd() < 0.2); const ideo = pick(IDS); const cyb = rnd() < 0.5; const isCmdCyb = rnd() < 0.5;
  const W = cyb ? { kind: 'cyborg', cyb: { id: ideo === g.commander && isCmdCyb ? 'cmd' : 'other', newborn: false } } : { kind: 'avatar' }; g.workerOf = () => W;
  let opts; try { opts = g.d1Options(ideo).filter(o => ['market', 'library', 'agenda'].indexOf(o.v.k) >= 0); } catch (e) { chk('X-A-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } cnt.A = (cnt.A || 0) + 1;
  const got = opts.map(o => `${o.v.k}${o.v.avatar ? '+av' : ''}:${o.v.shape || ''}:${o.v.row ?? ''}`).sort(); const exp = [];
  for (let sh of SH) g.market[sh].forEach((c, row) => { if (!c) return; const nOk = !(c.nugget && !st.nug), pOk = modelDests(g, ideo, c).length > 0;
    if (cyb) { if (nOk && pOk) exp.push(`market:${sh}:${row}`); } else { exp.push(`library:${sh}:${row}`); if (st.comp && nOk && pOk) exp.push(`market+av:${sh}:${row}`); } });
  if (cyb && ideo === g.commander && W.cyb.id === 'cmd' && g.commanderAgenda && modelDests(g, ideo, g.commanderAgenda).length) exp.push('agenda::');
  exp.sort(); if (exp.some(e => e.startsWith('agenda'))) cnt.agenda = (cnt.agenda || 0) + 1; if (cyb && g.commanderAgenda && ideo === g.commander && !(W.cyb.id === 'cmd')) cnt.agendaOther = (cnt.agendaOther || 0) + 1;
  chk('G1/G2-opciones-de-asignacion-al-Market', JSON.stringify(got) === JSON.stringify(exp), `${cyb ? 'cyborg' : 'avatar'} ${JSON.stringify(got)} vs ${JSON.stringify(exp)}`);
  for (const sh of SH) g.market[sh].forEach((c, row) => { if (!c || !cyb) return; if (c.nugget && !st.nug) chk('G1b-sin-Pepita-no-se-investiga', !got.includes(`market:${sh}:${row}`), ''); });
}
// ---------- B: aplicar la investigación (destino, descarte, Estrés, cúpula) ----------
for (let k = 0; k < N; k++) {
  const g = pick(games), st = build(g); const ideo = pick(IDS); const agenda = rnd() < 0.2 && g.commanderAgenda; const avatarComp = !agenda && rnd() < 0.25; const brokkr = !agenda && !avatarComp && st.brok && rnd() < 0.7;
  const cards = []; for (const sh of SH) g.market[sh].forEach((c, row) => { if (c) cards.push({ sh, row, c }); }); if (!cards.length && !agenda) continue;
  const salt = ri(0, 999); const sel = pick(cards.length ? cards : [null]); const card = agenda ? g.commanderAgenda : sel.c;
  const W = brokkr ? { kind: 'cyborg', cyb: { id: 'brokkr' } } : avatarComp ? { kind: 'avatar' } : { kind: 'cyborg', cyb: { id: 'cmd' } };
  const exp = modelDests(g, ideo, card); if (!exp.length) continue; const freeD = IDS.filter(i => g.ideos[i].radioDome.where === 'jar');
  const trashedCard = (() => { const c = exp[hash('d' + salt) % exp.length].split('/'); return c[2] ? g.mats[c[0]].slots[+c[1]].wcs.find(w => w.uid === c[2]) : null; })(); const dkBefore = trashedCard ? g.decks[trashedCard.shape].length : 0;
  const before = Object.fromEntries(IDS.map(i => [i, g.mats[i].stress])); const stub = g.workerOf; let asked, said;
  const answer = v => { if (v.kind === 'researchDest') { const ks = v.options.map(o => keyOf(o.v)).sort(); return v.options.find(o => keyOf(o.v) === ks[hash('d' + salt) % ks.length]).v; } if (v.kind === 'dome') { const vs = v.options.map(o => o.v).sort(); return vs[hash('c' + salt) % vs.length]; } return v.options[0].v; };
  const a = agenda ? { k: 'agenda' } : { k: 'market', shape: sel.sh, row: sel.row, avatar: avatarComp || undefined };
  try { ({ asked, said } = run(g.applyAssignment(ideo, a, W), answer)); } catch (e) { chk('X-B-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } cnt.B = (cnt.B || 0) + 1;
  const ds = asked.filter(x => x.kind === 'researchDest'); const dq = asked.filter(x => x.kind === 'dome');
  chk('G1d-destinos-posibles-de-la-Workcell-investigada', ds.length === 1 && JSON.stringify(ds[0].options.map(o => keyOf(o.v)).sort()) === JSON.stringify(exp), JSON.stringify([ds.length && ds[0].options.map(o => keyOf(o.v)).sort(), exp]));
  if (!ds.length) continue; const ks = exp.slice(); const chosen = ks[hash('d' + salt) % ks.length].split('/'); const [cm, cs, ct] = chosen;
  const slot = g.mats[cm].slots[+cs]; chk('G1d-la-carta-queda-en-el-slot-elegido', slot.wcs.indexOf(card) >= 0 && slot.wcs.length <= 2, `${cm} ${cs}`);
  if (ct) { cnt.trash = (cnt.trash || 0) + 1; chk('B6b-la-Workcell-eliminada-sale-del-slot', slot.wcs.every(w => w.uid !== ct) && slot.wcs.length === 2, ct); chk('B6b-la-Workcell-eliminada-va-al-fondo-de-su-mazo', g.decks[trashedCard.shape].length === dkBefore + 1 && g.decks[trashedCard.shape][g.decks[trashedCard.shape].length - 1] === trashedCard, ct); }
  else chk('G1d-sin-eliminar-no-se-pierde-ninguna-Workcell', slot.wcs.length >= 1, '');
  const cost = (agenda ? 0 : (avatarComp || brokkr) ? 0 : sel.row); chk('G1c-Estres-creativo-segun-fila-en-la-plancia-del-que-investiga', IDS.every(i => g.mats[i].stress === before[i] + (i === ideo ? cost : 0)), `${ideo} fila ${agenda ? 'agenda' : sel.row} av ${avatarComp} brokkr ${brokkr}: ${JSON.stringify(IDS.map(i => g.mats[i].stress - before[i]))}`);
  if (!agenda) chk('G1-la-carta-sale-del-Market', g.market[sel.sh][sel.row] === null, ''); else chk('G1b-la-Agenda-sale-de-la-mano', g.commanderAgenda === null, '');
  chk('G1-asignacion-registrada', g.assign[ideo] && g.assign[ideo].k === 'researched', JSON.stringify(g.assign[ideo]));
  if (card.earthware) { if (freeD.length) { cnt.dome = (cnt.dome || 0) + 1; const want = freeD.slice().sort()[hash('c' + salt) % freeD.length]; chk('G1e-cupula-de-radio-elegida-entre-las-disponibles', dq.length === 1 && JSON.stringify(dq[0].options.map(o => o.v).sort()) === JSON.stringify(freeD.slice().sort()), JSON.stringify(dq.map(x => x.options.map(o => o.v)))); chk('G1e-la-cupula-queda-sobre-la-carta', card.radio === want && g.ideos[want].radioDome.where === 'card' && g.ideos[want].radioDome.uid === card.uid, `${card.radio} ${want}`); }
    else chk('G1e-sin-cupula-libre-no-se-pone', dq.length === 0 && !card.radio, ''); } else chk('G1e-sin-icono-Terra-no-hay-cupula', dq.length === 0 && !card.radio, '');
  g.workerOf = stub;
}
function cardShape(g, uid) { for (const sh of SH) if (g.decks[sh].some(c => c.uid === uid)) return sh; return null; }
// ---------- B2: Workcell elegida de un mazo / Sabiduría (placeResearched) ----------
for (let k = 0; k < N; k++) {
  const g = pick(games); const st = build(g, rnd() < 0.25); const ideo = pick(IDS); const sh = pick(SH); const card = mkCard(sh); const exp = modelDests(g, ideo, card); const dBefore = g.decks[sh].length; const salt = ri(0, 99);
  const freeD = IDS.filter(i => g.ideos[i].radioDome.where === 'jar'); const stB = IDS.map(i => g.mats[i].stress); let r;
  try { r = run(g.placeResearched(ideo, card), v => { if (v.kind === 'researchDest') { const ks = v.options.map(o => keyOf(o.v)).sort(); return v.options.find(o => keyOf(o.v) === ks[hash('e' + salt) % ks.length]).v; } if (v.kind === 'dome') { const vs = v.options.map(o => o.v).sort(); return vs[hash('f' + salt) % vs.length]; } return v.options[0].v; }); } catch (e) { chk('X-B2-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } cnt.B2 = (cnt.B2 || 0) + 1;
  if (!exp.length) { cnt.B2none = (cnt.B2none || 0) + 1; chk('G1d-sin-destino-la-carta-vuelve-al-fondo-de-su-mazo', r.asked.length === 0 && g.decks[sh].length === dBefore + 1 && g.decks[sh][g.decks[sh].length - 1] === card && !IDS.some(i => g.mats[i].slots.some(s => s.wcs.indexOf(card) >= 0)), ''); continue; }
  const ds = r.asked.filter(x => x.kind === 'researchDest'); chk('G1d-destinos-de-la-Workcell-elegida-del-mazo', ds.length === 1 && JSON.stringify(ds[0].options.map(o => keyOf(o.v)).sort()) === JSON.stringify(exp), '');
  const ch = exp[hash('e' + salt) % exp.length].split('/'); chk('G1d-colocada-en-el-destino-elegido', g.mats[ch[0]].slots[+ch[1]].wcs.indexOf(card) >= 0, '');
  chk('G1-la-colocacion-directa-no-cuesta-Estres', IDS.every((i, x) => g.mats[i].stress === stB[x]), '');
  if (card.earthware && freeD.length) { const want = freeD.slice().sort()[hash('f' + salt) % freeD.length]; chk('G1e-cupula-tambien-en-la-colocacion-directa', card.radio === want && g.ideos[want].radioDome.where === 'card', `${card.radio} ${want}`); } else chk('G1e-sin-Terra-o-sin-cupula-no-se-pone', !card.radio, '');
}
// ---------- C: Bibliotecario (G2) ----------
for (let k = 0; k < N; k++) {
  const g = pick(games); build(g); const ideo = pick(IDS); const cards = []; for (const sh of SH) g.market[sh].forEach((c, row) => { if (c) cards.push({ sh, row, c }); }); if (!cards.length) continue; const s = pick(cards);
  const dBefore = g.decks[s.sh].slice(); const stBefore = IDS.map(i => g.mats[i].stress); const others = SH.map(x => g.market[x].map(c => c && c.uid)); let r; try { r = run(g.applyAssignment(ideo, { k: 'library', shape: s.sh, row: s.row }, { kind: 'avatar' }), v => v.options[0].v); } catch (e) { chk('X-C-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } cnt.C = (cnt.C || 0) + 1;
  chk('G2-la-carta-va-al-fondo-de-su-mazo', JSON.stringify(g.decks[s.sh].map(c => c.uid)) === JSON.stringify(dBefore.concat([s.c]).map(c => c.uid)), '');
  chk('G2-deja-un-hueco-en-su-fila', g.market[s.sh][s.row] === null, '');
  chk('G2-sin-Estres-ni-otras-cartas-tocadas', IDS.every((i, x) => g.mats[i].stress === stBefore[x]) && JSON.stringify(SH.map((x, i) => g.market[x].map(c => c && c.uid))) === JSON.stringify(others.map((col, i) => col.map((u, j) => i === SH.indexOf(s.sh) && j === s.row ? null : u))), '');
  chk('G2-sin-pregunta-de-destino', r.asked.length === 0, '');
}
// ---------- D: Reset del Market D7f-h ----------
for (let k = 0; k < N; k++) {
  const g = pick(games); build(g); for (const sh of SH) if (rnd() < 0.1) g.lostShapes[sh] = true;
  const cols = {}, decks = {}; for (const sh of SH) { cols[sh] = g.market[sh].map(c => c && c.uid); decks[sh] = g.decks[sh].map(c => c.uid); }
  const exp = {}, expD = {}; for (const sh of SH) { if (g.lostShapes[sh]) { exp[sh] = cols[sh]; expD[sh] = decks[sh]; continue; } const cs = cols[sh].filter(Boolean), dk = decks[sh].slice(); while (cs.length < 3 && dk.length) cs.push(dk.shift()); while (cs.length < 3) cs.push(null); exp[sh] = cs; expD[sh] = dk; }
  g.resetMarket(); cnt.D = (cnt.D || 0) + 1; let gaps = 0;
  for (const sh of SH) { chk('D7f/g-el-Market-se-rellena-de-abajo-arriba-con-el-tope-del-mazo', JSON.stringify(g.market[sh].map(c => c && c.uid)) === JSON.stringify(exp[sh]), `${sh} ${JSON.stringify(cols[sh])}/${decks[sh].length} -> ${JSON.stringify(g.market[sh].map(c => c && c.uid))} vs ${JSON.stringify(exp[sh])}`);
    chk('D7g-el-mazo-pierde-las-cartas-robadas', JSON.stringify(g.decks[sh].map(c => c.uid)) === JSON.stringify(expD[sh]), sh); if (exp[sh].indexOf(null) >= 0 && !g.lostShapes[sh]) gaps++; }
  if (gaps) cnt.gaps = (cnt.gaps || 0) + 1;
}
// ---------- E: cableado real en partidas IA: D7 llama al reset y el Market queda compacto ----------
{ let calls = 0, bad = 0, dz = 0; for (let k = 0; k < Math.min(6, Math.max(2, N / 400 | 0)); k++) { const np = [1, 2, 3, 6][k % 4]; const g = new IS.Game({ seed: 9100 + k, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 8; const orig = g.resetMarket.bind(g);
    g.resetMarket = function () { orig(); calls++; for (const sh of SH) { if (g.lostShapes && g.lostShapes[sh]) continue; const col = g.market[sh]; for (let i = 0; i < 3; i++) if (col[i] === null && col.slice(i).some(Boolean)) bad++; if (g.decks[sh].length && col.indexOf(null) >= 0) bad++; } };
    const L = new IS.Learner({ eps: 0.3, rand: mk(5 + k) }); const it = g.play(); let r = it.next(), q = 0; while (!r.done && q++ < 60000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); } dz += g.dozyear; }
  chk('D7-el-motor-llama-al-reset-del-Market-en-cada-Fase-D7', calls >= 1 && calls <= dz, `${calls} llamadas, ${dz} dozyears`); chk('D7f/g-en-partida-real-el-Market-queda-compacto', bad === 0, `${bad}`); cnt.E = calls; }
chk('cobertura', N < 1000 || ((cnt.A || 0) > 500 && (cnt.B || 0) > 500 && (cnt.agenda || 0) > 20 && (cnt.agendaOther || 0) > 10 && (cnt.trash || 0) > 20 && (cnt.dome || 0) > 20 && (cnt.gaps || 0) > 100 && (cnt.B2none || 0) > 20 && (cnt.B2 || 0) > 500), JSON.stringify(cnt));
console.log(`oracle61: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
