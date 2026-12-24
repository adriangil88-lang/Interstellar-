// ORÁCULO 91 de Interstellar — ROBUSTEZ Y RENDIMIENTO DE LA INTERFAZ EN EL MÓVIL (iPhone): lo que ocurre cuando algo sale mal o el dispositivo es lento. Chrome sin pantalla con CPU 4× más lenta.
// Modelo propio (presupuestos declarados abajo; no se usan funciones de ui.js para juzgar):
//  R1  Partida guardada dañada o de otra versión (JSON inválido, objeto vacío, índices de respuesta fuera de rango, respuestas nulas o no numéricas, jugadores/semilla absurdos, respuestas de más): pulsar «Continuar» NO deja una excepción sin capturar ni una pantalla muerta: la aplicación sigue utilizable (se puede volver al menú y empezar una partida nueva).
//  R2  Almacenamiento bloqueado o lleno (localStorage.getItem/setItem lanzan excepción, como en Safari privado o sin espacio): el menú se muestra y se juega sin errores.
//  R3  Aprendizaje de la IA corrupto en el almacenamiento: el menú se muestra y se puede empezar.
//  R4  Presupuestos con CPU 4× más lenta (≈ móvil modesto): carga hasta «Empezar» < 3,5 s; clic en «Empezar» < 400 ms; latencia de un clic de respuesta (incluidos los turnos de IA que se resuelven en el mismo clic) p95 < 250 ms y máxima < 800 ms; cambio de pestaña < 150 ms; montón de JS < 100 MB tras la partida; partida guardada < 300 KB; HTML < 20 MB.
//  R5  Vertical (390×844), horizontal (844×390) y tableta (768×1024): ni el menú ni ninguna pestaña ni la hoja de decisión desbordan en horizontal (scrollWidth ≤ ancho + 1) y los botones OK / opciones quedan dentro del ancho visible.
//  R6  Sin red: ninguna petición salvo file:/data:/blob: (funciona sin conexión).
//  R7  Motor: ningún paso del motor tarda más de 250 ms en 20 partidas con la IA (tope de bloqueo del hilo).
// LÍMITES: (1) no mide el rendimiento real de un iPhone (solo el relativo con CPU 4×); (2) la pestaña Mapa se mide solo en cambio de pestaña, no el dibujo continuo con gestos; (3) las partidas de prueba terminan pronto (extinción/estancamiento), por lo que la memoria a muchas Dozyears se evalúa solo por el tamaño del guardado y del registro; (4) no se prueba el modo avión real, solo la ausencia de peticiones.
// Uso: node audit/oracle91.js [partidas]
const PW = require('/opt/npm-tools/node_modules/playwright-core'); const path = require('path'), fs = require('fs'); const URL = 'file://' + path.resolve(__dirname, '../index.html');
const N = +process.argv[2] || 3;
let ok = 0, fails = 0; const seenF = {}; const cnt = {}; const worst = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n || 1); }; const peor = (k, v) => { worst[k] = Math.max(worst[k] || 0, v); };
// ---------- R7: pasos del motor ----------
{ const IS = require('../engine/ai.js'); const st = { get: () => null, set() { } }; let mx = 0; for (let k = 0; k < 20; k++) { const np = [1, 2, 3, 4, 6][k % 5]; const g = new IS.Game({ seed: 9100 + k, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; const L = new IS.Learner({ storage: st, eps: 0.1 }); const it = g.play(); let r = it.next(), n = 0; while (!r.done && n++ < 30000) { const v = r.value; const a = v.t === 'choose' ? L.choose(g, v) : undefined; const t = process.hrtime.bigint(); r = it.next(a); mx = Math.max(mx, Number(process.hrtime.bigint() - t) / 1e6); } }
  peor('motor_paso_ms', mx); chk('R7-ningun-paso-del-motor-bloquea-mas-de-250-ms', mx < 250, mx.toFixed(1)); }
chk('R4-HTML-menor-de-20-MB', fs.statSync(path.resolve(__dirname, '../index.html')).size < 20 * 1048576, '');
(async () => {
  const br = await PW.chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  const newPage = async (opts = {}) => { const ctx = await br.newContext({ viewport: opts.vp || { width: 390, height: 844 } }); const page = await ctx.newPage(); const errs = [], reqs = []; page.on('pageerror', e => errs.push(e.message)); page.on('request', r => reqs.push(r.url())); if (opts.init) await page.addInitScript(opts.init); if (opts.rate) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: opts.rate }); } return { ctx, page, errs, reqs }; };
  const clickThrough = (page, n, seed) => page.evaluate(([n, seed]) => { let a = seed | 0; const q = s => document.querySelector(s); let c = 0; for (let i = 0; i < n; i++) { if (q('.end')) break; if (q('#hok')) { q('#hok').click(); c++; continue; } if (q('.ann')) { q('#ok').click(); c++; continue; } const o = document.querySelectorAll('#sheet .opt'); if (!o.length) break; a = (a * 1103515245 + 12345) & 0x7fffffff; o[a % o.length].click(); c++; } return c; }, [n, seed]);
  const startNew = async page => { await page.waitForSelector('#go'); await page.selectOption('#np', '2'); await page.evaluate(() => { document.querySelectorAll('#seats select').forEach((s, i) => { s.value = i === 0 ? 'h' : 'a'; }); }); await page.evaluate(() => { const d = document.querySelector('.adv'); if (d) d.open = true; }); await page.fill('#seed', '31'); await page.click('#go'); await page.waitForSelector('#sheet'); };
  // ---------- R1: partidas guardadas dañadas ----------
  const good = { opts: { players: 2, ai: [1], seed: 31 }, answers: [] };
  const BAD = { 'JSON inválido': '{no es json', 'texto vacío': '', 'null': 'null', 'objeto vacío': '{}', 'respuesta fuera de rango': JSON.stringify({ opts: good.opts, answers: [999] }), 'respuesta negativa': JSON.stringify({ opts: good.opts, answers: [-3] }), 'respuesta nula': JSON.stringify({ opts: good.opts, answers: [null, null] }), 'respuesta de texto': JSON.stringify({ opts: good.opts, answers: ['x', 'y'] }), 'respuestas de más': JSON.stringify({ opts: good.opts, answers: new Array(5000).fill(0) }), 'jugadores absurdos': JSON.stringify({ opts: { players: 99, ai: [], seed: 1 }, answers: [] }), 'sin opts': JSON.stringify({ answers: [0] }), 'sin answers': JSON.stringify({ opts: good.opts }), 'jugadores cero': JSON.stringify({ opts: { players: 0, ai: [], seed: 1 }, answers: [] }) };
  for (const [name, val] of Object.entries(BAD)) {
    const { ctx, page, errs } = await newPage({ init: `try { localStorage.setItem('interstellar_save', ${JSON.stringify(val)}); } catch (e) {}` });
    await page.goto(URL); await page.waitForSelector('#go'); const hasCont = await page.$('#cont');
    if (hasCont) { await page.click('#cont').catch(() => { }); await page.waitForTimeout(150); }
    const state = await page.evaluate(() => ({ menu: !!document.querySelector('#go'), sheet: !!document.querySelector('#sheet'), body: document.body.innerText.length }));
    chk('R1-sin-excepcion-sin-capturar-con-guardado:' + name, errs.length === 0, `${errs.slice(0, 1).join('|')}`);
    // sigue utilizable: volver al menú (recargar) y empezar una partida nueva debe funcionar
    await page.evaluate(() => { try { localStorage.removeItem('interstellar_save'); } catch (e) { } }); await page.reload(); await startNew(page); const c = await clickThrough(page, 20, 5);
    chk('R1-se-puede-empezar-una-partida-nueva-tras:' + name, c > 3 && (await page.evaluate(() => !!document.querySelector('#sheet'))), `clics ${c}`); bump('R1_casos'); if (hasCont) bump('R1_con_boton_continuar');
    await ctx.close();
  }
  // ---------- R2/R3: almacenamiento ----------
  const FAIL_ALL = "(function(){ const th = function(){ throw new DOMException('bloqueado','SecurityError'); }; for (const m of ['getItem','setItem','removeItem']) Storage.prototype[m] = th; })();";
  const FULL = "(function(){ const o = Storage.prototype.setItem; Storage.prototype.setItem = function(){ throw new DOMException('lleno','QuotaExceededError'); }; })();";
  for (const [name, init] of [['almacenamiento bloqueado', FAIL_ALL], ['almacenamiento lleno', FULL], ['aprendizaje corrupto', "localStorage.setItem('interstellar_ai_v1','{{{{ corrupto');"], ['aprendizaje con tipos erróneos', "localStorage.setItem('interstellar_ai_v1', JSON.stringify({w:5,baseline:'x',games:'y'}));"]]) {
    const { ctx, page, errs } = await newPage({ init }); await page.goto(URL); let menu = true; try { await page.waitForSelector('#go', { timeout: 4000 }); } catch (e) { menu = false; }
    chk('R2-el-menu-se-muestra-con:' + name, menu, errs.slice(0, 1).join('|'));
    if (menu) { await startNew(page); const c = await clickThrough(page, 60, 9); chk('R2-se-juega-sin-errores-con:' + name, c > 10 && errs.length === 0, `clics ${c} ${errs.slice(0, 1).join('|')}`); }
    bump('R2_casos'); await ctx.close();
  }
  // ---------- R4 / R6: presupuestos y red, CPU 4x ----------
  for (let k = 0; k < N; k++) {
    const nPl = [1, 2, 6][k % 3]; const { ctx, page, errs, reqs } = await newPage({ rate: 4 }); const t0 = Date.now(); await page.goto(URL); await page.waitForSelector('#go'); const load = Date.now() - t0;
    await page.selectOption('#np', String(nPl)); await page.evaluate(() => { document.querySelectorAll('#seats select').forEach((s, i) => { s.value = i === 0 ? 'h' : 'a'; }); }); await page.evaluate(() => { const d = document.querySelector('.adv'); if (d) d.open = true; }); await page.fill('#seed', String(40 + k));
    const go = await page.evaluate(() => { const t = performance.now(); document.querySelector('#go').click(); return performance.now() - t; });
    const m = await page.evaluate(() => { const q = s => document.querySelector(s); const lat = []; let a = 3; for (let n = 0; n < 1500; n++) { if (q('.end')) break; const t = performance.now(); if (q('#hok')) q('#hok').click(); else if (q('.ann')) q('#ok').click(); else { const o = document.querySelectorAll('#sheet .opt'); if (!o.length) break; a = (a * 1103515245 + 12345) & 0x7fffffff; o[a % o.length].click(); } lat.push(performance.now() - t); }
      lat.sort((x, y) => x - y); const sv = localStorage.getItem('interstellar_save'); const tabs = {}; for (const t of ['map', 'ship', 'mats', 'market', 'log']) { const b = q(`#tabs button[data-t="${t}"]`); const t0 = performance.now(); b.click(); tabs[t] = performance.now() - t0; } return { n: lat.length, p95: lat[Math.floor(lat.length * 0.95)] || 0, max: lat[lat.length - 1] || 0, saveKB: sv ? sv.length / 1024 : 0, tabs, heap: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0 }; });
    peor('carga_ms', load); peor('empezar_ms', go); peor('latencia_p95_ms', m.p95); peor('latencia_max_ms', m.max); peor('pestana_ms', Math.max(...Object.values(m.tabs))); peor('heap_MB', m.heap); peor('guardado_KB', m.saveKB);
    chk('R4-carga-menor-de-3500-ms', load < 3500, load + ''); chk('R4-Empezar-menor-de-400-ms', go < 400, go.toFixed(0)); chk('R4-latencia-p95-menor-de-250-ms', m.p95 < 250, m.p95.toFixed(0)); chk('R4-latencia-maxima-menor-de-800-ms', m.max < 800, m.max.toFixed(0));
    chk('R4-cambio-de-pestana-menor-de-150-ms', Math.max(...Object.values(m.tabs)) < 150, JSON.stringify(m.tabs)); chk('R4-monton-menor-de-100-MB', m.heap < 100, m.heap.toFixed(0)); chk('R4-guardado-menor-de-300-KB', m.saveKB < 300, m.saveKB.toFixed(0));
    chk('R4-hubo-actividad-suficiente', m.n > 30, `${m.n}`); chk('R6-sin-peticiones-de-red', reqs.every(u => /^(file|data|blob):/.test(u)), reqs.filter(u => !/^(file|data|blob):/.test(u)).slice(0, 2).join(',')); chk('X-sin-errores-JS', errs.length === 0, errs.slice(0, 1).join('|')); bump('R4_partidas'); await ctx.close();
  }
  // ---------- R5: orientaciones ----------
  for (const [name, vp] of [['vertical', { width: 390, height: 844 }], ['horizontal', { width: 844, height: 390 }], ['tableta', { width: 768, height: 1024 }]]) {
    const { ctx, page, errs } = await newPage({ vp }); await page.goto(URL); await page.waitForSelector('#go');
    const ov = () => page.evaluate(() => { const d = document.documentElement; const w = window.innerWidth; const bad = [...document.querySelectorAll('button, .opt, #ok')].filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1); }).length; return { sw: d.scrollWidth, w, bad }; });
    let o = await ov(); chk('R5-menu-sin-desbordar-en:' + name, o.sw <= o.w + 1 && o.bad === 0, JSON.stringify(o)); await startNew(page);
    for (let round = 0; round < 6; round++) { await clickThrough(page, 18, round + 1); for (const t of ['map', 'ship', 'mats', 'market', 'log']) { await page.evaluate(t => { const b = document.querySelector(`#tabs button[data-t="${t}"]`); if (b) b.click(); }, t); o = await ov(); chk('R5-sin-desbordes-en-' + t + ':' + name, o.sw <= o.w + 1 && o.bad === 0, JSON.stringify(o)); bump('R5_medidas'); } }
    chk('X-sin-errores-JS-en:' + name, errs.length === 0, errs.slice(0, 1).join('|')); await ctx.close();
  }
  await br.close(); chk('cobertura', (cnt.R1_casos || 0) >= 13 && (cnt.R5_medidas || 0) >= 90 && (cnt.R4_partidas || 0) >= 1, JSON.stringify(cnt));
  console.log('cobertura', JSON.stringify(cnt), 'peores', JSON.stringify(Object.fromEntries(Object.entries(worst).map(([k, v]) => [k, +v.toFixed(1)])))); console.log(`oracle91: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('ERROR', e.stack); process.exit(2); });
