# NOIR & EMBER — The Black Label Smash

An ultra-luxury, dark-mode (`#050505`) scroll-driven 3D storytelling website for **NOIR & EMBER**, built on a sticky full-viewport 1080p WebP HTML5 Canvas pipeline adapted from the `lets-scroll` scrub architecture.

**Live Production Site:** [https://noir-and-ember.vercel.app](https://noir-and-ember.vercel.app)

## Architecture & Choreography

- **1080p Canvas Scroll Engine (`scrub-engine.js`):** Stitches 1,190 `1920×1080` WebP frames across `./frames/clip1/` through `./frames/clip6/` with smooth inertial damping (`lerp`), Retina `devicePixelRatio` scaling, sliding-window GPU decode caching, cross-clip seam dissolves, and `#050505` studio edge blending.
- **6-Act Editorial Timeline (`app.js`):**
  1. **01 / The Sear** — Monumental hero display serif (`THE BLACK LABEL SMASH`), monospace specs, and animated scroll cue.
  2. **02 / The Melt** — Right-aligned editorial block synchronized with the 1,800°F blowtorch sear and applewood bacon drop.
  3. **03 / Fresh Crunch** — Left-aligned cold-crisp botanicals (38°F butter lettuce, heirloom beefsteak tomato, pickled red onion rings).
  4. **04 / The Crown** — Right-aligned smoked ember aioli swirl and sesame brioche compression.
  5. **05 / Exploded Anatomy** — Dynamic SVG hairline elbow pointers and glassmorphic spec tags tracking all 9 suspended burger layers.
  6. **06 / Final Assembly & Order CTA** — `"THE SIGNATURE NOIR — $18"` pickup order card, interactive dark-mode menu drawer, and SoHo flagship hours/address footer.
- **Edge Caching (`vercel.json`):** Immutable 1-year browser caching (`public, max-age=31536000, immutable`) for `/frames/(.*)` assets and security headers across HTML, CSS, and JS.

## Local Preview

Serve the project root over any static HTTP server:

```bash
python3 -m http.server 8787
```

Then open [http://localhost:8787](http://localhost:8787) in your browser.
