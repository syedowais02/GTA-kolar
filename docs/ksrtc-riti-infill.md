# KSRTC to Riti/Jawa source-roof infill

The resident reported extensive empty ground around MB Road from KSRTC
bus stand to Manappuram Riti and Jawa. This pass covers the first 402 m
of the existing divided route, with no changes to the road centerlines,
licensed source origins, named tenant locations, or unrelated landmarks.

## Existing data and visible context

The previous market review used the January 2023 KSRTC approach panorama
(EpEWgM2tLxMa2KBtGhQonw) and Kumbarpet panoramas
(m2f0QBNgO1jC5MFdsf21MA). They show mixed commercial frontage, curbs,
parked motorcycles, small displays, a service cart, and an actual open
bare yard near Kumbarpet. Poorvika's
[official branch](https://www.poorvika.com/stores/kolar/kolar/bkol) lists
its KSRTC-opposite MB Road address. [Apollo Pharmacy's official outlet](https://www.apollopharmacy.in/medical-stores/kolar/mb_road_kolar-15678)
lists Santhe Gate on MB Road near KSRTC; the
[Sangeetha locator](https://stores.sangeethamobiles.com/?search=Srinivaspura%2C+%2C+560061)
also lists an MB Road gadget outlet. These corroborate mixed retail use,
but their individual exact bays are not newly asserted. No additional
street photo was obtained during this pass; dated imagery remains
qualitative context rather than a complete current survey.

The original licensed KOLAR_DIGITAL_TWIN archive already contained
accepted building polygons omitted by earlier selection because their
edges touched road buffers or their heights were missing. The new
tools/market_infill.py restores 13 accepted roof polygons, including two
source-mapped OSM roofs, in the bounded corridor. Ten retain the source
AI-estimated height. Three accepted geometries without height get a
conservative neighboring estimate (not measured). Eleven retain at
least 83% of their original mapped polygon after clipping at the road
clearance margin; original rings and retained area fractions are saved
in provenance. No polygon is moved or invented.

Three additional below-threshold Overture/Google Open Buildings roof
candidates have separate joined 2023 temporal-height support (at least
three height pixels and 0.65 presence score), no mapped road conflict,
and adjacency to accepted built-up fabric. These are strictly
unverified source-modeled approximations, stored in their own
confidence_candidate_ids list, not the earlier visually corroborated
list. Uncertain roofs in the observed west-side open-yard segment near
Kumbarpet are not promoted. No claim is made that any candidate is a
surveyed building. Three 2019 canopy samples have centers inside a
newer modeled candidate roof; only those centers are suppressed from
the active scene/shading to prevent trees growing through it. All
historical canopy data remains available and surrounding centers remain.

In total, 16 source records contribute 2,838.2 square meters of additional
roof footprint. The existing named signs remain unchanged. Twenty-eight
new source-facing building bays use neutral unlettered fascias with
procedural shutters/glass/storefront-style finishes, not invented
tenants. Exact architecture remains an interpretation. Surface panels
extend through safe existing setbacks up to 15 m where roof distance
permits, using concrete near built-up frontage and gravel/soil in
larger gaps. Keep the observed open-yard area as earth/gravel rather
than fake buildings or a paved plaza. KSRTC's separate mapped compound,
the theatre and burial-ground scenes remain reserved.

## Quantitative coverage

Sample an outward ray from each carriageway centerline every 2 m over
402 m. A hit measures modeled roof proximity, not actual storefront
length or tenancy. Both roads' original centerlines and physical widths
are unchanged.

| Depth | Former west | New west | Former east | New east |
|---|---:|---:|---:|---:|
| 12 m | 70 m | 158 m | 148 m | 184 m |
| 20 m | 104 m | 206 m | 200 m | 252 m |
| 30 m | 148 m | 252 m | 230 m | 288 m |

A geometric audit found no intersections against existing pilot,
mission, Amarapete, Antaragange, Gangamma, Bilal, Bilal route-review,
stadium or non-replaced outer roof polygons. The dedicated test checks
source identity, unlettered facades, road-margin clearance, canopy
suppression and ray-coverage improvement. Existing market and dedicated
street-life tests also pass. Geometry is still streamed in existing
96 m spatial tiles; no external network calls or photo textures are
required. CPU checks and game-world exports do not establish actual
mobile GPU performance.

The table isolates the source-roof infill pass. The user's subsequently
requested Riti facade/setback correction is a separate, explicitly
provisional visual envelope (see `mb-market-corridor.md`); the source
coverage regression uses its prior render ring to avoid counting that
interpretive extension as restored licensed footprint.
