# Wild Bloodlines — alpha.02.20.5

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

## Anatomy and true inheritance pass (alpha.02.20.5)

The Hybrids preview now runs the real breeding function without overriding the resulting magical form. Each parent's form is visible and selectable, and manual breed selections start as Plain; individual randomizers can produce magical parents. Normal transmission never adds a horn or wings absent in both parents. Each feature passes independently, with reduced joint expression to preserve the rare Alicorn progression (4% Unicorn × Pegasus; 10% when one parent is an Alicorn and the other is not; two Alicorns normally inherit both). The two separate new mutation loci, magic.horn and magic.wings, can add or remove their feature only when the inherited mutation rate rolls; the event is logged like any other mutation. There are now 37 loci, still using 0.0001%–0.05% with defaults of 0.005% for missing rates in old saves.

The inherited natural horn/antler gene is retained but normally not expressed when a magical horn is present. Dual horn expression is a 2% chance for newborns with both inherited traits, with a saved boolean (default false for existing saves) and separate poll/forehead roots. All 54 poses contain measured eye centers and distinct horn roots. Natural horns draw beneath the near ear; the magical horn is seated on the forehead, forward of the natural horn and above the eye. Dual parts are slightly reduced to improve spacing.

Zebra and Grévy's stripes follow curved torso, neck, face and leg coordinates while retaining their previous light/dark palette. Kudu stripes taper across the flank and stop before the legs; okapi markings concentrate around the hindquarters and legs. Hooves have solid point shading rather than bands. The outline pass samples interior source shading instead of artificially brightening the inner edge, with shared warm ink. The eyes are modest almond shapes with brown shading and a small subdued catchlight derived from the original eye positions. Pattern geometry remains stylized rather than a hand-painted UV map for every species. No atlas PNG dimensions or save version changes.

## Storybook Realism and movement preview (alpha.02.20.6)

- New neutral-grayscale body artwork for all nine shared body families, six right-facing poses each, packed into 384 × 320 cells; newly illustrated manes, tails and paired upright/swept-back ear poses. Near/far ears still use the same inherited ear gene, with backward posture selected for run and jump. Per-pose attachment coordinates are rebuilt from the new silhouettes. The pre-existing atlas remains a compatibility fallback.
- All 44 breed identities retained. The 16 domestic horse breeds are grouped in the Paddock, and the six wild-caught equines are grouped separately. The other 22 breeds retain their roster groups. Five illustrated reference pages appear in the Collection's Breed guide. The renderable sprites remain modular rather than 44 separately painted six-pose sheets; existing pattern masks and remaining accessory art are reused.
- Hybrids now has Stationary, Walk, Run, Jump, Swim, and Stride pose controls. Changing the pose preserves the current offspring and all of its genes. The selected pose is included in its diagnostic report. The preview has light movement effects, but these are not full frame-by-frame gait cycles.
- No save schema or mutation-rate changes.

## alpha.02.20.7 — Anatomical Assembly

This update replaces the independent accessory placement system with a shared
pose-space mesh. Nine neutral body families each have twelve illustrated poses:
stand, three walk phases, two trot phases, two gallop phases, two jump phases,
and two swim/stroke phases. The game atlas exposes sixteen compatible logical
slots, retaining the original eight slot positions for old-art loading.
Animation selects actual cells rather than moving a still drawing.

Six new absolute anatomy dimensions describe breed proportions and have bounded
defaults and inheritance. A cross inherits intermediate dimensional values from
both parents, expressed against the inherited family body. Humps, neck ruff
volume and hoof feathering deform the source silhouette rather than adding
separate sticker layers. Attachment pivots use the same mesh and are checked
against the body alpha; far ears/tail are underneath the coat, near ears and
forelock are layered over it, roots follow the crest, wings use the shoulder
blade landmark, horns the poll/forehead. Upright and laid-back ears are independently
drawn. Coloring removes exterior light fringe before packing; natural outlines
and painted eye shading are retained. Large organic markings replace the old
periodic pinto/spot masks; founder color tendencies apply to new founders only.

Every new anatomy gene has a per-locus mutation rate using the existing 0.0001%
to 0.05% percent range and a 0.005% legacy default. Saved animals are normalized
without changing schema version 5, creature IDs, budgets, progression or coats.
Hybrids' flag report includes absolute inherited anatomy, effective dimensions,
the active authored pose, the source atlas cell and resolved attachment points.
Rendering is done in a background worker when available, with a main-thread
fallback. The preview remains preview-only, and motion toggles do not reroll it.

Limits: shared families are still illustrations, not a full articulated 3D
skeleton. Fur length/texture and natural horn and wing drawings can receive
further art passes; some breeds still share the same distinctive texture and
silhouette. Swimming artwork depicts stroke positions rather than a separate
water surface. Source images in the user's artwork library are separate from
the packed web runtime assets. `tools/anatomy-sources.json` records their original
generated PNG names and `tools/pack-anatomy.cjs` builds the atlases.

Verification: 44 founder breeds; 1,200 crossbreeding trials; every forced gene
mutation; 66 static rendered samples with no substantial detached components;
six full game atlases with distinct frame hashes for each movement and no
substantial isolated pieces; motion controls preserve the same creature and
flag reports expose anatomy and attachment debugging.

### Whole Models — alpha.02.20.8

Only 13 fully illustrated models spawn: Arabian, Clydesdale, Haflinger, Shetland, Marwari; Plains Zebra, Donkey, White-tailed Deer, Moose, Kudu, Llama, Bactrian Camel, and Okapi. The 44 legacy breed IDs and all player records remain recognized. They map to their closest model (for example Grevy's Zebra shares the zebra body, and Dromedary shares the camel body).

The body donor is exactly one parent; ears, hair, tail, legs, body, humps, and fur remain part of that authored model. The coat donor is independently one parent, including the palette, pattern, pattern seed, scale, and density. Horns and wings are the only separately placed anatomy. Magic traits must be inherited or arise through rare recorded mutation. Inactive modular mutation rates are retained for saves, but excluded from active mutation rolls.

The Hybrids tool exposes four motions (idle, walk, run, swim), offspring-only reroll and all-parent reroll. Jump poses remain available internally to racing. The four-frame gallop plays without scaling between frames, with stable barrel-based positioning. Swim uses two authored body phases with the lower paddling legs occluded by water. The idle loop periodically uses a single raised-foot frame. The whole-model atlas is generated by tools/pack-models.cjs; source filenames and per-frame anchors are recorded in whole-model-sources.json and whole-model-atlas.json. New art is loaded lazily per model. 
