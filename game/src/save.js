// Three save slots + global settings, persisted in localStorage.
// Every access is guarded: private-mode browsers must never crash the game.

const SLOT_KEY = (i) => `solstice-tide-slot-${i}`;
const SETTINGS_KEY = 'solstice-tide-settings';

export function freshSlot() {
  return {
    used: false,
    coins: 120,
    racerId: 'mira',
    paint: 0,
    upgrades: { engine: 0, tires: 0, turbo: 0 },
    bestLaps: {},       // trackId -> seconds
    cupWins: 0,
    races: 0,
    wins: 0,
  };
}

export function freshSettings() {
  return {
    music: true,
    sfx: true,
    volume: 0.8,
    difficulty: 'pro',
    camera: 'near',     // near | far
    dusk: false,        // deeper-dusk sky toggle
  };
}

function readJson(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadSlot(i) {
  const data = readJson(SLOT_KEY(i));
  if (!data || typeof data !== 'object') return freshSlot();
  const base = freshSlot();
  return {
    ...base,
    ...data,
    upgrades: { ...base.upgrades, ...(data.upgrades || {}) },
    bestLaps: { ...(data.bestLaps || {}) },
  };
}

export function saveSlot(i, slot) {
  slot.used = true;
  return writeJson(SLOT_KEY(i), slot);
}

export function loadSettings() {
  const data = readJson(SETTINGS_KEY);
  if (!data || typeof data !== 'object') return freshSettings();
  return { ...freshSettings(), ...data };
}

export function saveSettings(settings) {
  return writeJson(SETTINGS_KEY, settings);
}

export function slotSummary(slot) {
  if (!slot.used) return 'Empty slot — start a new career';
  const up = slot.upgrades.engine + slot.upgrades.tires + slot.upgrades.turbo;
  return `${slot.coins} coins · ${slot.wins} wins · ${slot.cupWins} cups · upgrades Lv${up}`;
}
