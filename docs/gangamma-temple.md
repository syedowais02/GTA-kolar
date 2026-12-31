# Gangamma Temple and Jamia Barline Masjid frontage

The resident identified the tall statue in a glass enclosure, the adjoining
shops, and Jamia Barline Masjid. These corrections identify the Nalla
Gangamma Temple at Raja Nagar, not Sri Katari Gangamma near the traffic
police station. Both models are on SH99 beyond KSRTC toward Bilal Masjid.

## Evidence and limits

- [Shree Gangamma Temple directory and visitor descriptions](https://yappe.in/karnataka/kolar/shree-gangamma-temple/193967),
  [street photograph](https://files.yappe.in/place/full/shree-gangamma-temple-2659061.webp),
  [Jan 2023 street panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=4GZCfcA9mdStmnsO-71sbw&heading=140&pitch=24),
  and [SDUAHER p.71](https://sduaher.ac.in/storage/1672836415.40657.3.-Institutional-Distinctiveness-1_compressed.rAIr.pdf#page=71)
  establish the street context, the distinctive tall copper-orange framed
  glass enclosure, ornamental side mural, stair, purple-blue lower fascia,
  pink jambs and adjacent retail. The resident independently confirms the
  large statue. Its exact likeness, pose, colours and measurements are
  unclear behind reflective glass, so the original 3D sculpture is interpretive.
- [2023 Karnataka Waqf register p.59 item 32](https://kla.kar.nic.in/assembly/debates/debates10072023.pdf#page=59)
  names Bar Line Masjid, Sunni, Ammavarpet, Kolar. [Directory](https://www.trip.com/travel-guide/attraction/kolar/jamia-masjid-141484347)
  gives 44RM+2FJ, SH99 Raja Nagar. The [2025 exterior video](https://www.youtube.com/watch?v=X5c1R6xTsqs)
  and [daylight street panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=hAXy4xoc9XTlGoVZa90V6A&heading=178&pitch=0)
  show a broad cream two-level commercial facade, central green name sign
  and gates, entrance stair, stainless balcony rails, upper brown shutters
  and four slim white/green minaret tips with cream caps. No giant dome is
  visible, so none is added. Lower shop names/tenants are illustrative.
- Temple roof: Overture c558666f-5311-4593-b419-0776934e1955 (Google Open
  Buildings 7J5W44RM+2823, ODbL-1.0, release 2026-12-16), 49.89 m².
  11.72 m AI-estimated roof height from three 2023 temporal-model pixels,
  not surveyed; visual and collision north edge inset 1 m to keep the
  road clear. Source roof association remains approximate.
- Exact open frontage footprint for Barline Masjid is absent at the verified
  mapped pin. The frontage rectangle is explicitly synthetic and bounded
  by source road geometry; not an asserted cadastral outline. Modeled deck,
  minaret heights, retail bays and the neighboring orange shop block are
  approximations based on visible architecture. The accepted real source
  roofs are retained. The short yellow/black median likewise follows the
  gap between mapped SH99 carriageways shown in the street view.
- All images are used for viewing/reference only; no photograph, corporate
  logo, mural image, or source imagery is included as a game texture.

See public/landmarks/gangamma-temple.json for source records. The same
original meshes are used in the near-camera streamer and in the optional
Gangamma, Barline, and paired 3D studies. Test coverage: finite geometry,
transparent panes, material/triangle budget, collision clearance against
mapped roads, spatial streaming and eviction. No game navigation changes.

## Revised after resident review, 2026-12-31

The owner rejected the initial facade-only models and requested the true
seven-headed cobra, the rear and side elevations, and a deeper mosque
compound. The revised meshes address the new evidence:

- [Temple gallery photo, July 2019](https://www.google.com/maps/place/Shree+Gangamma+Temple/@13.1400032,78.1334146,3a,75y,90t/data=!3m8!1e2!3m6!1sCIHM0ogKEICAgICU6MbrkwE!2e10!3e12)
  shows the giant **seated, blue/turquoise-clad** statue behind a fine
  light-metal rectangular grid, with sculptural gold jewelry, a crown,
  a violet sign fascia and a multi-headed cobra on the front glazing
  ledge. The resident confirms exactly seven hoods. An original seven-
  hood sculpture sits outside the glass plane. The former standing
  red-green figure is removed. Three sculptured arches, floral edging,
  a sculptural roof crest, side stair and a faded blue side-panel
  interpretation match distinguishing visual features. Approximate
  model frontage is 6.25 m within the 9.1 m source-roof estimate; actual
  statue and façade measurements are not surveyed. The rear lane was
  not accessible through Street View and the wider gallery requires
  sign-in: the solid rear masonry, seams, original aged paint and rain
  pipe are restrained interpretive treatment, **not** a verified rear
  entrance or extension.
- [Mosque satellite view](https://www.google.com/maps/@13.140032,78.1336109,136m/data=!3m1!1e3)
  shows a long compound extending south beyond the roadside commercial
  building, a wide central pale roof, side wings and a small rounded
  structure near the southern edge. East/west street angles reveal
  varied white/green minaret tips rather than four identical towers.
  The full reconstructed compound uses eight rear sections: the
  accepted Overture roof 613fb751-972d-4417-87ad-5ae94adb4e92 (removed
  from generic building rendering and incorporated into the mosque),
  four lower-confidence Overture detections visually corroborated
  against aerial form, and three explicitly provisional connecting
  envelopes for visually visible roofs. The candidate rounded rear
  feature is modeled as a small domed vestibule, consistent with the
  resident's recollection; exact doorway, colors and usage are not
  confirmed. Side/rear elevation details remain interpretive. The
  source polygons and statuses are preserved in the layout.
- Storefront layout now uses varied shutter/entry/stair widths, bilingual
  mosque sign, original typeset shop labels, weathered concrete, recessed
  entrances and the observed green parapet accents. Surroundings use
  five additional road-safe licensed roof footprints from the archived
  city dataset and seventeen source-edge frontage bays on the nearby
  SH99 corridor; exact tenants are not asserted. Parked motorcycles,
  painted divider, dusty commercial apron and overhead services are
  original lightweight scene interpretations of visible roadside
  patterns; counts and positions are approximate. No source imagery
  or protected logo is reused as a texture.
- Rendering remains spatially streamed; parked motorcycles are instanced,
  mosque geometry is merged into one opaque mesh, and only three
  dedicated transparent glass meshes are needed at the temple. No changes
  are made to mapped road widths or routing. The dedicated test checks
  actual opaque/transparent mesh budgets and sampled collider clearance,
  streaming and eviction. GPU FPS on the user's device remains untested;
  offline visual preview is exported from the live scene geometry.
- The panorama shows the commercial strip continuing beside the connecting
  side lane. Two additional narrow shop envelopes fill only road-safe gaps,
  one on either side of that lane; these are visually corroborated
  **presence** and approximate placement, not licensed detected roof
  geometry. The lane remains open. Original signs, recessed shop displays,
  and parking apron are visual interpretation.
