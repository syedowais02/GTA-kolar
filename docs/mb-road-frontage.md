# Clock Tower to KSRTC: frontage reconstruction pass

This is the existing approximately 867 m playable route, not a new road or
an assertion of a complete present-day inventory. The resident wanted real
building shapes, local street character, and **fictional shop names**.

January 2023 street-level views were inspected along Clock Tower, gumbaz
gateway/early divided carriageway, the bend and commercial shops, middle
MB Road with its leafy/drainage-side gap, larger mixed-use and office
buildings, and the crowded bus-stand approach. Earlier KA-07 station videos,
resident photos and the previous delivered [Mission 1 evidence](landmarks.md#mission-1-street-references)
provide separate corroboration. Street-level imagery is reference-only:
there are no copied photographs, screenshots, logos, advertisements,
individuals, or traced Google-derived geometry in the game. The imagery is
dated and cannot prove that all shops still exist, their tenancy, or exact
doorway/awning dimensions.

## Source geometry and art

- Use the existing licensed real-coordinate buildings and mapped roads,
  including the prior pilot and station layer. A bounded 62 m route
  corridor suppresses synthetic lot houses, retaining existing source
  footprints and the bespoke landmarks. The new ODbL extract
  [street-detail-roofs.json](../public/mission1/street-detail-roofs.json)
  adds **two** selected source roof records with model heights where
  coverage was missing. It keeps six conflicting or unknown-height roofs
  in review, not rendered as invented structures. Source record IDs and
  height provenance are preserved. Climate/height model detections are
  not surveyed buildings. Prior pilot and route already cover much of
  the corridor; preserve them rather than duplicating roofs.
- [street-detail-fronts.json](../public/mission1/street-detail-fronts.json)
  has 111 road-facing facade bays selected from source footprint edges,
  with 14 category associations suggested by nearby licensed anonymous
  place points, 36 illustrative commercial facade bays, and 61 neutral
  residential-style facade bays. Associations indicate plausible host
  edges, not a verified business-to-doorway match. Unidentified facades
  are clearly illustrative, not newly created business records.
- Individual fictional name signs, roller shutters, open market counters,
  office glass, posts, awnings, house doors/windows, masonry rails, roof
  details and original seeded color variation are authored from code.
  No real brand/name is used in the new shop labels. Decorative parked
  two-wheelers and goods are kept in clear roadside pockets and scenery
  only; approximate prop counts and locations are not a traffic survey.
- Three original rooftop hoardings remain. The inferred 37 utility posts
  and overhead wires from the initial pass were removed after resident
  feedback. The unverified high masts beside Clock Tower were omitted too.
  Standalone bridge lights are sparse and kept clear of mapped lanes.
  No geographic source points have been deleted.
- [165 additional historical canopy samples](../public/mission1/street-detail-canopy.json)
  from the existing 2019-04-25 Meta/WRI CHMv2 crop outside the 506 m pilot,
  excluding roads, roofs and station yard. They represent modelled canopy,
  not current surveyed trees.
- The source-based road grade (smoothed 30 m DEM, not exact street levels)
  is documented separately in [mb-road-terrain.md](mb-road-terrain.md).
  Facades, roofs, foliage and scene props share the local terrain height.

Attribution: © OpenStreetMap contributors and Overture Maps Foundation,
ODbL 1.0 for buildings and roads; [building sources](../public/pilot/BUILDING_SOURCES.md).
Anonymous place-category evidence retains original source IDs and source
licences in the association list; [CDLA/CC0/Apache notices](../public/mission1/ATTRIBUTION_ROADSIDE.md).
Historical canopy © Meta/WRI CHMv2, CC BY 4.0; [notice](../public/pilot/CANOPY_LICENSE.md).
No imagery or protected textures redistributed.

Regenerate these local data layers using the previously delivered licensed ZIP and evidence package:

```bash
python tools/mission1_detail.py /path/to/KOLAR_DIGITAL_TWIN.zip /path/to/KOLAR_M1_EVIDENCE
node tools/test-m1-detail.mjs
```

The regression checks source identities, unique invented signage, physical
road clearance, bounded lot suppression, finite geometry and historical
canopy exclusion. The original driver route and graph remain; no navigation
to unverified stores or new driveway access is asserted.

## Road-facing pass (Dec 30)

The scope is only the immediate 26 m corridor on both sides, clipped to
actual road and roof geometry. [MB Road roadside layer](../public/mission1/mb-roadside.json)
contains 74 left/right first-row frontage records, 71 clipped patches
(210 triangles), and 38 source-frontage apron locations. These are a
bounded inventory, not a verified modern door-by-door survey. The
2021 ESA WorldCover v200 10 m model has genuine tree, grass, crop and
bare-ground classes; after clipping roads, roofs, Clock Tower, bespoke
yard/shops, bank and bus-station bounds, those classes guide ground
materials. The classified crop pixels do not establish active current
fields or individual field borders. Refer to the [dataset and licence](https://doi.org/10.5281/zenodo.7254221);
© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel
data (2021) processed by ESA WorldCover consortium; CC BY 4.0.
OpenStreetMap and Overture footprint/road data remain ODbL 1.0.

Commercial frontage apron patches, fictional signs and small crates,
placards and scattered litter are original scenic dressing, not
surveyed shop inventories or real garbage dumps. The January 19 2025
Vijayavani report distinguishes the waste at the **old** bus stand tower
from Clock Tower circle, which it describes as clean. There is no
verified current dump location on this route. We do not invent one or
put waste at the Clock Tower. The 2018 and 2025 bus-station footage
supports the already-modelled maroon shelter, platform, vendors and
vehicle frontage. No new deep neighbourhood structures.

Outdoor advertising inventory:
[10xmt Kolar](https://10xmt.com/City/Kolar) lists near-KSRTC/M.B. Road
hoardings 1710 (60 × 20 ft) and 2212 (15 × 20 ft). Those dimensions and
locality inform two fictional panels on source roofs, not verified
advertiser roof assignments. The photos are reference only; ad artwork
is original, not copied. No Google Street View pixels or road geometry
are redistributed. Fresh Street View access was blocked by a challenge;
earlier dated street observations and licensed source geometry were used
instead. Exact current frontages, litter, hoarding hosts and crop status
remain field-check items.

Browser budget: one merged mesh per surface kind, modest 210 source
ground triangles, existing shared material textures, instanced small
props only within the existing 150 m detail range, source temple streamed
with the existing landmarks. No additional photo/model downloads.
