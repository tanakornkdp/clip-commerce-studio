# Target architecture proposal

Status: proposed, no source implementation approved. See `CURRENT-SYSTEM-AUDIT.md` for present state and `ADR-001-MODULAR-MONOLITH.md` for decisions.

## Boundary

One web app and a modular monolith API share identity, projects, channels, catalog, assets, providers, jobs, QC, costs and publishing. Two product modules call shared contracts: Product Video Engine (UGC, cinematic, faceless) and Level-2 2D Animation Engine. Isolated render worker consumes immutable scene snapshots. Start with local deployment; add shared database/object storage only with migration and security gates.

```mermaid
flowchart LR
  Web[Web app: existing research + new studios] --> API[Modular monolith API]
  API --> Product[Product video module]
  API --> Animation[2D animation module]
  API --> Shared[Projects / catalog / assets / jobs / cost / QC]
  API --> Director[AI director tool gateway]
  Director --> Provider[Provider adapters]
  Shared --> DB[(Metadata DB)]
  Shared --> Blob[(Versioned media storage)]
  API --> Queue[Render queue]
  Queue --> Worker[Deterministic render worker]
  Worker --> Blob
  API --> Publish[Platform adapters, approval gated]
```

## Module contracts and reuse

| Service | Current reuse | Target contract |
| --- | --- | --- |
| Catalog/Trends | Reuse CSV parsing rules and visible comparison flow | Import adapters → normalized `Offer`/`TrendSeries`; preserve source timestamp |
| Clip intake | Reuse file validation/UI and existing browser data during migration | `MediaAsset` with content hash, owner, version and immutable blob |
| Projects/channels/auth | None present | Add once for both engines; scoped role permissions |
| Asset registry/storage | Static files only | Immutable asset versions and dependency graph |
| AI gateway/director | None present | Typed provider interface, capability registry, bounded tool executor |
| Job/render/QC/cost | None present | Durable job state, deterministic frame request, QC report, budget ledger |
| Publishing | None present | Per-platform adapters only after official permissions; user approval before publish |

## Render path

AI or human produces versioned Scene JSON → schema and compatibility validation → immutable manifest with exact asset versions, fonts, audio and engine version → browser preview and worker render call the **same scene evaluation package** at time `frame/30` → frames encode to H.264/AAC MP4 1080×1920 → QC → explicit approval → publish/export. Preview may use a lower display resolution, never different motion equations. Rendering consumes a frozen snapshot so later asset edits cannot alter old episodes.

## Technology decision

Keep Node and vanilla frontend for Phase 0–1. Add TypeScript at module boundaries when implementing shared contracts. Evaluate PixiJS for layered real-time scene drawing; custom deterministic rig math for FK/IK and keyed evaluation; FFmpeg for encoding if installed/licensed in deployment. GSAP is suitable for editor UI motion but should not be the frame authority. Remotion/Chromium are optional export experiments, not assumptions. PostgreSQL, Redis, object storage and a framework are deferred until multi-device/durable job requirements justify them. No current stack migration is authorized.

## Operation and approval

Manual, Copilot, Semi-autonomous and Autonomous modes share one permission matrix; start Semi-autonomous with approval before final render and publication. Arbitrary source execution is outside the tool surface. Every tool call records actor, input/output hashes, idempotency key, duration, provider cost and error. Tool-generated edits are revisions with undo/redo, not direct mutation of published snapshots.
