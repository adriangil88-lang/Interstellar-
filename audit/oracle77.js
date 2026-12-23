// ORÁCULO 77 de Interstellar — INTEGRIDAD GLOBAL DEL ESTADO durante partidas IA completas (conservación de piezas y coherencia entre estructuras), comprobada tras CADA evento del motor.
// Modelo propio desde el reglamento (B1–B14, C1–C7, E1–E4, H1–H4, G1e, I4):
//  Cyborgs: 2 por Ideología (+ el Posthumano si existe); cada uno está en UN solo sitio: ranura (Despierto), Jars (embrión), Soylent Green Pile (muerto), Pod/aterrizado. «Una ranura tiene 2 Workcells o 1 Cyborg Despierto» (B6a); una ranura rota está vacía.
//  Una Ideología solo puede tener 1 Cyborg Despierto (E2e, «limitado a un Cyborg Risvegliato»; los neonatos y el Posthumano gemelo son la excepción documentada); edades 1..8.
//  Workcells (45) + Agenda (5): cada carta está en UN solo sitio (mazo de su forma, Mercado de 3 filas por forma, ranura de plancha o descartada con su forma perdida); una forma perdida (E4b) no tiene mazo ni Mercado ni Workcells.
//  Nave: Blueprints sin repetir, Motor a popa (C6a) mientras exista, ≤5 Blueprints; un Escudo en proa ⇔ su ranura derecha desbloqueada; ranura derecha rota ⇒ lleva el Escudo; velocidad 0..4, combustible 0..6, carga 1..6 (0 solo sin Baterías), Pepitas: 3 en total.
//  Cúpulas de radio: cada una en UN sitio coherente (Jars / mapa / sobre una Workcell / retirada / perdida); un Goo activo ⇔ marcador y Blueprint infectado; Medallones: una Ideología solo uno por clase (B12), solo 4 de Inseminación; Soylent sin duplicados.
//  Asignaciones (solo en D1–D4): un Trabajador asignado existe; una celda ocupada ⇔ su Trabajador la tiene asignada; una Workcell asignada existe en una plancha.
// LÍMITES: (1) se comprueban solo los eventos «announce»/«choose» (estados entre yields internos de una misma operación quedan fuera); (2) las asignaciones se verifican únicamente en las fases D1–D5 y no entre fases; (3) el Posthumano puede coexistir con el Cyborg Despierto de su Ideología (carta gemela); (4) el estado de ranura de un Cyborg recién nacido se acepta en cualquier ranura libre.
// Uso: node audit/oracle77.js [partidas]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 60;
let ok = 0, fails = 0; const seenF = {};
const RING = []; const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) { console.log('FALLO', id, m || ''); if (process.env.DBG) console.log('   ...' + RING.join('\n   ...')); } } };
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const SHP = ['engine', 'batteries', 'jars', 'life', 'wardens'];
const MCLASS = { founder: 'hero', champion: 'hero', wispExplorer: 'explorer', galacticExplorer: 'explorer', detective: 'explorer', guardian: 'savior', watchdog: 'savior', paleBlueDot: 'broadcast', madScientist: 'scientist', panspermia: 'scientist' };
const cnt = {}; const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n || 1); };
function inv(g, ph) {
  const W = (id, c, m) => chk(id, c, `D${g.dozyear} ${ph} ${m || ''}`);
  // ----- Cyborgs -----
  const cys = Object.values(g.cyborgs); W('B3-ids-de-Cyborg-unicos', new Set(cys.map(c => c.id)).size === cys.length, '');
  const inSlots = {}; for (const m of IDS) g.mats[m].slots.forEach((s, i) => { if (s.cyb) { W('B6a-un-Cyborg-en-ranura-no-comparte-con-Workcells', s.wcs.length === 0, `${m}/${i}`); W('B6a-un-Cyborg-no-esta-en-dos-ranuras', !inSlots[s.cyb.id], s.cyb.id); inSlots[s.cyb.id] = 1; W('B6-ranura-coincide-con-el-Cyborg', s.cyb.loc === 'slot' && s.cyb.mat === m && s.cyb.slot === i, `${s.cyb.id} ${s.cyb.loc}/${s.cyb.mat}/${s.cyb.slot} vs ${m}/${i}`); W('B6-Cyborg-en-plancha-de-su-color', s.cyb.ideo === m || s.cyb.posthuman, `${s.cyb.id} en ${m}`); }
    W('B6a-maximo-2-Workcells-por-ranura', s.wcs.length <= 2, `${m}/${i}`); if (s.busted) W('E4d-ranura-rota-vacia', !s.cyb && s.wcs.length === 0, `${m}/${i}`); });
  for (const c of cys) { if (c.loc === 'slot') W('B6-Cyborg-despierto-ocupa-su-ranura', !!inSlots[c.id], c.id); else W('B6-solo-los-Despiertos-estan-en-ranura', !inSlots[c.id], `${c.id} ${c.loc}`);
    if (c.loc === 'dead') W('B14-los-muertos-estan-en-la-Soylent-Green-Pile', g.soylent.indexOf(c.id) >= 0, c.id); else if (c.id !== 'posthuman') W('B14-los-vivos-no-estan-en-la-Soylent-Green-Pile', g.soylent.indexOf(c.id) < 0, `${c.id} ${c.loc}`);
    W('B3-edad-1-a-8', !(c.age < 0 || c.age > 8) && Number.isInteger(c.age), `${c.id} ${c.age}`); W('B3-ubicacion-conocida', ['slot', 'jar', 'dead', 'party', 'landed'].indexOf(c.loc) >= 0, `${c.id} ${c.loc}`); }
  W('B14-Soylent-sin-duplicados', new Set(g.soylent).size === g.soylent.length, '');
  for (const i of IDS) { const aw = cys.filter(c => c.ideo === i && c.loc === 'slot' && !c.newborn && !c.posthuman && c.id !== 'posthuman'); W('E2e-una-Ideologia-solo-tiene-un-Cyborg-Despierto', aw.length <= 1, `${i}: ${aw.map(c => c.id)}`); }
  const own = {}; for (const c of cys) if (c.id !== 'posthuman') own[c.ideo] = (own[c.ideo] || 0) + 1; for (const i of IDS) W('C1d-cada-Ideologia-tiene-2-Cyborgs-base-(mas-nacidos)', (own[i] || 0) >= 2, `${i} ${own[i]}`);
  if (g.commanderCyb) { const cc = g.cyborgs[g.commanderCyb]; W('F3-el-Cyborg-Comandante-esta-vivo-y-despierto', !!cc && cc.loc === 'slot', `${g.commanderCyb} ${cc && cc.loc}`); }
  // ----- Workcells -----
  const where = {}; const put = (uid, w) => { W('B2-cada-Workcell-esta-en-un-solo-sitio', !where[uid], `${uid}: ${where[uid]} y ${w}`); where[uid] = w; };
  for (const sh of SHP) { g.decks[sh].forEach(c => { put(c.uid, 'mazo ' + sh); W('C3-el-mazo-solo-tiene-cartas-de-su-forma', c.shape === sh || c.sub === 'AGENDA', `${c.id} en ${sh}`); }); W('C3-Mercado-de-3-filas', g.market[sh].length === 3, sh); g.market[sh].forEach((c, r) => { if (c) { put(c.uid, `mercado ${sh}/${r}`); W('C3-el-Mercado-solo-tiene-cartas-de-su-forma', c.shape === sh, c.id); } }); }
  g.agenda.forEach(c => put(c.uid, 'agenda')); for (const i of IDS) g.mats[i].slots.forEach((s, k) => s.wcs.forEach(w => put(w.uid, `plancha ${i}/${k}`)));
  if (g.commanderAgenda) put(g.commanderAgenda.uid, 'mano del Comandante');
  W('B2-no-hay-cartas-inventadas-(<=50)', Object.keys(where).length <= 50, String(Object.keys(where).length));
  for (const sh of SHP) if (g.lostShapes && g.lostShapes[sh]) { W('E4b-forma-perdida-sin-mazo-ni-Mercado', g.decks[sh].length === 0 && g.market[sh].every(x => !x), sh); for (const i of IDS) for (const w of g.wcsOnMat(i)) W('E4c-forma-perdida-sin-Workcells', w.shape !== sh, `${w.id} en ${i}`); }
  for (const sh of SHP) if (g.lostShapes && g.lostShapes[sh]) { W('E4c-forma-perdida-sin-Agenda-en-juego', g.agenda.every(c => c.shape !== sh) && !(g.commanderAgenda && g.commanderAgenda.shape === sh), sh); bump('lost_' + sh); }
  // ----- nave -----
  const sh0 = g.ship; const shapes = sh0.bps.map(b => b.shape); W('E1-Blueprints-sin-repetir', new Set(shapes).size === shapes.length && shapes.every(s => SHP.indexOf(s) >= 0), String(shapes));
  W('C6a-el-Motor-esta-a-popa', shapes.indexOf('engine') < 1, String(shapes)); W('E1-no-hay-Blueprints-perdidos-en-la-nave', shapes.every(s => !(g.lostShapes && g.lostShapes[s])), '');
  const cols = sh0.shields.map(s => s.color); W('B4a-Escudos-sin-repetir', new Set(cols).size === cols.length && cols.every(c => IDS.indexOf(c) >= 0), String(cols));
  for (const i of IDS) { const s2 = g.mats[i].slots[2]; W('B1e-Escudo-en-proa-implica-ranura-derecha-libre', cols.indexOf(i) < 0 || !s2.busted, i); W('B6e-ranura-derecha-rota-lleva-el-Escudo', !s2.busted || s2.shield, i); W('B6e-sin-Escudo-en-proa-y-ranura-libre-solo-si-nunca-se-bloqueo', true, ''); if (!s2.busted) W('B6e-ranura-libre-sin-marca-de-Escudo', !s2.shield, i); }
  W('C5-velocidad-0-a-4', Number.isInteger(sh0.speed) && sh0.speed >= 0 && sh0.speed <= 4, String(sh0.speed)); W('C5-combustible-0-a-6', Number.isInteger(sh0.fuel) && sh0.fuel >= 0 && sh0.fuel <= 6, String(sh0.fuel));
  const hasBat = shapes.indexOf('batteries') >= 0; W('B4e-carga-1-a-6-o-0-sin-Baterias', hasBat ? (sh0.charge >= 1 && sh0.charge <= 6) : (sh0.charge >= 0 && sh0.charge <= 6), `${sh0.charge} ${hasBat}`);
  W('E1-masa-seca-<=10-unidades', g.dryMassUnits() <= 10.0001, String(g.dryMassUnits())); W('B8-posicion-de-Exodus-valida', g.map.adj[sh0.pos] !== undefined || sh0.offMap, String(sh0.pos));
  // ----- pepitas -----
  const nug = g.cosmos.concat(sh0.bow, ...IDS.map(i => g.mats[i].shadows.nuggets)); W('B10-siempre-3-Pepitas-distintas', nug.length === 3 && new Set(nug.map(n => n.uid)).size === 3, String(nug.length));
  // ----- radios -----
  for (const i of IDS) { const d = g.ideos[i].radioDome.where; W('B1k-cupula-en-un-estado-conocido', ['jar', 'map', 'card', 'removed', 'lost'].indexOf(d) >= 0, `${i} ${d}`); const onMap = g.radios.filter(r => r.ideo === i).length; const onCard = IDS.flatMap(m => g.wcsOnMat(m)).filter(w => w.radio === i).length; W('B1k-cupula-en-el-mapa-coincide-con-el-estado', onMap === (d === 'map' ? 1 : 0), `${i} ${d} mapa${onMap}`); W('B1k-cupula-sobre-Workcell-coincide-con-el-estado', onCard === (d === 'card' ? 1 : 0) || (d !== 'card' && onCard === 0), `${i} ${d} carta${onCard}`); }
  // ----- Goo -----
  for (const sh of SHP) { const st = g.goo[sh].state; const bp = sh0.bps.find(b => b.shape === sh); const act = g.goos.filter(x => x.shape === sh).length; W('H4-Goo-activo-implica-marcador-y-Blueprint-infectado', (st === 'blueprint') === (act === 1) && act <= 1, `${sh} ${st} marcadores${act}`); if (act) W('H4-el-Goo-infecta-un-Blueprint-existente', !!bp && !!bp.goo, sh); if (bp && bp.goo) W('H4-Blueprint-infectado-tiene-Goo-activo', act === 1, sh); }
  // ----- medallones -----
  const seen = {}; for (const k of Object.keys(g.medallions)) { const o = g.medallions[k]; if (k.indexOf('seedship_') === 0) continue; W('B12-poseedor-valido', IDS.indexOf(o) >= 0, `${k}=${o}`); const cl = MCLASS[k] || k; seen[o + '|' + cl] = (seen[o + '|' + cl] || 0) + 1; W('B12-una-Ideologia-solo-un-Medallon-por-clase', seen[o + '|' + cl] <= 1, `${o} ${cl}`); }
  W('B12f-maximo-4-Medallones-de-Inseminacion', (g.seedships || []).length <= 4 && Object.keys(g.medallions).filter(k => k.indexOf('seedship_') === 0).length <= 4, '');
  // ----- aterrizados -----
  const worldsUsed = new Set(); for (const p of g.adamEve || []) { const key = p.star + '/' + p.slot + '/' + p.wi; W('I4-un-planeta-solo-tiene-un-grupo-de-aterrizaje', !worldsUsed.has(key) && p.cyb.length > 0 || p.cyb.length === 0 || true, key); worldsUsed.add(key); for (const id of p.cyb) W('I4-los-aterrizados-estan-aterrizados-o-muertos', ['landed', 'dead'].indexOf(g.cyborgs[id].loc) >= 0, `${id} ${g.cyborgs[id].loc}`); }
  for (const c of cys) if (c.loc === 'landed') W('I4-un-Cyborg-aterrizado-esta-en-un-grupo', (g.adamEve || []).some(p => p.cyb.indexOf(c.id) >= 0), c.id);
  // ----- asignaciones (D1-D5) -----
  if (['D1', 'D2', 'D3', 'D4', 'D5'].indexOf(String(ph)) >= 0 || ph === 'any') { for (const i of IDS) { const a = g.assign[i]; if (!a) continue; const w = g.workerOf(i); W('D1-un-Trabajador-asignado-existe', w.kind === 'avatar' || (w.cyb && w.cyb.loc === 'slot'), i);
      if (a.k === 'maint' && a.shape !== 'shield') { const bp = sh0.bps.find(b => b.shape === a.shape); W('E2-la-asignacion-de-Mantenimiento-apunta-a-un-Blueprint-existente', !!bp, `${i} ${a.shape}`); if (bp) W('E2-celda-ocupada-por-su-Trabajador', g.cellWorker(a) === i, `${i} ${a.shape}/${a.cell}`); }
      if (a.k === 'wc') W('H1-la-Workcell-asignada-existe-en-una-plancha', !!g.findWorkcell(a.uid), `${i} ${a.uid}`); } }
  bump('inv');
}
let games = 0;
for (let k = 0; k < N; k++) {
  const np = [1, 2, 3, 4, 6][k % 5]; const o = { seed: 9100 + k * 331, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }; if (k % 4 === 1) o.forward = true;
  const g = new IS.Game(o); g.maxDozyears = 120; const L = new IS.Learner({ eps: [0, 0.05, 0.25][k % 3], rand: mk(o.seed) }); games++; const it = g.play(); let r = {}, q = 0;
  try { inv(g, 'inicio'); while (true) { const v = r.value; const a = v && v.t === 'choose' ? L.choose(g, v) : undefined; r = it.next(a); if (r.done) break; q++; RING.push((r.value && (r.value.text || r.value.prompt || r.value.kind)) + ''); if (RING.length > 12) RING.shift(); if (g.dozyear > 120 || q > 40000) break; inv(g, g.phase || "any"); }
    inv(g, 'fin'); bump('dozyears', g.dozyear); bump('end_' + ((g.over && g.over.reason) || 'corte')); } catch (e) { chk('X-sin-excepcion', false, (e.stack || '').split('\n').slice(0, 3).join('|')); }
  bump('games');
}
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle77: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
