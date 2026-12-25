# Integration plan

Status: 2.5D proposal only. Do not change source, production configuration or user data under this document.

1. **Freeze baseline:** capture current E2E for Trends CSV, offer CSV, comparison, selection, clip storage; add fixtures for invalid rows and persistence. Record browser/storage versions. No behavior change.
2. **Extract contracts behind current UI:** introduce `TrendRepository`, `OfferRepository`, `ClipRepository` interfaces with browser adapters wrapping existing `localStorage`/IndexedDB. Preserve the old key and store. Add import IDs and provenance with additive migration.
3. **Introduce shared services once:** project/channel model, asset registry, job/cost/QC contracts and role policy in modular monolith. Reuse existing session-only OpenAI/Gemini key boundary as a local starting point, not as a multi-user secret vault. Until login is approved, local single-user policy is explicit and external listening remains disabled.
4. **Run a renderer decision spike:** in an isolated animation prototype, compare Three.js against the ADR-002 criteria using two static depth backgrounds, one part-based rig with weighted mesh, camera parallax, one fire light/shadow and optional DoF. Record frame time, 450-frame export time/memory, visual parity and direct cost; do not add both Three and PixiJS to the product without evidence.
5. **Build a 2.5D vertical slice:** versioned multi-view asset set + modular skeletal rig + deterministic X/Y/Z timeline + shared Three.js preview/render package + 1080×1920/30fps MP4 export. Prove 15-second pilot before AI director. The Product Video routes remain behind their existing contracts; mount animation in a separate route/feature flag.
6. **Add editor and AI:** scene revisions/undo, asset approvals, structured 2.5D tool executor for camera, lighting, character, joints, props and effects, provider adapters and caps. Semi-autonomous approval gate applies to final render and publish. No AI-generated video motion.
7. **Migrate when justified:** export existing JSON/IndexedDB blobs with checksums; import into new metadata/blob stores; preserve old IDs and a read-only rollback path. Reconcile counts and hashes before cutover. Scene v1→v2 conversion is prospective because no scene data exists today.
8. **Add external integrations separately:** Affiliate and publishing adapters require account grants. Use CSV fallback while unavailable. No credential in client bundle or static root.

## Compatibility checkpoints

Each phase must pass original research-to-upload and AI-key Settings E2E plus new rig/depth/camera/light/render tests. Keep old routes and saved data readable. Feature flag the new studio route. Rollback means disable the animation route/worker and restore the prior app build; do not reverse destructive data migrations. Use additive schema, backup and dual-read until reconciliation. Pin renderer/shader versions in animation manifests; Product Video does not receive 2.5D dependencies. Phase ownership, evidence and rollback are expanded in `../planning/IMPLEMENTATION-ROADMAP.md`.

## Decision requests before implementation

Approve the 2.5D architecture and the ADR-002 renderer spike before implementation; whether pilot can use drawn placeholder modular assets until the user's reference images are supplied; and whether local-only storage remains the MVP limit. Source images and their license/usage permission are required before matching “ยุ้งทำได้” visual identity. Also set a concrete preview FPS target and maximum render time on the target machine. Production config, paid providers and publishing require separate explicit approval.
