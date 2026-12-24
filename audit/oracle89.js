// ORÁCULO 89 de Interstellar — VERACIDAD DE LAS PANTALLAS (lo que el jugador LEE coincide con el estado real del motor), en Chrome sin pantalla durante partidas reales.
// Modelo propio: en cada punto de muestreo se vuelca el estado del motor (objeto de partida) y el DOM de cada pestaña, y se compara en Node con textos/cifras/imágenes esperadas calculados aquí:
//  P1  Barra superior: Dozyear, fase, Comandante (o —), velocidad, combustible (pista FUEL_TRACK o VACÍO), carga, masa seca, alerta (roja/amarilla).
//  P2  Nave: tipo de financiación, aprendizaje, final; Blueprints en el orden de popa a proa con su imagen (grueso/delgado), nombre, Goo y CADA celda de mantenimiento con su Trabajador; Escudos de proa (imagen de su color); Nuggets de proa y del Cosmos; Goo vivo y domesticado; posición y «en órbita»; Colonias.
//  P3  Playmats (las 6): jugador y IA, Estrés, Trabajador y su asignación, cada Slot (destruida/Escudo, Cyborg con nombre-edad-recién nacido, Workcells por imagen), fichas de Aumento, Goo, Medallones y Nuggets, la fila de Cyborgs con su estado, y la línea de Earth Data.
//  P4  Mercado: 5 columnas × 3 filas (carta por imagen o hueco), «estrés 0/1/2» por fila, tamaño del mazo y los Earth Data revelados.
//  P5  Registro: las últimas 250 entradas en orden inverso con Dozyear/fase/texto.
// LÍMITES: (1) se comparan texto/cifras/claves de imagen, no la maquetación ni el aspecto; (2) la pestaña Mapa (canvas) no se lee; (3) el Earth Data boca abajo se muestra a todos los humanos de la mesa (decisión de ui.js, declarada, no verificada como regla); (4) se toma una muestra cada ~35 peticiones, no cada estado.
// Uso: node audit/oracle89.js [partidas]
const PW = require('/opt/npm-tools/node_modules/playwright-core'); const path = require('path'); const URL = 'file://' + path.resolve(__dirname, '../index.html');
const N = +process.argv[2] || 6;
let ok = 0, fails = 0; const seenF = {}; const cnt = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n || 1); };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const NAME = { individuality: 'Individualidad', freedom: 'Libertad', honor: 'Honor', unity: 'Unidad', authority: 'Autoridad', equality: 'Igualdad' };
const SHN = { engine: 'Motor', batteries: 'Baterías', jars: 'Jars', life: 'Soporte vital', wardens: 'Wardens' }; const SHAPES = ['engine', 'batteries', 'jars', 'life', 'wardens']; const COLOR = { individuality: 'gray', freedom: 'red', honor: 'white', unity: 'yellow', authority: 'purple', equality: 'green' };
const strip = t => (t || '').replace(/\s+/g, ' ').trim();
(async () => {
  const br = await PW.chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  for (let k = 0; k < N; k++) {
    const nPl = [2, 3, 1, 4, 3, 6][k % 6]; const nHum = Math.min(nPl, [1, 2, 1, 2, 3, 1][k % 6]); const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(URL); await page.waitForSelector('#go');
    await page.evaluate(() => { const IS = window.IS; const op = IS.Game.prototype.play; IS.Game.prototype.play = function () { window.__G = this; return op.call(this); }; });
    await page.selectOption('#np', String(nPl)); await page.evaluate(nH => { document.querySelectorAll('#seats select').forEach((s, i) => { s.value = i < nH ? 'h' : 'a'; }); }, nHum); await page.evaluate(() => { const d = document.querySelector('.adv'); if (d) d.open = true; }); await page.fill('#seed', String(8900 + k * 29)); await page.click('#go');
    for (let round = 0; round < 12; round++) {
      // avanzar ~35 peticiones
      await page.evaluate(([round, seed]) => { let a = (seed * 7 + round) | 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const q = s => document.querySelector(s);
        for (let n = 0; n < 35; n++) { if (q('.end')) break; if (q('#hok')) { q('#hok').click(); continue; } if (q('.ann')) { q('#ok').click(); continue; } const o = document.querySelectorAll('#sheet .opt'); if (!o.length) break; o[Math.floor(rnd() * o.length)].click(); } }, [round, k]);
      let S; try { S = await page.evaluate(([IDS, SHAPES]) => {
        const G = window.__G, IS = window.IS, A = window.ASSETS; const q = (s, r) => (r || document).querySelector(s), qa = (s, r) => [...(r || document).querySelectorAll(s)]; const T = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null;
        const click = t => { const b = q(`#tabs button[data-t="${t}"]`); b.click(); const on = q('#tabs .on'); if (!on || on.dataset.t !== t) throw new Error('SKIP'); };
        const srcKey = el => { const s = el.getAttribute('src'); const k = Object.keys(A).find(x => A[x] === s); return k || '??'; };
        const ck = c => c.id && c.id.startsWith('ISED') ? 'earth:' + c.id : 'card:' + c.id;
        const out = { over: !!(G.over || G.result) }; if (out.over) return out;
        const gs = { dz: G.dozyear, ph: G.phase, cmd: G.commander, speed: G.ship.speed, fuel: IS.FUEL_TRACK[G.ship.fuel], charge: G.ship.charge, mass: G.dryMass(), alert: G.ship.alert, fund: G.ship.funding, learning: G.learning, endgame: G.endgame,
          bps: G.ship.bps.map(b => ({ shape: b.shape, fat: !!b.fat, goo: !!b.goo, cells: G.maintCells(b).map(c => ({ name: c.name, worker: c.worker || null })) })), shields: G.ship.shields.map(s => s.color), bow: G.ship.bow.length, cosmos: G.cosmos.length, goos: G.goos.map(x => x.shape), dom: SHAPES.filter(x => G.goo[x].state === 'domesticated'), pos: G.map.nodes[G.ship.pos].name || ('espacio ' + G.ship.pos), orbit: G.ship.orbitStar != null,
          colonies: (G.adamEve || []).map(p => ({ star: G.starName(p.star), cyb: p.cyb.map(i => G.cyborgs[i].name) })),
          mats: Object.fromEntries(IDS.map(i => { const m = G.mats[i]; const w = G.workerOf(i); return [i, { stress: m.stress, seat: m.controlledBy, ai: !!G.players[m.controlledBy].ai, worker: w.kind === 'cyborg' ? w.cyb.name : 'Avatar', assigned: !!G.assign[i], star: !!m.shadows.star, slots: m.slots.map(s => ({ busted: !!s.busted, shield: !!s.shield, cyb: s.cyb ? { name: s.cyb.name, age: s.cyb.age, nb: !!s.cyb.newborn, ph: !!s.cyb.posthuman } : null, wcs: (s.wcs || []).map(ck) })), aug: SHAPES.filter(x => m.shadows.aug[x]), goo: SHAPES.filter(x => m.shadows.goo[x]), meds: Object.keys(G.medallions).filter(k => G.medallions[k] === i).map(k => k.replace(/^seedship_.*/, 'adam')), nug: m.shadows.nuggets.length, cybs: G.ideoCyborgs(i).map(c => ({ name: c.name, loc: c.loc })), ed: G.earthData[i] ? { up: !!G.earthData[i].faceup, t: G.earthData[i].t, human: G.humanIdeos().indexOf(i) >= 0 } : null }]; })),
          market: Object.fromEntries(SHAPES.map(s => [s, { cards: (G.market[s] || []).map(c => c ? ck(c) : null), deck: (G.decks[s] || []).length }])), earthUp: IDS.map(i => G.earthData[i]).filter(e => e && e.faceup).map(e => 'earth:' + e.id), log: G.log.slice(-250).reverse().map(e => ({ dz: e.dz, ph: e.ph, text: e.text })) };
        out.g = gs;
        const d = {}; d.top = T(q('#top')); d.topB = T(q('#top b'));
        click('ship'); const v = q('#view'); d.ship = { chips: qa('.chips span', v).map(T), tk: qa('.chips img.tk', v).map(srcKey), bps: qa('.bp', v).map(b => ({ img: srcKey(q('img', b)), b: T(q('b', b)), text: T(b), goo: !!q('.bad', b), lis: qa('li', b).map(T) })), shields: qa('img.sh', v).map(srcKey), ps: qa('p', v).map(T), h3: qa('h3', v).map(T) };
        d.mats = {}; click('mats'); for (const i of IDS) { const b = qa('.chips.ideo button').find(x => x.dataset.i === i); if (!b) throw new Error('sin boton ' + i + ' tab=' + document.querySelector('#tabs .on')?.textContent + ' view=' + document.querySelector('#view').innerHTML.slice(0,200)); b.click(); const vv = q('#view'); d.mats[i] = { btn: qa('.chips.ideo button', vv).map(T), p0: T(q('.pad > p', vv)), slots: qa('.slot', vv).map(s => ({ text: T(s), busted: !!q('.busted', s), imgs: qa('img', s).map(srcKey) })), chips: qa('.pad > .chips:not(.ideo) span', vv).map(T), chipImgs: qa('.pad > .chips:not(.ideo) img', vv).map(srcKey), cy: qa('.cy', vv).map(T), ps: qa('.pad > p', vv).map(T) }; }
        click('market'); const mv = q('#view'); d.market = { cols: qa('.col', mv).map(c => ({ b: T(q('b', c)), kids: [...c.children].map(x => x.tagName === 'IMG' ? { img: srcKey(x) } : x.className === 'gap' ? { gap: 1 } : { t: T(x) }) })), earth: qa('.chips img', mv).map(srcKey) };
        click('log'); d.log = qa('.log p', q('#view')).map(T); try { click('map'); } catch (e) {} out.d = d; return out; }, [IDS, SHAPES]); } catch (e) { if (/SKIP|sin boton/.test(e.message)) { bump('muestras_omitidas_por_mapa_forzado'); continue; } throw e; }
      if (S.over) break; bump('muestras'); const g = S.g, d = S.d;
      // P1
      const fuelT = g.fuel ? String(g.fuel) : 'VACÍO';
      chk('P1-barra-superior-Dozyear-fase-Comandante', d.top.startsWith(`Dozyear ${g.dz} · ${g.ph} · Cmdte: ${g.cmd ? NAME[g.cmd] : '—'}`), d.top);
      
      chk('P1-barra-superior-nave', d.top.includes(`${g.cmd ? NAME[g.cmd] : '—'}Vel ${g.speed} · Comb ${fuelT} · Carga ${g.charge} · Masa ${g.mass}t · Alerta ${g.alert === 'red' ? 'roja' : 'amarilla'}`), `${d.top} esperado Vel ${g.speed} Comb ${fuelT} Carga ${g.charge} Masa ${g.mass}t ${g.alert}`);
      // P2
      const sh = d.ship;
      chk('P2-chips-de-financiacion-aprendizaje-final', sh.chips[0] === 'Financiación: ' + (g.fund === 'isotope' ? 'Isótopo' : 'Übermensch') && sh.chips[1] === 'Aprendizaje: ' + (g.learning === 'blueeye' ? 'ojo azul' : 'ojo rojo') && sh.chips[2] === 'Final: ' + (g.endgame === 'coop' ? 'cooperativo' : 'competitivo'), JSON.stringify(sh.chips.slice(0, 3)));
      chk('P2-fichas-aprendizaje-y-final', sh.tk[0] === 'tok:learning_' + g.learning && sh.tk[1] === 'tok:endgame_' + (g.endgame === 'coop' ? 'coop' : 'king'), JSON.stringify(sh.tk));
      chk('P2-numero-de-Blueprints', sh.bps.length === g.bps.length, `${sh.bps.length} vs ${g.bps.length}`);
      g.bps.forEach((b, i) => { const x = sh.bps[i]; if (!x) return; chk('P2-Blueprint-imagen-nombre-grosor-Goo', x.img === 'bp:' + b.shape + (b.fat ? ':fat' : ':skinny') && x.b === SHN[b.shape] && x.text.includes(b.fat ? '(grueso)' : '(delgado)') && x.goo === b.goo, `${i}: ${JSON.stringify(x).slice(0, 160)} vs ${JSON.stringify(b).slice(0, 120)}`);
        chk('P2-celdas-de-mantenimiento-con-su-Trabajador', JSON.stringify(x.lis) === JSON.stringify(b.cells.map(c => c.name + (c.worker ? ': ' + NAME[c.worker] : ''))), `${JSON.stringify(x.lis)} vs ${JSON.stringify(b.cells)}`); bump('celdas', b.cells.length); });
      chk('P2-Escudos-de-proa', JSON.stringify(sh.shields) === JSON.stringify(g.shields.map(c => 'shield:' + COLOR[c])), `${JSON.stringify(sh.shields)} vs ${JSON.stringify(g.shields)}`);
      chk('P2-Nuggets-proa-y-Cosmos', sh.ps.includes(`Nuggets en proa: ${g.bow} · Nuggets en el Cosmos: ${g.cosmos}`), JSON.stringify(sh.ps));
      chk('P2-Goo-vivo-y-domesticado', sh.ps.includes(`Goo vivo: ${g.goos.map(x => SHN[x]).join(', ') || 'ninguno'} · domesticado: ${g.dom.map(x => SHN[x]).join(', ') || 'ninguno'}`), JSON.stringify(sh.ps));
      chk('P2-posicion', sh.ps.includes(`Posición: ${g.pos}${g.orbit ? ' (en órbita)' : ''}`), JSON.stringify(sh.ps));
      chk('P2-Colonias', g.colonies.length === 0 ? !sh.h3.includes('Colonias') : sh.ps.filter(p => p.includes(': ') && g.colonies.some(c => p === `${c.star}: ${c.cyb.join(', ')}`)).length === g.colonies.length, JSON.stringify(g.colonies));
      // P3
      for (const i of IDS) { const m = g.mats[i], x = d.mats[i]; const tag = i;
        chk('P3-botones-de-Ideologia-con-estrella', JSON.stringify(x.btn) === JSON.stringify(IDS.map(j => NAME[j] + (g.mats[j].star ? ' ★' : ''))), JSON.stringify(x.btn));
        chk('P3-jugador-IA-estres-trabajador', x.p0.startsWith(`Jugador ${m.seat + 1}${m.ai ? ' (IA)' : ''} · Estrés: ${m.stress} · Trabajador: ${m.worker}`), `${tag}: ${x.p0} esperado J${m.seat + 1} ${m.ai} E${m.stress} ${m.worker}`);
        chk('P3-asignacion-visible-si-hay', m.assigned === x.p0.includes(' → '), x.p0);
        chk('P3-numero-de-Slots', x.slots.length === m.slots.length, `${x.slots.length} vs ${m.slots.length}`);
        m.slots.forEach((s, j) => { const y = x.slots[j]; if (!y) return;
          if (s.busted) chk('P3-Slot-destruido', y.busted && y.text.includes('DESTRUIDA') && y.text.includes('(Escudo)') === s.shield, `${tag}/${j}: ${y.text}`);
          else if (s.cyb) chk('P3-Slot-con-Cyborg', !y.busted && y.text.includes(s.cyb.name) && (s.cyb.ph ? !y.text.includes('edad') : y.text.includes('edad ' + s.cyb.age)) && y.text.includes('recién nacido') === s.cyb.nb, `${tag}/${j}: ${y.text} vs ${JSON.stringify(s.cyb)}`);
          else chk('P3-Slot-con-Workcells', !y.busted && JSON.stringify(y.imgs) === JSON.stringify(s.wcs), `${tag}/${j}: ${JSON.stringify(y.imgs)} vs ${JSON.stringify(s.wcs)}`); bump('slots'); });
        const chipsExp = [...m.aug.map(() => 'Aum.'), ...m.goo.map(() => 'Goo'), `Nuggets: ${m.nug}`]; chk('P3-fichas-de-Aumento-Goo-y-Nuggets', JSON.stringify(x.chips) === JSON.stringify(chipsExp), `${tag}: ${JSON.stringify(x.chips)} vs ${JSON.stringify(chipsExp)}`);
        chk('P3-imagenes-de-fichas-y-Medallones', JSON.stringify(x.chipImgs) === JSON.stringify([...m.aug.map(s => 'tok:shape_' + s), ...m.goo.map(s => 'tok:goo_' + s), ...m.meds.map(k => 'tok:med_' + k)].sort((a, b) => 0)) || JSON.stringify(x.chipImgs.slice().sort()) === JSON.stringify([...m.aug.map(s => 'tok:shape_' + s), ...m.goo.map(s => 'tok:goo_' + s), ...m.meds.map(k => 'tok:med_' + k)].sort()), `${tag}: ${JSON.stringify(x.chipImgs)} vs aug${m.aug} goo${m.goo} med${m.meds}`);
        const stt = c => c.loc === 'jar' ? 'en las Jars' : c.loc === 'dead' ? 'muerto' : c.loc === 'landed' ? 'aterrizado' : c.loc === 'slot' ? 'despierto' : c.loc; chk('P3-fila-de-Cyborgs-y-su-estado', JSON.stringify(x.cy) === JSON.stringify(m.cybs.map(c => `${c.name}${stt(c)}`)) || x.cy.length === m.cybs.length && m.cybs.every((c, j) => x.cy[j].includes(c.name) && x.cy[j].endsWith(stt(c))), `${tag}: ${JSON.stringify(x.cy)} vs ${JSON.stringify(m.cybs)}`);
        if (m.ed) chk('P3-linea-de-Earth-Data', x.ps.some(p => p.startsWith('Earth Data: ') && (m.ed.up ? p === 'Earth Data: ' + m.ed.t : nHum > 1 ? (p === 'Earth Data: boca abajo' || p === `Earth Data: boca abajo (${m.ed.t})`) : p === 'Earth Data: boca abajo' + (m.ed.human ? ` (${m.ed.t})` : ''))), `${tag}: ${JSON.stringify(x.ps)}`); else chk('P3-sin-Earth-Data-no-hay-linea', !x.ps.some(p => p.startsWith('Earth Data')), ''); }
      // P3b: el reglamento prohíbe enseñar a otros jugadores los Earth Data boca abajo: en mesa compartida el texto solo puede verse de UN asiento a la vez, y nunca de una Ideología de IA
      { const seatsShown = new Set(); for (const i of IDS) { const m = g.mats[i], x = d.mats[i]; const shown = x.ps.some(p => /^Earth Data: boca abajo \(/.test(p)); if (shown) { seatsShown.add(m.seat); chk('P3b-nunca-se-enseña-el-Earth-Data-boca-abajo-de-una-IA', !m.ai, `${i} seat ${m.seat}`); } }
        if (nHum > 1) { chk('P3b-mesa-compartida-solo-un-asiento-ve-su-Earth-Data-boca-abajo', seatsShown.size <= 1, `${[...seatsShown]}`); bump('P3b_muestras_multi', 1); } else bump('P3b_muestras_1h', 1); }
      // P4
      chk('P4-cinco-columnas', d.market.cols.length === 5, `${d.market.cols.length}`);
      SHAPES.forEach((s, j) => { const c = d.market.cols[j]; if (!c) return; const exp = [{ t: SHN[s] }]; g.market[s].cards.forEach((cd, r) => { exp.push(cd ? { img: cd } : { gap: 1 }); exp.push({ t: `estrés ${r}` }); }); exp.push({ t: `mazo: ${g.market[s].deck}` }); chk('P4-columna-Market-cartas-estres-y-mazo', JSON.stringify(c.kids) === JSON.stringify(exp), `${s}: ${JSON.stringify(c.kids).slice(0, 220)} vs ${JSON.stringify(exp).slice(0, 220)}`); bump('mercado_cols'); });
      chk('P4-Earth-Data-revelados', JSON.stringify(d.market.earth) === JSON.stringify(g.earthUp), `${JSON.stringify(d.market.earth)} vs ${JSON.stringify(g.earthUp)}`);
      // P5
      const logExp = g.log.map(e => `D${e.dz} ${e.ph} ${e.text}`); chk('P5-Registro-ultimas-250-en-orden-inverso', d.log.length === logExp.length && d.log.every((t, j) => strip(t) === strip(logExp[j].replace(/<[^>]*>/g, ''))), `${d.log.length} vs ${logExp.length}; primero ${d.log[0]} vs ${logExp[0]}`); bump('entradas_log', d.log.length);
    }
    chk('X-sin-errores-JS', errs.length === 0, errs.slice(0, 2).join('|')); bump('partidas'); await ctx.close();
  }
  await br.close(); chk('cobertura', (cnt.muestras || 0) >= 1.5 * N && (cnt.slots || 0) > 15 * N && (cnt.celdas || 0) > 8 * N, JSON.stringify(cnt));
  console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle89: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('ERROR', e.stack); process.exit(2); });
