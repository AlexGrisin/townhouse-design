# V20 — preliminary measured geometry audit

Sources: original measured PDF (pages 1–3), three furniture PDFs, and web/models GLBs from imported repository archive. World-space mesh AABBs measured in mm; axes X, Y vertical, Z. 753 geometry nodes, 411 name groups; counts -1/1/2 = 214/304/235. This is base GLB audit, not live V19 scene validation.

| Check | Drawing mm | Base GLB mm | Result |
|---|---|---|---|
| -1 wall height |3150|3150|match|
| 1 wall height |2800|2800|match|
| 2 wall height |2780|2780|match|
| -1 windows sill/height |1465/1400; 800/2065|1465/1400; 800/2065|match|
| 1 windows sill/height |1025/1490; 120/2395; 220/2295|1025/1490; 120/2395; 220/2295|match|
| 2 windows sill/height (4) |120/2375|120/2375 each|match|
| -1 island |1900 x 800|1900 x 800|match|
| 1 island |1840 x 1000|1840 x 1000|match|
| 2 mattresses |2000 x 1800; 2000 x 900|same|match|
| -1 laundry cabinet width |630 bay|542 overall mesh|88 difference; nominal bay vs cabinet requires clearance verification|
| 1 oven column width |600|749 base cabinet|149 difference|
| -1 stair |plan turn + run|10 steps, max top 2000|incomplete, cannot reach next floor with 3150 clear ceiling|
| 1 stair |winder layout in plan|15 blocks, max top 2950|turn geometry and landing alignment not verified|

V19 code uses temporary laundry front width 507 mm and nominal oven front 595 mm; these are not base cabinet widths. Do not confuse with measured bay. Basement TV cabinet B1_cabinet_50 starts at Y=0 despite suspended cabinet label. Door header height 2100 and slab thickness 150 are assumptions, not measured dimensions. Floor 1 has frame meshes V12; door leaves require verification. All wall footprints, room dimensions, stair openings, furniture coordinates, intersections and runtime appliance visibility still need explicit plan-to-scene comparison. No 1:1 certification. No geometry changes in this PR.
