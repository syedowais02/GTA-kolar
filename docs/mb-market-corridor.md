# KSRTC → Gangamma / Barline market corridor

Scope: 672 m along the mapped MB Road (SH99) carriageway, beginning at the
new bus stand / Kalamma Street junction and ending at the Gangamma–Barline
junction. Both roads are preserved: OSM ways 133159111 and 792443180.
The independent Kalamma Street, temple and Bilal route work remains intact.

## Source evidence and limits

- The existing Kolar digital-twin archive supplies 71 additional
  roadside roof outlines, source height estimates, and 34 nearby commercial
  point/category candidates. The original data and licenses are preserved in
  the new JSON; buildings include 24 review-supported approximations, including a physically present Jawa showroom whose roof candidate lacks a measured height. Heights are Overture ODbL-1.0 / Google Open Buildings
  AI-estimated height data as documented in the existing archive. OSM road
  geometry is ODbL. The 27 height or clearance conflict candidates remain
  review-only rather than becoming invented buildings.
- 118 outward-facing commercial façade bays are computed from 55 mapped
  buildings, on both sides of the street. This is not an inventory of 118
  surveyed operating businesses. Eighteen real names are associated with
  plausible façade bays from dated street-level signs and area listings;
  individual bay positions and current tenancy need a local field check.
  Remaining bays have generic shop-type signs. Specific businesses are not
  implied farther down the side lanes.
