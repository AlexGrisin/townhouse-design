# V19 furniture-plan audit

Sources: Этаж №-1.pdf, Этаж №1.pdf, Этаж №2.pdf; compared with archived web GLB node names and mesh bounds. Runtime V18 TV/chair changes are separate from GLB.

## Added in web scene
- -1: refrigerator (ХЛД.), washer and dryer (Ст./м., Сш./м.).
- 1: refrigerator, oven (ДХВ.Ш.), microwave (МКВ.П.), dishwasher (Пм./м.), under-counter freezer.
- 2: no additional appliances on the furniture plan.

## Remaining audit findings
- -1: glass partition and curtains exist; verify heights, shelving and suspended cabinet geometry. Laundry bay modeled width 507 mm vs plan 630 mm; compact facade is a temporary visualization only.
- 1: cooktop, sink, sofa, table, island, WC, shower, curtains exist. Oven column modeled bay 749 mm vs plan 600 mm; 600 mm fronts within existing bay. Verify cabinet fronts, mirror, soft entry element, showcase, suspended cabinet and door leaves. Appliance heights, finish and exact models are provisional.
- 2: two mattresses, sofa, three desks, WC, shower, curtains and generic cabinets exist. Mirrors, showcase and shelving require explicit geometry and location verification. Do not assume generic cabinets are the correct furniture type.
- All floors: door headers exist, but door leaves/frames need explicit verification; stair continuity and lighting layout remain separate tasks. The furniture plans are not electrical drawings.

Original GLBs and Blender scripts unchanged. Browser rendering and collision/fit validation pending. No claim of full 1:1 compliance.
