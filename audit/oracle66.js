// ORÁCULO 66 de Interstellar — F4 MATRIMONIOS: propuesta (F4a/D1g), Matrimonio Combinado (F1b/F4b), anillos (B1i, F4ci), viudez.
// Modelo propio desde el reglamento:
//  F4: matrimonio solo entre dos ideologías Despiertas (Cyborgs adultos) ADYACENTES en el hexágono político; salvo poligamia, una ideología solo puede tener 1 pareja.
//  F4a: propone quien tiene su anillo disponible (D1g); NO durante Polycule; la otra ideología puede rechazar «inmediatamente»; si no, se coloca el anillo DEL COLOR DEL PROPONENTE en el icono entre las dos.
//  F4b: Heterogamia: no se admiten matrimonios del mismo sexo. Combinado (Autoridad): el Comandante puede forzar un matrimonio o un divorcio (F1b).
//  F4c: «Si Comprometido»: un Cyborg ya casado que se casa con otro se divorcia automáticamente. F4ci: al morir o divorciarse, el anillo vuelve a su trapecio (solo el colocado: con poligamia hay más uniones con otros anillos).
// LÍMITES: (1) en el Matrimonio Combinado el reglamento no dice qué anillo se coloca: el motor usa el de la primera ideología del par (orden de pulso) si está libre, si no el de la segunda; (2) el matrimonio con un Postumano solo se dice «legal» en poligamia; fuera de ella el reglamento no lo regula y el motor no lo
//   prohíbe en la propuesta (el Combinado sí excluye al Postumano); (3) «rechaza inmediatamente» se modela como una pregunta Sí/No a la ideología propuesta; (4) el sexo del Postumano es el de la placa (F); (5) la propuesta de ISL06 (Cortesana) reutiliza marriageProposal y se cubre en el oráculo de islas.
// Uso: node audit/oracle66.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 2000;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 6666; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const adjOf = i => { const k = IDS.indexOf(i); return [IDS[(k + 5) % 6], IDS[(k + 1) % 6]]; };
const run = (it, answer) => { let r = it.next(), n = 0; const asked = [], said = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const v = r.value; if (v && v.t === 'choose') { asked.push(v); r = it.next(answer(v)); } else { if (v && v.t === 'announce') said.push(v); r = it.next(); } } return { asked, said }; };
const newG = (seed) => { const np = [2, 3, 6][seed % 3]; const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; g.over = null; return g; };
const cnt = {}; const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
// mundo aleatorio: cada ideología: nada / adulto Despierto / recién nacido / (a veces) Postumano
function world(g, withPost) {
  g.assign = {}; g.marriages = [];
  for (const i of IDS) { g.ideos[i].ringAvailable = true; for (const c of Object.values(g.cyborgs).filter(c => c.ideo === i)) { c.loc = 'jar'; c.newborn = false; c.slot = null; c.sex = pick(['F', 'M']); } g.mats[i].slots.forEach(s => { s.cyb = null; s.busted = false; s.wcs = []; }); }
  const st = {};
  for (const i of IDS) { st[i] = pick(['none', 'adult', 'adult', 'adult', 'newborn']); if (st[i] === 'none') continue; const c = pick(Object.values(g.cyborgs).filter(c => c.ideo === i)); const s = g.mats[i].slots[0]; s.cyb = c; c.loc = 'slot'; c.mat = i; c.slot = 0; c.newborn = st[i] === 'newborn'; }
  g.posthuman = null; delete g.cyborgs.posthuman;
  if (withPost && rnd() < 0.3) { const i = pick(IDS); for (const c of Object.values(g.cyborgs).filter(c => c.ideo === i)) { c.loc = 'dead'; if (g.mats[i].slots[0].cyb === c) g.mats[i].slots[0].cyb = null; } const ph = { id: 'posthuman', ideo: i, name: 'Posthumano', posthuman: true, age: 0, loc: 'slot', mat: i, slot: 0, sex: 'F', newborn: false }; g.cyborgs.posthuman = ph; g.ideos[i].cyb.P = ph; g.mats[i].slots[0].cyb = ph; g.posthuman = i; st[i] = 'post'; }
  return st;
}
const workerKind = (g, i) => { const w = g.workerOf(i); return w.kind === 'cyborg' ? w.cyb : null; };
function randMarriages(g, law) {
  for (let t = 0; t < ri(0, 4); t++) { const a = pick(IDS), b = pick(adjOf(a)); if (g.marriages.some(m => m.ideos.indexOf(a) >= 0 && m.ideos.indexOf(b) >= 0)) continue; const ca = workerKind(g, a), cb = workerKind(g, b); if (!ca || !cb) continue; const rc = [a, b].filter(x => g.ideos[x].ringAvailable); if (!rc.length) continue; const rg = pick(rc); g.ideos[rg].ringAvailable = false; g.marriages.push({ ideos: [a, b], cyb: [ca.id, cb.id], ring: rg }); }
}
const LAWS = ['polygamy', 'exogamy', 'monogamy', 'heterogamy', 'arranged', 'polycule'];
// ---------- A: propuesta F4a ----------
for (let k = 0; k < N; k++) {
  const g = newG(10 + k % 9); const law = pick(LAWS); g.commanderLaw = () => law; world(g, true); randMarriages(g, law);
  const ideo = pick(IDS); if (rnd() < 0.3) g.ideos[ideo].ringAvailable = false;
  const marriedN = i => g.marriages.filter(m => m.ideos.indexOf(i) >= 0).length;
  // modelo
  const wP = workerKind(g, ideo); let exp = [];
  if (wP && !wP.newborn && g.ideos[ideo].ringAvailable && law !== 'polycule') {
    for (const o of adjOf(ideo)) { const wo = workerKind(g, o); if (!wo || wo.newborn) continue; if (g.marriages.some(m => m.ideos.indexOf(ideo) >= 0 && m.ideos.indexOf(o) >= 0)) continue; if (law !== 'polygamy' && (marriedN(ideo) || marriedN(o))) continue; if (law === 'heterogamy' && wo.sex === wP.sex) continue; exp.push(o); }
  }
  const mode = pick(['none', 'first', 'last']); const acc = rnd() < 0.5; const before = JSON.stringify(g.marriages.map(m => [m.ideos, m.cyb, m.ring])); const ringsBefore = IDS.map(i => g.ideos[i].ringAvailable);
  let res; try { res = run(g.marriageProposal(ideo), v => { if (v.kind === 'propose') { const o = v.options.filter(x => x.v); if (mode === 'none' || !o.length) return null; return (mode === 'first' ? o[0] : o[o.length - 1]).v; } if (v.kind === 'accept') return acc; return v.options ? v.options[0].v : true; }); } catch (e) { chk('X-A-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('A');
  const pq = res.asked.find(a => a.kind === 'propose');
  if (!exp.length) { chk('F4a-sin-candidatos-no-se-pregunta-ni-cambia-nada', res.asked.length === 0 && JSON.stringify(g.marriages.map(m => [m.ideos, m.cyb, m.ring])) === before && IDS.every((i, x) => g.ideos[i].ringAvailable === ringsBefore[x]), `${law} ${ideo} ${JSON.stringify(res.asked.map(a => a.kind))}`); bump('Anone'); continue; }
  chk('F4a-candidatos-exactos-adyacentes-Despiertos-sin-sexo-igual-en-heterogamia', !!pq && pq.who === ideo && JSON.stringify(pq.options.filter(x => x.v).map(x => x.v).sort()) === JSON.stringify(exp.slice().sort()) && pq.options[0].v === null, `${law} ${ideo}: ${pq && JSON.stringify(pq.options.map(x => x.v))} vs ${exp}`); bump('Acand');
  const chosen = mode === 'none' ? null : (mode === 'first' ? pq.options.filter(x => x.v)[0].v : pq.options.filter(x => x.v).slice(-1)[0].v);
  if (!chosen) { chk('F4a-no-proponer-nada-cambia', JSON.stringify(g.marriages.map(m => [m.ideos, m.cyb, m.ring])) === before && IDS.every((i, x) => g.ideos[i].ringAvailable === ringsBefore[x]) && !res.asked.some(a => a.kind === 'accept'), ''); continue; }
  const aq = res.asked.find(a => a.kind === 'accept'); chk('F4a-la-ideologia-propuesta-decide', !!aq && aq.who === chosen, '');
  if (!acc) { chk('F4a-rechazo-no-cambia-nada', JSON.stringify(g.marriages.map(m => [m.ideos, m.cyb, m.ring])) === before && IDS.every((i, x) => g.ideos[i].ringAvailable === ringsBefore[x]), ''); bump('Arefuse'); continue; }
  bump('Aok'); const nm = g.marriages[g.marriages.length - 1];
  chk('F4a-aceptado-se-casan-con-el-anillo-del-proponente', g.marriages.length === JSON.parse(before).length + 1 && nm.ideos[0] === ideo && nm.ideos[1] === chosen && nm.ring === ideo && g.ideos[ideo].ringAvailable === false && nm.cyb[0] === workerKind(g, ideo).id && nm.cyb[1] === workerKind(g, chosen).id, JSON.stringify(nm));
  chk('F4a-solo-se-gasta-un-anillo', IDS.every((i, x) => i === ideo ? g.ideos[i].ringAvailable === false : g.ideos[i].ringAvailable === ringsBefore[x]), '');
}
// ---------- B: Matrimonio Combinado ----------
for (let k = 0; k < N; k++) {
  const g = newG(30 + k % 9); g.commanderLaw = () => 'arranged'; g.commander = 'authority'; world(g, true); randMarriages(g, 'arranged');
  const marr0 = g.marriages.map(m => ({ ideos: m.ideos.slice(), cyb: m.cyb.slice(), ring: m.ring })); const ring0 = IDS.map(i => g.ideos[i].ringAvailable);
  const exp = []; marr0.forEach((m, i) => exp.push('d:' + i));
  for (const a of IDS) for (const b of adjOf(a)) { if (IDS.indexOf(a) >= IDS.indexOf(b) + 0.5) continue; const wa = g.workerOf(a), wb = g.workerOf(b); if (a === g.posthuman || b === g.posthuman) continue; if (wa.kind !== 'cyborg' || wb.kind !== 'cyborg') continue; if (marr0.some(m => m.ideos.indexOf(a) >= 0 && m.ideos.indexOf(b) >= 0)) continue; exp.push('w:' + a + '+' + b); }
  const code = v => !v ? 'none' : v.div != null ? 'd:' + v.div : 'w:' + v.wed.join('+'); const all = exp.slice().sort();
  const choice = all.length ? (rnd() < 0.15 ? 'none' : pick(all)) : 'none';
  let res; try { res = run(g.enforceRegulation('arranged'), v => { if (v.kind === 'arranged') { const o = v.options.find(x => code(x.v) === choice); return o ? o.v : null; } return v.options ? v.options[0].v : true; }); } catch (e) { chk('X-B-excepcion', false, e.stack.split('\n').slice(0, 3).join('|')); continue; } bump('B');
  const q = res.asked.find(a => a.kind === 'arranged');
  if (!all.length) { chk('F1b-sin-opciones-no-se-pregunta', !q, ''); bump('Bnone'); continue; }
  chk('F1b-opciones-del-Combinado-exactas-divorcios-y-bodas-adyacentes-Despiertas', !!q && q.who === 'authority' && JSON.stringify(q.options.filter(x => x.v).map(x => code(x.v)).sort()) === JSON.stringify(all), `${q && q.options.filter(x => x.v).map(x => code(x.v))} vs ${all}`);
  if (choice === 'none') { chk('F1b-Nada-no-cambia', JSON.stringify(g.marriages.map(m => [m.ideos, m.cyb, m.ring])) === JSON.stringify(marr0.map(m => [m.ideos, m.cyb, m.ring])), ''); continue; }
  const ringNow = IDS.map(i => g.ideos[i].ringAvailable);
  if (choice[0] === 'd') {
    const m = marr0[+choice.slice(2)]; bump('Bdiv');
    chk('F4c-divorcio-forzoso-quita-ese-matrimonio-y-devuelve-solo-su-anillo', g.marriages.length === marr0.length - 1 && !g.marriages.some(x => x.ideos.join() === m.ideos.join()) && IDS.every((i, x) => ringNow[x] === (i === m.ring ? true : ring0[x])), '');
  } else {
    const [a, b] = choice.slice(2).split('+'); bump('Bwed');
    // modelo: se disuelven los matrimonios de a o b (ninguno con ambos), vuelven sus anillos; luego anillo de a si libre, si no de b
    const gone = marr0.filter(m => (m.ideos.indexOf(a) >= 0 || m.ideos.indexOf(b) >= 0)); const rg = IDS.map((i, x) => ring0[x] || gone.some(m => m.ring === i)); const used = rg[IDS.indexOf(a)] ? a : b;
    const exM = marr0.filter(m => gone.indexOf(m) < 0).map(m => m.ideos.join() + ':' + m.ring).concat([a + ',' + b + ':' + used]).sort();
    chk('F4c-boda-forzosa-divorcia-a-los-comprometidos-y-coloca-un-anillo-libre', JSON.stringify(g.marriages.map(m => m.ideos.join() + ':' + m.ring).sort()) === JSON.stringify(exM), `${JSON.stringify(g.marriages.map(m => m.ideos.join() + ':' + m.ring))} vs ${exM}`);
    chk('F4c-anillos-tras-la-boda-forzosa', IDS.every((i, x) => ringNow[x] === (i === used ? false : rg[x])), '');
    chk('F4c-nunca-un-anillo-en-dos-matrimonios', IDS.every(i => g.marriages.filter(m => m.ring === i).length <= 1 && (g.ideos[i].ringAvailable === !g.marriages.some(m => m.ring === i))), '');
  }
}
// ---------- C: viudez ----------
for (let k = 0; k < N; k++) {
  const g = newG(50 + k % 9); const law = pick(LAWS); world(g, false); randMarriages(g, law); const ms = g.marriages.map(m => m); if (!ms.length) { chk('X-C-sin-matrimonios', true); continue; }
  const m = pick(ms); const c = g.cyborgs[pick(m.cyb)]; const ring0 = IDS.map(i => g.ideos[i].ringAvailable); const before = g.marriages.slice(); bump('C');
  g.widow(c);
  chk('F4ci-viudez-solo-desaparecen-matrimonios-del-muerto', JSON.stringify(g.marriages.map(x => x.ring + x.cyb.join())) === JSON.stringify(before.filter(x => x.cyb.indexOf(c.id) < 0).map(x => x.ring + x.cyb.join())), '');
  const gone = before.filter(x => x.cyb.indexOf(c.id) >= 0);
  chk('F4ci-viudez-devuelve-solo-los-anillos-colocados-de-esos-matrimonios', IDS.every((i, x) => g.ideos[i].ringAvailable === (ring0[x] || gone.some(y => y.ring === i))), '');
}
chk('cobertura', N < 1000 || ((cnt.Aok || 0) > N * 0.04 && (cnt.Arefuse || 0) > N * 0.02 && (cnt.Anone || 0) > N * 0.1 && (cnt.Bdiv || 0) > N * 0.1 && (cnt.Bwed || 0) > N * 0.3 && (cnt.C || 0) > N * 0.2), JSON.stringify(cnt));
console.log(`oracle66: ${ok} ok, ${fails} fallos (${JSON.stringify(cnt)})`);
if (fails) process.exit(1);
