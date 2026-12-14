# MAJD

The refresh reuses the locked OpenFront revision and MAJD simulation extensions.

- `scripts/brand/`, `brand.py` and `render-preview.ts` serve the approved cover, app icon, Tajawal font and responsive theme.
- `majd-expansion.mjs` updates the existing home, modal and economy components. Local saves reuse the engine snapshot and resume flow. Solo mode, bots, alliance logic, missile balance, terrain and Middle East map generation retain their existing implementations.
- Arabic overrides cover frequently used setup, resources, units, notifications and save labels. Other upstream labels can still fall back to English.
- The new client was built and checked against the existing deployed map binaries. Mobile Chromium started a match and exported and reimported its snapshot using software WebGL with a test-only renderer shim. Vitest covered map layer controls, the attack slider and combat math.
- Outstanding scope includes device GPU profiling on Safari, additional map displays and new aircraft or armoured unit mechanics. The current engine does not model those units.
