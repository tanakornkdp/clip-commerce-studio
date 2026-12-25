# 2.5D Scene JSON schema v2 proposal

Design contract only; no validator or scene persistence exists in the current app. Major version `2.0.0` adds world Z, layered backgrounds, camera projection/focus, dynamic lights/shadows and rig-bound mesh/view references. Unknown major versions fail closed. `v1 → v2` migration below is prospective because v1 was a document proposal, not deployed data. Published manifests are immutable.

```json
{
  "schemaVersion": "2.0.0",
  "sceneId": "yung-ep01-scene02",
  "durationFrames": 150,
  "fps": 30,
  "canvas": { "width": 1080, "height": 1920, "colorSpace": "srgb" },
  "world": { "units": "scene", "axes": "x-right-y-up-z-toward-camera", "alphaSort": "z-then-sortBias" },
  "backgroundLayers": [
    { "asset": { "id": "forest-far", "version": 1 }, "position": { "x": 0, "y": 0, "z": -4 }, "size": { "x": 12, "y": 21.33 }, "sortBias": 0, "parallaxFactor": 0.25, "receivesLight": false },
    { "asset": { "id": "forest-near", "version": 1 }, "position": { "x": 0, "y": 0, "z": -1 }, "size": { "x": 12, "y": 21.33 }, "sortBias": 1, "parallaxFactor": 0.75, "receivesLight": true }
  ],
  "characters": [{
    "instanceId": "yung-1",
    "characterId": "yung",
    "rig": { "id": "yung-rig", "version": 2 },
    "viewSet": { "id": "yung-views", "version": 1 },
    "meshSet": { "id": "yung-parts-mesh", "version": 1 },
    "position": { "x": 0, "y": -3, "z": 0 },
    "viewAngleDeg": 0,
    "animation": [{ "id": "wood-drill", "startFrame": 0, "loop": true, "weight": 1 }],
    "expression": [{ "frame": 0, "id": "confident" }],
    "jointKeyframes": [{ "joint": "rightShoulder", "frames": [{ "at": 0, "rotationDeg": 0 }, { "at": 30, "rotationDeg": 35, "ease": "linear" }] }],
    "ikTargets": [{ "joint": "rightHand", "frames": [{ "at": 20, "position": { "x": 0.6, "y": -1.1, "z": 0.1 } }] }],
    "props": [{ "asset": { "id": "wood", "version": 1 }, "attachTo": "rightHand", "offset": { "x": 0, "y": 0, "z": 0.05 }, "fromFrame": 0, "toFrame": 100 }],
    "dialogue": [{ "fromFrame": 0, "toFrame": 60, "text": "ยุ้งทำได้", "voiceAsset": { "id": "voice-01", "version": 1 }, "lipSync": [{ "frame": 0, "viseme": "rest" }] }]
  }],
  "effects": [{ "asset": { "id": "smoke", "version": 1 }, "position": { "x": 0.2, "y": -1.5, "z": 0.2 }, "seed": 42, "sortBias": 4, "fromFrame": 80, "toFrame": 150 }],
  "lighting": { "ambient": { "color": "#ffffff", "intensity": 0.55 }, "lights": [{ "id": "fire", "type": "point", "position": { "x": 1, "y": -2, "z": 1 }, "color": "#ff9a42", "intensityKeyframes": [{ "at": 0, "value": 0 }, { "at": 90, "value": 1.2 }], "shadowPreset": { "id": "soft-fire-shadow", "version": 1 } }] },
  "camera": { "projection": "orthographic", "near": 0.1, "far": 30, "keyframes": [{ "at": 0, "position": { "x": 0, "y": 0, "z": 10 }, "target": { "x": 0, "y": 0, "z": 0 }, "zoom": 1 }, { "at": 149, "position": { "x": 0.5, "y": 0, "z": 10 }, "target": { "x": 0.5, "y": 0, "z": 0 }, "zoom": 1.05 }], "depthOfField": { "enabled": false, "focusDistance": 10, "aperture": 0 } },
  "subtitles": [{ "fromFrame": 0, "toFrame": 60, "text": "ยุ้งทำได้" }],
  "audioTracks": [],
  "transitionOut": { "type": "cut", "durationFrames": 0 },
  "assetManifest": [
    { "id": "forest-far", "version": 1, "sha256": "<64-hex-at-save>" },
    { "id": "forest-near", "version": 1, "sha256": "<64-hex-at-save>" },
    { "id": "yung-rig", "version": 2, "sha256": "<64-hex-at-save>" },
    { "id": "yung-views", "version": 1, "sha256": "<64-hex-at-save>" },
    { "id": "yung-parts-mesh", "version": 1, "sha256": "<64-hex-at-save>" },
    { "id": "wood", "version": 1, "sha256": "<64-hex-at-save>" },
    { "id": "voice-01", "version": 1, "sha256": "<64-hex-at-save>" },
    { "id": "smoke", "version": 1, "sha256": "<64-hex-at-save>" },
    { "id": "soft-fire-shadow", "version": 1, "sha256": "<64-hex-at-save>" }
  ],
  "renderProfile": { "quality": "final", "seed": 42, "engineVersion": "<pinned-version>", "rendererVersion": "<pinned-version>" }
}
```

## Validation invariants

Use JSON Schema draft 2020-12 for structure plus semantic validators for asset/rig references. IDs are unique; all frames are integer and in `[0,durationFrames)` except exclusive `toFrame=durationFrames`; final output fixes 1080×1920 and 30fps. Every position is finite X/Y/Z; camera `near>0`, `far>near`, zoom and perspective FOV are bounded. Background depth and `sortBias` yield stable transparent ordering. Light count/intensity, shadow resolution, DoF aperture, mesh vertex count/weights and particle count obey explicit per-profile performance limits. Character view angle must have a compatible approved view asset; joint/IK targets and prop anchors must exist on the pinned rig. The manifest closes over all image, view, mesh, rig, effect, light/shadow preset, font and audio dependencies with exact hash. No executable code, arbitrary network URL or provider call is allowed in Scene JSON.

## Migration and rendering

Prospective `1.x → 2.0.0` converter maps old `background` to one `backgroundLayers` entry at `z=-1`, 2D positions to `{x,y,z:0}`, camera to orthographic at fixed Z, old ambient light to `lighting.ambient`, and effects/props to explicit Z. It retains the original JSON, records converter version/hash, and requires preview/QC before using a migrated draft. No migration of current Product Review data is implied. At frame `n`, evaluate keyed state at exactly `n/30`; the browser and final worker consume the same evaluated transforms, and final render locks asset/engine/render-profile versions.
