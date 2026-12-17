# LAST RIDE: Beyond the Horizon

A 2D side-scrolling motorcycle adventure racing game built with **Phaser 3**, **JavaScript ES Modules**, and **Vite**.

> *"The road doesn't end where the map ends. Find me beyond the horizon."*

## Features

- **5 Hand-Crafted Chapters (15 Stages)**:
  1. **Silent Valley** — Pine forests, waterfalls, wooden bridges, and valley rival **Vance**.
  2. **Burning Sands** — Red canyon dunes, abandoned gas stations, sandstorms, and rival **Mara**.
  3. **Neon District** — Rain-slicked elevated expressways, thunderstorms, and rival **Kiro**.
  4. **Frozen Pass** — Snowy alpine switchbacks, reduced grip, and veteran **Rourke**.
  5. **Beyond the Horizon** — Golden ocean cliffs, coastal lighthouse, and Championship Boss **Elena**.
- **2-Wheel Arcade Motorcycle Physics & Stunt Combo System**:
  - Separate front & rear wheel terrain contact, suspension spring-damping, slope gravity, jump & airborne pitch control.
  - Real physics-based **Wheelies**, **Front/Backflips**, **Air Time**, **Near-Misses**, **Perfect Landings**, slow-motion stunt highlights, and **1X–8X Combo Multipliers**.
- **Dynamic Weather System**:
  - Clear Skies, Heavy Rain (with road reflections & splashes + longer braking distance), Thunderstorms (lightning & thunder), Dense Mountain Fog, Heavy Snowfall (reduced traction), and Desert Sandstorms.
- **Interactive Garage Customization Workshop**:
  - Unlock and equip **3 Motorcycle Models**, **6 Paint Colors**, **4 Wheel Styles**, **4 Exhausts**, **4 Headlights**, plus **6 Performance Upgrades** (`Engine`, `Tires`, `Suspension`, `Nitro`, `Fuel Tank`, `Brakes`) saved in `localStorage`.
- **Endless Highway Mode**:
  - Infinite procedural road generation, scaling difficulty, dynamic weather shifts, near-miss combos, and saved distance/score records.
- **Rest Stop & Story Exploration**:
  - Roadside campfires with bike parking & dismount animations, story diary entries, 5 collectible photographs, and bike tune-up buffs.

## Controls

| Key | Action |
| --- | --- |
| `D` / `ArrowRight` | Accelerate |
| `A` / `ArrowLeft` | Brake / Reverse |
| `W` / `ArrowUp` | Lean Forward (Front Flip in air) |
| `S` / `ArrowDown` | Lean Backward (Wheelie / Backflip in air) |
| `Space` | Jump |
| `Shift` | Nitro Boost |
| `E` | Enter Roadside Rest Stop (when near camp) |
| `Esc` | Pause |

## Play Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Live Deployment

Configured for automatic GitHub Pages deployment via `.github/workflows/deploy.yml`:
- Repository: https://github.com/anshityavatkar07-ui/Last-Ride
- GitHub Pages URL: https://anshityavatkar07-ui.github.io/Last-Ride/
