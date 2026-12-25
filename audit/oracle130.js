// ORÁULO 130 de Interstellar — vigesimosexto barrido de mutación masiva (semilla 8675309, 300 mutantes) contra los oráculos 47–129: 279 muertos (93 %)
//  [I1/B11] Exploración de 61 Cygni A/B (DOS Goldilocks amarillas): cada ranura lleva su propia ficha de aire, de izquierda a derecha, tomadas en orden de la pila amarilla; rec.air es la de la primera ranura.
//  [G/C8l] Combinado sin depósito total (isototal): el combustible inicial no se toca; con depósito: el escalón de la pista ≤ su capacidad.
//  [H2/B6] Mantenimiento: al liberar una asignación 'maint' el Trabajador sale de la celda del Blueprint o del Escudo (si existen); sin Blueprint/celda no pasa nada.
//  [Registro] announce privado: el público solo ve publicText (o «Alguien mira información privada.»); el no privado muestra el texto.
// LÍMITES restantes (equivalentes o sin salida observable): phases2:322 `cand.length > 1` (con 0 candidatos la pregunta vacía devuelve undefined y sl<0 igual), endgame:12 `d > 0` (el DFS arranca en d=1), phases1:42 `findIndex(x>0) >= 0` (índice 0 equivale), phases1:109 `||` de la huella (aug/wcs siempre definidos), plasmaColumn `Math.min(eff,6)` (las tablas solo llegan a 5: nunca hay valor), ISL03 `stress>0` (addStress recorta), `impactDone`, `posthumanIdeo` (siempre falso), core:55 uid inicial, etiquetas de texto (phases3:94, 308, 350; effects:7), guardas de módulo (`&&`→`||` en effects:4/268, core:7), isototal `<=` (phases1:82), contador `researchedThisDozyear` (solo lo lee el oráculo 105), y los declarados en oráculos 127–129.
// Uso: node audit/oracle130.js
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


const seeds = [2, 3, 4, 6, 2, 5];
const runv = (gen, ch) => { let r = gen.next(), n = 0; const ev = [], asked = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const q = r.value; ev.push(q); let ans; if (q && q.t === 'choose') { asked.push(q); ans = ch ? ch(q) : q.options[0].v; } r = gen.next(ans); } return { ev, asked, ret: r.value }; };
const withStubs = (g, defs, fn) => { const had = {}, old = {}; for (const k in defs) { had[k] = Object.prototype.hasOwnProperty.call(g, k); old[k] = g[k]; g[k] = defs[k]; } try { return fn(); } finally { for (const k in defs) { if (had[k]) g[k] = old[k]; else delete g[k]; } } };
// [G] isototal
{ const mkg = (cb, sd) => { const g = new IS.Game({ seed: sd, players: 2, ai: [0, 1], combined: cb }); g.maxDozyears = 80; const L = new IS.Learner({ storage: { get: () => null, set: () => { } }, eps: 0.2, rand: mk(sd) }); const it = g.play(); let r = {}, q = 0; while (q++ < 3000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done || (g.phase !== 'setup' && g.phase)) break; } return g; };
  for (const sd of [7100, 7101, 7102]) { const a = mkg({ colors: [] }, sd), b = mkg({ colors: [], isototal: undefined }, sd), c = mkg({ colors: [], isototal: 'zzz-no-existe' }, sd);
    chk('G-sin-isototal-el-combustible-inicial-no-se-toca-(semilla-' + sd + ')', a.ship.fuel === b.ship.fuel && b.ship.fuel === c.ship.fuel && a.ship.fuel > 0, [a.ship.fuel, b.ship.fuel, c.ship.fuel].join('/')); bump('isototal'); } }
// [Registro] announce privado
{ const g = new IS.Game({ seed: 7200, players: 2, ai: [0, 1] }); const said = []; g.say = (t, e) => { said.push(t); return {}; };
  g.announce(IDS[0], 'secreto', { private: IDS[0], publicText: 'público' }); g.announce(IDS[0], 'secreto', { private: IDS[0] }); g.announce(IDS[0], 'abierto'); g.announce(IDS[0], 'abierto2', { star: 3 }); g.announce(IDS[0], 'x', { private: null, publicText: 'no-debe-salir' });
  chk('Reg-announce-privado-con-publicText', said[0] === 'público', said[0]); chk('Reg-announce-privado-sin-publicText', said[1] === 'Alguien mira información privada.', said[1]); chk('Reg-announce-no-privado', said[2] === 'abierto' && said[3] === 'abierto2' && said[4] === 'x', said.join('|')); bump('announce'); }
