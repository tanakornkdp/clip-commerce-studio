# Gap analysis

Baseline: `CURRENT-SYSTEM-AUDIT.md`. Target: `TARGET-ARCHITECTURE.md`. Estimates are planning ranges, not commitments.

| Capability | Current | Gap and disposition | Priority |
| --- | --- | --- | --- |
| Research/product offers | CSV parsing, comparison, selection | Preserve; add stable IDs, provenance, import dedupe, regression tests | P0 |
| Video intake | Browser-only clips | Backup/migration to shared media storage when projects exist | P0 |
| Auth/projects/channels | Absent | Create once; do not duplicate per engine | P1 |
| Product generation | Absent; previously paused | Design contract first; do not silently revive generation | P3 |
| Asset library/style bible | Static icons only | Registry, immutable versions, compatibility checks, approvals | P1 |
| Rig/animation | Absent | Modular parts, FK/IK, keyframes, facial/lip sync, effects | P1 |
| Scene/editor | Absent | Versioned schema, scene/timeline editing, undo/redo | P2 |
| Preview/render | Browser clip playback only | Shared evaluator, deterministic frames, MP4 worker | P1 |
| AI director/providers | Absent | Typed tools, budget/permission gateway, later AI orchestration | P2 |
| QC/cost | No generation metrics | Rule checks, optional vision review, per-job cost ledger | P2 |
| Publishing | Absent | Official API access, account permissions and review gates | P3 |

## Conflicts and options

1. **Prior owner decision paused video generation; new brief asks Product Video Engine.** Option A retains manual upload and builds animation first: least regression and cost, but product generation waits. Option B builds both engines now: faster feature breadth, higher integration/test cost and budget risk. Recommend A for MVP; revisit B after pilot.
2. **Local browser storage versus shared services.** Option A add browser-local versioned manifests and export/import backup: low operating cost, single-device limit. Option B introduce PostgreSQL/object storage now: enables team/multi-device, adds deployment, security and migration effort. Recommend A for first rig/preview proof; require B before production jobs, multiple users or cloud provider secrets.
3. **Same preview/render engine versus browser and worker differences.** Option A shared deterministic evaluator with renderer adapters: most fidelity, more up-front rig work. Option B separate preview and render implementations: lower initial coupling but drift risk. Recommend A with frame checksum/golden-frame tests.
4. **20 THB/clip versus 1080×1920/30fps and AI generation.** This is a target, not a proven budget. Use reusable assets, local rendering and per-job budget gates. Paid generation or TTS can exceed target; measure pilot bills before promising the target.

## Dependencies and gates

No new code until approval of architecture and MVP. Before external APIs: credential entitlements and official scopes. Before durable migration: backup/restore and mapping of old browser IDs. Before release: Product Review regression, deterministic render/QC and pilot acceptance tests.
