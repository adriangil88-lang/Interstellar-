// ORÁCULO 73 de Interstellar — D5 MOVIMIENTO de la nave (d–k), entrada en espacios (LIC, Estrella, Lente), frenadas F2c/F2d, orientación final y Wisps (D5b).
// Modelo propio desde el reglamento (D5, F2b-f, H6, I1):
//  D5d: el Comandante mueve la nave tantos espacios como su velocidad; en cada cruce decide el camino, nunca hacia atrás (el espacio de donde viene); el primer paso sigue la orientación; el movimiento se resuelve entero y LUEGO los eventos de los espacios recorridos, en orden.
//  D5e LIC: al entrar en un LIC se pierde el Blueprint de proa (E4) y se añade a la proa un Nugget no volteado (erosión); si había un Dustbug en el espacio se retira y se anula el LIC.
//  D5f Estrella: exploración; con Llamarada/Escombros (D5i, F2b) Tiro de Plasma fila 2 (llamarada) / 3 (escombros), +1 con Dustbug, salvo aspiradora (escombros); si SIGUE en la Estrella (movimiento terminado) y es ProtoEstrella puede hacer Fryby (F2d: baterías −1, velocidad −1, plasma fila 5); a velocidad 0 en la Estrella entra en órbita.
//  D5g/F2c Lente: «entra o termina un movimiento» en una Lente solar: puede decelerar 1 descargando 1 baterías y tirando plasma fila 4 (inmediatamente tras el movimiento).
//  D5h: con velocidad ≥1, un espacio con flecha de salida obliga a salir del mapa. D5k: al final, en una intersección el Comandante indica la dirección del próximo Dozyear; con velocidad >0 no puede ser de donde vino; D5f: a velocidad 0 en una Estrella puede mirar a cualquier dirección.
//  D5b: cada Wisp se mueve hasta 10 espacios y, si llega a una Estrella o Lente, hace UNA exploración; después se descarta (el Trabajador se libera).
// LÍMITES: (1) las flechas de salida (B8e) no están en los datos: se usan los 4 callejones sin salida; (2) el Fryby solo al terminar el movimiento (D5f: «se ancora alla Stella») y el Oort icebraking también al atravesar una Lente (F2c); (3) la regla F2e (continuar el movimiento original tras frenar) se cumple porque el número de pasos se fija al empezar; (4) varias Lentes en un mismo movimiento permiten decelerar cada vez (el reglamento no lo limita); (5) a velocidad 0 en un espacio que no es Estrella ni intersección no hay elección de dirección; (6) la distancia de los Wisps usa el camino más corto del mapa; la exploración (I1) y el Antimatter Peep se cubren en los oráculos 47/52.
// Uso: node audit/oracle73.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 1500;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 7373; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const drive = (it, answer) => { let r = it.next(), n = 0; const asked = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else r = it.next(); } return { asked, ret: r.value }; };
const G = newG(); function newG() { return new IS.Game({ seed: 3, players: 2, ai: [0, 1] }); }
const base = newG(); const ADJ = base.map.adj; const TYPE = {}; for (const n of base.map.nodes) TYPE[n.id] = n.type; const ALL = base.map.nodes.map(n => n.id);
const bfs = (a, lim) => { const d = { [a]: 0 }; const q = [a]; while (q.length) { const x = q.shift(); if (d[x] >= lim) continue; for (const y of ADJ[x]) if (d[y] === undefined) { d[y] = d[x] + 1; q.push(y); } } return d; };
const mk = seed => { const g = new IS.Game({ seed, players: [2, 3][seed % 2], ai: [0, 1, 2].slice(0, [2, 3][seed % 2]) }); return g; };
// ---------- A: movimiento ----------
for (let k = 0; k < N; k++) {
  const g = mk(1 + k % 6); bump('A'); const cmdr = pick(IDS); g.helmIdeo = () => cmdr; const sh = g.ship;
  sh.pos = pick(ALL); const nb = ADJ[sh.pos]; sh.prev = rnd() < 0.85 ? pick(nb) : null; const fw0 = nb.filter(n => n !== sh.prev); sh.facing = fw0.length && rnd() < 0.85 ? pick(fw0) : null; sh.speed = rnd() < 0.1 ? 0 : ri(1, 6); sh.hist = [];
  const evs = []; g.onEnterSpace = function* (n, o) { evs.push([n, !!(o && o.final)]); }; let oriented = 0; g.orientShip = function* () { oriented++; }; g.arriveAt = function* (n) { evs.push(['arrive', n]); };
  const pos0 = sh.pos, prev0 = sh.prev, face0 = sh.facing, sp0 = sh.speed; const salt = ri(0, 99); const ans = v => v.options[salt % v.options.length].v;
  let r; try { r = drive(g.moveStarship(), ans); } catch (e) { chk('X-excepcion-A', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  if (sp0 === 0) { chk('D5d-velocidad-0-no-se-mueve-llega-y-se-orienta', sh.pos === pos0 && JSON.stringify(evs) === JSON.stringify([['arrive', pos0]]) && oriented === 1 && r.asked.length === 0, JSON.stringify(evs)); bump('A0'); continue; }
  // reconstruir el recorrido a partir de la posición final y de los eventos
  const passed = evs.map(e => e[0]); let cur = pos0, prev = prev0, okPath = true, asks = 0, qi = 0;
  for (let s = 0; s < passed.length; s++) { let nx = ADJ[cur].filter(n => n !== prev); if (s === 0 && face0 != null && nx.indexOf(face0) >= 0) nx = [face0]; if (!nx.length) { okPath = false; break; } if (nx.length > 1) { asks++; chk('D5d-en-el-cruce-decide-el-Comandante-entre-los-caminos-no-hacia-atras', !!r.asked[qi] && r.asked[qi].who === cmdr && JSON.stringify(r.asked[qi].options.map(o => o.v).sort()) === JSON.stringify(nx.slice().sort()), JSON.stringify(r.asked[qi] && r.asked[qi].options.map(o => o.v)) + ' vs ' + nx); qi++; } chk('D5d-cada-paso-es-un-vecino-no-el-anterior', nx.indexOf(passed[s]) >= 0 && ADJ[cur].indexOf(passed[s]) >= 0, `${cur}->${passed[s]}`); prev = cur; cur = passed[s]; }
  // pasos esperados: velocidad, o hasta el callejón sin salida
  let exp = 0; { let c = pos0, p = prev0; for (let s = 0; s < sp0; s++) { let nx = ADJ[c].filter(n => n !== p); if (s === 0 && face0 != null && nx.indexOf(face0) >= 0) nx = [face0]; if (!nx.length) break; exp++; p = c; c = passed[s] !== undefined ? passed[s] : nx[0]; } }
  chk('D5d-se-mueve-tantos-espacios-como-la-velocidad-o-hasta-salir', passed.length === exp, `${passed.length} vs ${exp} (v${sp0})`);
  chk('D5d-los-eventos-van-en-orden-y-solo-el-ultimo-es-final', evs.every((e, i) => e[1] === (i === evs.length - 1)), JSON.stringify(evs));
  chk('D5d-sin-preguntas-extra', r.asked.length === asks, `${r.asked.length} vs ${asks}`); chk('D5k-se-orienta-al-final-una-sola-vez', oriented === 1, String(oriented)); chk('D5d-posicion-final-y-anterior', sh.pos === (passed.length ? passed[passed.length - 1] : pos0) && (!passed.length || sh.prev === (passed.length > 1 ? passed[passed.length - 2] : pos0)), '');
  if (asks) bump('Afork'); if (passed.length < sp0) bump('Adead');
}
// ---------- B: orientación final (D5k) ----------
for (let k = 0; k < N; k++) {
  const g = mk(10 + k % 6); bump('B'); const cmdr = pick(IDS); g.helmIdeo = () => cmdr; const sh = g.ship; sh.pos = pick(ALL); const nb = ADJ[sh.pos]; sh.prev = rnd() < 0.9 ? pick(nb) : null; sh.speed = rnd() < 0.3 ? 0 : ri(1, 4); sh.facing = 'old'; sh.offMap = false;
  const star = TYPE[sh.pos] === 'star'; const anyDir = sh.speed === 0 && (star || nb.length > 2); const opts = anyDir ? nb.slice() : nb.filter(n => n !== sh.prev); const salt = ri(0, 99);
  const r = drive(g.orientShip(), v => v.options[salt % v.options.length].v);
  chk('D5k-opciones-validas-no-de-donde-vino-salvo-a-velocidad-0-en-estrella-o-cruce', opts.length > 1 ? (r.asked.length === 1 && r.asked[0].who === cmdr && JSON.stringify(r.asked[0].options.map(o => o.v).sort()) === JSON.stringify(opts.slice().sort()) && sh.facing === r.asked[0].options[salt % opts.length].v) : r.asked.length === 0, `${sh.pos} v${sh.speed} ${r.asked.length}`);
  if (opts.length === 1) chk('D5k-una-sola-direccion-se-toma', sh.facing === opts[0], ''); if (!opts.length) { chk('D5h-sin-salida-y-velocidad>0-sale-del-mapa', sh.speed > 0 ? sh.offMap === true : !sh.offMap, `${sh.offMap}`); bump('Bexit'); } else chk('D5h-no-sale-si-hay-camino', !sh.offMap, '');
  if (anyDir && sh.speed === 0) bump('Bany'); if (sh.speed === 0 && nb.length === 2 && !star) bump('Bflat');
}
// ---------- C: entrada en espacios ----------
for (let k = 0; k < N; k++) {
  const g = mk(20 + k % 6); bump('C'); const cmdr = pick(IDS); g.helmIdeo = () => cmdr; const sh = g.ship; const types = ['lic', 'star', 'sunlens', 'space']; const want = pick(types); const cand = ALL.filter(n => TYPE[n] === want); const n = pick(cand);
  sh.speed = ri(0, 4); sh.charge = ri(1, 6); sh.orbitStar = 'init'; const log = []; const flags = { noFlare: rnd() < 0.15, noLic: rnd() < 0.2 }; g.dozyearFlags = g.dozyearFlags || {}; g.dozyearFlags.noFlare = flags.noFlare; g.dozyearFlags.noLicErosion = flags.noLic; g.dozyearFlags.lic2nuggets = null;
  const hz = want === 'star' ? pick([null, 'flare', 'debris']) : null; const bug = rnd() < 0.3; const sub = rnd() < 0.5; const vac = rnd() < 0.3; const bat = rnd() < 0.8; const final = rnd() < 0.6;
  g.dustbugs = [{ pos: bug ? n : null }]; g.dustbugAt = x => g.dustbugs.find(b => b.pos === x); g.isHazard = () => hz; g.hasSubstar = () => sub; g.vacuumCleaner = () => vac; g.hasBatteries = () => bat; g.canDischarge = c => bat && sh.charge - c >= 1; g.discharge = c => { sh.charge -= c; log.push('discharge'); };
  g.exploreStar = function* (x) { log.push('explore'); }; g.erode = function* (c, why) { log.push('erode:' + c + ':' + why); }; g.addNuggetToBow = () => { log.push('nugget'); return { id: 'n' }; }; g.plasmaRoll = function* (row, why, o) { log.push('plasma:' + row + (o && o.dustbug ? '+d' : '')); }; g.isGhost = () => false;
  const ans = v => v.kind === 'icebrake' || v.kind === 'fryby' ? (v.options.find(o => o.v === true) ? true : true) : v.options[0].v; const askYes = g.askYesNo; const brakeYes = rnd() < 0.6; g.askYesNo = function (who, kind, text) { const ev = { t: 'choose', who, kind, prompt: text, options: [{ v: true }, { v: false }] }; return ev; };
  const sp0 = sh.speed, ch0 = sh.charge; let r; try { r = drive(g.onEnterSpace(n, { final }), v => (v.kind === 'icebrake' || v.kind === 'fryby') ? brakeYes : v.options[0].v); } catch (e) { chk('X-excepcion-C', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  const L = log.join(',');
  if (want === 'lic') { if (bug) { chk('D5e-un-Dustbug-en-el-LIC-lo-retira-y-anula-la-erosion', g.dustbugs[0].pos === null && !/erode|nugget/.test(L), L); bump('Cbug'); } else if (flags.noLic) chk('D5e-Phase-Change-Radiators-crea-un-Nugget-sin-erosionar', L === 'nugget', L); else { chk('D5e-LIC-sin-Dustbug-erosiona-1-Blueprint-de-proa', L === 'erode:1:LIC', L); bump('Clic'); } }
  if (want === 'star') {
    const plasmaExp = hz && !flags.noFlare && !(hz === 'debris' && vac) ? 'plasma:' + (hz === 'flare' ? 2 : 3) + (bug ? '+d' : '') : null; const frybyOk = final && sp0 > 0 && sub && bat && ch0 - 1 >= 1; const fr = frybyOk && brakeYes;
    chk('D5f-Estrella-explora-y-llamarada-fila-2-escombros-fila-3-con-Dustbug-+1-salvo-aspiradora', L.split(',')[0] === 'explore' && (plasmaExp ? L.split(',')[1] === plasmaExp : !/plasma:[23]/.test(L)), L);
    chk('F2d-Fryby-solo-al-terminar-con-velocidad-y-bateria-y-ProtoEstrella', frybyOk ? r.asked.some(a => a.kind === 'fryby') : !r.asked.some(a => a.kind === 'fryby'), `${final} ${sp0} ${sub} ${bat} ${ch0}`);
    chk('F2d-Fryby-efecto-baterias-1-velocidad-1-plasma-fila-5', fr ? (sh.charge === ch0 - 1 && sh.speed === sp0 - 1 && /plasma:5/.test(L)) : (sh.speed === sp0 && sh.charge === ch0 && !/plasma:5/.test(L)), `${L} ${sh.speed} ${sp0}`);
    if (frybyOk) bump(fr ? 'Cfryby' : 'CfrybyNo'); if (plasmaExp) bump('Cflare');
    const spAfter = fr ? sp0 - 1 : sp0; chk('D5f-a-velocidad-0-y-final-entra-en-orbita', (final && spAfter === 0) ? sh.orbitStar === n : sh.orbitStar === 'init', `${sh.orbitStar} ${final} ${spAfter}`); if (final && spAfter === 0) bump('Corbit');
  }
  if (want === 'sunlens') { const ok = sp0 > 0 && bat && ch0 - 1 >= 1; chk('F2c-Lente-entrar-o-terminar-permite-frenar-si-hay-velocidad-y-baterias', ok ? r.asked.some(a => a.kind === 'icebrake') : !r.asked.some(a => a.kind === 'icebrake'), `${final} ${sp0} ${bat} ${ch0}`); const br = ok && brakeYes; chk('F2c-Oort-icebraking-efecto-baterias-1-velocidad-1-plasma-fila-4', br ? (sh.charge === ch0 - 1 && sh.speed === sp0 - 1 && /plasma:4/.test(L)) : (sh.speed === sp0 && sh.charge === ch0 && !/plasma/.test(L)), `${L} ${sh.speed}/${sp0}`); if (ok) { bump(br ? 'Cice' : 'CiceNo'); if (!final) bump('CicePass'); } }
  if (want === 'space') chk('D5-un-espacio-vacio-no-hace-nada', L === '' && r.asked.length === 0, L);
}
// ---------- D: Wisps (D5b) ----------
for (let k = 0; k < N; k++) {
  const g = mk(30 + k % 6); bump('D'); const wi = ri(1, 3); g.wisps = []; const expl = []; g.assign = {}; const ids = IDS.slice().sort(() => rnd() - 0.5).slice(0, wi);
  for (const i of ids) { const pos = pick(ALL); g.wisps.push({ ideo: i, pos }); g.assign[i] = { k: 'wisp' }; }
  g.wispExplore = function* (w, star, lens, node) { expl.push({ w: w.ideo, star, lens: !!lens, node }); }; g.unassign = function (i) { delete g.assign[i]; };
  const salt = ri(0, 99); const w0 = g.wisps.map(w => ({ ideo: w.ideo, pos: w.pos })); const r = drive(g.moveWisps(), v => { const o = v.options; return o[salt % o.length].v; });
  chk('D5b-un-aviso-por-Wisp-al-dueño', r.asked.length === wi && r.asked.every((q, j) => q.who === w0[j].ideo && q.kind === 'wispDest'), `${r.asked.length}`);
  for (let j = 0; j < wi; j++) { const q = r.asked[j]; if (!q) continue; const d = bfs(w0[j].pos, 10); const expOpts = ALL.filter(n => d[n] !== undefined && (TYPE[n] === 'star' || TYPE[n] === 'sunlens')).sort((a, b) => a - b); const got = q.options.map(o => o.v).filter(v => v !== null).sort((a, b) => a - b);
    chk('D5b-destinos-estrellas-o-lentes-a-10-espacios-o-menos', JSON.stringify(got) === JSON.stringify(expOpts) && q.options[0].v === null, `${got.length} vs ${expOpts.length}`); if (got.length) bump('Dopts'); }
  chk('D5b-cada-Wisp-hace-como-mucho-una-exploracion-y-se-descarta', expl.length <= wi && g.wisps.length === 0 && ids.every(i => !g.assign[i]), `${expl.length} ${g.wisps.length}`);
  const chosenV = r.asked.map(q => q.options[salt % q.options.length].v); const chosen = chosenV.filter(v => v !== null).length; chk('D5b-explora-solo-si-el-jugador-elige-destino-y-una-sola-vez', expl.length === chosen, `${expl.length} vs ${chosen}`);
  expl.forEach(e => { const v = chosenV[w0.findIndex(w => w.ideo === e.w)]; chk('D5b-estrella-o-lente-segun-el-destino', TYPE[v] === 'star' ? (e.star === v && !e.lens) : (e.lens && e.node === v), JSON.stringify(e) + ' ' + v); });
  if (chosen) bump('Dexplore');
}
const covMin = (k, f) => N < 1000 || (cnt[k] || 0) >= N * (f || 0.02); for (const k of ['A0', 'Afork', 'Adead', 'Bexit', 'Bany', 'Bflat', 'Cbug', 'Clic', 'Cfryby', 'CfrybyNo', 'Cflare', 'Cice', 'CiceNo', 'Dopts', 'Dexplore', 'Corbit']) chk('COBERTURA-' + k, covMin(k, 0.01), `${k}=${cnt[k] || 0}`);
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle73: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
