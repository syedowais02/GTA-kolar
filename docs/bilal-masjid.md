# Bilal Masjid and adjacent dargah, Khaki Shah Mohalla

## Identification

The resident specified the Bilal mosque in Khaki Shah (locally "Khakisha")
Mohalla, Kolar city, and the adjacent dargah. This must not be confused
with the mosque of the same name in Khutub Shahinshahnagar, Kolar Gold
Fields, or Bengaluru.

* [Karnataka Assembly proceedings, 10 July 2023, PDF p.60](https://kla.kar.nic.in/assembly/debates/debates10072023.pdf#page=60)
  register Masjid-e-Bilal, Khaki Shah Mohalla, Awkaf No. 80, certificate
  KTW/REG/1/KLR/93-94 dated 14 July 1993. Row 9 records Masjid-e-Bilal
  and Arabic Madrasa in the Haz. Khaki Shah premises, registration
  dated 28 February 1983. These establish the institution and locality,
  not a survey of the mosque or dargah footprint. Row 7 separately
  identifies the Shahinshahnagar Bilal (No. 63).
* [2022 Karnataka Council reply, PDF p.305, row 176](https://kla.kar.nic.in/council/Replies/unstarred/15092022/usq379%2815092022%29.pdf#page=305)
  lists a Bilal welfare trust at Tippu Sultan Road, Phoolshah Mohalla.
  Its exact institutional relationship to No.80 is not established.
  A [third-party dealer directory](https://inrdeals.com/dealer/asianpaints-paint/karnataka/asianpaints-showroom-in-kolar?page=5)
  also lists a shop at a Khakisha Dargah shopping address. This is
  auxiliary locality evidence, not an exact shop model or ownership claim.
* [Prayer directory](https://pray.zone/kolar/mosques/hazrat-bilal-masjid-tippu-sultan-road-kolar-hdrt-bll-msjd)
  places a Hazrat Bilal Masjid on Tippu Sultan/Bamboo Bazar Road,
  Kolar, at approximately 13.1426 N, 78.1330 E (44VM+26J).
  A precise Google Maps search for Bilal Masjid Khaki Shah Mohalla
  returns an east-street listing identified as **BILAL Masjid**, Raja Nagar,
  44RM+X8M; this pin is not the roof center. January 2023 public street
  views at [the south oblique viewpoint](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.1424119%2C78.1333782&heading=280)
  and [the nearer frontal viewpoint](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.1425921%2C78.1334031&heading=270)
  corroborate the distinctive adjacent white and green dome profiles.
  No Google imagery is copied, traced, downloaded, or redistributed;
  these references are separate from the licensed geographic model.

The **probable** roof correspondence uses open geographic sources, not
digitization of photographs or proprietary map imagery. The north mosque
roof from Overture Maps Foundation (2026-12-16.0, upstream Google Open
Buildings under ODbL) is `63a33e64-e70a-48bf-b4b5-93a655886f48`, about
680.7 m² and 28.7 × 23.7 m, 2023 AI-estimated height 8.13 m.
The separate south roof is
`dd3a1164-1f14-4e49-a9cd-f6afb213754d`, about 160 m² and 15.2 × 10.5 m,
AI-estimated height 4.84 m. Both models are source-anchored, with the
separate green-domed dargah south of the mosque; the exact institution
associated with the second roof, precise wall line and current entrance
dimensions still need verification. The estimates describe model roof
heights, not total measured heights of domes or towers.

## Exterior observations and visualization

The dated frontal and oblique views show a two-level white mosque with one
prominent white cylindrical minaret at its southern/eastern end, a broad
white onion dome with dark narrow ribs, a light crown and thin green
ring, silver stacked finial and crescent, mint edges, an ornamental slotted
parapet and eight pointed-arch side openings (two each side on each level).
The central, taller rectangular portal has a large pointed opening, grey
jambs, brown double doors and teal/cream panels and arched glazing. A dark
decorative band is represented as original geometric ornaments rather than
invented calligraphy. The minaret's bands, green rings, two circular balcony
treatments, high open pillared gallery and ribbed white cap/crescent are
original, low-cost Three.js geometry. Exact dimensions, finial details
and original inscriptions are not established. No second mosque minaret
has been invented from symmetry.

The adjacent dargah is visibly distinct: a green bulbous dome with two
white zigzag chevron rows, lighter green crown, gold/yellow teardrops along
its lower section, stacked finial and at least two visible slim pale
mint/cream/gold corner minarets with dark green pointed caps. The public
view is partly obscured by the low shops and white screened veranda;
only the visible pale screened front row and narrow weathered corrugated eave are illustrated. Unseen facades and exact entrances are left neutral, with no invented
interior tombs, ornament, names or additional unseen minarets.

The open sandy forecourt, low pale masonry wall and double metal leaves
are visually corroborated. Their modeled placement is illustrative, fitted
to the existing entrance axis between two open-source nearby roofs and
short of the mapped road. Gate leaves visibly open inward and have
corresponding collisions. Neither exact width, surveyed property boundary
nor real access permissions are claimed. The Explore viewpoint follows
an existing OSM main-road junction on way 72102109, without inventing a
new road.

## Local evidence and source provenance

`public/landmarks/bilal-layout.json` contains:

- both probable landmark roof assignments, original source IDs, WGS84
  geometry, local polygon coordinates, roof-height model source/status and
  explicit geometry uncertainty;
- 45 additional selected surrounding source roofs with modeled heights;
- 97 review-only footprints (37 conflicts with roadway, two missing
  heights, 58 lower-confidence source detections), never extruded as
  established structures;
- 347 historical aggregated five-metre canopy samples from the Meta/WRI
  CHMv2 CC BY 4.0 source (2019-04-25). These are modelled crown-height
  samples, not surveyed individual trees. The extractor excludes roads
  and selected roofs. Original source records and street graph unchanged.

Building geometry © OpenStreetMap contributors and Overture Maps
Foundation/upstream sources (ODbL 1.0). Heights are Google Open Buildings
Temporal V1 2023-06-30, effective 4 m, not measured. See
[ODbL](../public/pilot/ODbL-1.0.html),
[building sources](../public/pilot/BUILDING_SOURCES.md),
[canopy source notice](../public/pilot/CANOPY_LICENSE.md). The model uses
original procedural geometry/material colors; no third-party pictures,
video stills, faces, signs, or religious lettering redistributed.

Rebuild the bounded data from the existing user-authorized
KOLAR_DIGITAL_TWIN.zip (requires GDAL, scipy, NumPy, Shapely, Pillow):

```sh
GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR gdalwarp -te 78.1319 13.14145 78.13415 13.14365 \
 -te_srs EPSG:4326 -t_srs EPSG:4326 -tr .000009 .000009 -r near -dstnodata 255 \
 /vsicurl/https://dataforgood-fb-data.s3.us-east-1.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/1233033130.tif /tmp/bilal-canopy.tif
python tools/bilal_context.py /path/to/KOLAR_DIGITAL_TWIN.zip /tmp/bilal-canopy.tif
node tools/test_bilal.mjs
```

The regression tests verify two unique source anchors, finite merged
geometry, distinguishing white/green skyline heights, the forecourt
opening and solid gate/wall colliders, no canopy inside the two roofs,
and 1,592 mapped public-road clearance checks. All precise architectural
dimensions and roof-role assignments remain approximate until a current
site photograph or survey establishes them.

### Frontal silhouette refinement
The source south shop roof `overture:ef16cdbe-3d2d-4d00-8b7f-a0cda9bcdc6c`
is preserved exactly in plan. The 5.15m model height remains in the evidence
array; a separate 3.35m visual-only single-storey height override follows
the visibly low shutter/timber roof row from the dated views. This avoids
an artificial two-storey block concealing the green dome. It is not a
survey. Dome height and corner minaret proportions were refined against
the same dated views; both separate landmark Explore viewpoints remain
on the mapped public road.

A lower-confidence candidate immediately adjoining this shop roof
(`overture:8b46f060-1720-42ca-99c3-bb45b29c8159`, source confidence 0.7416,
source model height 5.0m) is separately identified as visually corroborated
in the public 2023 view taken directly opposite the documented timber/shutter
row. The source record remains in the review array, and its probable exterior
render is recorded separately in `visuallyCorroborated`. No new footprint
was drawn or traced. Its 3.35m render height follows the visibly one-storey
row, not a measured dimension. This is the only previously review-only
candidate promoted to a separate provisional render; other review records
remain unbuilt.

## Resident-requested refinement — 31 December 2026

Four targeted Jan 2023 panoramas and a public satellite view corroborate
the revised exterior and alignment:

- [Front/westward view](https://www.google.com/maps/@?api=1&map_action=pano&pano=LyPKHuRWyXaDQmHAVjWxkA&heading=270&pitch=-8)
  shows a real two-level open arcade with recessed tall entry, white
  masonry, mint horizontal trim, white minaret balcony, fine dark dome
  ribs and narrow green band.
- [South oblique view](https://www.google.com/maps/@?api=1&map_action=pano&pano=LyPKHuRWyXaDQmHAVjWxkA&heading=238&pitch=-3)
  and [shop row](https://www.google.com/maps/@?api=1&map_action=pano&pano=REDyzG8u4wcOZ9uv__buYg&heading=270&pitch=-5)
  corroborate the green chevron dome, slender front minarets and a shorter
  rear tip, pale screened veranda with brown low corrugated canopy,
  timber/shutter shops and clothing displays in front.
- [North side across the canal](https://www.google.com/maps/@?api=1&map_action=pano&pano=qBdcNXgU2Opev4K70vtwNA&heading=165&pitch=-3)
  supports repeated lower and upper open arches, patterned cream balcony
  lattice, scalloped canopy and mint courses. The rear/western side is
  not fully visible; details are conservatively modeled, not surveyed.
- [Satellite compound view](https://www.google.com/maps/@13.142486,78.13307,135m/data=!3m1!1e3)
  supports the front dome and a smaller white rounded rear roof feature.
  Its actual use is unverified; model adds a simple shallow roof cap
  rather than claiming a separate structure or function.

The revised original mosque geometry uses recessed openings and actual
volumetric open two-storey arcades, columns, patterned balcony railing,
mosaic-like original procedural minaret finish, detailed dome and
parapet. The forecourt adds sandy paving, white masonry panel boundary
wall, beige capped piers, open grey/gold metal gates, iron side fencing,
a floodlight and approximate parked motorcycles. Exact boundary and
gate dimensions are inferred from visible street/roof relationships and
mapped carriageway clearance, not cadastral boundaries.

A new dedicated low screened dargah veranda model uses candidate
Overture footprint b0b5f031-c40f-4c65-9a5c-cb198e152d33 (0.6825 detection
confidence, roof height unavailable, 3.15m visual model estimate).
The original review status and data license are retained in
`bilal-layout.contextFeatures.screenedVeranda`. Its presence is supported
by the oblique photo and satellite roof; exact room use is not verified.
The existing mosque and dargah source roof rings are not replaced.
Independently modeled source shop frontages are part of the Gangamma–Bilal
route pass; they are not duplicated inside the religious compound models.

All visuals are original geometry/procedural finishes; no photographs,
logos or proprietary source footprints are copied. `test_bilal.mjs`
checks merged-model budget, open gate axis, collision and 1,592 mapped
public-road samples. The drive, terrain, minimap and orbit studies use
the same updated geometry.

### Mosque, drain and road alignment correction

Resident feedback identified the apparent separation between the mosque and
its north drainage bank and the orientation of the front enclosure from the
street. Cross-checked the Jan 2023 frontal and northern street panoramas
and the satellite view at 13.14278, 78.13328. The source Overture roof of the
main mosque is retained: its north edge `[698.41,-1166.93]` to
`[726.97,-1164.58]` is used to align the excavated south bank, leaving a
1.65m illustrative surface margin and no modeled excavation beneath the
roof. The north-east low roof (existing accepted Overture ID
`18010abd-f4b3-44b0-af2d-68ad6faaec52`) is now modeled as a weathered pale
low annex with a blue-grey roof, in its source polygon, rather than a
separate generic house. Exact building use and openings are not verified.
The forecourt's angled street-facing boundary now follows the mapped road
bend with a 7.8m illustrative centreline setback, and the central gate is
6.4m wide, aligned to the mosque door. All court geometry and collisions
use the same local transform. The in-game map shows the actual rendered
bank, water and bridge footprint and the court shape. The Bilal orbit view
now includes the matching drainage and nearby mapped roadway. No roof or
source road coordinates were moved and no photos were used as textures.
