# Stadium realism pass — December 2026

The protected geographic base is still the original OSM stadium plot
([496076065](https://www.openstreetmap.org/way/496076065)), accepted Overture
building polygons, and the 2026 Sentinel-2C track fit. This iteration changes
appearance and selected approximate fixtures, not geographic data or road
alignment. Original Three.js geometry is used throughout. No third-party
photographs, video frames, logos or textures are added to the game.

## Evidence compared with the previous model

| Source | Observed feature | Change / confidence |
|---|---|---|
| [District completion booklet, 2024, PDF pp. 61–62](https://cdn.s3waas.gov.in/s3c0f168ce8900fa56e57789e2a2f2c9d0/uploads/2024/08/2024081658.pdf#page=62) | New synthetic track, drainage, football field and green perimeter chain-link. Gallery has a wide red-painted lower tier, raised balconies, center stairs and end steps, white lower facade, three-color deck band *below* upper seating, grey sheet roof, orange Y-shaped heads of white columns, green bases, and a window strip along the upper rear wall. | Model rebuilds both levels and the roof structure independently. Preserves mapped west stand and model-estimated height; internal bay widths, stair counts, door positions and precise levels are visual estimates. |
| [Eedina's 15 August 2025 report from this same venue](https://eedina.com/karnataka/committed-to-the-all-round-development-of-kolar-district-minister-b-s-suresh/2025-08-15/) | The accompanying photo independently shows the orange Y-shaped column heads, white shafts, roof beams, ribbed dark underside and upper rear clerestory after renovation. | Recreate original beam and panel geometry. Temporary celebration drapery, people, and banners omitted. |
| User-supplied [stadium short](https://youtube.com/shorts/-_-UjaRdCAc) (public preview stills) | Tall slender light masts around the track, including visible ladder rungs, maintenance platform, two horizontal light banks; low green wire fence; broad grey paved concourse; field and opposite stone tiers. | Four representative masts on the paved track exterior, with ladder and light fixtures; approximate arrangement and 19.5 m poles, **not** a verified count, coordinate or height. Concourse and fine green mesh rebuilt. Light bases have collision shapes. |
| User-supplied curved grey stone seating photo | Substantial grey-blue rough stone steps and block joints, mature tree crowns beyond. | Keeps the six estimated stone tiers and their physical placement; gives stone a cooler grey palette and fills the broad paved apron between fence and seating. Trees remain behind the upper tier; old canopy data coinciding with hardscape does not render. |
| User-confirmed stadium boundary and road-facing gate requirement | Plot must have a boundary and actual entrance. | Gray block-masonry treatment and narrow illustrative gate retained. This is a generic construction interpretation, **not** a verified design of the current gate. |

## Uncertainty and research exclusions

- Kolar venue is not the separate KGF, Malur, Mandya or Rajasthan stadium.
  Honda's KGF stadium entrance photographs do not establish this stadium's gate.
- The old 2017 district stadium work and older photographs predate the 2024
  renovation. The current gate facade and even the opening's exact location
  still need a recent direct exterior reference. The seven-metre game opening
  remains explicitly provisional; no fabricated arch, crest, gatehouse or
  wording has been added. No private access claim is made.
- Stadium ancillary building polygons are retained, not interpreted as residential
  houses. Unknown-height detections stay unextruded. One special conflicting
  source detection, `overture:c8790b6a-e4ef-43a2-8703-a7e5dd704a18`
  (Google Open Buildings polygon about 9.6 × 17.9 m immediately track-side of
  the west stand, 2023 estimated height 6.33 m), previously rendered a solid
  box concealing almost half the main gallery. The 2024 district completion
  photographs show the unobstructed red seating and balconies across this
  frontage. Treat the separate roof/structure detection as review-only in
  the current scene: keep the original record but skip its standalone
  extrusion and collider. Its earlier real use and exact post-renovation
  extent are unknown, not grounds for deleting the source.
- Unmeasured goal net dimensions, paving joints and other details are
  ordinary procedural visualization, not geographic evidence.
- The district photo page and public preview stills were inspected directly.
  Full video playback and a surveyed lighting/entrance plan were unavailable.
  No restrictive imagery was reused or traced into map data.

## Verification

`node tools/test_stadium_terraces.mjs`, `node tools/test_stadium_entrance.mjs`
and `node tools/test_stadium_realism.mjs` check mapped plot containment,
terrace avoidance of accepted footprints, functional gate clearance,
physical mast bases, gallery deck band, hardscape exclusion and the batched
geometry budget. Open the game and select Explore → Visvesvaraya Stadium,
Stadium · Antaragange frontage, Stadium · entrance, or Stadium · west
stands for driving views. For a closer look, the upper-deck structure and
stone concourse are best viewed from within the stadium visualization.
