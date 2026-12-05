# citraaha: — 3D Architectural Airport Kiosk Experience

Interactive Three.js / WebGL 3D architectural visualization and photorealistic render suite for the **citraaha:** cold-pressed Valencia orange juice airport kiosk.

![citraaha: 360° Circular Island Pod — Hyper-Realistic Architectural Render](./renders/citraaha-circular-pod-edgelit-jute-hero.jpg)

## Architectural Highlights

- **360° Circular Island Pod (Default)** — Continuous matte-white solid-surface circular counter on a beveled warm natural oak wood disc platform, polished light-grey airport terrazzo flooring, recessed warm backlit lowercase **`citraaha:`** / **`COLD-PRESSED ORANGE JUICE`** signage, warm under-counter LED cove lighting, and a suspended glowing citrus-slice overhead ring light.
- **Double-Sided Edge-Lit Woven Jute Icon Sculpture** — The official **`citraaha:`** droplet-and-colon icon ([`assets/citraaha_icon_logo.svg`](./assets/citraaha_icon_logo.svg)) extruded symmetrically on both the interior and exterior faces of the curved tempered glass shell in coarse natural woven jute, sandwiching a 3000K internal LED light core so all perimeter edges glow warmly from inside.
- **4 Real-Time Architectural Layout Variations** — Switch instantaneously in WebGL between:
  1. `01 · Circular Pod` (360° Circular Island)
  2. `02 · Linear Concourse` (Elongated Pill Bar + Dual Citrus Ring Lights)
  3. `03 · Sculptural Wave` (S-Curve Kidney Island + Overlapping Staggered Ring Lights)
  4. `04 · Compact L-Corner` (Junction-Optimized L-Shape)
- **Interactive Controls & Lighting**:
  - Smooth 360° damped `OrbitControls` + turntable auto-orbit (`360°`)
  - Camera presets: `Overview` (`O`), `Customer View` (`C`), `Prep Core` (`B`)
  - **Daylight ↔ Evening** terminal lighting toggle (`L`) with dynamic reflections, tarmac aircraft beacons, and intensified warm architectural glow
  - Clickable pulsing gold 3D hotspots with glassmorphic material & dimension spec cards

## Architectural Renders

| Hero View | File |
| --- | --- |
| 360° Circular Pod — Double-Sided Edge-Lit Jute Icon | [`renders/citraaha-circular-pod-edgelit-jute-hero.jpg`](./renders/citraaha-circular-pod-edgelit-jute-hero.jpg) |
| 360° Circular Pod — Natural Woven Jute Centerpiece | [`renders/citraaha-circular-pod-jute-daylight.jpg`](./renders/citraaha-circular-pod-jute-daylight.jpg) |
| 360° Circular Pod — Clean Circular Concept | [`renders/citraaha-circular-pod-clean.jpg`](./renders/citraaha-circular-pod-clean.jpg) |
| 2×2 Architectural Concept Grid (4 Variations) | [`renders/citraaha-4-layout-variations-grid.jpg`](./renders/citraaha-4-layout-variations-grid.jpg) |

## Quick Start

```bash
npm install
npm run dev
```

Build a self-contained single-file production bundle (`dist/index.html`):

```bash
npm run build
```

## Tech Stack

- **Three.js** (WebGL PBR materials, procedural CanvasTextures, `SVGLoader`, `OrbitControls`, `PMREMGenerator`, `ACESFilmicToneMapping`)
- **TypeScript + Vite + `vite-plugin-singlefile`**
