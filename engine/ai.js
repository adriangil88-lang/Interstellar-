/* Interstellar — IA adaptativa de autoaprendizaje. Toda decisión ('choose') de un asiento IA sale del aprendizaje:
   puntuación = suma de pesos de rasgos (tipo de decisión × firma de la opción × contexto), política softmax con
   exploración; tras cada partida se refuerzan/penalizan los rasgos elegidos según el resultado (REINFORCE con línea base). */
(function (root) {
'use strict';
const IS = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./endgame.js') : root.IS;

function sig(v) {
  if (v === null || v === undefined) return 'null';
  const t = typeof v;
  if (t === 'boolean' || t === 'string') return String(v);
  if (t === 'number') return 'n';
  if (Array.isArray(v)) return 'A' + v.map(sig).sort().join('+');
  const keys = ['k', 'shape', 'cell', 'd', 'n', 'sh', 'bp', 'div', 'wed', 'aug', 'goo', 'to', 'trash', 'move', 'color', 'row', 'avatar'];
  const out = []; for (const k of keys) if (k in v) out.push(k + '=' + (typeof v[k] === 'object' && v[k] !== null ? sig(v[k]) : (typeof v[k] === 'number' && ['n', 'row', 'd', 'to'].indexOf(k) < 0 ? 'n' : v[k])));
  if (!out.length && v.uid != null) return 'card' + (v.id || '');
  if (!out.length && v.card) return 'card' + (v.card.id || '');
  return out.join(',') || 'obj';
}
function makeStorage() {
  if (typeof localStorage !== 'undefined') return { get: () => localStorage.getItem('interstellar_ai_v1'), set: s => localStorage.setItem('interstellar_ai_v1', s) };
  const fs = typeof require !== 'undefined' ? require('fs') : null; const path = (typeof process !== 'undefined' && process.env.IS_AI_FILE) || '/tmp/interstellar_ai.json';
  return { get: () => { try { return fs.readFileSync(path, 'utf8'); } catch (e) { return null; } }, set: s => { try { fs.writeFileSync(path, s); } catch (e) {} } };
}

class Learner {
  constructor(opts) {
    opts = opts || {}; this.store = opts.storage || makeStorage();
    this.w = {}; this.baseline = 0.2; this.games = 0; this.lr = opts.lr || 0.15; this.temp = opts.temp || 1.0; this.eps = opts.eps != null ? opts.eps : 0.05;
    this.traj = []; this.rand = opts.rand || Math.random; this.load();
  }
  load() { try { const s = this.store.get(); if (s) { const o = JSON.parse(s); const okW = o && typeof o.w === 'object' && o.w !== null && !Array.isArray(o.w); this.w = okW ? o.w : {}; if (okW) for (const k of Object.keys(this.w)) if (typeof this.w[k] !== 'number' || !isFinite(this.w[k])) delete this.w[k]; this.baseline = o && typeof o.baseline === 'number' && isFinite(o.baseline) ? o.baseline : 0.2; this.games = o && typeof o.games === 'number' && isFinite(o.games) ? o.games : 0; } } catch (e) {} }
  save() { try { this.store.set(JSON.stringify({ w: this.w, baseline: this.baseline, games: this.games })); } catch (e) {} }
  features(q, opt, ctx) {
    const s = q.kind + '|' + sig(opt.v);
    const f = [s, s + '|dz' + Math.min(9, Math.floor((ctx.dozyear || 0) / 5)), s + '|ph' + (ctx.phase || '')];
    if (ctx.speed != null) f.push(s + '|sp' + ctx.speed);
    if (ctx.nBP != null) f.push(s + '|bp' + ctx.nBP);
    return f;
  }
  score(f) { let t = 0; for (const k of f) t += this.w[k] || 0; return t; }
  choose(g, q) {
    const ctx = { dozyear: g.dozyear, phase: g.phase, speed: g.ship.speed, nBP: g.ship.bps.length };
    const fs = q.options.map(o => this.features(q, o, ctx));
    const sc = fs.map(f => this.score(f) / this.temp);
    const mx = Math.max(...sc); const ex = sc.map(s => Math.exp(s - mx)); const sum = ex.reduce((a, b) => a + b, 0);
    const ps = ex.map(e => e / sum);
    let idx;
    if (this.rand() < this.eps) idx = Math.floor(this.rand() * q.options.length);
    else { let r = this.rand(), c = 0; idx = ps.length - 1; for (let i = 0; i < ps.length; i++) { c += ps[i]; if (r <= c) { idx = i; break; } } }
    if (q.options.length > 1) this.traj.push({ fs, ps, idx });
    return q.options[idx].v;
  }
  // Fin de partida: recompensa en [0,1]
  finish(reward) {
    const adv = reward - this.baseline; const n = Math.max(1, this.traj.length); const step = this.lr * adv / Math.sqrt(n);
    for (const t of this.traj) for (let i = 0; i < t.fs.length; i++) {
      const gradient = (i === t.idx ? 1 : 0) - t.ps[i];
      for (const k of t.fs[i]) this.w[k] = Math.max(-6, Math.min(6, (this.w[k] || 0) + step * gradient * 3));
    }
    this.baseline = 0.95 * this.baseline + 0.05 * reward; this.games++; this.traj = []; this.save();
  }
}
const TIER = { major: 1, victory: 0.8, breakeven: 0.5, minorLoss: 0.25, majorLoss: 0.1 };
function rewardOf(g) {
  const r = g.result; if (!r) return 0;
  if (r.outcome === 'coop') return Math.min(1, (TIER[r.tier] || 0) + 0.001 * (r.total || 0));
  if (r.outcome === 'competitive') return 0.7;
  // fracaso: recompensa moldeada por progreso (distancia recorrida, estrellas exploradas, supervivencia)
  let far = 0; try { far = Math.min(1, g.dist(g.map.sol, g.ship.pos, 40) / 40); } catch (e) {}
  const expl = Math.min(1, Object.keys(g.explored || {}).length / 6);
  const alive = Math.min(1, (g.liveCybs ? g.liveCybs().length : 0) / 12);
  return 0.02 * Math.min(10, g.dozyear) / 10 + 0.06 * far + 0.03 * expl + 0.02 * alive + 0.0005 * (r.total || 0);
}
function seatOfRequest(g, q) {
  if (q.meta && q.meta.seat != null) return q.meta.seat;
  if (q.who == null) return g.commanderSeat();
  return g.mats[q.who].controlledBy;
}
// Conduce una partida de forma síncrona. humanFn(q) -> valor, para asientos humanos; los demás los decide el Learner.
function drive(g, learner, humanFn, onEvent) {
  const it = g.play(); let r = it.next(); let guard = 0;
  while (!r.done) {
    const q = r.value; let ans;
    if (q.t === 'choose') {
      const seat = g.players && g.players.length ? seatOfRequest(g, q) : 0;
      const ai = g.players[seat] ? g.players[seat].ai : true;
      if (!q.options.length) throw new Error('sin opciones: ' + q.kind);
      ans = (ai || !humanFn) ? learner.choose(g, q) : humanFn(q);
    } else if (onEvent) onEvent(q);
    if (g.dozyear > (g.maxDozyears || 120) && !g.over) g.over = { reason: 'limit' };
    r = it.next(ans); if (++guard > 400000) throw new Error('bucle');
  }
  return g;
}
const api = { Learner, drive, rewardOf, sig, seatOfRequest };
if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign(IS, api); else root.IS = Object.assign(root.IS || {}, api);
})(typeof self !== 'undefined' ? self : this);
