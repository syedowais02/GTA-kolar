# Barline housing and Shathashrunga Police Bhavana

This pass addresses the request for the housing and event hall immediately
east of Jamia Barline Masjid (SH99/MB Road). It is an exterior-only
game reconstruction, not a survey, not an internal access plan, and not
a claim about any occupant or vehicle.

## Evidence and geometry

* [Jan 2023 public street panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=qgt-uI1_QccBhMP_4fIHZQ&heading=148&pitch=0):
  the white/cream flat-roofed residential blocks, beige lower storeys,
  recessed or framed windows, small projecting balconies, blue/black
  roof tanks, low white plaster frontage wall, young trees, and a narrow
  dusty side lane beside the mosque with open drainage shoulders.
* [Shathashrunga Police Bhavana public listing](https://www.google.com/maps/place/Shathashrunga+police+bhavana/@13.1405125,78.1357031,19z/data=!4m6!3m5!1s0x3badf1f70bc64b93:0xcb0dec6f3a2e1d26!8m2!3d13.1405125!4d78.1357031)
  labels this as a wedding venue, at plus code 44RP+674, independently
  corroborated by [the wedding venue directory](https://bookmyvenue.co.in/venues/kolar).
  Dec 2022 daytime and Dec 2023 night exterior photos show a pale
  cream/peach front, broad curved roof profile, tall rectangular piers,
  vertical window openings, central doors and split staircase leading
  to the central landing. The public satellite view corroborates repeated
  housing blocks immediately west of that event hall.
* The existing Kolar digital twin supplies 26 original Overture roof
  records (some accepted, many confidence-threshold review candidates).
  These are grouped into 13 simplified exterior masses. Rendering adds modest inward setbacks and architectural breaks to
  express the discrete blocks visible in aerial photos. Geometry stays
  inside or closely follows the licensed footprints, not a digitization of
  proprietary map pixels. Known exact roof source records and original
  rings, confidence and model heights are in `police-quarters.json`; individual
  unit divisions are not surveyed. Floor counts and facade details are
  photographic interpretations: two storeys in the first block, three in
  the repeated residential row. The entrance/front porch portion of the
  hall's irregular roof envelope is visually interpreted rather than
  rendered as an opaque wall so its staircase is visible.
* Existing generic building source record `overture:1cb1f622-8385-48c2-bfef-5c58e3966c28`
  is suppressed in the Gangamma context to avoid a duplicate. No outer
  building removals are currently required. Existing source roads,
  independent mosque, temple, market and slope geometry are unchanged.

The SH99 black/yellow median visible in the January 2023 panorama continues east from the mosque, using the midpoint of the original mapped carriageways, with gaps at mapped intersections and illustrative twin-arm lights. The side lane is a shallow decorative dusty strip and drainage verge from
the public photo, not an invented OSM navigation link. The visible wall
stretch is styled to the photo, its exact dimensions and property lines
remain estimates. Cars and young trees are deliberately non-identifying,
illustrative, clearance-checked scenery. No private or operational
interiors, occupant identity, security features or real vehicle
inventory are included. The public event hall gets an original text sign,
paved apron and exterior staircase, not an interior.

## Runtime and verification

Near-field entrance/housing geometry is one local streamed merged colored
mesh including an original geometry text sign, no copied photos or remote runtime assets.
At the checked revision, the high scene contains 160,536 vertices (53,512
triangles); low contains 115,404 (38,468 triangles). These are CPU geometry
counts, not actual mobile GPU benchmarks. `npm test` includes the targeted
test; all 2,773 mapped road-centerline positions tested clear the new
collision geometry. No browser/mobile FPS claim is made.

January 2 revision: the rear and sides now have representative masonry wall spans coordinated with the existing exterior geometry, collision-tested against public mapped roads. They do not reconstruct actual security, gates, lot lines, or access arrangements.
