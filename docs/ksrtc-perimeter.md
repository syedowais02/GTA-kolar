# KSRTC bus station perimeter and approach correction

The resident reported the terminal still lacked proper visible boundaries.
The station's mapped [OSM premises way 496076059](https://www.openstreetmap.org/way/496076059)
is retained as a plot outline, **not a surveyed wall trace**. It anchors a
continuous enclosure treatment, with deliberate openings rather than a
blank apron surrounded by tiny kerbs.

Public January 2023 street-level views were checked visually on MB Road,
Antharagange Main Road, the west-side residential road and Karanji Katte
Main Road. The user's entrance photo and later public station walkthroughs
are separate appearance evidence. They show:

- The cream/orange pedestrian frontage behind an open approach, active
  roadside vendors and waiting autos. A walk-through gate connects directly
  to the platform hall.
- A substantial weathered masonry enclosure on the rear/west side, and a
  poster-bearing plastered wall along the southern approach.
- Low masonry plinth and metal fencing on the vehicle-side approach, with a
  clear opening into the terminal side. Exact current material changes,
  entries, wall heights and widths were not field-measured.

The game renders original wall and fence geometry against the licensed OSM
plot, with stone plinth, plaster panels, columns, coping and long dark metal
railings. North/east fence extent and material transitions are illustrative.
The frontage includes an open concrete forecourt aligned with the existing
entrance hall, including a visual pedestrian connection across the roadside
shoulder. Its extent is approximate and not a new mapped road. The roadside waiting shelter is offset away from the front
approach as an approximate visual placement, not a measured location. No
source photos, Google map imagery, street-view pixels, traced coordinates,
logos, names or poster material are embedded. The original source plot
and all mapped road geometry remain unchanged; the wall is inset only
where needed to avoid road conflict. Vehicle openings preserve both mapped
service approaches, including the northeastern service access [792931088](https://www.openstreetmap.org/way/792931088)
and the separate eastern stub [795921001](https://www.openstreetmap.org/way/795921001).
This is not confirmation that autos are allowed through them or that the
stub connects to the station loop in reality.

Source license: OpenStreetMap contributors, ODbL 1.0, existing
[building and geographic source notices](../public/pilot/BUILDING_SOURCES.md).
The dated browser observations establish visual context only; they are not
a geometry source. Earlier walkthrough and resident photos: [previous
station notes](ksrtc-realism-pass.md).

Tests run on the actual scene: `node tools/test-busstand.mjs` verifies
rear/southern walls and vehicle-side fencing, wall collision, access and
walkway clearance, every mapped road centerline and passage offsets.
