# Auditoría con oráculo — Interstellar

(El espacio de trabajo se reinició el 23-12-2026 y se perdieron los oráculos 2–46 y sus correcciones, que sólo estaban en commits locales. Este archivo se reabre con el oráculo 47 sobre la base de GitHub del 10-12; los hallazgos antiguos que se recuerdan se han vuelto a aplicar.)

## Oráculo 47 — exploración, terminación, estancamiento y ranuras destruidas
- **Fallo real 1 (B11/I1):** el motor revelaba una sola ficha de aire por sistema; cada Goldilocks lleva la suya (amarilla/roja por su color, de izquierda a derecha; 61 Cygni A/B tiene dos). `exploreStar` guarda `rec.slots[i].air`; `airOf`/`worldInfo` la usan; la UI la muestra por ranura.
- **Fallo real 2 (E4d):** `bustSlot` mataba al Trabajador con un estado de seguimiento (mat/slot) caduco → excepción en `killCyborg` (reproducida en partidas de 6 jugadores). Ahora fija mat/slot de la ranura.
- **Fallo real 3 (terminación):** 31 de 300 partidas IA-vs-IA no terminaban nunca (nave fantasma sin baterías ni Despiertos, Workcells rotando). Salvaguarda del motor, NO regla del libro: `stalemate` tras 12 Dozyears con estado idéntico y nadie Despierto, o 40 con nave/tripulación sin cambios; fracaso sin puntuación.
- Comprueba con modelo propio: datos (≤9 amarillas, ≤8 rojas, 61 Cygni = 2), consumo exacto de los montones (9/8/23), orden de revelado, no repetir exploración, `worldInfo` con la ficha de su ranura, B-ranura destruida, terminación, opciones válidas, asiento válido, estancamiento.
- Mutación 9/10 con N=40 (los 2 supervivientes de estancamiento son equivalentes: con un Despierto el estado cambia siempre).
- **Límites declarados (dentro del oráculo no verificables aún):** los oráculos 2–46 perdidos (setup completo, determinismo/guardados, contrato motor↔UI, efectos de cartas, exploración I2, etc.) y los arreglos F1b/D2b/F1d/asiento isobanker/Project Forward del motor posterior al 10-12 no están en esta copia.
