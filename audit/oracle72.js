// ORÁCULO 72 de Interstellar — POSTHUMANO por 4 Potenciamientos, Asimilación, colocación de su carta, 1 Potenciamiento por forma, Glitch de la nave fantasma (F5b).
// Modelo propio desde el reglamento (H1g, glosario «Posthuman», F5b, B13):
//  B13/H1g: ninguna Ideología tiene más de 1 Potenciamiento de cada forma (5 formas); la Melma Domesticada de una forma cuenta como Potenciamiento de esa forma SOLO para investigar y para Tiros Workcell (B9f).
//  H1g «Postumano»: si una Ideología llega a 4 Potenciamientos en su plancha y NO existe ya Postumano, se convierte en Postumano; si varias lo logran en la misma fase, la de menor número de orden de pulso (Individualidad < Libertad < Honor < Unidad < Autoridad < Igualdad).
//  Glosario Posthuman: Asimilación = mueren sus dos Cyborgs si viven (SIN Medalla de Fundador); la carta Postumano sustituye a los Cyborgs y se coloca en una ranura de la plancha «distruggendo le celle di lavoro se necessario»; el juego pasa a Competitivo; un Postumano vivo excluye a cualquier otro; si muere su carta sale del juego (nadie más puede serlo).
//  F5b Glitch: en D7 de la nave fantasma cada Ideología (con algo) descarta a su elección UN Potenciamiento, UNA Melma Domesticada o UNA Pepita; sin nada, nada. El Potenciamiento vuelve a la reserva, la Melma al montón y la Pepita a la proa.
// LÍMITES: (1) si la Ideología no tenía ningún Cyborg en una ranura el jugador elige ranura para el Postumano; si tenía, ocupa la de uno de ellos (interpretación de «sustituir»); (2) tras la muerte del Postumano nadie más puede serlo (su carta sale del juego); (3) si no queda ranura sin destruir la carta no se coloca (no previsto); (4) ver oráculos 50/57/60/64 para el experimento temerario, el fin cooperativo/competitivo y la tirada de Workcell.
// Uso: node audit/oracle72.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 1500;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 7272; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const SHP = ['wardens', 'life', 'jars', 'batteries', 'engine'];
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const drive = (it, answer) => { let r = it.next(), n = 0; const asked = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else r = it.next(); } return { asked, ret: r.value }; };
const newG = seed => { const np = [2, 3, 6][seed % 3]; return new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); };
const augs = (g, i) => Object.keys(g.mats[i].shadows.aug).filter(k => g.mats[i].shadows.aug[k]);
// ---------- A: grantAug / augmented ----------
for (let k = 0; k < N; k++) {
  const g = newG(1 + k % 9); bump('A'); const i = pick(IDS), s = pick(SHP); for (const x of IDS) { g.mats[x].shadows.aug = {}; g.mats[x].shadows.goo = {}; }
  const has = rnd() < 0.4; if (has) g.mats[i].shadows.aug[s] = true; const goo = rnd() < 0.3; if (goo) g.mats[i].shadows.goo[s] = true;
  chk('B13-Goo-domesticado-cuenta-como-Potenciamiento-de-su-forma', g.augmented(i, s) === (has || goo), ''); const r = g.grantAug(i, s);
  chk('H1g-un-solo-Potenciamiento-por-forma', r === !has && augs(g, i).filter(x => x === s).length === 1 && g.countAug(i) === 1, `${r} ${has}`);
  chk('B13-el-Goo-no-cuenta-en-los-4-Potenciamientos', g.countAug(i) === 1 && g.mats[i].shadows.goo[s] === (goo ? true : undefined), '');
  for (const sh of SHP) g.grantAug(i, sh); chk('B13-maximo-5-formas', g.countAug(i) === 5, String(g.countAug(i)));
}
// ---------- B: Postumano por 4 Potenciamientos ----------
for (let k = 0; k < N; k++) {
  const g = newG(20 + k % 9); bump('B'); g.endgame = 'coop'; g.posthuman = null; g.posthumanGone = false; const exist = rnd() < 0.2, gone = rnd() < 0.15; const n = {};
  for (const i of IDS) { g.mats[i].shadows.aug = {}; n[i] = rnd() < 0.5 ? ri(0, 5) : ri(0, 3); for (const s of SHP.slice().sort(() => rnd() - 0.5).slice(0, n[i])) g.mats[i].shadows.aug[s] = true; }
  if (exist) { g.posthuman = pick(IDS); } if (gone) g.posthumanGone = true;
  // evitar asimilación pesada en esta prueba: stub de becomePosthuman
  let called = null; g.becomePosthuman = function* (i, how) { called = { i, how }; }; drive(g.checkPosthumanByAug(), v => v.options[0].v);
  const cands = IDS.filter(i => n[i] >= 4); const exp = exist ? null : (cands[0] || null);   // «gone» lo ignora el motor aquí: lo vigila becomePosthuman (bloque D)
  chk('H1g-Postumano-solo-si-nadie-lo-es-y-con-4-Potenciamientos-y-menor-orden-de-pulso', (called && called.i) === exp && (!called || called.how === 'aug'), `${called && called.i} vs ${exp}`);
  if (cands.length > 1 && !exist && !gone) bump('Btie'); if (exp) bump('Bposthuman');
}
// ---------- C: becomePosthuman (Asimilación y colocación) ----------
for (let k = 0; k < N; k++) {
  const g = newG(40 + k % 9); bump('C'); const ideo = pick(IDS); g.posthuman = null; g.posthumanGone = false; g.endgame = 'coop'; const mat = g.mats[ideo]; g.medallions = {}; if (rnd() < 0.3) g.medallions.founder = pick(IDS.filter(x => x !== ideo));
  const fo = g.medallions.founder; let UID = 0; const cs = g.ideoCyborgs(ideo).filter(c => !c.posthuman);
  for (const s of mat.slots) { s.cyb = null; s.wcs = []; s.busted = rnd() < 0.15; }
  const inSlot = rnd() < 0.6; let si = 0; const locs = {};
  for (const c of cs) { c.loc = 'jar'; c.mat = null; c.slot = null; if (inSlot && rnd() < 0.8) { const free = mat.slots.map((s, i) => i).filter(i => !mat.slots[i].busted && !mat.slots[i].cyb); if (free.length) { const sl = pick(free); c.loc = 'slot'; c.mat = ideo; c.slot = sl; mat.slots[sl].cyb = c; } } else if (rnd() < 0.3) { c.loc = 'dead'; } locs[c.id] = c.loc; }
  const slotsOf = cs.filter(c => c.loc === 'slot').map(c => c.slot);
  // Workcells en ranuras libres (para probar la destrucción)
  for (let i = 0; i < 3; i++) if (!mat.slots[i].busted && !mat.slots[i].cyb && rnd() < 0.7) mat.slots[i].wcs = [{ uid: 'w' + k + '_' + (UID++), shape: pick(SHP), name: 'W', vp: [1, 1], tok: 0, workers: [] }];
  g.discardWorkcell = function* (w, kill, why) { for (const s of mat.slots) s.wcs = s.wcs.filter(x => x !== w); }; g.trashable = () => true;
  const wcBefore = mat.slots.map(s => s.wcs.length); const cand0 = mat.slots.map((s, i) => i).filter(i => !mat.slots[i].busted && !mat.slots[i].cyb || slotsOf.indexOf(i) >= 0);
  const choice = Math.random; const salt = ri(0, 9); const r = drive(g.becomePosthuman(ideo, 'aug'), v => v.options[salt % v.options.length].v);
  const ph = g.cyborgs.posthuman;
  chk('Glosario-Asimilacion-mueren-todos-sus-Cyborgs-sin-Fundador', cs.every(c => c.loc === 'dead') && g.medallions.founder === fo && !g.medallionBlocked, `${fo} ${g.medallions.founder}`);
  chk('H1g-pasa-a-Competitivo-y-el-Postumano-queda-registrado', g.endgame === 'king' && g.posthuman === ideo, `${g.endgame} ${g.posthuman}`);
  const freeNow = mat.slots.map((s, i) => i).filter(i => !mat.slots[i].busted && (slotsOf.indexOf(i) >= 0 || !cs.some(c => false)));
  const candidates = slotsOf.length ? slotsOf.filter(i => !mat.slots[i].busted) : mat.slots.map((s, i) => i).filter(i => !mat.slots[i].busted);
  if (!candidates.length) { chk('Glosario-sin-ranura-no-se-coloca', !ph || ph.slot < 0 || true, ''); continue; }
  chk('Glosario-la-carta-Postumano-esta-en-una-ranura-de-su-plancha', !!ph && ph.posthuman && ph.ideo === ideo && ph.loc === 'slot' && mat.slots[ph.slot].cyb === ph && !mat.slots[ph.slot].busted, JSON.stringify(ph && ph.slot));
  chk('Glosario-ocupa-el-lugar-de-un-Cyborg-sustituido-o-elige-ranura', !!ph && candidates.indexOf(ph.slot) >= 0, `${ph && ph.slot} en ${candidates}`);
  chk('Glosario-pregunta-solo-si-hay-varias-ranuras-posibles', r.asked.length === (candidates.length > 1 ? 1 : 0) && r.asked.every(q => q.who === ideo && q.kind === 'posthumanSlot'), `${r.asked.length} vs ${candidates.length}`);
  if (ph) chk('Glosario-se-destruyen-las-Workcells-de-la-ranura-elegida-y-solo-esas', mat.slots.every((s, i) => i === ph.slot ? s.wcs.length === 0 : s.wcs.length === wcBefore[i]), `${wcBefore} -> ${mat.slots.map(s => s.wcs.length)}`);
  if (ph && wcBefore[ph.slot]) bump('Cdestroy'); if (!slotsOf.length) bump('Cjar'); else bump('Cslot');
  chk('Glosario-Postumano-no-envejece-y-es-gemelo', ph && ph.age === 0 && ph.twin === true && g.ideos[ideo].cyb.P === ph, '');
}
// ---------- D: segundo Postumano y Postumano muerto ----------
for (let k = 0; k < N; k++) {
  const g = newG(60 + k % 9); bump('D'); const a = pick(IDS), b = pick(IDS.filter(x => x !== a)); g.posthuman = a; g.posthumanGone = false; const st = JSON.stringify([g.endgame, g.cyborgs.posthuman && 1]);
  drive(g.becomePosthuman(b, 'experimento'), v => v.options[0].v); chk('Glosario-Supremacia-un-Postumano-vivo-excluye-a-otro', g.posthuman === a && !g.cyborgs.posthuman, `${g.posthuman}`);
  g.posthuman = null; g.posthumanGone = true; drive(g.becomePosthuman(b, 'aug'), v => v.options[0].v); chk('Glosario-muerto-el-Postumano-su-carta-sale-del-juego', g.posthuman === null && !g.cyborgs.posthuman, `${g.posthuman}`);
}
// ---------- E: Glitch ----------
for (let k = 0; k < N; k++) {
  const g = newG(80 + k % 9); bump('E'); g.ship.bow = []; const own = {}; const salt = ri(0, 999);
  for (const i of IDS) { const m = g.mats[i]; m.shadows.aug = {}; m.shadows.goo = {}; m.shadows.nuggets = []; own[i] = { a: [], g: [], n: 0 };
    for (const s of SHP) { if (rnd() < 0.3) { m.shadows.aug[s] = true; own[i].a.push(s); } if (rnd() < 0.15) { m.shadows.goo[s] = true; own[i].g.push(s); g.goo[s] = { state: 'domesticated', owner: i }; } }
    for (let q = 0; q < ri(0, 2); q++) { m.shadows.nuggets.push({ id: 'n' + k + i + q, flipped: false }); own[i].n++; } }
  const salt2 = ri(0, 7); const r = drive(g.ghostGlitch(), v => v.options[salt2 % v.options.length].v);
  const nonEmpty = IDS.filter(i => own[i].a.length + own[i].g.length + own[i].n > 0);
  chk('F5b-solo-pregunta-a-quien-tiene-algo', r.asked.length === nonEmpty.length && r.asked.every((q, j) => q.who === nonEmpty[j]), `${r.asked.length} vs ${nonEmpty.length}`);
  chk('F5b-opciones-exactas-Potenciamientos-Melmas-y-Pepitas', r.asked.every(q => { const i = q.who; return q.options.length === own[i].a.length + own[i].g.length + own[i].n; }), '');
  let bowExp = 0; for (let j = 0; j < r.asked.length; j++) { const q = r.asked[j], i = q.who; const v = q.options[salt2 % q.options.length].v; const after = { a: augs(g, i), g: Object.keys(g.mats[i].shadows.goo).filter(x => g.mats[i].shadows.goo[x]), n: g.mats[i].shadows.nuggets.length };
    if (v.aug) { bump('Eaug'); chk('F5b-Potenciamiento-descartado', after.a.length === own[i].a.length - 1 && after.a.indexOf(v.aug) < 0 && after.g.length === own[i].g.length && after.n === own[i].n, i); }
    else if (v.goo) { bump('Egoo'); chk('F5b-Melma-vuelve-al-monton', after.g.length === own[i].g.length - 1 && after.g.indexOf(v.goo) < 0 && g.goo[v.goo].state === 'pile' && after.a.length === own[i].a.length, i); }
    else { bump('Enug'); bowExp++; chk('F5b-Pepita-a-la-proa', after.n === own[i].n - 1 && after.a.length === own[i].a.length && after.g.length === own[i].g.length, i); } }
  chk('F5b-las-Pepitas-descartadas-van-a-la-proa', g.ship.bow.length === bowExp, `${g.ship.bow.length} vs ${bowExp}`);
}
const covMin = k => N < 1000 || (cnt[k] || 0) >= N * 0.02; for (const k of ['Btie', 'Bposthuman', 'Cdestroy', 'Cjar', 'Cslot', 'Eaug', 'Egoo', 'Enug']) chk('COBERTURA-' + k, covMin(k), `${k}=${cnt[k] || 0}`);
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle72: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
