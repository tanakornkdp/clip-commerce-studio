# Database extension and migration plan

Current storage is browser `localStorage` (`app.js:1-12`) and IndexedDB `clips` v1 (`app.js:172-184`). No SQL database exists. Proposed tables below are **logical entities**, not a migration already applied.

| Entity | Key relations/constraints |
| --- | --- |
| users, roles, memberships | user→project scoped role; introduce only when multi-user access approved |
| projects, channels, episodes | project owns episodes/channels; immutable episode revisions |
| trends, offers, selected_offers | source+external ID/import hash; price/rate/provenance timestamp; selected offer FK |
| media_assets, asset_versions, asset_dependencies | stable asset ID + version unique; SHA-256 immutable; dependency FK; approval/license, depth/view/mesh/mask metadata |
| style_bibles, rigs, animations | versioned character/style/rig contracts plus compatible multi-view and mesh topology |
| scenes, scene_revisions, episode_manifests | Scene JSON v2, revision parent, pinned asset/view/mesh/shader/renderer versions and seed |
| jobs, render_artifacts, qc_reports | durable state machine, idempotency key, output hash/QC |
| provider_usage, cost_ledger, tool_audit | per-request tokens/units/THB and actor/permission result |
| approvals, publications | approval record before final render and publish; platform IDs/status |

Phase 1 can retain browser adapters with export/import backup. Server DB choice is deferred until the owner approves multi-device/cloud work; PostgreSQL is the preferred candidate for durable relational constraints, not an existing dependency. Binary assets belong in content-addressed object storage, not SQL blobs. Add indexes on project/revision, job state/time, asset ID/version and offer source ID. Validate all ownership at API boundary.

Migration: (1) snapshot old `localStorage` JSON and IndexedDB clips with hashes; (2) assign stable IDs while retaining legacy IDs; (3) import metadata and media in a transaction/staged manifest; (4) reconcile row counts, references and hashes; (5) dual-read while feature flagged; (6) cut over after regression; (7) retain encrypted/controlled backup and rollback by disabling new paths. Never run migration automatically on opening an old browser without recoverable backup. Disaster recovery requires tested restore, not just backup creation.
