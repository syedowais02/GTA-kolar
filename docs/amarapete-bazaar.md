# KSRTC to Kalamma Gudi, Ammavaripet and Bilal Masjid

## Scope and source evidence

The source graph contains the eastward Kalamma Temple Street
(OSM 133638065) via the existing KSRTC street connection, then the
northbound Ammavaripet/Tippu Sultan Road (72102109) to the Bilal mosque
frontage. The resident described taking a left before the temple then
descending. Two existing before-temple left branches (795931586,
133639078) plus the earlier 792510366 and mapped connecting lane receive
the same source-ground context; the exact turn is not user-confirmed.
No new road or made-up shortcut has been built. New Explore views start
on the mapped roads.

- Official locality and temple sources discussed in [Amarapete temple](amarapete-temple.md).
  [Vijay Karnataka, 12 November 2025](https://vijaykarnataka.com/epaper/2025/nov/12-nov/sardar-150-unity-march-in-kolar-for-youth-participation/articleshow/125274609.cms)
  independently places Kalamma Gudi Beedi after the New Bus Station.
- Jan 2023 dated publicly viewable Street View at source road anchors:
  [Kalamma Street](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.13682%2C78.13011&heading=90)
  shows dense mixed-use shop rows, pastel concrete and balconies,
  recessed shutters and vendors; [left lane](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.136785%2C78.13157&heading=0)
  shows an actual junction hemmed by upper floors, ground-floor retail,
  and a narrow descending lane. [Ammavaripet Road](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.13924%2C78.13294&heading=0)
  has striped awnings and open food/provision stalls; [Tippu Sultan Road](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.14157%2C78.13333&heading=0)
  shows timber/woodworking storefronts with propped wooden door frames,
  boards, modest weathered low-rise homes and shops. [Mosque approach](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.14233%2C78.13335&heading=270)
  shows contiguous timber/shutter stores and the two domes behind them.
  These observations inform original materials and art direction only.
  No map-derived geometry, photographic pixels, logos, real shop names
  or signboard text are copied.
- [Karnataka Assembly Waqf register dated 10 July 2023](https://kla.kar.nic.in/assembly/debates/debates10072023.pdf#page=60)
  identifies Masjid-e-Bilal in Khaki Shah Mohalla, distinct from
  similarly named mosque in Shahinshahnagar. The actual mosque
  and green-domed shrine are verified as an adjoining pair in dated
  visual references; their best matching independently sourced roof
  polygons are documented in the separate Bilal layout. Exact shrine
  architectural details behind shops are not all visible.

## New map-based scene

The 60 m buffered route-plus-branches selection and bounded mosque
surroundings are render areas, not administrative/property boundaries.
184 additional accepted ODbL building footprints with model heights,
52 road-conflicting/unknown-height review-only roofs, existing/reviewed
district records kept separate. The nearby Bilal extraction separately
includes 45 accepted roofs and 97 review records. No synthetic building
fills the route or landmark context. One matching old generic OSM
extrusion suppressed so it is not drawn twice. 259 original facade bays
on source edges: 154 fictional shop-style fronts, including 16 timber
fronts, 46 textile/garment-style fronts and 105 neutral residences;
eight anonymous Overture category associations retained only as
candidates, not precise shop ownership/door locations. All names are
fictional to respect the resident's instruction. Actual vendor counts,
materials, frontage structure details and individual placements are
illustrative. Grade-conforming threshold paving and thin timber stacks, door frames and textile samples
only project into geometric clear pockets, never change route collision
or add a new building. Material atlases in the new district use half
resolution to keep the browser memory footprint bounded. Electricity
towers, hanging wire networks and clearance-blocking decorative props
are deliberately omitted.

1,939 historical CHMv2 model canopy samples clipped to the source corridor, roof/road
conflict screened (plus previous pilot, station, and Bilal district
exclusions). It is 2019 modelled canopy, not individual measured or
present-day trees. East terrain uses the same archived Copernicus DSM
datum and smooth relative grade; see [terrain notes](ksrtc-bilal-terrain.md)
for measured model contrast (~13.7 m modeled descent from Kalamma
Street to Bilal), with roadway not surveyed. Road and shoulders show
warm weathered paving from qualitative dated street views, while
source-estimated widths and road graph are preserved.

## Regeneration and licensing

OpenStreetMap, Overture buildings, ODbL 1.0: [building notices](../public/pilot/BUILDING_SOURCES.md).
Overture places release 2026-12-16.0, candidate anonymous categories
Meta CDLA-Permissive-2.0 or Foursquare Apache-2.0:
[place notices](../public/pilot/ATTRIBUTION_PLACES.md).
Meta/WRI historical CHMv2, CC BY 4.0:
[canopy notices](../public/pilot/CANOPY_LICENSE.md).
Source tile clipped remotely, no full tile downloaded:
```bash
GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR CPL_VSIL_CURL_ALLOWED_EXTENSIONS=.tif \
gdalwarp -te 78.1291 13.1359 78.1349 13.1434 -t_srs EPSG:4326 \
  -tr .000009 .000009 -r near -dstnodata 255 -co COMPRESS=DEFLATE \
  /vsicurl/https://dataforgood-fb-data.s3.us-east-1.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/1233033130.tif amarapete-canopy.tif
python tools/amarapete_context.py KOLAR_DIGITAL_TWIN.zip amarapete-canopy.tif
node tools/test-amarapete-context.mjs
```

Two optional exterior-only 3D inspection modes are accessible in the existing Explore dialog: Bilal & dargah 3D, and Kalikamba 3D. They render the exact same landmark geometry as the main game with orbit/pinch/scroll controls; surrounding context is deliberately hidden only in inspection mode.
