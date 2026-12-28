# Clock Tower to KSRTC: broad source-based terrain

The 867.4 game-metre driving route retains the same mapped OSM geometry: the Clock Tower loop, divided SH99/MB Road toward the signal, the north KSRTC access and the internal loop. It is no longer built on one flat road elevation.

## What the terrain evidence actually supports

The prior licensed `KOLAR_DIGITAL_TWIN/terrain/elevation_wgs84.tif` includes the public 2021 release of Copernicus GLO-30, a nominal 1 arc-second digital **surface** model (approximately 30 m per cell; TanDEM-X 2011–2015 observations with possible infill). Roofs and vegetation can raise the pixel values. It is not a bare-earth road survey. Individual speed bumps, potholes, kerb levels, camber, ramp structures, bridge clearances and exact pavement slope cannot be retrieved from this raster. No additional such features were invented.

The raw pixels vary by several metres in places. Use a Gaussian low-pass filter of one native pixel sigma to reduce roof/vegetation noise; then bilinearly sample a 30 game-metre grid, relative to the smoothed Clock Tower model elevation of 845.027 m EGM2008. Decimal values are for stable interpolation, not centimetre accuracy. The archive's own local east/south projection is retained. Only a small field (532 samples, 0–540m east and -780–30m south) is retained, not the entire DEM. The field fades smoothly into unchanged adjacent areas, preventing steps or changes to the western stadium, railway underpass or existing Clock Tower bridge.

The game model on the mapped fare route has a gentle rise of about 1.21 m above the Clock Tower game level, smaller rises/falls along the first 500m, then sustained descent toward the terminal to approximately 4.16m below that level. The steepest longitudinal grade in the smoothed game model is about 4.1%; that is a computation from the low-pass interpolated field, **not a measured real-world road grade**. Sampled route-model levels (with distances from original pickup) are approximately:

| Distance | Relative elevation |
| --- | ---: |
| 0m, pickup | 0.0m |
| 120m, early main road | -0.05m |
| 230m, first rise | +0.51m |
| 364m, left-fork approach | +0.55m |
| 493m, MB Road upper section | +1.00m |
| 572m, signal turn | +0.33m |
| 658m, station frontage | -0.51m |
| 729m, north approach | -1.39m |
| 793m, north access | -3.71m |
| 867m, station loop | -4.14m |

These are smoothed DSM-derived game values and approximate chainage, not a claim that those particular pavement heights were surveyed. Existing user-supplied local references showed a side descent between MB Road and Antaragange Road; keep its previous illustrative 1.25m **relative** drop in addition to the broad contextual terrain. The field does not change source road widths or connections, driver destination, mission path or paid-fare logic. The game still simulates the previous inside-yard endpoint; real legal auto access is unverified.

## Implementation

`src/mb-terrain.js` evaluates the small source grid. `grade(x,z)` combines the contextual field and the existing split-level offset. The actual drivable height, smooth road ribbons, dirt access, ground mesh and nearby scenery use this shared height function. The yard surface and station architecture follow the same low-frequency surface, with no x/z footprint changes; actual level platform, foundation, and roof/yard grading are unknown. The westward railway grade/elevation is left unchanged. The mountain skyline subtracts the new local terrain component before computing observer height, because it already sampled the terrain. Tests check the mapped route's broad slope and continuous ground, raised/descended routes, station floor, vehicle collisions and existing mission round trips.

```sh
/usr/bin/python3 tools/mb_terrain.py /path/to/KOLAR_DIGITAL_TWIN.zip
node tools/test-mb-terrain.mjs
npm test
npm run build
```

Requires Python GDAL, NumPy and SciPy; no new dataset download. The source TIFF SHA-256 and attribution are retained in `src/mb-terrain-grid.json`.

## Sources / licence

Source: [Copernicus DEM GLO-30 Public](https://registry.opendata.aws/copernicus-dem/), [product documentation](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM), [GLO-30 public licence](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf). Source DSM derivative kept separate from OSM-derived road/building data (ODbL 1.0). No copyrighted street imagery was traced or bundled.

**Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.**

The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.
