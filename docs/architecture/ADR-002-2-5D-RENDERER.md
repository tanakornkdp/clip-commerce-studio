# ADR-002: Proposed 2.5D renderer and deterministic motion boundary

Status: proposed; implementation requires owner approval and a measured spike. Date: 2026-12-13.

## Context

The current Node/vanilla-JS app contains no animation renderer (`package.json`, `app.js`). The new target needs skeletal 2.5D sprites/meshes at real Z depths, both camera projections, parallax, dynamic fire light/shadow, optional DoF and 450-frame MP4 export. Product Video research and manual uploads must remain unaffected.

## Proposed decision

Use a **custom deterministic scene/rig evaluator** with Three.js as the animation module's scene renderer. Textured planes and independently skinned character-part meshes sit in an X/Y/Z scene. Browser preview and frame-export worker call the same evaluator and renderer package; export freezes manifest/version/seed and encodes frames separately. Default orthographic camera preserves illustrated proportions; perspective is available for approved shots with multi-view assets. Do not install a second renderer in the MVP.

## Alternatives and tradeoffs

| Option | Benefit | Cost / reason for disposition |
| --- | --- | --- |
| Three.js + custom rig evaluator (recommended) | Native scene graph, both camera projections, skinned mesh support, shadows and post-process pipeline | More GPU/render complexity; requires reproducibility and performance proof |
| PixiJS + PixiJS 3D | Familiar 2D sprite workflow and a 3D extension with cameras/lights | 3D package is currently beta; evaluate only if Three.js spike fails or 2D authoring dominates |
| Pure PixiJS / Canvas 2D with manual depth | Lowest conceptual overhead for flat parallax | Perspective, mesh lighting, shadows and DoF need many custom approximations |
| GSAP as motion authority | Convenient UI timeline | Wall-clock state cannot be the authoritative arbitrary-frame evaluator; editor-only candidate |
| Remotion + React Three Fiber | Video composition ecosystem | Adds React stack, renderer workflow and license review; defer pending export spike |
| Custom WebGL from scratch | Maximum shader control | Largest maintenance/test burden; use shader passes within chosen renderer instead |

Sources: [Three.js cameras](https://threejs.org/manual/pages/cameras.html), [SkinnedMesh](https://threejs.org/docs/pages/SkinnedMesh.html), [shadows](https://threejs.org/manual/pages/shadows.html), [post-processing](https://threejs.org/manual/pages/post-processing.html), [PixiJS 3D beta camera guide](https://pixijs.com/3d/guides/components/scene-objects/cameras), [Remotion Three integration](https://www.remotion.dev/docs/three).

## Exit criteria for spike

One rigged character with two moving limbs, head, two depth backgrounds, prop swap, fire light/shadow, parallax and optional DoF previews smoothly on the target machine. A frozen 15-second scene renders 450 frames to 1080×1920/30fps MP4 with fixed-frame transform equality and bounded visual difference from preview. Record render seconds, memory, GPU/CPU and direct cost. If the criteria fail, reduce effect quality or compare PixiJS 3D before committing to a renderer.
