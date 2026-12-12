# Acceptance test plan

Status: future animation tests are planned, not pass claims. Existing `e2e.js` is the baseline script; its Chromium fixture journey passed on 2026-12-12. Rerun in each implementation environment before accepting new work. Record commands, browser/Node versions, output and artifact hashes.

## Product Review regression gate

1. Import a multi-keyword Google Trends CSV and assert graph series/0–100 interpretation; reject malformed/short CSV without losing prior series.
2. Import TikTok/Shopee offers, compare price/rate/estimated commission and provenance; reject invalid HTTPS/rate; re-import behavior must be defined and tested.
3. Select/unselect offers, refresh browser, and confirm selected state; upload valid MP4/WebM, preview/download, refresh and verify blob; reject invalid media/oversize.
4. Confirm five existing routes and mobile width; no automatic publishing or fake commission data.

## Animation component gates

| Gate | Cases and pass evidence |
| --- | --- |
| Registry | exact approved `assetId@version` hash loaded; missing/incompatible/license-expired version blocks scene; old episode unaffected by new version |
| Rig | parent-child FK, analytic IK/clamp, rotation limits, head independent, hand prop anchor and two-hand grip within declared pixel tolerance |
| Timeline | arbitrary seek matches sequential frame; keyframe/interpolation/loop/blend deterministic across runs; multi-character layers correct |
| Schema | JSON Schema and semantic validation reject unknown major, missing dependencies, out-of-range frames, invalid attachment; migration preserves original and published versions |
| AI tools | malformed input, unauthorized role, arbitrary code/source path, timeout, transient retry, duplicate idempotency key and budget denial all have expected errors/audit entries |
| QC | fixtures for missing asset, broken joint, proportions, foot sliding, grip, floating, layer order, subtitle safe area, clipping/sync/lip sync, resolution/fps/duration/cost; bounded revision loop stops |
| Render | preview/export use same evaluator and pinned manifest; frame hash comparison, ffprobe 1080×1920/30fps/H.264-AAC, 15s/450 frames; rerender only changed scene |

## Pilot Episode 01 acceptance

Three scenes: confident fire-making statement; wood drilling with independent arm/head movement and sweat/smoke but no fire; exhaustion and modern prop swap, cut to fire effect, deadpan closing line. Background static; all character body parts and effect layers separate. Review the actual MP4 frame by frame at selected positions and preview against export. Confirm hand attachment during motion and prop transition, independent smoke/fire and no full-character stretch. The final style match is conditional on owner-supplied reference images. Record cost ledger and manual approval; do not publish as part of test without authorization.
