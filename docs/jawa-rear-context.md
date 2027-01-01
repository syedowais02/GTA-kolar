# Jawa rear built context — January 1, 2027

The resident identified that the building behind Affine Automotives extends
much farther than the initial model. The dealer's front is tied to
Overture/Google Open Buildings candidate
`overture:572c9e7f-1c60-4932-923a-f5185f833e93`: approximately 48 m²
and no source height (existing conservative 4 m render estimate). The
licensed archive contains no roof polygon directly behind it within 20 m.
The resident's description and a qualitative aerial reference
([January 1 map view](https://www.google.com/maps/@13.1408907,78.130498,136m/data=!3m1!1e3))
corroborate a much larger blue/grey rear built shape. Exact footprint,
dimensions, wall/roof heights, ownership, internal use, and relation to
Shanthamma Ramegowda Kalyana Mantappa are not verified.

Add two **provisional**, unbranded and separately identified rear context
sections, touching the existing rear edge, with an approximate 32.8 m
additional depth, shallow ridged blue-grey sheet-metal roofing and neutral
side walls. The geometry is an original conservative envelope bounded by
the existing candidate and mapped road margins; it was not traced from
the reference pixels. The existing source roof, front sign, upper
motorcycle billboard, open gate/forecourt and mapped road alignments
remain unchanged. The new structures are not assigned to Jawa as a
tenant; they are adjacent built context that visually connects behind
the real frontage. No new building label is assigned.

The patch preserves all other market JSON, including the revised burial
ground, and checks both rear sections against existing mapped/licensed
roofs, the cemetery polygon and every mapped road. Minimum road-edge
clearance is 2.41 m in plan. Both sections are included in the ordinary
map/roof/contact records; the streamed showroom adds only 870 detail
vertices, with 2.36 m minimum mesh road-edge clearance. The procedural
metal and plaster textures introduce no new image downloads.

Regeneration (Shapely required, from repo root):
`python tools/jawa_rear_context.py`. This should only be applied to a
market layout without `jawaRearContext`; to dry-run use
`--output /tmp/preview.json`. Dedicated check:
`node tools/test-jawa-rear-context.mjs`.
