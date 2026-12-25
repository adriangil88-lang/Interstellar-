#!/usr/bin/env node
// PARTIDAS REALES (Interstellar): reproduce registros aportados por el usuario (mesa o Tabletop Simulator) y los compara con el motor.
// Formato esperado: audit/partidas/*.json con {nombre, semilla?, pasos:[{evento, esperado}]} (a definir con el usuario al recibir el primer registro).
// ESTADO: el usuario NO ha aportado ningún registro de partida real de Interstellar; este oráculo NO inventa ninguno.
// LÍMITE (declarado dentro del oráculo): la exactitud frente a partidas reales de mesa NO está verificada; solo frente al reglamento (índice, modelo, oráculos 47–131).
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'partidas');
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')) : [];
if (!files.length) { console.log('Partidas reales: NINGUNA aportada por el usuario. No se ha reproducido ninguna partida real (límite declarado, nada inventado).'); console.log('audit_partidas_reales: 0 ok, 0 fallos (sin registros)'); process.exit(0); }
console.log('Se encontraron ' + files.length + ' registro(s), pero este reproductor aún no tiene formato definido: ' + files.join(', ')); console.log('audit_partidas_reales: 0 ok, 1 fallos'); process.exit(1);
