/* Interstellar — interfaz (iPhone 14 Pro, vertical). Pestañas Mapa/Nave/Mats/Mercado/Log, hoja de decisiones,
   avisos con OK, apilamiento al estilo Combat Commander, mesa compartida (hot-seat) y partidas guardadas por repetición. */
(function () {
'use strict';
const IS = window.IS; const A = window.ASSETS; const DATA = IS.DATA || window.INTERSTELLAR_DATA;
const $ = (s, r) => (r || document).querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const COL = { individuality: '#8a8a8a', freedom: '#c2185b', honor: '#e8e8e8', unity: '#f5c400', authority: '#b48ad0', equality: '#8fd4b8' };
const NM = id => IS.IDEOS.find(i => i.id === id).name;
const SHN = { engine: 'Motor', batteries: 'Baterías', jars: 'Jars', life: 'Soporte vital', wardens: 'Wardens' };
let endDone = false, viewer = null; let G = null, IT = null, REQ = null, L = null, tab = 'map', answers = [], opts0 = null, lastSeat = null, handoffOK = true, mapSel = null;
const img = (k, cls) => { const s = A[k]; return s ? `<img class="${cls || ''}" src="${s}" draggable="false">` : ''; };
const cardKey = c => c.id && c.id.startsWith('ISED') ? 'earth:' + c.id : 'card:' + c.id;
function cybImg(c) {
  if (!c) return '';
  if (c.posthuman) { const p = DATA.posthuman[0]; return A['placard:' + p.img] ? img('placard:' + p.img, 'pl') : ''; }
  const d = DATA.cyborgs.find(x => x.id === c.id); if (!d) return '';
  return img('placard:' + (c.age >= 5 ? d.old.img : d.young.img), 'pl');
}

// ---------- Estructura ----------
function buildShell() {
  document.body.innerHTML = '';
  const app = el('div'); app.id = 'app';
  app.innerHTML = `<div id="top"></div><div id="view"></div><div id="sheet" class="hide"></div><nav id="tabs"></nav><div id="modal" class="hide"></div>`;
  document.body.appendChild(app);
  const tabs = [['map', 'Mapa'], ['ship', 'Nave'], ['mats', 'Playmats'], ['market', 'Mercado'], ['log', 'Registro']];
  $('#tabs').innerHTML = tabs.map(([k, n]) => `<button data-t="${k}">${n}</button>`).join('');
  $('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; render(); } };
}
// ---------- Pantalla inicial ----------
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
// Validación de una partida guardada (puede estar dañada o ser de otra versión): devuelve {opts, answers} o null
function parseSave(txt) {
  try { const o = JSON.parse(txt); if (!o || typeof o !== 'object' || !o.opts || typeof o.opts !== 'object' || !Array.isArray(o.answers)) return null; const op = o.opts;
    if (!Number.isInteger(op.players) || op.players < 1 || op.players > 6 || !Array.isArray(op.ai) || !op.ai.every(x => Number.isInteger(x) && x >= 0 && x < op.players) || typeof op.seed !== 'number' || !isFinite(op.seed)) return null;
    if (o.answers.length > 200000 || !o.answers.every(x => Number.isInteger(x) && x >= 0)) return null; return { opts: op, answers: o.answers }; } catch (e) { return null; }
}
function setupScreen(msg) {
  document.body.innerHTML = '';
  const d = el('div', 'setup');
  let saved = store.get('interstellar_save'); if (saved && !parseSave(saved)) { store.del('interstellar_save'); saved = null; msg = msg || 'La partida guardada estaba dañada y se ha descartado.'; }
  const lr = new IS.Learner();
  d.innerHTML = `<div class="cover">${A['cover'] ? `<img class="coverart" decoding="async" src="${A['cover']}" draggable="false">` : ''}<div class="coverfade"></div><div class="covertxt"><h1>INTERSTELLAR</h1><p class="sub">Exodus — una misión a las estrellas</p></div></div>
  <label>Jugadores (1–6)<select id="np">${[1, 2, 3, 4, 5, 6].map(n => `<option ${n === 2 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <div id="seats"></div>
  <button id="go" class="big">Empezar partida</button>
  ${saved ? '<button id="cont" class="big alt">Continuar partida guardada</button>' : ''}
  <details class="adv"><summary>Opciones avanzadas</summary>
  <label>Semilla (opcional)<input id="seed" type="number" placeholder="aleatoria"></label>
  <div class="ai"><b>IA adaptativa</b><br>Partidas aprendidas: <span id="ng">${lr.games}</span> · rasgos: ${Object.keys(lr.w).length}<br>
  <button id="train">Entrenar IA (10 partidas de autojuego)</button> <button id="reset">Borrar aprendizaje</button><div id="tp"></div></div></details>
  <p class="warn">${msg ? msg + '<br>' : ''}${DATA && window.INTERSTELLAR_CHITS && window.INTERSTELLAR_CHITS.placeholder ? '⚠ Las fichas de planeta son PROVISIONALES (faltan sus datos reales).' : ''}</p>`;
  document.body.appendChild(d);
  const seats = () => { const n = +$('#np').value; $('#seats').innerHTML = Array.from({ length: n }, (_, i) => `<label>Asiento ${i + 1}<select data-s="${i}"><option value="h">Humano</option><option value="a" ${i > 0 ? 'selected' : ''}>IA</option></select></label>`).join(''); };
  $('#np').onchange = seats; seats();
  $('#go').onclick = () => { const n = +$('#np').value; const ai = []; document.querySelectorAll('#seats select').forEach(s => { if (s.value === 'a') ai.push(+s.dataset.s); }); const sd = $('#seed').value; startGame({ players: n, ai, seed: sd ? +sd : (Math.random() * 1e9) | 0 }, []); };
  if ($('#cont')) $('#cont').onclick = () => { const s = parseSave(saved); if (!s) { store.del('interstellar_save'); return setupScreen('La partida guardada estaba dañada y se ha descartado.'); } startGame(s.opts, s.answers); };
  $('#reset').onclick = () => { store.del('interstellar_ai_v1'); setupScreen(); };
  $('#train').onclick = () => {
    const learner = new IS.Learner({ eps: 0.1 }); let i = 0; const N = 10;
    const step = () => { if (i >= N) { $('#tp').textContent = 'Listo.'; $('#ng').textContent = learner.games; return; }
      const g = new IS.Game({ seed: (Math.random() * 1e9) | 0, players: 2, ai: [0, 1] }); g.maxDozyears = 60; IS.drive(g, learner); learner.finish(IS.rewardOf(g)); i++; $('#tp').textContent = `Autojuego ${i}/${N}…`; setTimeout(step, 20); };
    step();
  };
}

// ---------- Partida ----------
function startGame(opts, replay) {
  opts0 = opts; answers = []; endDone = false; viewer = null; lastSeat = null; G = new IS.Game({ seed: opts.seed, players: opts.players, ai: opts.ai, combined: opts.combined, forward: opts.forward }); G.maxDozyears = 200; L = new IS.Learner({ eps: 0.02 });
  IT = G.play(); buildShell(); L.traj = [];
  let r = IT.next(); let idx = 0;
  // Reproducción de una partida guardada (por índices de opción). Si no encaja con esta versión del motor se descarta con un aviso.
  try {
    while (!r.done && idx < replay.length) {
      const q = r.value; let ans;
      if (q.t === 'choose') { if (!q.options[replay[idx]]) throw new Error('respuesta guardada fuera de rango'); ans = q.options[replay[idx]].v; answers.push(replay[idx]); idx++; }
      r = IT.next(ans);
    }
  } catch (e) { store.del('interstellar_save'); return setupScreen('La partida guardada no es compatible con esta versión y se ha descartado.'); }
  pump(r);
}
function seatOf(q) { return IS.seatOfRequest(G, q); }
function isAI(seat) { return G.players[seat] && G.players[seat].ai; }
function save() { try { localStorage.setItem('interstellar_save', JSON.stringify({ opts: opts0, answers })); } catch (e) {} }
function pump(r) {
  let guard = 0;
  while (!r.done) {
    const q = r.value;
    if (q.t === 'choose') {
      const seat = seatOf(q);
      if (isAI(seat)) { const v = L.choose(G, q); const i = q.options.findIndex(o => o.v === v); answers.push(i); r = IT.next(v); continue; }
      REQ = q; save(); render(); return;
    } else {
      // anuncio: solo se muestra si hay algún humano que deba verlo
      const humans = G.players.filter(p => !p.ai);
      const mine = q.who != null ? !isAI(G.mats[q.who].controlledBy) : true;
      if (humans.length && mine && (!q.meta || !q.meta.private || !isAI(G.mats[q.meta.private].controlledBy))) { REQ = q; render(); return; }
      r = IT.next(); continue;
    }
    if (++guard > 1e6) break;
  }
  REQ = null;
  if (G.result || G.over) { render(); learnEnd(); }
}
function learnEnd() { if (endDone) return; endDone = true; try { L.finish(IS.rewardOf(G)); } catch (e) {} store.del('interstellar_save'); }
function answer(v, idx) {
  const q = REQ; REQ = null;
  if (q.t === 'choose') answers.push(idx);
  const r = IT.next(v); pump(r);
}

// ---------- Render ----------
function render() {
  if (!G) return;
  renderTop(); document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  renderSheet();
  const v = $('#view'); v.innerHTML = '';
  if (tab === 'map') renderMap(v); else if (tab === 'ship') renderShip(v); else if (tab === 'mats') renderMats(v); else if (tab === 'market') renderMarket(v); else renderLog(v);
}
function renderTop() {
  const s = G.ship; const FT = IS.FUEL_TRACK;
  $('#top').innerHTML = `<b>Dozyear ${G.dozyear}</b> · ${G.phase} · Cmdte: ${G.commander ? NM(G.commander) : '—'}<br><span>Vel ${s.speed} · Comb ${FT[s.fuel] || 'VACÍO'} · Carga ${s.charge} · Masa ${G.dryMass()}t · Alerta ${s.alert === 'red' ? 'roja' : 'amarilla'}</span>`;
}
// ----- Mapa -----
let view = { s: 0.2, x: 0, y: 0 }, mapImg = null, cvs = null, ctxm = null, mapInit = false;
function renderMap(v) {
  cvs = el('canvas', 'map'); v.appendChild(cvs); const w = v.clientWidth, h = v.clientHeight; cvs.width = w * 2; cvs.height = h * 2; cvs.style.width = w + 'px'; cvs.style.height = h + 'px'; ctxm = cvs.getContext('2d');
  if (!mapImg) { mapImg = new Image(); mapImg.onload = () => drawMap(); mapImg.src = A['board']; }
  if (!mapInit) { view.s = w / G.map.width; focusNode(G.ship.pos, w, h); mapInit = true; }
  bindMapGestures(cvs, w, h); drawMap();
}
function focusNode(n, w, h) { const nd = G.map.nodes[n]; view.s = Math.max(view.s, 0.12); view.x = w / 2 - nd.x * view.s * 1; view.y = h / 2 - nd.y * view.s * 1; }
function toScreen(x, y) { return [view.x + x * view.s, view.y + y * view.s]; }
function drawMap() {
  if (!ctxm || !mapImg || !mapImg.complete) return; const c = ctxm; c.setTransform(2, 0, 0, 2, 0, 0); const w = cvs.width / 2, h = cvs.height / 2;
  c.clearRect(0, 0, w, h); c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
  c.drawImage(mapImg, view.x, view.y, G.map.width * view.s, G.map.height * view.s);
  const nodes = G.map.nodes; const sh = G.ship;
  // Dustbugs, radios, wisps
  const mark = (n, col, txt) => { const [x, y] = toScreen(nodes[n].x, nodes[n].y); c.fillStyle = col; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.fillStyle = '#000'; c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.fillText(txt, x, y + 3.5); };
  for (const b of G.dustbugs) if (b.pos != null) mark(b.pos, '#ffa726', 'D');
  for (const r of G.radios) mark(r.pos, COL[r.ideo], 'R');
  for (const wsp of G.wisps) mark(wsp.pos, COL[wsp.ideo], 'W');
  for (const n in G.explored) { const [x, y] = toScreen(nodes[n].x, nodes[n].y); c.strokeStyle = '#4fc3f7'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 22 * Math.max(0.6, view.s * 6), 0, 7); c.stroke(); }
  for (const p of G.adamEve || []) { const [x, y] = toScreen(nodes[p.star].x, nodes[p.star].y); c.fillStyle = '#66bb6a'; c.fillText('⚑', x + 12, y - 12); }
  // nave
  const [sx, sy] = toScreen(nodes[sh.pos].x, nodes[sh.pos].y); c.save(); c.translate(sx, sy);
  if (sh.facing != null) { const f = nodes[sh.facing]; c.rotate(Math.atan2(f.y - nodes[sh.pos].y, f.x - nodes[sh.pos].x)); }
  c.fillStyle = '#fff'; c.strokeStyle = '#2196f3'; c.lineWidth = 3; c.beginPath(); c.moveTo(18, 0); c.lineTo(-12, 11); c.lineTo(-6, 0); c.lineTo(-12, -11); c.closePath(); c.fill(); c.stroke(); c.restore();
  // opciones con nodo
  if (REQ && REQ.t === 'choose') {
    const by = nodeOptions(REQ);
    for (const n in by) { const [x, y] = toScreen(nodes[n].x, nodes[n].y); c.strokeStyle = '#ffeb3b'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 20, 0, 7); c.stroke(); if (by[n].length > 1) { c.fillStyle = '#ffeb3b'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.fillText(by[n].length, x, y - 24); } }
  }
}
function nodeOptions(q) { const by = {}; q.options.forEach((o, i) => { if (o.node != null) (by[o.node] = by[o.node] || []).push(i); }); return by; }
function bindMapGestures(cv, w, h) {
  let pts = {}, last = null, moved = false;
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; moved = false; last = null; };
  cv.onpointermove = e => {
    if (!pts[e.pointerId]) return; const ids = Object.keys(pts); const old = pts[e.pointerId]; pts[e.pointerId] = [e.clientX, e.clientY];
    if (ids.length === 1) { view.x += e.clientX - old[0]; view.y += e.clientY - old[1]; if (Math.abs(e.clientX - old[0]) + Math.abs(e.clientY - old[1]) > 1) moved = true; }
    else if (ids.length === 2) { const o = ids.map(i => pts[i]); const d = Math.hypot(o[0][0] - o[1][0], o[0][1] - o[1][1]); if (last) { const k = d / last; const cx = (o[0][0] + o[1][0]) / 2 - cv.getBoundingClientRect().left, cy = (o[0][1] + o[1][1]) / 2 - cv.getBoundingClientRect().top; const ns = Math.max(0.08, Math.min(1.2, view.s * k)); view.x = cx - (cx - view.x) * ns / view.s; view.y = cy - (cy - view.y) * ns / view.s; view.s = ns; } last = d; moved = true; }
    drawMap();
  };
  cv.onpointerup = e => {
    const was = Object.keys(pts).length; delete pts[e.pointerId]; last = null;
    if (!moved && was === 1) { const r = cv.getBoundingClientRect(); tapMap(e.clientX - r.left, e.clientY - r.top); }
  };
  cv.onpointercancel = e => { delete pts[e.pointerId]; };
}
function tapMap(x, y) {
  if (REQ && REQ.t === 'choose') {
    const by = nodeOptions(REQ); let best = null, bd = 28;
    for (const n in by) { const [sx, sy] = toScreen(G.map.nodes[n].x, G.map.nodes[n].y); const d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = n; } }
    if (best != null) { const ids = by[best]; if (ids.length === 1) return answer(REQ.options[ids[0]].v, ids[0]); return stackPopup(ids); }
  }
  // información de un nodo
  let best = null, bd = 24; G.map.nodes.forEach(n => { if (n.type === 'space') return; const [sx, sy] = toScreen(n.x, n.y); const d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = n; } });
  if (best) nodeInfo(best);
}
function nodeInfo(n) {
  let t = `<h3>${n.name || ({ lic: 'LIC (nube de Oort local)', sunlens: 'Sunlens', amat: 'Chorro Amat', space: 'Espacio' })[n.type]}</h3>`;
  if (n.type === 'sunlens') t += `<p>Apunta a: ${G.map.sunlensName[n.id] || '?'}</p>`;
  const ex = G.explored[n.id]; if (ex) { t += '<p><b>Explorada</b></p>'; ex.slots.forEach((sl, i) => { const a = sl.air; if (a) t += `<p>Ficha de aire${ex.slots.length > 1 ? ' (ranura ' + (i + 1) + ')' : ''}: ${a.kind === 'none' ? 'Sin Goldilocks' : a.kind === 'living' ? 'Planeta vivo' : 'necesita ' + a.need.goo + ' Goo y ' + a.need.nug + ' Nuggets'}</p>`; });
    ex.slots.forEach((s, si) => { t += `<p>${s.worlds.map(w => w[1]).join(' / ')}: ${s.water.drops} gota(s)${s.water.icon ? ', icono ' + s.water.icon : ''}${s.water.glass ? ', 🔍' + s.water.glass : ''}</p>`; }); }
  else if (n.type === 'star') t += '<p>Sin explorar.</p>';
  modal(t + '<button class="big" onclick="IS_UI.close()">Cerrar</button>');
}
// ----- Nave -----
function renderShip(v) {
  const s = G.ship; let h = '<div class="pad">';
  h += `<div class="chips"><span>Financiación: ${s.funding === 'isotope' ? 'Isótopo' : 'Übermensch'}</span><span>Aprendizaje: ${G.learning === 'blueeye' ? 'ojo azul' : 'ojo rojo'}</span><span>Final: ${G.endgame === 'coop' ? 'cooperativo' : 'competitivo'}</span><span>Realidad: oculta</span></div>`;
  h += '<div class="chips">' + img('tok:learning_' + G.learning, 'tk') + img('tok:endgame_' + (G.endgame === 'coop' ? 'coop' : 'king'), 'tk') + '</div>';
  h += '<h3>Blueprints (popa → proa)</h3><div class="bps">';
  for (const bp of s.bps) {
    const cells = G.maintCells(bp).map(c => `<li>${c.name}${c.worker ? ': <b style="color:' + COL[c.worker] + '">' + NM(c.worker) + '</b>' : ''}</li>`).join('');
    h += `<div class="bp">${img('bp:' + bp.shape + (bp.fat ? ':fat' : ':skinny'), 'bpi')}<div><b>${SHN[bp.shape]}</b> ${bp.fat ? '(grueso)' : '(delgado)'} ${bp.goo ? '<span class="bad">GOO</span>' : ''}<ul>${cells}</ul></div></div>`;
  }
  h += '</div>';
  if (s.shields.length) h += '<h3>Escudos en proa</h3><div class="chips">' + s.shields.map(x => img('shield:' + { individuality: 'gray', freedom: 'red', honor: 'white', unity: 'yellow', authority: 'purple', equality: 'green' }[x.color], 'sh')).join('') + '</div>';
  h += `<p>Nuggets en proa: ${s.bow.length} · Nuggets en el Cosmos: ${G.cosmos.length}</p>`;
  h += `<p>Goo vivo: ${G.goos.map(g => SHN[g.shape]).join(', ') || 'ninguno'} · domesticado: ${IS.SHAPES.filter(x => G.goo[x].state === 'domesticated').map(x => SHN[x]).join(', ') || 'ninguno'}</p>`;
  h += `<p>Posición: ${G.map.nodes[s.pos].name || 'espacio ' + s.pos}${s.orbitStar != null ? ' (en órbita)' : ''}</p>`;
  if (G.adamEve && G.adamEve.length) h += '<h3>Colonias</h3>' + G.adamEve.map(p => `<p>${G.starName(p.star)}: ${p.cyb.map(i => G.cyborgs[i].name).join(', ')}</p>`).join('');
  h += '</div>'; v.innerHTML = h; bindZoom(v);
}
// ----- Playmats -----
let matSel = null;
function renderMats(v) {
  matSel = matSel || (G.commander || 'individuality');
  let h = '<div class="pad"><div class="chips ideo">' + IS.IDEO_IDS.map(i => `<button data-i="${i}" class="${i === matSel ? 'on' : ''}" style="border-color:${COL[i]}">${NM(i)}${G.mats[i].shadows.star ? ' ★' : ''}</button>`).join('') + '</div>';
  const m = G.mats[matSel]; const seat = m.controlledBy;
  h += `<p>Jugador ${seat + 1}${G.players[seat].ai ? ' (IA)' : ''} · Estrés: <b>${m.stress}</b> · Trabajador: ${(() => { const w = G.workerOf(matSel); return w.kind === 'cyborg' ? w.cyb.name : 'Avatar'; })()}${G.assign[matSel] ? ' → ' + asgText(G.assign[matSel]) : ''}</p>`;
  h += `<div class="mat">${img('mat:' + matSel, 'matimg')}<div class="slots">`;
  m.slots.forEach((s, i) => {
    let inner = '';
    if (s.busted) inner = '<div class="busted">DESTRUIDA' + (s.shield ? ' (Escudo)' : '') + '</div>';
    else if (s.cyb) inner = cybImg(s.cyb) + (s.cyb.newborn ? '<i>recién nacido</i>' : '') + `<small>${s.cyb.name}${s.cyb.posthuman ? '' : ' · edad ' + s.cyb.age}</small>`;
    else inner = s.wcs.map(w => img(cardKey(w), 'wc')).join('');
    h += `<div class="slot" data-s="${i}">${inner}</div>`;
  });
  h += '</div></div>';
  h += '<div class="chips">';
  for (const sh of IS.SHAPES) if (m.shadows.aug[sh]) h += `<span>${img('tok:shape_' + sh, 'tk')}Aum.</span>`;
  for (const sh of IS.SHAPES) if (m.shadows.goo[sh]) h += `<span>${img('tok:goo_' + sh, 'tk')}Goo</span>`;
  for (const k in G.medallions) if (G.medallions[k] === matSel) h += img('tok:med_' + k.replace(/^seedship_.*/, 'adam'), 'tk');
  h += `<span>Nuggets: ${m.shadows.nuggets.length}</span></div>`;
  const cs = G.ideoCyborgs(matSel).map(c => `<div class="cy">${cybImg(c)}<small>${c.name}<br>${c.loc === 'jar' ? 'en las Jars' : c.loc === 'dead' ? 'muerto' : c.loc === 'landed' ? 'aterrizado' : c.loc === 'slot' ? 'despierto' : c.loc}</small></div>`).join('');
  h += `<div class="cyrow">${cs}</div>`;
  const ed = G.earthData[matSel]; if (ed) h += `<p>Earth Data: ${ed.faceup ? ed.t : 'boca abajo' + (G.humanIdeos().indexOf(matSel) >= 0 && (G.players.filter(p => !p.ai).length <= 1 || G.mats[matSel].controlledBy === viewer) ? ' (' + ed.t + ')' : '')}</p>`;
  h += '</div>'; v.innerHTML = h; v.querySelectorAll('.ideo button').forEach(b => b.onclick = () => { matSel = b.dataset.i; render(); }); bindZoom(v);
}
function asgText(a) { return ({ market: 'Mercado', library: 'Bibliotecario', researched: 'Investigó', wc: 'Workcell', goo: 'Pelea de Goo ' + (a.shape || ''), maint: 'Mant. ' + (a.shape || '') + ' ' + (a.cell || ''), preg: 'Embarazo', stadium: 'Stadium' })[a.k] || a.k; }
// ----- Mercado -----
function renderMarket(v) {
  let h = '<div class="pad"><div class="mk">';
  for (const sh of IS.SHAPES) {
    h += `<div class="col"><b>${SHN[sh]}</b>`; (G.market[sh] || []).forEach((c, r) => { h += c ? img(cardKey(c), 'mc') : '<div class="gap"></div>'; h += `<small>estrés ${r}</small>`; }); h += `<small>mazo: ${(G.decks[sh] || []).length}</small></div>`;
  }
  h += '</div><h3>Earth Data revelados</h3><div class="chips">' + IS.IDEO_IDS.map(i => G.earthData[i]).filter(e => e && e.faceup).map(e => img('earth:' + e.id, 'mc')).join('') + '</div></div>';
  v.innerHTML = h; bindZoom(v);
}
function renderLog(v) { v.innerHTML = '<div class="pad log">' + G.log.slice(-250).reverse().map(e => `<p><i>D${e.dz} ${e.ph}</i> ${e.text}</p>`).join('') + '</div>'; }
function bindZoom(root) { root.querySelectorAll('img.mc,img.wc,img.pl,img.bpi,img.matimg').forEach(i => i.onclick = ev => { ev.stopPropagation(); modal(`<img class="zoom" src="${i.src}"><button class="big" onclick="IS_UI.close()">Cerrar</button>`); }); }
// ----- Modales y hoja de decisiones -----
function modal(h) { const m = $('#modal'); m.innerHTML = '<div class="box">' + h + '</div>'; m.classList.remove('hide'); makeDraggable(m.querySelector('.box')); }
// Ventanas arrastrables (dedo o ratón): se mueven con una transformación y se limitan a la pantalla; los botones siguen pulsables.
function makeDraggable(el) {
  if (!el) return; el.style.touchAction = 'none'; let st = null, ox = 0, oy = 0; el._dx = 0; el._dy = 0;
  el.addEventListener('pointerdown', e => { if (e.target.closest('button,input,select,a,img.zoom')) return; st = [e.clientX, e.clientY, el._dx, el._dy]; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!st) return; const r = el.getBoundingClientRect(); let dx = st[2] + e.clientX - st[0], dy = st[3] + e.clientY - st[1]; const bx = r.left - el._dx, by = r.top - el._dy; dx = Math.max(-bx, Math.min(innerWidth - r.width - bx, dx)); dy = Math.max(-by, Math.min(innerHeight - r.height - by, dy)); el._dx = dx; el._dy = dy; st = [e.clientX, e.clientY, dx, dy]; el.style.transform = `translate(${dx}px,${dy}px)`; });
  el.addEventListener('pointerup', () => { st = null; }); el.addEventListener('pointercancel', () => { st = null; });
}
function closeModal() { $('#modal').classList.add('hide'); $('#modal').innerHTML = ''; }
function stackPopup(ids) {
  let h = '<h3>Elige</h3><div class="stack">';
  ids.forEach(i => { const o = REQ.options[i]; h += `<div class="st">${o.card ? img(cardKey(o.card), 'mc') : ''}<span>${o.label}</span><button data-i="${i}">Elegir</button></div>`; });
  h += '</div><button class="x" onclick="IS_UI.close()">✕</button>'; modal(h);
  $('#modal').onclick = e => { const b = e.target.closest('button[data-i]'); if (b) { const i = +b.dataset.i; closeModal(); answer(REQ.options[i].v, i); } e.stopPropagation(); };
}
function renderSheet() {
  const sh = $('#sheet'); const q = REQ;
  if (G.result || G.over) { learnEnd(); sh.classList.remove('hide'); sh.innerHTML = `<div class="end"><h2>Fin de la partida</h2><p>${G.log.slice(-1)[0] ? G.log.slice(-1)[0].text : ''}</p><button class="big" onclick="IS_UI.menu()">Menú</button></div>`; return; }
  if (!q) { sh.classList.add('hide'); return; }
  const seat = q.t === 'announce' ? (q.who != null ? G.mats[q.who].controlledBy : G.commanderSeat()) : seatOf(q);
  // paso de mesa entre humanos
  const nh = G.players.filter(p => !p.ai).length;
  if (nh > 1 && lastSeat !== seat && !isAI(seat)) { viewer = null; sh.classList.remove('hide'); sh.innerHTML = `<div class="hand"><h2>Turno del jugador ${seat + 1}</h2><p>Pasa el dispositivo.</p><button class="big" id="hok">Listo</button></div>`; $('#hok').onclick = () => { lastSeat = seat; renderSheet(); }; return; }
  lastSeat = seat; viewer = seat; sh.classList.remove('hide'); sh.style.overflow = q.t === 'announce' ? 'visible' : '';
  if (q.t === 'announce') { const dice = q.meta && q.meta.dice ? '<div class="dice">' + q.meta.dice.map((x, i) => `<span class="die ${x.ok ? 'win' : ''}" style="animation-delay:${i * 120}ms" data-d="${x.d}"><b>${x.d}</b><small>${x.who}</small></span>`).join('') + '</div>' : ''; sh.innerHTML = `<div class="ann" data-drag><p>${q.text}</p>${dice}<button class="big" id="ok">OK</button></div>`; makeDraggable(sh.querySelector('.ann')); $('#ok').onclick = () => { REQ = null; pump(IT.next()); }; return; }
  const hasNode = q.options.some(o => o.node != null);
  const who = q.who ? NM(q.who) : 'Comandante';
  let h = `<div class="dec"><p class="pr"><b style="color:${q.who ? COL[q.who] : '#fff'}">${who}</b>: ${q.prompt}${hasNode ? ' <i>(también puedes tocar el mapa)</i>' : ''}</p><div class="opts">`;
  q.options.forEach((o, i) => { h += `<button class="opt" data-i="${i}">${o.card ? img(cardKey(o.card), 'mc') : ''}<span>${o.label}</span></button>`; });
  sh.innerHTML = h + '</div></div>';
  sh.querySelectorAll('.opt').forEach(b => b.onclick = () => { const i = +b.dataset.i; answer(q.options[i].v, i); });
  if (hasNode && tab !== 'map') { tab = 'map'; render(); }
}
window.IS_UI = { probe: () => ({ view: { x: view.x, y: view.y, s: view.s }, tab, req: REQ ? { t: REQ.t, kind: REQ.kind, n: REQ.options ? REQ.options.length : 0, options: REQ.options || null } : null }), close: closeModal, menu: () => { G = null; mapInit = false; mapImg = null; setupScreen(); } };
window.addEventListener('load', () => { setupScreen(); registerSW(); });
// Actualización automática (GitHub Pages): service worker versionado + aviso «Hay una versión nueva»
function registerSW() {
  try {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    const showBanner = reg => { if (document.getElementById('updbar')) return; const b = document.createElement('div'); b.id = 'updbar'; b.innerHTML = 'Hay una versión nueva <button id="updbtn">Actualizar</button>'; document.documentElement.appendChild(b); document.getElementById('updbtn').onclick = () => { if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING'); else location.reload(); }; };
    navigator.serviceWorker.register('sw.js').then(reg => {
      if (reg.waiting && navigator.serviceWorker.controller) showBanner(reg);
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) showBanner(reg); }); });
      setInterval(() => reg.update().catch(() => { }), 60000);
    }).catch(() => { });
    let rl = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (rl) return; rl = true; location.reload(); });
  } catch (e) { }
}
})();
