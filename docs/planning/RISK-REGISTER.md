# Risk register

Ratings: H/M/L are qualitative likelihood × impact planning judgments. Review after every phase.

| ID | Risk / evidence | Rating | Mitigation and trigger |
| --- | --- | --- | --- |
| R1 | Browser-local data may be deleted; `README.md:23-24`, `app.js:172-184` | H | Export/checksum backup before migration; restore drill; trigger: first shared-storage work |
| R2 | Static server can expose future secrets below root; `server.js:13-25` | H | Separate public root and server secret store before any provider key; trigger: first API adapter |
| R3 | Existing Product Review breaks during extraction; monolithic `app.js` | H | Freeze E2E, feature flags, additive adapters and old-data read; trigger: Phase 1 |
| R4 | Preview/export drift from renderer or font/GPU | H | Shared evaluator, pinned assets/fonts/engine and golden frames; trigger: Phase 5 |
| R5 | Asset version or license mismatch changes published episode | H | Immutable hash/version manifest and approval; block unknown licenses; trigger: Phase 2 |
| R6 | “ยุ้งทำได้” reference art not present in audited repo | H | Request rights-cleared reference images; use clearly labeled placeholder proof only; trigger: style approval |
| R7 | 20 THB/clip exceeded by AI calls/retries/render | H | Reserve budget, caps, local reuse, usage ledger, 30-clip measurement; trigger: provider use |
| R8 | Shopee/TikTok/publishing API rights unavailable; `README.md:17-20` | M | Preserve manual CSV/upload/export path; no unsupported scraping; trigger: integration phase |
| R9 | New AI tool bypasses approvals or runs arbitrary code | H | Typed allowlist, role policy, validation, no exec tool, immutable audit; trigger: Phase 6 |
| R10 | Render job interruption/duplicate output | M | Idempotent jobs, manifest hash, atomic artifact publish and retry cap; trigger: Phase 5 |
| R11 | Whole-sprite motion falsely passes 2D goal | M | Pilot inspect separate part transforms and no root-scale animation; trigger: Phase 3 |
| R12 | Production config or schema changes without rollback | H | Separate approval, additive migration, backup/reconciliation and flag rollback; trigger: any deployment |

Owner of risk resolution is the implementing team; the product owner approves scope, external spend, source-image rights and publishing access. No mitigation listed here has been implemented merely by writing this register.
