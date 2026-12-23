// ORÁCULO 50 de Interstellar — DETERMINISMO Y PARTIDAS GUARDADAS, CONTRATO MOTOR↔INTERFAZ y EFECTOS DE CARTAS. Modelo propio.
//  S1 misma semilla + mismas respuestas => mismas preguntas, anuncios y estado (la interfaz guarda sólo {opciones, índices} y reanuda reproduciendo desde cero).
//  S2 reanudar tras k respuestas deja el mismo estado que la partida original tras k respuestas.   S3 semillas distintas dan partidas distintas.
//  U  toda pregunta tiene tipo, texto legible, ≥1 opción con etiqueta legible, valor definido, nodo válido, asiento válido; todo anuncio tiene texto legible y destinatario válido.
//  E  los efectos de TODAS las cartas (Workcells y Agendas) se ejecutan en estados dispersos sin excepción, sin bucles y con preguntas legibles.
// Uso: node audit/oracle50.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 60;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 5050; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const BAD = /undefined|NaN|\[object|null/;
// respuestas deterministas en función del número de pregunta (como los índices que guarda la interfaz)
const ansIdx = (i, n, salt) => { let x = (i * 2654435761 + salt * 40503) >>> 0; x ^= x >>> 13; x = Math.imul(x, 1274126177) >>> 0; return x % n; };
const ser = g => JSON.stringify(g, (k, v) => (k[0] === '_' || k === 'rand' || typeof v === 'function') ? undefined : v);
function play(o, salt, maxQ, hook) {
  const g = new IS.Game(o); g.maxDozyears = 80; const it = g.play(); let r = it.next(), q = 0, ev = [], states = [];
  while (!r.done && q < maxQ) {
    const v = r.value; let a;
    if (v.t === 'choose') { const i = ansIdx(q, v.options.length, salt); ev.push('Q:' + v.kind + ':' + v.options.length + ':' + i); a = v.options[i].v; q++; states.push(ser(g).length + ':' + (g.log ? g.log.length : 0)); if (hook) hook(g, v); }
    else { ev.push('A:' + v.text); if (hook) hook(g, v); }
    if (g.dozyear > 80 && !g.over) g.over = { reason: 'limit' };
    r = it.next(a);
  }
  return { g, ev, q, done: r.done, states };
}
const configs = k => { const np = [1, 2, 3, 4, 6][k % 5]; const o = { seed: 100 + k * 31, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }; if (k % 4 === 1) o.forward = true; if (k % 4 === 2) { const cols = IDS.slice(0, np); o.combined = { colors: cols, isobanker: cols[0], command: cols[np - 1], isototal: 'crisis', exit: 'jsj', augments: { [cols[0]]: ['jars'] }, leanWardens: [cols[0]] }; } return o; };
// ---- S1/S2/S3 ----
for (let k = 0; k < Math.max(10, N / 3); k++) {
  const o = configs(k); const salt = k + 1; const A = play(o, salt, 400), B = play(o, salt, 400);
  chk('S1-mismas-preguntas-y-anuncios', JSON.stringify(A.ev) === JSON.stringify(B.ev), 'divergen en ' + A.ev.findIndex((x, i) => x !== B.ev[i]));
  chk('S1-mismo-estado-final', ser(A.g) === ser(B.g), '');
  const kcut = ri(5, Math.max(6, A.q - 1)); const C = play(o, salt, kcut), D = play(o, salt, kcut);   // reanudar = repetir desde cero hasta k respuestas
  chk('S2-reanudar-tras-k-respuestas-da-el-mismo-estado', ser(C.g) === ser(D.g) && C.q === D.q, 'k=' + kcut);
  chk('S2-el-prefijo-coincide-con-la-partida-original', JSON.stringify(A.ev.slice(0, C.ev.length)) === JSON.stringify(C.ev), '');
  const E = play(Object.assign({}, o, { seed: o.seed + 7 }), salt, 400); chk('S3-semillas-distintas-dan-partidas-distintas', JSON.stringify(E.ev) !== JSON.stringify(A.ev) || o.players === 0, '');
}
// ---- U: contrato motor↔interfaz ----
let nq = 0, na = 0; const kinds = new Set();
for (let k = 0; k < Math.max(12, N / 2); k++) {
  const o = configs(k + 50); const n0 = fails;
  play(o, k + 9, 1500, (g, v) => {
    if (v.t === 'choose') {
      nq++; kinds.add(v.kind);
      chk('U-pregunta-con-tipo-y-texto', typeof v.kind === 'string' && v.kind.length > 0 && typeof v.prompt === 'string' && v.prompt.length > 3 && !BAD.test(v.prompt), v.kind + ' ' + v.prompt);
      chk('U-al-menos-una-opcion', Array.isArray(v.options) && v.options.length >= 1, v.kind);
      for (const op of v.options) { chk('U-etiqueta-legible', typeof op.label === 'string' && op.label.length > 0 && !BAD.test(op.label.replace(/Sin |nulo/g, '')), v.kind + ' ' + op.label); chk('U-valor-definido', op.v !== undefined, v.kind); if (op.node != null) chk('U-nodo-valido', g.map.adj[op.node] !== undefined, v.kind + ' ' + op.node); }
      const seat = IS.seatOfRequest(g, v); chk('U-asiento-valido', Number.isInteger(seat) && seat >= 0 && seat < o.players, `${v.kind} asiento ${seat}`);
      if (v.who != null) chk('U-quien-valido', IDS.indexOf(v.who) >= 0, v.kind + ' ' + v.who);
    } else {
      na++; chk('U-anuncio-con-texto', typeof v.text === 'string' && v.text.length > 0 && !/undefined|NaN|\[object/.test(v.text), v.text);
      if (v.who != null) chk('U-anuncio-destinatario-valido', IDS.indexOf(v.who) >= 0, v.text);
      if (v.meta && v.meta.private != null) chk('U-anuncio-privado-con-asiento-valido', IDS.indexOf(v.meta.private) >= 0 || (Number.isInteger(v.meta.private) && v.meta.private < o.players), v.text);
      if (v.meta && v.meta.star != null) chk('U-anuncio-estrella-valida', g.map.adj[v.meta.star] !== undefined, v.text);
    }
  });
}
// ---- E: efectos de todas las cartas ----
const D = IS.DATA; const cards = [];
for (const sh of ['engine', 'batteries', 'jars', 'life', 'wardens']) for (const c of D[sh]) cards.push(c); for (const c of D.agenda) cards.push(c);
const seenCard = new Set(); let runs = 0;
for (let rep = 0; rep < Math.max(2, Math.round(N / 20)); rep++) for (const c0 of cards) {
  const g = new IS.Game({ seed: 7000 + rep * 101 + cards.indexOf(c0), players: 3, ai: [0, 1, 2] }); const it = g.setupGame(); let r = it.next(), n = 0; while (!r.done && n++ < 100) r = it.next(r.value && r.value.t === 'choose' ? r.value.options[0].v : undefined);
  g.dozyear = 1; g.phase = 'D3';
  // estado disperso
  for (const i of IDS) { g.mats[i].stress = ri(0, 3); if (rnd() < 0.5) g.mats[i].shadows.nuggets.push({ uid: 9000 + ri(0, 99), val: pick(['X', 'O']), flipped: rnd() < 0.5 }); for (const sh of ['jars', 'life', 'wardens', 'engine', 'batteries']) if (rnd() < 0.25) g.mats[i].shadows.aug[sh] = true; }
  g.ship.charge = ri(0, 6); g.ship.fuel = ri(0, 6); g.ship.speed = ri(0, 4);
  const card = g.makeWorkcell(c0); const chief = pick(IDS); let err = null, qn = 0;
  try { const it2 = g.applyCardEffect(card, chief, { rolls: [1], workcell: { card, mat: chief, slot: 0 } }); let r2 = it2.next(); while (!r2.done) { if (++qn > 3000) throw new Error('bucle'); const v = r2.value; if (v && v.t === 'choose') { chk('E-pregunta-legible', v.options.length >= 1 && typeof v.prompt === 'string' && !BAD.test(v.prompt) && v.options.every(op => typeof op.label === 'string' && !BAD.test(op.label.replace(/Sin |nulo/g, ''))), c0.id + ' ' + v.kind); r2 = it2.next(pick(v.options).v); } else { if (v && v.t === 'announce') chk('E-anuncio-legible', typeof v.text === 'string' && !/undefined|NaN|\[object/.test(v.text), c0.id + ' ' + v.text); r2 = it2.next(); } } } catch (e) { err = e; }
  chk('E-efecto-sin-excepcion', !err, `${c0.id} ${err && (err.stack || '').split('\n').slice(0, 3).join('|')}`); runs++; seenCard.add(c0.id);
  chk('E-efecto-implementado', !g.log.some(l => /Efecto sin implementar/.test(l.text)) || !!c0.nugget, c0.id);
}
chk('E-todas-las-cartas-ejercitadas', seenCard.size === new Set(cards.map(c => c.id)).size, `${seenCard.size}/${new Set(cards.map(c => c.id)).size}`);
console.log(`oracle50: ${ok} ok, ${fails} fallos (${nq} preguntas, ${na} anuncios, ${kinds.size} tipos de pregunta, ${runs} efectos de ${seenCard.size} cartas)`);
if (fails) process.exit(1);
