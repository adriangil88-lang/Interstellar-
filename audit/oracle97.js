// ORÁCULO 97 de Interstellar — SBIRCIATA / PEEP (glosario «Peep», D5j «Antimateria», I2c, I6a) y secreto de las Pepitas.
// Texto del libro (única fuente del modelo):
//  · Glosario Peep: «permite mirar PRIVADAMENTE el lado de una Pepita sin voltear, que debe estar en la proa o en OTRA plancia. Una Pepita sigue sin voltear tras una sbirciata. Se activa entrando en los
//    espacios Amat del mapa (el Comandante puede sbirciar), o revelando una ficha de Planeta con el icono de lupa cuando el planeta EXISTE según la regla de coppia (I6a). Si un Ultraligero revela la ficha,
//    el propietario del Ultraligero la efectúa».  · D5j: «una única Pepita sin voltear se revela privadamente al Comandante; debe estar fuera del Cosmo y no ser del Comandante».
//  · I2c: la ficha con lupa que no existe por la regla de coppia NO da Sbirciata. Ejemplo [K7e]: sin Pepitas sin voltear fuera del Cosmo no hay nada que sbirciar. La Sbirciata se da aunque no se otorgue la Medalla Detective.
//  · Ejemplo Quantum Computing: «sbirciar UNA de las dos Pepitas de proa» ⇒ elige el jugador.
// Se verifica: candidatas (proa + otras planchas, nunca Cosmo, propia plancia ni volteadas); 0 candidatas ⇒ aviso sin pregunta; 1 ⇒ sin pregunta; varias ⇒ pregunta 'peek' al que sbircia con EXACTAMENTE esas opciones;
// el valor sale solo en un aviso PRIVADO para él (ningún aviso público lo contiene); la Pepita no se voltea; Amat ⇒ Comandante; ficha con lupa válida ⇒ una Sbirciata por ficha para quien explora (Ultraligero ⇒ su dueño,
// ISB02 ⇒ el Ingeniero Jefe, si no el Comandante); ficha con lupa que no existe por la regla de coppia o sin lupa ⇒ ninguna.
// LÍMITES: (1) qué Pepita ve un jugador solo se verifica a través de los eventos (la UI muestra el aviso privado, oráculo 89); (2) que la IA use lo visto en sus decisiones no se modela; (3) dados sustituidos no aplican.
// Uso: node audit/oracle97.js
const IS = require('../engine/ai.js');
let ok = 0, fails = 0; const seenF = {}; const cnt = {}; const bump = (k, n) => { cnt[k] = (cnt[k] || 0) + (n == null ? 1 : n); };
const chk = (id, c, m) => { if (c) ok++; else { fails++; seenF[id] = (seenF[id] || 0) + 1; if (seenF[id] <= 3) console.log('FALLO', id, m || ''); } };
const mk = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const IDS = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
const SHAPES = ['engine', 'batteries', 'jars', 'life', 'wardens'];
function atGame(seed, np, fn) { const g = new IS.Game({ seed, players: np, ai: [0, 1, 2, 3, 4, 5].slice(0, np) }); g.maxDozyears = 80; const L = new IS.Learner({ storage: { get: () => null, set: () => {} }, eps: 0.2, rand: mk(seed) }); const it = g.play(); let r = {}, q = 0;
  while (!(g.dozyear >= 2 && !g.over && g.phase === 'D1') && q++ < 30000) { const v = r.value; r = it.next(v && v.t === 'choose' ? L.choose(g, v) : undefined); if (r.done) return null; } return fn(g); }
const drain = (gen, ch) => { let r = gen.next(), n = 0; const ev = []; while (!r.done) { if (++n > 3000) throw new Error('bucle'); const q = r.value; ev.push(q); let ans; if (q && q.t === 'choose') ans = ch ? ch(q) : q.options[0].v; r = gen.next(ans); } return ev; };
const noYes = q => q.options.length === 2 && q.options.every(o => typeof o.v === 'boolean') ? false : q.options[0].v;
const freeSlot = (g, id, avoidCyb) => { const m = g.mats[id]; let s = m.slots.find(s => !s.busted && !s.cyb && s.wcs.length < 2); if (!s) { s = m.slots[0]; s.busted = false; s.cyb = null; s.wcs = []; } return s; };
const find = (g, shape) => g.ship.bps.find(b => b.shape === shape);

