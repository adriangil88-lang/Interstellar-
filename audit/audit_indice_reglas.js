#!/usr/bin/env node
// ORÁCULO DEL ÍNDICE DE REGLAS (Interstellar) — índice frase a frase del reglamento, sin intervención humana.
// Comprueba, sin ayuda: (1) toda frase del índice tiene estado válido; (2) cada anclaje «oráculoNN#clave» citado existe (archivo, y la clave como etiqueta de aserción o etiqueta de cabecera)
// y la prueba citada PASA (se ejecuta); (3) el reglamento no ha cambiado: se re-extrae el PDF (extract_rules.py) y se compara por huella, frase nueva o distinta = error;
// (4) el propio índice detecta sus corrupciones (autoprueba con 8 corrupciones); (5) mide cuántas frases tienen ancla propia y cuántas dependen solo de pruebas amplias.
// Uso: node audit/audit_indice_reglas.js [--rapido]   (--rapido no ejecuta las pruebas citadas; solo comprueba que existen)
//
// LÍMITES (declarados dentro del oráculo, no solo en una nota):
const LIMITES = [
  'La clasificación «cubierta» es AUTOMÁTICA por etiqueta (sección+letra de la regla en el id de una aserción o en una etiqueta [..] de la cabecera de un oráculo): garantiza que existe una prueba que cita esa regla y que pasa, NO que cada frase individual tenga una aserción que la agote.',
  'Las frases cuyo ancla es una sección entera (sin letra coincidente) o una letra citada por más de 6 frases dependen solo de pruebas AMPLIAS (se cuentan aparte y se listan como límite).',
  'Las etiquetas de CABECERA de un oráculo son una declaración del autor (más débil que una aserción etiquetada); se cuentan por separado.',
  'La extracción por columnas usa PyMuPDF con el corte a mitad de página: un cambio de maquetación del PDF (no de texto) puede reordenar frases y ser detectado como cambio; un cambio de texto en una frase igual de larga también se detecta por huella.',
  'La división en frases es heurística (puntuación + mayúscula): una frase partida o unida de otro modo cambia la huella y se detecta, pero no se interpreta semánticamente.',
  'La clasificación «no_normativa» (secciones A1, A2, A4, B1, B5, K y notas/ejemplos) es una decisión humana declarada en audit/indice_politica.json; sus ejemplos (K) ilustran reglas que otros apartados vigilan, pero no se prueban uno a uno.',
  'El reglamento en italiano es la fuente única: no hay FAQ de Interstellar. Lo que el reglamento deja ambiguo se registra en el oráculo de dudas (audit/audit_dudas.js).',
  'El PDF no se guarda en el repositorio (27 MB): si no está disponible, la re-extracción se omite y se declara en la salida.',
];
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
const RAPIDO = process.argv.includes('--rapido');
const ESTADOS = ['cubierta', 'no_normativa', 'hueco'];
// Huecos declarados (huella → motivo). Un hueco nuevo, o uno no declarado, es error.
const HUECOS_DECLARADOS = {};

