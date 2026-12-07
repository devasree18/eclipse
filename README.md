# Eclipse Heliostat: The Last Light

A 2D solar-reflection adventure and puzzle platformer built with **HTML5 Canvas**, **CSS3**, and **Vanilla JavaScript**.

## Features
- **4 Unique Regions**:
  1. *The Golden Garden (Easy)* — Interactive tutorials, 45° heliostat mirrors, moving targets, waterfalls, and the blooming Golden Lotus surprise.
  2. *The Eclipse Forest (Medium)* — Shadow Stalkers (Shadow Chase), Sunlight Windows, hidden canopy mirrors, Ancient Runes, and Eclipse Targets.
  3. *The Tidal Observatory (Hard)* — Dynamic Ebb & Flood tide cycles, Beam Splitter prisms, sequential Receivers (`1 → 2 → 3 → 4`), and a Celestial Clock countdown.
  4. *The Final Eclipse (Expert)* — 4-phase finale culminating in a battle against *The Eclipse Guardian* and two playable endings (*Ending A: The Sun Returns* and *Ending B: The New Guardian*).
- **4 Target Types**: Golden Solar Targets, Crystal Targets (full-beam precision), Moving Timing Targets, and Eclipse Targets (active during Dusk/Eclipse windows).
- **Character Selection**: Play as **Kai (Boy Guardian)** or **Lyra (Girl Guardian)**.
- **4 Guardian Abilities**: Light Pulse (`1`), Solar Dash (`2`), Mirror Vision (`3`), and Eclipse Shield (`4`), or `F` for active ability.
- **Procedural Web Audio Engine**: Dynamic level soundscapes and sound effects with no external audio dependencies.

## Controls
- **Move / Jump**: `A`/`D` or `←`/`→`, `Space`/`W`/`↑`
- **Select / Rotate Mirror**: Click mirror (or `E` nearby), then `Q` / `R`
- **Abilities**: `1`–`4` or `F`
- **Pause**: `P` or `Esc`

## Running Verification Tests
```bash
node tests/verify_game.js
```
