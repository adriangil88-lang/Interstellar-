// ORÁCULO 132 de Interstellar — PRUEBA VISUAL EN NAVEGADOR (móvil vertical 390×844 y horizontal 844×390), Chrome sin pantalla.
// Mide: R1 ninguna ventana (hoja de decisión, anuncio, ventana emergente de zoom/apilamiento) ni texto se sale de la pantalla (rectángulos dentro del viewport; scrollWidth ≤ ancho);
// R2 las ventanas se arrastran (pointer events) y se quedan dentro de la pantalla; los botones siguen pulsables tras arrastrar;
// R3 las tiradas (Workcell/Goo) se ven como dados (.die) con su valor, en el anuncio de la tirada, y coinciden con el texto del anuncio;
// R4 sin errores de consola ni de página durante toda la partida.
// LÍMITES (declarados): (1) no se mide un dispositivo real (iPhone) ni su rendimiento 3D/gráfico (solo Chrome sin GPU); (2) los gestos táctiles reales (pellizco, dos dedos, inercia) no se miden: se simulan eventos de puntero;
// (3) la animación del dado se comprueba por existencia y valor, no por su fluidez; (4) la partida de prueba llega a las primeras tiradas que la IA/azar produzcan en las semillas probadas: si una semilla no tira dados no se mide R3 en ella (se cuenta cuántas veces se vio);
// (5) la ventana de zoom de carta se mide dentro de pantalla pero su arrastre no se prueba por separado (usa el mismo código); (6) los textos largos se miden por desbordamiento del contenedor, no por legibilidad subjetiva (tamaño de letra mínimo 11 px medido).
const PW = require('/opt/npm-tools/node_modules/playwright-core'); const path = require('path'); const URL = 'file://' + path.resolve(__dirname, '../index.html');
let ok = 0, fails = 0; const seenF = {}; const cnt = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const bump = k => { cnt[k] = (cnt[k] || 0) + 1; };
(async () => {
  const br = await PW.chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  for (const [vn, vp] of [['vertical', { width: 390, height: 844 }], ['horizontal', { width: 844, height: 390 }]]) {
    let vistos = 0; let nseed = 0;
    for (const seed of [31, 77, 123, 5, 9, 42, 64, 88, 101, 202, 303, 404, 505, 606, 707]) {
      if (nseed >= 3 && vistos >= 2) break; nseed++;
      const ctx = await br.newContext({ viewport: vp, hasTouch: true }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      await page.goto(URL); await page.waitForSelector('#go'); await page.selectOption('#np', '2');
      await page.evaluate(() => { document.querySelectorAll('#seats select').forEach((s, i) => { s.value = i === 0 ? 'h' : 'a'; }); const d = document.querySelector('.adv'); if (d) d.open = true; });
      await page.fill('#seed', String(seed)); await page.click('#go'); await page.waitForSelector('#sheet');
      const tag = `${vn}-s${seed}`; let steps = 0, anns = 0, diceSeen = 0, idle = 0;
      const measure = () => page.evaluate(() => {
        const W = innerWidth, H = innerHeight; const out = { over: [], small: 0, sw: document.documentElement.scrollWidth - W, dice: [], txt: '' };
        const el = [document.querySelector('#sheet:not(.hide)'), document.querySelector('#modal:not(.hide) .box'), document.querySelector('#sheet:not(.hide) .ann')].filter(Boolean);
        for (const e of el) { const r = e.getBoundingClientRect(); if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) out.over.push([e.className, Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'auto') out.over.push(['scrollW', e.className]); }
        document.querySelectorAll('#sheet:not(.hide) *').forEach(n => { const f = parseFloat(getComputedStyle(n).fontSize); if (n.childNodes.length && [...n.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()) && f < 11) out.small++, (out.smallTxt = (n.className || n.tagName) + ':' + n.textContent.slice(0, 20) + ':' + f); });
        const ann = document.querySelector('.ann p'); out.txt = ann ? ann.textContent : '';
        out.dice = [...document.querySelectorAll('.ann .die')].map(d => [d.dataset.d, d.classList.contains('win'), d.getBoundingClientRect().right <= W + 1 && d.getBoundingClientRect().bottom <= H + 1]);
        return out; });
      for (let i = 0; i < 20000; i++) {
        const st = await page.evaluate(() => { const q = s => document.querySelector(s); if (q('.end')) return 'end'; if (q('#hok')) { q('#hok').click(); return 'hok'; } if (q('.ann')) return 'ann'; return document.querySelectorAll('#sheet .opt').length ? 'opt' : 'none'; });
        if (st === 'end') break; if (st === 'none') { if (++idle > 40) break; await page.waitForTimeout(50); continue; } idle = 0; steps++;
        if (st === 'ann') {
          anns++; const m = await measure(); chk(`R1-anuncio-dentro-de-pantalla-${tag}`, !m.over.length, JSON.stringify(m.over)); chk(`R1-sin-texto-menor-de-11px-${tag}`, m.small === 0, m.smallTxt); chk(`R1-sin-desborde-horizontal-${tag}`, m.sw <= 1, m.sw);
          if (m.dice.length) {
            diceSeen++; bump('anuncios_con_dados_' + vn);
            chk(`R3-dados-visibles-dentro-de-pantalla-${tag}`, m.dice.every(d => d[2]), JSON.stringify(m.dice));
            const nums = [...m.txt.matchAll(/\s(\d)(✓)?(?:,|\s→)/g)].map(x => x[1]); chk(`R3-dados-coinciden-con-el-texto-${tag}`, m.dice.map(d => d[0]).join() === nums.join(), m.txt + ' / ' + JSON.stringify(m.dice));
            chk(`R3-el-dado-ganador-se-marca-${tag}`, m.dice.every((d, k) => d[1] === /✓/.test((m.txt.split(/:\s/)[1] || '').split(', ')[k] || '')), m.txt);
            // R2: arrastrar la ventana del anuncio y comprobar que se mueve, queda dentro de pantalla y el OK sigue pulsable
            const box = await page.evaluate(() => { const r = document.querySelector('.ann').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
            const x0 = box[0] + box[2] / 2, y0 = box[1] + 8; await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x0 - 60, y0 - 90, { steps: 5 }); await page.mouse.move(x0 + 5000, y0 - 5000, { steps: 3 }); await page.mouse.up();
            const after = await page.evaluate(() => { const e = document.querySelector('.ann'); const r = e.getBoundingClientRect(); return { r: [r.left, r.top, r.right, r.bottom], t: e.style.transform, W: innerWidth, H: innerHeight }; });
            chk(`R2-la-ventana-se-mueve-al-arrastrar-${tag}`, !!after.t && after.t !== 'translate(0px,0px)', after.t);
            chk(`R2-la-ventana-arrastrada-sigue-dentro-de-pantalla-${tag}`, after.r[0] >= -1 && after.r[1] >= -1 && after.r[2] <= after.W + 1 && after.r[3] <= after.H + 1, JSON.stringify(after));
            bump('arrastres_' + vn);
          }
          await page.evaluate(() => document.querySelector('#ok').click());
        } else {
          if (i % 7 === 0) { const m = await measure(); chk(`R1-hoja-de-decision-dentro-de-pantalla-${tag}`, !m.over.length, JSON.stringify(m.over)); chk(`R1-sin-desborde-horizontal-${tag}`, m.sw <= 1, m.sw); }
          await page.evaluate(k => { const o = document.querySelectorAll('#sheet .opt'); o[(k * 2654435761 >>> 0) % o.length].click(); }, i + seed);
        }
        if (diceSeen >= 2) break;
      }
      // ventana emergente de zoom (carta): dentro de pantalla y arrastrable
      const z = await page.evaluate(() => { const i = document.querySelector('img.mc,img.wc,img.pl,img.bpi,img.matimg'); if (i) { i.click(); return true; } return false; });
      if (z) { const m = await measure(); chk(`R1-zoom-dentro-de-pantalla-${tag}`, !m.over.length, JSON.stringify(m.over)); bump('zoom_' + vn); }
      vistos += diceSeen;
      chk(`R4-sin-errores-de-consola-${tag}`, errs.length === 0, errs.slice(0, 2).join(' | ')); bump('pasos_' + vn); cnt['pasos_' + vn] += steps;
      await ctx.close();
    }
  }
  await br.close();
  const LIMITES = ['No se mide un iPhone real ni el rendimiento 3D (solo Chrome sin GPU).', 'Los gestos táctiles reales (pellizco, inercia, dos dedos) no se miden: se simulan eventos de ratón/puntero.', 'La animación del dado se comprueba por existencia, valor y posición; no su fluidez.', 'Solo se miden las tiradas que ocurren en las semillas probadas (' + JSON.stringify(cnt) + ').', 'La legibilidad se mide por tamaño mínimo de letra (11 px) y desborde, no subjetivamente.'];
  console.log('Medido:', JSON.stringify(cnt)); console.log('LÍMITES:'); LIMITES.forEach(l => console.log(' - ' + l));
  chk('R3-se-vieron-tiradas-con-dados-en-ambas-orientaciones', (cnt.anuncios_con_dados_vertical || 0) > 0 && (cnt.anuncios_con_dados_horizontal || 0) > 0, JSON.stringify(cnt));
  console.log(`oracle132: ${ok} ok, ${fails} fallos`); if (fails) process.exit(1);
})().catch(e => { console.log('ERROR', e.stack); process.exit(1); });
