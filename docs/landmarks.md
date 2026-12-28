# Landmark scene additions

All geometry is original in-game scenery, not surveyed geography. The game uses the existing local metres east/south of Clock Tower (78.12648 E, 13.1322 N). No Google imagery, stock photographs, or video frames are bundled.

## Shahi Eidgah beyond the bridge

The prior small rectangle west of Clock Tower was in the wrong location. Shahi Eid-Gah Kolar is reported by Overture Places release 2026-12-16.0, record `5b52603d-01f5-4831-82f6-bbde11cd8625` (Meta CDLA-Permissive-2.0), longitude 78.1222468 latitude 13.12960881, confidence 0.9278 (existence, not surveyed positional accuracy). It is about 542 m from Clock Tower. The user-provided local description, the MB Road address, and the road topology agree that this is the post-bridge site.

- [Public directory](https://paigham.app/masjid/kolar/shahi-eid-gah-kolar-m563101003), [approximate Qibla bearing 288°](https://pray.zone/kolar/mosques/shahi-eid-gah-kolar).
- [2019 local video](https://www.youtube.com/watch?v=NGqhcTdI-f0), TRUE NEWS KOLAR: public thumbnail shows cream masonry, green pointed niches, ornamented parapet, rounded minaret shafts and green bulbous finials, pale paving. Reference only, no copyrighted media distributed.
- Contains modified Copernicus Sentinel-2 data 2026, 2026-11-23 Sentinel-2C, 10 m true colour [public COG](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/43/P/HQ/2026/11/S2C_43PHQ_20261123_0_L2A/TCI.tif), [free open data terms](https://sentinels.copernicus.eu/web/sentinel/sentinel-data-access). Open/paved area interpreted at pixel scale, not a property boundary. Wall location, orientation, length, entrance gap, detailed dimensions and materials are approximate visual reconstruction. No survey or inferred cemetery.
- Roads © OpenStreetMap contributors, ODbL 1.0. The new site viewpoint lies on mapped SH99; existing roads are unchanged.
- `public/landmarks/eidgah-canopy.json` is a separate modelled forest-canopy layer (no individual tree positions) from [Meta/WRI CHMv2](https://registry.opendata.aws/dataforgood-fb-forestsv2/) CC BY 4.0, 2019-04-25 acquisition, 1.194 m source native resolution reprojected at nominal 1 m. Group valid (>2 m) pixels into game-aligned 5m squares, exclude road and mapped footprint conflicts; centroid, max height and display radius match the existing canopy renderer. Visually displayed crowns/trunks are approximations. Contains modified Meta/WRI canopy estimates; [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); underlying source aerial imagery is not distributed.

Rebuild canopy from a bounded public COG:
```sh
GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR gdalwarp -te 78.1208 13.1282 78.1240 13.1313 -te_srs EPSG:4326 -t_srs EPSG:32644 -tr 1 1 -r near -dstnodata 255 /vsicurl/https://dataforgood-fb-data.s3.us-east-1.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/1233033130.tif /tmp/eidgah.tif
python3 tools/eidgah_canopy.py /tmp/eidgah.tif
```

## Sir M. Visvesvaraya District Stadium

The real stadium plot is OSM way [496076065](https://www.openstreetmap.org/way/496076065), used unchanged from the existing `public/city.json`. Its actual oval track is red with a green central football pitch.

- [World Athletics facility certification](https://worldathletics.org/download/download?filename=757d5276-15f2-4b04-b297-5a70f38637f1.pdf&urlslug=CERTIFICATES+-+Certified+Athletics+Facilities#page=13) lists a Class 2 certified PORPLASTIC M Olympic track at Sir M. Visvesvaraya District Stadium, installed 8 February 2024. [2022 tender](https://www.tenderdetail.com/Indian-Tenders/TenderNotice/33417058/6272eaf2ba9da6dbb0f7e7c976734b1f) specifies 400 m.
- [Official Kolar district report](https://cdn.s3waas.gov.in/s3c0f168ce8900fa56e57789e2a2f2c9d0/uploads/2024/08/2024081658.pdf#page=61) documents completion in March 2024, synthetic track, drains, football pitch and chain-link fencing. [Photo page](https://cdn.s3waas.gov.in/s3c0f168ce8900fa56e57789e2a2f2c9d0/uploads/2024/08/2024081658.pdf#page=62) shows the red running track, green pitch, two-tier red spectator seating around a central staircase, grey sloping metal roof, orange braces, green bases and tricolour fascia. Original geometry reproduces those visual traits; actual seating capacity, construction dimensions and lane count are unverified. No photos distributed.
- Contains modified Copernicus Sentinel-2 data 2026, same 23 Nov 2026 Sentinel-2C public 10 m COG as above. A robust semiautomated fit of red excess against area-averaged track pixels yields centre (-385.10,-454.70), yaw 0.3616 rad, inner radius 37.37 m, straight half-length 40.77 m, outer red radius 49.61 m. Rendered with standard 400 m-style inner radius 36.5 m, straight half-length 42.195 m, 8 illustrative lanes and red apron. Estimated fit uncertainty about one pixel (5–10 m); not surveyed. Pitch dimensions and markings are illustrative.
- `public/landmarks/stadium-layout.json` includes six accepted Overture Maps Foundation buildings release 2026-12-16.0 (Google Open Buildings, ODbL) and Google Open Buildings Temporal 2023 model heights; see `public/pilot/BUILDING_SOURCES.md` and ODbL license. West spectator stand's 40 × 14 m source footprint and estimated 10.09 m height anchor the custom grandstand. Ancillary mapped footprints with estimated heights render as plain extrusions. Two unknown-height footprints are not extruded. No invented buildings, pool, scoreboard or additional grandstands.
- `public/landmarks/stadium-canopy.json` extends the separate Meta/WRI CHMv2 CC BY 4.0 layer, with same source tile and 2019-04-25 acquisition. Canopy samples restricted to actual stadium plot, excluding fitted track + apron and mapped building conflicts, then excluding the already-covered 500 m pilot area. 179 retained modelled samples, not individual trees. The render uses simple shared foliage instances.
- Open Explore → Visvesvaraya Stadium. The viewpoint is on an existing mapped road; roads and driving route geometry are unchanged. The site is a visual landmark rather than a simulation of a verified stadium entrance.

Rebuild the bounded canopy/building inputs (requires GDAL, scipy, NumPy, matplotlib, and the previously supplied city ZIP; no new city-wide download):
```sh
GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR gdalwarp -te 78.1211 13.134898 78.123998 13.13785 -te_srs EPSG:4326 -t_srs EPSG:4326 -tr .000009 .000009 -r near -dstnodata 255 /vsicurl/https://dataforgood-fb-data.s3.us-east-1.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/1233033130.tif /tmp/stadium-chm.tif
python3 tools/stadium_data.py /tmp/stadium-chm.tif /path/to/KOLAR_DIGITAL_TWIN.zip
```

## Stadium refinements and Antaragange railway underpass

The user described an enclosed stadium, an entrance gate, and seating made of stone steps. The perimeter follows the mapped stadium polygon; the north-facing gate near (-480,-588) is an approximate interpretation of the documented Antaragange Road frontage and visible pale approach in the November 2026 Sentinel image. It is not a measured entrance coordinate. The official district report photo page (linked above) shows uncovered tiered green-painted concrete/stone seating next to the gallery; the new six broad rows and central aisle reflect that visual type, not an exact count or surveyed geometry.

The separate Antaragange Road crossing is [OSM 792828021](https://www.openstreetmap.org/way/792828021), tagged tunnel=yes and layer=-1, endpoints (-584.2,-614.0) and (-568.9,-613.4); railway [1296006604](https://www.openstreetmap.org/way/1296006604) passes above it. Road approach ways 40006691 and 792828022 remain attached to the original road graph. A [Vijayavani local report](https://www.vijayavani.net/amp/story/news/east-monsoon-is-raging-across-the-district) corroborates water collecting below the Antaragange Road railway bridge. The actual rail geometry and level remain unchanged; the game cuts a real trench, with illustrative smooth approach ramps, retaining walls, asphalt and portal. The -3.25 m game floor, widths, roof clearance, ramp grades, masonry and lights are estimates; no surveyed road/rail heights are available. Both directions pass the automated driving regression. The separate residential underpass nearby (495844895) is not modified.

## Kolar KSRTC bus stand

The actual Doddapet premises is [OSM 496076059](https://www.openstreetmap.org/way/496076059) (not the old stand, depot or KGF). The mapped footprint and access roads are retained. Three existing OSM footprints (496076056, 496076057, 496076058) and three accepted Overture building footprints from 2026-12-16.0 underpin the new meshes; height estimates from Google Open Buildings Temporal 2023, modelled not surveyed. The nearby Vinayaka Hospital is not absorbed into the bus terminal. Internal access routes 792931088, 496076055, 792931087 and east spur 795921001 are unchanged and remain driveable. Existing OSM buildings date to 2017, so exact modern platform roles and canopy outlines are not verified.

Local visual references, not redistributed: [KA-07 Kolar new bus stand, February 2025](https://www.youtube.com/watch?v=ExyJMR3T-Ek), [December 2025](https://www.youtube.com/watch?v=ZzxVbLaSV3o), [2023](https://www.youtube.com/watch?v=JqMsTdOIo6Y), [newly built terminal 2018](https://www.youtube.com/watch?v=LldiWjcGm5g). Features observed: orange-red and cream fascia, Kannada sign, dark steel columns, cyan/blue corrugated metal roofs over boarding bays, cream walls with ticket windows and dark-grey dado, pale concrete platform, red/light-grey buses with dark windows. All recreated as original geometry and lettering; no video frames, photo textures or logos copied.

The sign is placed on the mapped MB Road/SH99 access spur; exact location and dimensions are approximate. Number/placement of bus props, kiosks, platforms, detailed roof truss geometry and windows are visual interpretation, not verified dimensions or live vehicles. The Karnataka Legislative Council [official reply, item 166](https://kla.kar.nic.in/council/Replies/starred/19082025/sq868%2819082025%29.pdf#page=59) says the proposed foot overbridge at KSRTC and MB Road was dropped; no pedestrian bridge added. Boundary/roads/building database © OpenStreetMap contributors, ODbL; Overture source information in public/landmarks/ksrtc-layout.json, see public/pilot/BUILDING_SOURCES.md.

## Dargah Mohalla evidence, 28 December 2026

KOLAR_GUMBAZ_EVIDENCE confirms the centreline used by the game. The assisted Green gumbaz route follows OSM 1200999112 and 495851108 to S5, about 120 m from SH99. S6 is a branch with no established gate. The arch location and 4 m lane width are illustrative. The game does not establish public vehicle access.

The dashed OSM outline 868202183 has no extrusion or collider. Its 5.23 m estimate aggregates model cells and does not establish a continuous roof. Unmodelled space does not establish a courtyard. The two separate Overture records A and B likely identify the same shrine. Pin C does not establish an entrance or shared parcel.

Open the map's Dargah 3D link for a separate facade study. Its two dome treatments, lattice panels, vents, finials and arched doors use written observations VIS-05 and VIS-06. The arrangement, dimensions and ornament are approximations. No source photos are included. To refine placement, obtain public exterior views from S4 toward the frontage and from S5 looking back along the lane, with a known dimension if possible.

The local account places the dargah about 50 m beyond the green arch with a mosque beside it. The two blue frontages on the nearby map show approximate game positions. Adjust the front, angle, scale and dimensions in src/passage.js for both the rendered models and collision boxes. The user-supplied exterior photographs and Khutub_dargah.mp4 show a continuous frontage. The view at 0–4 seconds shows the shrine gate and striped dome. At 10–11 seconds the view includes a two-vent wall and mosque portal on the right. The updated elevation interprets those details and the twin minarets. Dimensions, building depth and exact names on the signs remain provisional.

## Al Ameen ground

The resident identified the open ground on the right when driving from Clock Tower onto the bridge. The school parcel is OSM way 496076060. Five existing pilot footprints have illustrative campus finishes. No assignment of individual school or college wings is confirmed. The field surface, boundary treatment and Al Ameen sign are approximate. Explore → Al Ameen · bridge view uses an elevated camera until driving starts.

### Mission 1 street references

Run `node tools/mission1.mjs /path/to/KOLAR_M1_EVIDENCE` after a route change. The generated [street data](../public/mission1/street.json) adds selected roof estimates outside the pilot, skips terminal duplicates and keeps crossing roads clear. The median follows paired SH99 centrelines. Kerb dimensions, railing extents and storefront assignments are approximate. Each shop carries a Dot observation ID and host building ID. Category pins do not establish business identity or exact entrances. See [place credits](../public/mission1/ATTRIBUTION_ROADSIDE.md).

Visual references include three preview stills per video from [KA-07](https://www.youtube.com/watch?v=ExyJMR3T-Ek), [the bus stand vlog](https://www.youtube.com/watch?v=ZzxVbLaSV3o) and [the historical terminal view](https://www.youtube.com/watch?v=LldiWjcGm5g), plus Dot's storyboard observations SB-001 through SB-012. The bus colours, column bands, lattice supports and shelter scene use original geometry. Signal phases, exact shelter location and public auto access remain unresolved. The mission still ends on the existing internal route.

### KSRTC fork and Antaragange descent

Use the map shortcuts **KSRTC · left fork** or **KSRTC · signal turn** and hold GO. Both drives pass the mapped join at [260.2, −444.7] before continuing west. The preview rides leave fare progress unchanged. The side lane follows OSM way 792925957 from SH99 to 495847903. The signal and service lane meet at the same estimated 1.25 m drop. Widths, roadside kerbs and grade are approximate. The boundary follows premises 496076059, with openings left near mapped roads. It is not a surveyed wall.

The six supplied January 2023 street views inform the curved railing on MB Road, the grassy divider with narrow trees for roughly 100 m on Antaragange Road, and the poster wall on the station side. Tree and poster counts are illustrative.
