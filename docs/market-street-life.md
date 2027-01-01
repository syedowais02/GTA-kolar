# MB Road street-scale detail pass

This pass extends the existing KSRTC–Gangamma 672 m road corridor without
moving its OSM carriageways, changing source roof geometry, or adding
a fictional cadastral survey. The dated street evidence and attribution
are in [mb-market-corridor.md](mb-market-corridor.md).

The January 2023 KSRTC approach imagery shows mixed-use ground-floor
stores, parked motorcycles, concrete curbs and commercial signs.
Kumbarpet's January 2023 west-facing panorama shows a cart, shop canopies,
bare yards and service frontage; its east-facing counterpart shows
shuttered stores, electronics/auto trades and divided road. The dated
2026 theatre-area imagery also supports small electronics and auto
business frontage. These references support the *typology*, not the
specific position of today's movable objects. No Street View pixels,
photographs or copied logos are included.

- Build patch-by-patch grade-fitted forecourts in clear roadside space,
  with concrete, soil and gravel colors according to proximity to roofs,
  instead of extending a single sidewalk width through buildings.
  Retain the source-derived existing kerb, disconnected junctions and
  doorway aprons. All nine candidate points per cell must clear the road
  and nearby roof polygons, and the theatre/burial scenes are excluded.
- Add illustrative stock by frontage category: repair tyres, generic
  appliance displays, textile racks, tea counters, produce trays, boxes
  and signage. Only a source-facing, projection-clear frontage can
  receive such a stand. Its footprint stays clear of the mapped road,
  source roofs, other street detail objects, parked motorcycles and
  poles. Keep stock by the jamb, not across the shop's centre.
- Add individually varied low-poly pedestrians, bicycles, sacks,
  greenery and a small number of handcarts in qualifying roadside
  forecourts; people and vehicles are scenic, not surveyed residents
  or traffic records. Inspection covers are illustrative street
  fixtures, not confirmed mapped sewer positions or drain geometry.
- Ground and props are baked into separate 96 m streamed batches,
  with original shared texture grain and vertex colors and a narrower
  retention radius for nearby detail. No per-prop runtime network
  request, image download or individual mesh/draw call is introduced.
- The facade atlas now varies the upper wall's masonry treatments,
  spandrels, ventilator screens, window shades, security bars, painted
  condenser units and Kannada/English category lettering. Selected
  clearance-safe bays receive economical physical utility boxes,
  conduits and AC units. The lettered shop names retain their existing
  source-association uncertainty. No additional storey or building
  footprint is created. These architectural details are interpretations,
  not a measured inventory of individual fixtures.
- Poorvika's plain-text identity/nearby commercial frontage is
  supported by its [official branch listing](https://www.poorvika.com/stores/kolar/kolar/bkol).
  The reference for the orange storefront fascia and white/cream
  neighboring piers is May 2023 public street imagery at the area of
  13.1372125, 78.1299007. The palette is original artwork inspired
  by the dated visual evidence; exact tenant bay and current façade
  have not been independently surveyed.

Dedicated test tools/test-market-street-life.mjs checks the local source
footprint set, road and roof clearance, finite geometry and tile budgets.
On 288 surrounding roof records: 2,930 surface cells, 147 candidate
scenic objects, 42 candidate utility covers, 27,693 sampled road/roof
clearance tests, 41,976 added triangles and 6,206 maximum per tile entry.
Actual scene planning additionally excludes pre-existing parked
motorcycles and poles, so final counts are smaller. This is a CPU geometry
test and does not establish GPU frame rate or mobile rendering performance.

Kannada signs use a local WOFF version of Noto Sans Kannada Bold (SIL OFL
1.1; see `public/art/KANNADA-FONT-LICENSE.txt`), preloaded in parallel with
map assets with a bounded optional wait. English signage uses the system
sans-serif face. No remote font call is required.
