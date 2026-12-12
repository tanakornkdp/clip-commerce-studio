# Animation engine specification v1 proposal

## Evaluation contract

`evaluate(sceneRevision, frameIndex, assetManifest, engineVersion) -> DisplayList + AudioSchedule`. Pure with respect to frame time and seeded effects. Never use `Date.now`, random without a stored seed, provider calls or network fetch inside frame evaluation. Preview requests arbitrary frame indices; export iterates `0..frameCount-1`. Asset loading resolves pinned hashes before first frame.

Capabilities: FK/IK, joint rotation limits, keyframe interpolation, blend weights, loops, rig draw ordering, prop attachment and two-hand grip, facial/viseme animation, sprite sheets, seeded particles, camera pan/zoom, scene transitions and timeline seek. Background is a static separate layer; smoke/fire effects are independent layers. Multiple character instances have separate rig state. Part transforms are the motion source.

## Candidate evaluation

| Candidate | Use | Tradeoff |
| --- | --- | --- |
| PixiJS | GPU scene drawing and browser preview candidate | Renderer output may differ across GPU/Chromium; pin versions and compare frames |
| Custom rig/math | Authoritative transforms, IK, keyframe evaluation | More implementation and geometry testing |
| GSAP | Editor interaction/UX only if needed | Wall-clock tweening unsuitable as authoritative deterministic frame evaluator |
| Chromium + FFmpeg | Browser frame capture and MP4 encode candidate | Heavy worker dependency and rendering reproducibility must be proven |
| Remotion | Optional composition/export experiment | Adds framework/runtime; do not adopt without fidelity/operability evidence |

Recommended MVP: custom TypeScript evaluator + Canvas/PixiJS adapter selected by a measured prototype; same evaluator runs browser and worker. Export encodes 450 pilot frames to 1080×1920, 30fps H.264/AAC MP4. Tests compare fixed-frame pixel hashes within a defined tolerance, scene seek versus sequential evaluation, export `ffprobe` dimensions/fps/duration and no full-sprite scale motion. Engine-specific dependency choice remains an approval gate after a short technical spike, not a claim of implementation.