- Venkateshwara Theatre is the Raja Nagar/MB Road theatre, not similarly
  named cinemas elsewhere in Kolar district. The [public place listing](https://www.google.com/maps/place/Venkateshwara+Theatre,+88,+MB+Rd,+behind+Kolar,+Raja+Nagar,+Kolar,+Karnataka+563101/@13.140294,78.1321676,18z/data=!4m6!3m5!1s0x3badf092a2d82991:0xe703f3bb8acc173e!8m2!3d13.140443!4d78.1323461)
  and independent [listing](https://datagemba.com/p/v/in/movie-theater/kolar/NDQ5MDgx)
  correspond to the same area; the former point is adjacent to Overture
  source roof eedb4359-9242-4d28-92b5-92fddcf9c187, 575 m² and 6.68 m estimated.
  The [August 2026 north-looking photo](https://www.google.com/maps/@?api=1&map_action=pano&pano=sh6av4qfT1RJAyRqVrWLWA&heading=340&pitch=0)
  shows the cream rounded lobby wings, peach central panel, tall rectangular
  windows, green gated portal, faded signs, worn yard and metal fence.
  The exact depth, frontage profile and closure status are not surveyed.
- [Theatre south-facing businesses, Aug 2026](https://www.google.com/maps/@?api=1&map_action=pano&pano=sh6av4qfT1RJAyRqVrWLWA&heading=175&pitch=0):
  BS Mobiles, electrical/auto shop signs, tall glass-front commercial block.
- [KSRTC approach, Jan 2023](https://www.google.com/maps/@?api=1&map_action=pano&pano=EpEWgM2tLxMa2KBtGhQonw&heading=35&pitch=0):
  ground-floor electronics/pharmacy and multi-storey mixed-use structures,
  billboard frames, forked double-arm lights, worn curbs and parked bikes.
- [Kumbarpet, Jan 2023 east](https://www.google.com/maps/@?api=1&map_action=pano&pano=m2f0QBNgO1jC5MFdsf21MA&heading=137&pitch=0)
  shows Ashok Electricals, Zain Automobiles, shuttered small units, an open
  ground plot and a black/yellow concrete divider.
  [West](https://www.google.com/maps/@?api=1&map_action=pano&pano=m2f0QBNgO1jC5MFdsf21MA&heading=290&pitch=0)
  shows City Links, a corrugated service canopy, a cart, telecom mast and
  open bare yard. These are qualitative references only.
- [Just Bake official branch](https://www.justbake.in/kolar-store-justbake-53),
  [Honda repair dealer directory](https://www.newindia.co.in/garage-list/garages-bangalore),
  [City Mehfil restaurant site](https://cm1.syntrobit.com/) and public business
  address listings support the existence and broad location of several
  recognisable businesses. They're not live opening status or affiliation
  claims. Store association is approximate even where a name is readable.

All 3D meshes, signs, textures and billboards supplied here are original.
Street View pixels, photographs, logos and proprietary base-map imagery
are not shipped, copied into textures, or scraped. No Google Maps API or
runtime network dependency was added.

## Runtime

A 108 KB local JSON and per-bucket merged relief meshes are added. The theatre
is a separate streamed landmark; the strip uses the existing facade atlas
and streaming systems. Concrete divider geometry is limited to 495 small
pieces that clear the two roadways and intersecting side roads. Source
footprints and the theatre ring are shown on the map, with approximate
named storefront markers in detailed view. The existing road graph is
unchanged. The theatre yard uses scenic weathering, not a measured litter
inventory.

Automated checks verify finite geometry, facade projection clearance, the
median envelope and 2,987 lane centreline collision checks; the 52,133
added triangles are spread across streamed tiles. Real-device GPU
performance is not established by the CPU mesh test.


## Riti bend, Jawa and burial ground extension

- The [Jan 2023 1 MB Road panorama, northwest](https://www.google.com/maps/@?api=1&map_action=pano&pano=AYQiMVn8OrmeZt2okU69pQ&heading=330&pitch=0)
  directly shows Manappuram Riti Jewellers at the bend: charcoal panel
  façade, bright yellow/red lettering, horizontal white slats and a
  decorative white panel. The source roof 6b54ec20-ccfb-49f9-8b9d-4b23410a104b
  is clipped away from service-road way 792526078; the full original ring is
  retained in provenance. [Opposite-facing panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=AYQiMVn8OrmeZt2okU69pQ&heading=71&pitch=0)
  confirms the Honda red fascia opposite the hotel/electronics row, including
  Moon Star Hotel and dated Unilet signage. Current tenant names may vary.
- [Jawa Yezdi official dealer](https://dealer.jawayezdimotorcycles.com/locator/kolar/Raja-Nagar/jawa-yezdi-motorcycles-affine-automotives-in-Raja-Nagar-kolar--7aHuSI/home)
  confirms Affine Automotives near Manappuram Gold. The public [place listing](https://www.google.com/maps/place/Jawa+Yezdi+Motorcycles+-+Affine+Automotives/@13.140374,78.1307619,19z)
  shows the adjacent glass-front showroom, pin 13.140374, 78.1307619.
  Candidate roof 572c9e7f-1c60-4932-923a-f5185f833e93 has no source height;
  the conservative 4m height is illustrative, the source roof is clipped to
  maintain the mapped service lane.
- Road 792185986 is the northwest side road from the MB Road bend. The
  first split at [451.1,-914.1] joins 792127904. The former scene's DSM
  boundary fade made this road flat and then artificially uphill.
  Reusing the underlying Copernicus sample gives ~1.54 m modeled descent
  over the first 29.3 m and a further decline toward the burial-ground
  approach. This is an estimated grade, not a surveyed slope angle.
- [Muslim Burial Ground public listing](https://www.google.com/maps/place/Muslim+Burial+Ground/@13.1414256,78.1303614,18z)
  confirms Raja Nagar, plus code 44RJ+H4H. The place photo shows low stone
  or green-painted rectangular grave surrounds and dry earth in shade.
  No licensed cadastral cemetery polygon was available; the scene uses a
  conservative approximate open-ground patch near the pin clipped clear
  of mapped roads and source roofs, 106 illustrative low grave enclosures,
  ten scenic canopy samples, no actual identities, grave locations,
  inscriptions, measured boundaries or invented entrances. The number
  and placement are illustrative, not a burial inventory.

Only original exterior geometry and procedural materials are used; source
photos are visual references and are not distributed.

## Second-pass realism and alignment revision (January 1, 2027)

Following the resident's correction, retain the previous source IDs and
tenant uncertainty, rather than expanding/moving buildings by visual guess.
A second source coverage pass (`tools/market_coverage.py`) adds 15 licensed
roof polygons in the first-row context: 12 have their original source
heights, three high-confidence existing roof polygons are missing height
data and use an explicitly modeled neighboring-height estimate. Six
generic street-facing bays extend the coverage, making 86 added roofs and
124 facade bays. Eighteen approximate named storefront associations
remain unchanged; none are guaranteed to be the exact unit or current
tenant. No fabricated building footprints were added.

- `market-frontage-enhancements.js`: full-height original, ground-registered
  facade atlases and structural layers at exact mapped roof edges; variation
  by showroom, pharmacy, electricals, restaurant, hardware, shuttered
  unit, textiles and small general stores. Physical reveals, framed
  windows and glass, tile plinths, sills, awnings, weathering, and local
  segmented pavers are fitted with road and adjacent-roof checks. Existing
  source side/back window detailing remains; duplicate first-pass front
  planes and roof-edge relief are suppressed. Phone-mode atlases use
  256px rather than 384px per bay, and a reduced frontage retention radius.
- `market-landmark-enhancements.js`: rebuild the three signature storefronts
  from original procedural materials, with Kannada and Latin signs,
  physically layered fronts, realistic glass and displays, bike models,
  and grade-fitting apron details. Match the absolute source roof-body
  height from its footprint centroid, retaining the front threshold's
  local grade. Theatre uses the accepted roof mass, curved facade profile,
  aged plaster, recessed windows, gates, fence and stone pillars with
  wedge-like wrought-iron rails, cracked sidewalk slabs and worn yard.
  Signage carries plain-text local business identity; no logos or photos
  are embedded. Exact rear/side architecture and tenancy are not surveyed.
- `market-streets.js`: original grade-adjusted black/yellow contiguous
  median and cap along the same 495 OSM-derived samples, curved
  double-arm poles, safe broken curb/paving strips behind the two public
  lanes, outside curb risers, faded white road-edge paint, representative
  parked motorcycles, side utility poles and sparse overhead wires.
  All new street edges and pavement are clipped clear of adjacent
  carriageways and known source roofs. No traffic/navigation coordinates,
  lane widths or vehicle graph are changed. Side lanes keep their own
  layout and no invented dividers. Props are illustrative.
- `east-terrain.js`: eliminate an artificial uphill cut beyond the Muslim
  burial-ground approach by keeping the original Copernicus DSM along
  the mapped continuation of way 792185986, fading outside the studied
  area. The first 29.3 m from Riti to the V-cross still drops ~1.54 m
  in the modeled road; the next terrain follows the source smoothly.
  Locally refine terrain triangles to keep sloping road, sidewalks,
  graves and buildings aligned visually and in vehicle physics.
- `market-burial-enhancements.js`: conservative road-oriented approximate
  scene ring clipped away from known buildings and road corridors; no
  confirmed cadastral boundary, wall or entrance. Replace the gridded
  plane with triangulated dry textured soil, natural leaf litter and
  groundcover, varied low green-painted or stone surrounds, and
  anonymous blank low markers. 98 representative grave enclosures
  and 17 scenic tree placements (not actual counts or grave identities);
  no invented burial names/inscriptions. The user confirms the site,
  but individual arrangement needs on-site corroboration.

The data remains local and original geometry/texture generation is
streamed. The preview is a CPU render of the actual scene meshes under
daylight; it is not a photo, a concept image, or a GPU benchmark.

### Jan 1 bus-stand business corroboration

[Poorvika's own store page](https://www.poorvika.com/stores/kolar/kolar/bkol)
places its Kolar branch across from KSRTC. A public May 2023 exterior photo
shows an orange and white ground-floor glass storefront with neighbouring
phone retail and shade. The public place at 13.1372125,78.1299007 is about
0.7m from the existing visible source facade [369.86,-557.7], independently
near the archived Overture electronics point [371.13,-557.4]. The named
facade is therefore updated within the existing source roof, without
claiming exact tenancy edges, upper-floor use, or copying the photo.

[Current Sathya official branch](https://locations.sathya.store/sathya-agencies-kolar-kolar)
confirms the showroom opposite Honda, and the current public place record
at 13.1401035,78.1312026 displays a broad red-panel, two-level glazed
facade. Older Unilet reviews and Jan 2023 imagery correspond to this site.
The model now uses one coherent electronics frontage spanning its three
former generic bays within the same archived roof instead of a fictional
restaurant/hardware split. Exact tenant unit boundaries and interior layouts
remain unverified.

The Jan 1 revision supersedes the earlier 98 illustrative-grave patch.
The [separate cemetery evidence](burial-ground-evidence.md) documents the
larger indicative road-aligned extent, historical canopy, representative
anonymous grave surrounds and low border detail. Exact compound wall/gate
locations are not confirmed. The [road hierarchy](road-hierarchy.md) and
[street life](market-street-life.md) notes describe the added street work.

## January 1 follow-up: tight Riti frontage and gated Jawa forecourt

A [January 2023 MB Road panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=AYQiMVn8OrmeZt2okU69pQ&heading=330&pitch=0)
and the [official Kolar branch photograph](https://www.manappuramjewellers.com/public_html/upload/showroom_gallery/Kolar.jpg)
show Riti immediately behind a narrow paved threshold, with a side
parking sign, green entrance step and adjacent side lane; not a broad
forecourt. The accepted source ring had put the modeled facade much
farther back. Retain the archived original ring and previous render ring
in `sources`, and add a 12 m **provisional** forward envelope on the same
building, terminating about 3.95 m from the nearest mapped main lane edge.
The apparent depth of the modeled envelope is interpretive, not a
survey of the building. The maximum paved apron depth is now 3.1 m.
No road or lane centerline was moved, no extra named tenant was invented.

Jawa's [March 2025 dealer exterior photograph](https://www.google.com/maps/place/Jawa+Yezdi+Motorcycles+-+Affine+Automotives/@13.1400864,78.1307139,3a,75y,90t/data=!3m8!1e2!3m6!1sCIABIhAGbyfQ8RSz0WfiTIQAC_Wc!2e10!3e12)
shows a paver forecourt, two open dark vertical-bar metal gate leaves,
side posts and glass entrance, matching resident description. The
[November 2025 storefront photo](https://www.google.com/maps/place/Jawa+Yezdi+Motorcycles+-+Affine+Automotives/@13.1400864,78.1307139,3a,75y,90t/data=!3m8!1e2!3m6!1sCIABIhAkIhNbo39zPYzBnyNUR4kp!2e10!3e12)
shows a wide white motorcycle promotion across the upper entrance,
on a bronze/terracotta fascia. It corroborates an entrance advertisement,
not a detached rooftop hoarding. The model uses its own motorcycle
illustration, narrow 6.8 m maximum court, open metal gates and side borders,
gold/bronze sign panel and a projecting banner above the glazed doorway.
These are visual architectural approximations; precise gate positions,
poster dimensions and future artwork are not verified. No reference
photograph pixels or proprietary advertising artwork are included.
The independent showroom mesh regression checks all generated vertices
against mapped carriageways and preserves the original source geometry
as provenance.

After reviewing the preview, the resident confirmed that a separate large
motorcycle poster billboard was newly installed above Jawa's roof after
the dated listing photos. Added a separate approximately 5.4 m wide,
2.15 m high dark metal-framed board with original motorcycle artwork,
two roof supports and rear braces. Keep the November 2025 entrance
banner and compound gates. The new billboard's existence is
resident-confirmed; its exact size and advertisement are not independently
verified. No new footprint or road data is derived from that report.
