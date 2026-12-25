# Gap analysis

Baseline: `CURRENT-SYSTEM-AUDIT.md`. Target: `TARGET-ARCHITECTURE.md`. Estimates are planning ranges, not commitments.

| Capability | Current | Gap and disposition | Priority |
| --- | --- | --- | --- |
| Research/product offers | CSV parsing, comparison, selection | Preserve; add stable IDs, provenance, import dedupe, regression tests | P0 |
| Video intake | Browser-only clips | Backup/migration to shared media storage when projects exist | P0 |
| Auth/projects/channels | Absent | Create once; do not duplicate per engine | P1 |
| Product generation | Absent; previously paused | Design contract first; do not silently revive generation | P3 |
| Asset library/style bible | Static icons only | Registry, immutable versions, multi-view sets, depth planes, deformable meshes and mask compatibility | P1 |
| Rig/animation | Absent | Modular part rig, FK/IK, vertex deformation, Z-aware props, keyframes, facial/lip sync, effects | P1 |
| Scene/editor | Absent | Schema v2, X/Y/Z/depth, camera projection/parallax, light/shadow/DoF timeline, undo/redo | P2 |
| Preview/render | Browser clip playback only | Shared deterministic evaluator and 2.5D renderer, GPU benchmark, MP4 worker | P1 |
| AI director/providers | Session-only OpenAI/Gemini key management only | Typed 2.5D tools, budget/permission gateway, provider adapters and orchestration | P2 |
| QC/cost | No generation metrics | Rule checks, optional vision review, per-job cost ledger | P2 |
| Publishing | Absent | Official API access, account permissions and review gates | P3 |

## Conflicts and options

1. **Prior owner decision paused video generation; new brief asks Product Video Engine.** Option A retains manual upload and builds animation first: least regression and cost, but product generation waits. Option B builds both engines now: faster feature breadth, higher integration/test cost and budget risk. Recommend A for MVP; revisit B after pilot.
2. **Local browser storage versus shared services.** Option A add browser-local versioned manifests and export/import backup: low operating cost, single-device limit. Option B introduce PostgreSQL/object storage now: enables team/multi-device, adds deployment, security and migration effort. Recommend A for first rig/preview proof; require B before production jobs, multiple users or cloud provider secrets.
3. **Same preview/render engine versus browser and worker differences.** Option A shared deterministic evaluator with renderer adapters: most fidelity, more up-front rig work. Option B separate preview and render implementations: lower initial coupling but drift risk. Recommend A with frame checksum/golden-frame tests.
4. **20 THB/clip versus 1080×1920/30fps and AI generation.** This is a target, not a proven budget. Use reusable assets, local rendering and per-job budget gates. Paid generation or TTS can exceed target; measure pilot bills before promising the target.
5. **Cinematic 2.5D versus low-cost local render.** Three.js depth/light/shadow/DoF supports the visual target but raises GPU and cross-device reproducibility costs. Option A stages effect quality and benchmarks one key shadow/light before full DoF: lower cost, may require shot restrictions. Option B enables all effects immediately: higher visual ceiling, uncertain throughput. Recommend A and verify final quality with the pilot.
6. **Renderer selection.** Three.js with a custom deterministic evaluator is recommended; PixiJS 3D is a credible alternative but currently labeled beta, while flat PixiJS would require custom camera/shadow/DoF approximations. One renderer per animation build keeps dependency and parity risk bounded. See `ADR-002-2-5D-RENDERER.md`.

## Dependencies and gates

No new animation code until approval of 2.5D architecture, renderer spike and MVP. Before external APIs: credential entitlements and official scopes. Before durable migration: backup/restore and mapping of old browser IDs. Before release: Product Review and AI-key Settings regression, deterministic pose/scene evaluation, 2.5D preview/export QC and pilot acceptance tests.
