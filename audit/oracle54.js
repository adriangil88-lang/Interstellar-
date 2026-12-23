// ORÁCULO 54 de Interstellar — HABITABILIDAD Y LLEGADA (I3b, I5, I6, J1a, I6c, cartas ISA01-05 e ISJ05). Modelo propio escrito desde el reglamento.
//  I5a: Ricciolo habitable si hidratación ≥2 (gotas de la ficha de agua + gotas extra del mapa + Terraformación, máx. 2).  I5b: ficha de Aire: «Living» = sin materia; «Stuff» = nº de Melmas addomesticadas (de TODAS las Ideologías) y Pepitas VOLTEADAS (también a proa).  «No Goldilocks» = no existe.
//  I6a/b: Troglodita existe solo si el icono de la ficha de agua coincide con el de la ProtoEstrella del mapa (hielo=gigante gaseoso, carbono=enana marrón, fénix=enana blanca); es habitable solo con un Posthumano/Hermafrodita en el grupo.  La hidratación extra nunca se aplica a un Troglodita.
//  J1a: Llegada: al final de D4, en órbita (velocidad 0) de una estrella con un mundo habitable aún sin colonizar y con Cyborgs a bordo (despiertos o en Ricettacoli): la partida termina; si hay varios mundos (I6c) elige el Comandante.
//  ISJ05: la Llegada de ese Dozyear no necesita Pepitas.  ISA01-05: todos los planetas habitables según la carta.
// Uso: node audit/oracle54.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 100;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 5454; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const SHAPES = ['wardens', 'engine', 'batteries', 'jars', 'life'];
const drain = it => { let r = it.next(), n = 0, asked = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); if (r.value && r.value.t === 'choose') { asked.push(r.value); r = it.next(r.value.options[r.value.options.length - 1].v); } else r = it.next(); } return asked; };
const g0 = new IS.Game({ seed: 54, players: 3, ai: [0, 1, 2] });
const stars = Object.keys(g0.map.nodes).filter(n => g0.map.nodes[n].type === 'star' && g0.systemOf(n) && (g0.systemOf(n).slots || []).some(s => s.length));
const NEED = { icy: 'gas', carbon: 'brown', phoenix: 'white' };
const ICON_STAR = { icy: 'gas', carbon: 'brown', phoenix: 'white' };
const randAir = () => pick([{ kind: 'none' }, { kind: 'living' }, { kind: 'stuff', need: { goo: ri(0, 3), nug: ri(0, 3) } }, { kind: 'stuff', need: { goo: ri(0, 2), nug: ri(0, 2) } }]);
function build(g, node) {
  const sys = g.systemOf(node); const slots = sys.slots.map(sl => ({ water: { drops: ri(0, 2), icon: pick([null, 'gas', 'brown', 'white']) }, worlds: sl.map(w => w.slice()), air: randAir() }));
  g.explored[node] = { slots, air: slots[0] ? slots[0].air : null }; return slots;
}
// modelo
const earthBonus = name => /Earth/i.test(name) ? 1 : 0;
function model(g, node, slots, si, wi, party, st) {
  const sl = slots[si], w = sl.worlds[wi], type = w[0], flag = g.dozyearFlags.habit, hz = g.systemOf(node).hazard;
  if (/^gold/.test(type)) {
    if (sl.air.kind === 'none') return { exists: false, hab: false };
    const h = sl.water.drops + earthBonus(w[1]) + (st.terra[node] || 0);
    let hab = sl.air.kind === 'living' ? h >= 2 : (h >= 2 && st.goo >= sl.air.need.goo && (st.noNug || st.nug >= sl.air.need.nug));
    if (flag === 'waterworld' && h >= 3) hab = true; if (flag === 'flare' && hz === 'flare') hab = true; if (flag === 'debris' && hz === 'debris') hab = true;
    return { exists: true, hab, h };
  }
  const exists = sl.water.icon === NEED[type]; let hab = exists && party;
  if (exists && ((flag === 'phoenix' && type === 'phoenix') || (flag === 'carbon' && type === 'carbon') || (flag === 'flare' && hz === 'flare') || (flag === 'debris' && hz === 'debris'))) hab = true;
  return { exists, hab };
}
let cases = 0, habN = 0, noN = 0, arrivals = 0, multi = 0;
for (let k = 0; k < N * 6; k++) {
  const g = new IS.Game({ seed: 600 + k, players: 3, ai: [0, 1, 2] }); const node = pick(stars); const slots = build(g, node);
  // estado: Melmas domesticadas, Pepitas volteadas (en playmats o proa), gotas de Terraformación, carta y modo ISJ05
  const gooN = ri(0, 5); SHAPES.slice(0, gooN).forEach(s => g.goo[s] = { state: 'domesticated', owner: 'x' }); SHAPES.slice(gooN).forEach(s => { if (g.goo[s].state === 'domesticated') g.goo[s] = { state: 'pile' }; });
  const all = g.cosmos.splice(0); const nugN = ri(0, 3); all.forEach((n, i) => { n.flipped = i < nugN; if (i % 2) g.ship.bow.push(n); else g.mats[pick(['individuality', 'freedom', 'honor'])].shadows.nuggets.push(n); });
  g.terra = {}; if (rnd() < 0.5) g.terra[node] = ri(0, 2); g.pachamamaGoo = () => 0;
  g.dozyearFlags = g.dozyearFlags || {}; const flag = pick([undefined, undefined, 'phoenix', 'flare', 'debris', 'carbon', 'waterworld']); g.dozyearFlags.habit = flag; const noNug = rnd() < 0.25; g.dozyearFlags.arrivalNoNuggets = noNug;
  const st = { goo: gooN, nug: nugN, terra: g.terra, noNug };
  for (let si = 0; si < slots.length; si++) for (let wi = 0; wi < slots[si].worlds.length; wi++) {
    for (const party of [false, true]) {
      const m = model(g, node, slots, si, wi, party, st); const got = g.worldInfo(node, si, wi, party); cases++;
      const exGot = got.kind === 'none' ? false : got.kind === 'troglo' ? got.exists : true;
      chk('I5/I6-existe', exGot === m.exists, `${slots[si].worlds[wi]} air ${JSON.stringify(slots[si].air)} water ${JSON.stringify(slots[si].water)} → ${JSON.stringify(got)} vs ${JSON.stringify(m)}`);
      chk('I5/I6-habitable', !!got.habitable === m.hab, `${slots[si].worlds[wi]} flag ${flag} noNug ${noNug} air ${JSON.stringify(slots[si].air)} h=${m.h} goo ${gooN} nug ${nugN} party ${party} terra ${g.terra[node]} → ${got.habitable} vs ${m.hab}`);
      if (m.hab) habN++; else noN++;
      if (/^gold/.test(slots[si].worlds[wi][0]) && m.exists) chk('I5a-hidratacion', got.hydration === m.h, `${got.hydration} vs ${m.h}`);
    }
  }
  // J1a: Llegada en D4
  let aboard = Object.values(g.cyborgs).filter(c => c.loc === 'slot' || c.loc === 'jar'); if (!aboard.length) continue;
  const allLanded = rnd() < 0.15; if (allLanded) { aboard.forEach(c => { c.loc = 'landed'; }); }   // J1a: solo los Cyborgs a bordo hacen la Llegada
  const boardN = allLanded ? 0 : aboard.length; if (allLanded) aboard = [{}];
  const hasPH = rnd() < 0.4; aboard.forEach(c => { c.posthuman = false; c.hermaphrodite = false; }); if (hasPH) { const c = pick(aboard); if (rnd() < 0.5) c.posthuman = true; else c.hermaphrodite = true; }
  const occupied = []; g.adamEve = []; if (rnd() < 0.3 && slots[0].worlds.length) { g.adamEve.push({ star: node, slot: 0, wi: 0, cyb: [] }); occupied.push('0.0'); }
  const speed = rnd() < 0.8 ? 0 : 1; const orbit = rnd() < 0.85 ? node : null; g.ship.speed = speed; g.ship.orbitStar = orbit; g.ship.pos = g.map.sol === node ? stars[0] : stars.find(n => n !== node && n !== g.map.sol); g.ship.leftSol = true; g.over = null; g.commander = g.commander || 'individuality';
  const hab = []; slots.forEach((s, si) => s.worlds.forEach((w, wi) => { if (occupied.includes(si + '.' + wi)) return; const m = model(g, node, slots, si, wi, hasPH, st); if (m.hab) hab.push({ slot: si, wi }); }));
  const expectArrive = speed === 0 && orbit === node && hab.length > 0 && boardN > 0;
  let asked = []; try { asked = drain(g.endgameCheck()); } catch (e) { chk('X-endgameCheck', false, e.message); continue; }
  chk('J1a-Llegada-solo-con-mundo-habitable-en-orbita', !!(g.over && g.over.reason === 'arrival') === expectArrive, `speed ${speed} orbita ${orbit === node} habitables ${hab.length} → ${JSON.stringify(g.over)}`);
  if (expectArrive) { arrivals++; chk('I6c-varios-mundos-pregunta-al-Comandante', asked.length === (hab.length > 1 ? 1 : 0), `${hab.length} mundos, ${asked.length} preguntas`); if (hab.length > 1) multi++;
    chk('J1a-mundo-de-llegada-habitable-y-libre', !!g.over && hab.some(h => h.slot === g.over.slot && h.wi === g.over.wi), JSON.stringify(g.over)); }
}
// Terraformación (I3b): máx. 2 gotas por Ricciolo, cada una suma 1 de hidratación
for (let k = 0; k < N; k++) { const g = new IS.Game({ seed: 900 + k, players: 3, ai: [0, 1, 2] }); const node = pick(stars); const slots = build(g, node); g.terra = {}; const tries = ri(1, 5);
  for (let t = 0; t < tries; t++) drain(g.addDrop(node)); chk('I3b-maximo-2-gotas', (g.terra[node] || 0) === Math.min(tries, 2), `${g.terra[node]} tras ${tries}`);
  const gi = slots.findIndex(s => s.worlds.some(w => /^gold/.test(w[0]))); if (gi >= 0) { const w = slots[gi].worlds.find(w => /^gold/.test(w[0])); chk('I5a-hidratacion-incluye-Terraformacion', g.hydration(node, gi, w[1]) === slots[gi].water.drops + earthBonus(w[1]) + Math.min(tries, 2), ''); } }
chk('cobertura', cases > 200 && habN > 40 && noN > 40 && arrivals > 20 && multi >= 1, `${cases} ${habN}/${noN} llegadas ${arrivals} (multi ${multi})`);
console.log(`oracle54: ${ok} ok, ${fails} fallos (${cases} mundos evaluados: ${habN} habitables / ${noN} no; ${arrivals} llegadas, ${multi} con varios mundos)`);
if (fails) process.exit(1);
