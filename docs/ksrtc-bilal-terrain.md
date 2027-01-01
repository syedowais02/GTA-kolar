# KSRTC eastbound streets and Bilal neighbourhood: contextual elevation

The source is the existing Kolar digital twin archive, not a new satellite
download. The Copernicus DEM GLO-30 raster `terrain/elevation_wgs84.tif`
uses the same 845.0273 m EGM2008-relative Clock Tower datum and SHA-256
as the earlier MB Road terrain. It is an approximately 30 m digital
**surface** model, containing roofs and vegetation and radar-derived
elevations from the 2011–2015 acquisition period. A Gaussian filter
(sigma one native pixel) and bilinear interpolation reduce some local
noise. The 1,064 derived 30 m samples preserve the broad surface trend,
not surveyed curb levels, bumps, entrances or actual pavement gradients.

## Why this surface is appropriate

The resident describes a descent after turning left before a temple and
heading north toward the Bilal neighbourhood. The archived DSM supports
the broad downhill trend on both candidate routes. Exact values below
are model-relative metres, not measured street levels.

| Source map road coordinate (game x,z) | Contextual grade vs Clock Tower (m) |
|---|---:|
| KSRTC (234,-546; existing model retained) | -4.14 |
| East road (445.5,-504.8) | +2.29 |
| Candidate northward turn (551.6,-509.9) | +1.45 |
| (553.3,-573.2) | +0.21 |
| (662,-568.3) | +0.02 |
| (662.9,-621.7) | -0.33 |
| (692.5,-751.8) | -2.66 |
| (720.3,-869.9) | -5.73 |
| (731.4,-960.2) | -8.21 |
| (742.2,-1040.6) | -10.81 |
| Bilal roadside (754.8,-1144) | -12.29 |
| Alternate west branch (534.4,-785.9) | -2.88 |

The renderer crossfades the old MB Road patch into the same unwindowed
DSM rather than adding two heights together. The south, east and north
outer bounds gradually return to the existing game datum. Two additional
non-overlapping ground meshes share the same grade function as road
surfaces, source building bases and driver physics. The old station,
Clock Tower, western split-level road, campus and railway underpass
remain unchanged. Mountain panorama observer adjustment prevents
counting this terrain offset twice. The road plan geometry remains the
archived OSM ways, including 133638065, 795931586, 133638021, 72102109
and western candidate 133639078; exact resident turning sequence is
not inferred merely from the descent. No proprietary imagery or
fictional contour measurements were used.

Validation: `node tools/test-east-terrain.mjs` samples 1,475 points on
the actual mapped ways, confirms maximum sampled contextual longitudinal
grade 4.6%, shared driver/road/ground elevation, disjoint meshes and
flat-slab clipping, and preserved previous station and underpass.
Additional visual architecture is independent from this terrain evidence.

## Resident correction: Gangamma turning to Bilal (31 December 2026)

The owner clarified that the road descends smoothly from the Gangamma
turning, reaches flatter ground about halfway to Bilal Masjid, and
continues normally thereafter. The raw DSM profile in the table above
distributed the descent along all of the road; those original source
values remain available as `eastSource` but are not surveyed pavement
elevations.

For the 276.7 m mapped section of OSM 72102109 from [720,-879] to
[756,-1153.3], the corrected candidate profile keeps the source height
at each endpoint (-5.98 m and -12.54 m relative to Clock Tower). A
continuously differentiable Hermite curve redistributes the fall so the
first 138.3 m descend about 5.97 m; the remaining 138.3 m fall only
0.60 m (maximum simulated grade 0.59%). On January 1, the resident
requested a steeper initial descent while retaining the approved middle
and end. A smooth, zero-endpoint correction front-loads the existing
elevation drop: at 20 m the decline is now about 1.06 m (previously
0.72 m), and at 40 m 2.49 m (previously 1.71 m). The peak modeled grade
is 7.3% earlier in the first half, compared with the previous 5.8%.
The midpoint and full second half are mathematically unchanged.
These are model estimates chosen to match the resident description,
not measured survey figures. Crossfall is preserved by applying the
longitudinal correction uniformly across the carriageway, then smoothly
feathering it to zero 42 m away. Beyond Bilal a short derivative-matched
taper joins back into the source terrain. The road centerlines are
unchanged; terrain, road mesh, driver physics, nearby source building
bases, sidewalks and decorative props all use the same global grade.

Validation in `tools/test-east-terrain.mjs`: source endpoint equality,
monotonic descent and a near-level second half, bounded change in road
gradient on 1 m samples, smooth lateral blending, ground normals,
streaming tile continuity and driver elevation equality. The existing
landmarks and prior station/underpass tests remain unchanged.

## Reproduction and licensing

`/usr/bin/python3 tools/east_terrain.py /path/to/KOLAR_DIGITAL_TWIN.zip`
(Python GDAL, NumPy, SciPy). No API, billing or external download.
The generated `src/east-terrain-grid.json` retains source raster hash,
datum, sampling information, attribution, disclaimer and public licence
link. Copernicus GLO-30 Public licence:
https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf

Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus
Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European
Union and ESA; all rights reserved. The organisations in charge of the
Copernicus programme by law or by delegation do not incur any liability
for any use of the Copernicus WorldDEM-30.

## January 1 Riti/Jawa entrance refinement

The resident also requested a sharper onset of descent on the road beside
Manappuram/Jawa. On the same mapped 29.3 m entrance to the V-cross
(way 792185986), the first 10 m now fall about 0.70 m, formerly 0.30 m;
peak modeled slope is 9.2%. The original approximately 1.54 m total
drop at the fork and the continuation beyond it are unchanged. The
local correction vanishes at both endpoints and beyond a 14 m lateral
envelope, with no change to navigation or independent car height.
The exact road angle and elevation remain interpretive rather than surveyed.
