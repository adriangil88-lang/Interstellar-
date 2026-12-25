#!/usr/bin/env node
// Genera audit/indice_reglas.json a partir del PDF (extract_rules.py), la política y las etiquetas de los oráculos.
// Uso: node tools/build_indice.js [ruta.pdf]
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
const pdf = process.argv[2] || [process.env.REGLAMENTO_PDF, path.join(root, 'audit/reglamento.pdf'), '/home/claude/x0/INTERSTELLAR REGOLAMENTO ITA ridotto.pdf'].find(p => p && fs.existsSync(p));
if (!pdf) { console.error('Falta el PDF del reglamento'); process.exit(2); }
const tmp = '/tmp/idx_raw_build.json';
cp.execFileSync('python3', [path.join(root, 'tools/extract_rules.py'), pdf, tmp], { stdio: 'inherit' });
const raw = JSON.parse(fs.readFileSync(tmp, 'utf8'));
const pol = JSON.parse(fs.readFileSync(path.join(root, 'audit/indice_politica.json'), 'utf8'));
const man = fs.existsSync(path.join(root, 'audit/indice_manual.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'audit/indice_manual.json'), 'utf8')) : {};
// etiquetas de aserción de cada oráculo: id literal (o prefijo de plantilla) del primer argumento de chk(...)/W(...)
const labels = {};   // oraculo -> Set de «SECl»
const dir = path.join(root, 'audit');
for (const f of fs.readdirSync(dir).filter(f => /^oracle\d+\.js$/.test(f))) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8'); const set = new Set();
  const re = /\b(?:chk|W)\(\s*[`'"]([A-K]\d{1,2})([a-z])?(?![A-Za-z0-9])/g; let m;
  while ((m = re.exec(src))) set.add(m[1] + (m[2] || ''));
  const re2 = /\b(?:chk|W)\(\s*[`'"]([A-K]\d{1,2})([a-z])?-/g; while ((m = re2.exec(src))) set.add(m[1] + (m[2] || ''));
  // etiquetas de cabecera: «[B9d/B9e/H4a]» y «D2b:» dentro de comentarios `//` (cobertura declarada, más débil que una aserción)
  for (const line of src.split('\n').filter(l => /^\s*\/\//.test(l))) { const re3 = /(?<![A-Za-z0-9])([A-K]\d{1,2})([a-z])?(?![A-Za-z0-9])/g; while ((m = re3.exec(line))) set.add(m[1] + (m[2] || '')); }
  if (set.size) labels[f.replace('.js', '')] = [...set].sort();
}
const byKey = {};   // 'SEC' o 'SECl' -> [oraculos]
for (const [o, set] of Object.entries(labels)) for (const k of set) (byKey[k] = byKey[k] || []).push(o);
const pats = pol.no_normativa_patrones.map(p => new RegExp(p));
const out = raw.map(x => {
  const e = { h: x.h, s: x.sec, l: x.l || '', p: x.p, w: x.w };
  const nm = man[x.h];
  if (nm) { e.e = nm.e; if (nm.a) e.a = nm.a; if (nm.nota) e.nota = nm.nota; return e; }
  if (pol.no_normativa_secciones[x.sec] || pats.some(r => r.test(x.w))) { e.e = 'no_normativa'; e.nota = pol.no_normativa_secciones[x.sec] || 'ejemplo/nota'; return e; }
  const own = x.l && byKey[x.sec + x.l] ? byKey[x.sec + x.l].map(o => o + '#' + x.sec + x.l) : [];
  const sec = byKey[x.sec] ? byKey[x.sec].map(o => o + '#' + x.sec) : [];
  const a = own.length ? own : sec;
  if (a.length) { e.e = 'cubierta'; e.a = a.slice(0, 6); } else e.e = 'hueco';
  return e;
});
fs.writeFileSync(path.join(root, 'audit/indice_reglas.json'), JSON.stringify({ version: 1, fuente: 'INTERSTELLAR REGOLAMENTO ITA ridotto.pdf', n: out.length, frases: out }));
const c = {}; for (const e of out) c[e.e] = (c[e.e] || 0) + 1; console.log(JSON.stringify(c));
