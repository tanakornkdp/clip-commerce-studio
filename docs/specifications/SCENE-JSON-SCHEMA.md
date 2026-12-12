# Scene JSON schema proposal

This is a **design schema**, not a validator already installed. Schema version `1.0.0`; unknown major versions fail closed. Minor additions are optional with defaults; migrations are pure `vN → vN+1`, retain original JSON, record migration hash and require preview/QC before replacing a draft. Published manifests never mutate.

```json
{
  "schemaVersion": "1.0.0",
  "sceneId": "scene-01",
  "durationFrames": 150,
  "fps": 30,
  "canvas": { "width": 1080, "height": 1920 },
  "background": { "assetId": "forest", "version": 1 },
  "characters": [{
    "instanceId": "yung-1",
    "characterId": "yung",
    "rigVersion": 1,
    "position": { "x": 0.5, "y": 0.75 },
    "animation": [{ "id": "idle", "startFrame": 0, "loop": true, "weight": 1 }],
    "expression": [{ "frame": 0, "id": "confident" }],
    "jointKeyframes": [{ "joint": "leftShoulder", "frames": [{ "at": 0, "rotationDeg": 0 }, { "at": 30, "rotationDeg": 35, "ease": "linear" }] }],
    "ikTargets": [{ "joint": "rightHand", "frames": [{ "at": 20, "x": 0.6, "y": 0.6 }] }],
    "props": [{ "assetId": "wood", "version": 1, "attachTo": "rightHand", "fromFrame": 0, "toFrame": 80 }],
    "dialogue": [{ "fromFrame": 0, "toFrame": 60, "text": "ยุ้งทำได้", "voiceAsset": { "assetId": "voice-01", "version": 1 }, "lipSync": [{ "frame": 0, "viseme": "rest" }] }]
  }],
  "effects": [{ "assetId": "smoke", "version": 1, "layer": 20, "seed": 42, "fromFrame": 90 }],
  "lighting": { "ambient": "#ffffff", "intensity": 1 },
  "camera": { "keyframes": [{ "at": 0, "x": 0.5, "y": 0.5, "zoom": 1 }] },
  "subtitles": [{ "fromFrame": 0, "toFrame": 60, "text": "ยุ้งทำได้" }],
  "audioTracks": [],
  "transitionOut": { "type": "cut", "durationFrames": 0 },
  "assetVersions": [{ "assetId": "forest", "version": 1, "sha256": "<64-hex-at-save>" }]
}
```

Validation invariants: IDs unique within episode; positive integer duration and frame indices within bounds; 30fps and 1080×1920 for final export; exact approved asset versions and content hashes; rig compatibility; attachments reference defined points; keyframes sorted; rotation/easing allowed; audio/visemes and subtitles bounded; no executable strings or arbitrary URL fetch. `assetVersions` must close over all scene dependencies. JSON Schema draft 2020-12 plus semantic validators should encode these rules before implementation.
