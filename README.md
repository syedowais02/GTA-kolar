# KA-07 Auto Chacha

Run npm ci and npm run dev. For a static build run npm run build and serve dist over HTTP. For phone testing on a trusted Wi-Fi network run npm run dev -- --host 0.0.0.0 and open the Network URL on the phone.

Tap Pick up, then hold GO or Up for assisted driving. Left and Right override steering. Down brakes and reverses. Reset returns to Clock Tower. Cash is local to the current browser and origin.

## Map
public/kolar.json is derived from © OpenStreetMap contributors, available under ODbL 1.0. https://www.openstreetmap.org/copyright
Rebuild with python3 tools/map.py kolar.osm using OSM XML from https://api.openstreetmap.org/api/0.6/map?bbox=78.09,13.095,78.175,13.175
Coordinates are local metres east and south of Clock Tower. This rectangular extract is not a municipal boundary. The graph ignores turn restrictions and one-way rules. Buildings are generated scenery. This is a driving prototype, not a navigation tool.

## First ride smoke test
Use a fresh origin. Check for ₹0, accept a ride, hold GO until the bus station, verify ₹60, then accept the return and check ₹120. Reload to verify saved earnings. Test steering, braking and reset. Test on physical Android hardware before making performance claims.

## Free drive and map coverage
Select Free drive at pickup or after a drop-off. Hold GO and steer with the arrows, or use WASD. The down arrow brakes then reverses. Reset returns to Clock Tower. Tap the minimap and select a road for the width source. The ≈ prefix indicates an estimate. Local width measurements in metres can be entered by OSM way ID in tools/widths.json before rebuilding.

Running the importer also creates public/lots.bin. It stores generated scenery as little-endian signed 16-bit triples (east and south in fifths of a metre and yaw in ten-thousandths of a radian). Keep this file with the matching kolar.json. The 149 mapped outlines use approximate heights. Shop signs and architectural details are illustrative. Both data files use the OpenStreetMap attribution and ODbL terms above.

Run npm test to exercise both directions of the assisted ride and a stop followed by re-enabling assistance.

## Exploring Kolar
Tap the minimap and select Explore to start free driving at one of 35 locations. Choosing a stop leaves the current ride. Hold GO to align with the street. Select Reset to return to the opening scene. The SH99 bridge button at pickup offers an assisted crossing from Clock Tower. The road beyond the bridge switches to free drive.

Run python3 tools/places.py kolar.osm alongside the main importer when refreshing the map. public/places.json uses the same OSM attribution and ODbL licence. Keep the coordinate origin fixed. The hand-authored models assume the current extract. SH99 ways 793000644 and 496076063 cross railway way 1296006604. The rise, construction, signs, parked buses and lights are visual estimates. Traffic and walkers along this approach are ambient animations with no collision or interaction. Geometry outside these scenes remains mostly procedural. The station and two compounds have custom models in place of plain extrusions.

