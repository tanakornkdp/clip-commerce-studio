# Asset specification v1 proposal

Asset kinds: character, body-part, hair, eye, eyebrow, mouth-shape, hand, clothing, accessory, prop, background, foreground, effect, animation, audio, expression, rig. Each is a registry record with immutable versions, not a mutable file path. Existing `assets/ui` and `assets/brands` are static presentation assets and should not be silently treated as approved production assets.

## Required record

`assetId`, `version`, `type`, `status` (`draft|pending|approved|rejected|retired`), `storageUri`, `sha256`, `mimeType`, `width`, `height`, `tags[]`, `styleId`, `license{holder,usage,expiry}`, `createdAt`, `createdBy`, `dependencies[]`. Optional/type-specific: `previewUri`, `pivot{x,y}`, `attachments{name,x,y,rotation}`, `compatibleCharacterIds[]`, `rigSchemaVersion`, `layerOrder`, `provider`, `prompt`, `negativePrompt`, `generationCostTHB`, `alphaBounds`, `audioDuration`, `sampleRate`.

All coordinates are normalized 0–1 in asset-local bounds; runtime converts to pixel units. Asset ID is stable across versions. A published version is immutable; replacement creates a new version. Episode manifests pin `assetId@version` and content hash. Dependency cycles are invalid. Art/style and license compatibility are validated before render.

## Dynamic asset flow

Storyboard → requirement list → registry search by type/style/rig/attachments/license → reuse exact approved match → generate only absent part/background/prop → remove background when the requested layer needs alpha → visual/metadata inspection → pivot/attachment annotation → rig compatibility validation → human approval when new material affects identity or license → registration → scene load → frozen episode manifest. The main character is not regenerated per episode.

## Style Bible

Versioned `StyleBible` contains character identity and reference image hashes, turnaround, proportions, palette, line/shading, clothing, expression sheet, personality, voice profile, generation/negative prompts, rig specification and motion limits. Asset-generation requests must record the Style Bible version. Reference imagery for “ยุ้งทำได้” was requested in the brief but has not been found in the audited repository; obtain owner-provided rights-cleared references before final visual matching.
