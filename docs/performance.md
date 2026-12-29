# Rendering and loading performance pass

## Observations

The desktop browser demo of [Namma Benglooru](https://benglooru.com/how-to-play/) documents caching, automatic quality selection and WebGL2 support. Its [public changelog](https://benglooru.com/updates/) describes lighter graphics on low-memory machines, shorter loads, reduced work on offscreen ground and distant objects, fewer decorative props and lower render cost while paused. Its [new build comparison](https://benglooru.com/game/) is a different, ongoing Android/PC production; the free browser demo is laptop/desktop-only. Do not assume its unpublished engine implementation. The cloud browser refused the demo because WebGL2 was unavailable, so no comparative FPS measurement was made. The shared trailer buffered in the cloud; the official visual comparison showed more detailed foliage/materials, warm shadows and fuller street life.

Kolar's prior game loaded ~2.4 MB of public scene data (plus JS), indexed geometry, generated all large landmark exteriors, terrain and facade textures, and performed the first render before showing an interactive game. The five-minute user-reported wait cannot be reproduced or assigned to a single cause without that device's GPU/network/timing readings. Large eagerly generated meshes/textures, GPU compilation, hardware acceleration and memory pressure are all relevant.

## What changed

- Static world working sets: landmark meshes, outer footprints, terrain grids and street facade atlases are spatially generated around the player. A 128m tile grid and conservative camera-range envelope avoid removing source geometry in the visible area. The larger retention radius reduces churn; distant assets are disposed, including their procedural canvas backing allocations, while shared terrain/building materials remain alive. Colliders are built before local collision checks, including on Explore jumps.
- The source road graph, building coordinates, slopes, names, terrain provenance, authored landmark models and driving rules are kept. Historical canopy uses spatial buckets instead of rescanning the entire dataset and no longer disappears simply because the player is over 1km from Clock Tower.
- Road ribbon geometry has a bounded six-cell LRU cache: revisiting a cell reuses actual geometry instead of creating it again.
- Routing now uses a binary min-heap for the Dijkstra frontier, avoiding repeated linear minimum scans. Equal-cost ordering is deterministic; source and destination handling remains the same.
- Auto begins with a device-aware resolution/shadow tier, checks sustained frame time and adjusts resolution gradually. PC/High (up to 1440 px), Phone (800 px), Low (600 px), and Auto can be selected at startup or on the map; the chosen mode is saved locally. Phone/Low turn off real-time shadows and reduce the base storefront atlas size. No user telemetry is transmitted. The PC choice prioritizes sharpness, not guaranteed FPS.
- Boot UI has explicit WebGL2 and fetch failure messages, 60s per-asset request timeouts, progress phases, and a short, skippable camera reveal using the existing city scene. Any interaction skips it. There is no extra media download. Map/background rendering is skipped while paused.

## Measurements

Measured on the Dot cloud CPU, using real Three.js mesh generation with a mocked Canvas 2D context and no GPU. These are engineering regression measurements, **not actual browser load time or frame rate**.

| Metric | Previous/eager | New streamed initial state |
|---|---:|---:|
| Heavy static subset (landmarks, terrain, outer roofs, facade atlases) | 1,147,335 vertices | 16,352 vertices |
| Geometry backing buffers for subset | 39.9 MB | 0.70 MB |
| Estimated raw RGBA texture base level for subset | 110.5 MB | 44.0 MB |
| Full CPU world setup + first-frame submission, mock renderer | 4002 ms | 2121 ms |
| Dijkstra, 64 route pairs (all identical paths) | 7725 ms | 2090 ms |

Different runs vary; the raw texture estimate excludes mipmaps, shared/static textures and browser implementation details. The CPU-only tests never compile GPU shaders or verify actual visual performance on a device. The browser's graphics capability is unavailable on this cloud computer. Use the following local diagnostics before claiming a real speedup.

## Device verification

Run `git pull`, then `npm run dev`. Open the local URL with `?perf=1` (e.g. `http://localhost:5173/?perf=1`). The overlay shows approximate frame time, rendered draw calls, triangles, active geometry/textures, render scale, resident landmark count and first-frame timing. In browser DevTools, `kolarPerformance()` returns the same local metrics and data/world/first-frame timing; no collection leaves the device.

Test Clock Tower → KSRTC → Stadium → Bilal Masjid, including Explore jumps and return to Clock Tower. Drive with Auto, then Phone/Low and compare. If WebGL2 fails, enable browser hardware acceleration/restart and check the browser GPU page (`chrome://gpu`, or Firefox `about:support`). Test on a real Android browser via trusted same-Wi-Fi Vite host if desired. No Android native package or measured phone compatibility is claimed.

`npm test` runs terrain, route, landmark/collision, streaming/eviction, quality policy and a full CPU world smoke test. `npm run bench:routing` compares the exact pre-optimization route algorithm at the previous commit; all 64 paths must remain identical. `npm run build` produces the production app.

## Next graphics phase

Use the retained geographic evidence to improve a small contiguous district at a time: reusable bark/leaf and pavement materials, layered shop-window/door textures, deliberate lighting/color grading, a small number of higher-quality characters/vehicles, and cheap baked contact-shadow detail. Keep standalone landmark inspection and current low/high performance modes. A cinematic reveal should be skippable; evaluate desktop and Android profiles independently before adding rain/night/post-processing. Do not invent buildings or copy Benglooru assets. The reference trailer is visual direction, not license or survey evidence.
