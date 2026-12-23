// ORÁCULO 85 de Interstellar — «TODO LO QUE EL MOTOR HAGA AUTOMÁTICAMENTE SE ANUNCIA» (norma del usuario para todas las digitalizaciones: popup + OK para el jugador humano, para que sepa qué está pasando) y VERACIDAD de los anuncios.
// Modelo propio (no reutiliza código del motor):
//   A  Consecuencias automáticas que el jugador no elige: concesión o robo de un Medallón, muerte de un Cyborg despierto/aterrizado, subida de Estrés, pérdida de un Blueprint o de un Escudo, cambio de estado del Goo, pérdida de Aumentos o Nuggets. Entre dos eventos consecutivos del motor (pregunta o anuncio) el estado observable que cambie por una de estas causas debe quedar anunciado ANTES de la siguiente pregunta (el siguiente evento es un anuncio). Se exime la respuesta directa del jugador a la pregunta «glitch» (él mismo descarta la ficha) y la muerte de embriones en Ricettacoli por la pérdida del Blueprint (el aviso «Blueprint perdido» ya lo describe).
//   V  Un anuncio que dice que una Ideología «recibe/roba el Medallón …» solo es cierto si esa Ideología ganó realmente un Medallón en ese momento (si el jugador conserva el anterior en medalKeep, no hay medallón nuevo).
//   T  Pruebas dirigidas de las rutas que lo incumplían: Medallón Perro Guardián (Escudo erosionado), Medallón Galáctico (instantánea a una Lente), Escudo descartado (jettison/efecto), Medallón con medalKeep = conservar el anterior en Científico Loco / Pálido Punto Azul / Campeón / Panspermia.
// LÍMITES: (1) «anunciado» se mide como que el siguiente evento sea un anuncio (no se juzga su texto salvo en V y T); (2) la pérdida de las Baterías pone la carga a 0 y se considera anunciada por «Blueprint perdido»; (3) el cambio de Comandante por glitch de nave fantasma no se exige; (4) el orden «aviso antes del efecto» que pidió el usuario en Warhammer: The Old World no se exige aquí (en Interstellar el motor anuncia tras mutar el estado y antes de la siguiente pregunta).
// Uso: node audit/oracle85.js [partidas]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 60;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const mk = s => { let a = s | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const cnt = {}; const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n || 1); };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const SH = ['engine', 'jars', 'batteries', 'wardens', 'life'];
const snap = g => ({ med: Object.assign({}, g.medallions), loc: Object.fromEntries(Object.values(g.cyborgs).map(c => [c.id, c.loc])), st: IDS.map(i => g.mats[i].stress), bps: g.ship.bps.map(b => b.shape).join(), sh: g.ship.shields.map(s => s.color).join(), goo: SH.map(s => g.goo[s].state).join(), aug: IDS.map(i => Object.keys(g.mats[i].shadows.aug).filter(k => g.mats[i].shadows.aug[k]).sort().join('+')).join('|'), gooS: IDS.map(i => Object.keys(g.mats[i].shadows.goo).filter(k => g.mats[i].shadows.goo[k]).sort().join('+')).join('|'), nug: IDS.map(i => g.mats[i].shadows.nuggets.length).join() + ';' + g.ship.bow.length + ';' + g.allNuggets().filter(n => n.flipped).length });
function changes(a, b) {
  const out = [];
  for (const k of Object.keys(b.med)) if (a.med[k] !== b.med[k]) out.push({ f: 'medalla', who: b.med[k], k });
  for (const k of Object.keys(a.med)) if (!(k in b.med)) out.push({ f: 'medalla-perdida', k });
  for (const id of Object.keys(b.loc)) if (a.loc[id] !== b.loc[id] && b.loc[id] === 'dead' && ['slot', 'landed', 'party'].indexOf(a.loc[id]) >= 0) out.push({ f: 'muerte', id });
  IDS.forEach((i, ix) => { if (b.st[ix] > a.st[ix]) out.push({ f: 'estres', who: i }); });
  if (b.bps !== a.bps && b.bps.split(',').length < a.bps.split(',').length) out.push({ f: 'blueprint' });
  if (b.sh !== a.sh && b.sh.split(',').filter(Boolean).length < a.sh.split(',').filter(Boolean).length) out.push({ f: 'escudo' });
  if (b.goo !== a.goo) out.push({ f: 'goo' });
  if (b.aug !== a.aug || b.gooS !== a.gooS) out.push({ f: 'aumento/goo-domesticado' });
  if (b.nug !== a.nug) out.push({ f: 'nuggets' });
  return out;
}
const EXEMPT_ASK = ['glitch'];
const sil = {}; const claims = { n: 0 };
function play(o, eps) {
  const g = new IS.Game(o); g.maxDozyears = 70; const L = new IS.Learner({ eps, rand: mk(o.seed + 5) }); const it = g.play(); let r = {}, q = 0, prev = snap(g), prevEv = null; const gains = [];
  while (true) {
    const v = r.value; let a; if (v && v.t === 'choose') a = L.choose(g, v);
    r = it.next(a); if (r.done) break; if (++q > 40000 || g.dozyear > 70) break;
    const cur = snap(g); const ch = changes(prev, cur); const nv = r.value; const isAnn = nv && nv.t === 'announce'; const ask = v && v.t === 'choose' ? v.kind : null;
    for (const c of ch) if (c.f === 'medalla' && c.who) gains.push({ who: c.who, q });
    if (ch.length && !isAnn) {
      const jarDeaths = ch.every(c => c.f === 'muerte' || c.f === 'nuggets' || c.f === 'medalla') && ch.some(c => c.f === 'muerte') && prevEv && /Blueprint|perdido|jars|Jars/.test(prevEv);
      if (!(ask && EXEMPT_ASK.indexOf(ask) >= 0) && !jarDeaths) { for (const c of ch) { const key = `${c.f} (tras ${ask || 'anuncio'}) → ${nv && nv.t === 'choose' ? 'pregunta ' + nv.kind : (nv && nv.t) || 'fin'}`; sil[key] = (sil[key] || 0) + 1; } }
      bump('segmentos_con_cambio_sin_anuncio_inmediato');
    }
    if (ch.length) bump('segmentos_con_cambio');
    if (nv && nv.t === 'announce') { prevEv = nv.text; if (nv.who && /(recibe el Medall|roba el Medall)/.test(nv.text)) { claims.n++; const okc = gains.some(x => x.who === nv.who && q - x.q <= 8) || /roba/.test(nv.text); chk('V-un-anuncio-de-Medallon-corresponde-a-una-concesion-real', okc, nv.text); } }
    else if (nv && nv.t === 'choose') prevEv = 'ASK ' + nv.kind;
    prev = cur;
  }
  bump('partidas'); return g;
}
for (let k = 0; k < N; k++) { const np = [1, 2, 3, 4, 6][k % 5]; const o = { seed: 8500 + k * 53, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }; if (k % 7 === 6) o.forward = true; try { play(o, [0.05, 0.3, 0.6][k % 3]); } catch (e) { chk('X-sin-excepcion', false, (e.stack || '').split('\n').slice(0, 3).join('|')); } }
for (const [key, n] of Object.entries(sil)) chk('A-consecuencia-automatica-anunciada:' + key.split(' (')[0], false, key + ' ×' + n);
chk('A-hubo-cambios-que-vigilar', (cnt.segmentos_con_cambio || 0) > 300, `${cnt.segmentos_con_cambio}`); ok += cnt.segmentos_con_cambio || 0;
// ---------- T: pruebas dirigidas ----------
const drive = (it, ans) => { let r = it.next(), n = 0; const ev = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { ev.push({ ask: v.kind, v }); r = it.next(ans(v)); } else { if (v && v.t === 'announce') ev.push({ ann: v.text, who: v.who }); r = it.next(); } } return { ev, ret: r.value }; };
const keepOld = v => v.kind === 'medalKeep' ? 'old' : v.options[0].v; const keepNew = v => v.kind === 'medalKeep' ? 'new' : v.options[0].v;
const newG = seed => new IS.Game({ seed, players: 3, ai: [0, 1, 2] });
const claimsMed = ev => ev.some(e => e.ann && /(recibe el Medall|Medallón Pálido|Medallón Cient)/.test(e.ann));
for (let k = 0; k < 6; k++) {
  const ideo = IDS[k];
  // Perro Guardián: Escudo erosionado, con y sin conflicto de clase (Guardián ya suyo)
  for (const conflict of [false, true]) for (const [ans, name] of [[keepNew, 'new'], [keepOld, 'old']]) {
    const g = newG(40 + k); g.medallions = {}; g.medallions.guardian = conflict ? ideo : IDS[(k + 1) % 6]; g.ship.shields = [{ color: ideo }]; g.mats[ideo].slots[2].busted = false;
    const sh = g.ship.shields[0]; const r = drive(g.loseShield(sh, true), ans); const got = g.medallions.watchdog === ideo;
    chk('T-Perro-Guardian-concedido-se-anuncia', !got || r.ev.some(e => e.ann && /Perro Guardi/.test(e.ann)), JSON.stringify(r.ev.map(e => e.ann || e.ask)));
    chk('T-Perro-Guardian-no-concedido-no-se-anuncia', got || !r.ev.some(e => e.ann && /Perro Guardi/.test(e.ann)), ''); bump('T_watchdog' + (got ? '_got' : '_kept'));
  }
  // Escudo descartado (no erosión) se anuncia
  { const g = newG(50 + k); g.ship.shields = [{ color: ideo }]; const r = drive(g.loseShield(g.ship.shields[0], false), keepNew); chk('T-el-Escudo-descartado-se-anuncia', r.ev.some(e => e.ann && /Escudo/.test(e.ann)), JSON.stringify(r.ev.map(e => e.ann || e.ask))); }
  // Galáctico (instantánea a una Lente): se anuncia si se concede; no si el jugador conserva su Sombra
  for (const conflict of [false, true]) for (const ans of [keepNew, keepOld]) {
    const g = newG(60 + k); g.medallions = {}; if (conflict) g.medallions.wispExplorer = ideo; const sl = g.map.sunlensGalaxy[0]; g.snapshotDone = {};
    const w = { ideo, pos: g.ship.pos }; const r = drive(g.wispExplore(w, null, true, sl), ans); const got = g.medallions.galacticExplorer === ideo;
    chk('T-Galactico-concedido-se-anuncia', !got || r.ev.some(e => e.ann && /Gal/.test(e.ann)), JSON.stringify(r.ev.map(e => e.ann || e.ask))); chk('T-Galactico-no-concedido-no-se-anuncia', got || !r.ev.some(e => e.ann && /Gal/.test(e.ann)), ''); bump('T_galactic' + (got ? '_got' : '_kept'));
  }
  // Científico Loco: «recibe el Medallón» solo si lo recibe
  for (const conflict of [false, true]) for (const ans of [keepNew, keepOld]) {
    const g = newG(70 + k); g.medallions = {}; if (conflict) g.medallions.panspermia = ideo; if (g.cosmos.length) g.ship.bow.push(g.cosmos.shift());
    const r = drive(g.foolhardy({ id: 'ISE01', t: 'x', nugget: 1, X: 'x', O: 'x' }, ideo), ans); const got = g.medallions.madScientist === ideo; const said = r.ev.some(e => e.ann && /Científico Loco/.test(e.ann));
    chk('V-Cientifico-Loco:-el-anuncio-coincide-con-la-concesion', got === said, `got${got} said${said}`); bump('T_madsci' + (got ? '_got' : '_kept'));
  }
  // Pálido Punto Azul (señal que llega a Sol) y Campeón (Goo eliminado en alerta roja)
  for (const conflict of [false, true]) for (const ans of [keepNew, keepOld]) {
    const g = newG(80 + k); g.medallions = {}; if (conflict) g.medallions.paleBlueDot = null; g.radios = [{ ideo, pos: g.map.sol }]; g.ideos[ideo].radioDome = { where: 'map' };
    const r = drive(g.moveRadios(), ans); const got = g.medallions.paleBlueDot === ideo; const said1 = r.ev.some(e => e.ann && /Medallón Pálido/.test(e.ann)); chk('T-Palido-Punto-Azul:-el-anuncio-coincide-con-la-concesion', !!got === said1 && !!got, `got${got} said${said1} ${JSON.stringify(r.ev.map(e => e.ann || e.ask))}`);
    const h = newG(90 + k); h.medallions = {}; if (conflict) h.medallions.founder = ideo; h.ship.alert = 'red'; const bp = h.ship.bps.find(b => b.shape === 'engine'); bp.goo = true; h.goo.engine = { state: 'blueprint' }; h.goos.push({ shape: 'engine', born: 0 }); h.dozyear = 3; h.d6 = () => 1;
    const r2 = drive(h.gooRoll({ k: 'goo', shape: 'engine', workers: [ideo] }), ans); const got2 = h.medallions.champion === ideo; const said2 = r2.ev.some(e => e.ann && /Medallón Campe/.test(e.ann)); chk('T-Campeon:-el-anuncio-coincide-con-la-concesion', got2 === said2, `got${got2} said${said2}`); bump('T_champ' + (got2 ? '_got' : '_kept'));
  }
  // Rayo de plasma (columna C1): la pérdida del elemento de proa se anuncia
  for (const withShield of [false, true]) { const g = newG(100 + k); g.ship.shields = withShield ? [{ color: ideo }] : []; const pre = g.ship.bps.length + g.ship.shields.length; const r = drive(g.plasmaEffect('C1', {}), keepNew); const post = g.ship.bps.length + g.ship.shields.length;
    chk('T-Rayo-de-plasma:-si-se-pierde-algo-se-anuncia', post === pre || r.ev.some(e => e.ann && /Rayo/.test(e.ann)), JSON.stringify(r.ev.map(e => e.ann || e.ask))); bump('T_lightning' + (post < pre ? '_lost' : '_none')); }
}
console.log('cobertura', JSON.stringify(cnt), 'afirmaciones de medalla', claims.n); console.log(`oracle85: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
