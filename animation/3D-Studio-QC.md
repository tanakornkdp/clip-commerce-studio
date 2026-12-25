# Web 3D Studio QC

2026-12-23 • Phase 4 v1 • Yung web V68, forest43, timeline V1

Use จัดฉาก 3D below a selected timeline shot. Place up to 16 additional trees, rocks, bushes or grass clusters. Adjust X, Z, size and yaw. Ground height follows the terrain. Copy the previous background, effects and object list while keeping the current camera and action. Undo history is local to this editing session and resets when selecting another shot. Older shots default to empty lists.

Chrome tests/scene4.cjs passed placement, transform, duplicate, remove, undo, independent copy, front and three-quarter previews, identical reload, mobile width and 12-frame export. Reopened output/scene4-v1.mp4 in Chrome at 1080 × 1920, 0.4 s. The rock can overlap a boot in the three-quarter projection. Adjust position per camera. No collision avoidance or arbitrary asset import. Blender source unchanged.

## Phase 4.1 — Placement and layouts

Select a shot and expand จัดฉาก 3D. Pause on that shot to drag placed objects in the preview, or drag numbered markers on the overhead map. The three layouts replace the editable object list for this shot. Undo before switching shots to restore it.

Placement checks use circular ground footprints, including reserved space for the actor and fire setup. They do not test animated motion, canopy intersections, generated background scenery or camera occlusion. The guard can be disabled for intentional overlaps.

Run node tests/scene41.cjs with the local library running for layout, guard, map and preview drag, undo, persistence and mobile checks.

## Phase 6 — Motion Director

Select a shot on /library?rig=68, enable route travel, set X/Z start, destination and curvature. The overhead map shows the curve. Use Follow camera. Route mode replaces primary locomotion. A carry layer owns one arm and its fingers. Choose the bottle or pole and tune wrist height. Select held prop, destination or numbered layout object for gaze. Painted eyes use a texture offset. Breathing is optional. Use the incoming blend duration and match the next shot's start to the route endpoint.

Run node tests/scene6.cjs against port 8774. Check the saved pose, seek and reload snapshots, then inspect output/motion6.mp4 for grip, shoe contact and speech. The path has no automatic obstacle avoidance. The analytic leg solve approximates contact on uneven ground and clamps unreachable targets. A steep bend or short duration may produce sliding. Object gaze uses placement order, so recheck after deleting pieces.

## Phase 7 — Interactions

On the modern rig use the interaction panel to append a preset shot. It copies the selected background, weather and placed items. The bottle stand, torch ledge and seats belong to the shot. Fetch uses the end of the route. Pickup and release occur at 40% and 90%. Drink assumes an open bottle. Fire ignition and the hand drill reuse the authored clips. No automatic transfer between shots.

Run node tests/scene7.cjs on port 8774. Review output/act-*.png. The guard samples 61 positions against editable object footprints and checks furniture. It rejects blocked edits, without rerouting or simulating mesh collisions. Verify grip and seating again for other rig versions.

## Phase 8 — Facial acting

The shot editor stores acting, actIn/actOut (percentage of the shot) and sweat. Existing timelines default to their selected face. One acting interval per shot. Auto uses Thai subtitle patterns, motion ID and local energy estimates. It does not transcribe or infer meaning from audio. Add timed syllables in the voice panel for more control. Panting supplies mouth motion during pauses only. Sweat is attached to the head, and interaction shots suppress torso accents to preserve contacts.

Run node tests/acting-thai.cjs and node tests/scene8.cjs (Chrome, port 8774). The latter checks the active range, reload image tolerance, sample voice and MP4 decode. Inspect output/acting8.mp4. The voice fixture and emotion caption are independent.

## Phase 9 — Episode 01

Run node build-library.cjs then node tests/pilot9.cjs export with the local service on 8774. V68 uses six shots and the packaged Thai voice animation/ep01-th.mp3. Output files are output/Yung68-EP01.mp4 and output/Yung68-EP01.json. JSON stores the timeline only. Use the episode sound button after importing. Syllables are timed manually against the isolated dialogue. The mix adds procedural birds, steps, wood friction, burner and fire. The original FK22 episode remains on 43.1. Recheck timing after editing shot lengths.
