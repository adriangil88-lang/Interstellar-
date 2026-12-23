// ORÁCULO 84 de Interstellar — ROBUSTEZ ADVERSARIA: partidas completas en las que las decisiones NO vienen del autoaprendizaje sino de políticas hostiles (opción al azar uniforme, siempre la primera, siempre la última, siempre la «extrema» de una lista corta), con 1/2/3/4/6 jugadores y con/sin Project Forward.
// Un jugador humano puede responder cualquier cosa; el motor debe seguir siendo coherente con el reglamento sea cual sea la respuesta. Modelo propio (invariantes escritos desde el reglamento, no copiados del motor):
//   P  el ciclo es D1→D7 sin saltos ni retrocesos dentro de un Dozyear (D2 puede omitirse solo en Project Forward C9e); el Dozyear sube de 1 en 1; las partidas terminan por una causa conocida (llegada, regreso a Sol, salida del mapa, extinción, aborto, estancamiento) o se cortan por el máximo de Dozyears.
//   B  límites de los marcadores: baterías 1..6 (C4/B4e), velocidad 0..4 (C5d), combustible dentro del track (C5c), Estrés ≥0 y razonable, Edad 0..8, Nuggets ≤ total del juego, ≤2 Cyborgs por Ideología más el Posthumano, 1 solo Trabajador activo por Ideología (A3b).
//   Q  contrato de preguntas: toda pregunta tiene ≥1 opción, el valor que se devuelve es uno de los ofrecidos, y quien pregunta es un asiento/Ideología válido; los anuncios tienen texto.
//   R  al terminar: result definido con outcome ∈ {failure, coop, competitive}; en competitivo los ganadores son asientos válidos con la puntuación máxima; en cooperativo el nivel (tier) coincide con la tabla de J2 aplicada a total/mundos/Nuggets; la suma de PV por plancha = total.
//   D  determinismo: repetir la partida con la misma semilla y la misma política da exactamente el mismo flujo de eventos y estado final (huella).
// LÍMITES: (1) las políticas hostiles mueren casi siempre por extinción pronto, por eso se combinan con la política «ávida» (elige la opción con mayor índice de una lista limitada) para alcanzar fases tardías; el resto del recorrido tardío lo cubre el 77; (2) la salvaguarda de «nave fantasma estancada» no está en el reglamento (declarada en el 63); (3) los límites de Estrés/Edad son de plausibilidad.
// Uso: node audit/oracle84.js [partidas]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 80;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const mk = s => { let a = s | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const cnt = {}; const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n || 1); };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const POL = ['uniform', 'first', 'last', 'extreme', 'mix15', 'mix40'];
let LRN = null; const answer = (pol, rnd, v, g) => { if (pol.startsWith('mix')) return LRN.choose(g, v); const o = v.options; if (pol === 'first') return o[0].v; if (pol === 'last') return o[o.length - 1].v; if (pol === 'extreme') return rnd() < 0.5 ? o[0].v : o[o.length - 1].v; return o[Math.floor(rnd() * o.length)].v; };
const PH = { setup: 0, D1: 1, D2: 2, D3: 3, D4: 4, D5: 5, D6: 6, D7: 7 };
const FUELN = IS.FUEL_TRACK.length;
function run(o, pol, check) {
  const g = new IS.Game(o); g.maxDozyears = o.max || 60; const rnd = mk(o.seed * 7 + POL.indexOf(pol)); if (pol.startsWith('mix')) LRN = new IS.Learner({ eps: +pol.slice(3) / 100, rand: mk(o.seed * 3 + 1) }); const it = g.play(); let r = {}, q = 0, hash = 5381, lastDoz = 0, lastPh = 0;
  const H = s => { s = String(s); for (let i = 0; i < s.length; i++) hash = ((hash * 33) ^ s.charCodeAt(i)) | 0; };
  while (true) {
    const v = r.value; let a;
    if (v && v.t === 'choose') {
      if (check) { chk('Q-pregunta-con-opciones', Array.isArray(v.options) && v.options.length >= 1, v.kind); chk('Q-quien-pregunta-es-valido', v.who != null && (IDS.indexOf(v.who) >= 0 || (typeof v.who === 'number' && v.who >= 0 && v.who < 6)), `${v.kind} ${v.who}`); }
      a = answer(pol, rnd, v, g); if (check) chk('Q-la-respuesta-es-una-de-las-ofrecidas', v.options.some(x => x.v === a), v.kind); H('Q' + v.kind + v.options.length);
    } else if (v && v.t === 'announce') { if (check) chk('Q-todo-anuncio-tiene-texto', typeof v.text === 'string' && v.text.length > 0, ''); H(v.text); }
    r = it.next(a); if (r.done) break; q++;
    if (g.dozyear > g.maxDozyears || q > 60000) { bump('cut'); break; }
    if (check) {
      const ph = PH[g.phase]; chk('P-el-Dozyear-solo-sube-de-1-en-1', g.dozyear === lastDoz || g.dozyear === lastDoz + 1, `${lastDoz}->${g.dozyear}`);
      if (g.dozyear === lastDoz) chk('P-las-fases-no-retroceden-dentro-de-un-Dozyear', ph >= lastPh, `${lastPh}->${ph} (${g.phase})`);
      if (g.dozyear !== lastDoz) lastPh = 0; else lastPh = ph; lastDoz = g.dozyear;
      const sh = g.ship; chk('B-baterias-1..6-(0-solo-si-se-perdio-el-Blueprint-de-Baterias)', sh.charge <= 6 && (sh.charge >= 1 || !g.hasBatteries()), `${sh.charge}`); chk('B-velocidad-0..4', sh.speed >= 0 && sh.speed <= 4, `${sh.speed}`); chk('B-combustible-dentro-del-track', sh.fuel >= 0 && sh.fuel < FUELN, `${sh.fuel}`);
      for (const i of IDS) { const m = g.mats[i]; chk('B-Estres-entero->=0-y-razonable', Number.isInteger(m.stress) && m.stress >= 0 && m.stress <= 40, `${i} ${m.stress}`); const act = g.ideoCyborgs(i).filter(c => c.loc === 'slot' && !c.newborn); chk('A3b-como-mucho-1-Cyborg-despierto-por-Ideologia', act.length <= 1, `${i} ${act.length}`); }
      for (const c of Object.values(g.cyborgs)) if (c.loc !== 'dead') chk('B-Edad-0..8', c.age >= 0 && c.age <= 8, `${c.id} ${c.age}`);
      if ((q & 63) === 0) { const nn = g.allNuggets().length + g.cosmos.length; chk('B-total-de-Nuggets-constante', nn === (g._nn0 || (g._nn0 = nn)), `${nn}`); }
    }
  }
  const res = g.result; H(JSON.stringify(res && { o: res.outcome, t: res.total, w: res.winners })); H(g.dozyear); H(JSON.stringify(g.ship.charge) + g.ship.fuel + g.ship.speed + g.ship.pos);
  return { g, hash, q };
}
const TIERS = (total, worlds, flipped) => (total >= 161 && worlds >= 2 && flipped >= 2) ? 'major' : (total >= 141 && worlds >= 2 && flipped >= 1) ? 'victory' : (total >= 101 && worlds >= 1) ? 'breakeven' : (total >= 60 && worlds >= 1) ? 'minorLoss' : 'majorLoss';
for (let k = 0; k < N; k++) {
  const np = [1, 2, 3, 4, 6][k % 5]; const pol = POL[k % 6]; const o = { seed: 8400 + k * 97, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }; if (k % 6 === 5) o.forward = true;
  let R; try { R = run(o, pol, true); } catch (e) { chk('X-sin-excepcion', false, pol + ' ' + (e.stack || '').split('\n').slice(0, 3).join('|')); continue; }
  const g = R.g; bump('games'); bump('pol_' + pol); bump('end_' + ((g.over && g.over.reason) || 'corte'));
  if (g.over) {
    chk('P-termina-por-una-causa-conocida', ['arrival', 'sol', 'exit', 'extinct', 'abort', 'stalemate', 'offMap'].indexOf(g.over.reason) >= 0, g.over.reason);
    const res = g.result; chk('R-hay-resultado-final', !!res && ['failure', 'coop', 'competitive'].indexOf(res.outcome) >= 0, JSON.stringify(res && res.outcome));
    if (res && res.per) { const sum = IDS.reduce((s, i) => s + res.per[i].vp, 0); if (res.outcome === 'coop') { chk('R-J2-total=suma-de-las-6-planchas', res.total === sum, `${res.total} vs ${sum}`); chk('R-J2-nivel-segun-la-tabla', res.tier === TIERS(res.total, res.worlds, res.flipped), `${res.tier} ${res.total}/${res.worlds}/${res.flipped}`); bump('coopResult'); }
      if (res.outcome === 'competitive') { const sc = res.scores; const best = Math.max(...Object.values(sc)); chk('R-J3-ganadores-con-la-puntuacion-maxima', res.winners.length > 0 && res.winners.every(w => sc[w] === best), JSON.stringify(res)); bump('compResult'); }
      if (res.outcome === 'failure') bump('failResult'); }
  }
  if (k % 5 === 0) { let R2; try { R2 = run(o, pol, false); } catch (e) { chk('X-sin-excepcion-replay', false, ''); continue; } chk('D-misma-semilla-y-politica=mismo-flujo-y-estado-final', R2.hash === R.hash && R2.q === R.q, `${R.hash} ${R2.hash} ${R.q} ${R2.q}`); bump('replay'); }
}
// ---------- U: límites de los marcadores (C5c,d, B4e) comprobados en los extremos ----------
{ const g = new IS.Game({ seed: 3, players: 2, ai: [0, 1] }); const sh = g.ship;
  for (const v of [-9, -1, 0, 1, 4, 5, 9]) { g.setSpeed(v); chk('C5d-velocidad-0..4-en-los-extremos', sh.speed === Math.max(0, Math.min(4, v)), `${v}->${sh.speed}`); }
  g.addFuel(99); chk('C5c-el-combustible-no-pasa-del-maximo-del-track', sh.fuel === FUELN - 1, `${sh.fuel}`); g.burnFuel(99); chk('C5c-el-combustible-no-baja-de-0', sh.fuel === 0, `${sh.fuel}`);
  sh.charge = 3; g.discharge(9); chk('B4e-las-baterias-no-bajan-de-1', sh.charge === 1, `${sh.charge}`); let t = 0; const seen = new Set(); for (let i = 0; i < 600; i++) { const d = g.d6(); seen.add(d); if (d < 1 || d > 6 || !Number.isInteger(d)) t++; } chk('B5-el-d6-da-enteros-1..6-y-los-seis-valores', t === 0 && seen.size === 6, `${t} ${seen.size}`); }
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle84: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
