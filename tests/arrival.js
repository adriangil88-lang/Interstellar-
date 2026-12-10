const IS = require('../engine/endgame.js');
for (const mode of ['coop','king']) {
  const g = new IS.Game({ seed: 7, players: 2 });
  const it = g.play(); let r = it.next(); let n = 0;
  while (!r.done && g.dozyear < 1) { r = it.next(r.value.t === 'choose' ? r.value.options[0].v : undefined); if (++n > 500) break; }
  // forzar llegada
  const star = Object.keys(g.map.nodes || {}).length ? null : null;
  const cand = g.map.nodes.filter(nd => nd.type === 'star' && g.hasGoldilocks(nd.id));
  let done = null;
  for (const nd of cand) { const sys = g.systemOf(nd.id); if (!sys) continue;
    const gen = g.exploreStar(nd.id); let x = gen.next(); while (!x.done) x = gen.next();
    g.ship.orbitStar = nd.id; g.ship.speed = 0; g.ship.pos = nd.id; g.endgame = mode === 'king' ? 'king' : g.endgame;
    const eg = g.endgameCheck(); let y = eg.next(); while (!y.done) y = eg.next();
    if (g.over && g.over.reason === 'arrival') { done = nd; break; } g.over = null; }
  console.log(mode, 'llegada en', done && g.starName(done.id), JSON.stringify(g.over));
  if (done) { const f = g.finalScore(); let z = f.next(); while (!z.done) z = f.next(); console.log(JSON.stringify(g.result).slice(0, 300)); }
}
