export const SAVE_KEY = 'starfarers_charter_proto_v1';
export const WORLD_RADIUS = 1900;
export const MAX_FLEET = 3;
export const BASE_SHIP_PRICE = 120;

export const PLANETS = [
  { id: 'kepler', name: 'Kepler Reach', shortName: 'Kepler', type: 'Frontier Port & Archive', x: -360, y: -240, r: 58, color: '#2dd4bf', ring: '#5eead4', hasServices: true },
  { id: 'tinkers', name: "Tinker's Yard", shortName: 'Yard', type: 'Orbital Drydock & Foundry', x: 420, y: -180, r: 54, color: '#fbbf24', ring: '#fde68a', isShipyard: true, hasServices: true },
  { id: 'vespera', name: 'Vespera Outpost', shortName: 'Vespera', type: 'Listening Post', x: -120, y: 470, r: 46, color: '#60a5fa', ring: '#93c5fd', hasServices: true },
];

export const JUMP_GATE = { x: 640, y: 460, r: 48, name: 'Rimward Jump Gate' };
export const SKIRMISH_MARKER = { x: 180, y: 310, r: 38, name: 'Skirmish Beacon' };
export const SPACE_EVENTS = [
  { id: 'distress_beacon', name: 'Distress Beacon', x: -260, y: 150, r: 28, color: '#f59e0b' },
  { id: 'trader_hail', name: 'Trader Hail', x: 240, y: -330, r: 28, color: '#38bdf8' },
  { id: 'derelict_hull', name: 'Drifting Derelict', x: 420, y: 170, r: 28, color: '#c084fc' },
];

const makePlanetProgress = () => ({
  kepler: { cardIndex: 0, completed: false },
  tinkers: { cardIndex: 0, completed: false },
  vespera: { cardIndex: 0, completed: false },
});

export function defaultState() {
  return {
    credits: 160, glory: 10, hull: 100, maxHull: 100, shield: 60, maxShield: 60,
    x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2, formation: 'wedge',
    fleet: [{ id: 'flagship', name: 'Kestrel-7 (Flagship)', role: 'Light Cutter', hull: 100, maxHull: 100, guns: 16 }],
    flags: {}, planetProgress: makePlanetProgress(), resolvedSpaceEvents: {}, log: [],
    seenIntro: false, muted: false, skirmishesWon: 0,
  };
}

function storage() {
  try { return typeof localStorage === 'undefined' ? null : localStorage; }
  catch { return null; }
}

function sanitizeState(value) {
  const base = defaultState();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return base;
  const s = { ...base, ...value };
  s.flags = value.flags && typeof value.flags === 'object' && !Array.isArray(value.flags) ? value.flags : {};
  s.planetProgress = { ...makePlanetProgress(), ...(value.planetProgress || {}) };
  for (const id of Object.keys(s.planetProgress)) {
    const p = s.planetProgress[id];
    s.planetProgress[id] = { cardIndex: Math.max(0, Number(p?.cardIndex) || 0), completed: Boolean(p?.completed) };
  }
  s.resolvedSpaceEvents = value.resolvedSpaceEvents && typeof value.resolvedSpaceEvents === 'object' ? value.resolvedSpaceEvents : {};
  s.log = Array.isArray(value.log) ? value.log : [];
  s.fleet = Array.isArray(value.fleet) && value.fleet.length ? value.fleet : base.fleet;
  s.muted = Boolean(value.muted);
  for (const key of ['credits', 'glory', 'hull', 'maxHull', 'shield', 'maxShield', 'x', 'y', 'vx', 'vy', 'angle', 'skirmishesWon']) {
    if (!Number.isFinite(Number(s[key]))) s[key] = base[key];
    else s[key] = Number(s[key]);
  }
  return s;
}

export function loadState() {
  const store = storage();
  if (!store) return defaultState();
  try {
    const raw = store.getItem(SAVE_KEY);
    return raw ? sanitizeState(JSON.parse(raw)) : defaultState();
  } catch { return defaultState(); }
}

export function saveState(s) {
  const clean = sanitizeState(s);
  const store = storage();
  if (store) {
    try { store.setItem(SAVE_KEY, JSON.stringify(clean)); } catch { /* Storage can be disabled or full. */ }
  }
  return clean;
}

export function resetState() {
  const fresh = defaultState();
  saveState(fresh);
  return fresh;
}

export function getShipPrice(s) {
  return s?.flags?.yard_discount ? 100 : BASE_SHIP_PRICE;
}

export function addLogEntry(s, { kind = 'note', title = '', detail = '', origin = '' } = {}) {
  if (!Array.isArray(s.log)) s.log = [];
  const entry = { kind, title, detail, origin, time: Date.now() };
  s.log.push(entry);
  return entry;
}

const numericEffects = ['credits', 'glory', 'hull', 'shield', 'skirmishesWon'];

export function applyEffects(s, eff = {}) {
  const deltas = [];
  for (const key of numericEffects) {
    if (Number.isFinite(eff[key]) && eff[key] !== 0) {
      const before = Number(s[key]) || 0;
      const cap = key === 'hull' ? Number(s.maxHull) || Infinity : key === 'shield' ? Number(s.maxShield) || Infinity : Infinity;
      s[key] = Math.max(0, Math.min(cap, before + eff[key]));
      const actual = s[key] - before;
      if (actual) deltas.push(`${key[0].toUpperCase()}${key.slice(1)} ${actual > 0 ? '+' : ''}${actual}`);
    }
  }
  if (eff.flags && typeof eff.flags === 'object') Object.assign(s.flags, eff.flags);
  if (eff.flag) {
    const key = typeof eff.flag === 'string' ? eff.flag : eff.flag.key;
    if (key) s.flags[key] = typeof eff.flag === 'object' && 'value' in eff.flag ? eff.flag.value : true;
  }
  if (eff.log) addLogEntry(s, eff.log);
  return deltas;
}

export function buyScoutShip(s) {
  const price = getShipPrice(s);
  if (!Array.isArray(s.fleet)) s.fleet = [];
  if (s.fleet.length >= MAX_FLEET) return { ok: false, reason: `Fleet is full (${MAX_FLEET}/${MAX_FLEET}).`, ship: null, price };
  if ((Number(s.credits) || 0) < price) return { ok: false, reason: `Need ${price} cr; you have ${Number(s.credits) || 0} cr.`, ship: null, price };
  const number = s.fleet.length + 1;
  const ship = { id: `scout-${Date.now()}-${number}`, name: `Sparrow-${number}`, role: 'Scout', hull: 70, maxHull: 70, guns: 8 };
  s.credits -= price;
  s.fleet.push(ship);
  addLogEntry(s, { kind: 'purchase', title: 'Scout ship commissioned', detail: `${ship.name} joined the fleet for ${price} cr.`, origin: "Tinker's Yard" });
  saveState(s);
  return { ok: true, reason: '', ship, price };
}
