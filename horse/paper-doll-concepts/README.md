# Paper Doll — alpha.02.21.0 staging checkpoint

## Implemented in the staging build
- 34 active breed IDs in Equine (22), Cervid (7), Camelid (5). Domestic/wild encounter labels remain separate.
- Retired historical profiles (including Okapi, antelope and Pronghorn) remain readable; existing IDs, stats, experience and raw genetic traits are preserved. They are excluded from new encounters and breeding. Save version 5 remains supported; new fields normalize on read.
- Both parents must share a group. Offspring inherit one parental breed's anatomy intact, independent coat pattern, height in cm (mid-parent with small variation), and ancestry proportions. Legacy shape genes stay stored but no longer distort anatomy. New structural mutations are restricted to a group's native trait pool.
- The renderer selects a native anatomical template and validates opaque contact of each attachment against the body. Uncalibrated inherited structural variants remain genetic but are not expressed visually. Coat patterns are constrained by group. Physical height scales the entire composite about the ground line; oversized features can trigger a reported fit cap. Magical forms remain present under existing transmission rules.
- Hybrids changes other parent to a compatible group when switching group manually, preserves randomized child across motion changes, and exposes group/height/lineage and raw versus displayed traits in diagnostics. Breeding UI disables incompatible stallions.

## New concept sheets (flattened reference previews, not loaded by the game)
- family-concepts.webp: original complete horse, cervid and camel bodies in four indicative poses. These demonstrate coherent whole-creature anatomy; some top and bottom margins are too tight and the motion poses are not sufficient to establish a gait.
- arabian-12-pose-concept.webp: original cozy complete Arabian with integrated hair and ears. Art direction and silhouette reference. Not production: the nominal swimming poses resemble running, and a single 12-pose grid is not a validated continuous gait cycle. The original transparent sources (retained separately) contain low-alpha background pixels which need a controlled sprite export/matte QA.

## Source reference and motion audit
References used to evaluate the existing and proposed art:
- Muybridge in Motion, photographic series (horse, deer, camel): https://nulib-ds.github.io/muybridge/
- Muybridge, Descriptive Zoopraxography, canter and gallop: https://archives.upenn.edu/wp-content/uploads/2018/01/muybridge-descriptive-zoopraxography.pdf
- Bactrian camel racking, 16 photographic frames: https://commons.wikimedia.org/wiki/File:Muybridge_Camel_Racking.gif
- Dromedary locomotion: https://doi.org/10.1111/j.1469-7998.1974.tb03144.x
- Walk, trot, pace, canter and gallop footfall guide: https://www.animatornotebook.com/learn/quadrupeds-gaits

The existing atlas is still *not* locomotion-accurate: only two authored run phases and three walk phases, repeated across body families. The camel illustration is too squat and the run reads as a generic gallop; neither concept shows a complete lateral pace. Deer bounding needs individually observed takeoff, suspension and landing; swimming requires distinct underwater recovery and propulsion. A passing attachment test does not establish realistic gait or visual quality. The existing atlas remains the staging renderer's temporary art source. A complete species-specific animation and all necessary fitted accessory variants are required before merging.

## Production asset target
Author complete native anatomy per breed (not nine generic family silhouettes). For each distinct gait, use 8–12 or more discrete, correctly sequenced and consistently scaled frames. Store the frame's body, separate coat mask, far/near ear roots and orientation, mane/forelock masks fitted to its exact crest, tail root, antler/horn skull socket, shoulder-wing socket and a validated draw order. When a cosmetic variant is not calibrated to that template and frame, use the native version; never stretch or snap onto another limb. Export transparent tightly masked assets with consistent padding, orientation, ground alignment and stable body reference height. Check variants breed-by-breed at normal and slow speed against actual motion photographs/footage, including transitions. Different species deserve different gait sets. Long-term: a per-breed atlas/variant manifest rather than the current shared family files.

## QA
- Run node tools/check-paper-doll.cjs (requires @napi-rs/canvas): all 1,156 breed combinations; 598 cross-family rejection cases; 34 founders' standing sprites; six complete 16-cell atlases; uniform height ratio, legacy migration, encounters, lineage and attachment connected-component check.
- Run node tools/check-motion-art.cjs (requires @napi-rs/canvas): additional magical/native/legacy cases and distinct motion art.
- Run node tools/test-hybrid-ui.cjs: simulated DOM and interaction handlers.
- Run node tools/test-paper-doll-browser.cjs with a local HTTP server on port 8765 and working Playwright Chromium (CHROMIUM env path optional). This environment's browser binary was missing; real browser test is not verified yet.

Release status: **draft only; do not merge/deploy until real browser and full species animation checks pass.**
