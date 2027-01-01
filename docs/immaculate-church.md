# Immaculate Heart of Mary Church exterior reconstruction

The Bangalore [Archdiocese parish directory](https://www.bangalorearchdiocese.org/parish-directory) confirms the Kolar M.B. Road Immaculate Heart of Mary parish (established 1865). [Public place listing](https://www.google.com/maps/place/Immaculate+Heart+of+Mary+Church/@13.140436,78.1360688,17z/data=!3m1!4b1!4m6!3m5!1s0x3badf0ed79eb32f5:0xce5399aef949823f!8m2!3d13.140436!4d78.1360688) pin at 13.140436,78.1360688, immediately east of Shathashrunga Police Bhavana. Public April 2021 frontage and August 2021 portico photos show twin flat-capped square cross-topped towers, cream stucco, Gothic pointed dark windows with white mullions, central red-and-cream raised-arms statue, shallow gable/central cross, projecting fascia, glazed wood doors and broad steps, stone plinth wall/black metal railing and tall palm plus conifer. Satellite view shows narrow long terracotta roof oriented north-south with short north-facing facade toward MB Road. No photo textures reproduced. Artistic facade proportions, side windows, tree geometry, gate/wall placement and height are approximate, not a survey. No interiors or actual access/security detail.

## Source envelope
Accepted roof detection overture:c240521b-e3bf-4bbc-b28f-1b3a0baa77e1, source archive from Overture release 2026-12-16.0 (Google Open Buildings, ODbL). 451.95 m² source area, 32.63m long axis, confidence 0.8822, AI roof height estimate 9.39m. The source envelope encloses the listed church pin. Full provenance and original transformed geometry retained in landmarks/immaculate-church.json. Estimated nave ridge 9.48m; model tower crosses rise approximately 13.3m, not surveyed. No matching accepted outer building duplicate found; named ID absent from current game asset JSON. Leave neighboring buildings and road topology unchanged.
 
## Integration
- The source asset is public/landmarks/immaculate-church.json and runtime mesh is src/immaculate-church.js.
- Integrated into src/game.js, src/world.js, src/landmark-streaming.js, src/places.js, and the world streaming test.
- The JSON asset contains no copied map images. Source data generation script tools/immaculate_church.py (run from repository root with original KOLAR_DIGITAL_TWIN.zip argument); it creates the landmark JSON.
- Run node tools/test-immaculate-church.mjs from the repository root.
- Retain only exterior mesh, canopy/scene reservation, and simple road-safe collisions. Static landmark is lazy streamed, mobile model uses reduced details; single merged vertex-colored draw.
