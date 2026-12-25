# Acceptance test plan

Status: future 2.5D animation tests are planned, not pass claims. Existing `e2e.js` and `settings-e2e.js` are baseline scripts; fixture journeys passed in previous development turns. Rerun in each implementation environment before accepting new work. Record commands, browser/Node/GPU versions, output and artifact hashes.

## Product Review regression gate

1. Import a multi-keyword Google Trends CSV and assert graph series/0–100 interpretation; reject malformed/short CSV without losing prior series.
2. Import TikTok/Shopee offers, compare price/rate/estimated commission and provenance; reject invalid HTTPS/rate; re-import behavior must be defined and tested.
3. Select/unselect offers, refresh browser, and confirm selected state; upload valid MP4/WebM, preview/download, refresh and verify blob; reject invalid media/oversize.
4. Confirm six existing routes including AI-key Settings and mobile width; no automatic publishing or fake commission data. Verify key status/save/delete and that the test key is absent from browser storage; do not use a live provider key in automated tests.

## Animation component gates

| Gate | Cases and pass evidence |
| --- | --- |
| Registry | exact approved `assetId@version` hash loaded; missing/incompatible/license-expired view/mesh/depth layer blocks scene; old episode unaffected by new version |
| Rig | parent-child FK, analytic IK/clamp, rotation limits, bound vertex weights/mesh bounds, head independent, hand prop anchor and two-hand grip within declared tolerance |
| Depth/camera | X/Y/Z occlusion and transparent sort stable; two background layers show distinct parallax; orthographic/perspective shots use compatible views; camera near/far/focus validated |
| Lighting/effects | fire light and independent shadow move with keyed source/prop; DoF near/focus/far test frames; seeded particles repeat; quality tier disclosed |
| Timeline | arbitrary seek matches sequential frame; keyframe/interpolation/loop/blend deterministic across runs; multi-character depth order correct |
| Schema | v2 JSON Schema and semantic validation reject unknown major, missing view/mesh/asset, out-of-range frames, invalid Z/attachment/light bounds; prospective v1 migration preserves original and published versions |
| AI tools | malformed input, unauthorized role, arbitrary code/source path, timeout, transient retry, duplicate idempotency key and budget denial all have expected errors/audit entries |
| QC | fixtures for missing asset, broken joint, proportions, foot sliding, grip, floating, layer order, subtitle safe area, clipping/sync/lip sync, resolution/fps/duration/cost; bounded revision loop stops |
| Render | preview/export use same evaluator/renderer and pinned manifest; exact transforms and bounded same-environment pixel differences, ffprobe 1080×1920/30fps/H.264-AAC, 15s/450 frames; measure frame time/memory and rerender only changed scene |

## Pilot Episode 01 acceptance

Three scenes: confident fire-making statement; wood drilling with independent arm/head movement and sweat/smoke but no fire; exhaustion and modern prop swap, cut to fire effect, deadpan closing line. Use at least two static AI-image background layers at distinct Z depths; a keyed parallax camera makes them move at different screen rates. Character body parts/meshes and effect layers remain separate. Fire adds dynamic light and visible controlled shadow. Review actual MP4 frames and preview at selected indices; confirm hand attachment during motion, prop transition, depth order, independent smoke/fire and no whole-character stretch. The final style match is conditional on owner-supplied reference images. Record render time, GPU/CPU, cost ledger and manual approval; do not publish as part of test without authorization.
