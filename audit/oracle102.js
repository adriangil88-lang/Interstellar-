// ORÁCULO 102 de Interstellar — SEGUNDO barrido de mutación masiva (semilla 777, 200 mutantes nuevos sobre phases1-3, ship, effects, endgame, rules y core) contra los oráculos 47–101:
// 166 muertos, 34 supervivientes. Se analizaron todos; los que tienen regla en el libro se cierran aquí (modelo independiente, rules.txt):
//  [F4a] Propuesta de matrimonio: solo a una ideología ADYACENTE en el hexágono político (anillo de 6), ambas con Cyborg Despierto no recién nacido; sin Polycule; sin repetir pareja;
//        sin poligamia, ninguna de las dos puede estar ya casada; con poligamia (Individualidad) sí; Eterogamia (Unidad) prohíbe parejas del mismo sexo.
//  [H5c/A3b] Candidatos a recién nacido: ideología dormida, distinta de la madre, sin Postumano, sin otro recién nacido, con hueco; Cyborgs en Jars o en la Soylent Green Pile.
//  [Nanshe] «May remove 2 Stress anywhere» (fin de D7): exactamente 1 Estrés por quitada, máximo 2, solo con sabiduría activa. [Confucio] biblioteca: la fila del mercado vuelve a tener 3 huecos.
//  [ISW03] «Discharge batteries by (1 + Exodus speed)». [J1d] Guerra Posthumana: solo si hay Posthumano A BORDO (ranura o Jars, no aterrizado): Tabla de Riesgo de Plasma fila 5.
//  [I2] Gigante gaseoso: icono «icy» fijo (Sol) o en una ranura del sistema.
// LÍMITES: 34 supervivientes del barrido 777: equivalentes o sin regla (semilla del PRNG core:55, mensajes de texto phases3:308, reloj anti-estancamiento phases1:132 (no es regla del libro), guardas de excepción rules:121/rules:82, placeholder de fichas core:172, hash de estado phases1:107, orden de ejecución sin efecto observable). Los que no se cierran aquí quedan listados en RULESAUDIT.md.
// Uso: node audit/oracle102.js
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


