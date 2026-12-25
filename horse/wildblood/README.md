# Wild Bloodlines — alpha.02.20.0

Two recolorable PNG atlases for Pocket Stable. The cells have true binary alpha, neutral white/gray source art, and right-facing side profiles. Body shells have no ears, manes, tails, horns, humps, or wings. The renderer attaches those modules when composing a creature.

- **wildblood_bodies.png:** 576 × 720 px, 6 columns × 9 body-family rows, each cell 96 × 80 px. Rows: standard equine, stocky equine, slender hoofed, heavy hoofed, camelid, miniature pony, refined equine, large camel, okapi.
- **wildblood_traits.png:** 480 × 432 px, 6 × 6 cells of 80 × 72 px, 36 isolated modular parts.
- **wildblood_atlas.json:** exact source rectangles, per-pose attachment coordinates, and trait pivot coordinates.
- **wildblood-profiles.js:** 44 breed/species defaults, enumerated trait choices, 17 numeric genes with defaults, hard min/max and starting ranges, save normalization and inheritance.
- **wildblood-renderer.js:** canvas compositing, grayscale palette tint, clipped procedural coat patterns, basic anatomical-zone scaling and pose-specific attachment transforms.
- **art.js:** async cache and backwards-compatible 4 × 2 CSS sprite output (96 × 80 per composed frame). If asset loading fails, the old art remains the temporary fallback.

The six authored positions are idle, stand, run, swim, stride and jump; the legacy front-facing slot uses side idle, walk currently uses stride, and both swim slots use the same swim pose. This is a first playable asset test, not yet a multi-frame swim/walk cycle. Foal scale is still the existing CSS scaling, not a separate infant body atlas.

The body atlas uses flat pixel-art frames with piecewise anatomical scaling, so extreme shapes may still need visual adjustment. Coat markings are generated and clipped to each body pose; the first-pass anatomical maps are not hand-authored exact per-limb UV maps. Trait placement is intended to be tested with the Hybrids preview.

Hybrids is preview-only. Choose or randomize two parents and reroll offspring with those parents. Flag a hybrid to show a copyable report with parents, trait choices, shade, pattern seed and numeric genes, which are also stored in the current browser (last 20 flags). Reports do not alter the player's herd or economy. Existing save version 5 remains supported: absent or invalid numeric gene fields use conservative defaults or bounded values; absent appearance slots use breed defaults, and intentional null slots remain null.
