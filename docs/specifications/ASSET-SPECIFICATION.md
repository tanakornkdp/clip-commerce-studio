# 2.5D asset specification v2 proposal

Asset kinds: character, body-part, hair, eye, eyebrow, mouth-shape, hand, clothing, accessory, prop, background, foreground, effect, animation, audio, expression, rig. Each is a registry record with immutable versions, not a mutable file path. Existing `assets/ui` and `assets/brands` are static presentation assets and should not be silently treated as approved production assets.

## Required record

`assetId`, `version`, `type`, `status` (`draft|pending|approved|rejected|retired`), `storageUri`, `sha256`, `mimeType`, `width`, `height`, `tags[]`, `styleId`, `license{holder,usage,expiry}`, `createdAt`, `createdBy`, `dependencies[]`. Optional/type-specific: `previewUri`, `pivot{x,y}`, `attachments{name,x,y,rotation}`, `compatibleCharacterIds[]`, `rigSchemaVersion`, `layerOrder`, `provider`, `prompt`, `negativePrompt`, `generationCostTHB`, `alphaBounds`, `audioDuration`, `sampleRate`.

All coordinates are normalized 0–1 in asset-local bounds; runtime converts to pixel units. Asset ID is stable across versions. A published version is immutable; replacement creates a new version. Episode manifests pin `assetId@version` and content hash. Dependency cycles are invalid. Art/style and license compatibility are validated before render.

## Dynamic asset flow

Storyboard → requirement list → registry search by type/style/rig/attachments/license → reuse exact approved match → generate only absent part/background/prop → remove background when the requested layer needs alpha → visual/metadata inspection → pivot/attachment annotation → rig compatibility validation → human approval when new material affects identity or license → registration → scene load → frozen episode manifest. The main character is not regenerated per episode.

## Style Bible

Versioned `StyleBible` contains character identity and reference image hashes, turnaround, proportions, palette, line/shading, clothing, expression sheet, personality, voice profile, generation/negative prompts, rig specification and motion limits. Asset-generation requests must record the Style Bible version. Reference imagery for “ยุ้งทำได้” was requested in the brief but has not been found in the audited repository; obtain owner-provided rights-cleared references before final visual matching.

## 2.5D extension to the existing registry

Keep all v1 kinds and metadata. Add kinds `background-depth-layer`, `character-view`, `deformable-part-mesh`, `normal-map`, `depth-mask`, `light-mask` and `shader-preset`. Type-specific metadata adds `depth{z,sortBias,parallaxFactor}`, `worldSize{x,y}`, `viewAngleDeg`, `viewSetId`, `mesh{topologyVersion,vertices,uvs,boneIndices,boneWeights}`, `shadow{casts,receives}`, `normalMapRef`, `lightMaskRef`, `depthMaskRef` and `colorSpace`. X/Y/Z world positions are distinct from normalized local UV/pivot coordinates. Transparent planes need both Z and a stable sort bias.

Multi-view sets name at least front, three-quarter and side views for any shot that turns that far, with compatible rig anchors and Style Bible version. A missing required view blocks the turn; it is not replaced by rotating one flat picture. Deformable part meshes require bounded bone weights and immutable topology per approved version. Optional light/depth masks must match the source image's dimensions and hash. Versions also pin light/shadow presets, shader parameters and camera-safe crop metadata.

Extend dynamic generation: storyboard asset analysis first records depth layers, view angles, mesh/light masks and compatibility; the registry reuses approved matching versions; AI creates only missing image assets; all motion remains code-driven. New views and identity-affecting parts require user review. Episode manifests pin every source image, view set, mesh, rig, shader and Style Bible version. The main character is never regenerated merely because a new episode starts.