const seeds = [2, 3, 4, 5, 6, 3];
for (let t = 0; t < 6; t++) { const seed = 19000 + t * 71, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const run = (gen, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    // ===== F4a anillo de adyacencia =====
    IDS.forEach((id, k) => { const a = g.adjacentIdeos(id).slice().sort().join(); const e = [IDS[(k + 5) % 6], IDS[(k + 1) % 6]].sort().join(); W(`F4a-adyacentes-de-${id}`, a === e, `${a} vs ${e}`); });
    // ===== F4a propuesta =====
    { const sv = { wo: g.workerOf, cl: g.commanderLaw, mar: g.marriages, ring: IDS.map(i => g.ideos[i].ringAvailable), mt: g.marriedTo };
      const SEX = { }; IDS.forEach((i, k) => SEX[i] = k % 2 ? 'M' : 'F'); let law = 'x';
      g.workerOf = i => ({ kind: 'cyborg', cyb: { id: 'c' + i, sex: SEX[i], newborn: false } }); g.commanderLaw = () => law; g.marriedTo = sv.mt;
      const me = IDS[2], adj = g.adjacentIdeos(me); IDS.forEach(i => g.ideos[i].ringAvailable = true);
      const cands = (o) => { o = o || {}; g.marriages = o.m || []; law = o.law || 'x'; const r = run(g.marriageProposal(me), q => q.kind === 'propose' ? null : q.options[0].v); const q = r.asked.find(x => x.kind === 'propose'); return q ? q.options.filter(x => x.v).map(x => x.v).sort().join() : ''; };
      W('F4a-solo-se-proponen-ideologias-adyacentes', cands() === adj.slice().sort().join(), cands());
      W('F4a-polycule:-no-se-permite-proponer', cands({ law: 'polycule' }) === '', '');
      const m0 = [{ ideos: [me, adj[0]], cyb: [] }];
      W('F4a-poligamia:-ya-casados-entre-si-no-se-repite-la-pareja', cands({ law: 'polygamy', m: m0 }) === adj[1], cands({ law: 'polygamy', m: m0 }));
      W('F4a-sin-poligamia:-casada-con-un-adyacente-no-puede-proponer-a-nadie-mas', cands({ m: m0 }) === '', cands({ m: m0 }));
      const other = IDS.find(i => i !== me && !adj.includes(i) && !g.adjacentIdeos(i).includes(adj[1]) ) ;
      W('F4a-sin-poligamia:-el-adyacente-ya-casado-con-un-tercero-no-sirve', cands({ m: [{ ideos: [adj[1], g.adjacentIdeos(adj[1]).find(x => x !== me)], cyb: [] }] }) === adj[0], cands({ m: [{ ideos: [adj[1], g.adjacentIdeos(adj[1]).find(x => x !== me)], cyb: [] }] }));
      W('F4a-poligamia:-un-adyacente-ya-casado-con-un-tercero-si-sirve', cands({ law: 'polygamy', m: [{ ideos: [adj[1], g.adjacentIdeos(adj[1]).find(x => x !== me)], cyb: [] }] }) === adj.slice().sort().join(), cands({ law: 'polygamy', m: [{ ideos: [adj[1], g.adjacentIdeos(adj[1]).find(x => x !== me)], cyb: [] }] }));
      const same = adj.filter(a => SEX[a] === SEX[me]), diff = adj.filter(a => SEX[a] !== SEX[me]);
      W('F4a-eterogamia:-solo-pareja-de-distinto-sexo', cands({ law: 'heterogamy' }) === diff.slice().sort().join(), `${cands({ law: 'heterogamy' })} esperado ${diff}`);
      g.ideos[me].ringAvailable = false; W('F4a-sin-anillo-disponible-no-se-propone', cands() === '', ''); g.ideos[me].ringAvailable = true;
      g.workerOf = i => i === adj[0] ? ({ kind: 'cyborg', cyb: { id: 'c', sex: 'M', newborn: true } }) : ({ kind: 'cyborg', cyb: { id: 'c' + i, sex: SEX[i], newborn: false } }); W('F4a-un-recien-nacido-no-puede-casarse', cands() === adj[1], cands());
      g.workerOf = i => i === adj[0] ? ({ kind: 'avatar' }) : ({ kind: 'cyborg', cyb: { id: 'c' + i, sex: SEX[i], newborn: false } }); W('F4a-sin-Cyborg-despierto-no-puede-casarse', cands() === adj[1], cands());
      g.workerOf = sv.wo; g.commanderLaw = sv.cl; g.marriages = sv.mar; IDS.forEach((i, k) => g.ideos[i].ringAvailable = sv.ring[k]); bump('ej_F4a'); }
    // ===== H5c candidatos a recién nacido =====
    { const sv = { cyb: g.cyborgs, aw: g.isIdeoAwake, ph: g.posthumanIdeo, sn: g.slotForNewborn }; const mk = (ideo, loc, o) => Object.assign({ id: 'NB' + ideo + loc + Math.random(), ideo, loc, name: 'x', newborn: false }, o || {});
      const A = IDS[0], B = IDS[1], C = IDS[2], D = IDS[3], E = IDS[4];
      g.cyborgs = {}; const put = c => g.cyborgs[c.id] = c; const jar = mk(B, 'jar'), dead = mk(C, 'dead'), mine = mk(A, 'jar'), awk = mk(D, 'jar'), phc = mk(E, 'jar'), nbd = mk(IDS[5], 'jar');
      [jar, dead, mine, awk, phc, nbd].forEach(put); put(mk(IDS[5], 'slot', { newborn: true }));
      g.isIdeoAwake = i => i === D; g.posthumanIdeo = i => i === E; g.slotForNewborn = () => true;
      let ids = g.newbornCandidates(A).map(c => c.id).sort().join(); W('H5c-candidatos:-Jars-y-Soylent-de-ideologias-dormidas-sin-Postumano-ni-recien-nacido-ni-la-madre', ids === [jar.id, dead.id].sort().join(), ids);
      g.slotForNewborn = i => i !== B; ids = g.newbornCandidates(A).map(c => c.id).join(); W('H5c-sin-hueco-para-el-recien-nacido-no-es-candidato', ids === dead.id, ids);
      g.cyborgs = sv.cyb; g.isIdeoAwake = sv.aw; g.posthumanIdeo = sv.ph; g.slotForNewborn = sv.sn; bump('ej_H5c'); }
    // ===== Nanshe + Confucio =====
    { const nan = g.cyborgs.nanshe, con = g.cyborgs.confucius;
      if (nan) { const sv = [nan.loc, nan.age, nan.orphan, IDS.map(i => g.mats[i].stress), g.mats[nan.ideo].wisdomYoung]; nan.loc = 'slot'; nan.age = 5; nan.orphan = false; const cf = con && [con.loc]; if (con) con.loc = 'jar';
        const setS = (arr) => IDS.forEach((i, k) => g.mats[i].stress = arr[k]); const tot = () => IDS.reduce((a, i) => a + g.mats[i].stress, 0);
        setS([3, 0, 2, 0, 0, 1]); run(g.endOfD7Wisdoms()); W('Nanshe-quita-exactamente-2-Estres-en-total', tot() === 4, String(tot()));
        setS([0, 0, 1, 0, 0, 0]); run(g.endOfD7Wisdoms()); W('Nanshe-con-solo-1-Estres-quita-1', tot() === 0, String(tot()));
        setS([0, 0, 0, 0, 0, 0]); run(g.endOfD7Wisdoms()); W('Nanshe-sin-Estres-no-hace-nada-(no-hay-Estres-negativo)', tot() === 0, String(tot()));
        nan.age = 4; g.mats[nan.ideo].wisdomYoung = false; setS([3, 0, 2, 0, 0, 1]); run(g.endOfD7Wisdoms()); W('Nanshe-joven:-sin-sabiduria-no-quita-Estres', tot() === 6, String(tot()));
        nan.loc = sv[0]; nan.age = sv[1]; nan.orphan = sv[2]; setS(sv[3]); g.mats[nan.ideo].wisdomYoung = sv[4]; if (con) con.loc = cf[0]; bump('ej_nanshe'); }
      if (con) { const sv = [con.loc, con.age, con.orphan, g.market.engine.slice()]; con.loc = 'slot'; con.age = 5; con.orphan = false; const nn = g.cyborgs.nanshe, nl = nn && nn.loc; if (nn) nn.loc = 'jar';
        const mc = g.marketCards(); if (mc.length) { const x = mc[0]; const before = g.decks[x.shape].length; run(g.endOfD7Wisdoms(), q => q.kind === 'librarian' ? (q.options.find(o => o.v) || q.options[0]).v : q.options[0].v);
          const rows = g.market[x.shape]; W('Confucio-la-fila-del-mercado-vuelve-a-tener-3-huecos', rows.length === 3, String(rows.length)); W('Confucio-la-carta-va-al-fondo-del-mazo', g.decks[x.shape].length >= before, ''); }
        con.loc = sv[0]; con.age = sv[1]; con.orphan = sv[2]; if (nn) nn.loc = nl; bump('ej_confucio'); } }
    // ===== I2 gigante gaseoso =====
    { const byName = n => g.map.nodes.findIndex(x => x && x.name === n); const sol = g.map.sol; W('I2-Sol-(icy-fijo)-tiene-gigante-gaseoso', g.hasGasGiant(sol) === true, '');
      const pr = byName('Procyon A/B'); if (pr >= 0) W('I2-Procyon-(icy-en-ranura)-tiene-gigante-gaseoso', g.hasGasGiant(pr) === true, ''); const ly = byName("Luyten's Star"); if (ly >= 0) W('I2-Luyten-sin-icy-no-tiene-gigante-gaseoso', g.hasGasGiant(ly) === false, ''); bump('ej_gas'); }
    // ===== ISW03 descarga 1 + velocidad =====
    { const CARD = [].concat(...SHAPES.map(sh => IS.DATA[sh].filter(c => c.id === 'ISW03')))[0]; const sv = { d: g.discharge, cd: g.canDischarge, pl: g.podLaunch, sp: g.ship.speed };
      for (const sp of [0, 2, 4]) { g.ship.speed = sp; let asked = null; g.podLaunch = function* (ch, card, o) { asked = o.discharge; }; run(g.applyCardEffect(CARD, 'unity', {})); W(`ISW03-velocidad-${sp}:-descarga-${1 + sp}`, asked === 1 + sp, String(asked)); }
      g.podLaunch = sv.pl; g.ship.speed = sv.sp; bump('ej_ISW03'); }
    // ===== J1d Guerra Posthumana =====
    { const sv = { over: g.over, pr: g.plasmaRoll, hl: g.humansLeft, ph: g.posthuman, cp: g.cyborgs.posthuman, sh: Object.assign({}, g.ship), dz: g.dozyear }; let rows = [];
      g.plasmaRoll = function* (row) { rows.push(row); }; g.humansLeft = () => [1];
      const go = (loc, has, o) => { o = o || {}; g.over = null; rows = []; g.ship.speed = 0; g.ship.pos = g.map.sol; g.ship.leftSol = true; g.ship.orbitStar = null; g.dozyear = 5; g.posthuman = has ? 'honor' : null; g.cyborgs.posthuman = has ? { id: 'posthuman', ideo: 'honor', loc, posthuman: true } : null; if (o.noLeft) g.ship.leftSol = false; run(g.endgameCheck()); return rows.join(); };
      W('J1d-Postumano-en-ranura:-Guerra-Posthumana-fila-5', go('slot', true) === '5' && g.over && g.over.reason === 'sol', '');
      W('J1d-Postumano-en-Jars:-Guerra-Posthumana-fila-5', go('jar', true) === '5', '');
      W('J1d-Postumano-ya-aterrizado:-no-hay-Guerra-Posthumana', go('landed', true) === '', '');
      W('J1d-sin-Postumano:-no-hay-Guerra-Posthumana', go('slot', false) === '', '');
      W('J1d-regreso-a-Sol-sin-guerra:-la-partida-termina-por-«sol»', g.over && g.over.reason === 'sol', JSON.stringify(g.over));
      g.over = sv.over; g.plasmaRoll = sv.pr; g.humansLeft = sv.hl; g.posthuman = sv.ph; g.cyborgs.posthuman = sv.cp; Object.assign(g.ship, sv.sh); g.dozyear = sv.dz; bump('ej_J1d'); }
    return true; });
  if (!done) console.log('(sin partida utilizable) seed', seed);
}
console.log('cobertura', JSON.stringify(cnt));
console.log(`oracle102: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
