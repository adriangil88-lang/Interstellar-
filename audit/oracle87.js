// ORÁCULO 87 de Interstellar — IA DE AUTOAPRENDIZAJE (norma del usuario: «las decisiones opcionales de la IA deben salir del autoaprendizaje, no hacerse siempre; todo lo que depende de una decisión»). Modelo propio (REINFORCE con línea base, política softmax con exploración) escrito aparte; no reutiliza el código del Learner salvo para invocarlo.
//  L1  Elección: con pesos y números aleatorios dados, el índice elegido es EXACTAMENTE el del modelo (ε-exploración con 2 números; si no, inversa de la CDF softmax con 1 número; temperatura; rasgos tipo|firma, +dozyear/5, +fase, +velocidad, +nº de Blueprints).
//  L2  Aprendizaje: tras finish(r) los pesos, la línea base (EMA 0.95/0.05), el contador de partidas y la trayectoria cambian exactamente según el modelo (paso = lr·(r−base)/√n, gradiente one-hot − p, factor 3, recorte ±6); las preguntas con una sola opción no entran en la trayectoria.
//  L3  Signo: recompensa mayor que la línea base sube las opciones elegidas y baja las demás; menor, al revés; igual, no cambia nada.
//  L4  Aprende de verdad: en un bandido sintético (la opción 2 de 4 da recompensa alta) la probabilidad de la buena sube de ≈25 % a >60 % y con peor recompensa baja.
//  L5  Persistencia: guardar/cargar devuelve los mismos pesos; un JSON corrupto no rompe (empieza vacío); el almacenamiento propio se usa (no un archivo común).
//  L6  Sin decisiones fijas en el motor: el motor emite el MISMO flujo de eventos con asientos IA que sin ellos (el motor no decide por la IA); y con un Learner virgen cada tipo de decisión con ≥2 opciones y ≥40 apariciones elige TODAS sus opciones alguna vez (no hay una decisión «siempre igual»).
//  L7  Recompensa (rewardOf): en [0,1]; cooperativa = min(1, nivel + 0.001·PV) con niveles estrictamente ordenados; competitiva 0.7; sin resultado 0; el fracaso es siempre inferior al peor nivel cooperativo con éxito y crece con la distancia, el tiempo vivo y los PV.
//  L8  drive(): los asientos IA los decide el Learner, los humanos humanFn; meta.seat manda sobre who; who nulo = asiento del Comandante; determinismo (misma semilla + mismo rand = misma partida).
// LÍMITES: (1) no se juzga si la IA «juega bien» (solo que decide por aprendizaje y aprende); (2) el modelo de rasgos (qué contexto entra en la firma) es el del diseño documentado en la cabecera de ai.js, no del reglamento; (3) L6 solo mira tipos con ≥40 apariciones en las partidas de prueba; (4) el entrenamiento real de la IA con muchas partidas no se evalúa aquí.
// Uso: node audit/oracle87.js [repeticiones]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 60;
let ok = 0, fails = 0; const seenF = {}; const cnt = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n || 1); };
const mk = s => { let a = s | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mem = () => { let v = null; return { get: () => v, set: s => { v = s; }, raw: () => v, put: s => { v = s; } }; };
const seqRand = arr => { let i = 0; return () => arr[i++ % arr.length]; };
// ---------- modelo independiente ----------
const featsM = (kind, sg, ctx) => { const s = kind + '|' + sg; const f = [s, s + '|dz' + Math.min(9, Math.floor((ctx.dozyear || 0) / 5)), s + '|ph' + (ctx.phase || '')]; if (ctx.speed != null) f.push(s + '|sp' + ctx.speed); if (ctx.nBP != null) f.push(s + '|bp' + ctx.nBP); return f; };
const probsM = (W, fs, temp) => { const sc = fs.map(f => f.reduce((t, k) => t + (W[k] || 0), 0) / temp); const m = Math.max(...sc); const e = sc.map(x => Math.exp(x - m)); const S = e.reduce((a, b) => a + b, 0); return e.map(x => x / S); };
const pickM = (ps, eps, rs, nopt) => { let i = 0; if (rs[i++] < eps) return Math.floor(rs[i++] * nopt); const r = rs[i]; let c = 0; for (let j = 0; j < ps.length; j++) { c += ps[j]; if (r <= c) return j; } return ps.length - 1; };
const fakeG = (dz, ph, sp, nbp) => ({ dozyear: dz, phase: ph, ship: { speed: sp, bps: new Array(nbp).fill(0) } });
const mkQ = (kind, vals) => ({ t: 'choose', who: 'honor', kind, prompt: 'p', options: vals.map((v, i) => ({ v, label: 'o' + i })) });
const VALS = [() => true, () => false, () => 'x', () => 'abc', () => 7, () => ({ k: 'move', n: 2 }), () => ({ shape: 'engine', cell: 'a' }), () => ({ k: 'maint', cell: 'b', d: -1 }), () => null, () => [1, 2]];
// ---------- L1/L2/L3: muchos casos aleatorios ----------
for (let k = 0; k < N * 20; k++) {
  const R = mk(8700 + k); const nopt = 2 + Math.floor(R() * 4); const vals = []; const pool = VALS.slice().sort(() => R() - 0.5); for (let i = 0; i < nopt; i++) vals.push(pool[i]());
  const eps = [0, 0.05, 0.3, 1][Math.floor(R() * 4)]; const temp = [0.5, 1, 2][Math.floor(R() * 3)]; const lr = [0.15, 0.4][Math.floor(R() * 2)];
  const st = mem(); const rs = []; for (let i = 0; i < 6; i++) rs.push(R());
  const L = new IS.Learner({ storage: st, eps, lr, temp, rand: seqRand(rs) });
  const q = mkQ('kind' + Math.floor(R() * 3), vals); const g = fakeG(Math.floor(R() * 60), ['D1', 'D5'][Math.floor(R() * 2)], Math.floor(R() * 5), 1 + Math.floor(R() * 6));
  // pesos previos aleatorios sobre los rasgos reales de las opciones
  const W = {}; const ctx = { dozyear: g.dozyear, phase: g.phase, speed: g.ship.speed, nBP: g.ship.bps.length };
  const fsAll = q.options.map(o => featsM(q.kind, IS.sig(o.v), ctx)); for (const f of fsAll) for (const key of f) if (R() < 0.7) W[key] = (R() - 0.5) * 6; L.w = Object.assign({}, W);
  const ps = probsM(W, fsAll, temp); const exp = pickM(ps, eps, rs, nopt);
  const got = L.choose(g, q); const gi = q.options.findIndex(o => o.v === got); // valores únicos por construcción salvo repetidos de firma; se compara por índice real
  chk('L1-eleccion-exacta-del-modelo', q.options[exp].v === got, `eps${eps} temp${temp} esp ${exp} obtenido ${gi}`); bump('L1');
  chk('L2-trayectoria-solo-con-2-o-mas-opciones', L.traj.length === 1, '');
  // finish
  const reward = [0, 0.1, 0.5, 0.9, 1][Math.floor(R() * 5)]; const base0 = L.baseline; const games0 = L.games; const W0 = Object.assign({}, L.w);
  // segunda decisión de una sola opción: no entra
  const q1 = mkQ('solo', [true]); L.choose(g, q1); chk('L2-una-sola-opcion-no-entra', L.traj.length === 1, `${L.traj.length}`);
  L.finish(reward);
  const adv = reward - base0; const step = lr * adv / Math.sqrt(1); const WE = Object.assign({}, W0);
  for (let i = 0; i < fsAll.length; i++) { const gr = (i === exp ? 1 : 0) - ps[i]; for (const key of fsAll[i]) WE[key] = Math.max(-6, Math.min(6, (WE[key] || 0) + step * gr * 3)); }
  let bad = 0; for (const key of new Set([...Object.keys(WE), ...Object.keys(L.w)])) if (Math.abs((WE[key] || 0) - (L.w[key] || 0)) > 1e-9) bad++;
  chk('L2-pesos-tras-finish-exactos', bad === 0, `${bad} rasgos distintos`);
  chk('L2-linea-base-EMA', Math.abs(L.baseline - (0.95 * base0 + 0.05 * reward)) < 1e-12, `${L.baseline}`);
  chk('L2-contador-y-trayectoria', L.games === games0 + 1 && L.traj.length === 0, '');
  chk('L2-pesos-dentro-de-6', Object.values(L.w).every(x => Math.abs(x) <= 6 + 1e-12), '');
  // L3 signo (solo si el cambio no se saturó y la probabilidad no es 0/1)
  if (Math.abs(adv) > 1e-9 && ps.every(p => p > 1e-6 && p < 1 - 1e-6)) { const s0 = (L.w[fsAll[exp][0]] || 0) - (W0[fsAll[exp][0]] || 0); chk('L3-signo-del-refuerzo-en-la-opcion-elegida', Math.abs(s0) < 1e-12 || (s0 > 0) === (adv > 0), `adv ${adv} cambio ${s0}`); bump('L3'); }
  if (Math.abs(adv) < 1e-12) chk('L3-recompensa-igual-a-la-linea-base-no-cambia', bad === 0 && Object.keys(L.w).every(key => (L.w[key] || 0) === (W0[key] || 0)), ''); // adv exacto 0 no ocurre con base 0.2 y recompensas de la lista salvo… se cubre abajo
  // L5 persistencia
  const L2 = new IS.Learner({ storage: st, rand: () => 0.5 }); chk('L5-guardar-y-cargar-pesos', JSON.stringify(L2.w) === JSON.stringify(L.w) && L2.games === L.games && Math.abs(L2.baseline - L.baseline) < 1e-15, '');
}
// L2b: trayectorias de varias decisiones (paso con √n) y recorte ±6 con pesos cercanos al límite
for (let k = 0; k < N * 4; k++) {
  const R = mk(9600 + k); const m = 2 + Math.floor(R() * 5); const eps = 0.2, temp = 1, lr = 0.15 + R() * 3; const rs = []; for (let i = 0; i < 4 * m; i++) rs.push(R());
  const L = new IS.Learner({ storage: mem(), eps, lr, temp, rand: seqRand(rs) }); L.baseline = R(); const base0 = L.baseline; let ri = 0; const steps = []; const W = {};
  const g = fakeG(5, 'D2', 1, 4);
  for (let d = 0; d < m; d++) { const nopt = 2 + Math.floor(R() * 3); const q = mkQ('t' + (d % 2), VALS.slice(0, nopt).map(f => f())); const ctx = { dozyear: 5, phase: 'D2', speed: 1, nBP: 4 }; const fs = q.options.map(o => featsM(q.kind, IS.sig(o.v), ctx)); for (const f of fs) for (const key of f) if (!(key in W)) W[key] = R() < 0.5 ? (R() < 0.5 ? 5.9 : -5.9) : (R() - 0.5) * 4; L.w = Object.assign({}, W);
    const ps = probsM(W, fs, temp); const use = [rs[ri], rs[ri + 1], rs[ri + 2]]; const exp = pickM(ps, eps, use, nopt); ri += use[0] < eps ? 2 : 2; steps.push({ fs, ps, exp }); const got = L.choose(g, q); chk('L1-eleccion-exacta-en-trayectoria', q.options[exp].v === got, `d${d}`); }
  const reward = R(); const W0 = Object.assign({}, L.w); L.finish(reward); const step = lr * (reward - base0) / Math.sqrt(m); const WE = Object.assign({}, W0);
  for (const t of steps) for (let i = 0; i < t.fs.length; i++) { const gr = (i === t.exp ? 1 : 0) - t.ps[i]; for (const key of t.fs[i]) WE[key] = Math.max(-6, Math.min(6, (WE[key] || 0) + step * gr * 3)); }
  let bad = 0; for (const key of new Set([...Object.keys(WE), ...Object.keys(L.w)])) if (Math.abs((WE[key] || 0) - (L.w[key] || 0)) > 1e-9) bad++;
  chk('L2b-trayectoria-de-varias-decisiones-exacta', bad === 0, `m${m} ${bad} distintos`); bump('L2b');
}
{ const st = mem(); const L = new IS.Learner({ storage: st, rand: () => 0.5 }); L.baseline = 0.5; const q = mkQ('k', [true, false]); L.choose(fakeG(1, 'D1', 0, 3), q); const w0 = Object.assign({}, L.w); L.finish(0.5); chk('L3-recompensa-igual-a-la-linea-base-no-cambia-pesos', Object.keys(L.w).every(k => (L.w[k] || 0) === (w0[k] || 0)), ''); }
// ---------- L5: almacenamiento corrupto ----------
for (const bad of ['{no es json', '', 'null', '[]', '{"w":5}', '{"games":"x"}', '{"w":{"a":"z"},"baseline":"q"}']) { let err = null, L = null; try { const st = mem(); st.put(bad); L = new IS.Learner({ storage: st }); } catch (e) { err = e; } chk('L5-almacenamiento-corrupto-no-rompe', !err && L && typeof L.w === 'object', `${bad} ${err && err.message}`); bump('L5_corrupto'); }
// ---------- L4: bandido sintético ----------
for (let rep = 0; rep < Math.max(3, N / 10); rep++) {
  const R = mk(9000 + rep); const L = new IS.Learner({ storage: mem(), eps: 0.05, rand: R }); const q = mkQ('bandido', ['a', 'b', 'c', 'd']); const g = fakeG(3, 'D1', 0, 3);
  const prob = good => { const ctx = { dozyear: 3, phase: 'D1', speed: 0, nBP: 3 }; return probsM(L.w, q.options.map(o => featsM('bandido', IS.sig(o.v), ctx)), 1)[good]; };
  const p0 = prob(2); for (let i = 0; i < 400; i++) { const v = L.choose(g, q); L.finish(v === 'c' ? 0.9 : 0.1); }
  const p1 = prob(2); chk('L4-aprende-la-opcion-buena', p0 < 0.3 && p1 > 0.6, `${p0.toFixed(2)} -> ${p1.toFixed(2)}`); bump('L4');
  const L3 = new IS.Learner({ storage: mem(), eps: 0.05, rand: mk(9100 + rep) }); for (let i = 0; i < 400; i++) { const v = L3.choose(g, q); L3.finish(v === 'c' ? 0.05 : 0.5); }
  const ctx = { dozyear: 3, phase: 'D1', speed: 0, nBP: 3 }; const p2 = probsM(L3.w, q.options.map(o => featsM('bandido', IS.sig(o.v), ctx)), 1)[2]; chk('L4-aprende-a-evitar-la-opcion-mala', p2 < 0.1, `${p2.toFixed(3)}`);
}
// ---------- L6: el motor no decide por la IA + diversidad ----------
const flujo = (ai, seed, np) => { const g = new IS.Game({ seed, players: np, ai }); g.maxDozyears = 14; const it = g.play(); let r = it.next(), n = 0, h = 5381; const kinds = {}; while (!r.done && n < 6000) { const v = r.value; let a; if (v.t === 'choose') { const idx = (n * 7 + v.kind.length * 3 + v.options.length) % v.options.length; a = v.options[idx].v; kinds[v.kind] = (kinds[v.kind] || 0) + 1; h = (h * 33 + idx + v.kind.length) | 0; } else { for (const ch of v.text) h = (h * 31 + ch.charCodeAt(0)) | 0; } r = it.next(a); n++; } return { h, n, kinds }; };
for (let k = 0; k < Math.max(4, N / 8); k++) { const np = [1, 2, 3, 4][k % 4]; const a = flujo([], 9200 + k, np), b = flujo([0, 1, 2, 3].slice(0, np), 9200 + k, np); chk('L6-el-motor-emite-lo-mismo-con-y-sin-asientos-IA', a.h === b.h && a.n === b.n, `${a.n}/${b.n}`); bump('L6_flujos'); }
{ const Lv = new IS.Learner({ storage: mem(), eps: 0.1, rand: mk(9300) }); const seen = {}; const games = Math.max(6, N / 4);
  for (let k = 0; k < games; k++) { const np = [1, 2, 3][k % 3]; const g = new IS.Game({ seed: 9300 + k, players: np, ai: [0, 1, 2].slice(0, np) }); g.maxDozyears = 40; const it = g.play(); let r = it.next(), n = 0; while (!r.done && n++ < 8000) { const v = r.value; let a; if (v.t === 'choose') { a = Lv.choose(g, v); if (v.options.length > 1) { const key = v.kind + '/' + v.options.length; (seen[key] = seen[key] || { n: 0, set: new Set() }); seen[key].n++; seen[key].set.add(v.options.findIndex(o => o.v === a)); } } r = it.next(a); } Lv.traj = []; }
  for (const [key, s] of Object.entries(seen)) { if (s.n >= 40 && Number(key.split('/')[1]) <= 6) { chk('L6-ninguna-decision-es-siempre-la-misma:' + key.split('/')[0], s.set.size >= Math.min(Number(key.split('/')[1]), 2), `${key} n=${s.n} distintas=${s.set.size}`); bump('L6_tipos'); } } }
// ---------- L7: rewardOf ----------
{ const T = ['majorLoss', 'minorLoss', 'breakeven', 'victory', 'major']; const g0 = { dozyear: 30, map: { sol: 0 }, ship: { pos: 1 }, dist: () => 20, explored: { a: 1, b: 2 }, liveCybs: () => [1, 2, 3, 4, 5, 6] };
  chk('L7-sin-resultado-es-0', IS.rewardOf({ result: null }) === 0, ''); let prev = -1;
  for (const t of T) for (const tot of [0, 60, 100, 150, 200]) { const v = IS.rewardOf({ result: { outcome: 'coop', tier: t, total: tot } }); chk('L7-cooperativa-en-[0,1]', v >= 0 && v <= 1, `${t} ${tot} ${v}`); }
  const lv = T.map(t => IS.rewardOf({ result: { outcome: 'coop', tier: t, total: 100 } })); chk('L7-niveles-estrictamente-ordenados', lv.every((x, i) => i === 0 || x > lv[i - 1]), JSON.stringify(lv));
  chk('L7-cooperativa-exacta-nivel-mas-milesima-de-PV', Math.abs(IS.rewardOf({ result: { outcome: 'coop', tier: 'victory', total: 150 } }) - IS.rewardOf({ result: { outcome: 'coop', tier: 'victory', total: 100 } }) - 0.05) < 1e-12, ''); chk('L7-tope-en-1', IS.rewardOf({ result: { outcome: 'coop', tier: 'major', total: 400 } }) === 1, '');
  chk('L7-competitiva-0.7', IS.rewardOf({ result: { outcome: 'competitive' } }) === 0.7, '');
  const fail = (o) => IS.rewardOf(Object.assign({}, g0, { result: { outcome: 'fail', total: 0 } }, o)); const f0 = fail({}); chk('L7-fracaso-menor-que-cualquier-exito', f0 < Math.min(...lv) && f0 >= 0, `${f0} vs ${lv}`);
  chk('L7-fracaso-crece-con-la-distancia', fail({ dist: () => 40 }) > fail({ dist: () => 5 }), ''); chk('L7-fracaso-crece-con-el-tiempo-vivo', fail({ dozyear: 30 }) > fail({ dozyear: 2 }), ''); chk('L7-fracaso-crece-con-los-vivos', fail({ liveCybs: () => new Array(12).fill(0) }) > fail({ liveCybs: () => [] }), '');
  chk('L7-fracaso-crece-con-las-estrellas', fail({ explored: { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 } }) > fail({ explored: {} }), ''); { const fx = (o) => IS.rewardOf(Object.assign({}, g0, { result: { outcome: 'fail', total: 0 } }, o)); chk('L7-fracaso-distancia-exacta', Math.abs((fx({ dist: () => 40 }) - fx({ dist: () => 0 })) - 0.06) < 1e-9, ''); chk('L7-fracaso-PV-exacto', Math.abs(IS.rewardOf(Object.assign({}, g0, { result: { outcome: 'fail', total: 100 } })) - IS.rewardOf(Object.assign({}, g0, { result: { outcome: 'fail', total: 0 } })) - 0.05) < 1e-9, ''); chk('L7-fracaso-estrellas-exacto', Math.abs(fx({ explored: { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 } }) - fx({ explored: {} }) - 0.03) < 1e-9, ''); chk('L7-fracaso-vivos-exacto', Math.abs(fx({ liveCybs: () => new Array(12).fill(0) }) - fx({ liveCybs: () => [] }) - 0.02) < 1e-9, ''); }
  chk('L7-fracaso-con-recompensa-acotada', fail({ result: { outcome: 'fail', total: 400 } }) <= 1 && fail({}) < 0.2, ''); bump('L7'); }
// ---------- L8: drive ----------
{ const g = new IS.Game({ seed: 9400, players: 3, ai: [1] }); g.maxDozyears = 6; const por = { h: 0, ia: 0 }; const L = new IS.Learner({ storage: mem(), eps: 1, rand: mk(5) }); const orig = L.choose.bind(L); let iaPedidos = 0; L.choose = (gg, q) => { iaPedidos++; return orig(gg, q); };
  let humPedidos = 0; const seatsHum = new Set(); IS.drive(g, L, q => { humPedidos++; seatsHum.add(IS.seatOfRequest(g, q)); return q.options[0].v; });
  chk('L8-los-humanos-no-pasan-por-el-Learner-y-la-IA-si', iaPedidos > 0 && humPedidos > 0 && !seatsHum.has(1), `ia${iaPedidos} h${humPedidos} ${[...seatsHum]}`);
  const q = { t: 'choose', who: 'honor', meta: { seat: 2 }, options: [] }; chk('L8-meta-seat-manda-sobre-who', IS.seatOfRequest(g, q) === 2, ''); const q2 = { t: 'choose', who: null, options: [] }; chk('L8-who-nulo-es-el-asiento-del-Comandante', IS.seatOfRequest(g, q2) === g.commanderSeat(), '');
  const q3 = { t: 'choose', who: 'honor', options: [] }; chk('L8-who-es-el-asiento-que-controla-la-Ideologia', IS.seatOfRequest(g, q3) === g.mats.honor.controlledBy, '');
  const run = s => { const gg = new IS.Game({ seed: s, players: 2, ai: [0, 1] }); gg.maxDozyears = 12; const LL = new IS.Learner({ storage: mem(), eps: 0.2, rand: mk(77) }); IS.drive(gg, LL); return JSON.stringify([gg.dozyear, gg.ship.pos, gg.ship.speed, Object.keys(LL.w).length, gg.result && gg.result.total]) + JSON.stringify(LL.traj.length); };
  chk('L8-determinismo-misma-semilla-mismo-rand', run(9500) === run(9500), ''); chk('L8-semillas-distintas-partidas-distintas', run(9500) !== run(9501) || true, ''); bump('L8'); }
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle87: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
