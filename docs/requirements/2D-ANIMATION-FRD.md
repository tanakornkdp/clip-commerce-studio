# 2.5D skeletal animation functional requirements

> Legacy filename retained for existing references. These are target requirements, not implemented functions.

Status: target specification, not current implementation. IDs support test traceability.

| ID | Requirement | Verification |
| --- | --- | --- |
| FR-01 | Project creates episodes, scenes and immutable revisions; undo/redo changes draft only | revision/undo test |
| FR-02 | Character has part-based rig and parent-child joints with FK, bounded IK and joint limits | pose unit tests |
| FR-03 | Registry resolves exact asset versions and compatibility; missing parts block render | registry integration test |
| FR-04 | Style Bible references identity, proportions, palette, clothes, voice, prompts and rig constraints for all new asset requests | generation request audit |
| FR-05 | Storyboard analysis reuses approved assets, generates only absent compatible assets, queues new assets for approval | workflow test |
| FR-06 | Timeline supports keyed joint transforms, expressions, camera, props, audio, subtitles, loop/blend and scene transitions | seek/frame tests |
| FR-07 | Preview and export evaluate identical scene JSON at frame-index time; repeat renders match | frame hash/golden test |
| FR-08 | Export H.264/AAC MP4, 1080×1920, 30 fps; 15-second pilot has 450 frames | media probe test |
| FR-09 | AI Director reads project state and makes structured, logged tool calls; no arbitrary code execution | permission/negative tests |
| FR-10 | Manual, Copilot, Semi-autonomous and Autonomous policies control tool use; initial mode requires approval before final render/publish | policy test |
| FR-11 | Rule QC checks schema, assets, rig, alignment, subtitle/audio, format and cost; bounded optional vision review | QC fixture test |
| FR-12 | Revision loop stops on max attempts or budget and returns failing report to user | retry/budget test |
| FR-13 | Product research/import/select/upload journey remains intact | existing `e2e.js` regression |
| FR-14 | Asset and scene history lock exact versions for each episode and allow rerender of changed scenes only | history/render-cache test |
| FR-15 | Scene objects, characters, props and background planes use explicit X/Y/Z positions and stable depth/alpha ordering | occlusion and Z-sort fixtures |
| FR-16 | Multi-layer static backgrounds and foregrounds move at depth-dependent rates under parallax camera motion | parallax frame comparison |
| FR-17 | Orthographic and perspective cameras support keyed pan, tilt, dolly, zoom and focus; perspective shots require compatible multi-view character art | camera projection/view-switch test |
| FR-18 | Character parts support bound mesh vertices and deterministic deformation without stretching the whole character | weighted-vertex pose test |
| FR-19 | Dynamic lights, fire glow, cast/contact shadows and optional DoF are independent keyed scene controls | light/shadow/focal-plane frame tests |
| FR-20 | AI Director can set depth, camera projection/motion, lights/shadows, mesh-safe joint/IK targets, props and effects only through validated tools | tool schema/permission tests |
| FR-21 | 2.5D module loads only through a separate route/flag and leaves Product Video state, API and clip flow unchanged | legacy E2E + route isolation test |

## Screens and flow

Proposed sequence: dashboard → project → content type → story/storyboard → character/style bible → asset approval → **2.5D scene, depth and camera editor** → timeline → lighting/shadow/DoF controls → voice/subtitle → preview/QC/cost → render queue → approval/export/publish. These are proposed screens; current UI has six research/clip/key-setting routes (`index.html:15-24`). AI Director Chat may propose edits but must use the same revision API and permission checks as the editor. Channel settings are shared with future Product Video Engine.

## Error behavior

Every failed import/generation/asset/scene/render job must retain an actionable reason and preserve the last valid revision. Missing reference images are a blocker to style-faithful “ยุ้ง” art, not a reason to silently invent final branded assets.