### Visual references
- [Clock Tower street photos](https://files.yappe.in/place/full/clock-tower-1438478.webp) and [another angle](https://pbs.twimg.com/media/FkvT6imagAAPcmu.jpg)
- [Kolar platform photograph](https://st2.indiarailinfo.com/kjfdsuiemjvcya2/0/7/4/7/5222747/0/img202202191534302750963.jpg)
- [District guide](https://kolar.nic.in/en/places-of-interest/) and [Someshwara Temple photographs](https://www.tripuntold.com/india/karnataka/kolar/someshwara-temple/)
- [Street and market references](https://wanderon.in/blogs/shopping-in-kolar) used for general visual context only.

Photos are reference material only. The game uses original generated geometry and textures. Mosque and tomb models are provisional. For width and elevation accuracy a local survey is still needed.

### Clock Tower local corrections
The bridge ramp starts about 23 metres from Clock Tower. The railway crossing remains on the two OSM bridge ways. Additional approach geometry follows 793000645 and 496076062. The grade is approximate. The bus stop (left facing the bridge) remains provisional game scenery. Shahi Eidgah is now located after the bridge at the source-reported position, with a visually reconstructed compound and field (not surveyed). The graveyard remains unverified. Edit src/junction.js for placement and src/places.js for viewpoints. The earlier grave markers were removed because no surveyed boundary was available. These sites are not commercial properties.

Tap the camera icon or press C for the driver perspective. Drag on the game view to look around and release to recenter. Shadow maps are cached for static scenery.
The Clock Tower shops, entrance arch and architecture of the unnamed place of worship (OSM way 868202183) are illustrative. No separate cemetery beside the shops has been confirmed.

## Clock Tower 500 m data

Rebuild with `python3 tools/atlas.py /path/to/CLOCKTOWER_LLM_ATLAS/source` from the game root with Pillow installed, then run `npm test` and `npm run build`. See public/pilot/index.html for the separate data layers, licence links and attribution. All 925 accepted footprints are on the nearby map. The 3D renderer keeps the existing custom tomb model in place of the plain extrusion for OSM way 510645556. The 826 available heights are model estimates. The 99 unknown heights are outlines on the map with no extrusions or collision walls. The street-facing shops, openings, finishes and roof details are illustrative. Generated lots are suppressed within the pilot. Review candidates are excluded. There are no inferred cemetery markers.

Use the minimap's 500 m button, tap inside the circle to zoom and then tap a footprint or place pin. The 15 selected civic, educational, park and religious pins are from the permissive Places file. Nearby records may be duplicates or refer to different points in one compound. Street widths, ramp geometry and navigation still use the game road model. The terrain and directed graph in the pack have not been imported.

The Bridge approach and Green gumbaz viewpoints show the original gateway model, ring light, triangular signal mast and planted refuge. Their positions and sizes are visual approximations in src/circle.js, separate from the imported map data.

Open the minimap, choose Explore → Green gumbaz and hold GO to drive through the arch toward the dargah and masjid. The gateway follows the direction of OSM way 1200999112. Its exact location, the side entrances and the buildings' finishes are approximate. Edit src/passage.js for the lane and gateway alignment.

Driving onto an open shoulder slows the auto. Collision checks use building outlines, gateway pillars, local solid boxes and shorelines. Bridge decks are driving surfaces. Some decorative meshes and passing traffic have no collision shapes. Run `npm test` for the shoulder and gateway checks. For a browser check with all street props loaded, drive through the arch, across the SH99 bridge and both ways between Clock Tower and the bus station.

## Clock Tower canopy

The offline atlas importer processes the central tile first, then all surrounding tiles. It checks stable building IDs against the full polygons used by the game. For each 5 m square within a tile, it takes the centroid and maximum height of valid 1 m samples in the supplied canopy patches. It converts through the geographic tile corners into the existing game coordinates. The CC BY layer stores [east, south, peak height, display radius] in metres. The separate conflict file lists zero-based sample indices suppressed near mapped roads and buildings. Rebuild both files together when the city map changes.

The browser loads the compact layers once, draws nearby foliage up to an instance limit and displays the filtered coverage on the map. Branches and supports are visual approximations. There are no individual tree records. The island tree remains a local observation. The atlas adds no surveyed street widths or bridge elevations. The pre-existing game ramp remains illustrative.


## City coverage

Run `python3 tools/city.py kolar.osm` with the same OSM extract used for roads. The 28 December 2026 IST check found matching versions for all 27,576 OSM objects in the game rectangle. Update the displayed check date in src/map.js when refreshing. The game serves a static snapshot. A way edit date can reflect a tag change and does not confirm the road was surveyed then.

All Kolar supports tapping an area, zooming into a street and selecting Drive here. Explore starts are road viewpoints, not verified entrances. The 26 land-use and facility polygons use illustrative ground colours. Their interiors exclude generated roadside lots. Uncheck Show generated roadside lots to hide additional procedural lots in the rest of the city. Custom landmarks, shopfronts and estimated heights remain. Tracks, steps and pedestrian paths are context only.

SH99 near the gumbaz uses paired mapped ways 133159111 and 792443180. The divider, fenced island, lights and low shopfronts are interpretations of local references dated January 2023. The dimensions, endpoints and anonymous shop categories remain provisional. The green gumbaz route starts on the arch side of the divider.

## Shahi Eidgah
Open Explore → Shahi Eidgah or cross the SH99 bridge and continue on MB Road. The new field, cream-and-green prayer wall, paving and boundary replace the incorrect pre-bridge placeholder. Actual modelled canopy samples extend past the pilot radius. See [landmark sources and limitations](docs/landmarks.md).

## Visvesvaraya Stadium
Explore → Visvesvaraya Stadium shows the real stadium plot, fitted red oval running track, football field, reference-informed two-tier spectator stand, sourced estimated ancillary buildings and modelled perimeter canopy. The exact lane count, gallery details and dimensions are approximate. Sources and limitations: [landmarks.md](docs/landmarks.md).

## Stadium perimeter, railway underpass, KSRTC and mountain skyline
Explore → Visvesvaraya Stadium (including west stand viewpoint), Antaragange railway underpass or KSRTC bus stand. Stadium perimeter follows OSM, with provisional north gate and photo-informed stone terraces. The underpass is a real mapped grade-separated crossing; approach elevation and clearance are illustrative. KSRTC terminal uses mapped footprint anchors and current photo references, with open platforms, blue roofs, cream walls, real access roads and local bus livery. The western mountains are a real DEM-derived distant skyline; driving terrain remains flat. Sources and limitations: [landmarks.md](docs/landmarks.md), [mountains.md](docs/mountains.md).

### January 2 — MB Road frontage and Barline exterior pass
See [MB Road frontage audit](docs/mb-streetwall-revision.md),
[Barline housing and Shathashrunga Police Bhavana](docs/barline-quarters.md),
and [burial-ground evidence](docs/burial-ground-evidence.md). Existing road
coordinates and terrain remain unchanged. Outdoor streetscape instances are
now spatially culled using 64 m tiles instead of a fixed global box limit.

- [BMS school exterior and neighbourhood](docs/bms-school.md)

- [Immaculate Heart of Mary Church](docs/immaculate-church.md)

- [Mini Vidhana Soudha](docs/mini-vidhana.md)

- [Baldwin School neighbourhood](docs/baldwin-school.md)

- [T. Channaiah Rangamandira](docs/rangamandira.md)

- [Mekke Circle neighbourhood, roadside shops and median](docs/mekke-context.md)
- [Old Bus Stand and flower market](docs/old-bus-stand.md)

### Fort Area heritage temples
Explore → Someshwara Temple or Kolaramma Temple. The two source compound
polygons now contain photo-informed, distinct exterior models, open
pillared halls, stone mouldings, courts and approximate walls. 34 nearby
accepted source roofs replace overlapping synthetic lots. See
[heritage references and accuracy limits](docs/heritage-temples.md).

### NH75 and APMC frontage
Explore now includes the two highway directions, the elevated viaduct and lower service/Malur Road junction. See [source evidence and modeling limits](docs/nh75-apmc-frontage.md). The existing market itself is not modified by this road revision.

The Kolar APMC produce-market revision is documented in [docs/apmc-market.md](docs/apmc-market.md), with mapped market roads/roof sources, corrected roadside frontage, original streamed market scenery and explicit visual uncertainty.

- [NH75–Bangarpet Road crossing and railway overbridge](docs/bangarpet-highway.md): source-mapped layered carriageways, slip roads and context.

- [NH75 Tamaka / SH96 underpass](docs/tamaka-highway.md): sourced four-lane junction, industrial frontage and existing ground-level approach.

- [Antaragange hill, approach and public exterior](docs/antaragange-hill.md): source DSM and land-cover, pedestrian steps and separate view-only cameras.
