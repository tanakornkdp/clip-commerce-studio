# Implementation roadmap proposal

No phase authorizes code changes. Each phase preserves existing research/import/select/upload behavior. “Done” means evidence from the stated tests, not only code written. Work should be split into reviewable increments; these are phase boundaries, not a claim that all work is scheduled.

| Phase | Objective and scope | Dependencies; tasks | Deliverable and acceptance | Test cases | Main risk; rollback |
| --- | --- | --- | --- | --- | --- |
| 0 Audit | Establish verified baseline | Source inventory; document current contracts/data; run baseline E2E | Audit and approved target/plan; evidence for each status | syntax, current E2E, sample import/persistence | Missing workspace history; correct audit, no runtime change |
| 1 Shared integration | Protect legacy flow and expose reusable contracts | P0; extract browser repositories; stable IDs/provenance, project/channel boundaries, backup design | Old routes/data work; shared interfaces and Product Review regression gate | CSV valid/invalid, dedupe, select/upload, old storage reopen | Data loss; disable new adapters, restore backup |
| 2 Asset library | Versioned modular assets and Style Bible | P1; registry, manifest, approvals, compatibility search | Exact versions/hash resolve; absent assets block; approved reuse works | version pin, missing part, license, dependency cycle | Wrong asset/rights; revert manifest, retire version |
| 3 Rig/engine | Deterministic Level-2 motion | P2; rig hierarchy, FK/IK, keyframes, props, facial/effects | Seek and sequential frame equal; no whole-character scaling | FK/IK limits, grip, multi-character, seeded smoke | Visual drift; disable engine feature flag |
| 4 Scene/timeline | Human-editable versioned scenes | P3; schema validator, editor, undo/redo, camera/audio tracks | Valid draft revisions and rollback; invalid schema rejected | scene migration, edit/undo, out-of-range frames | Schema break; read previous revision |
| 5 Preview/render | Shared evaluator and MP4 export | P3–4; worker, frame capture, encoder, immutable manifest | Pilot renders 1080×1920 30fps MP4; preview frames match | golden frames, seek, ffprobe, interrupted job | Encoder/environment mismatch; keep preview, disable export |
| 6 AI director | Structured draft automation | P2–5; tool schemas, executor, project-state reads, budgets/permissions | AI edits only draft through logged tools; approval gate | invalid schema, forbidden tool, idempotent retry | Unsafe edits/cost; disable AI tool gateway |
| 7 Voice/lip sync | Versioned speech and cues | P2,5–6; TTS adapter, alignment, subtitles | Timing and voice version pinned; human review | silent/missing audio, viseme sync, safe area | Voice mismatch; fall back to manual audio |
| 8 QC/cost | Bounded quality and spend | P5–7; rules, optional vision review, retry cap, ledger | QC report blocks failures; budget stops retries | broken joint, floating, clipping, 20 THB cap | False positives/spend; revert QC policy version |
| 9 Pilot | Produce 15s “ยุ้งทำได้” episode | P2–8; rights-cleared references; three scenes; acceptance evidence | 450-frame MP4 with required motion/props/effects and approved QC | visual pilot checklist and rerender consistency | Missing references; use labeled placeholder proof only |
| 10 Hybrid | Reuse platform for product + animation | P1,9; connect catalog to content jobs; product engine plan | Existing product flow intact; common project/asset/job services | Product regression + hybrid project journey | Scope/cost creep; disable hybrid route |

## MVP cut

Recommended MVP: Phases 0–5 and a restricted Phase 9 technical pilot with manually supplied script, voice and approved modular parts. This validates the hardest motion/render risk before paid AI orchestration. Product Video generation, cloud providers, multi-account publishing and autonomous mode remain later work. A manually made pilot may be accepted as engine proof but does **not** count as passing AI Director, automated voice or ≤20 THB generation targets.

## Planning cost envelope

These are rough **engineering planning ranges**, not vendor quotes: baseline/contracts 1–2 weeks; asset/rig/scene/preview/export MVP 6–12 weeks for one experienced full-stack/graphics developer with reference assets; AI/QC/product integration 4–8 further weeks. A prototype may cost 0 THB in external API usage using manual assets/local compute; cloud image/TTS/vision calls and hosted worker/storage add variable expense. At 10 clips/day and 20 THB/clip the desired direct generation ceiling is **200 THB/day** or about **6,000 THB per 30-day month**, excluding labor, hardware, hosting and publishing fees. Actual per-clip cost cannot be verified until provider choices, GPU/CPU time and retry rates are measured. Require cost telemetry and a 30-clip trial before asserting budget compliance.
