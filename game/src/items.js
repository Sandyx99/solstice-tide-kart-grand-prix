// Item definitions and the position-weighted roll.
// Leaders get defensive tools; trailers get the big comeback toys.

export const ITEMS = {
  starfruit: {
    id: 'starfruit', name: 'Turbo Starfruit', icon: '★', color: '#ffd23e',
    blurb: 'Instant juicy boost.',
  },
  shield: {
    id: 'shield', name: 'Bubble Shield', icon: '◯', color: '#5ee7ff',
    blurb: 'Blocks one hit, pops with style.',
  },
  kelp: {
    id: 'kelp', name: 'Slippery Kelp Peel', icon: '♣', color: '#3ecf6e',
    blurb: 'Drop it behind you. Someone will slip.',
  },
  comet: {
    id: 'comet', name: 'Comet Conch', icon: '☄', color: '#ff7a45',
    blurb: 'Homes in on the kart ahead. They get a warning!',
  },
  surge: {
    id: 'surge', name: 'Solar Surge', icon: '☀', color: '#ffb03a',
    blurb: 'Invincible, faster, knocks rivals spinning.',
  },
  magnet: {
    id: 'magnet', name: 'Tide Magnet', icon: '🧲', color: '#ff6fd8',
    blurb: 'Pulls nearby coins straight to you.',
  },
};

// weights[place-1] — place 1 is leading.
const WEIGHTS = {
  starfruit: [26, 30, 30, 28, 24, 20, 16, 14],
  shield:    [34, 28, 22, 16, 12, 10, 8, 6],
  kelp:      [30, 26, 22, 18, 14, 12, 10, 8],
  comet:     [4, 8, 14, 18, 22, 24, 24, 22],
  surge:     [0, 0, 2, 6, 10, 14, 18, 22],
  magnet:    [6, 8, 10, 12, 14, 14, 14, 14],
};

export function rollItem(place, rng) {
  const idx = Math.min(7, Math.max(0, place - 1));
  let total = 0;
  for (const id of Object.keys(WEIGHTS)) total += WEIGHTS[id][idx];
  let r = rng() * total;
  for (const id of Object.keys(WEIGHTS)) {
    r -= WEIGHTS[id][idx];
    if (r <= 0) return id;
  }
  return 'starfruit';
}

export function itemOdds(place) {
  const idx = Math.min(7, Math.max(0, place - 1));
  let total = 0;
  for (const id of Object.keys(WEIGHTS)) total += WEIGHTS[id][idx];
  return Object.keys(WEIGHTS).map((id) => ({
    id, pct: Math.round((WEIGHTS[id][idx] / total) * 100),
  }));
}
