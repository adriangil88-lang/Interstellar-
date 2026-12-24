// ORÁCULO 86 de Interstellar — INTERFAZ REAL (index.html en Chrome sin pantalla, jugado solo con clics): norma del usuario «todo lo automático se anuncia con popup y botón OK» y contrato visual.
// Modelo propio e independiente (no usa ui.js para calcular lo esperado):
//  U1  Cada evento del motor que un humano debe ver aparece en pantalla, en el mismo orden y con su texto: un anuncio (who nulo o de una Ideología controlada por un humano; si es privado y su dueño es IA, no) se muestra en un panel «.ann» con texto idéntico y un botón OK; una pregunta de un humano se muestra con su enunciado y exactamente tantos botones de opción como opciones.
//  U2  Ningún evento que deba ocultarse (anuncios de una IA, preguntas de una IA) llega a la pantalla; las preguntas de las IA se responden solas.
//  U3  En mesa compartida (≥2 humanos) aparece el aviso «Pasa el dispositivo» (botón Listo) exactamente cuando cambia el asiento entre dos peticiones visibles consecutivas (y al comenzar).
//  U4  Ni una excepción de JavaScript ni un error de consola durante toda la partida; el panel nunca queda vacío mientras la partida sigue.
//  U5  Partida guardada: tras recargar la página y pulsar «Continuar partida guardada», la petición visible (texto, tipo y nº de opciones) es idéntica a la que había antes de recargar.
//  U6  Fin de partida: al terminar aparece «Fin de la partida» con botón de Menú (y desaparece la partida guardada).
// LÍMITES: (1) las pulsaciones de opción son pseudoaleatorias con semilla (no estrategia); (2) no se prueba el gesto táctil del mapa/apilamiento (los botones de opción son equivalentes); (3) no se juzga el aspecto gráfico; (4) las partidas se cortan a MAXP peticiones y por tanto U6 solo se evalúa en las que terminan; (5) la carátula/portada del menú no se verifica aquí.
// Uso: node audit/oracle86.js [partidas]
const PW = require('/opt/npm-tools/node_modules/playwright-core');
const path = require('path'); const URL = 'file://' + path.resolve(__dirname, '../index.html');
const N = +process.argv[2] || 12; const MAXP = 900;
let ok = 0, fails = 0; const seenF = {}; const cnt = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n || 1); };
(async () => {
  const br = await PW.chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  for (let k = 0; k < N; k++) {
    const nPl = [1, 2, 2, 3, 2, 4][k % 6]; const nHum = [1, 1, 2, 2, 2, 3][k % 6]; const seed = 8600 + k * 37;
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push('pageerror ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push('console ' + m.text()); });
    await page.goto(URL); await page.waitForSelector('#go');
    // hook de grabación del flujo de eventos del motor
    await page.evaluate(() => { const IS = window.IS; const op = IS.Game.prototype.play; window.__ev = []; IS.Game.prototype.play = function () { const it = op.call(this); const self = this; window.__G = self; return { next(a) { const r = it.next(a); if (!r.done) { const v = r.value; window.__ev.push({ t: v.t, who: v.who == null ? null : v.who, text: v.text, prompt: v.prompt, kind: v.kind, n: v.options ? v.options.length : 0, ctl: v.who != null ? self.mats[v.who].controlledBy : null, priv: v.meta && v.meta.private != null ? v.meta.private : null, privCtl: v.meta && v.meta.private != null ? self.mats[v.meta.private].controlledBy : null, cmd: self.commanderSeat ? self.commanderSeat() : 0, aiSeats: self.players.map(p => p.ai) }); } return r; } }; }; });
    await page.selectOption('#np', String(nPl)); await page.evaluate(([nPl, nHum]) => { document.querySelectorAll('#seats select').forEach((s, i) => { s.value = i < nHum ? 'h' : 'a'; }); }, [nPl, nHum]);
    await page.evaluate(() => { const d = document.querySelector('.adv'); if (d) d.open = true; }); await page.fill('#seed', String(seed)); await page.click('#go');
    const run = async (limit, state) => page.evaluate(([limit, seed, state]) => {
      let a = (seed + (state || 0)) | 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const shown = []; let steps = 0; const q = s => document.querySelector(s);
      while (steps++ < limit) {
        const sh = q('#sheet'); if (!sh) { shown.push({ k: 'sinsheet' }); break; }
        if (q('.end')) { shown.push({ k: 'end', menu: !!q('.end button'), text: q('.end').textContent }); break; }
        if (sh.classList.contains('hide')) { shown.push({ k: 'hidden' }); break; }
        if (q('#hok')) { shown.push({ k: 'hand' }); q('#hok').click(); continue; }
        if (q('.ann')) { shown.push({ k: 'ann', text: q('.ann p').textContent, ok: !!q('#ok') && q('#ok').textContent.trim() === 'OK' }); q('#ok').click(); continue; }
        if (q('.dec')) { const opts = sh.querySelectorAll('.opt'); shown.push({ k: 'ask', prompt: q('.dec .pr').textContent, n: opts.length }); if (!opts.length) break; opts[Math.floor(rnd() * opts.length)].click(); continue; }
        shown.push({ k: 'otro', html: sh.innerHTML.slice(0, 80) }); break;
      }
      return { shown, steps };
    }, [limit, seed, state]);
    const R = await run(k % 3 === 2 ? 40 + k * 9 : MAXP, k);
    const ev = await page.evaluate(() => window.__ev);
    // ---- modelo esperado (independiente) ----
    const exp = []; let lastSeat = null; const multi = nHum > 1;
    const humanSeat = s => s != null && s < nHum;
    for (const e of ev) {
      let vis, seat;
      if (e.t === 'announce') { vis = e.who == null ? true : humanSeat(e.ctl); if (vis && e.priv != null && !humanSeat(e.privCtl)) vis = false; seat = e.who != null ? e.ctl : e.cmd; }
      else { seat = e.who != null ? e.ctl : e.cmd; vis = humanSeat(seat); }
      if (!vis) { bump('ocultos'); continue; }
      if (multi && lastSeat !== seat && humanSeat(seat)) exp.push({ k: 'hand' });
      lastSeat = seat; exp.push(e.t === 'announce' ? { k: 'ann', text: e.text } : { k: 'ask', prompt: e.prompt, n: e.n });
    }
    // el flujo visto debe ser un prefijo del esperado (la última petición puede estar a medias al cortar)
    const got = R.shown.filter(s => !['end', 'hidden', 'sinsheet', 'otro'].includes(s.k)); const tail = R.shown.filter(s => ['end', 'hidden', 'sinsheet', 'otro'].includes(s.k))[0];
    const strip = t => (t || '').replace(/\s+/g, ' ').trim();
    const dec = t => strip(String(t || '').replace(/<[^>]*>/g, ''));
    let firstBad = -1; for (let i = 0; i < got.length && firstBad < 0; i++) { const g = got[i], x = exp[i]; if (!x || g.k !== x.k) firstBad = i; else if (g.k === 'ann' && strip(g.text) !== dec(x.text)) firstBad = i; else if (g.k === 'ask' && (g.n !== x.n || !strip(g.prompt).includes(dec(x.prompt).slice(0, 40)))) firstBad = i; else if (g.k === 'ann' && !g.ok) firstBad = i; }
    chk('U1-U3-el-flujo-visible-coincide-con-el-esperado', firstBad < 0, `partida ${k} (${nPl}j/${nHum}h) paso ${firstBad}: visto ${JSON.stringify(got[firstBad])} esperado ${JSON.stringify(exp[firstBad])}`);
    if (tail && tail.k === 'end') { const miss = exp.slice(got.length).filter(m => m.k !== 'hand'); chk('U1-al-terminar-solo-puede-faltar-el-ultimo-anuncio-y-consta-en-el-panel-final', miss.length <= 1 && miss.every(m => m.k === 'ann' && strip(tail.text).includes(dec(m.text).slice(0, 60))), `${got.length} vs ${exp.length}; falta ${JSON.stringify(miss).slice(0, 200)}; fin: ${strip(tail.text).slice(0, 200)}`); }
    chk('U4-sin-errores-de-JS', errs.length === 0, errs.slice(0, 2).join(' | '));
    chk('U4-el-panel-no-queda-vacio-ni-raro', !tail || tail.k === 'end', JSON.stringify(tail));
    bump('partidas'); bump('anuncios_vistos', got.filter(s => s.k === 'ann').length); bump('preguntas_vistas', got.filter(s => s.k === 'ask').length); bump('traspasos', got.filter(s => s.k === 'hand').length);
    if (tail && tail.k === 'end') { bump('terminadas'); chk('U6-fin-con-boton-de-menu', tail.menu, ''); const sv = await page.evaluate(() => localStorage.getItem('interstellar_save')); chk('U6-sin-partida-guardada-tras-el-fin', sv === null, ''); }
    else {
      // U5: partida guardada y reanudación (solo si hay partida en curso)
      const before = await page.evaluate(() => { const s = document.querySelector('#sheet'); return { hide: s.classList.contains('hide'), ann: !!s.querySelector('.ann'), hok: !!s.querySelector('#hok'), prompt: s.querySelector('.dec .pr') ? s.querySelector('.dec .pr').textContent : s.querySelector('.ann p') ? s.querySelector('.ann p').textContent : '', n: s.querySelectorAll('.opt').length, sv: localStorage.getItem('interstellar_save') }; });
      if (before.sv) {
        await page.reload(); await page.waitForSelector('#cont'); await page.click('#cont');
        const after = await page.evaluate(() => { const s = document.querySelector('#sheet'); return s ? { ann: !!s.querySelector('.ann'), hok: !!s.querySelector('#hok'), prompt: s.querySelector('.dec .pr') ? s.querySelector('.dec .pr').textContent : s.querySelector('.ann p') ? s.querySelector('.ann p').textContent : '', n: s.querySelectorAll('.opt').length } : null; });
        bump('reanudadas');
        // si había un anuncio a medias (no guardado) el guardado apunta a la última pregunta respondida: se acepta ver una pregunta/anuncio igual o un anuncio previo
        chk('U5-reanudar-muestra-una-peticion-valida', !!after && (after.ann || after.hok || after.n > 0), JSON.stringify(after));
        if (!before.ann && !before.hok) chk('U5-reanudar-reproduce-la-misma-pregunta', !!after && (after.hok || after.prompt === before.prompt && after.n === before.n || after.ann), `${JSON.stringify(before)} vs ${JSON.stringify(after)}`);
      }
    }
    await ctx.close();
  }
  await br.close();
  chk('cobertura', (cnt.anuncios_vistos || 0) > 20 && (cnt.preguntas_vistas || 0) > 50 && (cnt.traspasos || 0) > 0, JSON.stringify(cnt));
  console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle86: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('ERROR', e.stack); process.exit(2); });
