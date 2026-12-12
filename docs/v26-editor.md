# V26 — Object-first material editor

No geometry changes. The V25 canonical GLBs and Blender path remain unchanged.

- Desktop sidebar; on phones the editor is below the 3D canvas, with larger touch targets. Collapsed by default.
- Choose floor, room, then logical object, or search Russian labels and original mesh names. Tap a mesh in 3D to select its logical group. Explicit known furniture IDs plus approximate spatial fallback for unclassified cabinets; room grouping is not a measured room registry. Unknown details remain accessible under common elements.
- Select individual parts and material slots. Scope: matching material on the selected item, single mesh slot, or matching material across the floor. The item scope intentionally preserves unrelated surfaces such as glass and handles.
- Cyan bounding-box highlight is outside the model root and excluded from GLB export. Focus camera frames selected object. It is not a silhouette outline or automatic occlusion removal.
- Texture samples, color swatches, finish and scale preview; changes only persist on Apply. Cancel, selection changes, closing editor, floor/variant switches and export discard pending preview. Undo/redo up to 40 committed edits per current floor/variant session. History resets on switching.
- Storage key and mesh-slot keys unchanged from V25, version 1 JSON import/export retained. Earlier saved keys for meshes renamed by V25 cannot be automatically matched.
- CI adds Chromium editor tests for island search/grouping, preview/cancel, apply, undo/redo, mobile overflow and beds. Screenshot artifacts include desktop and mobile layouts. Manual Safari touch usability and room mapping review remain pending.
