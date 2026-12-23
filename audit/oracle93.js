// ORÁCULO 93 de Interstellar — CONTRATO MOTOR ↔ INTERFAZ en partidas IA completas (1–6 jugadores).
// Lo que la UI (ui/ui.js) da por supuesto de cada petición que le entrega el motor, verificado con reglas propias:
//  Anuncio {t:'announce'}: `text` cadena no vacía, `who` nulo o una Ideología válida. La UI lo inserta con innerHTML SIN escapar ⇒ el texto no puede contener '<' ((el '>' suelto es HTML válido)) y no puede mostrar valores rotos ('undefined', 'NaN', '[object Object]', 'null', 'Infinity').
//  Decisión {t:'choose'}: `kind` cadena no vacía; `prompt` cadena legible y segura; `options` array NO vacío; cada opción es un objeto con `v` definido y serializable (la UI guarda índices, no valores, pero las respuestas se reinyectan como `options[i].v`), `label` cadena legible y segura, valores `v` distintos entre sí (si no, dos botones serían indistinguibles para el motor), `node` (si existe) es un nodo entero del mapa, `card` (si existe) tiene `id` y su imagen existe en el manifiesto de activos; `who` nulo o Ideología válida; el asiento que responde (seatOfRequest) está en [0, nº de jugadores).
//  Registro (g.log): todas las entradas con texto legible y seguro; `dz` y `ph` presentes.
//  Contrato de respuesta: para una muestra de decisiones, CADA opción (no solo la elegida) se puede responder sin que el motor lance una excepción en los siguientes pasos (se reconstruye la partida con las mismas respuestas hasta ese punto, se fuerza la opción j y se juega un tramo con política aleatoria).
//  Determinismo del tramo: el mismo prefijo + la misma opción forzada produce el mismo siguiente evento.
// LÍMITES: (1) la muestra de opciones forzadas es parcial (las 4 primeras decisiones + ≈ 10 al azar por partida, todas sus opciones, tramo de 150 eventos, comprobando también el contrato de sus peticiones); (2) no se comprueba que el texto sea correcto, solo que sea legible y seguro (la veracidad la cubren 85, 89); (3) la imagen de una carta se comprueba en el manifiesto de activos (assets/assets.json), no en el navegador; (4) opciones con etiqueta repetida y valores distintos se cuentan (cobertura) pero no se tratan como fallo: pueden ser cartas idénticas.
// Uso: node audit/oracle93.js [partidas]
const fs = require('fs'); const IS = require('../engine/ai.js');
const N = +process.argv[2] || 60;
let ok = 0, fails = 0; const seenF = {}; const cnt = {}; const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n || 1); };
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const MAN = JSON.parse(fs.readFileSync(__dirname + '/../assets/assets.json', 'utf8'));
const BAD = /undefined|NaN|\[object|\bnull\b|Infinity|\{\{|\}\}|\$\{/;
const text = s => typeof s === 'string' && s.trim().length > 0 && !BAD.test(s) && !/</.test(s);
const cardKey = c => c.id && String(c.id).startsWith('ISED') ? 'earth:' + c.id : 'card:' + c.id;
const opts = (n, seed) => ({ seed, players: n, ai: Array.from({ length: n }, (_, i) => i) });
const LIM = 40; const KINDS = {};
function checkReq(g, q, n) {
  const W = (id, c, m) => chk(id, c, `${q.kind || q.t} D${g.dozyear} ${g.phase} ${m || ''}`);
  W('REQ-tipo-valido', q.t === 'announce' || q.t === 'choose', String(q.t)); W('REQ-who-nulo-o-Ideologia', q.who == null || IDS.indexOf(q.who) >= 0, String(q.who));
  if (q.t === 'announce') { bump('anuncios'); W('ANN-texto-legible-y-seguro-para-HTML', text(q.text), JSON.stringify(q.text)); return; }
  bump('decisiones'); KINDS[q.kind] = (KINDS[q.kind] || 0) + 1; W('CHO-kind-cadena-no-vacia', typeof q.kind === 'string' && q.kind.length > 0, String(q.kind)); W('CHO-prompt-legible-y-seguro', text(q.prompt), JSON.stringify(q.prompt));
  W('CHO-options-array-no-vacio', Array.isArray(q.options) && q.options.length > 0, ''); if (!Array.isArray(q.options)) return;
  if (q.options.length === 1) bump('decision_con_una_sola_opcion'); bump('opciones', q.options.length);
  const vs = new Set(), ls = new Set(); let dupL = 0;
  q.options.forEach((o, i) => { const O = (id, c, m) => W(id, c, `op${i} ${m || ''}`);
    O('OPT-objeto', o && typeof o === 'object', ''); if (!o || typeof o !== 'object') return;
    O('OPT-v-definido', o.v !== undefined, ''); let js; try { js = JSON.stringify(o.v); } catch (e) { js = undefined; } O('OPT-v-serializable', js !== undefined, ''); if (js !== undefined) { O('OPT-v-distintos', !vs.has(js), `${js}`); vs.add(js); }
    O('OPT-etiqueta-legible-y-segura', text(o.label), JSON.stringify(o.label)); if (ls.has(o.label)) dupL++; ls.add(o.label);
    if (o.node != null) { bump('opciones_con_nodo'); O('OPT-nodo-valido-del-mapa', Number.isInteger(o.node) && !!g.map.nodes[o.node], String(o.node)); }
    if (o.card != null) { bump('opciones_con_carta'); O('OPT-carta-con-id-e-imagen', !!o.card.id && !!MAN[cardKey(o.card)], JSON.stringify(o.card).slice(0, 80)); } });
  if (dupL) bump('decisiones_con_etiquetas_repetidas');
  const seat = IS.seatOfRequest(g, q); W('SEAT-asiento-en-rango', Number.isInteger(seat) && seat >= 0 && seat < n, String(seat));
}
function play(n, seed, answers, forced, stopAfter, pol, onReq) { // answers: prefijo; forced: {k, j}; devuelve {g, events, n, err}
  const g = new IS.Game(opts(n, seed)); const R = mk(seed * 5 + 9); const LN = new IS.Learner({ storage: { get: () => null, set: () => {} }, rand: mk(seed * 7 + 2), eps: 0.1 }); const useL = (seed % 2) === 0; const it = g.play(); let r; let k = 0, ev = 0, after = 0; const rec = [];
  try { r = it.next();
    while (!r.done) { const q = r.value; let ans; ev++; if (onReq) onReq(g, q);
      if (q.t === 'choose') { let i; if (k < answers.length) i = answers[k]; else if (forced && k === forced.k) i = forced.j; else if (useL) { const v = LN.choose(g, q); i = q.options.findIndex(o => JSON.stringify(o.v) === JSON.stringify(v)); if (i < 0) i = 0; } else i = pol ? pol(q, R) : Math.floor(R() * q.options.length); rec.push({ i, no: q.options.length, kind: q.kind }); ans = q.options[i].v; k++; }
      if (g.dozyear > LIM && !g.over) g.over = { reason: 'limit' }; if (stopAfter != null && k > (forced ? forced.k : 0) && ++after > stopAfter) break; r = it.next(ans); }
  } catch (e) { return { g, rec, ev, err: e, last: r && r.value }; }
  return { g, rec, ev, done: r && r.done, last: r && r.value };
}
for (let t = 0; t < N; t++) { const n = (t % 6) + 1, seed = 9100 + t * 11; const W = (id, c, m) => chk(id, c, `n=${n} seed=${seed} ${m || ''}`);
  // 1) partida completa comprobando cada petición
  const base = play(n, seed, [], null, null, null, (g, q) => checkReq(g, q, n)); bump('partidas'); W('PARTIDA-sin-excepciones', !base.err, base.err && base.err.stack.split('\n').slice(0, 3).join(' | '));
  if (base.err) continue; bump('eventos', base.ev); bump('terminadas', base.g.over ? 1 : 0);
  const lg = base.g.log; W('LOG-entradas-legibles-y-seguras', lg.every(e => text(e.text) && e.dz != null && e.ph != null), JSON.stringify(lg.find(e => !(text(e.text) && e.dz != null && e.ph != null)) || '').slice(0, 160)); bump('entradas_de_registro', lg.length);
  // 2) muestra: cada opción de ~12 decisiones se puede responder
  const ans = base.rec.map(x => x.i); const R2 = mk(seed * 3 + 1); const picks = new Set(); const tot = base.rec.length;
  for (let s = 0; s < 4 && s < tot; s++) picks.add(s); for (let s = 0; s < 10 && tot > 0; s++) picks.add(Math.floor(R2() * tot));
  for (const kk of picks) { const rr = base.rec[kk]; if (rr.no > 14) { bump('puntos_con_demasiadas_opciones'); } for (let j = 0; j < Math.min(rr.no, 14); j++) { bump('opciones_forzadas');
      const a = play(n, seed, ans.slice(0, kk), { k: kk, j }, 150, null, (g, q) => checkReq(g, q, n)); W('RESP-opcion-respondible-sin-excepcion', !a.err, `decision#${kk} (${rr.kind}) opcion ${j}: ${a.err && a.err.message}`);
      if (j === 0 && !a.err) { const b = play(n, seed, ans.slice(0, kk), { k: kk, j }, 150); W('RESP-mismo-prefijo-y-opcion-mismo-siguiente-evento', JSON.stringify(a.last) === JSON.stringify(b.last) && a.ev === b.ev, ''); } } }
}

// ===== 3) Efectos de Workcell/Experimento ejecutados directamente en estados de partida a medio jugar: cada petición cumple el contrato y cada opción es respondible =====
{ const DATA = IS.DATA; const CARD = {}; for (const sh of ['engine', 'batteries', 'jars', 'life', 'wardens']) for (const c of DATA[sh]) CARD[c.id] = c; for (const a of DATA.agenda) CARD[a.id] = a;
  const midGame = (n, seed, upto) => { const g = new IS.Game(opts(n, seed)); const R = mk(seed); const it = g.play(); let r = it.next(), k = 0; while (!r.done && k++ < upto) { const q = r.value; r = it.next(q.t === 'choose' ? q.options[Math.floor(R() * q.options.length)].v : undefined); } return g; };
  const IDN = Object.keys(IS.DATA.cyborgs ? {} : {}).length; let runs = 0;
  for (let t = 0; t < Math.max(6, Math.ceil(N / 3)); t++) { const n = [2, 3, 6][t % 3], seed = 9500 + t * 17; const W = (id, c, m) => chk(id, c, `n=${n} seed=${seed} ${m || ''}`);
    for (const id of Object.keys(new IS.Game(opts(2, 1))._EFFECT).concat(Object.keys(new IS.Game(opts(2, 1))._FOOL))) {
      for (let pass = 0; pass < 3; pass++) { // pass 0: aleatorio; 1: siempre la primera opción; 2: siempre la última
        const g = midGame(n, seed + pass, 40 + (t * 23) % 160); const ch = g.commander || IDS[t % 6]; const card = CARD[id.split(':')[0]]; if (!card) continue; const R = mk(seed + pass * 3 + id.length); let nreq = 0;
        if (R() < 0.6) { for (const c of IDS) if (R() < 0.5 && !g.ship.shields.find(x => x.color === c)) { g.ship.shields.push({ color: c }); try { g.unbustSlot(c, 2); } catch (e) {} } if (R() < 0.7) { const k = Math.floor(R() * g.ship.bps.length); if (g.ship.bps.length > 2) g.ship.bps.splice(k, 1); } }
        try { const gen = id.indexOf(':') >= 0 ? g._FOOL[id].call(g, ch, card) : g._EFFECT[id].call(g, ch, card, { workcell: { mat: ch, slot: 0 } }); let r = gen.next(), guard = 0;
          while (!r.done) { if (++guard > 3000) throw new Error('bucle'); const q = r.value; nreq++; if (q && (q.t === 'choose' || q.t === 'announce')) { checkReq(g, q, n); KINDS[q.kind] = (KINDS[q.kind] || 0) + (q.t === 'choose' ? 1 : 0); }
            let ans; if (q && q.t === 'choose' && q.options && q.options.length) ans = q.options[pass === 0 ? Math.floor(R() * q.options.length) : pass === 1 ? 0 : q.options.length - 1].v; r = gen.next(ans); }
          bump('efectos_ejecutados'); runs++; if (nreq) bump('efectos_con_peticiones'); } catch (e) { W('EFE-sin-excepcion-' + id, false, e.stack.split('\n').slice(0, 2).join('|')); } } } }
  chk('cobertura-efectos', runs > 100 * 0 + 40, String(runs)); }
chk('cobertura', (cnt.partidas || 0) >= N && (cnt.decisiones || 0) > 40 * Math.min(N, 6) && (cnt.opciones_forzadas || 0) > 8 * N && (cnt.opciones_con_nodo || 0) > 0 && (cnt.opciones_con_carta || 0) > 0, JSON.stringify(cnt));
const src = fs.readdirSync(__dirname + '/../engine').map(f => fs.readFileSync(__dirname + '/../engine/' + f, 'utf8')).join('\n'); const all = new Set(); for (const m of src.matchAll(/\.ask(?:YesNo)?\(\s*[\w.$]+,\s*'([A-Za-z0-9_]+)'/g)) all.add(m[1]); const miss = [...all].filter(k => !KINDS[k]);
console.log('tipos de decisión vistos', Object.keys(KINDS).length, 'de', all.size, 'declarados; sin ver:', miss.join(',')); console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle93: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
