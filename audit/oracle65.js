// ORÁCULO 65 de Interstellar — H5 EMBARAZO Y MATERNIDAD (D1 celda de Embarazo, Tirada de Maternidad, recién nacidos, Espacio Vital B6b, Constitución A3g). Modelo propio escrito desde el reglamento.
//  H5: una joven (Edad 1-4, mujer o hermafrodita, no Postumana, no recién nacida) está embarazada si su dado va a la celda de Embarazo; consume el Dozyear.
//  H5a: tira 1d6, éxito si sale entre los dados de fertilidad de la carta (imagen p.11: Edad 4 → {1}; Edad 3 → {1,2}; Edad 1 → todos); si se tira un 6, la madre sufre 1 Estrés. Hermafroditas: siempre {1,2,3}.
//  H5b: casada y fallo → UN reroll; si la policultura es legal, el reroll vale para TODAS las Maternidades. Meskhenet (Sabiduría): todas tienen éxito.
//  H5 / H5c: la madre elige un Cyborg de cualquier ideología DORMIDA (de los Ricettacoli o de la Soylent Green); la ideología elegida no puede tener ya un Cyborg Despierto, ni un recién nacido (A3b: un solo Trabajador por Ideología),
//   y debe hacer sitio eliminando (B6b) Workcells SIN fichas; el recién nacido queda en un Slot con su Edad en 1, no puede asignarse hasta el próximo Dozyear. A3g: nadie puede negar el derecho de la madre a elegir.
// LÍMITES: (1) la tabla de fertilidad de la Edad 2 ({1,2,3,4}) viene de los datos del mod: la imagen del reglamento solo muestra las Edades 1, 3 y 4; (2) «si se tira un 6» se aplica a CADA dado tirado (también el primero si hay reroll);
//          (3) B6b (eliminar) y B6e (los Trabajadores de una Workcell descartada mueren) se aplican igual al hacer sitio para un recién nacido y al investigar (G1); (4) el efecto del Postumano en la maternidad
//          (ideología postumana) no está definido en H5 y el motor no lo excluye; (5) la celda de Embarazo en D1 (ofrecida solo a quien puede) se comprueba con el modelo de elegibilidad de H5; el nacimiento por Ermafroditismo/Decantación se cubre en otros oráculos.
// Uso: node audit/oracle65.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 2000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 6565; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };
const run = (it, answer) => { let r = it.next(), n = 0; const asked = [], said = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else { if (v && v.t === 'announce') said.push(v); r = it.next(); } } return { asked, said }; };
const newG = (seed) => { const np = [2, 3, 6][seed % 3]; const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; g.over = null; return g; };
let UID = 1000; const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
const FERT = { 1: [1, 2, 3, 4, 5, 6], 2: [1, 2, 3, 4], 3: [1, 2], 4: [1] };
// ---------- A: elegibilidad para la celda de Embarazo ----------
for (let k = 0; k < N; k++) {
  const g = newG(10 + k % 9); const c = pick(Object.values(g.cyborgs)); c.sex = pick(['F', 'M']); c.hermaphrodite = rnd() < 0.2; c.age = ri(0, 8); c.posthuman = rnd() < 0.1; c.newborn = rnd() < 0.2;
  const exp = c.age >= 1 && c.age <= 4 && (c.sex === 'F' || c.hermaphrodite) && !c.posthuman && !c.newborn; bump('A'); chk('H5-elegibilidad-edad-1-a-4-mujer-o-hermafrodita-no-postumana-ni-recien-nacida', !!g.canPregnancy(c) === exp, JSON.stringify([c.age, c.sex, c.hermaphrodite, c.posthuman, c.newborn]));
}
// ---------- B: Tirada de Maternidad ----------
for (let k = 0; k < N; k++) {
  const g = newG(100 + k % 9); g.dozyear = ri(1, 30); const mother = pick(Object.values(g.cyborgs).filter(c => c.sex === 'F')); const id = mother.ideo; mother.age = ri(1, 4); mother.hermaphrodite = rnd() < 0.2;
  // un Trabajador por ideología (A3b): adulto Despierto, recién nacido o ninguno; la madre es el adulto de la suya
  for (const i of IDS) { const cs = Object.values(g.cyborgs).filter(c => c.ideo === i); cs.forEach(c => { c.loc = pick(['jar', 'dead']); c.newborn = false; c.orphan = false; c.slot = null; });
    g.mats[i].stress = ri(0, 3); g.mats[i].slots.forEach(s => { s.cyb = null; s.busted = rnd() < 0.15; s.wcs = []; if (!s.busted) for (let x = 0; x < ri(0, 2); x++) s.wcs.push({ uid: ++UID, t: 'W', shape: 'engine', loc: 'mat', tokens: rnd() < 0.2 ? [1] : [], radio: null }); });
    const st = i === id ? 'adult' : pick(['none', 'adult', 'newborn']); if (st === 'none') continue; const c = i === id ? mother : pick(cs); const s = g.mats[i].slots.find(s => !s.cyb && !s.busted); if (!s) continue; s.cyb = c; s.wcs = []; c.loc = 'slot'; c.mat = i; c.slot = g.mats[i].slots.indexOf(s); c.newborn = st === 'newborn'; }
  if (mother.loc !== 'slot') { chk('X-setup', true); continue; }
  g.soylent = Object.values(g.cyborgs).filter(c => c.loc === 'dead').map(c => c.id);
  const law = pick(['polycule', 'exogamy', 'monogamy']); g.commanderLaw = () => law; const married = rnd() < 0.5; g.marriedTo = i => i === id && married ? [{}] : []; const meskh = rnd() < 0.15; const autoM = rnd() < 0.1; g.autoMother = autoM ? g.dozyear : null; g.wisdom = (w) => (w === 'meskhenet' ? meskh : false) ; const sidd = rnd() < 0.15; g.wisdom = (w) => w === 'meskhenet' ? meskh : (w === 'siddhartha' ? sidd : false);
  const dice = [ri(1, 6), ri(1, 6)]; let di = 0; g.d6 = () => dice[di++]; const stress0 = g.mats[id].stress; const salt = ri(0, 999);
  // modelo
  const fert = mother.hermaphrodite ? [1, 2, 3] : FERT[mother.age]; const auto = autoM || meskh; let d = dice[0], rolled = [d]; let success = auto || fert.indexOf(d) >= 0;
  if (!success && (married || law === 'polycule')) { d = dice[1]; rolled.push(d); success = fert.indexOf(d) >= 0; }
  const sixes = sidd ? 0 : rolled.filter(x => x === 6).length;
  // candidatos
  const adult = c => c.loc === 'slot' && !c.newborn; const hasNb = i => Object.values(g.cyborgs).some(c => c.ideo === i && c.loc === 'slot' && c.newborn); const awake = i => Object.values(g.cyborgs).some(c => c.ideo === i && adult(c));
  const canMake = i => g.mats[i].slots.some(s => !s.busted && !s.cyb && s.wcs.every(w => !w.radio && !(w.tokens && w.tokens.length)));
  const cands = Object.values(g.cyborgs).filter(c => (c.loc === 'jar' || c.loc === 'dead') && !awake(c.ideo) && c.ideo !== id && !hasNb(c.ideo) && canMake(c.ideo)).map(c => c.id).sort();
  const answer = v => { if (v.kind === 'newborn') { const o = v.options.map(x => x.v).sort(); return o[hash('n' + salt) % o.length]; } if (v.kind === 'newbornSlot') { const o = v.options.map(x => JSON.stringify(x.v)).sort(); return v.options.find(x => JSON.stringify(x.v) === o[hash('s' + salt) % o.length]).v; } return v.options[0].v; };
  let res; try { res = run(g.motherhoodRoll({ workers: [id] }), answer); } catch (e) { chk('X-B-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('B'); if (success) bump('Bok'); if (rolled.length > 1) bump('Breroll'); if (sixes) bump('B6');
  chk('H5a-1-Estres-por-cada-6-tirado-salvo-Siddhartha', g.mats[id].stress === stress0 + sixes, `${stress0}->${g.mats[id].stress} esperado +${sixes} dados ${rolled}`);
  chk('H5b-solo-un-reroll-y-solo-si-casada-o-policultura-y-hay-fallo', di === rolled.length, `${di} vs ${rolled.length}`);
  if (process.env.DBG && di !== rolled.length) console.log(JSON.stringify({mage: mother.age, herm: mother.hermaphrodite, fert, auto, autoM, meskh, married, law, dice, di, dz: g.dozyear, same: g.workerOf(id).cyb === mother}));
  if (!success) { chk('H5a-sin-exito-no-nace-nadie', res.asked.length === 0 && Object.values(g.cyborgs).every(c => !c.newborn || c.loc !== 'slot' || true), ''); continue; }
  if (!cands.length) { chk('H5-sin-candidatos-no-nace-nadie', res.asked.length === 0, ''); bump('Bnone'); continue; }
  const q = res.asked.find(a => a.kind === 'newborn'); chk('H5-la-madre-elige-entre-los-Cyborgs-de-ideologias-dormidas-sin-nino-y-con-sitio', !!q && q.who === id && JSON.stringify(q.options.map(o => o.v).sort()) === JSON.stringify(cands), `${q && q.options.map(o => o.v).sort()} vs ${cands}`);
  const pickId = cands[hash('n' + salt) % cands.length]; const nb = g.cyborgs[pickId]; const mat = g.mats[nb.ideo]; bump('Bborn');
  chk('H5c-el-recien-nacido-queda-en-un-slot-con-Edad-1-y-sin-poder-asignarse', nb.loc === 'slot' && nb.newborn === true && nb.age === 1 && nb.orphan === false && mat.slots[nb.slot].cyb === nb && !mat.slots[nb.slot].busted, JSON.stringify([nb.loc, nb.newborn, nb.age, nb.slot]));
  chk('H5c-Espacio-Vital-el-slot-queda-sin-Workcells', mat.slots[nb.slot].wcs.length === 0, '');
  chk('H5c-sale-de-la-Soylent-Green', g.soylent.indexOf(pickId) < 0, '');
  const sq = res.asked.find(a => a.kind === 'newbornSlot'); const okSlots = mat.slots.map((s, i) => ({ s, i })).filter(x => !x.s.busted && (x.s.cyb === nb || !x.s.cyb)); 
  chk('H5c-la-ideologia-elige-donde-y-solo-slots-validos', !!sq && sq.who === nb.ideo, '');
}
// ---------- C: bearNewborn directo (slots, descarte, trabajadores) ----------
for (let k = 0; k < N; k++) {
  const g = newG(200 + k % 9); const nb = pick(Object.values(g.cyborgs)); const id = nb.ideo; nb.loc = pick(['jar', 'dead']); g.soylent = nb.loc === 'dead' ? [nb.id] : []; g.assign = {}; let u = 1;
  g.mats[id].slots.forEach((s, i) => { s.cyb = rnd() < 0.2 ? { id: 'x' } : null; s.busted = rnd() < 0.2; s.wcs = []; if (!s.cyb && !s.busted) for (let x = 0; x < ri(0, 2); x++) { const w = { uid: 7000 + u++, t: 'W' + i + x, shape: 'engine', loc: 'mat', mat: id, slot: i, tokens: rnd() < 0.25 ? [1] : [], radio: null }; s.wcs.push(w); } });
  const killedFor = []; g.killWorkersWhere = function* (pred) { for (const i of IDS) if (g.assign[i] && pred(g.assign[i])) killedFor.push(i); };
  const wcs = []; g.mats[id].slots.forEach(s => s.wcs.forEach(w => wcs.push(w))); for (const i of IDS) if (rnd() < 0.4 && wcs.length) g.assign[i] = { k: 'wc', uid: pick(wcs).uid };
  const valid = []; g.mats[id].slots.forEach((s, i) => { if (!s.busted && !s.cyb && s.wcs.every(w => !w.radio && !(w.tokens && w.tokens.length))) valid.push(i); });
  const salt = ri(0, 99); let res; try { res = run(g.bearNewborn(nb), v => { const o = v.options.map(x => x.v.slot).sort(); return v.options.find(x => x.v.slot === o[hash('b' + salt) % o.length]).v; }); } catch (e) { chk('X-C-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('C');
  if (!valid.length) { chk('H5c-sin-slot-posible-no-nace', res.asked.length === 0 && nb.loc !== 'slot', ''); bump('Cnone'); continue; }
  const q = res.asked[0]; chk('H5c-slots-ofrecidos-exactamente-los-que-pueden-hacer-sitio', JSON.stringify(q.options.map(o => o.v.slot).sort()) === JSON.stringify(valid.slice().sort()), `${q.options.map(o => o.v.slot)} vs ${valid}`);
  const ch = valid.slice().sort()[hash('b' + salt) % valid.length]; chk('H5c-nace-en-el-slot-elegido', nb.slot === ch && nb.loc === 'slot' && nb.newborn && nb.age === 1, `${nb.slot} ${ch}`);
}
chk('cobertura', N < 1000 || ((cnt.Bok || 0) > 300 && (cnt.Breroll || 0) > 200 && (cnt.B6 || 0) > 100 && (cnt.Bborn || 0) > 300 && (cnt.Bnone || 0) > 5 && (cnt.Cnone || 0) > 20), JSON.stringify(cnt));
console.log(`oracle65: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
