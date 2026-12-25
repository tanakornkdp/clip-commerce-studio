# Current system audit

Updated: 2026-12-13 for the 2.5D requirement. Scope: `clip-commerce-studio/` only. This is a source audit, not a claim that planned services exist. The parent workspace contains unrelated files. The Product Review browser journey and AI-key tests passed in the previous development turn using fixtures; this audit update inspected source and documentation but did not rerun those tests. No live Google, affiliate or AI credential was used.

## Inventory and evidence

| Area | Finding | Evidence | Classification |
| --- | --- | --- | --- |
| Structure | Single static web application with Node HTTP file server; no workspace packages | `package.json`, `server.js`, `index.html`, `app.js`, `styles.css` | Implemented |
| Stack | Node built-ins; browser HTML/CSS/vanilla JS; no installed runtime dependencies declared | `package.json`, `server.js:1-3`, `index.html:33` | Implemented and source verified |
| Server/API | Loopback static server plus in-memory OpenAI/Gemini key status, save, delete and model-list check endpoints; public-file allowlist | `server.js:7-11`, `server.js:46-120` | Implemented; live provider check not verified |
| Persistence/schema | `localStorage` key `clip-commerce-studio-research-v1` stores trend/offer/selection/UI state; IndexedDB v1 has `clips` store keyed by `id`. AI keys live only in server process memory. No server DB, migrations, or FK | `app.js:1-13`, `app.js:217-228`, `server.js:46-48` | Implemented and source verified |
| Trends | CSV parser, relative 0–100 chart and import | `app.js:27-62`, `app.js:100-121`, `app.js:221-225` | Implemented; current fixture E2E verified |
| Affiliate catalog | CSV import for TikTok/Shopee/Lazada labels; price × rate estimate; selection | `app.js:64-98`, `app.js:123-143`, `app.js:226-233` | Implemented; current fixture E2E verified |
| Clip storage | Browser video metadata check, 250 MB limit, IndexedDB blob, local preview/download | `app.js:145-152`, `app.js:185-213`, `app.js:235-245` | Implemented; current fixture E2E verified |
| AI integration | OpenAI/Gemini key entry and model-list connectivity checks only; no generation, full provider gateway, prompt execution, voice/image generation or agents | `server.js:7-11,61-91`, `app.js:163-207` | Partial; live key verification absent |
| Asset management | Static SVG/PNG in `assets/`; no registry/versioned character assets | `assets/`, `server.js`, `app.js` | Partial: static files only |
| Rendering/queue | No 2D or 2.5D scene engine, skeletal rig, renderer, encoder, FFmpeg call, queue, or generated output artifact | `package.json`, `server.js`, `app.js` | Missing |
| Authentication | No accounts, roles, sessions, authorization | `index.html`, `server.js`, `app.js` | Missing |
| Frontend | Six hash routes: research, compare, saved, clips, sources, AI-key settings; no project/channel/animation studio editor | `index.html:15-24`, `app.js:26,208-214` | Implemented for research/settings; studio missing |
| Tests | Chromium Product Review and settings scripts plus Node key API tests | `e2e.js`, `settings-e2e.js`, `tests/key-api.test.js`, `package.json` | Implemented; prior fixture runs passed; no 2.5D tests |
| Deployment | Windows launchers and loopback HTTP server; no container, cloud config, CI, backup | `start.ps1`, `เปิดโปรเจกต์.cmd`, `server.js` | Local only |
| Documentation | README, research-first design, architecture/requirements/specification/planning documents | `README.md`, `docs/` | Implemented; 2.5D update proposed |
| Publishing | UI explicitly says no automatic post/cart tagging | `app.js:151`, `README.md:20` | Planned only |

## State categories

- **Implemented and verified:** source structure; prior Chromium fixture E2E passed for research-to-upload and settings; Node key tests passed. This 2.5D audit adds no new runtime verification.
- **Implemented but not verified:** real exported CSV variants, large videos near quota, browser persistence after restart, accessibility, alternate browsers, production use.
- **Partially implemented:** product catalog as CSV-backed offers, clip library as browser blobs, AI key management without generation, asset handling as static files, cost view as estimated commission rather than generation cost.
- **Planned only:** affiliate API connections and publishing referenced in README/design; no adapters or publishing code.
- **Missing:** project model, account/role model, full provider gateway, 2.5D scene/rig/renderer/camera/lighting/DoF engine, registry/versioning, render queue, encoder, AI director, QC and generation budget.

## Technical debt and risks

1. `app.js` combines parsing, persistence, routing and rendering in one file. Split at stable seams only after regression tests protect behavior.
2. `localStorage` and IndexedDB are device/browser scoped. Clearing site data loses state; no backup/restore or integrity relation between offer IDs and clips (`README.md:23-24`, `app.js:209`).
3. CSV imports append without stable source IDs/deduplication (`app.js:223,228`); rates can become stale. `validHttps` checks scheme but not affiliate eligibility (`app.js:17`).
4. `server.js` now limits public files and stores AI keys only for its current process; there is still no multi-user authentication, persistent secret vault or cloud deployment security model.
5. `e2e.js` hardcodes port 8767 and browser module assumptions; only one journey and one browser are covered.
6. No authentication. The local key form does not authorize exposing the server beyond loopback; multi-user deployment needs identity, secret storage and access review.

## Progress conclusion

The current product is a usable **local research and manual clip intake prototype with AI-key settings**, not an AI product video generator. Video generation was paused in the prior product scope. No 2.5D animation exists. The expanded animation target requires separate implementation approval and must preserve the Product Review flow.
