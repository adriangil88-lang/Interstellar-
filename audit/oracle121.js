// ORÁCULO 121 de Interstellar — DECIMONOVENO barrido de mutación masiva (semilla 1414214, 300 mutantes) contra los oráculos 47–120: 277 muertos, 23 supervivientes (92 %). Se cierran los que tienen regla del libro:
//  [E1d] Neutrones: las Workcells sensibles se descartan NO voluntariamente.   [E1d] Tarea Decantar: Avatar, embriones en Jars, Blueprint Jars y ranura libre.   [Wisdom] wisdomOf con y sin Cyborg despierto.
// LÍMITES (equivalentes o sin regla observable): los de 111–120 más: `foolSuccess` (contador sin lectura), `posthumanIdeo` (`&& false` deliberado), `dryMass` duplicado en core (core:192), `free=-1`/-2 de Decantar (equivalente), etiqueta moveWcDest (effects:226), motivo de killWorkersWhere (rules:135), `Math.min(8,edad)` (endgame:130), `Math.min(eff,6)` (phases3:453), `isototal` (phases1:82), SEATS y asientos de respaldo (phases1:8/28/42), reloj anti-estancamiento (phases1:129/131), `decelNow` (phases3:101), `impactDone` (phases2:177), etiqueta de hidratación (phases3:308).
// Uso: node audit/oracle121.js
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
const noop = function* () { };
for (let t = 0; t < 6; t++) { const seed = 46000 + t * 173, np = seeds[t];
  atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const id0 = IDS[0], sh = g.ship;
    // ===== [E1d] Neutrones: las Workcells sensibles se descartan NO voluntariamente (sus Trabajadores mueren) y se cuentan =====
    { const calls = []; const wc = { uid: 'nw', neutron: true }, ok2 = { uid: 'no', neutron: false };
      const r = withStubs(g, { wcsOnMat: id => id === IDS[1] ? [wc, ok2] : [], discardWorkcell: function* (w, vol, why) { calls.push([w.uid, vol]); } }, () => runv(g.neutrons()));
      W('E1d-Neutrones-descarta-solo-las-sensibles-y-no-voluntariamente', calls.length === 1 && calls[0][0] === 'nw' && calls[0][1] === false, JSON.stringify(calls));
      W('E1d-Neutrones-anuncia-1-Workcell', r.ev.some(e => e.t === 'announce' && /1 Workcell/.test(e.text))); bump('neutrones'); }
    // ===== [E1d] Tarea Decantar: exige Avatar, embriones en Jars, el Blueprint Jars y ranura libre; si no, no se completa =====
    { const emb = [{ id: 'e1', name: 'E1', loc: 'jar', ideo: id0 }];
      const run = (opts) => { const born = []; let msgs;
        const r = withStubs(g, { workerOf: () => ({ kind: opts.kind || 'avatar' }), ideoCyborgs: () => opts.emb ? emb : [], bpOf: s => s === 'jars' ? (opts.jars ? { shape: 'jars' } : undefined) : { shape: s, fat: false }, slotForNewborn: () => opts.slot, taskCost: () => 0, discharge: () => { }, canDischarge: () => true, bearNewborn: function* (c) { born.push(c.id); } }, () => runv(g.doTask(id0, { k: 'maint', cell: 'decant', shape: 'engine' })));
        return { born, txt: r.ev.filter(e => e.t === 'announce').map(e => e.text).join('|') }; };
      const orig = g.cyborgs; g.cyborgs = Object.assign({}, g.cyborgs, { e1: emb[0] });
      const a2 = run({ emb: true, jars: true, slot: true });       const b0 = 0; W('E1d-Decantar-ok:-nace-el-embrion', a2.born.join() === 'e1', a2.txt);
      const b = run({ emb: false, jars: true, slot: true }); W('E1d-Decantar-sin-embriones-no-se-completa', b.born.length === 0 && /no hay embriones/.test(b.txt), b.txt);
      const c = run({ emb: true, jars: false, slot: true }); W('E1d-Decantar-sin-Blueprint-Jars-no-se-completa', c.born.length === 0 && /no hay embriones/.test(c.txt), c.txt);
      const d = run({ emb: true, jars: true, slot: false }); W('E1d-Decantar-sin-ranura-libre-no-se-completa', d.born.length === 0 && /no hay ranura libre/.test(d.txt), d.txt);
      const e = run({ emb: true, jars: true, slot: true, kind: 'cyborg' }); W('E1d-Decantar-solo-un-Avatar', e.born.length === 0 && /solo un Avatar/.test(e.txt), e.txt); g.cyborgs = orig; bump('decant'); }
    // ===== [Wisdom] wisdomOf: la sabiduría del Cyborg Despierto de la ideología si está activa; sin Cyborg despierto → null =====
    { const cyb = { id: 'zz' }; const cases = [[null, false, null], [cyb, false, null], [cyb, true, 'zz']];
      for (const [c, act, exp] of cases) { let got; try { got = withStubs(g, { awakeCyborg: () => c, wisdomActive: id => act }, () => g.wisdomOf(id0)); } catch (e) { got = 'ERR'; } W(`Wisdom-wisdomOf-cyb=${!!c}-activa=${act}`, got === exp, String(got)); bump('wisdomOf'); } }
    return true;
  });
}
console.log('stats', JSON.stringify(cnt));
console.log(`oracle121: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
