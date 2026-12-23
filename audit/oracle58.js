// ORÁCULO 58 de Interstellar — MISIONES ORBITALES (I3a, I3b) y su vínculo con Workcells. Modelo propio escrito desde el reglamento.
//  I3: «Se la Exodus INIZIA il Dozyear a velocità orbitale, durante la Fase D4 il Comandante può ordinare…» → la condición se fija al empezar el Dozyear y no cambia durante D1–D4.
//  I3a Zepelín: Estrella con gigante gaseoso + Melma addomesticada: desplegar un Dustbug (E2b o Workcell «MHD Dustbug» con éxito) añade 1 Escudo y 1 de combustible EN LUGAR del efecto normal (no se coloca el Dustbug).
//      E2j Aerogel añade 1 de combustible en esas condiciones.  «L'Arrivo non è necessario per il rifornimento.»
//  I3b Terraformación: orbitando una Goldilocks; Dropstone (E2h) o Workcell «Deep Hot Fusion» (ISE05: «PUEDE» descargar las baterías 1 paso y expulsar el motor para +1 gota);
//      «può essere eseguita fino a due volte» (+2 gotas máx.): una 3ª no puede hacerse.
// LÍMITES: «ogni Ideologia ha almeno 1 Melma addomesticata» se lee como ≥1 Melma domesticada a bordo (con 6 Ideologías y 5 formas la lectura estricta es imposible); la condición «almeno due idratazione necessaria» de I3b
//          (texto con icono de gota perdido) no se aplica: cualquier Goldilocks permite terraformar; el tope de 2 gotas es por estrella.
// Uso: node audit/oracle58.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 1500;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 5858; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const SHAPES = ['wardens', 'engine', 'batteries', 'jars', 'life'];
function atGame(seed, np, fn) { const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; const L = new IS.Learner({ eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 3 && g.ship.bps.length >= 3 && !g.over) && q++ < 30000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } return fn(g); }
const gen = (it, pickFn) => { let r = it.next(), n = 0; const asked = [], ev = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); ev.push(r.value); if (r.value && r.value.t === 'choose') { asked.push(r.value); r = it.next(pickFn ? pickFn(r.value) : r.value.options[0].v); } else r = it.next(); } return { asked, ev }; };
const ST = (() => { const g = new IS.Game({ seed: 1, players: 2, ai: [0, 1] }); return Object.keys(g.map.nodes).filter(n => g.map.nodes[n].type === 'star' && g.systemOf(n)).map(Number); })();
const sysFacts = (g, st) => { const s = g.systemOf(st); const w = []; (s.slots || []).forEach(sl => sl.forEach(x => w.push(x[0]))); (s.fixed || []).forEach(x => w.push(x[0] === 'earth' ? 'gold_earth' : x[0]));
  return { gas: w.includes('icy'), gold: w.some(x => /^gold/.test(x)) }; };   // 'icy' = gigante gaseoso (data/systems.py); Goldilocks = gold_* o Tierra
