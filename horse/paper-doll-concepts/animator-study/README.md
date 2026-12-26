# Animator-first motion study

Draft experiment only — no runtime game or sprite-loader changes.

The previous generated 12-frame GIFs were rejected for jitter: they redrew the same subject in each cell, rather than animating a persistent body. This experiment uses a single original cel-style character whose body, hoof paths, shoulder/hip sockets, fixed-length articulated legs, neck angle, ear positions and hair arcs are evaluated continuously. Far and near limbs retain a consistent draw order. The illustration is intentionally a rough animation test; the final storybook art should be richer and breed-specific, with the working motion reused rather than independently regenerated.

- Trot: opposite diagonal pairs, 41% support phase and a short suspension.
- Gallop: staggered hind and fore contacts; gathered suspension, with independent limb trajectories.
- Smooth periodic movement, stable limb lengths, no frame-by-frame anatomical regeneration. Motion types are illustrative, not a biomechanical reproduction.
- Tested 120 phases per gait for fixed segments, loop closure, contact height, safe margins and a single connected visible silhouette.
- Reference inspiration: Muybridge's 1887 [Annie G. galloping](https://www.nga.gov/artworks/167044-plate-number-626-annie-g-galloping), not traced or included.
- Open index.html via a local static web server for play, pause, speed and phase scrubbing. Automated canvas tests: `node tools/check-animator-study.mjs` with @napi-rs/canvas installed.
