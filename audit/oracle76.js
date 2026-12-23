// ORÁCULO 76 de Interstellar — SEÑALES DE RADIO A LA TIERRA: colocación/lanzamiento (G1e, H1k, E2/ISE03 «Reber Nozzle», ISB09 «Laser-Comm»), D5a movimiento de 12 espacios, medalla Comunicación «Pálido Punto Azul» (B12d) y Earth Data (C4b, ISW01).
// Modelo propio desde el reglamento (D5a, G1e, H1k, B12d, glosario Earth Data):
//  D5a: en orden de impulso (Individualidad, Libertad, Honor, Unidad, Autoridad, Igualdad) cada cúpula sobre el mapa se mueve 12 espacios por el camino más corto hacia Sol. Si llega a Sol: la cúpula se retira del juego, el dueño recibe la medalla de Comunicación (la tiene el ÚLTIMO en llegar; con varias a la vez, el último en el orden de impulso) y voltea sus Earth Data.
//  H1k: el primer Tiro de Workcell con éxito lanza la cúpula (una sola vez): se pone en la posición de Exodus y se mueve en la misma fase D5a. Si la carta ya no está en una ranura no hay lanzamiento.
//  Reber Nozzle (ISE03): si el motor NO está ignitado, mueve una cúpula de radio de una Workcell a la posición de Exodus (si hay varias elige el Ingeniero Jefe). Laser-Comm (ISB09): baterías −1 (nunca con carga 1) y se coloca TU cúpula disponible (en Jars) en Exodus.
//  Quantum Computing (ISW01, lado O): voltea todos los Earth Data sin ganar la medalla (un Earth Data perdido con los Ricettacolos no existe).
// LÍMITES: (1) con varios caminos más cortos hacia Sol se acepta cualquiera de longitud exacta (el reglamento no elige); (2) un Earth Data perdido (Jars, E4) no se voltea por la radio; (3) Laser-Comm exige la carga antes de comprobar la cúpula (sin efecto en ambos casos fallidos); (4) las cartas con el icono Tierra y la elección de la cúpula al investigar se cubren en el oráculo 61.
// Uso: node audit/oracle76.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 1500;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 7676; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const drive = (it, answer) => { let r = it.next(), n = 0; const asked = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); v._c = answer(v); r = it.next(v._c); } else r = it.next(); } return { asked, ret: r.value }; };
const newG = seed => { const np = [2, 3, 6][seed % 3]; return new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); };
const base = newG(1); const ADJ = base.map.adj; const ALL = base.map.nodes.map(n => n.id); const SOL = base.map.nodes.find(n => n.name === 'Sol').id;
const bfs = a => { const d = { [a]: 0 }; const q = [a]; while (q.length) { const x = q.shift(); for (const y of ADJ[x]) if (d[y] === undefined) { d[y] = d[x] + 1; q.push(y); } } return d; };
const DS = bfs(SOL);
// ---------- A: D5a ----------
for (let k = 0; k < N; k++) {
  const g = newG(1 + k % 9); bump('A'); g.medallions = rnd() < 0.5 ? { paleBlueDot: pick(IDS) } : {}; if (rnd() < 0.3) g.medallions.champion = pick(IDS);
  const mine = IDS.filter(() => rnd() < 0.45); g.radios = mine.map(i => { const near = rnd() < 0.45 ? ALL.filter(n => DS[n] <= 14) : ALL; return { ideo: i, pos: rnd() < 0.05 ? SOL : pick(near) }; });
  for (const i of IDS) { g.ideos[i].radioDome = { where: mine.indexOf(i) >= 0 ? 'map' : pick(['jar', 'card', 'removed', 'lost']) }; const ed = g.earthData[i]; ed.lost = rnd() < 0.2; ed.faceup = !ed.lost && rnd() < 0.3; }
  const pre = g.radios.map(r => ({ ideo: r.ideo, pos: r.pos })); const preEd = {}; for (const i of IDS) preEd[i] = { faceup: g.earthData[i].faceup, lost: g.earthData[i].lost }; const preMed = Object.assign({}, g.medallions); const preDome = {}; for (const i of IDS) preDome[i] = g.ideos[i].radioDome.where;
  try { drive(g.moveRadios(), v => v.options[0].v); } catch (e) { chk('X-excepcion-A', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  const arrivals = []; for (const r of pre) { const d0 = DS[r.pos]; const now = g.radios.find(x => x.ideo === r.ideo);
    if (d0 <= 12) { arrivals.push(r.ideo); chk('D5a-llega-a-Sol-y-se-retira-la-cupula', !now && g.ideos[r.ideo].radioDome.where === 'removed', `${r.ideo} d${d0}`); }
    else { const dn = bfs(r.pos); chk('D5a-avanza-exactamente-12-espacios-hacia-Sol-por-un-camino-mas-corto', !!now && DS[now.pos] === d0 - 12 && dn[now.pos] === 12, `${now && now.pos} d${d0}→${now && DS[now.pos]}`); chk('D5a-la-cupula-sigue-en-el-mapa', g.ideos[r.ideo].radioDome.where === 'map', ''); bump('moved'); } }
  chk('D5a-no-se-pierden-ni-aparecen-cupulas', g.radios.length === pre.length - arrivals.length, `${g.radios.length} vs ${pre.length - arrivals.length}`);
  const last = arrivals.length ? arrivals[arrivals.length - 1] : null; chk('B12d-medalla-Comunicacion-al-ULTIMO-en-llegar-segun-el-orden-de-impulso', last ? g.medallions.paleBlueDot === last : g.medallions.paleBlueDot === preMed.paleBlueDot, `${g.medallions.paleBlueDot} vs ${last || preMed.paleBlueDot}`);
  chk('B12d-no-cambia-otros-medallones', g.medallions.champion === preMed.champion, '');
  for (const i of IDS) { const arr = arrivals.indexOf(i) >= 0; const expF = preEd[i].faceup || (arr && !preEd[i].lost); chk('C4b-Earth-Data-se-voltea-solo-si-llega-y-no-esta-perdido', g.earthData[i].faceup === expF && g.earthData[i].lost === preEd[i].lost, `${i} arr${arr} ${JSON.stringify(preEd[i])} → ${g.earthData[i].faceup}`); if (!arr && mine.indexOf(i) < 0) chk('D5a-las-otras-cupulas-no-cambian', g.ideos[i].radioDome.where === preDome[i], ''); }
  if (arrivals.length > 1) bump('multi'); if (arrivals.length) bump('arrive'); if (arrivals.length && preEd[arrivals[0]].lost) bump('arriveLost'); if (SOL && pre.some(r => r.pos === SOL)) bump('atSol');
}
// ---------- B: lanzamiento por Tiro de Workcell (H1k) ----------
for (let k = 0; k < N; k++) {
  const g = newG(20 + k % 9); bump('B'); g.radios = []; const i = pick(IDS); g.ship.pos = pick(ALL); const hasDome = rnd() < 0.8; const onMat = rnd() < 0.8; const card = g.decks.life.shift(); card.radio = hasDome ? i : null; g.ideos[i].radioDome = { where: hasDome ? 'card' : 'jar' };
  if (onMat) g.placeWorkcell(card, pick(IDS), pick([0, 1])); const pre = g.radios.length;
  drive(g.launchRadio(card), v => v.options[0].v);
  if (hasDome && onMat) { chk('H1k-se-lanza-la-cupula-en-la-posicion-de-Exodus', g.radios.length === 1 && g.radios[0].ideo === i && g.radios[0].pos === g.ship.pos && g.ideos[i].radioDome.where === 'map' && !card.radio, ''); drive(g.launchRadio(card), v => v.options[0].v); chk('G1e-la-cupula-solo-se-envia-una-vez', g.radios.length === 1, ''); bump('launch'); }
  else { chk('H1k-sin-cupula-o-sin-ranura-no-hay-lanzamiento', g.radios.length === pre && (hasDome ? card.radio === i : true), ''); bump(hasDome ? 'offMat' : 'noDome'); }
}
// ---------- C: Reber Nozzle (ISE03) ----------
for (let k = 0; k < N; k++) {
  const g = newG(40 + k % 9); bump('C'); g.radios = []; g.ship.pos = pick(ALL); g.ship.ignitedNow = rnd() < 0.35; const chief = pick(IDS); const cards = [];
  for (const i of IDS) if (rnd() < 0.35) { const c = g.decks[pick(['life', 'jars', 'engine'])].shift(); const m = pick(IDS); const sl = g.mats[m].slots.findIndex(s => !s.busted && !s.cyb && s.wcs.length < 2); if (sl >= 0) { g.placeWorkcell(c, m, sl); c.radio = i; g.ideos[i].radioDome = { where: 'card' }; cards.push(c); } }
  const salt = ri(0, 99); let res; try { res = drive(g.applyCardEffect({ id: 'ISE03', t: 'Reber', nugget: 0 }, chief, {}), v => v.options[salt % v.options.length].v); } catch (e) { chk('X-excepcion-C', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  if (g.ship.ignitedNow || !cards.length) { chk('ISE03-con-motor-ignitado-o-sin-cupulas-no-hace-nada', g.radios.length === 0 && res.asked.length === 0 && cards.every(c => c.radio), ''); bump(g.ship.ignitedNow ? 'cIgn' : 'cNone'); continue; }
  chk('ISE03-pregunta-al-Ingeniero-Jefe-solo-si-hay-varias', cards.length > 1 ? (res.asked.length === 1 && res.asked[0].kind === 'radioCard' && res.asked[0].who === chief && res.asked[0].options.length === cards.length) : res.asked.length === 0, `${res.asked.length}`);
  const moved = cards.filter(c => !c.radio); chk('ISE03-mueve-exactamente-UNA-cupula-a-la-posicion-de-Exodus', moved.length === 1 && g.radios.length === 1 && g.radios[0].ideo === (cards.find(c => !c.radio) ? [...IDS].find(i => g.ideos[i].radioDome.where === 'map') : null) && g.radios[0].pos === g.ship.pos, `${moved.length} ${g.radios.length}`); if (cards.length > 1) bump('cMany'); else bump('cOne');
}
// ---------- D: Laser-Comm (ISB09) ----------
for (let k = 0; k < N; k++) {
  const g = newG(60 + k % 9); bump('D'); g.radios = []; g.ship.pos = pick(ALL); g.ship.charge = ri(1, 6); const ch = pick(IDS); const where = pick(['jar', 'jar', 'map', 'card', 'removed', 'lost']); g.ideos[ch].radioDome = { where }; const c0 = g.ship.charge;
  drive(g.applyCardEffect({ id: 'ISB09', t: 'Laser', nugget: 0 }, ch, {}), v => v.options[0].v);
  if (c0 - 1 >= 1 && where === 'jar') { chk('ISB09-baterias-1-y-cupula-propia-en-Exodus', g.ship.charge === c0 - 1 && g.radios.length === 1 && g.radios[0].ideo === ch && g.radios[0].pos === g.ship.pos && g.ideos[ch].radioDome.where === 'map', ''); bump('laser'); }
  else { chk('ISB09-sin-carga-o-sin-cupula-libre-no-pasa-nada', g.ship.charge === c0 && g.radios.length === 0 && g.ideos[ch].radioDome.where === where, `${c0} ${where}`); bump(c0 - 1 < 1 ? 'laserNoCharge' : 'laserNoDome'); }
}
// ---------- E: Quantum Computing ----------
for (let k = 0; k < N; k++) {
  const g = newG(80 + k % 9); bump('E'); const pre = {}; for (const i of IDS) { const ed = g.earthData[i]; ed.lost = rnd() < 0.25; ed.faceup = !ed.lost && rnd() < 0.4; pre[i] = { f: ed.faceup, l: ed.lost }; } const med = Object.assign({}, g.medallions);
  drive(g._FOOL['ISW01:O'].call(g, pick(IDS), {}, {}), v => v.options[0].v);
  for (const i of IDS) chk('ISW01-voltea-todos-los-Earth-Data-existentes', g.earthData[i].faceup === (pre[i].f || !pre[i].l), `${i} ${JSON.stringify(pre[i])} → ${g.earthData[i].faceup}`);
  chk('ISW01-sin-Medallon-de-difusion', JSON.stringify(g.medallions) === JSON.stringify(med), '');
}
const covMin = (k, f) => N < 1000 || (cnt[k] || 0) >= N * f; for (const [k, f] of [['moved', 0.2], ['arrive', 0.15], ['multi', 0.01], ['arriveLost', 0.005], ['atSol', 0.02], ['launch', 0.4], ['offMat', 0.05], ['noDome', 0.05], ['cIgn', 0.2], ['cNone', 0.01], ['cMany', 0.1], ['cOne', 0.05], ['laser', 0.2], ['laserNoCharge', 0.02], ['laserNoDome', 0.1]]) chk('COBERTURA-' + k, covMin(k, f), `${k}=${cnt[k] || 0}`);
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle76: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
