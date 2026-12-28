# Kuvempu Park and government school context

## Confirmed park geography

- [OpenStreetMap way 485554988](https://www.openstreetmap.org/way/485554988) names Kuvempu Park. Its mapped polygon (9,721 m² in the game's approximate local projection, about 2.4 acres) is already in `public/city.json`. The new land surface follows it unchanged. Three mapped pedestrian paths in the same data file are clipped at that boundary for the interior rendering. No additional drivable roads, shortcuts or speculative cross-park paths are added.
- [Kannada Prabha, 19 August 2025](https://www.kannadaprabha.in/amp/karnataka-news/kolar-s-kuvempu-park-is-languishing-without-maintenance/articleshow-5izq07x) independently identifies Kuvempu Park on Antaragange Main Road in Kolar. Its photograph shows mature tree trunks, short clipped hedges, grass interspersed with earthy ground, a pale stone/concrete bench and a circular pale basin. The report states that stone benches, two named statues and surrounding drainage are present, but maintenance was poor at that time.
- [Namma South India park tour, 2023](https://www.youtube.com/watch?v=s_xH9_5OelA) public video preview images independently show a hedge-bordered earthen walkway, concrete/stone benches, a prominent bust on a tapered stone base and a seesaw in a small children's play area. Full playback and camera poses were not verified. This is visual appearance evidence, not mapped positions.
- The world now uses pale narrow raised edging around dusty textured footpaths, subdued grass/earth and clipped hedge forms, six illustrative benches in the photographed type, and open areas under the canopy. These are original procedural meshes/materials. Bench count, dimensions, path width and hedge placements are approximate scene details along real mapped paths, not a survey. The statues, circular basin, playground equipment, gate architecture and drainage layout are deliberately not placed, because the sources do not establish their coordinates. A later boundary pass adds a restrained enclosure (see below), not a survey. The weather-related standing water shown in the 2025 report is not presumed permanent. No third-party image, video frames or audio are included in the game.
- Explore **Kuvempu Park · Main Road** starts on the actual Antaragange Road centreline. The earlier interior-adjacent park view is retained.

## Boundary and frontage realism pass

- A January 2023 public street-level view of the road frontage (viewpoint approximately 13.137002 N, 78.1252408 E, looking south, [view](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=13.137002,78.1252408&heading=175)) was visually inspected: the mature trees stand behind a low stone/plaster masonry plinth and dark metal mesh/rails. The 19 August 2025 Kannada Prabha park photo above independently shows dark panelled mesh and posts behind the low hedges. [Vijayavani, 15 August 2025](https://www.vijayavani.net/district/youth-hooliganism-in-kuvempu-park) independently identifies the park location and mentions the surrounding drain, poor drainage and stone benches.
- The new model uses a muted masonry base, thin dark posts/rails and a procedurally generated see-through wire mesh, along the OSM polygon with approximate insets, not opaque walls or speculative ornament. The model does not copy, trace or distribute Street View/photographic imagery. Dimensions (~0.56 m base and ~1.51 m total) are visual estimates, not measured. There is no verified gate location or exact drainage geometry.
- Small inward offsets avoid the public streets; the western residential roads overlap/approach the mapped park boundary so that side uses a larger illustrative setback (7.8 m). The remaining edges use 1.0–1.7 m offsets. The ground plot is unchanged. Candidate panels are omitted wherever their full length would violate mapped road clearance or block an existing pedestrian connection. The two known pedestrian paths remain open. The openings and gaps are conservative game clearance, not surveyed gate widths or access rights.
- 200 short fence panels provide approximately 450 m of visually coherent frontage and perimeter coverage, with aligned collision shapes. Each panel is checked across its length, not merely its centre. The mapped public roads stay traversable. The park floor now follows the game's regional grade instead of floating at the eastern tip; the original non-repeating procedural earth/grass texture reduces obvious tiling. All existing canopy samples, mapped path geometry and historic bench evidence are retained; no electric props have been introduced.

## Additional canopy, kept separate from building footprints

`public/landmarks/kuvempu-canopy.json` contains **65 extra historical model canopy samples**, each [game X, game Z, height estimate m, visual crown radius m]. The 195 × 125 pixel 1 m nominal nearest-neighbour raster window covers the park only, from the [Meta/WRI CHMv2 open dataset](https://registry.opendata.aws/dataforgood-fb-forestsv2/), CC BY 4.0. The source tile 1233033130 is identical to the existing Kolar pilot/stadium data, with source acquisition metadata 2019-04-25. The clip includes 9,956 sampled pixels inside the OSM park, 5,217 pixels ≥3 m, 1,220 extra eligible cells beyond the pilot margin. Aggregate into 5 m blocks after rejecting clusters smaller than four cells and bins smaller than three cells; retain only centres outside the 506 m circle so that the existing 500 m pilot is not duplicated. These samples describe modelled canopy, **not individual mapped trees or present-day observations**.

Reproduce from the repository root without fetching a country dataset:

```sh
GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR gdalwarp \
  -te 78.125095 13.135887 78.126850 13.137011 \
  -te_srs EPSG:4326 -t_srs EPSG:4326 -tr .000009 .000009 \
  -r near -dstnodata 255 \
  /vsicurl/https://dataforgood-fb-data.s3.us-east-1.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/1233033130.tif \
  /tmp/kuvempu-canopy.tif
python3 tools/kuvempu_park_data.py /tmp/kuvempu-canopy.tif
```

Source attribution: Meta and World Resources Institute (WRI), 2026, Version 2 High Resolution Canopy Height Maps (CHMv2), accessed 29 December 2026. Source imagery © Vantor. CC BY 4.0, [license](https://creativecommons.org/licenses/by/4.0/). No underlying imagery redistributed. See also `public/pilot/CANOPY_LICENSE.md`. OpenStreetMap boundary and path geometry © OpenStreetMap contributors ([ODbL 1.0](https://www.openstreetmap.org/copyright)). The derived canopy array remains a separately attributed layer.

## Likely government school

There is a plausible match for the user's old government school between the park and stadium:

- [Official district polling station list, page 5](https://cdn.s3waas.gov.in/s3c0f168ce8900fa56e57789e2a2f2c9d0/uploads/2023/12/2023121383.pdf#page=5), entries 166–167, identifies New Government High School, Keelukote Extension, Kolar. It identifies the institution, not its building geometry.
- [Karnataka Legislative Council paper, page 1](https://kla.kar.nic.in/council/house/Paperlaid/141/76/76.pdf#page=1) contains a public office address opposite the New Government Pre-University College, 6th Cross, Kuvempu Nagar, Antaragange Road, Kolar. This independently confirms the institution's street context.
- [School directory entry](https://stackschools.com/schools/29190738303/new-govt-p-u-college) lists New Govt P U College, UDISE code 29190738303, ward 24 Kilkote Extension, started 1962, government secondary and higher-secondary school (8–12). Its publicly supplied location link gives **13.1367099999497 N, 78.1234809998385 E** (game X/Z approximately -324.79, -501.51). The point, provided by a third-party school directory, is not a verified school entrance or parcel centroid. A separate booth-coordinate aggregator reports a contradictory location more than 1 km away; it is not used.
- Official school documents and news corroborate the named school, including college code MM0090 in the [Karnataka Legislative Council 2023 reply, page 103](https://kla.kar.nic.in/council/Replies/starred/04122023/sq84%2804122023%29.pdf#page=103), but no license-compatible survey or exact parcel outline, entrance geometry, full building elevation or campus layout has been established. An indexed official 2026 polling-station exterior photograph description suggests a long cream/pink single-storey building with repeated doors/windows and steps or ramp. A separate indexed exterior photo description suggests a dark metal gate and curved blue-white Kannada sign; neither photos nor exact locations could be verified directly. No school gate placement is inferred from these descriptions. The new neutral cream/pink contextual building tint is therefore a **provisional rendering choice**, not an assertion of current precise colors.

The real-source stadium-environs roofs near that directory location are retained. Three source-derived higher-confidence candidate roofs nearby are given a neutral cream/pink material instead of a fabricated house palette. They retain their independently model-derived geometry and existing height estimates:

| Overture building ID | Plan area approx. | Height estimate | Offset from directory point |
|--|--:|--:|--:|
| 1a51b2d1-e60d-4b86-aaa7-d6d54299eed2 | 323 m² | 4.54 m | 7.5 m from footprint |
| 5a25011d-a0e1-40ab-8bef-15961b727c4c | 349 m² | 4.95 m | 18.3 m |
| faa1485b-3700-4835-b752-659f7f6bfc8f | 170 m² | 5.42 m | 12.3 m |

These are **candidate roofs**, not confirmed specific classrooms or ownership. No school gate, perimeter wall, schoolyard joins, sign or additional blocks have been invented. Explore **Government school area · provisional** looks from the original Antaragange Road edge at the reported directory point. It does not assert public school access. Building source attribution is preserved in the separate stadium environs data and `public/pilot/BUILDING_SOURCES.md` (Overture/OSM/Google Open Buildings distinct open datasets, ODbL). No Google Maps images were traced or added.

## Regression checks

`node tools/test-kuvempu-park.mjs` checks exact source boundary, valid non-overlapping canopy, actual mapped road viewpoints, finite geometry, grade conformity, fence coverage, both pedestrian openings, bench containment and scene/collision registrations, plus thousands of actual game collision samples along mapped public lane positions. A complete build and browser smoke test is covered by the shared integration.
