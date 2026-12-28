# KSRTC to Visvesvaraya Stadium: source-grounded street and campus context

The road between KSRTC and the stadium uses existing OSM Antaragange
Road carriageways (495847903–905, 795920999/795921000, 792828022; the
railway underpass is 792828021). See [campus terrain](campus-terrain.md)
and [Kuvempu Park](kuvempu-park.md) for detailed source/height and boundary
limitations.

## Source geometry

A bounded corridor of 68 m either side of the existing route, plus the
north-side institutional context, is a game render selection, not a legal
parcel. It uses selected ODbL footprints and existing model-reported
heights strictly from the previously delivered licensed Kolar dataset.
30 additional roofs with estimated heights, including the main school,
are drawn once. 41 records were already represented; overlapping or
height-unknown data are retained as review (not extruded). Four original
generic outer OSM blocks are hidden in the scene only where a source
building now represents the same roof. No source geometry is deleted.
93 frontage bays on source polygon edges receive original facade art,
including 49 fictional shopfronts on the commercial stretches. Individual
tenants, doors and awnings are illustrative, not surveyed. No electrical
tower/wire clutter. No generated lot houses or trees in the selected
source-driven context. The additional 488 canopy samples represent
CHMv2 2019 model detections (not individual/current trees).

## Visual and institutional evidence (reference only)
- Government 2024 [polling station list](https://cdn.s3waas.gov.in/s3c0f168ce8900fa56e57789e2a2f2c9d0/uploads/2024/03/2024032523.pdf#page=7)
  names Mother Theresa School along this road. The publicly indexed
  [2026 assembly draft roll front photos](https://voters.eci.gov.in/eroll/2026/s10/sir-draftroll/148/2026-EROLLGEN-S10-148-SIR-DraftRoll-Revision1-KAN-178-WI.pdf#page=2)
  describe a long multilevel school with cream balustrades and open
  corridors, and an open sandy forecourt. Photographs are external
  visualization references only; no room plan used or distributed.
- Licensed Overture education place point 38efd1a2-e6e8-437a-8482-2cd42210a35b
  for Mother Teresa English School sits inside OSM way 496076053;
  the long 81.68 x 11.87 m building has 14.5 m model-reported 2023
  height. Adjacent Polytechnic POI 187bbf9e-b4bb-47eb-89df-76abeb31ad12
  supports the institutional area. Four nearby source roofs receive
  subdued school-like exterior treatment, rather than fabricated
  buildings or room plans. Exact storey count, facing of courtyard
  corridor, door arrangement, property boundaries, staircase positions
  and roof heights remain approximate. Nearby govt school candidate
  blocks retain their source footprints, single-storey cream/pink
  exterior treatment inspired by public reference.
- January 2023 publicly visible street views (view locations given from
  actual mapped road anchors): [bus stand side](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.1363461%2C78.128584&heading=270)
  shows warm dusty paving, grass divider, older walls and mixed commercial
  buildings; [park frontage](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.13694%2C78.12558&heading=270)
  shows leafy margin and long shop block; [lower-side view](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.13710%2C78.12445&heading=340)
  confirms grass bank falling toward lower houses and long grey school
  building. [Park side](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.1370%2C78.12520&heading=175)
  shows trees, low wall and dark railings. Dated photographic references
  inform qualitative choices only. No imagery, signage, coordinates
  extracted from Google imagery, or proprietary images are distributed.

## Licensing and regeneration
OSM + Overture buildings ODbL 1.0: [BUILDING_SOURCES.md](../public/pilot/BUILDING_SOURCES.md).
Historical model canopy Meta/WRI CHMv2, CC BY 4.0:
[CANOPY_LICENSE.md](../public/pilot/CANOPY_LICENSE.md).
Reuse the earlier 30 MB ZIP rather than downloading the full source tile:
```bash
GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR CPL_VSIL_CURL_ALLOWED_EXTENSIONS=.tif \
gdalwarp -te 78.1206 13.1355 78.12945 13.13865 -t_srs EPSG:4326 \
  -tr .000009 .000009 -r near -co COMPRESS=DEFLATE \
  /vsicurl/https://dataforgood-fb-data.s3.us-east-1.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/1233033130.tif antaragange-canopy.tif
python tools/antaragange_context.py KOLAR_DIGITAL_TWIN.zip antaragange-canopy.tif
node tools/test-antaragange-context.mjs
```
