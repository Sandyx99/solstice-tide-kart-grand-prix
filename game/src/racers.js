// Original racers the player can pick, plus the seven named AI rivals.
// Stats are 0..1 and feed physics.js / ai.js directly.

export const PLAYER_RACERS = [
  {
    id: 'mira', name: 'Mira Solace', title: 'Sunset Sprinter',
    body: '#ff8a2a', accent: '#ffe9b0', helmet: '#fff3d6', skin: '#c68642',
    speed: 0.82, accel: 0.78, handling: 0.80, drift: 0.84,
    blurb: 'Balanced beach racer. Loves a long golden straight.',
  },
  {
    id: 'kaito', name: 'Kaito Reef', title: 'Drift Cartographer',
    body: '#12b5a5', accent: '#d2fff6', helmet: '#0b3b4f', skin: '#e0ac69',
    speed: 0.74, accel: 0.84, handling: 0.95, drift: 0.98,
    blurb: 'Maps every corner by sliding through it sideways.',
  },
  {
    id: 'bruna', name: 'Bruna Ember', title: 'Dune Rocket',
    body: '#e63b2e', accent: '#ffe3b0', helmet: '#3a1408', skin: '#8d5524',
    speed: 0.98, accel: 0.66, handling: 0.64, drift: 0.60,
    blurb: 'Highest top speed on the grid. Brakes are a rumor.',
  },
  {
    id: 'pico', name: 'Pico Lantern', title: 'Harbor Hustler',
    body: '#7b4dff', accent: '#e3d7ff', helmet: '#ffd23e', skin: '#f1c27d',
    speed: 0.78, accel: 0.98, handling: 0.86, drift: 0.72,
    blurb: 'Explodes off the line and out of every slow corner.',
  },
];

// Personality knobs: aggression (bumping / late braking), line (how cleanly
// they follow the racing line), itemLove (how eagerly they fire items),
// skill (base pace), wobble (steering noise).
export const RIVALS = [
  {
    id: 'vex', name: 'Vex Marlowe', body: '#2b3550', accent: '#ffb03a', helmet: '#ffb03a', skin: '#f1c27d',
    speed: 0.94, accel: 0.82, handling: 0.84, drift: 0.80,
    personality: { aggression: 0.95, line: 0.75, itemLove: 0.8, skill: 0.995, wobble: 0.10 },
    taunt: 'The tide answers to me.',
  },
  {
    id: 'saffron', name: 'Saffron Vale', body: '#ffd23e', accent: '#7a4a00', helmet: '#fff3d6', skin: '#c68642',
    speed: 0.90, accel: 0.86, handling: 0.90, drift: 0.88,
    personality: { aggression: 0.45, line: 0.97, itemLove: 0.55, skill: 0.985, wobble: 0.03 },
    taunt: 'Smooth is fast, darling.',
  },
  {
    id: 'gumbo', name: 'Gumbo Jetty', body: '#8fd41f', accent: '#234d00', helmet: '#234d00', skin: '#8d5524',
    speed: 0.88, accel: 0.90, handling: 0.72, drift: 0.66,
    personality: { aggression: 0.8, line: 0.55, itemLove: 0.95, skill: 0.972, wobble: 0.16 },
    taunt: 'Item box? Mine. All mine.',
  },
  {
    id: 'opal', name: 'Opal Drift', body: '#f4f1e8', accent: '#ff6fd8', helmet: '#ff6fd8', skin: '#ffdbac',
    speed: 0.86, accel: 0.80, handling: 0.96, drift: 1.0,
    personality: { aggression: 0.3, line: 0.9, itemLove: 0.4, skill: 0.968, wobble: 0.05 },
    taunt: 'Watch the sparks, not the road.',
  },
  {
    id: 'captain', name: 'Capt. Brine', body: '#2aa7ff', accent: '#d9f1ff', helmet: '#d9f1ff', skin: '#e0ac69',
    speed: 0.92, accel: 0.74, handling: 0.78, drift: 0.70,
    personality: { aggression: 0.65, line: 0.8, itemLove: 0.65, skill: 0.975, wobble: 0.08 },
    taunt: 'Full sail, no brakes!',
  },
  {
    id: 'noodle', name: 'Noodle', body: '#ff6fd8', accent: '#ffe0f4', helmet: '#7b4dff', skin: '#f1c27d',
    speed: 0.84, accel: 0.94, handling: 0.82, drift: 0.78,
    personality: { aggression: 0.55, line: 0.6, itemLove: 1.0, skill: 0.958, wobble: 0.2 },
    taunt: 'Wheee! Sorry! Wheee!',
  },
  {
    id: 'tumble', name: 'Tumble Reed', body: '#b5651d', accent: '#ffe9b0', helmet: '#5c3317', skin: '#c68642',
    speed: 0.89, accel: 0.78, handling: 0.86, drift: 0.74,
    personality: { aggression: 0.5, line: 0.85, itemLove: 0.6, skill: 0.962, wobble: 0.07 },
    taunt: 'Desert taught me patience.',
  },
];

export function statRows(racer) {
  return [
    ['SPEED', racer.speed],
    ['ACCEL', racer.accel],
    ['HANDLING', racer.handling],
    ['DRIFT', racer.drift],
  ];
}
