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
