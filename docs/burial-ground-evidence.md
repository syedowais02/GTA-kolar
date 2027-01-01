# Raja Nagar Muslim burial ground: scene extent, boundary evidence and limits

**Verified identity and visual observations.** The [public place listing and
satellite view](https://www.google.com/maps/place/Muslim+Burial+Ground/@13.1414256,78.1303614,272m/data=!3m1!1e3!4m6!3m5!1s0x3badf0925c0c2dc3:0xed355e13da676c84!8m2!3d13.1414256!4d78.1303614!16s%2Fg%2F11cs0vz3sr)
identifies 44RJ+H4H, Raja Nagar, Kolar. Inspected January 1, 2027: a
substantially elongated wooded and open-soil area lies on the east of the
northwest-running road; dense rectangular housing blocks and a narrow
lane are to its east. The interior photo shows dry earth under trees and
closely spaced, low rectangular green-painted and unpainted grave surrounds.
A date-stamped historical review is consistent with a heavily used site,
but it is not a current burial count. The online coverage selector did not
show regular Street View along the immediately adjacent segment. Neither the
photo nor satellite view establishes an accurately surveyed wall, entrance
location, ownership boundary, gate height, or individual grave inventory.

**Licensed geometry.** An [official OSM API bounded query](https://api.openstreetmap.org/api/0.6/map?bbox=78.1296,13.1409,78.1312,13.1423)
retrieved January 1, 2027 contains no cemetery, graveyard, fence,
gate, or wall tag. The existing local ODbL road centerlines coincide with the
road control points: [792185986](https://www.openstreetmap.org/way/792185986)
(the northwest road), [792127904](https://www.openstreetmap.org/way/792127904)
(east lane), [792127905](https://www.openstreetmap.org/way/792127905)
(northern side street) and [792961353](https://www.openstreetmap.org/way/792961353)
(service spur; its function as a cemetery entrance is not established).
The archived Kolar digital twin supplies Overture/Osm building footprints;
there is no licensed land-use, vegetation, public-ground or cemetery parcel
polygon at the pin. The north and east closure of our scene is an explicitly
indicative connection between mapped road vertices, not a traced property
boundary. Keep all source roofs, road widths and the service spur.
The local 11,775 m² scene envelope (previous rounded patch ~2,500 m²) has
one retained roof exclusion hole, and no verified cadastral dimensions.
The generator checks ten nearby roof clearances and clips the scene at least
1.6 m beyond the estimated road edges before conservative curve simplification.
Use dashed map representation and continue to qualify its extent as approximate.

**Wooded grounds.** A 178 × 150-cell bounded crop of public Meta/WRI CHMv2
2019-04-25 imagery-derived canopy height data, under CC BY 4.0, provides
146 aggregated historical canopy samples in clear areas of the scene.
They indicate modeled canopy height and density, not exact tree trunks,
species, ages or contemporary tree inventory. See
[canopy notices](../public/pilot/CANOPY_LICENSE.md).
Representative grave rows (265 low anonymous stone/painted surrounds,
not an actual count or placement) avoid modeled tree trunk centroids,
roads, and source/uncertain roof space. There are no names, inscriptions,
burial identities or copied pixels.

**Borders.** Original grade-aligned irregular mineral edging follows only the
mapped road buffers in 69 short approximate edge segments, with open gaps
at adjoining lanes and interrupted rough earth at the exterior. This is an
illustrative low landscape edge, not reconstruction of a confirmed cemetery
compound wall. No surveyed masonry wall, gate, border fence, or supposed
entrance is presented as fact. A current ground-level photo of the wall and
gate or a licensed local parcel survey is needed to refine these details.
The current scene keeps adjacent road widths and mapped residential buildings;
the low edging does not impose a new route blocker. No photos, proprietary
map imagery, or extracted proprietary map vectors are included in the game.

To regenerate using the existing licensed city archive and a small bounded
public canopy crop, from this repository:

```bash
GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR CPL_VSIL_CURL_ALLOWED_EXTENSIONS=.tif \
gdalwarp -te 78.12925 13.14110 78.13085 13.14245 -t_srs EPSG:4326 \
  -tr .000009 .000009 -r near -dstnodata 255 -co COMPRESS=DEFLATE \
  /vsicurl/https://dataforgood-fb-data.s3.us-east-1.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/1233033130.tif burial-canopy.tif
python tools/burial_site.py KOLAR_DIGITAL_TWIN.zip burial-canopy.tif
node tools/test-burial-site.mjs
```

No runtime network calls; actual meshes stream only in nearby cells.
