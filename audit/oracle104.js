// ORÁCULO 104 de Interstellar — cuarta tanda sobre los supervivientes de los barridos de mutación (oráculos 99, 102, 103). Modelo independiente desde rules.txt:
//  [B12] Medallones: «una Ideología admite un solo Medallón por clase»: sin duplicado se concede; con duplicado el jugador ELIGE cuál conserva (el otro vuelve a la reserva); canAwardMedallion coherente. Clases: héroe (founder, champion), explorador (wispExplorer, galacticExplorer, detective), salvador (guardian, watchdog), emisión (paleBlueDot), científico (madScientist, panspermia).
//  [D5f/D5k] Orientación: a velocidad 0 en una Estrella (o intersección) la nave «puede ser rivolta in qualsiasi direzione»; en el resto «non può essere la direzione da cui proviene».
//  [D5j Fryby] En el último espacio de una Estrella con velocidad > 0 y Substar: opcional descargar baterías 1 paso, decelerar 1 y tirada de plasma (fila 5).
//  [B9d/B9e/H4a] La Melma de Baterías o de Motor se come TODO el combustible (si hay) en vez del Blueprint; sin combustible, se come el Blueprint; las demás Melmas comen el Blueprint; sabiduría de Arduinna impide comer el Blueprint.
//  [E4a] Aviso de masa seca: cambiar la velocidad 1 paso (+1 solo si <4; −1 solo si >0) o mover la nave 1 espacio.
// LÍMITES: Fryby solo se prueba con Substar y baterías simulados; sabiduría de Eris, ISA02/03 y los equivalentes de los oráculos 99/102/103 siguen declarados en RULESAUDIT.md.
// Uso: node audit/oracle104.js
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
for (let t = 0; t < 6; t++) { const seed = 21000 + t * 79, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    const baseBps = () => SHAPES.map(s => ({ shape: s, fat: false, goo: false, cell: [null, null, null, null] }));
    // ===== B12 medallones =====
    { const CL = { founder: 'hero', champion: 'hero', wispExplorer: 'explorer', galacticExplorer: 'explorer', detective: 'explorer', guardian: 'savior', watchdog: 'savior', paleBlueDot: 'broadcast', madScientist: 'scientist', panspermia: 'scientist' };
      for (const [k, c] of Object.entries(CL)) W(`B12-clase-de-${k}-=-${c}`, g.medClass(k) === c, g.medClass(k));
      const sv = g.medallions; const id = 'honor';
      g.medallions = {}; let r = run(g.awardMed('founder', id)); W('B12-sin-duplicado:-se-concede-sin-preguntar', g.medallions.founder === id && r.asked.length === 0, '');
      W('B12-conceder-el-mismo-medallon-otra-vez:-sin-preguntar', run(g.awardMed('founder', id)).asked.length === 0 && g.medallions.founder === id, '');
      W('B12-canAward:-misma-clase-distinta-no-se-puede-sin-elegir', g.canAwardMedallion('champion', id) === false, ''); W('B12-canAward:-otra-clase-si', g.canAwardMedallion('guardian', id) === true, ''); W('B12-canAward:-el-que-ya-tiene-si', g.canAwardMedallion('founder', id) === true, '');
      W('B12-canAward:-otra-ideologia-si', g.canAwardMedallion('champion', 'unity') === true, '');
      r = run(g.awardMed('champion', id), q => q.kind === 'medalKeep' ? 'new' : q.options[0].v); W('B12-duplicado-eligiendo-el-nuevo:-se-descarta-el-viejo', r.asked.length === 1 && g.medallions.champion === id && g.medallions.founder === undefined, JSON.stringify(g.medallions));
      g.medallions = { founder: id }; r = run(g.awardMed('champion', id), q => q.kind === 'medalKeep' ? 'old' : q.options[0].v); W('B12-duplicado-conservando-el-viejo:-no-se-concede-el-nuevo', g.medallions.founder === id && g.medallions.champion === undefined, JSON.stringify(g.medallions));
      g.medallions = { founder: 'unity' }; r = run(g.awardMed('champion', id)); W('B12-el-medallon-de-la-misma-clase-de-OTRA-ideologia-no-molesta', r.asked.length === 0 && g.medallions.champion === id && g.medallions.founder === 'unity', '');
      g.medallions = { guardian: id }; r = run(g.awardMed('detective', id)); W('B12-clases-distintas-conviven', r.asked.length === 0 && g.medallions.guardian === id && g.medallions.detective === id, '');
      g.medallions = {}; const ann = run(g.medalAnnounce('founder', id, 'texto')); W('B12-medalAnnounce-anuncia-si-lo-recibe', ann.ev.some(e => e.t === 'announce' && e.text === 'texto'), '');
      g.medallions = { founder: id }; const ann2 = run(g.medalAnnounce('champion', id, 'texto2'), q => q.kind === 'medalKeep' ? 'old' : q.options[0].v); W('B12-medalAnnounce-no-anuncia-si-conserva-el-anterior', !ann2.ev.some(e => e.t === 'announce' && e.text === 'texto2'), '');
      g.medallions = {}; W('B12-awardMedallion-sin-duplicado:-concede', g.awardMedallion('founder', id) === true && g.medallions.founder === id, '');
      W('B12-awardMedallion-mismo-medallon:-true', g.awardMedallion('founder', id) === true, ''); W('B12-awardMedallion-misma-clase:-false-y-no-cambia-nada', g.awardMedallion('champion', id) === false && g.medallions.champion === undefined && g.medallions.founder === id, JSON.stringify(g.medallions));
      W('B12-awardMedallion-otra-clase:-concede', g.awardMedallion('guardian', id) === true && g.medallions.guardian === id, ''); W('B12-giveMedallion-es-awardMedallion', g.giveMedallion('detective', 'unity') === true && g.medallions.detective === 'unity' && g.giveMedallion('wispExplorer', 'unity') === false, JSON.stringify(g.medallions));
      g.medallions = sv; bump('ej_B12'); }
    // ===== D5f/k orientación =====
    { const sv = { pos: g.ship.pos, prev: g.ship.prev, sp: g.ship.speed, fa: g.ship.facing }; const N = g.map.nodes.map((n, k) => k).filter(k => g.map.adj[k] && g.map.adj[k].length);
      const star = N.find(k => g.nodeType(k) === 'star' && g.map.adj[k].length >= 2), mid = N.find(k => g.nodeType(k) !== 'star' && g.map.adj[k].length === 2), inter = N.find(k => g.nodeType(k) !== 'star' && g.map.adj[k].length > 2);
      const opts = (pos, speed) => { g.ship.pos = pos; g.ship.speed = speed; g.ship.prev = g.map.adj[pos][0]; const r = run(g.orientShip(), q => q.options[0].v); const q = r.asked.find(x => x.kind === 'facing'); return q ? q.options.map(o => o.v).sort((a, b) => a - b).join() : 'sin'; };
      const all = p => g.map.adj[p].slice().sort((a, b) => a - b).join(), minus = p => g.map.adj[p].filter(n => n !== g.map.adj[p][0]).sort((a, b) => a - b).join();
      if (star != null) { W('D5f-velocidad-0-en-Estrella:-cualquier-direccion', opts(star, 0) === all(star), `${opts(star, 0)} vs ${all(star)}`); if (g.map.adj[star].length > 1) W('D5k-velocidad->0-en-Estrella:-no-la-de-donde-vino', opts(star, 2) === (g.map.adj[star].length - 1 > 1 ? minus(star) : 'sin'), `${opts(star, 2)} vs ${minus(star)}`); }
      if (inter != null) { W('D5k-velocidad-0-en-interseccion:-cualquier-direccion', opts(inter, 0) === all(inter), ''); W('D5k-velocidad->0-en-interseccion:-no-la-de-donde-vino', opts(inter, 1) === minus(inter), `${opts(inter, 1)} vs ${minus(inter)}`); }
      if (mid != null) W('D5k-espacio-simple-velocidad-0:-no-la-de-donde-vino-(solo-queda-1)', opts(mid, 0) === 'sin' && g.ship.facing === g.map.adj[mid].find(n => n !== g.map.adj[mid][0]), String(g.ship.facing));
      Object.assign(g.ship, { pos: sv.pos, prev: sv.prev, speed: sv.sp, facing: sv.fa }); bump('ej_orient'); }
    // ===== Fryby =====
    { const sv = { ship: Object.assign({}, g.ship), hs: g.hasSubstar, nt: g.nodeType, pr: g.plasmaRoll, cd: g.canDischarge, hb: g.hasBatteries, es: g.exploreStar, hi: g.helmIdeo }; let rows = [], disc = [];
      g.hasSubstar = () => true; g.canDischarge = () => true; g.hasBatteries = () => true; g.plasmaRoll = function* (r) { rows.push(r); }; g.exploreStar = function* () {}; const sd = g.discharge; g.discharge = n => { disc.push(n); };
      const n0 = g.map.sol; const go = (speed, fin, yes, o) => { rows = []; disc = []; g.ship.speed = speed; if (o && o.noSub) g.hasSubstar = () => false; if (o && o.noBat) g.hasBatteries = () => false; if (o && o.noDis) g.canDischarge = () => false; const r = run(g.onEnterSpace(n0, { final: fin }), q => q.kind === 'fryby' ? yes : q.options[0].v); g.hasSubstar = () => true; g.hasBatteries = () => true; g.canDischarge = () => true; return { asked: r.asked.some(q => q.kind === 'fryby'), speed: g.ship.speed }; };
      let r = go(3, true, true); W('Fryby-con-velocidad->0-en-el-ultimo-espacio:-se-pregunta', r.asked, ''); W('Fryby-aceptado:-descarga-1,-decelera-1,-plasma-fila-5', disc.join() === '1' && r.speed === 2 && rows.join() === '5', `${disc} ${r.speed} ${rows}`);
      r = go(3, true, false); W('Fryby-rechazado:-no-pasa-nada', disc.length === 0 && r.speed === 3 && rows.length === 0, '');
      r = go(0, true, true); W('Fryby-a-velocidad-0:-no-se-ofrece', !r.asked, ''); r = go(3, false, true); W('Fryby-si-no-es-el-ultimo-espacio:-no-se-ofrece', !r.asked, '');
      r = go(3, true, true, { noSub: true }); W('Fryby-sin-Substar:-no-se-ofrece', !r.asked, ''); r = go(3, true, true, { noBat: true }); W('Fryby-sin-Blueprint-de-baterias:-no-se-ofrece', !r.asked, ''); r = go(3, true, true, { noDis: true }); W('Fryby-sin-carga-suficiente:-no-se-ofrece', !r.asked, '');
      Object.assign(g.ship, sv.ship); g.hasSubstar = sv.hs; g.plasmaRoll = sv.pr; g.canDischarge = sv.cd; g.hasBatteries = sv.hb; g.exploreStar = sv.es; g.discharge = sd; bump('ej_fryby'); }
    // ===== Melma que se come el combustible / Blueprint =====
    { const sv = { bps: g.ship.bps, fuel: g.ship.fuel, wa: g.wisdomActive, goos: g.goos, lb: g.loseBlueprint }; let lost = [];
      g.loseBlueprint = function* (shape) { lost.push(shape); g.ship.bps = g.ship.bps.filter(b => b.shape !== shape); }; g.goos = [];
      const go = (shape, fuel, ardu) => { lost = []; g.ship.bps = baseBps(); g.ship.fuel = fuel; g.wisdomActive = id => ardu && id === 'arduinna'; for (const id of IDS) for (const sl of g.mats[id].slots) sl.wcs = sl.wcs.filter(w => w.shape !== shape); run(g.gooSpread(shape)); return { lost: lost.join(), fuel: g.ship.fuel }; };
      let r = go('batteries', 3); W('H4a-Melma-de-Baterias-con-combustible:-pierde-TODO-el-combustible', r.fuel === 0 && r.lost === '', JSON.stringify(r));
      r = go('engine', 3); W('H4a-Melma-de-Motor-con-combustible:-pierde-TODO-el-combustible', r.fuel === 0 && r.lost === '', JSON.stringify(r));
      r = go('batteries', 0); W('H4a-Melma-de-Baterias-sin-combustible:-se-come-el-Blueprint', r.lost === 'batteries', JSON.stringify(r));
      r = go('life', 3); W('H4a-Melma-de-Soporte-Vital:-come-el-Blueprint-y-no-el-combustible', r.lost === 'life' && r.fuel === 3, JSON.stringify(r));
      r = go('jars', 3); W('H4a-Melma-de-Jars:-come-el-Blueprint', r.lost === 'jars' && r.fuel === 3, JSON.stringify(r));
      r = go('life', 3, true); W('Arduinna-activa:-la-Melma-no-puede-comerse-el-Blueprint', r.lost === '' && r.fuel === 3, JSON.stringify(r));
      g.ship.bps = sv.bps; g.ship.fuel = sv.fuel; g.wisdomActive = sv.wa; g.goos = sv.goos; g.loseBlueprint = sv.lb; bump('ej_goo'); }
    // ===== E4a aviso de masa seca =====
    { const sv = { sp: g.ship.speed, pn: g.ship.pendingNotices, pos: g.ship.pos, fa: g.ship.facing, pv: g.ship.prev };
      const notice = (speed, pick) => { g.ship.speed = speed; g.ship.pendingNotices = 1; const r = run(g.resolveNotices(), q => q.kind === 'massNotice' ? pick : q.options[0].v); const q = r.asked.find(x => x.kind === 'massNotice'); return { vals: q ? q.options.map(o => o.v).filter(v => typeof v === 'string').sort().join() : 'sin', speed: g.ship.speed }; };
      let r = notice(0, 'up'); W('E4a-aviso:-a-velocidad-0-solo-se-puede-subir', r.vals === 'up' && r.speed === 1, JSON.stringify(r)); r = notice(4, 'down'); W('E4a-aviso:-a-velocidad-4-solo-se-puede-bajar', r.vals === 'down' && r.speed === 3, JSON.stringify(r));
      r = notice(2, 'up'); W('E4a-aviso:-subir-1-paso', r.vals === 'down,up' && r.speed === 3, JSON.stringify(r)); r = notice(2, 'down'); W('E4a-aviso:-bajar-1-paso', r.speed === 1, JSON.stringify(r)); r = notice(2, null); W('E4a-aviso:-Nada-no-cambia-la-velocidad', r.speed === 2, '');
      Object.assign(g.ship, { speed: sv.sp, pendingNotices: sv.pn, pos: sv.pos, facing: sv.fa, prev: sv.pv }); bump('ej_E4a'); }
    return true; });
  if (!done) console.log('(sin partida utilizable) seed', seed);
}
console.log('cobertura', JSON.stringify(cnt));
console.log(`oracle104: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
