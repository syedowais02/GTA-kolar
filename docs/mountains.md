# Antaragange mountains / background skyline

The western hills are not procedural. They come directly from the archived
KOLAR_DIGITAL_TWIN city DEM (`terrain/elevation_wgs84.tif`), itself obtained
using bounded reads of the public Copernicus GLO-30 COG tile. The native 1
arc-second WGS84 grid (378 columns × 288 rows, 108,864 valid cells) was retained
and rounded to one metre for storage as signed offsets relative to the nearest
DEM sample to Clock Tower, rounded to 844 m EGM2008 orthometric height.
The highest native sample in the archived extent is 1,223.54 m at
13.14777778°N, 78.09555556°E; this is a source pixel, not a ground survey
or a claim that it is the absolute mountain summit.
The compact base64 grid is 292 kB uncompressed (about 78 kB gzipped).

## Display method

The game already uses east/south local game coordinates:
`x=(longitude-78.12648)*108300`,
`z=(13.1322-latitude)*111200`. The grid uses those exact coordinates.

For each camera viewpoint, sample the DEM along 720 angular directions at
approximately native grid spacing, keeping the largest elevation angle per ray
and near/far distance band. Only the western hill area (longitude ≤ 78.115°)
is displayed, and points ≤ 25 m above the Clock Tower datum are omitted as
low terrain rather than mountain ridges. Do not infer peaks outside the source
extent. The observer elevation is adjusted using the same DEM under the camera.
The visual background omits terrain within 450 m of the camera to leave room for
the existing flat playable map. At Clock Tower, the resulting maximum skyline
is approximately 5.76° above horizontal toward the northwest.

Two camera-relative ribbons at radius 195 m reproduce the computed outline.
They are rendered between the sky and the opaque scenery with depth writes,
depth testing, fog, and shadows disabled. They translate with the camera and
recompute angular profiles after movement; they do not add physical obstacles
or alter roads, buildings, driving, ramps, gameplay elevation, camera far plane
or sky radius. The atmospheric blue-green and ochre tones are artistic,
not satellite imagery. This is a distant skyline, not true 3D driving terrain.

## Limitations

Copernicus DEM is a digital **surface** model, not bare-earth terrain. Source
observations are generally TanDEM-X 2011–2015 with possible older/newer infill;
the public COG is the 2021 release. Raster cell spacing is about 30 m and values
are not centimetre-accurate. This is not suitable to recover precise street
gradients, buildings, bridge heights, individual boulders, tree locations,
or surveyed sightlines. The original playable world was flat; the separate MB Road terrain pass now adds bounded broad DEM context, not surveyed road levels. The skyline removes that component from its camera-height adjustment to avoid counting it twice. The scene's
occlusion by existing local scenery is intentionally retained.

## Rebuild

`/usr/bin/python3 tools/build_mountains.py /path/to/KOLAR_DIGITAL_TWIN/terrain/elevation_wgs84.tif public/mountains.json`

The script requires GDAL Python bindings and NumPy. It does not download anything,
and the JSON records the source raster's SHA-256.

`node tools/test_mountains.mjs`

## Integration

- Copy `src/mountains.js`, `public/mountains.json`, this doc, and optionally the
  build and test scripts to the same paths in the game.
- Fetch `./mountains.json` once at startup and pass the value to `world()`.
  Missing/invalid data should skip the backdrop rather than invent hills.
- Import `mountains` from the new module. Inside `world()`, call
  `const drawMountains=mountains(scene,mountainData)` after `skyline(scene)`.
  In the per-frame function, after the camera location/orientation and the
  daylight update have been set, call `drawMountains(cam)` before rendering.
- Delete the old loop that created 110 arbitrary Icosahedron "hills" in
  `src/places.js`; no other existing skyline objects need removal.

## Source and licence

Source: [Copernicus DEM GLO-30 Public](https://registry.opendata.aws/copernicus-dem/).
Public source tile:
https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N13_00_E078_00_DEM/Copernicus_DSM_COG_10_N13_00_E078_00_DEM.tif

[Product specifications](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)
and [GLO-30 licence](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf).
Licence permits free reproduction, distribution, communication,
adaptation, modification and combination, with required attribution and
disclaimer. Keep the source and licence notice in redistributed derivative
data and credits. Do not suggest endorsement or use source logos without
authorization. This data is separate from OSM road and building datasets.

**Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence
and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA;
all rights reserved.**

The organisations in charge of the Copernicus programme by law or by delegation
do not incur any liability for any use of the Copernicus WorldDEM-30.
