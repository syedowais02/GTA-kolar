# Ammavaripet / Kalamma Gudi area

## Identity and route evidence

The most corroborated small temple on the requested KSRTC → Bilal Masjid direction is **Sri Kalikamba Kamateshwara Swamy Temple (Kalamma Gudi), Doddapet**. It is not Kolaramma Temple in the Fort area, nor the differently located Sri Kalikamba listings in Raja Nagar, Malur, Sugaturu, Hassan or Bengaluru. The user did not supply a formal temple name, so the association with the exact requested junction is a well-supported candidate rather than a field-confirmed match.

* [2025 Kolar district polling station list, p. 8](https://cdn.s3waas.gov.in/s3c0f168ce8900fa56e57789e2a2f2c9d0/uploads/2025/04/2025042428.pdf#page=8) names Kalikamba Temple Street, Aachari Street, Doddapete Anjaneya Swamy Temple Street, Raghavendra Swamy Temple Street, Ammavarpet Road and Killaripete in the same public service area. It does not locate individual buildings.
* [Vijay Karnataka, 12 Nov 2025](https://vijaykarnataka.com/epaper/2025/nov/12-nov/sardar-150-unity-march-in-kolar-for-youth-participation/articleshow/125274609.cms) describes a public route from Clock Tower via the new bus station and Kalamma Gudi Street to M.G. Road/Gandhivana. This corroborates the temple street's relation to the KSRTC approach.
* [Kannada Prabha, 16 Feb 2026](https://www.kannadaprabha.in/karnataka-news/special-worship-at-shiva-temples-on-mahashivratri-ocean-of-devotees/articleshow-nbwkaqs) names Kalikamba Kamateshwara Swamy Temple on Kalamma Guri Road in Kolar city.
* The open Overture Maps 2026-12-16.0 place source `c3835bcd-59a2-4fe1-b3ec-66925f3b5a87` places Sri Kalikamba Temple at 78.13217448° E, 13.13702426° N (source confidence approx. 0.520, CDLA-Permissive-2.0). This point falls inside the accepted Overture roof `e44e58ed-3b75-4464-8b04-c75fc180b911` (ODbL, Open Buildings record 7J5W44PJ+RV7W, confidence 0.796). The independent public place listing's plus code 44PJ+RV7 decodes to a closely matching point inside that same roof. Neither is a survey.
* The [January 2023 street panorama](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.1369%2C78.13217&heading=0) was inspected visually and shows a recognizable compact pale-yellow shrine immediately north of the road, grey/blue lower cornice, red trim above it, gilded stepped square tower with rows of mouldings and rounded niches, and a rounded fluted gold crown. This historical view is a qualitative reference **only**; no Google imagery, exact measurements, traced geometry, signatures, signs, people or textures copied into this model. The roof envelope is independently sourced from the openly licensed Overture dataset.

The visual also shows a neighboring cream flat-roof hall and a peach/cream decorated wall and dark metal gate. Their exact position and dimensions are not established from suitable independent source geometry. Those exterior structures are intentionally not modeled. The model is not a reconstruction of the sanctuary or public-access interior. The source roof estimates approximately 7.28 × 12.54 m (91.35 m² UTM) and 5.2 m median modeled height on only five 4 m effective cells; the highest architectural crown is visually estimated at about 6.23 m, not measured.

## Road relation and downhill uncertainty

Game coordinate convention is approximately x=(longitude−78.12648)×108300 and z=(13.1322−latitude)×111200. The accepted roof occupies about x613–621, z−545 to −533. The road anchor [615,−523.7189] is on OSM [way 133638065](https://www.openstreetmap.org/way/133638065), the public east-west road beginning at the bus-stand spur/SH99 junction [345.9,−523.8] and ending farther east. This identifies the physical frontage but does not prove the route's complete street naming.

Three left/northward branches before the shrine are plausible candidates for the user-described downhill turn:

| OSM way | Start → next point in game metres | GLO30 approximate surface elevations |
|---|---|---|
| 792510366 | [455.6,−503.3] → [463.2,−540.6] | 849.2 → 847.5 m |
| 133639078 | [506,−502.8] → [512.3,−578.4], continuing to [534.4,−785.9] | 845.7 → 843.9 → 842.6 m |
| 795931586 | [551.6,−509.9] → [553.3,−573.2] | 846.3 → 845.6 m |

All three may point toward the northern neighborhood; none is definitively identified as the particular left turn. The later broad northbound tertiary [way 72102109](https://www.openstreetmap.org/way/72102109) goes from [659.2,−530.9] north to [756,−1153.3], approximate surface descent 846.5 → 832.8 m. These are nearest-cell reads of the existing freely reusable Copernicus DEM GLO-30 DSM, not measured road gradients; built-up surface samples can include roofs and vegetation.

A candidate Bilal Masjid point at 78.133015625° E, 13.1425875° N lies inside accepted Overture roof `63a33e64-e70a-48bf-b4b5-93a655886f48` (682 m² approximate, 8.13 m estimated height). [Karnataka Assembly register 10 July 2023, p.60](https://kla.kar.nic.in/assembly/debates/debates10072023.pdf#page=60) independently identifies Masjid-e-Bilal in Khaki Shah Mohalla, also separately listing another Masjid-e-Bilal in Khutub Shahinshahnagar. Do not assume that all Kolar Bilal listings refer to one mosque.

## Source/geometry use

The temple layout's openly licensed Overture/Google Open Buildings source retains ODbL attribution. Overture places are CDLA-Permissive-2.0. Copernicus DSM is CC BY 4.0, with attribution retained in the game data. Original procedural mesh uses no external image assets. No precise measurements or artificial building footprints added.

Run `node tools/test-amarapete-temple.mjs` to validate that the original modeled geometry is bounded by the source roof envelope, solid collision covers the exterior, generated-house reservation is localized, and mapped road samples remain unobstructed.
