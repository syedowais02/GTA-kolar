# Stadium, railway and adjacent streets: source-driven district

The previous scenery algorithm placed repeated 9 × 7 m houses on generated
lots. A narrow frontage mask left other synthetic buildings visible in the
driver's view of the stadium and raised railway. This update replaces the
procedural lot layer in a bounded 445 × 410 m district (game x -680 to -235,
z -710 to -300, plus a 6 m anti-overhang display margin).

* No synthetic houses, stalls or trees are emitted from the lots file in
  that district. The stadium's separately mapped and illustrated buildings,
  street graph, and railway alignment remain. This is a scene mask, not a
  surveyed no-building zone.
* New surrounding buildings follow the accepted geometries in the already
  delivered KOLAR_DIGITAL_TWIN extract, assembled from OpenStreetMap and
  Overture Maps Buildings release **2026-12-16.0**. 122 selected roofs with
  source/model heights are visible and collidable. 10 roofs without heights
  and 18 detections conflicting with mapped/estimated carriageways remain
  review-only, not filled. 20 overlapping or already covered records were
  left to the existing stadium/pilot layer. Source IDs, height status,
  detection confidence, source records and license are embedded in
  [the local dataset](../public/landmarks/stadium-context.json). Building
  silhouettes are not proof of current occupancy, facade details or use.
* The user specifically corrected the vacant stadium-side frontage/railway.
  Accepted footprints do not overlap the 12 m rail centreline review
  buffer. Source geometry is not deleted; the pipeline preserves clashes as
  review geometry. The enclosure's larger modelled northwest building is
  not a generated roadside house and is retained. Confirm exact current
  structures with recent permitted local references.
* The paired [canopy dataset](../public/landmarks/stadium-context-canopy.json)
  extends the same Meta/WRI CHMv2 raster used previously: 799 aggregated
  five-metre-cell samples from 12,227 eligible historical canopy pixels.
  Source image acquired 2019-04-25, not surveyed individual trees. Excludes
  stadium plot (separate layer), existing 500 m pilot canopy, accepted roof
  conflicts, roadway and track. No photographed trees copied as assets.
  Tree-support details are illustrative.
* January 2023 public Street View shows the railway underpass to the west
  and historically continuous masonry wall at the earlier illustrative
  north gate. This does **not** establish the current gate after renovation;
  no Street View imagery or derived geometry is included. The resident's
  later correction places the gate opposite the railway, on the east
  boundary facing the gallery; the model follows the OSM way 792927295
  terminus and restores the uninterrupted north boundary. The exact
  gate architecture remains provisional pending recent corroboration.

The cadastral plot, road and rail alignment are still OSM, © OpenStreetMap
contributors. Overture Maps Foundation and upstream sources; [ODbL 1.0](../public/pilot/ODbL-1.0.html)
and [building sources](../public/pilot/BUILDING_SOURCES.md). Google Open
Buildings Temporal 2023 heights are model estimates, not measurements.
[Canopy source notice](../public/pilot/CANOPY_LICENSE.md), CC BY 4.0.
All included source layers can be accessed through the game's Credits.

## Reproduce

Use the existing ZIP and cropped raster (roughly 202 KB), no paid API:

```bash
GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR CPL_VSIL_CURL_ALLOWED_EXTENSIONS=.tif \
gdalwarp -te 78.12005 13.13480 78.12434 13.13869 -te_srs EPSG:4326 \
  -t_srs EPSG:4326 -tr .000009 .000009 -r near -dstnodata 255 \
  /vsicurl/https://dataforgood-fb-data.s3.us-east-1.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/1233033130.tif \
  stadium-context-chm.tif
python tools/stadium_context.py KOLAR_DIGITAL_TWIN.zip stadium-context-chm.tif
node tools/test-stadium-frontage.mjs
```
