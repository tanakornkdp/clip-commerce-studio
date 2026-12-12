# Integration plan

Status: proposal only. Do not change source, production configuration or user data under this document.

1. **Freeze baseline:** capture current E2E for Trends CSV, offer CSV, comparison, selection, clip storage; add fixtures for invalid rows and persistence. Record browser/storage versions. No behavior change.
2. **Extract contracts behind current UI:** introduce `TrendRepository`, `OfferRepository`, `ClipRepository` interfaces with browser adapters wrapping existing `localStorage`/IndexedDB. Preserve the old key and store. Add import IDs and provenance with additive migration.
3. **Introduce shared services once:** project/channel model, asset registry, job/cost/QC contracts and role policy in modular monolith. Until login is approved, local single-user policy is explicit and external listening remains disabled.
4. **Build animation vertical slice:** static backdrop + one versioned modular rig + deterministic timeline + browser preview + MP4 export. Prove 15-second pilot before AI director.
5. **Add editor and AI:** scene revisions/undo, asset approvals, tool executor with structured schemas, provider adapters and caps. Semi-autonomous approval gate applies to final render and publish.
6. **Migrate when justified:** export existing JSON/IndexedDB blobs with checksums; import into new metadata/blob stores; preserve old IDs and a read-only rollback path. Reconcile counts and hashes before cutover.
7. **Add external integrations separately:** Affiliate and publishing adapters require account grants. Use CSV fallback while unavailable. No credential in client bundle or static root.

## Compatibility checkpoints

Each phase must pass original research-to-upload E2E plus new component tests. Keep old routes and saved data readable. Feature flag new studio route. Rollback means disable new route/worker and restore prior app build; do not reverse destructive data migrations. Use additive schema, backup and dual-read until reconciliation. Phase ownership, evidence and rollback are expanded in `../planning/IMPLEMENTATION-ROADMAP.md`.

## Decision requests before implementation

Approve whether MVP is animation-first with manual product clip intake; whether pilot can use drawn placeholder modular assets until the user's reference images are supplied; and whether local-only storage remains the MVP limit. Source images and their license/usage permission are required before matching “ยุ้งทำได้” visual identity. Production config, paid providers and publishing require separate explicit approval.
