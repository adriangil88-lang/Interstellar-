// ORÁCULO 79 de Interstellar — FIDELIDAD DE LOS DATOS DEL MAPA / SISTEMAS / FICHAS y EXPLORACIÓN (B8, B11, I1, I2): la geometría del mapa, los sistemas estelares, las Lentes solares, las fichas de planeta y su reparto en cada exploración.
// Modelo propio desde el reglamento (B8, B11, I1, I2, glosario Lente):
//  B8: 20 Estrellas (con Sol); cada espacio es de uno de 5 tipos (interestelar, Oort/Lente, Antimateria, LIC, Estrella); Brillamentos (plasma fila 2) y Detritos (fila 3) solo en estrellas; Exodus se mueve por los espacios (el grafo es simétrico y conexo).
//  I1: «una exploración revela TODAS las fichas de aire y agua de una estrella»; cada Riccioli d'oro (Goldilocks) lleva una ficha de aire (sol amarillo o enana roja) y todas las ranuras una de agua, sacadas AL AZAR de su montón sin repetir; no se repite una exploración; la existencia: Goldilocks existe si el aire NO es «No Goldilocks»; Troglodita (Luna helada 11 / Carbono 3 / Fénix 3) existe solo si el icono de la ficha de agua (gigante gaseoso / enana marrón / enana blanca) coincide con la Protoestrella del mapa.
//  I2: Lente: 29 Lentes en el mapa, 8 con icono Galaxia (Centro Galáctico junto a 40 Eridani B/C, Cinturón de Gould junto a Kapteyn, y 6 estrellas fuera del mapa: objetivo ninguno). Detective: 5 fichas con lupa: diamante (solo Fénix), hierro (solo Carbono), sirena (solo Luna helada), planeta habitado (solo Goldilocks vivo) y monopolo (cualquier Troglodita que exista por la regla de pareja).
// LÍMITES: (1) los iconos y gotas de las 23 fichas de agua y las 17 de aire son PROVISIONALES (build/chits.json placeholder), solo se comprueba su coherencia con el mapa (cuántas hacen falta de cada tipo), no sus valores reales; (2) el texto habla de 28 Riccioli d'oro y 28 Trogloditas en la caja pero el mapa impreso tiene 17 y 17: se verifica el mapa; (3) la lupa «planeta habitado» exige aire «living» (interpretación); (4) en las fichas PROVISIONALES las lupas diamante/hierro/sirena no coinciden con su icono de agua (el contador glassIconMismatch lo muestra): hasta tener las fichas reales casi nunca son «válidas»; (5) la posición exacta de las Lentes respecto de sus estrellas objetivo no se comprueba (las flechas amarillas no están en los datos); (6) las 4 Antimaterias y 22 LIC no tienen número en el texto: se comprueban solo sus tipos.
// Uso: node audit/oracle79.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 600;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 7979; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const newG = seed => { const np = [2, 3, 6][seed % 3]; return new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); };
const drive = it => { let r = it.next(), n = 0; while (!r.done) { if (++n > 2000) throw new Error('bucle'); const v = r.value; r = it.next(v && v.t === 'choose' ? v.options[0].v : undefined); } return r.value; };
const g0 = newG(1); const M = g0.map; const CH = require('../build/chits.json'); const SYS = IS.DATA.systems;
// ---------- A: mapa ----------
{
  const nodes = M.nodes; chk('B8-ids-=-posicion', nodes.every((n, i) => n.id === i), '');
  const TYPES = ['space', 'sunlens', 'lic', 'amat', 'star']; chk('B8a-solo-5-tipos-de-espacio', nodes.every(n => TYPES.indexOf(n.type) >= 0), '');
  const stars = nodes.filter(n => n.type === 'star'); chk('B8-20-estrellas', stars.length === 20, String(stars.length)); chk('B8-nombres-de-estrella-unicos', new Set(stars.map(s => s.name)).size === 20 && stars.every(s => !!s.name), '');
  chk('B8-Sol-existe-y-es-M.sol', nodes[M.sol] && nodes[M.sol].name === 'Sol' && nodes[M.sol].type === 'star', '');
  chk('B8-solo-los-espacios-estrella-tienen-nombre-de-sistema', nodes.filter(n => n.type !== 'star' && n.type !== 'sunlens').every(n => !n.name), '');
  let sym = true, self = false, dup = false, bad = false; for (const k in M.adj) { const a = M.adj[k]; if (new Set(a).size !== a.length) dup = true; for (const y of a) { if (y === +k) self = true; if (!nodes[y]) bad = true; else if (M.adj[y].indexOf(+k) < 0) sym = false; } }
  chk('B8-grafo-simetrico', sym, ''); chk('B8-sin-bucles-ni-aristas-repetidas-ni-nodos-inexistentes', !self && !dup && !bad, ''); chk('B8-todos-los-nodos-tienen-lista-de-vecinos-no-vacia', nodes.every(n => (M.adj[n.id] || []).length > 0), '');
  const seen = new Set([M.sol]); const q = [M.sol]; while (q.length) { const x = q.shift(); for (const y of M.adj[x]) if (!seen.has(y)) { seen.add(y); q.push(y); } } chk('B8-mapa-conexo', seen.size === nodes.length, `${seen.size}/${nodes.length}`);
  chk('B8-posiciones-distintas', new Set(nodes.map(n => n.x + ',' + n.y)).size === nodes.length, '');
  chk('B8a-hay-Antimateria,-LIC-y-Lentes', ['amat', 'lic', 'sunlens'].every(t => nodes.some(n => n.type === t)), '');
  // sistemas
  const names = stars.map(s => s.name).filter(n => n !== 'Sol'); chk('B8c-hay-un-sistema-por-estrella-(menos-Sol,-que-es-fijo)', names.every(n => !!SYS[n]) && Object.keys(SYS).length === 20 && !!SYS['Sol'].fixed, '');
  const cntT = {}, hz = {}, sizes = []; for (const k in SYS) { const s = SYS[k]; if (s.hazard) hz[s.hazard] = (hz[s.hazard] || 0) + 1; chk('B8b-peligro-solo-brillamento-o-detritos', !s.hazard || ['flare', 'debris'].indexOf(s.hazard) >= 0, k); for (const sl of s.slots) { sizes.push(sl.length); chk('B11b-una-ficha-de-agua-la-comparten-como-maximo-2-mundos', sl.length >= 1 && sl.length <= 2, k); chk('B11a-un-Goldilocks-por-ranura-como-maximo-(su-propia-ficha-de-aire)', sl.filter(w => /^gold/.test(w[0])).length <= 1, k); for (const w of sl) { cntT[w[0]] = (cntT[w[0]] || 0) + 1; chk('B11-tipo-de-mundo-valido', ['gold_y', 'gold_r', 'carbon', 'phoenix', 'icy'].indexOf(w[0]) >= 0, w[0]); } } }
  chk('I1a-Lunas-heladas-11,-Carbono-3,-Fenices-3', cntT.icy === 11 && cntT.carbon === 3 && cntT.phoenix === 3, JSON.stringify(cntT)); const nSlots = Object.values(SYS).reduce((a, s) => a + s.slots.length, 0);
  const wi = {}; for (const w of CH.water) wi[w.icon] = (wi[w.icon] || 0) + 1;
  chk('I1-fichas-de-agua-=-ranuras', CH.water.length === nSlots, `${CH.water.length}/${nSlots}`); chk('I1-fichas-de-aire-amarillas-=-Goldilocks-de-sol-amarillo', CH.yellow.length === cntT.gold_y, `${CH.yellow.length}/${cntT.gold_y}`); chk('I1-fichas-de-aire-rojas-=-Goldilocks-de-enana-roja', CH.red.length === cntT.gold_r, `${CH.red.length}/${cntT.gold_r}`);
  const slotsWith = t => Object.values(SYS).reduce((a, s) => a + s.slots.filter(sl => sl.some(w => w[0] === t)).length, 0);
  chk('I1a-iconos-de-agua-suficientes-para-cada-Protoestrella-(fenix/blanca,-carbono/marron,-luna/gas)', (wi.white || 0) >= cntT.phoenix && (wi.brown || 0) >= slotsWith('carbon') && (wi.gas || 0) >= slotsWith('icy'), JSON.stringify(wi));
  chk('I2c-5-fichas-con-lupa:-diamante,-hierro,-sirena,-habitado,-monopolo', CH.water.filter(w => w.glass).length === 5 && ['diamond', 'iron', 'siren', 'living', 'monopole'].every(t => CH.water.filter(w => w.glass === t).length === 1), JSON.stringify(CH.water.filter(w => w.glass).map(w => w.glass)));
  bump('glassIconMismatch_' + CH.water.filter(w => w.glass && !(w.glass === 'diamond' ? w.icon === 'white' : w.glass === 'iron' ? w.icon === 'brown' : w.glass === 'siren' ? w.icon === 'gas' : true)).length);
  chk('I5a-gotas-de-agua-0..3', CH.water.every(w => Number.isInteger(w.drops) && w.drops >= 0 && w.drops <= 3), ''); chk('I1-aire-solo-ninguno/vivo/cosas', [].concat(CH.yellow, CH.red).every(a => ['none', 'living', 'stuff'].indexOf(a.kind) >= 0 && (a.kind !== 'stuff' || (a.need && a.need.goo >= 0 && a.need.nug >= 0))), ''); chk('I1-cada-montón-de-aire-tiene-una-ficha-ninguno-y-una-vivo', [CH.yellow, CH.red].every(p => p.some(a => a.kind === 'none') && p.some(a => a.kind === 'living')), '');
  // Lentes
  const lens = nodes.filter(n => n.type === 'sunlens'); chk('B8a-29-Lentes', lens.length === 29, String(lens.length)); chk('B8a-toda-Lente-tiene-nombre-y-objetivo-definido', lens.every(l => M.sunlensName[l.id] && M.sunlensTarget[l.id] !== undefined), '');
  chk('B8a-solo-Lentes-tienen-objetivo', Object.keys(M.sunlensTarget).every(k => nodes[+k].type === 'sunlens') && Object.keys(M.sunlensTarget).length === 29, '');
  chk('B8a-el-objetivo-es-una-estrella-del-mapa-con-el-mismo-nombre', lens.every(l => { const t = M.sunlensTarget[l.id]; return t === null || (nodes[t] && nodes[t].type === 'star' && nodes[t].name === M.sunlensName[l.id]); }), '');
  chk('B8e-las-Lentes-sin-estrella-en-el-mapa-no-tienen-objetivo-ni-nombre-de-estrella-del-mapa', lens.every(l => M.sunlensTarget[l.id] !== null || !SYS[M.sunlensName[l.id]]), '');
  chk('I2b-8-Lentes-con-icono-Galaxia-todas-sin-estrella-en-el-mapa', M.sunlensGalaxy.length === 8 && new Set(M.sunlensGalaxy).size === 8 && M.sunlensGalaxy.every(i => nodes[i].type === 'sunlens' && M.sunlensTarget[i] === null), JSON.stringify(M.sunlensGalaxy));
  chk('I2b-6-fuera-del-mapa-+-Centro-Galactico-+-Cinturon-de-Gould', lens.filter(l => M.sunlensTarget[l.id] === null).length === 8 && ['Galactic Center', "Gould's Belt"].every(n => lens.some(l => M.sunlensName[l.id] === n)), '');
  const nb = (name, lensName) => { const l = lens.find(x => M.sunlensName[x.id] === lensName); const st = stars.find(s => s.name === name); return !!l && !!st && M.adj[l.id].indexOf(st.id) >= 0; };
  chk('I2b-Centro-Galactico-esta-fuera-de-40-Eridani-B/C', nb('40 Eridani B/C', 'Galactic Center'), ''); chk('I2b-Cinturon-de-Gould-esta-fuera-de-Kapteyn', nb("Kapteyn's Star", "Gould's Belt"), '');
  bump('A');
}
// ---------- B: exploración (I1) ----------
const NEED_ICON = { icy: 'gas', carbon: 'brown', phoenix: 'white' }; const key = o => JSON.stringify(o);
const sortK = a => a.map(key).sort();
for (let k = 0; k < N; k++) {
  const g = newG(1 + k % 23); bump('B'); const stars = g.map.nodes.filter(n => n.type === 'star' && n.name !== 'Sol'); const order = stars.slice().sort(() => rnd() - 0.5); const nExp = 1 + Math.floor(rnd() * order.length);
  const y0 = key(g.chitPiles.yellow), r0 = key(g.chitPiles.red), w0 = key(g.chitPiles.water); const pre = { y: g.chitPiles.yellow.length, r: g.chitPiles.red.length, w: g.chitPiles.water.length };
  let drawn = { y: [], r: [], w: [] }; let slotsN = 0, goldY = 0, goldR = 0;
  for (let i = 0; i < nExp; i++) {
    const st = order[i]; const sys = SYS[st.name]; const rec = drive(g.exploreStar(st.id));
    chk('I1-la-exploracion-devuelve-el-registro', !!rec && rec.slots.length === sys.slots.length, st.name);
    sys.slots.forEach((sl, si) => { const s = rec.slots[si]; slotsN++; chk('I1-la-ranura-conserva-sus-mundos', key(s.worlds) === key(sl), st.name); drawn.w.push(s.water); const gl = sl.find(w => /^gold/.test(w[0])); if (gl) { chk('I1-cada-Goldilocks-lleva-ficha-de-aire', !!s.air, st.name); drawn[gl[0] === 'gold_y' ? 'y' : 'r'].push(s.air); if (gl[0] === 'gold_y') goldY++; else goldR++; } else chk('I1-sin-Goldilocks-no-hay-ficha-de-aire', !s.air, st.name);
      // existencia (I1a/I6a)
      const exp = sl.some(w => /^gold/.test(w[0]) ? (s.air && s.air.kind !== 'none') : NEED_ICON[w[0]] === s.water.icon); chk('I1a-existe-el-planeta-solo-si-aire-no-es-«No-Goldilocks»-o-el-icono-de-agua-coincide-con-la-Protoestrella', g.slotHasExistingPlanet(rec, si) === exp, `${st.name} s${si} ${s.water.icon}`); if (exp) bump('exists'); else bump('notExists');
      const gv = s.water.glass; if (gv) { let ev; const has = t => sl.some(w => w[0] === t), ic = s.water.icon; if (gv === 'diamond') ev = has('phoenix') && ic === 'white'; else if (gv === 'iron') ev = has('carbon') && ic === 'brown'; else if (gv === 'siren') ev = has('icy') && ic === 'gas'; else if (gv === 'living') ev = sl.some(w => /^gold/.test(w[0])) && !!(s.air && s.air.kind === 'living'); else ev = sl.some(w => NEED_ICON[w[0]] && NEED_ICON[w[0]] === ic); chk('I2c-validez-de-la-lupa-segun-el-tipo-de-planeta-que-existe', g.glassValid(st.id, s) === ev, `${st.name} ${gv}/${ic}`); bump('glass_' + gv + (ev ? '_valid' : '_invalid')); } });
    const again = drive(g.exploreStar(st.id)); chk('I1-no-se-explora-dos-veces', again === false && g.explored[st.id] === rec, st.name);
  }
  // conservación de fichas
  chk('I1-los-montones-bajan-exactamente-lo-robado', g.chitPiles.yellow.length === pre.y - goldY && g.chitPiles.red.length === pre.r - goldR && g.chitPiles.water.length === pre.w - slotsN, '');
  const rest = { y: g.chitPiles.yellow, r: g.chitPiles.red, w: g.chitPiles.water };
  chk('I1-las-fichas-robadas-+-restantes=el-montón-original-(sin-repetir-ni-inventar)', [['y', y0], ['r', r0], ['w', w0]].every(([kk, orig]) => JSON.stringify(sortK(drawn[kk].concat(rest[kk]))) === JSON.stringify(sortK(JSON.parse(orig)))), '');
  if (nExp === order.length) { chk('I1-al-explorar-las-19-estrellas-se-agotan-los-3-montones', rest.y.length === 0 && rest.r.length === 0 && rest.w.length === 0, JSON.stringify([rest.y.length, rest.r.length, rest.w.length])); bump('all'); }
  { const it = g.exploreStar(g.map.sol); let r = it.next(), an = 0; while (!r.done) { if (r.value && r.value.t === 'announce') an++; r = it.next(); } chk('I1-Sol-no-tiene-fichas-que-revelar:-ni-anuncio-ni-robo', an === 0 && r.value && r.value.slots.length === 0 && g.chitPiles.water.length === rest.w.length, String(an)); }
}
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle79: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
