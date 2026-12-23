/* Interstellar digital engine — core: constants, RNG, state, setup (rules C1-C7), queries.
   Estilo: el motor es un conjunto de generadores; cada decisión del jugador/IA es un `yield` de una petición
   {t:'choose'|'announce'|'roll', ...}. El driver (UI o test) responde con el valor elegido. */
(function (root) {
'use strict';

const DATA = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('../build/data.json') : root.INTERSTELLAR_DATA;

// ---------- Constantes (reglas A-B, glosario) ----------
const IDEOS = [
  { id: 'individuality', pulse: 1, color: 'gray',   name: 'Individualidad' },
  { id: 'freedom',       pulse: 2, color: 'red',    name: 'Libertad' },
  { id: 'honor',         pulse: 3, color: 'white',  name: 'Honor' },
  { id: 'unity',         pulse: 4, color: 'yellow', name: 'Unidad' },
  { id: 'authority',     pulse: 5, color: 'purple', name: 'Autoridad' },
  { id: 'equality',      pulse: 6, color: 'green',  name: 'Igualdad' },
];
const IDEO_IDS = IDEOS.map(i => i.id);
const SHAPES = ['engine', 'batteries', 'jars', 'life', 'wardens'];      // triángulo, batería, tarro, corazón, hexágono
const BP_ORDER = ['engine', 'batteries', 'jars', 'life', 'wardens'];    // E1a: de popa a proa
const FUEL_TRACK = [0, 6, 17, 35, 65, 112, 190];                         // EMPTY, 6, 17, 35, 65, 112, 190 (tanques de 40 t)
// Regulaciones y prácticas matrimoniales por ideología al mando (Hexágono Político, F1/F4b)
const REGS = {
  stateSecurity: ['equality', 'authority', 'unity'],
  arranged:      ['authority'],
  carrot:        ['individuality', 'equality', 'authority'],
  pawn:          ['honor', 'unity', 'authority'],
};
const MARRIAGE_LAW = { individuality: 'polygamy', freedom: 'exogamy', honor: 'monogamy', unity: 'heterogamy', authority: 'arranged', equality: 'polycule' };
// Sexo de los cyborgs por ideología (las placas): F = Amazon, M = Meathead
const CYB_NAMES = {};
for (const c of DATA.cyborgs) CYB_NAMES[c.id] = c;

// ---------- RNG determinista (para tests y repeticiones) ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

class Game {
  constructor(opts) {
    opts = opts || {};
    this.seed = opts.seed != null ? opts.seed : (Date.now() & 0xffffffff);
    this.rand = mulberry32(this.seed);
    this.nPlayers = opts.players || 2;
    this.seatsAI = opts.ai || [];
    this.marriages = [];   // F4: matrimonios (antes sin inicializar: fallo al aplicar el Matrimonio Combinado si aún no había ninguno)
    this.combined = opts.combined || null;    // C8: Partida Combinada (ver setupGame)
    this.forward = !!opts.forward;            // C9: variante Project Forward             // lista de asientos controlados por IA
    this.log = [];
    this.uid = 1;
    this.dozyear = 0;
    this.phase = 'setup';
    this.over = null;                          // {reason, ...} al acabar
    this.map = buildMap(DATA.map);
    this.setupState();
  }
  // ---- utilidades de azar ----
  d6() { return 1 + Math.floor(this.rand() * 6); }
  pick(arr) { return arr[Math.floor(this.rand() * arr.length)]; }
  shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  nextUid() { return this.uid++; }
  say(text, extra) { const e = Object.assign({ text, dz: this.dozyear, ph: this.phase }, extra || {}); this.log.push(e); return e; }

  // ---------- SETUP (C1–C7) ----------
  setupState() {
    // C1: jugadores y playmats
    this.ideos = {};
    for (const I of IDEOS) {
      this.ideos[I.id] = {
        id: I.id, pulse: I.pulse, color: I.color, name: I.name,
        cyb: {},                   // 'M'/'F' -> cyborg
        avatar: { where: 'jar' },  // 'jar' | 'trap' | cell asignada (ver assign)
        ringAvailable: true,       // anillo matrimonial en su trapecio (F4a)
        radioDome: { where: 'jar' },   // 'jar' | 'card' | 'map'
        shieldBP: { busted: true },
      };
    }
    // Cyborgs: 12 (1M+1F por ideología), todos jóvenes Edad 1, en las Jars (C2)
    this.cyborgs = {};
    for (const c of DATA.cyborgs) {
      const cy = {
        id: c.id, ideo: c.ideo, sex: c.sex, name: c.name, age: 1, loc: 'jar', slot: null, orphan: false, newborn: false,
        posthuman: false, twin: false, preteen: false, landing: false,
      };
      this.cyborgs[c.id] = cy; this.ideos[c.ideo].cyb[c.sex] = cy;
    }
    // Playmats (B6): 3 Slots; la derecha tiene el Escudo en su cara Busted desde el inicio (C1)
    this.mats = {};
    for (const id of IDEO_IDS) {
      this.mats[id] = {
        ideo: id,
        slots: [0, 1, 2].map(i => ({ busted: i === 2, shield: i === 2, cyb: null, wcs: [] })),
        stress: 0,
        shadows: { star: false, nuggets: [], medals: [], aug: {}, goo: {} },
        controlledBy: null,     // asiento
      };
    }
    // Asientos (C1/C2d)
    this.players = [];
    for (let s = 0; s < this.nPlayers; s++) this.players.push({ seat: s, ai: this.seatsAI.indexOf(s) >= 0, ideos: [] });
    // Reparto provisional de playmats; se ajusta tras elegir comandante y primer oficial (C2d, 4-5 jugadores)
    // Mercado (C3)
    this.decks = {}; this.market = {};
    for (const sh of SHAPES) {
      const cards = DATA[sh].map(c => this.makeWorkcell(c));
      const sh2 = this.shuffle(cards);
      this.market[sh] = [sh2.shift(), sh2.shift(), sh2.shift()];   // 3 cartas boca arriba por columna (filas 0,1,2 → estrés creativo 0/1/2)
      this.decks[sh] = sh2;                                          // resto: mazo
    }
    this.agenda = this.shuffle(DATA.agenda.map(c => this.makeWorkcell(c)));  // Soylent Green Pile / Agenda (C7)
    // Earth Data (C4b): una boca abajo sobre la Jars de cada ideología
    const eds = this.shuffle(DATA.earthdata.map(e => ({ uid: this.nextUid(), id: e.id, t: e.t, T: e.T, faceup: false })));
    this.earthData = {}; IDEO_IDS.forEach((id, i) => this.earthData[id] = eds[i]);
    // Nuggets (C4a): 3 de 4 al azar, en el Cosmos, con X/O ocultos; la Realidad = mayoría
    const nug = this.shuffle(['X', 'X', 'O', 'O']).slice(0, 3);   // 4 fichas (2 X + 2 O): se usan 3 al azar
    this.cosmos = nug.map(v => ({ uid: this.nextUid(), val: v, flipped: false }));
    const nx = nug.filter(v => v === 'X').length;
    this.reality = nx >= 2 ? 'X' : 'O';
    // Fichas de Goo (5 formas)
    this.goo = {};   // shape -> {state:'pile'|'blueprint'|'domesticated', owner}
    for (const sh of SHAPES) this.goo[sh] = { state: 'pile' };
    // Fichas de planeta
    this.initChits();
    // Estado de la nave (C6, C7)
    this.ship = {
      bps: BP_ORDER.map(sh => ({ shape: sh, fat: true, goo: false, cell: [null, null, null, null], charge: undefined })),
      bow: [],                // Nuggets en proa (E3)
      shields: [],            // Escudos añadidos a proa: {color}
      charge: 6,              // dado de carga de las baterías (C6)
      fuel: 0,                // índice en FUEL_TRACK, se fija con la financiación (C5)
      speed: 0,
      pos: this.map.sol, facing: null,
      funding: null,          // 'isotope' | 'ubermensch' (C5)
      alert: 'yellow',        // C5
      ghost: false,
      dryNoticesDone: {},
      ignited: false, ramjet: false,
    };
    this.dozyearFlags = {};
    this.learning = 'blueeye';    // E6d
    this.endgame = 'coop';        // E6c ('coop' | 'king')
    this.commander = null;        // ideología del Comandante
    this.lastCommander = null;    // última Ideología que estuvo al mando (F5a)
    this.commanderCyb = null;
    this.firstMate = null;
    this.regs = { enforced: {} }; // regulaciones activas este Dozyear
    this.medallions = {};         // id -> ideología
    this.radios = [];             // cúpulas en el mapa {ideo, pos}
    this.wisps = [];              // sondas {ideo, pos}
    this.dustbugs = [{ pos: null }, { pos: null }];
    this.posthuman = null;        // ideología Posthuman
    this.assign = {};             // ideo -> asignación del Dozyear
    this.soylent = [];            // cyborgs muertos (Soylent Green Pile)
    this.adamEve = [];            // supervivientes de un Pod
    this.goos = [];               // Goo vivo {shape, bp}
    this.attrition = {};          // misc
  }

  makeWorkcell(c) {
    return Object.assign({ uid: this.nextUid(), tokens: [], radio: null, flipped: false, loc: 'deck' }, JSON.parse(JSON.stringify(c)));
  }

  // ---- fichas de planeta (placeholder hasta recibir los datos reales; ver data/chits.json) ----
  initChits() {
    let chits;
    try { chits = (typeof require !== 'undefined') ? require('../build/chits.json') : root.INTERSTELLAR_CHITS; } catch (e) { chits = null; }
    this.chitsPlaceholder = !chits || chits.placeholder === true;
    if (!chits) chits = { placeholder: true, yellow: [], red: [], water: [] };
    this.chitPiles = { yellow: this.shuffle(chits.yellow), red: this.shuffle(chits.red), water: this.shuffle(chits.water) };
    this.explored = {};   // estrella -> {slots:[{air, water}]}
  }

  // ---------- Consultas ----------
  ideoCyborgs(id) { return Object.values(this.cyborgs).filter(c => c.ideo === id); }
  isAwakeCyb(c) { return c.loc === 'slot' && !c.newborn; }
  awakeCyborg(id) { return this.ideoCyborgs(id).find(c => this.isAwakeCyb(c) || (c.loc === 'slot' && c.newborn)) || null; }
  isIdeoAwake(id) { return this.ideoCyborgs(id).some(c => c.loc === 'slot' && !c.newborn); }   // glosario Awake/Asleep
  awakeIdeos() { return IDEO_IDS.filter(i => this.isIdeoAwake(i)); }
  pulseOrder() { return IDEO_IDS.slice(); }                       // gris(1) → verde(6)
  archenemy(id) { return IDEO_IDS[(IDEO_IDS.indexOf(id) + 3) % 6]; }
  adjacentIdeos(id) { const i = IDEO_IDS.indexOf(id); return [IDEO_IDS[(i + 5) % 6], IDEO_IDS[(i + 1) % 6]]; }
  seatOf(ideo) { return this.mats[ideo].controlledBy; }
  playerOfIdeo(ideo) { return this.players[this.mats[ideo].controlledBy]; }
  humanIdeos() { return IDEO_IDS.filter(i => !this.playerOfIdeo(i).ai); }
  fuelSteps() { return this.ship.fuel; }
  fuelTanks() { return FUEL_TRACK[this.ship.fuel]; }
  dryMass() { return this.ship.bps.reduce((a, b) => a + (b.fat ? 2 : 1), 0) * 40 + this.ship.shields.length * 0; }   // 400 t al inicio (5 fat = 10 masas)
  lawOf(id) { return MARRIAGE_LAW[id]; }
  helmIdeo() { return this.commander || this.lastCommander || null; }   // F5a: nave fantasma → la última Ideología al mando decide en el timón
  isGhost() { return !this.over && this.awakeIdeos().length === 0; }   // F5: ningún Trabajador Despierto
  commanderLaw() { return MARRIAGE_LAW[this.commander]; }
  regAllowed(reg) { return REGS[reg].indexOf(this.commander) >= 0; }
  cybOnMat(id) { return this.mats[id].slots.map(s => s.cyb).filter(Boolean); }
  countAug(id) { return Object.keys(this.mats[id].shadows.aug).filter(k => this.mats[id].shadows.aug[k]).length; }
  hasAug(id, shape) { return !!this.mats[id].shadows.aug[shape]; }
  allAugCount(shape) { return IDEO_IDS.filter(i => this.hasAug(i, shape)).length; }
  nuggetsFlipped() { const all = this.allNuggets(); return all.filter(n => n.flipped); }
  allNuggets() { let a = []; for (const id of IDEO_IDS) a = a.concat(this.mats[id].shadows.nuggets); return a.concat(this.ship.bow); }
  unflippedOutsideCosmos() { return this.allNuggets().filter(n => !n.flipped); }

  // El Trabajador (Worker) de una ideología: Cyborg si está Awake, si no su Avatar (glosario)
  workerOf(id) {
    const cy = this.ideoCyborgs(id).find(c => c.loc === 'slot' && !c.newborn);
    return cy ? { kind: 'cyborg', cyb: cy } : { kind: 'avatar', ideo: id };
  }
}

// ---------- Mapa ----------
function buildMap(m) {
  const adj = {}; m.nodes.forEach(n => adj[n.id] = []);
  m.edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  const byName = {}; m.nodes.forEach(n => { if (n.name) byName[n.name] = n.id; });
  // Destino de cada Sunlens: leído del rótulo impreso en el tablero (data.sunlens)
  const sunlensTarget = {}; const SL = DATA.sunlens || { target: {}, galaxy: [] };
  m.nodes.filter(n => n.type === 'sunlens').forEach(s => { const nm = SL.target[s.id]; sunlensTarget[s.id] = nm && byName[nm] != null ? byName[nm] : null; });
  return { nodes: m.nodes, adj, byName, sol: byName['Sol'], width: m.width, height: m.height, sunlensTarget, sunlensGalaxy: SL.galaxy, sunlensName: SL.target };
}

const api = { Game, IDEOS, IDEO_IDS, SHAPES, BP_ORDER, FUEL_TRACK, REGS, MARRIAGE_LAW, DATA, mulberry32, buildMap, CYB_NAMES };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.IS = Object.assign(root.IS || {}, api);
})(typeof self !== 'undefined' ? self : this);
