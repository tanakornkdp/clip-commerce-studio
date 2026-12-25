# Target architecture proposal

Status: proposed 2.5D expansion, no animation implementation approved. See `CURRENT-SYSTEM-AUDIT.md` for present state and `ADR-001-MODULAR-MONOLITH.md` / `ADR-002-2-5D-RENDERER.md` for decisions.

## Boundary

One web app and a modular monolith API share identity, projects, channels, catalog, assets, providers, jobs, QC, costs and publishing. Two separate content modules call shared contracts: Product Video Engine (UGC, cinematic, faceless; currently manual research/upload workflow) and **2.5D Skeletal Animation Engine**. Isolated render worker consumes immutable scene snapshots. Start with local deployment; add shared database/object storage only with migration and security gates. Keep existing Product Video routes and data contracts unchanged behind an animation feature flag.

```mermaid
flowchart LR
  Web[Web app: existing research + new studios] --> API[Modular monolith API]
  API --> Product[Product video module]
  API --> Animation[2.5D skeletal animation module]
  Animation --> Eval[Deterministic rig / scene evaluator]
  Eval --> Renderer[Three.js scene renderer]
  API --> Shared[Projects / catalog / assets / jobs / cost / QC]
  API --> Director[AI director tool gateway]
  Director --> Provider[Provider adapters]
  Shared --> DB[(Metadata DB)]
  Shared --> Blob[(Versioned media storage)]
  API --> Queue[Render queue]
  Queue --> Worker[Same evaluator + renderer + MP4 encoder]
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
| AI gateway/director | Session-only OpenAI/Gemini key entry and connection checks | Typed provider interface, capability registry, bounded tool executor; retain key boundary |
| Job/render/QC/cost | None present | Durable job state, deterministic frame request, QC report, budget ledger |
| Publishing | None present | Per-platform adapters only after official permissions; user approval before publish |

## Render path

AI or human produces versioned Scene JSON → schema/asset/rig validation → immutable manifest with exact asset, multi-view, mesh, shader, font, audio and engine versions → browser preview and worker render call the **same scene evaluation package** at `frame/30` → Three.js draws X/Y/Z planes and deformable character-part meshes with depth ordering, parallax camera, lights, shadows and optional DoF → frames encode to H.264/AAC MP4 1080×1920 → QC → explicit approval → publish/export. Preview may use reduced resolution, shadow quality or disabled DoF for responsiveness, but must show that quality mode and use identical pose/camera equations. Final-frame parity is tested under pinned renderer/browser/GPU settings. No Generative AI Video drives motion.

## 2.5D coordinate and scene contract

- World coordinates are explicit `x,y,z` in scene units. `+X` right, `+Y` up, `+Z` toward camera. Each background/foreground part is a textured plane or shallow mesh with declared depth, dimensions, alpha, pivot and optional depth mask; character parts are independent rig-bound textured meshes. Depth testing orders opaque geometry; transparent planes use explicit stable sort key plus Z to prevent flicker.
- A custom deterministic evaluator owns keyframes, FK/IK, attachment constraints, view selection, mesh deformation weights, camera pose, light values and seeded particles. The renderer consumes the evaluated frame state. This keeps business/AI logic independent of Three.js APIs.
- Camera supports orthographic (default for stable illustrated proportions) and perspective (shot-specific), parallax driven by actual depth, dolly/pan/tilt/zoom, near/far clipping and focus distance. Perspective turns require approved front/three-quarter/side views or a bounded view-synthesis asset; rotating one flat front image as though it were a 3D model is disallowed.
- Lighting uses scene-level ambient plus bounded key/fire lights. Character mesh materials/masks receive dynamic light; background art may remain unlit or use authored light masks. Contact/cast shadows use a quality-tiered mix of shadow maps and controlled projected shadow planes. DoF is a post-process pass with an explicit focal plane; quality cost is measured per frame.
- Asset registry pins every image layer, view, mesh topology/weights, rig, shader preset, Style Bible, effect and animation version. Reusable characters are not regenerated each episode.

## Technology decision

Keep Node and vanilla frontend for Phase 0–1. Add TypeScript only for new scene/rig contracts when implementation is approved. **Recommended renderer: Three.js** inside the animation module because the target needs true X/Y/Z positioning, orthographic/perspective cameras, rigged/deformable meshes, lighting, shadows and post-processing. PixiJS remains a candidate for a simpler 2.5D compositor, but its 3D package is currently labeled beta; do not install both renderers without a measured reason. A custom rig/frame evaluator remains authoritative. GSAP can assist editor interactions but not frame timing. WebGL shader passes are bounded for light masks, fire glow and DoF; avoid custom shader work until built-in passes fail a pilot. Remotion adds React/React Three Fiber and licensing/operational questions, so defer it; Chromium frame capture plus FFmpeg is the first export experiment. PostgreSQL, Redis, object storage and a new web framework remain deferred. No current stack migration is authorized.

## Preview and final render parity

Freeze scene JSON, asset hashes, engine/Three.js version, shader settings, random seeds, font files, color space, resolution and camera near/far. Compare exact evaluated transforms and tolerant pixel differences for selected frames; cross-GPU pixel identity is not promised. Final export cannot silently downgrade effects. A performance spike must measure 15 seconds / 450 frames at 1080×1920 and preview frame rate on the intended machine before the renderer is accepted.

## Operation and approval

Manual, Copilot, Semi-autonomous and Autonomous modes share one permission matrix; start Semi-autonomous with approval before final render and publication. Arbitrary source execution is outside the tool surface. Every tool call records actor, input/output hashes, idempotency key, duration, provider cost and error. Tool-generated edits are revisions with undo/redo, not direct mutation of published snapshots.
