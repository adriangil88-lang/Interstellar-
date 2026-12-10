// Arnés de pruebas: bot aleatorio que responde a todas las decisiones
const IS = require('../engine/endgame.js');
function runGame(seed, players, maxDz, verbose) {
  const g = new IS.Game({ seed, players: players || 2 });
  const it = g.play(); let r = it.next(); let n = 0; const kinds = {};
  while (!r.done) {
    const q = r.value; let ans;
    if (q.t === 'choose') { kinds[q.kind] = (kinds[q.kind] || 0) + 1; if (!q.options.length) throw new Error('sin opciones: ' + q.kind); ans = (q.kind==='jettison'||q.kind==='icebrake'||q.kind==='fryby') ? q.options[0].v : q.options[Math.floor(g.rand() * q.options.length)].v; }
    else if (verbose) console.log('  ·', q.text);
    if (g.dozyear > (maxDz || 60)) { g.over = { reason: 'test-limit' }; }
    r = it.next(ans); n++; if (n > 200000) throw new Error('bucle');
  }
  return { g, n, kinds };
}
module.exports = { runGame };
if (require.main === module) {
  const seed = +process.argv[2] || 1; const res = runGame(seed, +process.argv[3] || 2, 80, process.argv[4] === 'v');
  console.log('dozyears', res.g.dozyear, 'over', JSON.stringify(res.g.over), 'result', JSON.stringify(res.g.result && { o: res.g.result.outcome, t: res.g.result.total, tier: res.g.result.tier }));
  console.log('decisiones', res.n, JSON.stringify(res.kinds));
}
