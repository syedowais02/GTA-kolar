# Gangamma turning to Bilal Masjid: road and street reconstruction

Resident correction supplied 31 December 2026: the road descends smoothly
from the Gangamma turning to around halfway towards Bilal Masjid, then
continues over mostly level ground. The owner also described a white
multi-storey building with commercial floors below apartments.

## Road

The exact mapped route is OSM way **72102109**, from [720,-879] at the
north side of the Gangamma junction to [756,-1153.3] near Bilal Masjid,
276.7 model metres. See `ksrtc-bilal-terrain.md` for source DSM provenance
and the local longitudinal correction: about 5.97 m of decline over the
first 138.3 m, then 0.60 m over the rest. The original source endpoint
elevations and centerline alignment are retained; exact grade is
interpretive and not a surveyed measurement. All geometry and physics
share `grade()`; correction is smoothly blended into nearby shop parcels
and the source terrain. January 1 resident follow-up: the first
40 m now fall about 2.49 m rather than 1.71 m. The previous midpoint
and the entire second half remain identical; no road discontinuity,
new terrain data or surveyed elevation claim is introduced.

## Route frontage

Public January 2023 Street View observed from these distinct panoramas
(qualitative evidence only, no images redistributed):

| Road position | Source | Observed typologies |
|---|---|---|
| Near the turn | [KNNVY4uPnfypOG0I0VP7vA](https://www.google.com/maps/@?api=1&map_action=pano&pano=KNNVY4uPnfypOG0I0VP7vA&heading=0) | Pharmacy and general retail, upper textile floors, green balcony, metal awnings, wires |
| Initial downhill | [BvVUh9J8AX4MY8lcNakZXg](https://www.google.com/maps/@?api=1&map_action=pano&pano=BvVUh9J8AX4MY8lcNakZXg&heading=0) | Cream balcony/red upper shop fronts, electronics shutters/counters, shaded timber row |
| Mid-route | [O8GGvDufKyZBF5QLjnUImA](https://www.google.com/maps/@?api=1&map_action=pano&pano=O8GGvDufKyZBF5QLjnUImA&heading=0) | Narrow timber/doorframe shops, weathered shutters; teal provision store and metal awnings |
| Bamboo Bazaar | [b2M8hog_WHl8gSB9sjVgdw](https://www.google.com/maps/@?api=1&map_action=pano&pano=b2M8hog_WHl8gSB9sjVgdw&heading=0) | Wooden frames, blue plaster/iron balcony, teal and maroon workshops |
| Approach to Bilal | [upVnNa1LuCOX2X3U6jEyXg](https://www.google.com/maps/@?api=1&map_action=pano&pano=upVnNa1LuCOX2X3U6jEyXg&heading=0) | Yellow hardware shop, pipes/tubs, exposed brick, paint/cement/metal shops and unfinished rebar |

The embedded `bilalRoute` field of `public/landmarks/amarapete-context.json`
records a dated panorama anchor, accepted source roof ID and exact selected
road-facing edge for each frontage. 29 source facade edges, 76 bays,
six low-confidence source roof candidates accepted for visual rendering
because independent Street View corroborates continuous retail rows,
with their original IDs, polygons, uncertainty and source metadata
retained. No new freely invented roof polygons for these units.
Individual shop names/bay widths, signs, utility pole anchors and parked
motorcycle positions are original approximate scene details (not a
current tenant inventory). Real roof base and geometry is not duplicated:
the original generic front overlay is suppressed for the detailed source
IDs, with the rest of the source roof and collision geometry retained.

Four independently streamed ~70 m sections contain original recessed
shopfronts, awnings, shutters, timber stacks, patterned balcony rails,
worn concrete patches, utility wires and safe parked motorcycles. The
route model needs no additional network asset or new texture atlas. It
passes 130,515 sampled road/shoulder checks and uses 7 mesh calls across
the four streamed groups (59,762 submitted triangles including parked
motorcycle instances).

## White commercial/apartment building opposite Bilal

[January 2023 direct facade panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=LyPKHuRWyXaDQmHAVjWxkA&heading=85&pitch=10)
shows the probable requested four-level pale white/cream mixed-use
structure opposite Bilal Masjid: ground-floor timber/hardware retail,
a higher row of beige shutters, two residential-looking balcony levels
with shallow arched openings, dark windows, black ornamental railings,
ornate cream cornices, broad stone entrance steps and interlocking
paving. The owner described the upper floors as apartments but was
uncertain about the intermediate floor; we reproduce the visible
exterior rather than asserting interior use or residents.

No matching accepted or uncertain licensed roof outline was found for
the big building in the archived data. Public satellite imagery confirms
a large built block east of the road, immediately north of the mapped
eastward Gulpet side lane (OSM 792127899). The original estimated
21 x 19 m, 12.8 m-height review envelope and apron are anchored to
independent mapped carriageway geometry, not traced proprietary imagery.
The synthetic ID is `reference:bilal-east-white-mixeduse-2023`; exact
depth, footprint, height, rear facade and current shop tenancy remain
unverified. No accepted mapped roof is removed. The detailed exterior
uses one merged vertex-colored mesh (~42.9k triangles), with individual
paving aligned to the corrected road grade. All geometry samples and
collider corners clear mapped carriageways.

The apartment can be opened independently in Explore (white commercial
apartments opposite Bilal; optional `?study=bilal-apartment` orbit view)
or seen in the actual street. No external imagery assets, paid service,
or additional initial data request is introduced.
