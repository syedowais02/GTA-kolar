# MB Road: KSRTC to Manappuram frontage, January 2
The resident reported extensive empty scenery despite the previous licensed
roof restoration. A second street-level and aerial visual inspection found
much denser commercial building rows from Doddapet/KSRTC through Santhe Gate
and Kumbarpet. The game preserves its source road coordinates and grades.

## Sources and limitations
- [179 SH99, January 2023](https://www.google.com/maps/@?api=1&map_action=pano&pano=EpEWgM2tLxMa2KBtGhQonw&heading=35&pitch=0)
  and [next storefront group](https://www.google.com/maps/@?api=1&map_action=pano&pano=TwX0MZ9y2qaQ_-muAnKLug&heading=35&pitch=0)
  show closely spaced commercial shops, red/tan/white frontage, two- and
  three-storey blocks, parked motorcycles, display merchandise and divider.
- [Kumbarpet, west](https://www.google.com/maps/@?api=1&map_action=pano&pano=m2f0QBNgO1jC5MFdsf21MA&heading=290&pitch=0)
  and [east](https://www.google.com/maps/@?api=1&map_action=pano&pano=m2f0QBNgO1jC5MFdsf21MA&heading=137&pitch=0)
  show genuine open ground on the west, a short vacant/vegetated east area,
  City Links, garage, electricals and auto shop frontage.
- Visually inspected public aerial map near 13.1382, 78.1301 and
  13.1392422, 78.1301. No proprietary aerial tiles, photos, map pixels,
  exact traced parcel rings or brand graphics are copied into the game.
- [Reddy Electronics location](https://www.google.com/maps/place/Reddy+Electronics+%26+Home+Appliances/@13.1394019,78.1305461,19z)
  is in Kumbarpet Circle, lat 13.1394019, lon 78.1305461. A Jan 2026
  exterior photo on the public listing shows large peach advertisement,
  dark and silver corrugated upper cladding, red fascia with white
  lettering, glass floor and gray steps. New art is an original facade
  interpretation on the nearest plausible source roof edge; the pin lies
  at the junction, so individual unit boundaries remain unverified.
- [Poorvika](https://www.poorvika.com/stores/kolar/kolar/bkol),
  [Sangeetha / BLK Square](https://stores.sangeethamobiles.com/?search=Srinivaspura%2C+%2C+560061),
  [Sara](https://www.sarastores.com/store-locator),
  [Apollo Pharmacy](https://www.apollopharmacy.in/medical-stores/kolar/mb_road_kolar-15678),
  and [PhonoRange](https://www.phonorange.com/stores) are corroborated by
  store locators or visible labels. Other names come from public map labels
  and dated street imagery; exact bay association is an estimate.
- Independently screened Microsoft's public [Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints)
  India quadkey 123303313 (Feb 2026 file, CDLA-Permissive-2.0).
  The downloaded 100,888-record tile had no detections in this specific
  Kolar corridor. No Microsoft geometry was imported.

## Changes
Two omitted accepted roof records from the existing licensed source archive
were restored beyond the earlier frontage-distance cutoff. Twenty-four
additional modeled street-wall envelopes represent visually observed
built-up intervals, clipped to mapped road clearance and existing roof
polygons. They are explicitly marked visual approximations, **not** new
verified source footprints. Forty new facade bays, 13 approximate named
shopfront associations and a dedicated Reddy frontage were added. Previous
unverified confidence-only roofs remain separate. The actual west open
yard, east gap, side roads, bus terminal and tree buffer remain open.
A context-specific parked-bike plan produced 46 safe placements versus 26
in the prior plan; these are illustrative, not actual vehicle locations.

The left and right close-frontage ray coverage (12m from roadway center)
increased from 167+178m to 240+302m along the 402m scope. This is a geometric
proximity metric, not a survey of operating shops. The road graph and grade
are unchanged. Seventy-four divider sections restore portions of existing
mapped carriageway separation where the actual rendered asphalt width
allows the narrow concrete barrier. Crossing roads remain clear.

## Engineering
Dynamic scenery had a fixed 16,000-instance limit and could submit all
local box geometry each frame with frustum culling disabled. The renderer
now batches by 64m spatial cell, dynamically grows each instance buffer,
preserves its per-instance road surface shader attribute, computes true
bounds and reuses resident capacity. Colliders and visual instance updates
publish together. A full CPU world smoke and deliberate 17,001-instance
test verify no silent cap, reuse and camera-frustum culling. One MB Road
camera sample had 8,518 resident scenic boxes and 1,996 candidates inside
the camera frustum; not a GPU FPS measurement. Real phone FPS still needs
device testing.

The new tests cover modeled provenance, 2,572 sampled roof/road clearance
checks, preserved open areas, named showroom evidence and tile capacity.
The existing market test retains the original 235,000-triangle cumulative
geometry budget and 2,987 mapped lane-centre checks.
