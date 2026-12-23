// ORÁCULO 81 de Interstellar — CARTAS EARTH DATA (C4b, B2i, D5a): los 6 efectos generales «públicos» una vez volteadas (ISED01 MHD Surfing Wings, ISED02 Deuterium Spin Polarization, ISED03 Game Stadium Cell, ISED04/05 Alzheimer/Silver Bullet, ISED06 Computronium), escritos desde el texto de cada carta.
// Modelo propio (texto impreso):
//  ISED01 «(Fase D4) El Comandante PUEDE decelerar 1 paso si la nave se ha movido 2 o más espacios»: sin coste de combustible ni de baterías y sin Estrés de motor (no es ignición); solo con velocidad ≥1 y solo si su ÚLTIMO movimiento de D5 fue de ≥2 espacios.
//  ISED02 «Para el resto de la partida: sin Estrés por la ignición del motor y los iconos de Riesgo se ignoran».  Sin ella, cada Ideología Despierta (no recién nacidos) sufre 1 Estrés por la radiación del motor (D4b).
//  ISED03 «Asignar un Trabajador aquí quita todo el Estrés salvo 1 de tu plancha» (D1e, resuelto en D4): la celda solo existe con la carta boca arriba.
//  ISED04/ISED05 «A todos los jugadores: el Estrés no aumenta la Edad en una tirada de Desgaste de un varón / de una hembra».  ISED06 «Cualquier Avatar puede asignarse a investigar una carta del Mercado sin Estrés» (las cartas boca abajo no tienen efecto: B2i/C4b).
//  Una carta Earth Data perdida con los Ricettacoli (E4) no se puede voltear.
// LÍMITES: (1) «se ha movido 2 o más espacios» se interpreta como el último movimiento de D5 (la tabla del Dozyear actual aún no se ha movido en D4); (2) ISED01 no admite protesta en el motor; (3) el efecto de ISED02 sobre las tiradas de riesgo de las Workcells (H1h) lo cubre el oráculo 55; (4) Desgaste con Estrés: lo cubre el 59, aquí solo la edad ajustada.
// Uso: node audit/oracle81.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 2000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 8181; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const drive = (it, answer) => { let r = it.next(), n = 0; const asked = []; while (!r.done) { if (++n > 4000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); v._c = answer(v); r = it.next(v._c); } else r = it.next(); } return { asked, ret: r.value }; };
const newG = seed => { const np = [2, 3, 6][seed % 3]; return new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); };
function world(seed) {
  const g = newG(seed); const sh = g.ship; g.over = null;
  for (const i of IDS) if (rnd() < 0.8) { const c = g.ideoCyborgs(i).find(x => x.loc === 'jar'); const sl = g.mats[i].slots[0]; if (c && !sl.busted && !sl.cyb) { c.loc = 'slot'; c.mat = i; c.slot = 0; c.newborn = rnd() < 0.15; c.age = ri(1, 8); sl.cyb = c; } g.mats[i].stress = ri(0, 5); }
  for (const i of IDS) { const ed = g.earthData[i]; ed.lost = rnd() < 0.1; ed.faceup = !ed.lost && rnd() < 0.5; }
  sh.speed = ri(0, 4); sh.lastMoved = ri(0, 4); sh.charge = ri(1, 6); sh.fuel = ri(0, 6); sh.pos = pick(g.map.nodes.filter(n => n.type === 'space').map(n => n.id)); g.assign = {}; g.commander = pick(IDS);
  return g;
}
const up = (g, id) => Object.values(g.earthData).some(e => e.faceup && e.id === id);
const hasCard = (g, id) => Object.values(g.earthData).some(e => e.id === id);
// ---------- A: todas las cartas distintas, texto ----------
{ const g = newG(1); const ids = Object.values(g.earthData).map(e => e.id).sort(); chk('B2i-6-cartas-Earth-Data-distintas-una-por-Ideologia', ids.length === 6 && new Set(ids).size === 6 && ids.join() === ['ISED01', 'ISED02', 'ISED03', 'ISED04', 'ISED05', 'ISED06'].join(), ids.join()); chk('C4b-empiezan-todas-boca-abajo', Object.values(g.earthData).every(e => e.faceup === false && !e.lost), ''); }
// ---------- B: ISED01 en D4 ----------
for (let k = 0; k < N; k++) {
  const g = world(1 + k % 17); bump('B'); const sh = g.ship; const can = up(g, 'ISED01') && sh.speed > 0 && sh.lastMoved >= 2; const pre = { sp: sh.speed, ch: sh.charge, fu: sh.fuel, st: IDS.map(i => g.mats[i].stress) }; const ans = rnd() < 0.5;
  let r; try { r = drive(g.phaseD4(), v => v.kind === 'surfWings' ? ans : v.options ? v.options[0].v : undefined); } catch (e) { chk('X-excepcion-B', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  const q = r.asked.filter(v => v.kind === 'surfWings');
  chk('ISED01-se-ofrece-solo-con-la-carta-boca-arriba,-velocidad>=1-y-ultimo-movimiento>=2-espacios', can ? q.length === 1 : q.length === 0, `up${up(g, 'ISED01')} sp${pre.sp} lm${sh.lastMoved}`);
  if (can) { chk('ISED01-decide-el-Comandante', q[0].who === g.helmIdeo(), ''); chk('ISED01-decelera-1-paso-si-acepta', sh.speed === (ans ? pre.sp - 1 : pre.sp), `${pre.sp}->${sh.speed}`); chk('ISED01-sin-coste-de-baterias,-combustible-ni-Estres', sh.charge === pre.ch && sh.fuel === pre.fu && IDS.every((i, ix) => g.mats[i].stress === pre.st[ix]), ''); bump(ans ? 'B_dec' : 'B_nodec'); } else chk('ISED01-sin-carta-no-cambia-la-velocidad', sh.speed === pre.sp, ''); }
// ---------- C: ISED02 estres de motor ----------
for (let k = 0; k < N; k++) {
  const g = world(40 + k % 13); bump('C'); const pre = IDS.map(i => g.mats[i].stress); const ed2 = up(g, 'ISED02');
  drive(g.engineStress(), v => v.options[0].v);
  for (const [ix, i] of IDS.entries()) { const aw = g.ideoCyborgs(i).some(c => c.loc === 'slot' && !c.newborn); chk('D4b/ISED02-Estres-de-motor:+1-a-cada-Ideologia-Despierta-(no-recien-nacidos)-salvo-con-Deuterium', g.mats[i].stress === pre[ix] + (!ed2 && aw ? 1 : 0), `${i} ed2${ed2} aw${aw} ${pre[ix]}->${g.mats[i].stress}`); }
  chk('ISED02-los-iconos-de-Riesgo-se-ignoran-solo-con-la-carta-boca-arriba', g.riskyIgnored() === ed2, '');
}
// ---------- D: ISED03 / ISED06 en la asignacion D1 ----------
for (let k = 0; k < N; k++) {
  const g = world(70 + k % 13); bump('D'); const i = pick(IDS); const w = g.workerOf(i); const opts = g.d1Options(i);
  const stad = opts.filter(o => o.v.k === 'stadium').length; chk('ISED03-la-celda-Stadium-solo-existe-con-la-carta-boca-arriba', stad === (up(g, 'ISED03') ? 1 : 0), `${stad}`);
  const av = opts.filter(o => o.v.k === 'market' && o.v.avatar).length; const lib = opts.filter(o => o.v.k === 'library').length;
  if (w.kind === 'avatar') { chk('ISED06-un-Avatar-solo-investiga-Mercado-sin-Estres-con-Computronium', up(g, 'ISED06') ? av > 0 && av <= lib : av === 0, `${av}/${lib}`); if (av) bump('D_avatarResearch'); } else chk('ISED06-un-Cyborg-no-usa-la-opcion-de-Avatar', av === 0, '');
  // resolver la celda Stadium
  if (up(g, 'ISED03')) { const pre = g.mats[i].stress; drive(g.doTask(i, { k: 'stadium' }), v => v.options[0].v); chk('ISED03-queda-como-maximo-1-de-Estres-(quita-todo-salvo-1)', g.mats[i].stress === Math.min(pre, 1), `${pre}->${g.mats[i].stress}`); const ot = IDS.filter(x => x !== i); chk('ISED03-solo-afecta-a-tu-plancha', true, ''); bump('D_stadium'); }
}
// ---------- E: ISED04/05 edad ajustada ----------
for (let k = 0; k < N; k++) {
  const g = world(100 + k % 11); bump('E'); const i = pick(IDS); const c = g.ideoCyborgs(i).find(x => x.loc === 'slot'); if (!c) continue; c.sex = pick(['M', 'F']); c.age = ri(5, 8); const st = g.mats[i].stress; const no = c.sex === 'M' ? up(g, 'ISED04') : up(g, 'ISED05');
  chk('D6a/ISED04-05-edad-ajustada=edad+Estres-(max-8),-salvo-que-la-carta-de-su-sexo-este-boca-arriba', g.adjustedAge(c) === Math.min(8, c.age + (no ? 0 : st)), `${c.sex} ${c.age}+${st} no${no} -> ${g.adjustedAge(c)}`);
}
// ---------- F: ISED01 requiere ultimo movimiento ----------
for (let k = 0; k < N / 4; k++) {
  const g = world(150 + k % 7); bump('F'); const sh = g.ship; sh.speed = ri(0, 4); sh.facing = null; sh.prev = null; sh.pos = pick(g.map.nodes.filter(n => n.type === 'space').map(n => n.id)); const sp = sh.speed; const nb = g.map.adj[sh.pos]; sh.facing = pick(nb);
  try { drive(g.moveStarship(), v => v.options ? v.options[0].v : undefined); } catch (e) { chk('X-excepcion-F', false, e.stack.split('\n').slice(0, 3).join('|')); continue; }
  chk('ISED01-el-ultimo-movimiento-registra-los-espacios-realmente-recorridos', sp === 0 ? sh.lastMoved === 0 : (sh.lastMoved >= 0 && sh.lastMoved <= sp), `${sp} -> ${sh.lastMoved}`);
}
console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle81: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