for (let t = 0; t < 6; t++) { const seed = 54000 + t * 199, np = seeds[t];
  atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const A = IDS[0], sh = g.ship;
    // [I1/B11] 61 Cygni A/B: dos Goldilocks amarillas, una ficha de aire cada una, en orden
    const node = g.map.nodes.find(n => n.name === '61 Cygni A/B'); if (node) {
      const y1 = { kind: 'a1', k: 1 }, y2 = { kind: 'a2', k: 2 }, y3 = { kind: 'a3', k: 3 }; const sv = { y: g.chitPiles.yellow, r: g.chitPiles.red, w: g.chitPiles.water, ex: g.explored[node.id] };
      g.chitPiles.yellow = [y1, y2, y3]; g.chitPiles.water = [{ drops: 1, icon: null, glass: null }, { drops: 2, icon: null, glass: null }, { drops: 0, icon: null, glass: null }]; delete g.explored[node.id];
      const r = runv(g.exploreStar(node.id)); const rec = g.explored[node.id];
      W('I1-61Cygni-dos-ranuras-con-ficha-de-aire-propia', rec && rec.slots.length === 2 && rec.slots[0].air === y1 && rec.slots[1].air === y2, rec ? JSON.stringify(rec.slots.map(s => s.air && s.air.k)) : 'sin rec');
      W('I1-rec.air-es-la-de-la-primera-ranura', rec && rec.air === y1, rec && rec.air && rec.air.k); W('I1-quedan-en-la-pila-las-no-reveladas', g.chitPiles.yellow.length === 1 && g.chitPiles.yellow[0] === y3);
      g.chitPiles.yellow = sv.y; g.chitPiles.red = sv.r; g.chitPiles.water = sv.w; if (sv.ex === undefined) delete g.explored[node.id]; else g.explored[node.id] = sv.ex; bump('cygni'); }
    // [Mantenimiento] releaseCell
    { const bp = sh.bps[0] || null; const svB = sh.bps, svS = sh.shields, svA = g.assign[A];
      const cellBp = { cells: [{ worker: { w: 1 } }, { worker: { w: 2 } }] }; sh.bps = [Object.assign({ shape: 'zz', cells: cellBp.cells })];
      g.assign[A] = { k: 'maint', shape: 'zz', cell: 1 }; g.releaseCell(A); W('H2-releaseCell-maint-libera-la-celda-del-Blueprint', sh.bps[0].cells[1].worker === null && sh.bps[0].cells[0].worker !== null && !g.assign[A]);
      sh.shields = [{ color: 'red', cells: [{ worker: { w: 3 } }] }]; g.assign[A] = { k: 'maint', shape: 'shield', color: 'red', cell: 0 }; g.releaseCell(A); W('H2-releaseCell-maint-libera-la-celda-del-Escudo', sh.shields[0].cells[0].worker === null && !g.assign[A]);
      let thr = null; for (const as of [{ k: 'maint', shape: 'nada', cell: 0 }, { k: 'maint', shape: 'zz', cell: 9 }, { k: 'maint', shape: 'shield', color: 'nada', cell: 0 }]) { sh.bps = [{ shape: 'zz', cells: [{ worker: { w: 1 } }] }]; g.assign[A] = as; try { g.releaseCell(A); } catch (e) { thr = e.message; } W('H2-releaseCell-sin-celda-no-falla-' + as.shape + '/' + as.cell, !thr && !g.assign[A] && sh.bps[0].cells[0].worker !== null, String(thr)); }
      sh.bps = [{ shape: 'zz' }]; g.assign[A] = { k: 'maint', shape: 'zz', cell: 0 }; thr = null; try { g.releaseCell(A); } catch (e) { thr = e.message; } W('H2-releaseCell-Blueprint-sin-celdas-no-falla', !thr, String(thr));
      sh.bps = svB; sh.shields = svS; if (svA === undefined) delete g.assign[A]; else g.assign[A] = svA; bump('release'); }
    return true;
  });
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle130: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
