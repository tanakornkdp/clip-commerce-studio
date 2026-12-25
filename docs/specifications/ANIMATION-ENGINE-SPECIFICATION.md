# 2.5D skeletal animation engine specification v2 proposal

## Evaluation contract

`evaluate(sceneRevision, frameIndex, assetManifest, engineVersion) -> FrameState + AudioSchedule`. `FrameState` contains world X/Y/Z transforms, sorted planes/meshes, bone and vertex pose, camera projection/pose/focus, lights/shadows and seeded effect state. The evaluator is pure with respect to frame time and seeded effects. Never use `Date.now`, random without a stored seed, provider calls or network fetch inside frame evaluation. Preview requests arbitrary frame indices; export iterates `0..frameCount-1`. Asset loading resolves pinned hashes before first frame.

Capabilities: FK/IK, joint rotation limits, keyed mesh deformation, blend weights, loops, depth/alpha ordering, prop attachment and two-hand grip, facial/viseme animation, sprite sheets, seeded particles, orthographic/perspective camera pan/tilt/dolly/zoom, parallax, dynamic light/fire glow and shadows, optional DoF, scene transitions and timeline seek. Background images remain static assets on separate depth planes; smoke/fire effects are independent layers. Multiple character instances have separate rig state. Code-driven joint/part transforms are the only motion source; Generative AI Video is excluded.

## Candidate evaluation

| Candidate | Use | Tradeoff |
| --- | --- | --- |
| Three.js | Recommended 2.5D scene renderer for textured depth planes, skinned part meshes, both cameras, light/shadow and post-processing | More GPU complexity; pin versions and measure parity/performance |
| PixiJS / PixiJS 3D | Alternative for sprite-centered authoring with camera/lights in 3D extension | 3D documentation currently labels it beta; test before selecting, do not install alongside Three by default |
| Custom rig/math | Authoritative transforms, IK, keyframe evaluation | More implementation and geometry testing |
| GSAP | Editor interaction/UX only if needed | Wall-clock tweening unsuitable as authoritative deterministic frame evaluator |
| WebGL shaders | Fire glow, normal/light masks, shadow/DoF passes inside chosen renderer | Version and parameter pinning, GPU cost and cross-machine pixel variance |
| Chromium + FFmpeg | Browser frame capture and MP4 encode candidate | Heavy worker dependency and rendering reproducibility must be proven |
| Remotion | Optional composition/export experiment | Adds framework/runtime; do not adopt without fidelity/operability evidence |

Recommended MVP: custom TypeScript evaluator + Three.js renderer isolated inside the animation module, subject to the ADR-002 performance/fidelity spike. The same evaluator and renderer run browser preview and worker; preview may use a declared lower quality tier. Export encodes 450 pilot frames to 1080×1920, 30fps H.264/AAC MP4. Tests compare exact evaluated transforms and bounded pixel differences under pinned browser/GPU settings, seek versus sequential evaluation, `ffprobe` dimensions/fps/duration, multi-depth parallax, fire light/shadow, DoF focal plane and no whole-sprite stretch. Engine-specific dependency choice remains an approval gate, not a claim of implementation.
