const IS = require('../engine/ai.js');
const N = +process.argv[2] || 40; const learner = new IS.Learner({ eps: 0.1 });
let acc = 0, total = 0, dz = 0;
for (let i = 0; i < N; i++) {
  const g = new IS.Game({ seed: 1000 + i, players: 2, ai: [0, 1] }); g.maxDozyears = 80;
  IS.drive(g, learner); const r = IS.rewardOf(g); learner.finish(r); acc += r; total++; dz += g.dozyear;
  if ((i + 1) % 10 === 0) { console.log(`partidas ${i + 1}: recompensa media ${(acc / total).toFixed(3)} dozyears medios ${(dz / total).toFixed(1)} pesos ${Object.keys(learner.w).length}`); acc = total = dz = 0; }
}