const FT = 6; let cnt = {};
// ---------- I3: la condición se fija al empezar el Dozyear (D1) y no se recalcula ----------
for (let k = 0; k < Math.min(N, 200); k++) atGame(7700 + k * 11, [1, 2, 3][k % 3], g => {
  const sh = g.ship; const st = pick(ST); sh.speed = ri(0, 4); sh.orbitStar = rnd() < 0.7 ? st : null; const exp = sh.orbitStar != null && sh.speed === 0;
  const it = g.phaseD1(); sh.orbitD4 = !exp; it.next();   // ejecuta solo hasta la primera pregunta de D1
  chk('I3-D1-fija-si-empezo-el-Dozyear-en-orbita', sh.orbitD4 === exp, `orbit ${sh.orbitStar} v ${sh.speed} => ${sh.orbitD4}`);
  // D4 NO recalcula: se cambia la velocidad/órbita tras D1 y D4 mantiene el valor del inicio del Dozyear
  const v0 = sh.orbitD4; sh.speed = 2; sh.orbitStar = null; g.assign = {}; const sv = { r: g.resolveNotices, e: g.endgameCheck }; g.resolveNotices = function* () {}; g.endgameCheck = function* () {};
  gen(g.phaseD4()); chk('I3-D4-no-recalcula-la-condicion-del-inicio-del-Dozyear', sh.orbitD4 === v0, `${v0} -> ${sh.orbitD4}`); g.resolveNotices = sv.r; g.endgameCheck = sv.e; cnt.orbit = (cnt.orbit || 0) + 1;
});
// ---------- I3a: Workcell «MHD Dustbug» (ISW04) ----------
for (let k = 0; k < N; k++) atGame(8800 + k * 17, [1, 2, 3][k % 3], g => {
  const sh = g.ship; const ch = pick(IDS.filter(i => g.mats[i])); const st = pick(ST); const f = sysFacts(g, st); gen(g.exploreStar(st));
  sh.orbitStar = rnd() < 0.85 ? st : null; sh.orbitD4 = rnd() < 0.75; sh.fuel = ri(0, 6); const gooN = ri(0, 3); SHAPES.forEach((s, i) => g.goo[s] = i < gooN ? { state: 'domesticated', owner: ch } : { state: 'pile' });
  // escudos disponibles en playmats
  const free = IDS.filter(i => g.mats[i] && !sh.shields.find(s => s.color === i)); const avail = []; for (const i of free) { const b = rnd() < 0.6; g.mats[i].slots[2].busted = b; g.mats[i].slots[2].shield = b; if (b) avail.push(i); }
  const B = { fuel: sh.fuel, shields: sh.shields.length, bugs: JSON.stringify(g.dustbugs.map(b => b.pos)) }; const cond = sh.orbitD4 && sh.orbitStar != null && sysFacts(g, sh.orbitStar).gas && gooN > 0;
  let r; try { r = gen(g._EFFECT.ISW04.call(g, ch, {}, {}), v => v.kind === 'addShield' ? v.options[0].v : v.options[0].v); } catch (e) { r = null; }
  cnt.isw04 = (cnt.isw04 || 0) + 1;
  chk('X-ISW04-ejecutable', !!r, 'no se pudo invocar ISW04');
  if (!r) return;
  if (cond) { cnt.zep = (cnt.zep || 0) + 1;
    chk('I3a-MHD-Dustbug-zepelin-+1-combustible', g.ship.fuel === Math.min(FT, B.fuel + 1), `${B.fuel}->${g.ship.fuel}`);
    chk('I3a-MHD-Dustbug-zepelin-Escudo-a-la-proa', g.ship.shields.length === B.shields + (avail.length ? 1 : 0), `${B.shields}->${g.ship.shields.length} avail ${avail.length}`);
    chk('I3a-zepelin-en-lugar-del-efecto-normal-no-se-coloca-Dustbug', JSON.stringify(g.dustbugs.map(b => b.pos)) === B.bugs && !r.asked.some(a => a.kind === 'dustbug'), '');
  } else { chk('I3a-sin-condicion-no-hay-zepelin', g.ship.fuel === B.fuel && g.ship.shields.length === B.shields, `fuel ${B.fuel}->${g.ship.fuel}`); }
});
// ---------- I3b: Workcell «Deep Hot Fusion» (ISE05) y tope de 2 gotas ----------
for (let k = 0; k < N; k++) atGame(9900 + k * 19, [1, 2, 3][k % 3], g => {
  const sh = g.ship; const ch = pick(IDS.filter(i => g.mats[i])); const st = pick(ST); const f = sysFacts(g, st); gen(g.exploreStar(st));
  sh.orbitStar = rnd() < 0.85 ? st : null; sh.charge = ri(1, 6); g.terra = {}; const t0 = ri(0, 2); g.terra[st] = t0; if (!g.bpOf('engine')) return;
  const hadEngine = !!g.bpOf('engine'); const B = { charge: sh.charge, terra: t0 };
  const yes = rnd() < 0.5; let r; try { r = gen(g._EFFECT.ISE05.call(g, ch, {}, {}), v => v.kind === 'deepHotFusion' ? yes : v.options[0].v); } catch (e) { chk('X-ISE05-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); return; }
  const inOrbit = sh.orbitStar != null && sysFacts(g, sh.orbitStar).gold; const can = B.charge - 1 >= 1; const tcount = (g.terra[st] || 0); const asked = r.asked.some(a => a.kind === 'deepHotFusion'); cnt.dhf = (cnt.dhf || 0) + 1;
  const room = (sh.orbitStar === st ? B.terra : 0) < 2;
  const should = inOrbit && can && room;
  chk('I3b-DHF-solo-pregunta-en-orbita-de-Goldilocks-con-baterias-y-cupo', asked === should, `orbita-gold ${inOrbit} carga ${B.charge} terra ${B.terra}`);
  if (should) { cnt.dhfq = (cnt.dhfq || 0) + 1;
    chk('I3b-DHF-«puede»-si-NO-no-cambia-nada', yes || (sh.charge === B.charge && !!g.bpOf('engine') && tcount === B.terra), `charge ${B.charge}->${sh.charge}`);
    if (yes) { chk('I3b-DHF-descarga-1-paso', sh.charge === B.charge - 1, `${B.charge}->${sh.charge}`); chk('I3b-DHF-expulsa-el-motor', !g.bpOf('engine'), ''); chk('I3b-DHF-+1-gota', tcount === B.terra + 1, `${B.terra}->${tcount}`); chk('I3b-max-2-gotas', tcount <= 2, ''); }
  } else chk('I3b-DHF-sin-condicion-no-cambia-nada', sh.charge === B.charge && !!g.bpOf('engine') && tcount === B.terra, `charge ${B.charge}->${sh.charge} terra ${B.terra}->${tcount}`);
});
// ---------- F1d/D1: taskPossible refleja exactamente I3a/I3b ----------
for (let k = 0; k < N; k++) atGame(5500 + k * 29, [1, 2, 3][k % 3], g => {
  const sh = g.ship; const id = pick(IDS.filter(i => g.mats[i])); const shape = pick(SHAPES.filter(x => g.bpOf(x))); if (!shape) return; const st = pick(ST); const f = sysFacts(g, st); gen(g.exploreStar(st));
  sh.orbitStar = rnd() < 0.8 ? st : null; sh.orbitD4 = rnd() < 0.7; sh.ignitedNow = rnd() < 0.6; sh.fuel = ri(0, 6); g.terra = {}; g.terra[st] = ri(0, 2); const gooN = ri(0, 2); SHAPES.forEach((x, i) => g.goo[x] = i < gooN ? { state: 'domesticated', owner: id } : { state: 'pile' });
  const fo = sh.orbitStar != null ? sysFacts(g, sh.orbitStar) : { gas: false, gold: false };
  chk('I3b-taskPossible-dropstone', !!g.taskPossible(id, shape, 'dropstone') === !!(sh.orbitD4 && sh.orbitStar != null && fo.gold && sh.ignitedNow && sh.fuel >= 1 && (sh.orbitStar === st ? g.terra[st] : 0) < 2), `orb ${sh.orbitD4} gold ${fo.gold} ign ${sh.ignitedNow} fuel ${sh.fuel} terra ${g.terra[st]}`);
  chk('I3a-taskPossible-aerogel', !!g.taskPossible(id, shape, 'aerogel') === !!(sh.orbitD4 && sh.orbitStar != null && fo.gas && gooN > 0), `orb ${sh.orbitD4} gas ${fo.gas} goo ${gooN}`); cnt.tp = (cnt.tp || 0) + 1;
});
// ---------- I3b: Terraformación llega como mucho a 2 gotas (Dropstone + DHF juntos) ----------
for (let k = 0; k < 60; k++) atGame(6600 + k * 23, 2, g => {
  const st = pick(ST); gen(g.exploreStar(st)); g.terra = {}; for (let i = 0; i < 5; i++) gen(g.addDrop(st)); chk('I3b-addDrop-tope-2', g.terra[st] === 2, String(g.terra[st]));
  const rec = g.explored[st]; const h0 = rec && rec.slots.length ? g.hydration(st, 0, rec.slots[0].worlds[0] && rec.slots[0].worlds[0][1]) : null; cnt.cap = (cnt.cap || 0) + 1;
});
chk('cobertura', N < 1000 || ((cnt.orbit || 0) >= 20 && (cnt.zep || 0) >= 10 && (cnt.dhfq || 0) >= 10), JSON.stringify(cnt));
console.log(`oracle58: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
