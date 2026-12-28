# KSRTC entrance and attached platform renovation

## What was corrected
The earlier model put an orange sign on the access spur, detached from the station's shelter. The new entrance is a cream-and-orange wing physically connected to the blue-roofed road-side platform, with a clear central pedestrian concourse and anonymous shops opening under the shelter. The external frontage has a flat projecting overhang, orange upper and white lower Kannada fascia, a raised orange inset, cream columns, recessed dark grille panels, dark windows, an anonymous ATM recess, and an asymmetric row of short bollards. The platform interior has grey metal roof undersides, rust-colored trusses, dark blue lattice columns with yellow/green/yellow painted bases, a single original Platform 1 sign, benches and unbranded snack/accessory merchandise. Bus loading stays on the open apron side. No real merchant names, logos, copied faces or photos are included.

## Observed versus interpreted
Two user-supplied station photographs and the user's firsthand correction are the best evidence of the connected entrance block and shops beneath the blue shelter. The following public source preview frames corroborate the major forms:
- [KA-07, February 2025, approximately 44 s](https://www.youtube.com/watch?v=ExyJMR3T-Ek&t=44s): entrance forecourt, bollards and vendors.
- [KA-07, approximately 56 s](https://www.youtube.com/watch?v=ExyJMR3T-Ek&t=56s): orange/cream fascia and central approach.
- [KA-07, approximately 64 s](https://www.youtube.com/watch?v=ExyJMR3T-Ek&t=64s): covered concourse and shutters.
- [KA-07, approximately 84 s](https://www.youtube.com/watch?v=ExyJMR3T-Ek&t=84s): steel truss canopy and signage.
- [KA-07, approximately 126 s](https://www.youtube.com/watch?v=ExyJMR3T-Ek&t=126s): lattice columns, boarding and waiting.
- [KKRTC RAICHUR VLOG, December 2025, approximately 5 s](https://www.youtube.com/watch?v=ZzxVbLaSV3o&t=5s): independent frontal fascia view.
- [KKRTC RAICHUR VLOG, approximately 85 s](https://www.youtube.com/watch?v=ZzxVbLaSV3o&t=85s): open bus yard and long blue/cyan roof edge.

These are visually inspected low-resolution platform-generated timeline previews, not independently surveyed locations or continuous video playback. Upload dates are known; capture dates are not. The user photos were reference-only. No photo or preview image files are redistributed. All new geometry and lettering are original.

The road-facing shelter is anchored to mapped OSM way 496076058 inside premises 496076059 (ODbL, OpenStreetMap contributors), using the existing layout in public/landmarks/ksrtc-layout.json. The frontage attachment, 10 m clear opening, proposed wing depth and width, positions, shop counts and scenery are plausible game-model estimates from photos and the observed shelter topology. Exact surveyed block outline, frontage heading, store allocation, bay number/count, and modern entrance position remain unverified. There is no claim that the map independently confirms the new extension geometry, or that autos enter the pedestrian concourse. All existing mapped service roads remain unchanged; the internal game endpoint is still a design assumption.

## Validation
Run `node tools/test-busstand.mjs` from the repository root after installing dependencies. It builds the real station module, checks that scenic shops and buses exist, checks collision-free passage from the estimated opening to the shelter, then samples mapped roads at 0.5 m intervals for station model obstacles. This is the same module created by the game world, not a separately rendered mockup.
