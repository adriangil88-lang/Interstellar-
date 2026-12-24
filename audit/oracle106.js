// ORÁCULO 106 de Interstellar — CUARTO barrido de mutación masiva (semilla 999, 257 mutantes nuevos) contra los oráculos 47–105: 212 muertos, 45 supervivientes (82 %). Se cierran los que tienen regla:
//  [I4/E2f] Pod relativista y Pod de Jars: aterriza en una estrella «a non più di 4 spazi di distanza» POR DELANTE (no hacia atrás, no la propia).
//  [D5h] Si no queda ningún espacio por delante y la velocidad es ≥ 1 la nave abandona el mapa; a velocidad 0 no.
//  [E2b/E2c] Ignición y Dropstone con EXACTAMENTE 1 paso de combustible son posibles (sin Doble Delta-V); con 0 no.
//  [I3a] Zepelines de reabastecimiento: órbita D4 en estrella con Gigante Gaseoso y alguna Melma domesticada: +1 de combustible y un Escudo a la proa de una Ideología con Escudo en la ranura 3 rota que no esté ya en la proa.
//  [F3/D4b] Protesta contra el Comandante: cualquier otra Ideología puede protestar; una casada con el Comandante bajo Monogamia o Matrimonios Combinados no; si protesta casada se divorcia automáticamente.
//  [SEATS] Los mutantes de la tabla de asientos que aumentan capacidad por encima de 6 planchas no tienen efecto observable (equivalentes).
// LÍMITES: equivalentes y sin regla (reloj anti-estancamiento, PRNG, guardas de módulo, hashes, textos, `canReceiveResearch`, `useReqMet` —siempre true—) quedan declarados en RULESAUDIT.md.
// Uso: node audit/oracle106.js
const IS = require('../engine/ai.js');
let ok = 0, fails = 0; const seenF = {}; const cnt = {}; const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n == null ? 1 : n); };
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const SHAPES = ['engine', 'batteries', 'jars', 'life', 'wardens'];
function atGame(seed, np, fn) { const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; const L = new IS.Learner({ storage: { get: () => null, set: () => {} }, eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 2 && !g.over && g.phase === 'D1') && q++ < 30000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } return fn(g); }
const drain = (gen, ch) => { let r = gen.next(), n = 0; const ev = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const q = r.value; ev.push(q); let ans; if (q && q.t === 'choose') ans = ch ? ch(q) : q.options[0].v; r = gen.next(ans); } return ev; };
const noYes = q => q.options.length === 2 && q.options.every(o => typeof o.v === 'boolean') ? false : q.options[0].v;
const freeSlot = (g, id, avoidCyb) => { const m = g.mats[id]; let s = m.slots.find(s => !s.busted && !s.cyb && s.wcs.length < 2); if (!s) { s = m.slots[0]; s.busted = false; s.cyb = null; s.wcs = []; } return s; };
const find = (g, shape) => g.ship.bps.find(b => b.shape === shape);


