// ORÁCULO 88 de Interstellar — CONSTRUCCIÓN Y ACTIVOS (lo que realmente recibe el jugador): el HTML publicado es exactamente lo que dicen las fuentes, y toda imagen que la interfaz pueda pedir existe y es válida.
// Modelo propio e independiente (recalcula todo desde las fuentes; no ejecuta build.py):
//  B1  index.html y dist/interstellar.html son idénticos byte a byte a la reconstrucción propia: plantilla + 15 activos base64 + datos + fichas + (core, rules, phases1, ship, phases2, effects, phases3, endgame, ai, ui) en ese orden, con «</script>» escapado.
//  B2  No quedan marcadores de plantilla sin sustituir (__ASSETS__, __DATA__, __CHITS__, __JS__) y el JS embebido compila (new Function) y el JSON de datos/fichas/activos es válido.
//  B3  Cada activo del manifiesto existe, no está vacío y es un WebP válido (RIFF/WEBP, VP8/VP8L/VP8X) con ancho y alto > 0; el base64 embebido decodifica a los mismos bytes del fichero.
//  B4  Completitud: existe una imagen para TODO lo que la interfaz construye: carta de cada Workcell/Agenda de los datos, Earth Data revelables, placas jóven y vieja de los 12 Cyborgs y el Posthumano, 6 playmats, 6 escudos (y rotos), 5 Blueprints × grueso/delgado (salvo escudos), fichas de pulso, forma, Goo, Medallón de cada clase concedible, aprendizaje (ojos azules/rojos), fin de partida (coop/rey), tablero.
//  B5  Sin huérfanos: ningún fichero de activos fuera del manifiesto y ninguna clave del manifiesto sin fichero.
//  B6  En una partida real en Chrome (clics en todas las pestañas y playmats) la interfaz no pide NINGUNA clave inexistente (se intercepta cada lectura de ASSETS).
// LÍMITES: (1) «válida» = cabecera WebP coherente, no se decodifica el píxel a píxel; (2) las fichas de planeta son PROVISIONALES (chits.placeholder) y se declara, no se da por correcto; (3) B6 solo cubre lo que se ve en las partidas de prueba (B4 cubre todo lo enumerable); (4) no se juzga si la imagen es la correcta para la carta, solo que existe con la clave.
// Uso: node audit/oracle88.js [partidas B6]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const G = path.resolve(__dirname, '..') + '/'; const N = +process.argv[2] || 3;
let ok = 0, fails = 0; const seenF = {}; const cnt = {};
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n || 1); };
const man = JSON.parse(fs.readFileSync(G + 'assets/assets.json', 'utf8')); const DATA = JSON.parse(fs.readFileSync(G + 'build/data.json', 'utf8')); const CHITS = JSON.parse(fs.readFileSync(G + 'build/chits.json', 'utf8'));
// ---------- B1 / B2: reconstrucción ----------
const assets = {}; for (const k of Object.keys(man)) assets[k] = 'data:image/webp;base64,' + fs.readFileSync(G + 'assets/' + man[k]).toString('base64');
const files = ['core', 'rules', 'phases1', 'ship', 'phases2', 'effects', 'phases3', 'endgame', 'ai'];
const js = files.map(f => fs.readFileSync(G + 'engine/' + f + '.js', 'utf8')).join('\n') + '\n' + fs.readFileSync(G + 'ui/ui.js', 'utf8');
let tpl = fs.readFileSync(G + 'ui/template.html', 'utf8');
const rep = (s, a, b) => s.split(a).join(b);
const pyDumps = o => '{' + Object.keys(o).map(k => JSON.stringify(k) + ': ' + JSON.stringify(o[k])).join(', ') + '}'; tpl = rep(tpl, '__ASSETS__', pyDumps(assets)); tpl = rep(tpl, '__DATA__', fs.readFileSync(G + 'build/data.json', 'utf8')); tpl = rep(tpl, '__CHITS__', fs.readFileSync(G + 'build/chits.json', 'utf8')); tpl = rep(tpl, '__JS__', js.split('</script>').join('<\\/script>'));
const h = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 12);
const dist = fs.readFileSync(G + 'dist/interstellar.html'), idx = fs.readFileSync(G + 'index.html'); const mine = Buffer.from(tpl, 'utf8');
chk('B1-dist-es-la-reconstruccion-de-las-fuentes', dist.equals(mine), `dist ${h(dist)} (${dist.length}) vs reconstruido ${h(mine)} (${mine.length})`);
chk('B1-index-es-identico-a-dist', idx.equals(dist), `${h(idx)} vs ${h(dist)}`);
for (const m of ['__ASSETS__', '__DATA__', '__CHITS__', '__JS__']) chk('B2-sin-marcador-' + m, tpl.indexOf(m) < 0 || tpl.indexOf(m) === tpl.indexOf('window.ASSETS=' + m) && false, m);
try { new Function(js); chk('B2-el-JS-embebido-compila', true); } catch (e) { chk('B2-el-JS-embebido-compila', false, e.message); }
const sc = (tpl.match(/<script>/g) || []).length, sce = (tpl.match(/<\/script>/g) || []).length; chk('B2-dos-scripts-y-bien-cerrados', sc === 2 && sce === 2, `${sc}/${sce}`);
chk('B2-JSON-de-datos-fichas-y-activos-validos', typeof DATA === 'object' && typeof CHITS === 'object' && Object.keys(assets).length === Object.keys(man).length, '');
if (CHITS.placeholder) bump('fichas_provisionales_DECLARADO');
// ---------- B3: validez de cada activo ----------
const webpDims = b => { if (b.length < 30 || b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null; const t = b.toString('ascii', 12, 16);
  if (t === 'VP8 ') { if (b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) return null; return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff }; }
  if (t === 'VP8L') { if (b[20] !== 0x2f) return null; const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
  if (t === 'VP8X') return { w: (b[24] | (b[25] << 8) | (b[26] << 16)) + 1, h: (b[27] | (b[28] << 8) | (b[29] << 16)) + 1 }; return null; };
for (const [k, f] of Object.entries(man)) { const p = G + 'assets/' + f; const ex = fs.existsSync(p); chk('B3-existe-' + k.split(':')[0], ex, `${k} -> ${f}`); if (!ex) continue; const b = fs.readFileSync(p); const d = webpDims(b);
  chk('B3-WebP-valido-' + k.split(':')[0], !!d && d.w > 0 && d.h > 0 && b.readUInt32LE(4) + 8 === b.length, `${k} ${f} ${d ? d.w + 'x' + d.h : 'cabecera inválida'} len ${b.length} riff ${b.readUInt32LE(4) + 8}`);
  chk('B3-base64-embebido-decodifica-al-fichero', Buffer.from(assets[k].split(',')[1], 'base64').equals(b), k); bump('activos'); if (d) { bump('px', d.w * d.h); } }
// ---------- B5: huérfanos ----------
const onDisk = fs.readdirSync(G + 'assets').filter(f => f.endsWith('.webp')); const inMan = new Set(Object.values(man));
for (const f of onDisk) chk('B5-fichero-sin-clave-en-el-manifiesto', inMan.has(f), f);
// ---------- B4: completitud ----------
const need = []; const add = (k, why) => need.push([k, why]);
for (const sh of ['engine', 'batteries', 'jars', 'life', 'wardens']) for (const c of DATA[sh]) add('card:' + c.id, 'carta Market ' + sh); for (const c of DATA.agenda) add('card:' + c.id, 'carta Agenda');
for (const e of DATA.earthdata) add('earth:' + e.id, 'Earth Data');
for (const c of DATA.cyborgs) { add('placard:' + c.young.img, 'placa joven ' + c.id); add('placard:' + c.old.img, 'placa vieja ' + c.id); } for (const p of DATA.posthuman) add('placard:' + p.img, 'placa Posthumano');
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality']; const COL = ['gray', 'red', 'white', 'yellow', 'purple', 'green']; const SH = ['engine', 'batteries', 'jars', 'life', 'wardens'];
for (const i of IDS) { add('mat:' + i, 'playmat'); add('tok:pulse_' + i, 'pulso'); } for (const c of COL) { add('shield:' + c, 'escudo'); add('shieldbusted:' + c, 'escudo roto'); }
for (const s of SH) { add('bp:' + s + ':fat', 'Blueprint grueso'); add('bp:' + s + ':skinny', 'Blueprint delgado'); add('tok:shape_' + s, 'ficha Aumento'); add('tok:goo_' + s, 'ficha Goo'); }
// medallas concedibles: las clases declaradas en el motor + seedship (adam/eve)
const rulesSrc = fs.readFileSync(G + 'engine/rules.js', 'utf8'); const mc = rulesSrc.match(/const MED_CLASS = \{([^}]*)\}/); const medKinds = mc ? [...mc[1].matchAll(/(\w+):/g)].map(x => x[1]) : []; chk('B4-se-leyo-la-lista-de-medallas-del-motor', medKinds.length >= 10, medKinds.join());
for (const k of medKinds) add('tok:med_' + k, 'Medallón'); for (const k of ['adam', 'eve', 'propulsion', 'isobanker', 'command']) add('tok:med_' + k, 'Medallón/ficha adicional');
add('tok:learning_blueeye', 'aprendizaje'); add('tok:learning_redeye', 'aprendizaje'); add('tok:endgame_coop', 'fin'); add('tok:endgame_king', 'fin'); add('board', 'tablero'); add('tok:star', 'estrella'); add('tok:orphan', 'huérfano'); add('tok:pregnancy', 'embarazo');
const have = new Set(Object.keys(man)); for (const [k, why] of need) { chk('B4-existe-la-imagen:' + k.split(':')[0], have.has(k), `${k} (${why})`); bump('B4_claves'); }
const mesesSinMat = IDS.filter(i => !have.has('mat:' + i)); chk('B4-playmats-completos', mesesSinMat.length === 0, mesesSinMat.join());
// B4b: cada prefijo de clave que construye ui.js existe en el manifiesto (cubre rutas que una partida corta no recorre)
{ const ui = fs.readFileSync(G + 'ui/ui.js', 'utf8'); const pre = new Set([...ui.matchAll(/img\('([a-z]+:[a-z_]*)/g)].map(x => x[1])); for (const x of ui.matchAll(/A\['([a-z]+)'\]/g)) pre.add(x[1]);
  chk('B4b-se-leyeron-los-prefijos-de-ui', pre.size >= 8, [...pre].join()); for (const p of pre) chk('B4b-prefijo-existe-en-el-manifiesto:' + p, Object.keys(man).some(k => k.startsWith(p)), p); bump('B4b_prefijos', pre.size); }
// ---------- B6: partida real, interceptando ASSETS ----------
(async () => {
  let PW; try { PW = require('/opt/npm-tools/node_modules/playwright-core'); } catch (e) { PW = null; }
  if (!PW || !fs.existsSync('/usr/bin/google-chrome')) { console.log('B6 omitido (sin Chrome)'); return; }
  const br = await PW.chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  const missAll = new Set(), usedAll = new Set(); let errs = [];
  for (let k = 0; k < N; k++) {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(() => { window.__miss = []; window.__used = {}; let real; Object.defineProperty(window, 'ASSETS', { configurable: true, set(v) { real = new Proxy(v, { get(t, key) { if (typeof key === 'string') { if (!(key in t)) window.__miss.push(key); else window.__used[key] = 1; } return t[key]; } }); }, get() { return real; } }); });
    await page.goto('file://' + G + 'index.html'); await page.waitForSelector('#go'); await page.selectOption('#np', '2'); await page.evaluate(() => { document.querySelectorAll('#seats select').forEach((s, i) => { s.value = i === 0 ? 'h' : 'a'; }); }); await page.evaluate(() => { const d = document.querySelector('.adv'); if (d) d.open = true; }); await page.fill('#seed', String(8800 + k * 11)); await page.click('#go');
    for (let round = 0; round < 12; round++) {
      await page.evaluate(([round, seed]) => { let a = (seed + round) | 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const q = s => document.querySelector(s);
        for (let n = 0; n < 60; n++) { if (q('.end')) break; if (q('#hok')) { q('#hok').click(); continue; } if (q('.ann')) { q('#ok').click(); continue; } const o = document.querySelectorAll('#sheet .opt'); if (!o.length) break; o[Math.floor(rnd() * o.length)].click(); } }, [round, k]);
      for (const t of ['map', 'ship', 'mats', 'market', 'log']) { await page.evaluate(t => { const b = document.querySelector(`#tabs button[data-t="${t}"]`); if (b) b.click(); }, t); if (t === 'mats') { const n = await page.evaluate(() => document.querySelectorAll('.chips.ideo button').length); for (let i = 0; i < n; i++) await page.evaluate(i => { const b = document.querySelectorAll('.chips.ideo button')[i]; if (b) b.click(); }, i); } }
    }
    const m = await page.evaluate(() => ({ miss: window.__miss, used: Object.keys(window.__used) })); for (const x of m.miss) missAll.add(x); for (const x of m.used) usedAll.add(x); await ctx.close();
  }
  await br.close(); bump('B6_claves_usadas', usedAll.size);
  chk('B6-la-interfaz-nunca-pide-una-imagen-inexistente', missAll.size === 0, [...missAll].slice(0, 6).join(', ')); chk('B6-sin-errores-JS', errs.length === 0, errs.slice(0, 2).join('|')); chk('B6-cobertura-de-claves-usadas', usedAll.size > 25, `${usedAll.size}`);
})().then(() => { console.log('cobertura', JSON.stringify(cnt)); console.log(`oracle88: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0); }).catch(e => { console.log('ERROR', e.stack); process.exit(2); });