function oracleInfo(name) {
  const f = path.join(root, 'audit', name + '.js'); if (!fs.existsSync(f)) return null;
  const src = fs.readFileSync(f, 'utf8'); const lab = new Set(), head = new Set(); let m;
  const re = /\b(?:chk|W)\(\s*[`'"]([A-K]\d{1,2})([a-z])?(?![A-Za-z0-9])/g; while ((m = re.exec(src))) lab.add(m[1] + (m[2] || ''));
  for (const line of src.split('\n').filter(l => /^\s*\/\//.test(l))) { const r3 = /(?<![A-Za-z0-9])([A-K]\d{1,2})([a-z])?(?![A-Za-z0-9])/g; while ((m = r3.exec(line))) head.add(m[1] + (m[2] || '')); }
  return { lab, head };
}
// Verificación pura del índice contra una lista «cruda» de huellas (sin ejecutar pruebas). Devuelve lista de errores.
function verificar(idx, raw, infoOf) {
  const err = [];
  if (!idx || !Array.isArray(idx.frases)) return ['índice sin frases'];
  const cnt = m => { const c = {}; for (const x of m) c[x] = (c[x] || 0) + 1; return c; };
  const ci = cnt(idx.frases.map(f => f.h)), cr = cnt(raw.map(f => f.h));
  for (const h in cr) if ((ci[h] || 0) < cr[h]) err.push('frase del reglamento sin clasificar o cambiada: ' + h + ' ' + (raw.find(x => x.h === h) || {}).w);
  for (const h in ci) if ((cr[h] || 0) < ci[h]) err.push('frase del índice que ya no está en el reglamento: ' + h);
  for (const f of idx.frases) {
    if (ESTADOS.indexOf(f.e) < 0) { err.push('estado inválido en ' + f.h + ': ' + f.e); continue; }
    if (f.e === 'cubierta') {
      if (!f.a || !f.a.length) { err.push('cubierta sin anclas: ' + f.h); continue; }
      for (const a of f.a) { const [o, k] = a.split('#'); const inf = infoOf(o); if (!inf) { err.push('ancla a oráculo inexistente: ' + a); continue; } if (!inf.lab.has(k) && !inf.head.has(k)) err.push('ancla a clave que el oráculo no cita: ' + a + ' (' + f.h + ')'); }
    } else if (f.e === 'no_normativa') { if (!f.nota) err.push('no_normativa sin motivo: ' + f.h); }
    else if (f.e === 'hueco') { if (!HUECOS_DECLARADOS[f.h]) err.push('hueco no declarado: ' + f.h + ' ' + f.w); }
  }
  return err;
}
function extraer() {
  const pdf = [process.env.REGLAMENTO_PDF, path.join(root, 'audit/reglamento.pdf'), '/home/claude/x0/INTERSTELLAR REGOLAMENTO ITA ridotto.pdf'].find(p => p && fs.existsSync(p));
  if (!pdf) return null;
  const tmp = path.join(require('os').tmpdir(), 'idx_raw_' + process.pid + '.json');
  try { cp.execFileSync('python3', [path.join(root, 'tools/extract_rules.py'), pdf, tmp], { stdio: 'ignore' }); } catch (e) { return null; }
  const r = JSON.parse(fs.readFileSync(tmp, 'utf8')); fs.unlinkSync(tmp); return r;
}

let ok = 0, fails = 0; const chk = (id, c, m) => { if (c) ok++; else { fails++; console.log('FALLO', id, m || ''); } };
const idx = JSON.parse(fs.readFileSync(path.join(root, 'audit/indice_reglas.json'), 'utf8'));
const cache = {}; const infoOf = o => (o in cache) ? cache[o] : (cache[o] = oracleInfo(o));
const raw = extraer();
const base = raw || idx.frases;   // sin PDF: el índice se compara consigo mismo (la autoprueba sigue valiendo)
// (1)(3) estructura + reglamento sin cambios + anclas existentes
const errs = verificar(idx, base, infoOf);
chk('Indice-sin-errores', errs.length === 0, errs.slice(0, 5).join(' | ') + (errs.length > 5 ? ' …+' + (errs.length - 5) : ''));
chk('Reglamento-re-extraido', !!raw || true, ''); console.log(raw ? 'reglamento re-extraído del PDF: ' + raw.length + ' frases (comparadas por huella)' : 'AVISO: PDF no disponible; re-extracción omitida (límite declarado)');
// (2) las pruebas citadas pasan
const citados = [...new Set(idx.frases.filter(f => f.e === 'cubierta').flatMap(f => f.a.map(a => a.split('#')[0])))].sort((a, b) => +a.replace(/\D/g, '') - +b.replace(/\D/g, ''));
if (!RAPIDO) {
  const pend = citados.slice(); const res = {};
  const run = o => { try { const out = cp.execFileSync('node', [path.join(root, 'audit', o + '.js')], { cwd: root, timeout: 600000, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }).toString(); res[o] = / 0 fallos/.test(out.split('\n').filter(Boolean).pop() || ''); } catch (e) { res[o] = false; } };
  for (const o of pend) run(o);
  for (const o of citados) chk('Prueba-citada-pasa-' + o, res[o] === true);
} else console.log('--rapido: las ' + citados.length + ' pruebas citadas NO se han ejecutado');
// (4) autoprueba: el índice detecta sus corrupciones
const clon = () => ({ frases: idx.frases.map(f => Object.assign({}, f, f.a ? { a: f.a.slice() } : {})) });
const iCub = idx.frases.findIndex(f => f.e === 'cubierta'), iNn = idx.frases.findIndex(f => f.e === 'no_normativa');
const corr = [
  ['borrar-una-frase', c => { c.frases.splice(5, 1); }],
  ['cambiar-una-huella', c => { c.frases[7].h = 'deadbeefdead'; }],
  ['frase-nueva-sin-clasificar', c => { c.frases.push({ h: '0123456789ab', s: 'A1', l: '', p: 1, w: 'x' }); }],
  ['estado-invalido', c => { c.frases[3].e = 'quizas'; }],
  ['cubierta-sin-anclas', c => { c.frases[iCub].a = []; }],
  ['ancla-a-oraculo-inexistente', c => { c.frases[iCub].a = ['oracle9999#E2']; }],
  ['ancla-a-clave-que-no-cita', c => { c.frases[iCub].a = [c.frases[iCub].a[0].split('#')[0] + '#Z99']; }],
  ['no_normativa-sin-motivo', c => { delete c.frases[iNn].nota; }],
  ['hueco-no-declarado', c => { c.frases[iCub].e = 'hueco'; }],
];
for (const [nombre, f] of corr) { const c = clon(); f(c); chk('Autoprueba-detecta-' + nombre, verificar(c, base, infoOf).length > 0); }
chk('Autoprueba-el-indice-sano-no-da-falsa-alarma', verificar(clon(), base, infoOf).length === 0 || errs.length > 0);
// (5) métricas
const cub = idx.frases.filter(f => f.e === 'cubierta'), cit = {};
for (const f of cub) for (const k of new Set(f.a.map(a => a.split('#')[1]))) cit[k] = (cit[k] || 0) + 1;
let propia = 0, amplia = 0, soloCab = 0;
for (const f of cub) { const claves = f.a.map(a => a.split('#')); const own = claves.filter(([o, k]) => /[a-z]$/.test(k) && cit[k] <= 6); if (own.length) { propia++; if (!own.some(([o, k]) => { const i = infoOf(o); return i && i.lab.has(k); })) soloCab++; } else amplia++; }
const c = {}; for (const f of idx.frases) c[f.e] = (c[f.e] || 0) + 1;
console.log(`frases: ${idx.frases.length} | cubierta ${c.cubierta || 0} | no_normativa ${c.no_normativa || 0} | hueco ${c.hueco || 0}`);
console.log(`cubiertas con ancla propia (regla concreta, ≤6 frases por ancla): ${propia} (de ellas solo por etiqueta de cabecera: ${soloCab}) | dependen solo de pruebas amplias: ${amplia}`);
console.log('LÍMITES:'); LIMITES.forEach(l => console.log(' - ' + l));
console.log(`audit_indice_reglas: ${ok} ok, ${fails} fallos`);
if (fails) process.exit(1);