const seeds = [2, 3, 6, 2, 3, 6];
for (let t = 0; t < 6; t++) { const seed = 23000 + t * 89, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    const baseBps = () => SHAPES.map(s => ({ shape: s, fat: false, goo: false, cell: [null, null, null, null] }));
    // ===== starsAhead (≤4 por delante) =====
    { const sv = { map: g.map, nt: g.nodeType, pos: g.ship.pos, prev: g.ship.prev };
      const adj = { 0: [1, 7], 1: [0, 2], 2: [1, 3], 3: [2, 4], 4: [3, 5], 5: [4, 6], 6: [5], 7: [0, 8], 8: [7] }; g.map = Object.assign({}, sv.map, { adj }); const stars = new Set([4, 5, 8, 0, 7]); g.nodeType = n => stars.has(n) ? 'star' : 'space';
      g.ship.pos = 0; g.ship.prev = null; const f = d => g.starsAhead(d).sort((a, b) => a - b).join();
      W('I4-estrellas-a-≤4-espacios:-4-sí,-5-no,-la-propia-no', f(4) === '4,7,8', f(4)); W('I4-estrellas-a-≤5-espacios:-incluye-la-de-5', f(5) === '4,5,7,8', f(5)); W('I4-estrellas-a-≤1:-solo-la-adyacente', f(1) === '7', f(1));
      g.ship.prev = 7; W('I4-no-se-cuenta-hacia-atras-(por-donde-vino)', f(4) === '4', f(4)); g.ship.prev = 1; W('I4-viniendo-del-otro-lado:-la-estrella-de-4-no-esta-por-delante', f(4) === '7,8', f(4));
      // el Pod usa 4
      g.map = sv.map; g.nodeType = sv.nt; g.ship.pos = sv.pos; g.ship.prev = sv.prev;
      let used = []; const sa = g.starsAhead; g.starsAhead = d => { used.push(d); return []; };
      run(g.jarsPod('honor')); W('E2f-Pod-de-Jars-busca-estrellas-a-≤4', used.join() === '4', used.join());
      used = []; const NUGC = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.id === 'ISW03')))[0]; const sc = g.canDischarge; g.canDischarge = () => true; run(g.podLaunch('honor', NUGC, {})); g.canDischarge = sc; W('I4-Pod-relativista-busca-estrellas-a-≤4', used.join() === '4', used.join());
      g.starsAhead = sa; bump('ej_stars'); }
    // ===== D5h salir del mapa =====
    { const sv = { map: g.map, nt: g.nodeType, pos: g.ship.pos, prev: g.ship.prev, sp: g.ship.speed, lm: g.leaveMap }; let left = 0; g.leaveMap = function* () { left++; };
      g.map = Object.assign({}, sv.map, { adj: Object.assign({}, sv.map.adj, { 9990: [9991], 9991: [9990, 9992], 9992: [9991] }) }); g.nodeType = n => 'space'; g.ship.pos = 9990; g.ship.prev = 9991;
      const go = sp => { left = 0; g.ship.speed = sp; run(g.orientShip()); return left; };
      W('D5h-callejon-sin-salida-con-velocidad-≥1:-abandona-el-mapa', go(1) === 1 && go(3) === 1, ''); W('D5h-callejon-sin-salida-a-velocidad-0:-no-abandona-el-mapa', go(0) === 0, '');
      g.ship.pos = 9991; g.ship.prev = 9990; W('D5h-con-un-espacio-por-delante:-no-abandona-el-mapa', go(2) === 0 && g.ship.facing === 9992, `${left} ${g.ship.facing}`);
      g.map = sv.map; g.nodeType = sv.nt; Object.assign(g.ship, { pos: sv.pos, prev: sv.prev, speed: sv.sp }); g.leaveMap = sv.lm; bump('ej_D5h'); }
    // ===== combustible exactamente 1 =====
    { const id = 'honor'; const sv = { bps: g.ship.bps, fuel: g.ship.fuel, ch: g.ship.charge, orb: g.ship.orbitD4, st: g.ship.orbitStar, ign: g.ship.ignitedNow, sp: g.ship.speed, gg: g.hasGoldilocks, ad: g.addDrop, terra: g.terra, as: Object.assign({}, g.assign) };
      for (const k of Object.keys(g.assign)) delete g.assign[k]; g.ship.bps = baseBps(); g.ship.charge = 6; g.ship.orbitD4 = true; g.ship.orbitStar = g.map.sol; g.ship.ignitedNow = true; g.hasGoldilocks = () => true; g.terra = {}; let drops = 0; g.addDrop = function* () { drops++; }; g.ship.speed = 2;
      g.ship.fuel = 1; W('E2b-ignicion-con-1-de-combustible:-posible', g.taskPossible(id, 'engine', 'ignition') === true, ''); W('E2c-dropstone-con-1-de-combustible:-posible', g.taskPossible(id, 'engine', 'dropstone') === true, '');
      const r = run(g.doTask(id, { k: 'maint', shape: 'engine', cell: 'ignition' })); const q = r.asked.find(x => x.kind === 'ignition'); W('E2b-ignicion-con-1-de-combustible:-sin-Doble-Delta-V', !!q && q.options.every(o => o.v.n === 1), JSON.stringify(q && q.options.map(o => o.v)));
      W('E2b-ignicion-con-1-de-combustible:-lo-gasta', g.ship.fuel === 0, String(g.ship.fuel));
      g.ship.fuel = 1; g.ship.orbitStar = g.map.sol; g.ship.orbitD4 = true; g.ship.ignitedNow = true; run(g.doTask(id, { k: 'maint', shape: 'engine', cell: 'dropstone' })); W('E2c-dropstone-con-1-de-combustible:-lo-hace-y-gasta-1', drops === 1 && g.ship.fuel === 0, `${drops} ${g.ship.fuel}`);
      g.ship.fuel = 0; W('E2b-ignicion-sin-combustible:-imposible', g.taskPossible(id, 'engine', 'ignition') === false, ''); W('E2c-dropstone-sin-combustible:-imposible', g.taskPossible(id, 'engine', 'dropstone') === false, '');
      Object.assign(g.ship, { bps: sv.bps, fuel: sv.fuel, charge: sv.ch, orbitD4: sv.orb, orbitStar: sv.st, ignitedNow: sv.ign, speed: sv.sp }); g.hasGoldilocks = sv.gg; g.addDrop = sv.ad; g.terra = sv.terra; Object.assign(g.assign, sv.as); bump('ej_fuel1'); }
    // ===== Zepelines =====
    { const sv = { gg: g.hasGasGiant, goo: SHAPES.map(s => g.goo[s].state), orb: g.ship.orbitD4, st: g.ship.orbitStar, fuel: g.ship.fuel, sh: g.ship.shields, sl: IDS.map(i => [g.mats[i].slots[2].busted, g.mats[i].slots[2].shield]) };
      g.hasGasGiant = () => true; g.ship.orbitD4 = true; g.ship.orbitStar = g.map.sol; SHAPES.forEach(s => g.goo[s].state = 'domesticated'); g.ship.fuel = 2;
      IDS.forEach(i => { g.mats[i].slots[2].busted = false; g.mats[i].slots[2].shield = false; }); g.ship.shields = [{ color: IDS[1] }];
      g.mats[IDS[0]].slots[2].busted = true; g.mats[IDS[0]].slots[2].shield = true; g.mats[IDS[1]].slots[2].busted = true; g.mats[IDS[1]].slots[2].shield = true; g.mats[IDS[2]].slots[2].busted = true; g.mats[IDS[2]].slots[2].shield = false; g.mats[IDS[3]].slots[2].busted = false; g.mats[IDS[3]].slots[2].shield = true;
      const r = run(g.deployZeppelins('honor'), q => q.kind === 'addShield' ? IDS[0] : q.options[0].v); const q = r.asked.find(x => x.kind === 'addShield');
      W('I3a-Zepelines-+1-de-combustible', g.ship.fuel === 3, String(g.ship.fuel)); W('I3a-Zepelines-solo-ofrecen-Escudos-de-ranura-3-rota-con-Escudo-y-que-no-esten-ya-en-proa', !!q && q.options.map(o => o.v).join() === IDS[0], JSON.stringify(q && q.options.map(o => o.v)));
      W('I3a-Zepelines-el-Escudo-elegido-va-a-la-proa-y-reabre-su-ranura', g.ship.shields.some(s => s.color === IDS[0]) && g.mats[IDS[0]].slots[2].busted === false, '');
      g.ship.fuel = 2; g.ship.orbitD4 = false; W('I3a-Zepelines-fuera-de-orbita-D4:-no-hacen-nada', run(g.deployZeppelins('honor')).ev.length === 0 && g.ship.fuel === 2, ''); g.ship.orbitD4 = true;
      SHAPES.forEach(s => g.goo[s].state = 'wild'); W('I3a-Zepelines-sin-Melma-domesticada:-no-hacen-nada', run(g.deployZeppelins('honor')).ev.length === 0 && g.ship.fuel === 2, ''); SHAPES.forEach(s => g.goo[s].state = 'domesticated');
      g.hasGasGiant = () => false; W('I3a-Zepelines-sin-Gigante-Gaseoso:-no-hacen-nada', run(g.deployZeppelins('honor')).ev.length === 0 && g.ship.fuel === 2, '');
      g.hasGasGiant = sv.gg; SHAPES.forEach((s, k) => g.goo[s].state = sv.goo[k]); Object.assign(g.ship, { orbitD4: sv.orb, orbitStar: sv.st, fuel: sv.fuel, shields: sv.sh }); IDS.forEach((i, k) => { g.mats[i].slots[2].busted = sv.sl[k][0]; g.mats[i].slots[2].shield = sv.sl[k][1]; }); bump('ej_zep'); }
    // ===== protesta contra el Comandante =====
    { const sv = { cmd: g.commander, mar: g.marriages, cl: g.commanderLaw, em: g.endMarriage, ce: g.checkElection }; const A = IDS[0], B = IDS[1], C = IDS[2]; g.commander = A; let ended = 0; g.endMarriage = () => { ended++; }; g.checkElection = function* () {}; let law = 'x'; g.commanderLaw = () => law;
      const asked = (o) => { g.marriages = o.m || []; law = o.law || 'x'; ended = 0; const r = run(g.helmProtest('la ignición'), q => q.kind === 'helmProtest' ? !!(o.yes && o.yes === q.who) : q.options[0].v); return r.asked.filter(q => q.kind === 'helmProtest').map(q => q.who).sort().join(); };
      const all = IDS.filter(i => i !== A).sort().join();
      W('F3-todas-las-otras-ideologias-pueden-protestar', asked({}) === all, asked({})); W('F3-el-Comandante-no-protesta-contra-si-mismo', !asked({}).split(',').includes(A), '');
      const mar = [{ ideos: [A, B], cyb: [] }]; W('F4b-casada-con-el-Comandante-bajo-Monogamia:-no-puede-protestar', asked({ m: mar, law: 'monogamy' }) === IDS.filter(i => i !== A && i !== B).sort().join(), asked({ m: mar, law: 'monogamy' }));
      W('F4b-casada-con-el-Comandante-bajo-Matrimonios-Combinados:-no-puede-protestar', asked({ m: mar, law: 'arranged' }) === IDS.filter(i => i !== A && i !== B).sort().join(), '');
      W('F4b-casada-con-el-Comandante-bajo-otra-ley:-si-puede-protestar', asked({ m: mar, law: 'x' }) === all, '');
      asked({ m: mar, law: 'x', yes: B }); W('F3-protesta-de-la-casada-con-el-Comandante:-divorcio-automatico', ended === 1, String(ended)); asked({ m: [{ ideos: [B, C], cyb: [] }], law: 'x', yes: B }); W('F3-protesta-de-una-casada-con-otra:-sin-divorcio', ended === 0, String(ended));
      g.commander = sv.cmd; g.marriages = sv.mar; g.commanderLaw = sv.cl; g.endMarriage = sv.em; g.checkElection = sv.ce; bump('ej_protest'); }
    return true; });
  if (!done) console.log('(sin partida utilizable) seed', seed);
}
console.log('cobertura', JSON.stringify(cnt));
console.log(`oracle106: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
