# Wild Bloodlines — alpha.02.20.4

Two recolorable PNG atlases for Pocket Stable. The cells have true binary alpha, neutral white/gray source art, and right-facing side profiles. Body shells have no ears, manes, tails, horns, humps, or wings. The renderer attaches those modules when composing a creature.

- **wildblood_bodies.png:** 1728 × 2160 px, 6 columns × 9 body-family rows, each cell 288 × 240 px. Rows: standard equine, stocky equine, slender hoofed, heavy hoofed, camelid, miniature pony, refined equine, large camel, okapi.
- **wildblood_traits.png:** 1440 × 1296 px, 6 × 6 cells of 240 × 216 px, 36 logical modular parts plus 10 independently layered single-ear subparts.
- **wildblood_atlas.json:** exact source rectangles, per-pose attachment coordinates, curved necklines, and trait pivot coordinates.
- **wildblood-profiles.js:** 44 breed/species defaults, enumerated trait choices, 17 numeric genes with defaults, hard min/max and starting ranges, save normalization and inheritance.
- **wildblood-renderer.js:** canvas compositing, grayscale palette tint, clipped procedural coat patterns, basic anatomical-zone scaling and pose-specific attachment transforms.
- **art.js:** async cache and backwards-compatible 4 × 2 CSS sprite output (288 × 240 per composed frame). If asset loading fails, the old art remains the temporary fallback.

The six authored positions are idle, stand, run, swim, stride and jump; the legacy front-facing slot uses side idle, walk currently uses stride, and both swim slots use the same swim pose. This is a first playable asset test, not yet a multi-frame swim/walk cycle. Foal scale is still the existing CSS scaling, not a separate infant body atlas.

The body atlas uses flat pixel-art frames with piecewise anatomical scaling, so extreme shapes may still need visual adjustment. Coat markings are generated and clipped to each body pose; the first-pass anatomical maps are not hand-authored exact per-limb UV maps. Trait placement is intended to be tested with the Hybrids preview.

Hybrids is preview-only. Choose or randomize two parents and reroll offspring with those parents. Flag a hybrid to show a copyable report with parents, trait choices, shade, pattern seed and numeric genes, which are also stored in the current browser (last 20 flags). Reports do not alter the player's herd or economy. Existing save version 5 remains supported: absent or invalid numeric gene fields use conservative defaults or bounded values; absent appearance slots use breed defaults, and intentional null slots remain null.

## Spontaneous genetic mutations (alpha.02.20.2)

Each creature has 35 independent, inherited mutation rates: 17 morphology genes, body template and nine appearance slots, six potential stats, temperament, and coat. All values are stored as percentages, with a minimum of **0.0001%**, maximum **0.05%**, and legacy default **0.005%** per locus per birth. New founders receive log-uniform rates; offspring inherit each between their parents' values on a logarithmic scale. Rates are bounded and restored for old saves without changing the save version.

After ordinary inheritance, each locus rolls once at its inherited rate / 100. A successful mutation changes the inherited value within its legal bounds and records the locus, before and after values, exact probability, and whether it was simulated. Numeric changes can be positive or negative. Categorical mutations can add, remove, or exchange an available trait; a coat mutation selects a different natural coat. Existing magical-form and magical-coat rules are unchanged. Mutation rates and birth records are available in the creature's genetic details and Hybrids flag reports. The displayed aggregate chance is the probability of at least one independent mutation among the 35 loci (not an additional roll).

Hybrids offers a clearly marked test-only simulation that forces a single mutation on the currently generated hybrid without changing parents, other genes, the real breeding odds, or the player's saved herd. Each simulation starts from the original offspring, not from the previous simulation. Normal Randomize hybrid continues to use real spontaneous mutation probabilities.

## High-detail sprite and mane pass (alpha.02.20.3)

Both atlases are packed at 3× their original dimensions directly from the higher-resolution neutral source artwork, not enlarged from the old 96 × 80 game sprites. The 4×2 CSS layout and aspect ratio are unchanged, with 288 × 240-pixel composed frames (1152 × 480 output). The renderer retains continuous grayscale source shading, more delicate coat flecks, and a warmer neutral horn/antler tint. For each authored body pose the metadata now stores a sampled silhouette neckline from withers to poll. The mane source is warped along that neckline, after morphology transforms, with a small overlap so it stays attached; longer mane varieties drape across the neck. The actual hair designs are still shared across breeds. Hybrid previews are larger and use smooth downsampling; small race sprites remain pixel-art style.

## Attachment and shared-outline pass (alpha.02.20.4)

All 54 authored body poses now define a separate upper shoulder-blade wing root, rather than using the lower general shoulder anchor. Pegasus and the larger Alicorn wings remain open. The five logical ear designs retain their existing genetic IDs and defaults, but each has two individually packed ear sprites: the far ear renders behind the body and mane, the near ear after the mane. The two ear roots are independently mapped through the body morph transform. The renderer applies the same warm dark ink palette and a common nominal source contour width to shells and detachable traits, preserving internal shading; final contour thickness can still vary with inherited feature scale and anatomical deformation. Existing ear art was separated and repacked rather than entirely redrawn. No save schema, mutation rates, breed selection, or economy changes.
