# 🍔 3D Animated Burger Web — NOIR & EMBER

> **Live Demo:** [https://noir-and-ember.vercel.app](https://noir-and-ember.vercel.app)

A luxury dark-mode (`#050505`) scroll-driven 3D UI/UX frontend showcase for **NOIR & EMBER**, featuring a seamless 6-act gourmet smash-burger assembly, zero-gravity exploded-view anatomy, and editorial ordering experience.

---

## Project Overview

Built around a full-viewport sticky HTML5 Canvas pipeline (`1920×1080` WebP frame sequences), **NOIR & EMBER** turns user scroll into a smooth, inertially damped 3D studio film. Asymmetric margin typography, `#050505` obsidian edge blending, dynamic SVG anatomy callouts, and interactive drawers combine to keep the burger hero unobstructed across desktop and mobile viewports.

---

## How It Was Built (Creation Workflow)

1. **Art Direction & Prompt Engineering (Gemini)** — Designed a 6-clip continuous studio storyboard with locked start/end frames, dark obsidian lighting, and consistent camera framing.
2. **AI Video Generation (Google Flow)** — Generated six 1080p studio clips covering every culinary beat: base & sear, torched cheddar melt, fresh botanicals, sauce & crown, zero-gravity exploded view, and final assembly.
3. **Frame Extraction Pipeline (FFmpeg)** — Extracted `1,190` full-HD `1920×1080` WebP frames at 24fps across `./frames/clip1/` (`240` frames) through `./frames/clip6/` (`190` frames each) for zero-latency scrubbing.
4. **Interactive Scroll Engine & UI (Antigravity + lets-scroll)** — Built a sticky HTML5 Canvas scrub engine (`scrub-engine.js`) with inertial `lerp` damping, sliding-window GPU decode caching, cross-clip seam dissolves, dynamic SVG elbow pointers, and editorial typography (`app.js`, `styles.css`).

---

## Tech Stack

- **Rendering & Motion:** HTML5 Canvas (`devicePixelRatio` Retina scaling), Vanilla JavaScript (ES6+), SVG
- **Styling & Typography:** CSS3 (Custom Properties, Glassmorphism, Responsive Grid), Google Fonts (`Cormorant Garamond`, `Plus Jakarta Sans`, `JetBrains Mono`)
- **Media Pipeline:** FFmpeg (`1920×1080` WebP sequences), Google Flow, Gemini
- **Deployment & Caching:** Vercel (`vercel.json` immutable 1-year edge caching for `/frames/(.*)` and security headers)

---

## Features (UI Showcase)

- **6-Act Scroll Choreography:**
  1. **01 / The Sear** — Monumental display serif (`THE BLACK LABEL SMASH`), 450°F cast-iron smash patty landing, and animated hairline scroll cue.
  2. **02 / The Melt** — Right-aligned editorial specs timed to the 1,800°F blowtorch sear and applewood bacon drop.
  3. **03 / Fresh Crunch** — Left-aligned cold-crisp botanicals (38°F butter lettuce, heirloom beefsteak tomato, pickled red onion rings).
  4. **04 / The Crown** — Right-aligned smoked ember aioli swirl and sesame brioche compression.
  5. **05 / Exploded Anatomy** — Dynamic SVG hairline elbow pointers and floating glassmorphic spec tags pinned to all 9 suspended layers (`01 Sesame Brioche Crown` through `09 Butter-Toasted Base`).
  6. **06 / Final Assembly & Order CTA** — `"THE SIGNATURE NOIR — $18"` luxury order card, `"ORDER FOR PICKUP"` checkout modal, `"VIEW FULL MENU"` dark-mode drawer, and SoHo flagship hours/address footer.
- **Seamless `#050505` Blending & Preloader:** Minimal percentage preloader (`000%`–`100%`), cross-clip dissolves, and studio perimeter feathering with zero visible cuts.
- **Responsive Experience:** Asymmetric left/right editorial rails on desktop and a clean 2-column anatomy grid with safe-area padding on mobile (`≤ 860px`).

---

## Local Development

Clone the repository and serve the project root over any static HTTP server:

```bash
git clone https://github.com/tayabhayat/3d-animated-burger-web.git
cd 3d-animated-burger-web
python3 -m http.server 8787
```

Then open [http://localhost:8787](http://localhost:8787) in your browser.
