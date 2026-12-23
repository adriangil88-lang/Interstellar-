// ORÁCULO 52 de Interstellar — PEPITAS / NUGGETS (B10, C4, D5e, E3, E6, E2a prospección, F1 Seguridad del Estado). Modelo propio escrito desde el reglamento.
//  C4: 3 de 4 Pepitas (2X+2O) boca abajo en el Cosmos; Realidad = mayoría (2 contra 1).  B10b/E3a: erosión por LIC/rayo: el elemento de proa se pierde y se sustituye por UNA Pepita del Cosmos (si hay) que va a la proa; máx. 3.
//  E6: un Experimento Temerario con éxito voltea PERMANENTEMENTE todas las Pepitas fuera del Cosmos (no las del Cosmos); empate X/O sin Posthumano => resultados ignorados + Posthumano; si no, manda la mayoría.
//  Invariantes: total 3 siempre; una Pepita sale del Cosmos y nunca vuelve; una vez volteada no se des-voltea ni cambia de valor; los valores ocultos solo se revelan por anuncios privados (E2a, D5 Peep).
// Uso: node audit/oracle52.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 60;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 5252; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const all = g => g.cosmos.concat(g.ship.bow, ...IDS.map(i => g.mats[i].shadows.nuggets));
const drain = it => { let r = it.next(), n = 0; while (!r.done) { if (++n > 3000) throw new Error('bucle'); r = it.next(r.value && r.value.t === 'choose' ? r.value.options[0].v : undefined); } return r.value; };
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// A) preparación (C4)
for (let k = 0; k < N; k++) {
  const np = [1, 2, 3, 4, 6][k % 5]; const g = new IS.Game({ seed: 4000 + k * 31, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) });
  const xs = g.cosmos.filter(n => n.val === 'X').length, os = g.cosmos.filter(n => n.val === 'O').length;
  chk('C4-tres-Pepitas-en-el-Cosmos', g.cosmos.length === 3, String(g.cosmos.length));
  chk('C4-2-contra-1', (xs === 2 && os === 1) || (xs === 1 && os === 2), `${xs}X ${os}O`);
  chk('C4a-Realidad-es-la-mayoria', g.reality === (xs > os ? 'X' : 'O'), g.reality);
  chk('C4-boca-abajo', g.cosmos.every(n => !n.flipped), '');
  chk('C4-proa-y-playmats-vacios', g.ship.bow.length === 0 && IDS.every(i => g.mats[i].shadows.nuggets.length === 0), '');
  chk('C4-uids-distintos', new Set(g.cosmos.map(n => n.uid)).size === 3, '');
}
// B) invariantes durante partidas IA
const IDS6 = IDS; let games = 0, erosions = 0, maxBow = 0, flippedSeen = 0, privReveal = 0, taken = 0;
for (let k = 0; k < N; k++) {
  const np = [1, 2, 3, 4, 6][k % 5]; const o = { seed: 77 + k * 613, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }; if (k % 4 === 1) o.forward = true;
  const g = new IS.Game(o); g.maxDozyears = 200; const L = new IS.Learner({ eps: 0.2, rand: mk(o.seed) }); games++;
  const it = g.play(); let r = {}, q = 0; const born = {}; let prevCos = 3;
  all(g).forEach(n => born[n.uid] = { val: n.val, flipped: false, left: false }); const startVals = all(g).map(n => n.val).sort().join('');
  try {
    while (true) { let a; const v = r.value; if (v && v.t === 'choose') a = L.choose(g, v);
      r = it.next(a); if (r.done) break; q++; if (g.dozyear > 200 || q > 60000) break;
      const A = all(g); const x = r.value;
      chk('N-total-siempre-3', A.length === 3, `${A.length} D${g.dozyear}`);
      chk('N-uids-conservados', A.every(n => born[n.uid]) && new Set(A.map(n => n.uid)).size === 3, '');
      chk('N-cosmos-solo-decrece', g.cosmos.length <= prevCos, `${prevCos}->${g.cosmos.length}`); prevCos = g.cosmos.length;
      chk('N-ningun-duplicado-en-dos-sitios', new Set(g.cosmos.concat(g.ship.bow, ...IDS.map(i => g.mats[i].shadows.nuggets)).map(n => n.uid)).size === 3, '');
      chk('N-Cosmos-boca-abajo', g.cosmos.every(n => !n.flipped), '');
      for (const n of A) { const b = born[n.uid]; chk('N-valor-inmutable', n.val === b.val, `${b.val}->${n.val}`); chk('E6-volteo-permanente', !(b.flipped && !n.flipped), n.uid); if (n.flipped) { if (!b.flipped) flippedSeen++; b.flipped = true; }
        if (g.cosmos.indexOf(n) < 0) b.left = true; else chk('N-no-vuelve-al-Cosmos', !b.left, n.uid); }
      chk('N-valores-multiconjunto', A.map(n => n.val).sort().join('') === startVals, '');
      chk('E3-proa-max-3', g.ship.bow.length <= 3, ''); maxBow = Math.max(maxBow, g.ship.bow.length);
      if (x.t === 'announce' && /Erosión \(/.test(x.text)) erosions++;
      if (x.t === 'announce' && /(?:Nugget|Pepita)[^.]*:\s*[XO]\b/.test(x.text)) { privReveal++; chk('E2a-valor-oculto-solo-en-anuncio-privado', !!(x.meta && x.meta.private), x.text + JSON.stringify(x) + ' cmd=' + g.commander); }
    } } catch (e) { chk('X-sin-excepcion', false, (e.stack || '').split('\n').slice(0, 3).join('|')); }
  if (g.foolSuccess) chk('E6-max-3-experimentos-con-exito', g.foolSuccess <= 3, String(g.foolSuccess));
}
// C) erosión dirigida (E3a / E4)
function atGame(seed, fn) { const g = new IS.Game({ seed, players: 3, ai: [0, 1, 2] }); g.maxDozyears = 60; const L = new IS.Learner({ eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 2 && g.ship.bps.length >= 2) && q++ < 20000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } fn(g); return g; }
let dir = 0;
for (let k = 0; k < N; k++) {
  const g = atGame(900 + k * 17, g => {
    // reparto aleatorio de las 3 Pepitas
    const A = all(g); g.cosmos = []; g.ship.bow = []; IDS.forEach(i => g.mats[i].shadows.nuggets = []);
    A.forEach(n => { const w = ri(0, 2); if (w === 0) g.cosmos.push(n); else if (w === 1) g.ship.bow.push(n); else g.mats[pick(IDS)].shadows.nuggets.push(n); });
    A.forEach(n => n.flipped = rnd() < 0.3 && g.cosmos.indexOf(n) < 0);
    const before = { cos: g.cosmos.length, bow: g.ship.bow.length, bps: g.ship.bps.length, sh: g.ship.shields.length, fm: g.foremost(), vals: A.map(n => n.val + n.flipped) .sort().join('') };
    const pre = A.map(n => n.uid).sort().join();
    try { drain(g.erode(1, 'LIC')); } catch (e) { chk('X-erode-sin-excepcion', false, e.message); return; }
    dir++;
    const B = all(g);
    chk('E3a-total-conservado', B.length === 3 && B.map(n => n.uid).sort().join() === pre, '');
    chk('E3a-se-pierde-un-elemento-de-proa', (g.ship.bps.length + g.ship.shields.length) === before.bps + before.sh - 1, `${before.bps}+${before.sh} -> ${g.ship.bps.length}+${g.ship.shields.length}`);
    chk('E3a-Pepita-del-Cosmos-a-la-proa', g.cosmos.length === Math.max(0, before.cos - 1) && g.ship.bow.length === before.bow + (before.cos ? 1 : 0), `cos ${before.cos}->${g.cosmos.length} bow ${before.bow}->${g.ship.bow.length}`);
    chk('E3a-sin-cambio-de-volteo', A.map(n => n.val + n.flipped).sort().join('') === before.vals, '');
    chk('E3a-Pepita-nueva-sigue-boca-abajo', g.ship.bow.every(n => n.flipped === false || A.some(m => m === n && m.flipped)), '');
    // sin Cosmos: no aparece Pepita de la nada
  });
}
// D) Experimento Temerario dirigido (E6)
let fool = 0, ties = 0;
for (let k = 0; k < N * 2; k++) {
  atGame(1300 + k * 29, g => {
    const A = all(g); const chief = pick(IDS); g.cosmos = []; g.ship.bow = []; IDS.forEach(i => g.mats[i].shadows.nuggets = []);
    A.forEach(n => { n.flipped = false; const w = ri(0, 2); if (w === 0) g.cosmos.push(n); else if (w === 1) g.ship.bow.push(n); else g.mats[pick(IDS)].shadows.nuggets.push(n); });
    A.filter(n => g.cosmos.indexOf(n) < 0).forEach(n => { if (rnd() < 0.3) n.flipped = true; });
    const outside = A.filter(n => g.cosmos.indexOf(n) < 0); const inCos = A.filter(n => g.cosmos.indexOf(n) >= 0);
    if (!outside.length) return;
    if (rnd() < 0.3 && !g.posthuman) g.posthuman = pick(IDS.filter(i => i !== chief)); const hadPh = !!g.posthuman; const hadPhId = g.posthuman;
    const nx = outside.filter(n => n.val === 'X').length, no = outside.length - nx; const evs = [];
    const it = g.foolhardy({ id: 'ZZZ', t: 'prueba' }, chief); let r = it.next(), c = 0; while (!r.done && c++ < 500) { evs.push(r.value); r = it.next(r.value && r.value.t === 'choose' ? r.value.options[0].v : undefined); }
    fool++;
    chk('E6-voltea-todas-las-de-fuera', outside.every(n => n.flipped), '');
    chk('E6-no-toca-las-del-Cosmos', inCos.every(n => !n.flipped), '');
    chk('E6-medalla-Cientifico-Loco', g.medallions.madScientist === chief || !g.canAwardMedallion('madScientist', chief), JSON.stringify(g.medallions));
    const txt = evs.filter(e => e.t === 'announce').map(e => e.text).join(' | ');
    // tras voltear, la mayoría se cuenta sobre TODAS las Pepitas volteadas (las de fuera)
    const fx = A.filter(n => n.flipped && g.cosmos.indexOf(n) < 0); const fnx = fx.filter(n => n.val === 'X').length, fno = fx.length - fnx;
    if (fnx === fno && !hadPh) { ties++; chk('E6c-empate-sin-Posthumano-resultado-ignorado', /Empate/.test(txt) && !/Mayoría/.test(txt), txt); chk('E6c-el-Ingeniero-Jefe-es-Posthumano', g.posthuman === chief, String(g.posthuman)); }
    else if (fnx === fno && hadPh) { chk('E6c-empate-con-Posthumano-existente-no-crea-otro', /ya existe un Posthumano/.test(txt) && !/Mayoría/.test(txt) && g.posthuman === hadPhId, txt); }
    else if (fnx !== fno) chk('E6a/b-manda-la-mayoria', new RegExp('Mayoría ' + (fnx > fno ? 'X' : 'O')).test(txt) && !/Empate/.test(txt), `${fnx}X ${fno}O :: ${txt.slice(0, 200)}`);
    chk('E6-total-3', all(g).length === 3, '');
  });
}
// E) puertas de investigación/Taller (G1b, E6): sin Pepitas sin voltear fuera del Cosmos no se puede
let gates = 0;
for (let k = 0; k < N; k++) atGame(1700 + k * 41, g => {
  const A = all(g); g.cosmos = []; g.ship.bow = []; IDS.forEach(i => g.mats[i].shadows.nuggets = []); const cases = ri(0, 3);
  A.forEach((n, i) => { n.flipped = i < cases; if (rnd() < .5) g.ship.bow.push(n); else g.mats[pick(IDS)].shadows.nuggets.push(n); });
  const exp = A.filter(n => !n.flipped).length; gates++;
  chk('G1b-hay-Pepitas-sin-voltear-fuera', g.unflippedOutsideCosmos().length === exp, `${g.unflippedOutsideCosmos().length} vs ${exp}`);
  // E2a Prospección: solo con Pepitas en la proa (y batería suficiente: lado magro cuesta 0)
  const bow0 = g.ship.bow; for (const shape of ['guardian', 'shield']) { if (shape !== 'shield' && !g.bpOf(shape)) continue;
    g.ship.bow = []; chk('E2a-Prospeccion-imposible-con-proa-vacia', g.taskPossible(IDS[0], shape, 'prospect') === false, shape);
    if (bow0.length) { g.ship.bow = bow0; const bp = g.bpOf(shape); const need = g.taskCost('prospect', bp ? bp.fat : false); chk('E2a-Prospeccion-posible-con-Pepitas-en-proa', g.taskPossible(IDS[0], shape, 'prospect') === (need <= 0 || g.canDischarge(need)), shape); } }
  g.ship.bow = bow0;
  // E6/H1: tirada de Workcell de un experimento temerario sin Pepitas sin voltear fuera del Cosmos: no se tira
  const wc = IDS.map(i => g.wcsOnMat(i)).reduce((a, b) => a.concat(b), [])[0];
  if (wc) { const was = wc.nugget; wc.nugget = true; const fs = g.foolSuccess || 0, expectRoll = g.unflippedOutsideCosmos().length > 0; const own = IDS.find(i => g.wcsOnMat(i).includes(wc)); let evs = [];
    try { const it = g.workcellRoll({ uid: wc.uid, workers: [own] }); let r = it.next(), c = 0; while (!r.done && c++ < 500) { evs.push(r.value); r = it.next(r.value && r.value.t === 'choose' ? r.value.options[0].v : undefined); } } catch (e) { evs = [{ t: 'announce', text: 'EXC ' + e.message }]; }
    const blocked = evs.some(e => e.t === 'announce' && /no se puede tirar/.test(e.text)); chk('E6-sin-Pepitas-sin-voltear-no-hay-tirada', blocked === !expectRoll, `${expectRoll} ${blocked}`);
    if (!expectRoll) chk('E6-bloqueado-no-cuenta-experimento', (g.foolSuccess || 0) === fs && evs.every(e => e.t !== 'choose'), ''); wc.nugget = was; }
});
chk('cobertura-partidas', games >= 10 && erosions > 0, `${games} partidas ${erosions} erosiones`);
chk('cobertura-dirigidos', dir > 10 && fool > 10 && ties > 0, `erosión ${dir} experimentos ${fool} empates ${ties}`);
console.log(`oracle52: ${ok} ok, ${fails} fallos (${games} partidas, ${erosions} erosiones, ${flippedSeen} volteos, ${privReveal} revelaciones, erosiones dirigidas ${dir}, experimentos ${fool} (${ties} empates), puertas ${gates}, proa máx ${maxBow})`);
if (fails) process.exit(1);
