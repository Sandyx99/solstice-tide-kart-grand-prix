# Solstice Tide Grand Prix — 3 Golden-Hour Tracks, 8 Named Rivals, Drift Boost & Item Chaos, Cup + Time Trial, Garage Upgrades, 3 Save Slots

![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)
![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Sandyx99/solstice-tide-kart-grand-prix/rank.svg)
![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Sandyx99/solstice-tide-kart-grand-prix/reward.svg)

A complete pseudo-3D kart racer that runs entirely in the browser — vanilla
canvas + WebAudio, zero external assets, zero libraries. Every kart, palm
tree, lighthouse and sunset is drawn with code; every sound is synthesized.

Built for the [make.fun](https://make.fun) best kart racer game bounty.

## What's inside

- **3 golden-hour tracks**, each with its own palette, curve/hill profile,
  decorations and a boost-pad shortcut lane on the shoulder:
  - **Amber Coast** — sunset beach sprint past a striped lighthouse
  - **Lantern Harbor** — dusk docks with cranes, crates and paper lanterns
  - **Ember Dunes** — desert canyon rollers, cacti and rock arches
- **8-kart grids**: you plus 7 named rivals (Vex Marlowe, Saffron Vale,
  Gumbo Jetty, Opal Drift, Capt. Brine, Noodle, Tumble Reed) with distinct
  personalities — aggressive, smooth, item-happy — racing lines,
  rubber-banding, drifting and item use.
- **Drift boost**: hold drift through a corner, charge blue → orange → pink
  mini-turbo tiers with sparks and smoke, release to fire.
- **6 original items**, position-weighted so leaders get defense and
  trailers get comebacks: Turbo Starfruit, Bubble Shield, Slippery Kelp
  Peel, homing Comet Conch (with incoming warning), invincible Solar
  Surge, and a coin-pulling Tide Magnet.
- **Modes**: Grand Cup (all 3 tracks, 15-12-10-8-6-4-2-1 points, standings,
  trophy podium), Single Race, and Time Trial against a translucent ghost
  of your best lap with split deltas.
- **4 playable racers** with speed/accel/handling/drift stat tradeoffs,
  **10 paint colors**, and a **Garage** with Engine/Tires/Turbo upgrades
  bought with coins collected on track.
- **3 save slots** (coins, upgrades, paint, best laps, wins) plus settings
  for music/SFX/volume, difficulty (Casual/Pro/Legend), camera distance
  and golden-hour vs deep-dusk sky.
- Full HUD: big position + lap, race/best/last times with split delta,
  speedometer, item slot, minimap with live dots, standings with held
  items, drift meter, final-lap and wrong-way banners, countdown lights.
- Synthesized audio: engine hum, drift screech, boost whoosh, item
  pickups, countdown beeps, finish fanfare and a looping sunset melody.

## Controls

| Key | Action |
| --- | --- |
| ↑ / W | Accelerate |
| ↓ / S | Brake / reverse |
| ← → / A D | Steer |
| Shift / Space (hold + steer) | Drift — release for mini-turbo |
| E / Enter | Use item |
| Esc / P | Pause |
| M | Mute |

Menus are mouse/touch clickable; on touch devices the bottom corners steer,
drift and accelerate.

## Run locally

```sh
node serve.ts --port 8791
# then open http://localhost:8791
```

Or serve the `game/` folder with any static file server and open
`index.html`. No build step, no dependencies.

Deterministic screenshot staging lives at `?shot=grid|drift|items|finish&seed=1`,
and `?autotest=1` runs a full simulated race and reports the result as JSON.
