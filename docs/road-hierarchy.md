# Road hierarchy: major asphalt versus neighbourhood lanes

The current source snapshot includes OSM `primary`, `trunk`, `secondary`,
`tertiary`, `unclassified`, `residential` and `service` roads. The OSM [India
highway classification](https://wiki.openstreetmap.org/wiki/Tagging_Roads_in_India)
and [width](https://wiki.openstreetmap.org/wiki/Key:width) documentation
separate network function, tagged lane/width data, and estimates. Many
widths in Kolar are estimates; they are not street surveys.

The modeled pavement distinguishes dark charcoal arterial asphalt,
medium-grey connecting roads, warmer aged residential pavement and narrow
service/access lanes. In the studied MB Road corridor, earlier dated road
views (listed in `mb-market-corridor.md`) show divided asphalt, a black/yellow
median and narrow roadside access lanes. Poorvika's dated May 2023 public
exterior photograph also shows adjacent shops, parked two-wheelers and the
road surface. Photo pixels are not included in assets.

| Road role | Original estimate | Proposed visual paved width |
|---|---:|---:|
| MB Road one-way carriageway, 133159111 / 792443180 | 4.50m | 4.86m |
| Undivided estimated primary (typical) | 7.00m | 7.76m |
| Tippu Sultan connector, 72102109 | 5.50m | 5.76m |
| Riti graveyard residential fork, 792127904 | 4.00m | 3.28m |
| Jawa side service lane, 792526078 | 3.50m | 2.85m |

Widths above illustrate model policy, not measured local conditions. Every
explicit source width or width derived from tagged lane count is unchanged.
The main paved area expands only into the former modeled road shoulder
(maximum 0.38m per side; 0.18m on divided one-way estimates); the overall
road-plus-shoulder extent, grade, centreline, buildings, kerbs and routing
remain unchanged. Residential/service lanes shrink only within their
existing envelope, with light worn shoulders rather than artificial narrow
sand strips in the travel lane. The overview uses the same paved width
policy; clicking a road shows both modeled paved and previous source widths.
The road class is a proxy for network function, not a verified zoning map.

`tools/test-road-hierarchy.mjs` verifies source widths, visual geometry,
major/minor colour distinction, and safe median center clearances on the
actual map. The regular road tests verify the continuity of junctions and
existing source routes. No real-device GPU measurement is claimed.
