// ORÁCULO 51 de Interstellar — MEDALLAS DEL ULTRALIGERO/WISP (I2) y EXISTENCIA DE PLANETAS (I5, I6). Modelo propio escrito desde el reglamento.
//  I2a Explorador: al revelar (instantánea) al menos una ficha NUEVA de un planeta que EXISTE.   I2b Galáctico: instantánea a una Lente con icono Galaxia (una sola vez por Lente).
//  I2c Detective: una de las 5 fichas con lupa de un planeta que existe: núcleo de diamante (sólo fénix), lluvia de hierro (sólo carbono), civilización Sirena (sólo lunas heladas), planeta habitado, monopolo magnético; regla de coppia I6a.
//  I5: Ricciolo d'oro existe si su ficha de aire no es «ninguna».  I6a: un Troglodita existe sólo si el icono de la ficha de agua coincide con su ProtoEstrella (nana bruna=carbono, nana blanca=fénix, gigante gaseoso=luna helada).
//  El Telescopio Hiperespectral («No concede Medallas») no concede ninguna medalla.
// Uso: node audit/oracle51.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 100;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 5151; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const D = IS.DATA; const names = Object.keys(D.systems);
const NEED = { icy: 'gas', carbon: 'brown', phoenix: 'white' };
const ICONS = [null, 'gas', 'brown', 'white']; const GLASS = [null, null, null, 'diamond', 'iron', 'siren', 'living', 'monopole'];
const randWater = () => ({ drops: ri(0, 2), icon: pick(ICONS), glass: pick(GLASS) });
const randAir = () => pick([{ kind: 'none' }, { kind: 'living' }, { kind: 'stuff', need: { goo: ri(0, 2), nug: ri(0, 3) } }]);
// modelo independiente
const exists = (world, water, air) => /^gold/.test(world[0]) ? (air && air.kind !== 'none') : (NEED[world[0]] === water.icon);
function expected(sys, waters, airs) {
  let explorer = false, detective = false;
  sys.slots.forEach((sl, i) => {
    const w = waters[i], air = sl.some(x => /^gold/.test(x[0])) ? airs[i] : null;
    if (sl.some(x => exists(x, w, air))) explorer = true;
    if (w.glass) {
      const has = t => sl.some(x => x[0] === t);
      const valid = w.glass === 'diamond' ? has('phoenix') && w.icon === 'white'
        : w.glass === 'iron' ? has('carbon') && w.icon === 'brown'
        : w.glass === 'siren' ? has('icy') && w.icon === 'gas'
        : w.glass === 'living' ? !!(air && air.kind === 'living')
        : w.glass === 'monopole' ? sl.some(x => NEED[x[0]] && NEED[x[0]] === w.icon) : false;
      if (valid) detective = true;
    }
  });
  return { explorer, detective };
}
function fresh(seed) { const g = new IS.Game({ seed, players: 2, ai: [0, 1] }); return g; }
let asked = 0, wantPick = 'detective';
const drain = it => { let r = it.next(), n = 0; while (!r.done) { if (++n > 2000) throw new Error('bucle'); if (r.value && r.value.t === 'choose') { if (r.value.kind === 'explorerMedal') { asked++; const o = r.value.options.find(x => x.v === wantPick) || r.value.options[0]; r = it.next(o.v); } else r = it.next(r.value.options[0].v); } else r = it.next(); } return r.value; };
let cases = 0, expl = 0, det = 0;
for (let k = 0; k < Math.max(60, N * 3); k++) {
  const nm = pick(names); const sys = D.systems[nm]; const g = fresh(5000 + k); const node = g.map.byName[nm]; if (node == null) continue;
  // fichas conocidas en orden de revelado: una de aire por Goldilocks (según su color) y una de agua por ranura
  const airs = [], waters = []; g.chitPiles.yellow = []; g.chitPiles.red = []; g.chitPiles.water = [];
  sys.slots.forEach((sl, i) => { const gl = sl.find(x => /^gold/.test(x[0])); const a = gl ? randAir() : null; airs.push(a); if (gl) (gl[0] === 'gold_y' ? g.chitPiles.yellow : g.chitPiles.red).push(a); const w = randWater(); waters.push(w); g.chitPiles.water.push(w); });
  const ex = expected(sys, waters, airs); const who = pick(IDS); g.medallions = {};
  // estado previo aleatorio: otra Ideología con una medalla de Explorador (se le puede robar), o la propia con la de Galáctico (Sombra ocupada)
  const prevOther = rnd() < 0.3 ? pick(['wispExplorer', 'detective']) : null; const otherI = pick(IDS.filter(i => i !== who)); if (prevOther) g.medallions[prevOther] = otherI;
  const ownGal = rnd() < 0.2; if (ownGal) g.medallions.galacticExplorer = who;
  wantPick = pick(['wispExplorer', 'detective']); const askedBefore = asked;
  const w = { ideo: who, pos: g.ship.pos };
  try { drain(g.wispExplore(w, node, false)); } catch (e) { chk('X-sin-excepcion', false, e.message); continue; }
  cases++; if (ex.explorer) expl++; if (ex.detective) det++;
  // modelo: candidatas -> las que caben en la única ficha de la Sombra de Explorador; si caben las dos el jugador elige
  const cand = [ex.explorer && 'wispExplorer', ex.detective && 'detective'].filter(Boolean).filter(() => !ownGal);
  const expPick = cand.length > 1 ? wantPick : cand[0];
  const gotE = g.medallions.wispExplorer === who, gotD = g.medallions.detective === who;
  chk('I2a/c-medalla-obtenida-es-la-esperada', (expPick === 'wispExplorer') === gotE && (expPick === 'detective') === gotD, `${nm} esperada ${expPick} obtuvo E=${gotE} D=${gotD} prev=${prevOther} galactica=${ownGal} ${JSON.stringify(waters)} ${JSON.stringify(airs)}`);
  chk('I2-la-Sombra-de-Explorador-admite-una-sola-ficha', ['wispExplorer', 'detective', 'galacticExplorer'].filter(k => g.medallions[k] === who).length <= 1, JSON.stringify(g.medallions));
  chk('I2-pregunta-solo-si-las-dos-caben', (asked - askedBefore) === (cand.length > 1 ? 1 : 0), `${asked - askedBefore} preguntas, candidatas ${cand}`);
  if (prevOther && expPick !== prevOther) chk('I2-quien-no-gana-conserva-su-medalla', g.medallions[prevOther] === otherI, JSON.stringify(g.medallions));
  if (expPick === prevOther) chk('I2-ultimo-roba-la-medalla', g.medallions[prevOther] === who, JSON.stringify(g.medallions));
  // una segunda instantánea al mismo sistema no revela nada nuevo: no concede (ni quita) medallas
  const other = pick(IDS.filter(i => i !== who)); const before = JSON.stringify(g.medallions); const asked1 = asked; drain(g.wispExplore({ ideo: other, pos: g.ship.pos }, node, false));
  chk('I2-repetir-instantantanea-no-concede-nada', JSON.stringify(g.medallions) === before, `${before} -> ${JSON.stringify(g.medallions)}`);
  // Telescopio Hiperespectral: «No concede Medallas»
  const g2 = fresh(6000 + k); g2.chitPiles.yellow = g.chitPiles.yellow.slice(); g2.chitPiles.red = g.chitPiles.red.slice(); g2.chitPiles.water = waters.slice(); g2.medallions = {}; g2.ship.pos = node;
  drain(g2.snapshotRange(0));
  chk('I2-Telescopio-Hiperespectral-no-concede-medallas', !g2.medallions.wispExplorer && !g2.medallions.detective, JSON.stringify(g2.medallions));
}
chk('I2-cobertura-casos-con-y-sin-Explorador', expl > 5 && cases - expl > 5, `${expl}/${cases}`);
chk('I2-cobertura-casos-con-y-sin-Detective', det > 3 && cases - det > 5, `${det}/${cases}`);
chk('I2-cobertura-eleccion-entre-medallas', asked > 0, String(asked));
// Galáctico: una vez por Lente con icono Galaxia
const gal = (fresh(7000)).map.sunlensGalaxy || []; chk('I2b-existen-8-Lentes-con-icono-Galaxia', gal.length === 8, String(gal.length));
for (let k = 0; k < Math.max(8, N / 8); k++) {
  const g = fresh(7100 + k); const L = pick(g.map.sunlensGalaxy); g.medallions = {}; const a = pick(IDS), b = pick(IDS.filter(i => i !== a));
  drain(g.wispExplore({ ideo: a, pos: L }, null, true, L)); chk('I2b-Galactico-al-primer-snapshot-de-la-Lente', g.medallions.galacticExplorer === a, JSON.stringify(g.medallions));
  drain(g.wispExplore({ ideo: b, pos: L }, null, true, L)); chk('I2b-una-vez-hecha-la-instantanea-no-se-repite', g.medallions.galacticExplorer === a, JSON.stringify(g.medallions));
  const M = g.map.sunlensGalaxy.filter(x => x !== L); const L2 = pick(M); drain(g.wispExplore({ ideo: b, pos: L2 }, null, true, L2)); chk('I2b-otra-Lente-Galaxia-si-concede', g.medallions.galacticExplorer === b, JSON.stringify(g.medallions));
  const plain = (g.map.nodes || []).find(n => 0); 
}
console.log(`oracle51: ${ok} ok, ${fails} fallos (${cases} exploraciones, ${expl} con Explorador, ${det} con Detective)`);
if (fails) process.exit(1);
