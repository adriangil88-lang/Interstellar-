// ORÁCULO 62 de Interstellar — D5a SEÑALES DE RADIO A LA TIERRA (G1e, H1k, B12d, C4b), ISB09 Laser-Comm e ISE03 Reber Nozzle. Modelo propio escrito desde el reglamento.
//  D5a: «En orden de impulso, cada cúpula puesta en el mapa se mueve 12 espacios por la distancia MÁS CORTA hacia Sol. Si llega a Sol se recibe la Medalla de Comunicación (B12d).
//        Retira tu cúpula del juego y voltea tus Earth Data (C4b).» B12d: «El ÚLTIMO que envía una señal a Sol» (con varias a la vez, el último en el orden de impulso).
//  ISB09: descarga 1 paso las baterías y coloca TU cúpula disponible en la posición de Exodus. ISE03: si el motor no está encendido, mueve una cúpula que esté sobre una Workcell a la posición de Exodus.
// LÍMITES: (1) cuando hay varios caminos igual de cortos el reglamento no elige; la posición exacta no tiene efecto (solo importa la distancia a Sol); el oráculo comprueba la distancia, no el camino;
//          (2) que el Tiro Workcell sea «con éxito» lo decide D3 (oráculos 3x/50); aquí se verifica el lanzamiento resultante (`launchRadio`) y, por invariantes, las partidas reales;
//          (3) «tu» cúpula de ISB09 se modela como la del Ingeniero Jefe que ejecuta el impacto.
// Uso: node audit/oracle62.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 3000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 6262; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };
const run = (it, answer) => { let r = it.next(), n = 0; const asked = [], said = []; while (!r.done) { if (++n > 2000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else { if (v && v.t === 'announce') said.push(v); r = it.next(); } } return { asked, said }; };
const g0 = new IS.Game({ seed: 1, players: 3, ai: [0, 1, 2] });
const adj = g0.map.adj, sol = g0.map.sol; const nodes = Object.keys(adj).map(Number);
const dist = (a, b) => { const d = { [a]: 0 }; let fr = [a]; while (fr.length && !(b in d)) { const nx = []; for (const n of fr) for (const m of adj[n]) if (!(m in d)) { d[m] = d[n] + 1; nx.push(m); } fr = nx; } return b in d ? d[b] : null; };
const dSol = Object.fromEntries(nodes.map(n => [n, dist(n, sol)])); const cnt = {};
// ---------- A: D5a movimiento de cúpulas ----------
for (let k = 0; k < N; k++) {
  const g = new IS.Game({ seed: 100 + (k % 7), players: [2, 3, 6][k % 3], ai: [0, 1, 2, 3, 4, 5].slice(0, [2, 3, 6][k % 3]) });
  g.medallions = {}; if (rnd() < 0.5) g.medallions.paleBlueDot = pick(IDS);
  const rs = []; const used = IDS.filter(() => rnd() < 0.6); const reach = nodes.filter(n => dSol[n] != null);
  for (const id of IDS) { g.ideos[id].radioDome = { where: 'jar' }; g.earthData[id] = g.earthData[id] || { t: 'x' }; g.earthData[id].faceup = rnd() < 0.2; g.earthData[id].lost = rnd() < 0.15; }
  for (const id of used) { const pos = rnd() < 0.5 ? pick(reach.filter(n => dSol[n] <= 12)) : pick(reach); rs.push({ ideo: id, pos }); g.ideos[id].radioDome = { where: 'map' }; }
  g.radios = rs.map(r => Object.assign({}, r)); const ed0 = Object.fromEntries(IDS.map(i => [i, { f: g.earthData[i].faceup, l: !!g.earthData[i].lost }])); const med0 = g.medallions.paleBlueDot;
  let res; try { res = run(g.moveRadios(), v => v.options[0].v); } catch (e) { chk('X-A-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } cnt.A = (cnt.A || 0) + 1;
  const arrivals = rs.filter(r => dSol[r.pos] <= 12).map(r => r.ideo).sort((a, b) => IDS.indexOf(a) - IDS.indexOf(b)); if (arrivals.length) cnt.arr = (cnt.arr || 0) + 1; if (arrivals.length > 1) cnt.multi = (cnt.multi || 0) + 1; if (rs.some(r => dSol[r.pos] > 12)) cnt.far = (cnt.far || 0) + 1;
  for (const r of rs) { const left = g.radios.find(x => x.ideo === r.ideo);
    if (dSol[r.pos] <= 12) { chk('D5a-llega-a-Sol-y-sale-del-mapa', !left, `${r.ideo} d=${dSol[r.pos]}`); chk('D5a-la-cupula-se-RETIRA-del-juego', g.ideos[r.ideo].radioDome.where === 'removed', JSON.stringify(g.ideos[r.ideo].radioDome)); }
    else { chk('D5a-avanza-12-espacios-por-camino-mas-corto', left && dist(r.pos, left.pos) === 12 && dSol[left.pos] === dSol[r.pos] - 12, `${r.pos}->${left && left.pos} d ${dSol[r.pos]}`); chk('D5a-la-cupula-sigue-en-el-mapa', g.ideos[r.ideo].radioDome.where === 'map', ''); } }
  chk('B12d-Medalla-de-Comunicacion-al-ultimo-en-el-orden-de-impulso', g.medallions.paleBlueDot === (arrivals.length ? arrivals[arrivals.length - 1] : med0), `${g.medallions.paleBlueDot} esperado ${arrivals.length ? arrivals[arrivals.length - 1] : med0}`);
  for (const i of IDS) { const arr = arrivals.indexOf(i) >= 0; chk('C4b-las-Earth-Data-se-voltean-solo-si-llega-y-no-estan-perdidas', g.earthData[i].faceup === (ed0[i].f || (arr && !ed0[i].l)), `${i}`); }
  chk('D5a-un-anuncio-por-llegada', res.said.length === arrivals.length, `${res.said.length} vs ${arrivals.length}`);
  chk('D5a-ninguna-pregunta', res.asked.length === 0, '');
  chk('D5a-conservacion-de-cupulas', g.radios.length === rs.length - arrivals.length, '');
}
// ---------- B: ISB09 Laser-Comm e ISE03 Reber Nozzle ----------
for (let k = 0; k < N; k++) {
  const g = new IS.Game({ seed: 200 + (k % 5), players: 3, ai: [0, 1, 2] }); g.radios = []; const ch = pick(IDS); const pos = pick(nodes); g.ship.pos = pos;
  for (const id of IDS) g.ideos[id].radioDome = { where: pick(['jar', 'jar', 'map', 'card', 'removed']) };
  // ISB09
  { const can = rnd() < 0.7; let dis = 0; g.canDischarge = n => can; g.discharge = n => { dis += n; }; const want = can && g.ideos[ch].radioDome.where === 'jar'; const R = g._EFFECT ? g._EFFECT : null; const f = R && R.ISB09;
    if (f) { run(f.call(g, ch, {}, {}), v => v.options[0].v); cnt.B1 = (cnt.B1 || 0) + 1;
      chk('ISB09-descarga-1-paso-solo-si-hay-baterias-y-cupula', dis === (want ? 1 : 0), `${dis} ${want}`); chk('ISB09-la-cupula-del-Ingeniero-sale-en-la-posicion-de-Exodus', want ? (g.radios.length === 1 && g.radios[0].ideo === ch && g.radios[0].pos === pos && g.ideos[ch].radioDome.where === 'map') : g.radios.length === 0, JSON.stringify(g.radios)); } else chk('X-ISB09-existe', false, 'sin g._EFFECT.ISB09'); }
  // ISE03
  { const g2 = g; g2.radios = []; for (const id of IDS) g2.ideos[id].radioDome = { where: 'jar' }; const cards = []; for (const id of IDS) if (rnd() < 0.4) { const w = { uid: 'w' + id, t: 'W' + id, radio: id }; g2.ideos[id].radioDome = { where: 'card', uid: w.uid }; cards.push(w); }
    const lockedAll = IDS.flatMap(i => g2.wcsOnMat(i)); g2.wcsOnMat = i => cards.filter(c => c.radio === i); g2.ship.ignitedNow = rnd() < 0.3; const ig = g2.ship.ignitedNow;
    const origR = Object.fromEntries(cards.map(c => [c.uid, c.radio])); const f = g._EFFECT && g._EFFECT.ISE03; if (f) { const salt = ri(0, 99); const r = run(f.call(g2, ch, {}, {}), v => { const vs = v.options.map(o => o.v.uid).sort(); return v.options.find(o => o.v.uid === vs[hash('r' + salt) % vs.length]).v; }); cnt.B2 = (cnt.B2 || 0) + 1;
      if (ig || !cards.length) chk('ISE03-motor-encendido-o-sin-cupulas-no-hace-nada', g2.radios.length === 0 && cards.every(c => c.radio), `${ig} ${cards.length}`);
      else { const sorted = cards.map(c => c.uid).sort(); const pickU = cards.length === 1 ? cards[0].uid : sorted[hash('r' + salt) % sorted.length]; const c = cards.find(x => x.uid === pickU); const wantIdeo = origR[c.uid];
        chk('ISE03-pregunta-solo-si-hay-varias-cupulas', r.asked.length === (cards.length > 1 ? 1 : 0), `${r.asked.length}`); chk('ISE03-la-cupula-elegida-sale-en-la-posicion-de-Exodus', g2.radios.length === 1 && g2.radios[0].ideo === wantIdeo, JSON.stringify(g2.radios));
        chk('ISE03-la-carta-pierde-la-cupula-y-queda-en-el-mapa', g2.radios.length === 1 && g2.radios[0].pos === pos && c.radio === null && g2.ideos[g2.radios[0].ideo].radioDome.where === 'map', ''); } } else chk('X-ISE03-existe', false, 'sin g._EFFECT.ISE03'); }
}
// ---------- B3: lanzamiento H1k ----------
for (let k = 0; k < N; k++) {
  const g = new IS.Game({ seed: 300 + (k % 5), players: 3, ai: [0, 1, 2] }); g.radios = []; const ide = pick(IDS); g.ship.pos = pick(nodes); const onMat = rnd() < 0.7; const hasDome = rnd() < 0.7;
  const card = { uid: 'L' + k, t: 'L', radio: hasDome ? ide : null }; if (onMat) { const s = g.mats[pick(IDS)].slots[0]; s.busted = false; s.cyb = null; s.wcs = [card]; card.mat = 'x'; }
  g.findWorkcell = u => onMat && u === card.uid ? { card, mat: 'x', slot: 0 } : null; g.ideos[ide].radioDome = hasDome ? { where: 'card', uid: card.uid } : { where: 'jar' };
  const r = run(g.launchRadio(card), v => v.options[0].v); cnt.B3 = (cnt.B3 || 0) + 1; const launch = hasDome && onMat;
  chk('H1k-el-Tiro-Workcell-con-exito-lanza-la-cupula-en-la-posicion-de-Exodus', launch ? (g.radios.length === 1 && g.radios[0].ideo === ide && g.radios[0].pos === g.ship.pos && card.radio === null && g.ideos[ide].radioDome.where === 'map' && r.said.length === 1) : (g.radios.length === 0 && r.said.length === 0 && (card.radio === (hasDome ? ide : null))), JSON.stringify(g.radios));
  if (launch) { const r2 = run(g.launchRadio(card), v => v.options[0].v); chk('G1e-la-cupula-se-lanza-una-sola-vez', g.radios.length === 1 && r2.said.length === 0, ''); }
}
// ---------- C: invariantes en partidas reales (cúpulas) ----------
{ let checks = 0, bad = 0; for (let k = 0; k < Math.min(24, Math.max(8, N / 125 | 0)); k++) { const np = [1, 2, 3, 6][k % 4]; const g = new IS.Game({ seed: 9300 + k, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 24; const orig = g.moveRadios.bind(g); const lr = g.launchRadio.bind(g); g.launchRadio = function* (c) { const had = !!c.radio && !!g.findWorkcell(c.uid); const n0 = g.radios.length; yield* lr(c); cnt.launchCalls = (cnt.launchCalls || 0) + 1; if (had) { cnt.launched = (cnt.launched || 0) + 1; if (g.radios.length !== n0 + 1) bad++; } }; const d3 = g.phaseD3.bind(g); g.phaseD3 = function* () { for (const id of IDS) { const w = g.wcsOnMat(id).find(x => !x.radio); if (w && g.ideos[id].radioDome.where === 'jar' && rnd() < 0.7) { w.radio = id; g.ideos[id].radioDome = { where: 'card', uid: w.uid }; } } yield* d3(); };
    g.moveRadios = function* () { yield* orig(); for (const id of IDS) { const d = g.ideos[id].radioDome; const onMap = g.radios.filter(r => r.ideo === id).length; const onCard = IDS.flatMap(i => g.wcsOnMat(i)).filter(w => w.radio === id).length; checks++;
        const okState = (d.where === 'map' && onMap === 1 && onCard === 0) || (d.where === 'card' && onMap === 0 && onCard === 1) || (['jar', 'lost', 'removed'].indexOf(d.where) >= 0 && onMap === 0 && onCard === 0); if (!okState) bad++; if (d.where === 'map') cnt.mapSeen = (cnt.mapSeen || 0) + 1; if (d.where === 'removed') cnt.removedSeen = (cnt.removedSeen || 0) + 1; } };
    const L = new IS.Learner({ eps: 0.3, rand: mk(11 + k) }); const it = g.play(); let r = it.next(), q = 0; while (!r.done && q++ < 60000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); } }
  chk('H1k-D3-lanza-cupulas-en-partidas-reales', N < 1000 ? (cnt.launchCalls || 0) > 0 : (cnt.launched || 0) > 0, JSON.stringify(cnt)); chk('H1k/D5a-en-partidas-reales-cada-cupula-esta-en-un-solo-sitio', bad === 0 && checks > 0, `${bad}/${checks}`); cnt.C = checks; }
chk('cobertura', N < 1000 || ((cnt.A || 0) > 500 && (cnt.arr || 0) > 200 && (cnt.multi || 0) > 50 && (cnt.far || 0) > 200 && (cnt.B1 || 0) > 500 && (cnt.B2 || 0) > 500 && (cnt.B3 || 0) > 500), JSON.stringify(cnt));
console.log(`oracle62: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
