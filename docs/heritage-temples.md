# Someshwara and Kolaramma in Fort Area, Kolar
This is a visual reconstruction for an outdoor driving game, not a measured
conservation model.

## Source basis
- Existing OSM ways [496076075](https://www.openstreetmap.org/way/496076075)
  (Someshwara) and [868202181](https://www.openstreetmap.org/way/868202181)
  (Kolaramma): retain their compound polygons, public roadway centerlines
  and widths already used by the game. The existing Kolaramma flat placeholder
  was a whole area, not the individual shrine footprint.
- The [official district places of interest](https://kolar.nic.in/en/places-of-interest/)
  distinguishes Someshwara's large open pillared hall and corner halls from
  Kolaramma's two sanctums and common hall.
- [Someshwara entrance gopura](https://commons.wikimedia.org/wiki/File:Main_gopura_(tower)_in_Someshvara_Temple_at_Kolar.JPG),
  [open mantapa](https://commons.wikimedia.org/wiki/File:Open_Mantapa_(hall)_in_Someshvara_temple_at_Kolar.JPG),
  [rear shrine](https://commons.wikimedia.org/wiki/File:Someshvara_temple_in_Kolar_(rear_view).JPG),
  [rear looking toward entrance](https://commons.wikimedia.org/wiki/File:View_from_the_rear_facing_the_gopura_in_the_Someshwara_Temple_at_Kolar.jpg)
  and [five-tier description](https://veludharan.blogspot.com/2018/09/sri-someshwara-temple-kolar-bengaluru.html):
  orange-brown stone gateway with five paler carved tiers and high finials;
  layered granite pedestal, open pillared pavilion, smaller shrine tower.
- [Kolaramma entrance and altar](https://commons.wikimedia.org/wiki/File:Kolaramma_temple_at_Kolar,_full_view_with_main_entrance_and_altar.jpg),
  [open pillared hall](https://commons.wikimedia.org/wiki/File:View_of_open_entrance_mantapa_in_the_Kolarmma_Temple_at_Kolar.jpg),
  [rear](https://commons.wikimedia.org/wiki/File:View_from_the_rear_of_the_Kolaramma_Temple_at_Kolar.jpg),
  [eastern compound entrance account](https://www.wisdomlib.org/south-asia/book/middle-chola-temples/d/doc211898.html):
  lower stone gateway, L-shaped arrangement, layered granite basements,
  low vaulted shrine crowns and open paved court.
- 34 accepted polygons and estimated heights in adjacent streets are
  extracted from the previously licensed Kolar Digital Twin archive
  (Overture Maps/Google Open Buildings and OSM; existing attribution
  in public/pilot/BUILDING_SOURCES.md). Regenerate with
  `python tools/heritage-temple-source.py KOLAR_DIGITAL_TWIN.zip`.
  This filters compound overlap and road intrusion; original photographs
  are only visual references, not copied textures.

## What remains approximate
Exact dimensions, construction condition, roof positions, stone sculpture
identities, landscaping, individual entrances and paving are not surveyed.
Gateways face east consistent with published architectural descriptions;
individual mass placements are inferred within each mapped compound.
Decorative reliefs are stylized original geometric motifs, not exact
religious sculpture copies. All nearby public driving routes remain
unchanged. Contextual roof heights are estimates; no unverified shop names.
Both old placeholder temple towers and duplicative perimeter walls are
removed. Each temple is streamed as one vertex-painted merged mesh; mobile
uses simpler ornament and stone slabs. The optional 3D studies include the
same authored model and nearby source roofs and road surfaces.
