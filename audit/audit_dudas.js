#!/usr/bin/env node
// ORÁCULO DE DUDAS DE INTERPRETACIÓN (Interstellar) — cada ambigüedad o contradicción del reglamento que se resolvió por la filosofía de diseño
// (o por la regla principal frente a un ejemplo), con la prueba que fija la decisión y la pregunta concreta para una persona.
// Comprueba: cada duda tiene lectura adoptada y pregunta; cada prueba citada («oráculoNN#clave») existe, cita la regla y PASA; y su autoprueba detecta 4 corrupciones.
// Uso: node audit/audit_dudas.js [--rapido]
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..'); const RAPIDO = process.argv.includes('--rapido');
const DUDAS = [
  { id: 'D01', regla: 'B7a vs B1/B2/glosario', texto: 'B7a dice que las cartas de Earth Data son «5» (B2g); B1, B2 y el glosario dicen 6 (una por Ideología).', adoptada: 'Se usan 6 (una por Ideología, boca abajo).', pregunta: '¿Son 5 o 6 las cartas de Earth Data? (con 6 Ideologías, 5 dejaría una sin carta)', prueba: ['oracle131#B7a'] },
  { id: 'D02', regla: 'E2a/E2b vs carta de Guardianes p.16', texto: 'La carta de Guardianes magro dibujada en p.16 dice «Prospecting: Batteries minus 1» y «Dustbug: Batteries minus 2»; el texto de E2a/E2b dice 0 pasos (magro) y 1 paso.', adoptada: 'Manda el TEXTO de la regla (E2a/E2b): 0 y 1 paso.', pregunta: '¿Manda el texto de E2a/E2b o la carta dibujada de p.16?', prueba: ['oracle55#E2a', 'oracle55#E2b'] },
  { id: 'D03', regla: 'D6a (Pachamama, Edad 7)', texto: 'El libro nombra en un ejemplo caras 1–3 para Edad ajustada 7; la carta de Pachamama da 1–4.', adoptada: 'D6a: mandan las caras dibujadas para la Edad (la carta).', pregunta: 'En Edad ajustada 7 con Pachamama, ¿sobrevive con 1–3 o con 1–4?', prueba: ['oracle100#D6a'] },
  { id: 'D04', regla: 'Recuadro de la Ignición con MHD', texto: 'El recuadro lateral de la Ignición contradice el orden de la regla principal de E2 con el motor MHD.', adoptada: 'Manda la regla principal (E2g/E2i).', pregunta: '¿El recuadro lateral o la regla principal fija el orden Ignición/MHD?', prueba: ['oracle55#E2g'] },
  { id: 'D05', regla: 'Ejemplo de E2 con baterías a 1', texto: 'El ejemplo suma 7 pasos con las baterías a 1 pero la carga solo permite 5.', adoptada: 'No se sigue el ejemplo; manda H2a/E2.', pregunta: '¿Es un error del ejemplo (carga a 1 imposible) o hay una regla que lo permite?', prueba: ['oracle52#E2a'] },
  { id: 'D06', regla: 'D5j / glosario «Peep» en Amat', texto: 'El glosario define la Sbirciata como MIRAR («permite mirar») una Pepita sin voltear; D5j no dice si se elige o es al azar.', adoptada: 'Elige el jugador (la libertad de elección es del jugador).', pregunta: '¿La Pepita que se sbircia en Amat la elige quien mira o es al azar?', prueba: ['oracle117#D5j'] },
  { id: 'D07', regla: 'I3a «ogni Ideologia ha almeno 1 Melma addomesticata»', texto: 'Con 6 Ideologías y solo 5 formas de Melma la lectura estricta (una por Ideología) es imposible.', adoptada: 'Basta ≥1 Melma domesticada a bordo.', pregunta: '¿Se exige 1 Melma domesticada por Ideología (imposible) o basta una en la nave?', prueba: ['oracle106#I3a'] },
  { id: 'D08', regla: 'E6c empate con un Posthumano existente', texto: 'El reglamento no dice qué lado aplica en un empate X/O con un Posthumano existente.', adoptada: 'El motor aplica «O» (empate no favorece a X).', pregunta: 'En un empate con un Posthumano ya existente, ¿gana X, O o se repite?', prueba: ['oracle99#E6c'] },
  { id: 'D09', regla: 'D7c Beatitudine', texto: 'Quién decide entre cónyuges si la Beatitudine se aplica no queda claro.', adoptada: 'Se pregunta a AMBOS cónyuges; si coinciden, ese pierde 1 Estrés; si discrepan, divorcio (F4c) o 1 Estrés cada uno.', pregunta: '¿Deciden los dos cónyuges o solo el primero?', prueba: ['oracle59#D7c'] },
  { id: 'D10', regla: 'B12 cabecera vs B12g/J3c', texto: 'La cabecera de B12 dice que Inseminación y «Experiencia» valen 6 PV; B12g y J3c dicen 4.', adoptada: 'Se usan 4 PV.', pregunta: '¿Valen 4 o 6 PV la Inseminación y la Experiencia?', prueba: ['oracle71#J3c'] },
  { id: 'D11', regla: 'H3c/D3 resumen vs tabla', texto: 'El resumen de D3 («los Potenciamientos no ayudan en un Tiro Melma», «el 6 del Cyborg lo mata la Melma») contradice a H3c y a la tabla.', adoptada: 'Se sigue el detalle (H3c y la tabla).', pregunta: '¿Valen los Potenciamientos en un Tiro Melma?', prueba: ['oracle64#H3'] },
  { id: 'D12', regla: 'C8h combustible inicial combinado', texto: 'Los «tanques» 220/130/80 del texto no coinciden con los pasos de la pista (6/17/35/65/112/190).', adoptada: 'Se redondea hacia abajo al paso de la pista.', pregunta: '¿Se redondea hacia abajo al paso de la pista o hacia el más cercano?', prueba: ['oracle122#C8h'] },
  { id: 'D13', regla: 'J1/I (fichas de planeta)', texto: 'El texto habla de 28+28 planetas pero el mapa impreso tiene 17+17; las fichas de agua de Phoenix no están en el material.', adoptada: 'Fichas PROVISIONALES con coherencia numérica con el mapa (marcado en la partida).', pregunta: 'Imagen de las fichas de planeta y de las 3 fichas de agua de Phoenix.', prueba: ['oracle115#I1'] },
];
function infoOf(name) { const f = path.join(root, 'audit', name + '.js'); if (!fs.existsSync(f)) return null; const src = fs.readFileSync(f, 'utf8'); const lab = new Set(), head = new Set(); let m;
  const re = /\b(?:chk|W)\(\s*[`'"]([A-K]\d{1,2})([a-z])?(?![A-Za-z0-9])/g; while ((m = re.exec(src))) lab.add(m[1] + (m[2] || ''));
  for (const l of src.split('\n').filter(x => /^\s*\/\//.test(x))) { const r = /(?<![A-Za-z0-9])([A-K]\d{1,2})([a-z])?(?![A-Za-z0-9])/g; while ((m = r.exec(l))) head.add(m[1] + (m[2] || '')); }
  return { lab, head }; }
function verificar(ds) { const e = []; const ids = new Set();
  for (const d of ds) { if (ids.has(d.id)) e.push('id repetido ' + d.id); ids.add(d.id);
    for (const k of ['regla', 'texto', 'adoptada', 'pregunta']) if (!d[k] || String(d[k]).length < 8) e.push(d.id + ' sin ' + k);
    if (!d.prueba || !d.prueba.length) e.push(d.id + ' sin prueba');
    for (const a of d.prueba || []) { const [o, k] = a.split('#'); const i = infoOf(o); if (!i) { e.push(d.id + ' prueba inexistente ' + a); continue; } if (!i.lab.has(k) && !i.head.has(k)) e.push(d.id + ' la prueba no cita ' + k + ' (' + a + ')'); } }
  return e; }
let ok = 0, fails = 0; const chk = (id, c, m) => { if (c) ok++; else { fails++; console.log('FALLO', id, m || ''); } };
const errs = verificar(DUDAS); chk('Dudas-bien-formadas-y-pruebas-citan-su-regla', errs.length === 0, errs.join(' | '));
const orac = [...new Set(DUDAS.flatMap(d => d.prueba.map(a => a.split('#')[0])))];
if (!RAPIDO) for (const o of orac) { let pass = false; try { const out = cp.execFileSync('node', [path.join(root, 'audit', o + '.js')], { cwd: root, timeout: 600000, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }).toString(); pass = / 0 fallos/.test(out.split('\n').filter(Boolean).pop() || ''); } catch (e) { } chk('Prueba-de-duda-pasa-' + o, pass); }
else console.log('--rapido: pruebas no ejecutadas');
const clon = () => JSON.parse(JSON.stringify(DUDAS));
for (const [n, f] of [['sin-pregunta', d => { d[2].pregunta = ''; }], ['prueba-inexistente', d => { d[1].prueba = ['oracle9999#E2a']; }], ['prueba-que-no-cita-la-regla', d => { d[0].prueba = ['oracle131#Z99']; }], ['id-repetido', d => { d[4].id = d[3].id; }]]) { const d = clon(); f(d); chk('Autoprueba-detecta-' + n, verificar(d).length > 0); }
console.log(`\nDUDAS RESUELTAS POR LA FILOSOFÍA DE DISEÑO (${DUDAS.length}) — PREGUNTAS PARA UNA PERSONA:`); for (const d of DUDAS) console.log(` ${d.id} [${d.regla}] ${d.pregunta}\n     adoptado: ${d.adoptada}`);
console.log('\nLÍMITES: las dudas son las detectadas en las auditorías (oráculos 47–131); puede haber ambigüedades no detectadas. Las pruebas fijan la lectura adoptada (no prueban que sea la correcta). Las preguntas esperan respuesta humana.');
console.log(`audit_dudas: ${ok} ok, ${fails} fallos`); if (fails) process.exit(1);
