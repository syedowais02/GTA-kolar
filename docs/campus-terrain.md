# Mother Teresa school / Polytechnic: lower north side

The resident reports a substantial height difference between Antaragange Road / Kuvempu Park and the Mother Teresa campus north of the main road. Independent source evidence supports the broad topographic contrast:

- [2026 Election Commission public polling-station location page 2](https://voters.eci.gov.in/eroll/2026/s10/sir-draftroll/148/2026-EROLLGEN-S10-148-SIR-DraftRoll-Revision1-KAN-178-WI.pdf#page=2) identifies Mother Theresa School, Antharagange Road, on the north side of the road. The official [AISHE institutional directory, p. 1332](https://unnatbharatabhiyan.gov.in/public/uploads/aishe_codes/College%20Institution%20AISHE%20Code.pdf#page=1332) lists Mother Theresa Degree College on Anthara Gange Main Road, Muneshwara Nagar, Kolar. These establish institution/address context, not surveyed property boundaries.
- The archived Overture Maps Foundation Places release 2026-12-16.0 has a Meta CDLA-Permissive-2.0 point for Mother Teresa English School (`38efd1a2-e6e8-437a-8482-2cd42210a35b`, 78.12474719 E, 13.13757577 N, existence-confidence 0.5441) inside the mapped elongated OSM building [way 496076053](https://www.openstreetmap.org/way/496076053). The nearby Polytechnic point (`187bbf9e-b4bb-47eb-89df-76abeb31ad12`, 78.12530856 E, 13.13779994 N, 0.5410) lies adjacent to several source roofs. Pins and model building footprints do not confirm a legal compound boundary, exact building use, or public access.
- Existing source Copernicus GLO-30 Public 2021 DSM raster shows an approximately 842–843m surface along the northern arterial and approximately 838–840m context at the nearby campus. The smoothed school point is ~839.4m, Polytechnic ~838.9m and rear of the long footprint ~838.3m EGM2008. The smoothed source surface difference supports the resident's description of a lower campus. It includes buildings and vegetation, is about 30m nominal resolution, and **cannot recover exact pavement levels, retaining-wall dimensions, stair count or load-bearing slopes**.

## Ground representation and limits

Extract 169 contextual samples from the archived `KOLAR_DIGITAL_TWIN/terrain/elevation_wgs84.tif`, Gaussian low-pass sigma 1 native pixel and then bilinear sample on a 30 game-metre grid. Reference the existing mapped northern Antaragange carriageway (ways 795920999, 495847904, 495847905). At each x coordinate, use the smoothed contextual difference relative to this local road reference. Preserve existing travel lanes and shoulders exactly; blend smoothly into the lower side and into unchanged neighboring ground. This is a bounded **relative** contextual surface, not a new absolute orthometric pavement survey or a surveyed institutional earthwork.

The school pin is approximately 2.86m below the existing game arterial, the Polytechnic pin 3.55m below, and rear of the long source footprint about 3.94m lower. The natural slope is continuous to the nearby access road and neighboring lower context, not a fabricated vertical pit. Existing park, stadium, railway underpass and main travel lanes remain unmodified. The separate split-level MB Road approach remains intact. Actual access slope or grade-separated pedestrian connections are not confirmed. The contextual maximum access-road slope in this game model is about 10%, not a field measurement. No new barriers, fictional cliff, additional road, or exact campus level is claimed.

The ground mesh, driving height and generic building bases use shared `grade(x,z)` logic. A terrain clip around both the new northern patch and earlier MB-road patch prevents the old flat terrain slab covering the lower side, including when the original west underpass is visible. The separate ESA WorldCover 2021 v200 10m categorical layer adds modest original earth/green shading to source vegetation classes (including model grassland/tree cover/cropland) without inventing tree positions or claiming exact recent lawns. Ground color is contextual and obscured by actual modeled buildings/roads. The west paired-road divider is a source-gap-contained visual grass strip with weathered light/dark curb blocks, informed by the local qualitative street references; exact curb materials and width are unmeasured. Existing junctions and travel lanes remain open and the extra strip has no guessed collision barrier.

## Rebuild / checks

```sh
/usr/bin/python3 tools/campus_terrain.py /path/to/KOLAR_DIGITAL_TWIN.zip
node tools/test-campus-terrain.mjs
node tools/test-road-surfaces.mjs
node tools/test-mb-terrain.mjs
```

Requires GDAL, NumPy and SciPy. No additional source downloads. Source TIFF SHA-256 and license notices remain in separate grid JSONs. The terrain test checks the lower school/college demonstration levels, source-supported relative topography, lane/shoulder clearance, local slope continuity, grade-matched ground mesh and driving, ground clipping with/without the west underpass, and separate source landcover classes.

**DEM attribution:** Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30. [Copernicus GLO-30 public licence](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf).

**Landcover attribution:** Contains modified ESA WorldCover 2021 v200 data, © ESA WorldCover project 2021, funded by ESA; [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [ESA WorldCover product](https://esa-worldcover.org/en/data-access).

**Geospatial data:** © OpenStreetMap contributors ([ODbL-1.0](https://www.openstreetmap.org/copyright)); Overture Maps Foundation Places Meta CDLA-Permissive-2.0 source information retained in the original archive. No restricted imagery pixel, photographs or map traces copied.
