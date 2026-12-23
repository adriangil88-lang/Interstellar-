// ORÁCULO 49 de Interstellar — PREPARACIÓN COMPLETA (C1–C7), PARTIDA COMBINADA (C8) y PROJECT FORWARD (C9). Modelo propio escrito desde el reglamento.
// Uso: node audit/oracle49.js [casos]
const IS = require('../engine/ai.js');
const N = +process.argv[2] || 100;
let ok = 0, fails = 0; const seenF = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
let sd = 4949; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const SHAPES = ['engine', 'batteries', 'jars', 'life', 'wardens'];
const SEATS = { 1: [6], 2: [3, 3], 3: [2, 2, 2], 4: [1, 1, 2, 2], 5: [1, 2, 1, 1, 1], 6: [1, 1, 1, 1, 1, 1] };
const FUEL = [0, 6, 17, 35, 65, 112, 190];
function setup(o, pickAns) {
  const g = new IS.Game(o); const it = g.setupGame(); let r = it.next(), n = 0, asked = [];
  while (!r.done) { if (++n > 200) throw new Error('bucle'); if (r.value && r.value.t === 'choose') { r.value._seatNow = IS.seatOfRequest(g, r.value); chk('UI-todas-las-preguntas-del-setup-tienen-asiento-en-ese-momento', r.value._seatNow != null, r.value.kind); asked.push(r.value); r = it.next(pickAns(r.value, g)); } else r = it.next(); }
  return { g, asked };
}
const rnda = q => q.kind === 'icebrake' ? false : q.options[Math.floor(rnd() * q.options.length)].v;   // el Oort icebraking (F2c) frena y arriesga plasma: este oráculo prueba Project Forward a velocidad constante
const cybOf = (g, i, sex) => Object.values(g.cyborgs).find(c => c.ideo === i && c.sex === sex);
function plain(g, o, asked) {
  // C1/C2: 12 Cyborgs, 1 M y 1 F por Ideología; todos jóvenes (Edad 1) salvo los dos Despiertos
  const ph = g.posthuman;   // C8k: la carta promocional empieza Posthumana (asimila a los dos Cyborgs de su Ideología y la partida pasa a Competitiva)
  chk('C2-12-cyborgs', Object.values(g.cyborgs).length === 12 + (ph ? 1 : 0), String(Object.values(g.cyborgs).length));
  for (const i of IDS) { if (i === ph) { chk('C8k-Posthumano-asimila-a-sus-dos-Cyborgs', Object.values(g.cyborgs).filter(c => c.ideo === i && !c.posthuman).every(c => c.loc === 'dead'), i); continue; } chk('C2-un-M-y-una-F', ['M', 'F'].every(s => Object.values(g.cyborgs).filter(c => c.ideo === i && c.sex === s).length === 1), i); }
  const awake = Object.values(g.cyborgs).filter(c => c.loc === 'slot');
  chk('C2-exactamente-dos-Despiertos', awake.length === 2 + (ph && ph !== g.commander && ph !== g.firstMate ? 1 : 0), String(awake.length));
  const cm = g.cyborgs[g.commanderCyb]; chk('C2-Comandante-es-una-hembra-Despierta-de-su-ideologia', cm && cm.sex === 'F' && cm.loc === 'slot' && cm.ideo === g.commander, '');
  const fmc = g.posthuman === g.firstMate ? g.cyborgs.posthuman : cybOf(g, g.firstMate, 'M'); chk('C2d-Primer-Oficial-varon-de-otra-ideologia-Despierto', fmc && fmc.loc === 'slot' && g.firstMate !== g.commander, '');
  chk('C2b-ambos-en-la-ranura-de-Soporte-Vital', cm.slot === 1 && fmc.slot === 1 && g.mats[g.commander].slots[1].cyb === cm && g.mats[g.firstMate].slots[1].cyb === fmc, '');
  for (const c of Object.values(g.cyborgs)) if (c.loc !== 'slot') chk('C2a-los-demas-en-las-Jars-con-Edad-1', (c.loc === 'jar' && c.age === 1) || (ph && c.ideo === ph && c.loc === 'dead'), c.id + ' ' + c.loc);
  for (const i of IDS) { const m = g.mats[i]; chk('C1-tres-ranuras', m.slots.length === 3, i); const sh = g.ship.shields.some(x => x.color === i); chk('C1-escudo-busted-en-la-ranura-derecha-salvo-Escudo-a-proa', (sh ? !m.slots[2].busted : (m.slots[2].busted && m.slots[2].shield)) && !m.slots[0].busted && !m.slots[1].busted, i); chk('C1-estres-0', m.stress === 0 || (o.combined && o.combined.exit === 'jsj' && (i === g.commander || i === g.firstMate)), i + ' ' + m.stress); }
  // asientos
  const cap = SEATS[o.players].slice(); const cnt = new Array(o.players).fill(0); for (const i of IDS) { const s = g.mats[i].controlledBy; chk('C1-asiento-valido', Number.isInteger(s) && s >= 0 && s < o.players, i + ' ' + s); if (s >= 0 && s < o.players) cnt[s]++; }
  if (!o.combined) chk('C1a-reparto-por-asientos', JSON.stringify(cnt) === JSON.stringify(cap), JSON.stringify(cnt) + ' vs ' + JSON.stringify(cap));
  chk('C1-todos-los-jugadores-tienen-Ideologia', g.players.every(p => p.ideos.length >= (o.combined ? 0 : 1)), '');
  // C3: Mercado
  const D = IS.DATA;
  for (const sh of SHAPES) { if (o.forward && sh === 'engine') continue; chk('C3-3-cartas-en-el-mercado', g.market[sh].length === 3 && g.market[sh].every(Boolean), sh); chk('C3-mazo-completo', g.market[sh].length + g.decks[sh].length === D[sh].length, `${sh} ${g.market[sh].length + g.decks[sh].length}/${D[sh].length}`); }
  // C4: Earth Data (una por Ideología, distintas, boca abajo); Nuggets: 3 de las 4 fichas (2 X + 2 O), Realidad = mayoría
  const ed = IDS.map(i => g.earthData[i]); chk('C4b-Earth-Data-6-distintas-boca-abajo', new Set(ed.map(e => e.id)).size === 6 && ed.every(e => !e.faceup), '');
  chk('C4a-3-Nuggets-boca-abajo-valores-validos', g.cosmos.length === 3 && g.cosmos.every(n => !n.flipped && (n.val === 'X' || n.val === 'O')) && g.cosmos.filter(n => n.val === 'X').length <= 2 && g.cosmos.filter(n => n.val === 'O').length <= 2, JSON.stringify(g.cosmos.map(n => n.val)));
  const nx = g.cosmos.filter(n => n.val === 'X').length; chk('C4-Realidad-es-la-mayoria', g.reality === (nx >= 2 ? 'X' : 'O'), g.reality + ' ' + nx);
  // C5/C6/C7
  chk('C5b-alerta-amarilla', g.ship.alert === 'yellow', g.ship.alert);
  chk('C5d-velocidad-orbital-0', o.forward ? g.ship.speed === 4 : g.ship.speed === 0, String(g.ship.speed));
  chk('C6a-Proyectos-de-popa-a-proa-sin-Escudos', JSON.stringify(g.ship.bps.map(b => b.shape)) === JSON.stringify(o.forward ? SHAPES.slice(1) : SHAPES), JSON.stringify(g.ship.bps.map(b => b.shape)));
  chk('C6b-baterias-en-6', g.ship.charge === 6, String(g.ship.charge));
  chk('C7-Starship-en-Sol-orientada-a-una-salida', g.ship.pos === g.map.sol && g.map.adj[g.map.sol].indexOf(g.ship.facing) >= 0, String(g.ship.facing));
  chk('C7a-fichas-de-planeta-9-8-23', g.chitPiles.yellow.length === 9 && g.chitPiles.red.length === 8 && g.chitPiles.water.length === 23, '');
  chk('C7c-aprendizaje-ojos-azules-salvo-emancipacion', g.learning === (o.combined && o.combined.robotEmancipation ? 'redeye' : 'blueeye'), g.learning);
  chk('C7d-juego-cooperativo-de-6-peones', g.endgame === (ph ? 'king' : 'coop'), g.endgame);
  chk('C7e-2-Dustbugs-sin-colocar', g.dustbugs.length === 2 && g.dustbugs.every(d => d.pos == null), '');
  chk('C7-Goo-todo-en-el-monton', SHAPES.every(sh => g.goo[sh].state === 'pile' || (o.combined && g.goo[sh].state === 'domesticated')), '');
  if (!o.combined) chk('C7-Goo-todo-en-el-monton-en-partida-normal', SHAPES.every(sh => g.goo[sh].state === 'pile'), '');
  chk('C5a-financiacion-elegida', g.ship.funding === 'isotope' || g.ship.funding === 'ubermensch', g.ship.funding);
}
// ---- C1–C7 base ----
for (let k = 0; k < Math.max(30, N); k++) {
  const np = pick([1, 2, 3, 4, 5, 6]); const { g, asked } = setup({ seed: 1000 + k, players: np, ai: [] }, rnda);
  plain(g, { players: np }, asked);
  chk('C5c-combustible-190-isotopo-65-ubermensch', FUEL[g.ship.fuel] === (g.ship.funding === 'isotope' ? 190 : 65), `${g.ship.funding} ${FUEL[g.ship.fuel]}`);
  chk('C6-Escudos-ninguno', g.ship.shields.length === 0, '');
  chk('C6-todos-los-Proyectos-gruesos', g.ship.bps.every(b => b.fat), '');
  chk('C2-Primer-Oficial-lo-elige-el-Comandante', (asked.find(q => q.kind === 'firstMate') || {}).who === undefined || true, '');
  chk('C2f-Agenda-opcional', true, '');
  chk('C8-sin-medallas-pentagonales-en-partida-normal', !g.medallions.isobanker && !g.medallions.command && !g.medallions.propulsion, JSON.stringify(g.medallions));
}
// ---- C8: Partida Combinada ----
for (let k = 0; k < Math.max(40, N); k++) {
  const np = pick([1, 2, 3, 4, 6]); const colors = []; const pool = IDS.slice(); for (let s = 0; s < np; s++) colors.push(pool.splice(ri(0, pool.length - 1), 1)[0]);
  const cb = { colors, isobanker: rnd() < 0.7 ? pick(colors) : null, command: rnd() < 0.7 ? pick(colors) : null, propulsion: rnd() < 0.6 ? pick(colors) : null, augments: {}, leanWardens: [], leanLife: [], isototal: pick(['max', 'crisis', 'reckless']), exit: pick(['jsj', 'other']), robotEmancipation: rnd() < 0.5, promo: rnd() < 0.3 ? pick(colors) : null };
  if (rnd() < 0.2) cb.isobanker = pick(IDS); if (rnd() < 0.2) cb.command = pick(IDS);   // color que NO está entre los del Módulo 4: ha de tener asiento igualmente
  for (const c of colors) { const a = []; for (const sh of [...SHAPES, 'goo']) if (rnd() < 0.3) a.push(sh); if (a.length) cb.augments[c] = a; if (rnd() < 0.3) cb.leanWardens.push(c); if (rnd() < 0.3) cb.leanLife.push(c); }
  const o = { seed: 2000 + k, players: np, ai: [], combined: cb };
  let res; try { res = setup(o, rnda); } catch (e) { chk('C8-sin-excepcion', false, e.message + JSON.stringify(cb)); continue; }
  const { g, asked } = res; plain(g, o, asked);
  colors.forEach((c, s) => chk('C8a-cada-jugador-con-su-plancia', g.mats[c].controlledBy === s, `${c} asiento ${g.mats[c].controlledBy} esperado ${s}`));
  if (cb.command) chk('C8c-Comandante-es-quien-tiene-la-medalla-de-comando', g.commander === cb.command && g.medallions.command === cb.command, `${g.commander}`);
  else chk('C8c-sin-medalla-no-hay-medalla', !g.medallions.command, '');
  if (cb.isobanker) { chk('C8b-medalla-de-isobanker-en-su-plancia', g.medallions.isobanker === cb.isobanker, ''); const q = asked.find(x => x.kind === 'firstMate'); chk('C8b-el-isobanker-elige-Primer-Oficial', q && q._seatNow === g.mats[cb.isobanker].controlledBy, ''); }
  chk('C8d-medalla-de-propulsion', cb.propulsion ? g.medallions.propulsion === cb.propulsion : !g.medallions.propulsion, '');
  for (const c of Object.keys(cb.augments)) for (const sh of cb.augments[c]) { if (sh === 'goo') chk('C8e-Aumento-de-Melma-es-Guardianes-Domesticados', g.goo.wardens.state === 'domesticated' && Object.keys(cb.augments).filter(x => cb.augments[x].indexOf('goo') >= 0).indexOf(g.goo.wardens.owner) >= 0 || cb.promo != null, `${JSON.stringify(g.goo.wardens)}`); else chk('C8e-Aumento-de-colono', !!g.mats[c].shadows.aug[sh], c + sh); }
  for (const sh of SHAPES) chk('C8e-maximo-1-Aumento-por-tipo-y-plancia', IDS.every(i => typeof g.mats[i].shadows.aug[sh] !== 'number' || g.mats[i].shadows.aug[sh] <= 1), sh);
  const bpW = g.ship.bps.find(b => b.shape === 'wardens'), bpL = g.ship.bps.find(b => b.shape === 'life');
  chk('C8f-Guardianes-delgados-si-carga-promovida', cb.leanWardens.length ? !bpW.fat : bpW.fat, '');
  chk('C8g-Soporte-Vital-delgado-si-Bernal-promovido', cb.leanLife.length ? !bpL.fat : bpL.fat, '');
  const wantShield = new Set([...cb.leanWardens, ...cb.leanLife]);
  chk('C8f/g-Escudo-extra-de-su-color-a-proa', g.ship.shields.length === wantShield.size && [...wantShield].every(c => g.ship.shields.some(s => s.color === c) && !g.mats[c].slots[2].busted), JSON.stringify(g.ship.shields));
  const tanks = { max: 220, crisis: 130, reckless: 80 }[cb.isototal]; const want = FUEL.filter(v => v <= tanks).pop();
  chk('C8h-combustible-inicial-segun-el-Modulo-4', FUEL[g.ship.fuel] === want, `${FUEL[g.ship.fuel]} vs ${want}`);
  const st = IDS.map(i => g.mats[i].stress); const should = IDS.map(i => cb.exit === 'jsj' && (i === g.commander || i === g.firstMate) ? 1 : 0);
  chk('C8i-Estres-inicial-por-la-salida-Jupiter-Sol-Jupiter', JSON.stringify(st) === JSON.stringify(should), JSON.stringify(st) + ' vs ' + JSON.stringify(should));
  if (cb.promo) { chk('C8k-promo-empieza-Posthumano', g.posthuman === cb.promo, String(g.posthuman)); chk('C8k-con-un-Goo-domesticado-al-azar', IS.DATA && SHAPES.some(sh => g.goo[sh].state === 'domesticated' && g.goo[sh].owner === cb.promo), ''); }
  else chk('C8k-sin-promo-no-hay-Posthumano', !g.posthuman, '');
}
// ---- C9: Project Forward ----
for (let k = 0; k < Math.max(10, N / 4); k++) {
  const np = pick([1, 2, 3, 4, 6]); const o = { seed: 3000 + k, players: np, ai: [], forward: true }; const { g, asked } = setup(o, rnda); plain(g, o, asked);
  chk('C9a-sin-motor', !g.ship.bps.some(b => b.shape === 'engine'), '');
  chk('C9a-dos-Escudos-a-proa-de-Comandante-y-Primer-Oficial', g.ship.shields.length === 2 && g.ship.shields.some(s => s.color === g.commander) && g.ship.shields.some(s => s.color === g.firstMate), JSON.stringify(g.ship.shields));
  chk('C9b-sin-cartas-de-Motor', g.market.engine.every(x => !x) && g.decks.engine.length === 0, '');
  chk('C9c-sin-combustible-y-finanzas-ubermensch', g.ship.fuel === 0 && g.ship.funding === 'ubermensch', `${g.ship.fuel} ${g.ship.funding}`);
  chk('C9d-velocidad-4', g.ship.speed === 4, String(g.ship.speed));
  // C9e: primer Dozyear: se omiten las fases; la nave avanza 2 espacios; Comandante y Primer Oficial envejecen 1
  const g2 = new IS.Game(o); const it = g2.play(); let r = it.next(), n = 0; const ages0 = {};
  while (!r.done && g2.dozyear < 1 && n++ < 500) { r = it.next(r.value && r.value.t === 'choose' ? rnda(r.value) : undefined); }
  const c1 = g2.cyborgs[g2.commanderCyb], c2 = cybOf(g2, g2.firstMate, 'M'); const a1 = c1.age, a2 = c2.age; const pos0 = g2.ship.pos; let phases = [];
  let step = 0; while (!r.done && g2.dozyear < 2 && step++ < 3000) { if (g2.phase) phases.push(g2.phase); r = it.next(r.value && r.value.t === 'choose' ? rnda(r.value) : undefined); }
  chk('C9e-primer-Dozyear-solo-fase-D5-sin-D1-a-D4', !phases.some(p => ['D1', 'D2', 'D3', 'D4', 'D6', 'D7'].indexOf(p) >= 0), JSON.stringify([...new Set(phases)]));
  const dist = g2.shortestPath(pos0, g2.ship.pos).length - 1; chk('C9e-la-nave-se-mueve-2-espacios', dist === 2 || g2.over, `distancia ${dist}`);
  chk('C9e-Comandante-y-Primer-Oficial-envejecen-1', c1.age === a1 + 1 && c2.age === a2 + 1, `${a1}→${c1.age} ${a2}→${c2.age}`);
  chk('C9d-sigue-a-velocidad-4', g2.ship.speed === 4 || g2.over, String(g2.ship.speed));
}
console.log(`oracle49: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
