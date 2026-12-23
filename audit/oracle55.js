// ORÁCULO 55 de Interstellar — TAREAS DE MANTENIMIENTO (E2 a–m, H2, I3a, I3b). Modelo propio escrito desde el reglamento.
//  H2a: no se puede ejecutar una tarea que descargaría las Baterías con carga 1 (carga−coste ≥1).   E2i Accensione: ≥1 de combustible y descarga 2 (grasa)/1 (magra); cambia la velocidad en 1 (el Comandante elige más/menos)
//   salvo que la ignición sea para Dropstone o Pod Ricettacolo (no cambia la velocidad); Doble Delta-V si el nivel de combustible ≤65 depósitos (cuesta 2 pasos y cambia 2); todas las Ideologías Despiertas ganan 1 Estrés.
//  E2g MHD: carga a 6 (grasa: solo con el motor encendido).  E2l EM: Baterías −4, +1 a todas las tiradas de plasma.  E2m Metal Espumado: ≥3 Aumentos de esa forma → adelgaza.  E2a Prospección: grasa −2/magra 0, mueve 1 Pepita de la proa.
//  E2b Dustbug (magra −1) / I3a Zepelín: si la estrella tiene gigante gaseoso, órbita desde el inicio del Dozyear y Melma addomesticada: +1 combustible y un Escudo (en lugar del efecto normal).  E2j Aerogel: +1 combustible en esas condiciones.
//  E2h Dropstone: órbita de un Ricciolo con motor encendido, gasta 1 de combustible sin cambiar la velocidad (+1 gota, máx. 2).
// Uso: node audit/oracle55.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 60;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 5555; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const TRACK = [0, 6, 17, 35, 65, 112, 190];   // tanques de combustible por nivel (C5c)
const SHAPES = ['wardens', 'engine', 'batteries', 'jars', 'life'];
function atGame(seed, np, fn) { const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; const L = new IS.Learner({ eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 3 && g.ship.bps.length >= 3 && !g.over) && q++ < 30000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } return fn(g); }
const gen = (g, pickFn) => { const it = g; let r = it.next(), n = 0, asked = [], ev = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); ev.push(r.value); if (r.value && r.value.t === 'choose') { asked.push(r.value); r = it.next(pickFn ? pickFn(r.value) : r.value.options[0].v); } else r = it.next(); } return { asked, ev }; };
const stars = (() => { const g = new IS.Game({ seed: 1, players: 2, ai: [0, 1] }); return Object.keys(g.map.nodes).filter(n => g.map.nodes[n].type === 'star' && g.systemOf(n)); })();
let cnt = {};
const TASKS = ['ignition', 'mhd', 'em', 'prospect', 'dustbug', 'aerogel', 'dropstone', 'foam'];
for (let k = 0; k < N * 8; k++) {
  const task = TASKS[k % TASKS.length];
  atGame(7000 + k * 13, [2, 3, 4][k % 3], g => {
    const id = pick(IDS.filter(i => g.mats[i])); const shape = pick(g.ship.bps).shape; const bp = g.bpOf(shape); bp.fat = rnd() < 0.5;
    if (task === 'foam') { const kk = ri(0, 4); IDS.filter(i => g.mats[i]).forEach((i, x) => g.mats[i].shadows.aug[shape] = x < kk); }
    const L0 = g.ship; L0.charge = ri(1, 6); L0.fuel = ri(0, 6); L0.speed = ri(0, 4); L0.ignitedNow = rnd() < 0.5; L0.emShields = ri(0, 1);
    const star = pick(stars); const sysOf = g.systemOf(star); const gas = (sysOf.slots || []).some(sl => sl.some(w => w[0] === 'icy')) || (sysOf.fixed || []).some(f => f[0] === 'icy');
    const gold = (sysOf.slots || []).some(sl => sl.some(w => /^gold/.test(w[0]))) || (sysOf.fixed || []).some(f => f[0] === 'earth');
    gen(g.exploreStar(star)); L0.orbitStar = rnd() < 0.8 ? star : null; L0.orbitD4 = rnd() < 0.7; g.terra = {}; if (rnd() < 0.5) g.terra[star] = ri(0, 2); const terra0 = g.terra[star] || 0;
    const gooN = ri(0, 3); SHAPES.forEach((s, i) => g.goo[s] = i < gooN ? { state: 'domesticated', owner: id } : { state: 'pile' });
    const nugs = g.cosmos.splice(0); g.ship.bow = []; nugs.forEach(n => { if (rnd() < 0.6) g.ship.bow.push(n); else g.mats[pick(IDS)].shadows.nuggets.push(n); });
    const aux = rnd() < 0.3 ? pick(['dropstone', 'jarspod']) : null; const other = pick(IDS.filter(i => i !== id));
    g.assign = {}; g.assign[id] = { k: 'maint', shape, cell: task }; if (aux) g.assign[other] = { k: 'maint', shape: 'batteries', cell: aux };
    g.commander = g.commander || id; g.ship.ghost = false; g.hasWWNugget = null;
    const fat = bp.fat, cost0 = ({ ignition: fat ? 2 : 1, em: 4, prospect: fat ? 2 : 0, dustbug: fat ? 0 : 1 }[task]) || 0;
    const B = { charge: L0.charge, fuel: L0.fuel, speed: L0.speed, bow: g.ship.bow.length, nugs: IDS.reduce((s, i) => s + g.mats[i].shadows.nuggets.length, 0), em: L0.emShields, shields: g.ship.shields.length, stress: IDS.map(i => g.mats[i].stress), aw: IDS.map(i => { const c = g.awakeCyborg && g.awakeCyborg(i); return !!(c && !c.newborn); }), fatNow: fat, ign: L0.ignitedNow };
    const can = n => B.charge - n >= 1; const engine = !!g.bpOf('engine'); cnt[task] = (cnt[task] || 0) + 1;
    let asked, ev; try { ({ asked, ev } = gen(g.doTask(id, g.assign[id]), v => { if (v.kind === 'ignition') { const o = v.options; return o[ri(0, o.length - 1)].v; } return v.options[0].v; })); } catch (e) { chk('X-sin-excepcion-' + task, false, e.stack.split('\n').slice(0, 3).join('|')); return; }
    const A = { charge: g.ship.charge, fuel: g.ship.fuel, speed: g.ship.speed, em: g.ship.emShields || 0, bow: g.ship.bow.length, nugs: IDS.reduce((s, i) => s + g.mats[i].shadows.nuggets.length, 0), shields: g.ship.shields.length, stress: IDS.map(i => g.mats[i].stress) };
    const failed = ev.some(e => e && e.t === 'announce' && /no se puede completar|ya no existe/.test(e.text));
    if (task === 'ignition') {
      const exp = B.fuel >= 1 && engine && can(cost0);
      chk('E2i-ignicion-posible-solo-con-combustible-motor-y-carga', exp === !failed, `fuel ${B.fuel} motor ${engine} carga ${B.charge} coste ${cost0}`);
      if (exp) {
        chk('E2i-descarga-segun-grasa-o-magra', A.charge === B.charge - cost0, `${B.charge}->${A.charge} fat ${fat}`);
        chk('E2i-motor-encendido', g.ship.ignitedNow === true, '');
        if (aux) { chk('E2i-ignicion-para-dropstone-o-pod-no-cambia-velocidad', A.speed === B.speed && asked.filter(a => a.kind === 'ignition').length === 0, `${B.speed}->${A.speed}, preguntas ${asked.length}`); chk('E2i-ignicion-auxiliar-gasta-1-de-combustible', A.fuel === B.fuel - 1, `${B.fuel}->${A.fuel}`); }
        else {
          const dbl = TRACK[B.fuel] <= 65 && B.fuel >= 2; const opts = []; if (B.speed < 4) opts.push([+1, 1]); if (B.speed > 0) opts.push([-1, 1]); if (dbl) { if (B.speed + 2 <= 4) opts.push([+1, 2]); if (B.speed - 2 >= 0) opts.push([-1, 2]); }
          const q = asked.find(a => a.kind === 'ignition'); chk('E2i-opciones-de-ignicion', !!q && q.options.length === opts.length && q.options.every(o => opts.some(x => x[0] === o.v.d && x[1] === o.v.n)), JSON.stringify(q && q.options.map(o => o.v)) + ' vs ' + JSON.stringify(opts) + ` fuel ${B.fuel} v ${B.speed}`);
          const dn = (B.fuel - A.fuel); const dv = A.speed - B.speed; chk('E2i-combustible-y-velocidad-coherentes', (dn === 1 || dn === 2) && Math.abs(dv) === dn, `fuel -${dn} v ${dv}`);
          chk('E2i-doble-delta-v-solo-con-≤65', dn === 1 || dbl, `${dn} con ${TRACK[B.fuel]}`);
        }
        chk('E2i-estres-a-las-Despiertas', IDS.every((i, x) => A.stress[x] === B.stress[x] + (B.aw[x] ? 1 : 0)) || Object.values(g.earthData).some(e => e.faceup && e.id === 'ISED02'), `${B.stress} ${A.stress} ${B.aw}`);
        if (A.speed > 0 && !aux) chk('E2i-sale-de-orbita-al-acelerar', g.ship.orbitStar == null, '');
      } else chk('E2i-fallo-no-cambia-nada', A.fuel === B.fuel && A.speed === B.speed && A.charge === B.charge, '');
    }
    if (task === 'mhd') { const exp = !(fat && !B.ign); chk('E2g-MHD-grasa-exige-motor-encendido', exp === !failed, `fat ${fat} ign ${B.ign}`); chk('E2g-MHD-carga-a-6', exp ? A.charge === 6 : A.charge === B.charge, `${B.charge}->${A.charge}`); }
    if (task === 'em') { const exp = can(4); chk('E2l-EM-solo-con-carga-suficiente', exp === !failed, `carga ${B.charge}`); if (exp) { chk('E2l-EM-descarga-4-y-suma-1', A.charge === B.charge - 4 && A.em === B.em + 1, `${B.charge}->${A.charge} em ${B.em}->${A.em}`); } else chk('E2l-fallo-no-cambia', A.charge === B.charge && A.em === B.em, ''); }
    if (task === 'prospect') { const exp = B.bow > 0 && (cost0 === 0 || can(cost0)); chk('E2a-Prospeccion-requisitos', exp === !failed, `proa ${B.bow} carga ${B.charge} coste ${cost0}`); if (exp) { chk('E2a-mueve-1-Pepita-de-proa-a-su-playmat', A.bow === B.bow - 1 && A.nugs === B.nugs + 1 && A.charge === B.charge - cost0, `${B.bow}->${A.bow} ${B.nugs}->${A.nugs}`); } else chk('E2a-fallo-no-cambia', A.bow === B.bow && A.nugs === B.nugs, ''); }
    if (task === 'dustbug') { const zep = L0.orbitD4 && L0.orbitStar != null && g.hasGasGiant(L0.orbitStar) && gooN > 0; if (cost0 === 0 || can(cost0)) { chk('E2b-Dustbug-descarga-segun-grasa-o-magra', A.charge === B.charge - cost0, `${B.charge}->${A.charge}`); if (zep) { chk('I3a-Zepelin-+1-combustible', A.fuel === Math.min(6, B.fuel + 1), `${B.fuel}->${A.fuel}`); } else chk('E2b-sin-gigante-gaseoso-no-da-combustible', A.fuel === B.fuel, `${B.fuel}->${A.fuel}`); } else chk('E2b-sin-carga-falla', failed && A.charge === B.charge, ''); }
    if (task === 'aerogel') { const zep = L0.orbitD4 && L0.orbitStar != null && g.hasGasGiant(L0.orbitStar) && gooN > 0; chk('E2j-Aerogel-+1-solo-en-orbita-de-gigante-gaseoso', A.fuel === (zep ? Math.min(6, B.fuel + 1) : B.fuel) && failed === !zep, `zep ${zep} ${B.fuel}->${A.fuel}`); }
    if (task === 'dropstone') { const exp = L0.orbitD4 && L0.orbitStar != null && g.hasGoldilocks(L0.orbitStar) && B.ign && B.fuel >= 1 && ((L0.orbitStar === star ? terra0 : 0) < 2); chk('E2h-Dropstone-requisitos', exp === !failed, `orbitD4 ${L0.orbitD4} gold ${g.hasGoldilocks(L0.orbitStar)} ign ${L0.ignitedNow} fuel ${B.fuel}`); if (exp) { chk('E2h-Dropstone-gasta-1-sin-cambiar-velocidad', A.fuel === B.fuel - 1 && A.speed === B.speed, `${B.fuel}->${A.fuel} v ${B.speed}->${A.speed}`); chk('I3b-+1-gota-max-2', (g.terra[L0.orbitStar] || 0) === Math.min(2, (L0.orbitStar === star ? terra0 : 0) + 1), `${terra0} -> ${g.terra[L0.orbitStar]}`); } else chk('E2h-fallo-no-cambia', A.fuel === B.fuel, ''); }
    if (task === 'foam') { const augs = g.allAugCount(shape); const exp = augs >= 3 && fat; chk('E2m-Metal-Espumado-requiere-3-Aumentos', augs >= 3 ? !failed || !fat : failed, `aumentos ${augs} fat ${fat}`); if (augs >= 3 && fat) chk('E2m-adelgaza-el-Blueprint', g.bpOf(shape) && g.bpOf(shape).fat === false, ''); if (!fat || augs < 3) chk('E2m-sin-efecto-no-cambia-el-Blueprint', g.bpOf(shape) && g.bpOf(shape).fat === fat, ''); }
  });
}
for (const np of [1, 2, 3, 6]) chk('F4-matrimonios-inicializados', Array.isArray(new IS.Game({ seed: 3, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }).marriages), String(np));
chk('cobertura', Object.keys(cnt).length === 8, JSON.stringify(cnt));
console.log(`oracle55: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