const seeds = [2, 3, 6, 2, 3, 6];
for (let t = 0; t < 6; t++) { const seed = 14000 + t * 43, np = seeds[t];
  const done = atGame(seed, np, g => {
    const W = (id, c, m) => chk(id, c, `seed=${seed} n=${np} ${m || ''}`);
    const setNug = (bow, mats) => { g.ship.bow.length = 0; for (const id of IDS) g.mats[id].shadows.nuggets.length = 0; let u = 7000; for (const v of bow) g.ship.bow.push({ uid: u++, val: v[0], flipped: !!v[1] }); for (const [id, arr] of Object.entries(mats)) for (const v of arr) g.mats[id].shadows.nuggets.push({ uid: u++, val: v[0], flipped: !!v[1] }); };
    const run = (gen, who, pick) => { const asked = []; const ev = drain(gen, q => { asked.push(q); return pick ? pick(q) : q.options[0].v; }); return { ev, asked }; };
    const priv = ev => ev.filter(e => e.t === 'announce' && e.meta && e.meta.private).map(e => Object.assign({ private: e.meta.private }, e));
    // ===== candidatas =====
    setNug([['X'], ['O', true]], { honor: [['X']], freedom: [['O']], unity: [['X', true]] });
    { const c = g.peekableNuggets('honor').map(x => x.n.uid).sort(); const exp = [7000, 7003].sort(); W('Peep-candidatas-de-honor:-proa-sin-voltear-y-plancha-ajena-sin-voltear', JSON.stringify(c) === JSON.stringify(exp), JSON.stringify(c));
      W('Peep-nunca-la-propia-plancha', g.peekableNuggets('honor').every(x => x.where !== 'plancha de ' + 'Honor') && !g.peekableNuggets('freedom').some(x => x.n.uid === 7003), '');
      W('Peep-nunca-una-volteada', g.peekableNuggets('authority').every(x => !x.n.flipped), ''); }
    // ===== 0 / 1 / varias candidatas =====
    setNug([], {}); { const r = run(g.peekNugget('honor', 'T')); W('Peep-0-candidatas:-aviso-y-sin-pregunta', r.asked.length === 0 && r.ev.some(e => e.t === 'announce' && /no hay Pepitas/.test(e.text)) && priv(r.ev).length === 0, ''); }
    setNug([['O']], {}); { const r = run(g.peekNugget('honor', 'T')); W('Peep-1-candidata:-sin-pregunta-y-aviso-privado-con-su-valor', r.asked.length === 0 && priv(r.ev).length === 1 && priv(r.ev)[0].private === 'honor' && /: O\.?$/.test(priv(r.ev)[0].text), JSON.stringify(priv(r.ev).map(e => e.text))); W('Peep-no-voltea', !g.ship.bow[0].flipped && g.ship.bow[0].seenBy[0] === 'honor', ''); }
    setNug([['X'], ['O']], { freedom: [['X']] }); { const r = run(g.peekNugget('honor', 'T'), 'honor', q => q.options[q.options.length - 1].v);
      W('Peep-varias:-pregunta-peek-al-que-sbircia-con-EXACTAMENTE-las-candidatas', r.asked.length === 1 && r.asked[0].kind === 'peek' && r.asked[0].who === 'honor' && r.asked[0].options.length === 3, JSON.stringify(r.asked.map(q => [q.kind, q.who, q.options.length])));
      const pv = priv(r.ev); W('Peep-el-valor-sale-solo-en-el-aviso-privado-del-que-sbircia', pv.length === 1 && pv[0].private === 'honor' && r.ev.filter(e => e.t === 'announce' && !(e.meta && e.meta.private)).every(e => !/: [XO]\.?$/.test(e.text)), JSON.stringify(r.ev.filter(e => e.t === 'announce').map(e => e.text)));
      W('Peep-el-REGISTRO-publico-(G.log)-no-filtra-el-valor-de-la-Pepita', g.log.slice(-6).every(e => !/(mira|Lo examina).*: [XO]\.?$/.test(e.text)), JSON.stringify(g.log.slice(-3).map(e => e.text)));
      W('Peep-elige-el-jugador-(no-el-motor):-la-ultima-opcion-es-la-sbirciada', g.mats.freedom.shadows.nuggets[0].seenBy && g.mats.freedom.shadows.nuggets[0].seenBy[0] === 'honor', JSON.stringify(g.mats.freedom.shadows.nuggets[0])); bump('ej_peek'); }
    // ===== Amat ⇒ Comandante =====
    { const am = []; for (let i = 0; i < 400; i++) { let tt; try { tt = g.nodeType(i); } catch (e) { continue; } if (tt === 'amat') am.push(i); }
      const cmd = g.helmIdeo(); setNug([['X'], ['O']], {}); const sp = g.ship.speed; const r = run(g.onEnterSpace(am[0], { final: false }));
      W('D5j-Amat:-el-Comandante-sbircia-(pregunta-peek-a-el)', !!cmd && r.asked.some(q => q.kind === 'peek' && q.who === cmd) && priv(r.ev).some(e => e.private === cmd), JSON.stringify(r.asked.map(q => [q.kind, q.who])) + ' cmd=' + cmd);
      setNug([['X']], { [cmd]: [['O']] }); const r2 = run(g.onEnterSpace(am[0], { final: false })); const pv = priv(r2.ev);
      W('D5j-Amat:-no-puede-ver-una-Pepita-que-tiene-el-propio-Comandante', pv.length === 1 && /: X\.?$/.test(pv[0].text), JSON.stringify(pv.map(e => e.text)));
      setNug([], { [cmd]: [['O']] }); const r3 = run(g.onEnterSpace(am[0], { final: false })); W('D5j-Amat:-solo-Pepitas-propias-no-hay-sbirciata', priv(r3.ev).length === 0, ''); bump('ej_amat'); }
    // ===== ficha con lupa (I2c) =====
    { const PH = 205; const mkExp = (icon, glass) => { delete g.explored[PH]; const idx = g.systemOf(PH).slots.findIndex(sl => sl.some(w => w[0] === 'phoenix')); const arr = []; for (let k = 0; k < 4; k++) arr.push({ drops: 0, icon: null, glass: null }); arr[idx] = { drops: 0, icon, glass }; g.chitPiles.water = arr; };
      const exp = (peeker) => { setNug([['X'], ['O']], {}); return run(g.exploreStar(PH, peeker ? { peeker } : {})); };
      mkExp('white', 'diamond'); let r = exp('honor'); W('I2c-lupa-valida-(nucleo-de-diamante-con-nana-blanca):-sbirciata-del-que-explora', r.asked.some(q => q.kind === 'peek' && q.who === 'honor'), JSON.stringify(r.asked.map(q => [q.kind, q.who])));
      mkExp('brown', 'diamond'); r = exp('honor'); W('I2c-lupa-que-NO-existe-por-la-regla-de-coppia:-sin-sbirciata', !r.asked.some(q => q.kind === 'peek') && priv(r.ev).length === 0, JSON.stringify(r.asked.map(q => q.kind)));
      mkExp('white', null); r = exp('honor'); W('I2c-ficha-sin-lupa:-sin-sbirciata', !r.asked.some(q => q.kind === 'peek') && priv(r.ev).length === 0, '');
      const cmd = g.helmIdeo(); mkExp('white', 'diamond'); r = exp(null); W('I2c-sin-Ultraligero-explora-el-Comandante', r.asked.some(q => q.kind === 'peek' && q.who === cmd), JSON.stringify(r.asked.map(q => [q.kind, q.who])));
      mkExp('white', 'diamond'); setNug([['X'], ['O']], {}); const w = { ideo: 'unity', pos: PH, id: 1 }; const rr = run(g.wispExplore(w, PH, false)); W('I2c-Ultraligero:-sbirciata-del-PROPIETARIO-del-Ultraligero', rr.asked.some(q => q.kind === 'peek' && q.who === 'unity'), JSON.stringify(rr.asked.map(q => [q.kind, q.who])));
      mkExp('white', 'diamond'); setNug([['X'], ['O']], {}); const sp0 = g.ship.pos; g.ship.pos = PH; const other = IDS.find(i => i !== g.helmIdeo()); const rc = run(g.snapshotRange(0, other)); g.ship.pos = sp0; W('I2c-ISB02-(snapshot):-sbirciata-del-Ingeniero-Jefe', rc.asked.some(q => q.kind === 'peek' && q.who === other), JSON.stringify(rc.asked.map(q => [q.kind, q.who]))); mkExp('white', 'diamond'); setNug([['X'], ['O']], {}); g.ship.pos = PH; const re = run(g.applyCardEffect({ id: 'ISB02', t: 'Hyperspectral Telescope' }, other, {})); g.ship.pos = sp0; W('I2c-efecto-ISB02-(Telescopio-hiperspectral):-sbirciata-del-Ingeniero-Jefe', re.asked.some(q => q.kind === 'peek' && q.who === other), JSON.stringify(re.asked.map(q => [q.kind, q.who])));
      bump('ej_glass'); delete g.explored[PH]; }
    return true; });
  if (!done) console.log('(sin partida utilizable) seed', seed);
}
console.log('cobertura', JSON.stringify(cnt));
console.log(`oracle97: ${ok} ok, ${fails} fallos`); process.exit(fails ? 1 : 0);
