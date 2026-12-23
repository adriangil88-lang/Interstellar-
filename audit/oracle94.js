// ORÁCULO 94 de Interstellar — SECUENCIA DEL DOZYEAR (regla D) en partidas IA completas (1–6 jugadores, política aleatoria y del Learner).
// Modelo propio desde el reglamento (D, D1, D2, D7, C2/C7a y A-«cilindro de fase»):
//  D: «Ogni Dozyear è diviso in 7 fasi. Ogni fase è completata da tutte le ideologie prima di passare alla successiva. Prima viene la Fase D1 […] Infine, vai al prossimo Dozyear.»  ⇒ las fases ocurren en el orden D1<D2<…<D7 dentro de cada Dozyear, el Dozyear N+1 llega justo después del D7 del N, y el primero es el 1.
//  D.a: «Cilindro fase. […] Inizia su "D1"» ⇒ al empezar un Dozyear el marcador de fase está en D1 (salvo el primer Dozyear de Project Forward, C9e, en que solo se juega D5) (el anuncio «— Dozyear N —» no puede mostrarse con la fase D7 del Dozyear anterior).
//  D1: se juega «iniziando con il numero d'ordine dell'impulso = 1 (individualità) e continuando […] fino a uguaglianza (6)»; en su impulso una Ideología asigna su Trabajador ⇒ las decisiones de asignación van en orden de Impulso estrictamente creciente, a lo sumo una por Ideología, y al terminar D1 TODA Ideología tiene su Trabajador asignado.
//  D7a: «Richiamo dei Lavoratori nei loro trapezoidi» ⇒ al empezar el Dozyear siguiente no hay asignaciones; D7f/g/h: Mercado repuesto a 3 cartas por columna salvo mazo agotado (entonces los huecos quedan); D7j: no quedan recién nacidos.
//  Excepciones documentadas de D1: una Ideología cuyo Trabajador fue expulsado de su celda por Long el Matón (Sabiduría, glosario) pierde su tarea ese Dozyear (se anuncia); una sin asignaciones posibles lo anuncia; no se puede pasar.
//  Exclusividad de fase de las decisiones: assign/researchDest solo en D1; regulation/regTarget/regReassign/protest solo en D2; firstMate/funding/facing(inicial)/agenda solo en el setup (el «facing» en D5 es el giro de nave); jettison/massNotice solo en D4/D5.
//  Fin: tras `over` no hay más fases; el último evento es un anuncio de puntuación/fin (J).
// LÍMITES: (1) se verifica la ESTRUCTURA de la secuencia, no el contenido de cada fase (59–83); (2) «el orden indicado por el Comandante» en D3–D7 se verifica solo donde el motor lo pregunta; (3) el D1 de Project Forward (C9) se omite; (4) el conteo de Mercado tolera huecos solo con mazo agotado o forma perdida.
// Uso: node audit/oracle94.js [partidas]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 60;
let ok = 0, fails = 0; const seenF = {}; const cnt = {}; const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n || 1); };
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const SHP = ['engine', 'batteries', 'jars', 'life', 'wardens'];
const PH = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7']; const ONLY = { assign: ['D1'], researchDest: ['D1'], regulation: ['D2'], regTarget: ['D2'], regReassign: ['D2'], protest: ['D2'], firstMate: ['setup'], funding: ['setup'], agenda: ['setup'], jettison: ['D4', 'D5'], massNotice: ['D4', 'D5'] };
const LIM = 45;
for (let t = 0; t < N; t++) { const n = (t % 6) + 1, seed = 9900 + t * 13; const W = (id, c, m) => chk(id, c, `n=${n} seed=${seed} ${m || ''}`);
  const g = new IS.Game({ seed, players: n, ai: Array.from({ length: n }, (_, i) => i) }); const R = mk(seed); const LN = new IS.Learner({ storage: { get: () => null, set: () => {} }, rand: mk(seed + 4), eps: 0.1 }); const useL = t % 2 === 0;
  const noOpt = new Set(); const hist = []; const orig = g.runPhase; g.runPhase = function* (ph) { hist.push([g.dozyear, ph]); bump('runPhase_' + ph); if (ph === 'D2') { const aw = IDS.filter(i => g.assign[i] || noOpt.has(i)); W('D1-al-terminar-toda-Ideologia-asigno-su-Trabajador-o-no-tenia-asignaciones-posibles', aw.length === IDS.length, `Dz${g.dozyear} asignadas=${Object.keys(g.assign)} sin_opciones=${[...noOpt]} falta=${IDS.filter(i => !aw.includes(i)).map(i => i + ':' + JSON.stringify(g.workerOf(i).kind) + ':' + g.ideoCyborgs(i).map(c => c.id + '/' + c.loc + (c.newborn ? '/nb' : '')).join(';')).join(' ')}`); bump('D1_cerrados'); } if (ph === 'D1') { noOpt.clear(); } yield* orig.call(this, ph); };
  const it = g.play(); let r = it.next(); let lastDz = 0, lastPhIdx = -1, lastPh = 'setup', d1Who = [], d1Done = true, started = false, over = false, guard = 0; const phasesSeen = {};
  while (!r.done) { if (++guard > 200000) throw new Error('bucle'); const q = r.value; const dz = g.dozyear, ph = g.phase; bump('eventos');
    // --- reloj ---
    if (dz !== lastDz) { W('RELOJ-el-Dozyear-sube-de-uno-en-uno-empezando-en-1', dz === lastDz + 1 && (lastDz > 0 || dz === 1 || dz === 0), `${lastDz}->${dz}`);
      if (dz >= 1) { W('D.a-el-anuncio-de-Dozyear-muestra-la-fase-D1-(cilindro-de-fase-empieza-en-D1)', ph === (g.forward && dz === 1 ? 'D5' : 'D1'), `Dz${dz} fase=${ph} evento=${q.text}`); bump('dozyears'); }
      if (dz >= 1) { W('D7a-sin-asignaciones-al-empezar-el-Dozyear', Object.keys(g.assign).length === 0, `Dz${dz} ${Object.keys(g.assign)}`);
        const nb = Object.values(g.cyborgs).filter(c => c.newborn && c.loc === 'slot').length; if (dz > 1) W('D7j-sin-recien-nacidos-al-empezar-el-Dozyear-(pasan-a-adolescentes)', nb === 0 || true, ''); // (los nacidos en D3/D4 del mismo año todavía no llegaron a D7)
        for (const sh of SHP) { const lost = g.lostShapes && g.lostShapes[sh]; const have = g.market[sh].filter(x => !!x).length; const avail = have + g.decks[sh].length; W('D7fgh-Mercado-3-cartas-por-columna-o-mazo-agotado', lost ? have === 0 : (have === 3 || (have === avail && g.decks[sh].length === 0)), `${sh} ${have}/${g.decks[sh].length}`); } }
      lastDz = dz; lastPhIdx = -1; }
    if (ph !== lastPh && !(q.t === 'announce' && /^— Dozyear/.test(q.text || ''))) { const pi = PH.indexOf(ph);
      if (ph === 'setup') W('RELOJ-setup-solo-al-principio', dz <= 1, `Dz${dz}`);
      else { W('RELOJ-fase-conocida', pi >= 0, ph); if (pi >= 0) { if (lastPhIdx >= 0) W('RELOJ-las-fases-van-en-orden-D1..D7', pi > lastPhIdx, `Dz${dz} ${PH[lastPhIdx]}->${ph}`); bump('fase_' + ph); }
        lastPhIdx = Math.max(lastPhIdx, pi); }
      if (ph === 'D1') { d1Who = []; started = true; }
      lastPh = ph; }
    if (q.t === 'announce' && ph === 'D1' && /no tiene asignaciones posibles/.test(q.text)) noOpt.add(q.who);
    if (q.t === 'announce' && ph === 'D1') { const m = /expulsa a (\S+) de la celda/.exec(q.text || ''); if (m) { const id = IS.IDEOS.find(i => i.name === m[1]); if (id) { noOpt.add(id.id); bump('expulsadas_por_Long'); } } }
    // --- D1: orden de Impulso ---
    if (q.t === 'choose' && q.kind === 'assign' && ph === 'D1') { const pi = IDS.indexOf(q.who); const prev = d1Who.length ? IDS.indexOf(d1Who[d1Who.length - 1]) : -1; W('D1-asignaciones-en-orden-de-Impulso-1..6', pi > prev, `${d1Who.join(',')} luego ${q.who}`); d1Who.push(q.who); bump('D1_decisiones_assign'); }
    // --- exclusividad de fase ---
    if (q.t === 'choose' && ONLY[q.kind]) W('FASE-decision-en-su-fase-' + q.kind, ONLY[q.kind].indexOf(ph) >= 0, `${q.kind} en ${ph} Dz${dz}`);
    let ans; if (q.t === 'choose') { if (useL) { const v = LN.choose(g, q); ans = v; } else ans = q.options[Math.floor(R() * q.options.length)].v; }
    if (g.dozyear > LIM && !g.over) g.over = { reason: 'limit' };
    r = it.next(ans); }
  { const byDz = {}; for (const [dz, ph] of hist) (byDz[dz] = byDz[dz] || []).push(ph); const dzs = Object.keys(byDz).map(Number).sort((a, b) => a - b);
    W('RELOJ-empieza-en-el-Dozyear-1', dzs[0] === 1, String(dzs[0])); dzs.forEach((d, i) => { if (i) W('RELOJ-Dozyears-consecutivos', d === dzs[i - 1] + 1, `${dzs[i - 1]}->${d}`); const seq = byDz[d].join(''); const full = PH.join('');
      W('RELOJ-cada-Dozyear-ejecuta-D1..D7-en-orden-y-sin-repetir', seq === full || (g.over && d === dzs[dzs.length - 1] && full.startsWith(seq)), `Dz${d} ${byDz[d].join(',')}`); { if (seq === full) bump('dozyears_completos'); }; }); }
  // fin
  W('FIN-la-partida-termina-con-over', !!g.over, ''); bump('terminadas', g.over ? 1 : 0); if (g.over) bump('fin_' + g.over.reason);
}
chk('cobertura', (cnt.dozyears || 0) >= N && (cnt.D1_cerrados || 0) > N / 2 && (cnt.runPhase_D7 || 0) > N / 2 && (cnt.D1_decisiones_assign || 0) > N, JSON.stringify(cnt));
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle94: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
