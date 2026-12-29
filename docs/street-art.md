# Kolar street art pass: replace toy-like flat surfaces

This pass responds to the resident's feedback about generic boxes, flat textures and
poor road appearance. It retains the licensed mapped roads, roof polygons, source
height estimates and existing landmark geometry. Exact present-day façade geometry,
shop tenants, window counts and street surface condition remain unverified.

## Asset provenance

The three WebP atlases in `public/art/` were created specifically for the project
with OpenAI's built-in image generation tool. They are **original illustrative
materials**, not real street photography or measured reproductions:

- `materials.webp`: asphalt, paver, weathered plaster, compacted gravel.
- `shops.webp`: generic provision shop, closed shutter, glass retail bay, timber merchant.
- `houses.webp`: four generic plaster/door/window residential bays.

The original prompts requested orthographic, evenly illuminated surfaces, no
logos, no people, no readable lettering, no copied real building. Each
quadrant was cropped and resized to a compact texture tile, then compressed.
The existing fictional shop-name text is drawn over the intentionally blank
fascia; the textile storefront retains its distinct original visual.
Combined WebP download is 944 KiB. Coarse box-shaped market goods and parked two-wheelers are omitted when the richer frontage atlas is active. Atlases are optional, loaded concurrently
with map data with bounded timeout, and have a procedural fallback.
No external paid assets, remote fonts or APIs are required.

## Changes

- Photographic-style storefront and house textures applied on the source
  polygon frontage planes, with weathered wall material behind them.
- Layered exterior windows, varied metal/wood frames, glass highlights,
  three-dimensional sills, shallow shades and masonry caps; geometry follows
  each source roof edge, not an arbitrary box. Dedicated schools and custom
  landmarks remain separately modeled. Window decoration is non-colliding
  and is only built near the player; ground-level shop/house facade art is not
  covered with duplicate window relief. Far or low-quality buildings retain
  texture-based detail. Shared materials survive tile eviction.
- Road palette now uses actual generated asphalt albedo, softer edge tones,
  weathered gravel, pavers on the existing illustrative threshold aprons,
  and subdued neutral curbs. No new mapped road widths, junction routes,
  invented road paint, or sidewalk parcel boundaries. Graded slopes and
  railway underpass remain unchanged.
- Organic textured canopy lobes with continuous normals, natural foliage tones,
  instanced tapered cylindrical branch/trunk supports in place of rectangular
  beams; same historical source canopy and non-colliding support rule.
- Cleaner, less orange daylight and atmospheric haze, 1024px shadow map on
  shadow-enabled quality settings, and a subtle shared plaster layer on bare
  pale landmark masonry without replacing unique signage or colored ornament.

## Verification and limitations

`npm test` runs the route, road, terrain, landmark, collision and streaming
regressions plus `test-art.mjs` (atlas size and application, material bindings,
unchanged mapped-road vertex positions, exterior detail bounded to the source
outline, shared texture eviction and foliage geometry). The CPU-only world
smoke exercises the art-enabled path at Clock Tower plus five location jumps.
The production build succeeds.

An offline Three.js scene export was inspected using Blender CPU rendering
with actual atlas raster data, for material/geometry review only. The Blender
lighting and material shaders differ from the browser's WebGL shaders; it is
not an in-game screenshot or a measured FPS benchmark. The cloud browser
currently lacks WebGL2, so real browser rendering and measured FPS must be
checked on the resident's laptop. `?perf=1` is available from the earlier
performance pass.

The generated photos add rich surface detail but are generic exterior
interpretations. A production-quality city still needs bespoke landmark
silhouette/architecture work in selected, contiguous blocks, authentic
street-level source references, better vehicles and people, detailed urban
hardscape, and a real-device visual/performance validation. Do not fill
unverified empty space with fabricated footprints just to make it look dense.
