# Current system audit

Date: 2026-12-12. Scope: `clip-commerce-studio/` only. This is a source audit, not an assertion that planned services exist. The parent workspace also contains unrelated files; no other application repository was identified in the supplied workspace. Current verification: `node --check app.js`, `node --check server.js`, `node --check e2e.js`, and the existing Chromium `node e2e.js` journey passed on 2026-12-12 against the local server. The test uses generated fixture data, not live affiliate or Google APIs.

## Inventory and evidence

| Area | Finding | Evidence | Classification |
| --- | --- | --- | --- |
| Structure | Single static web application with Node HTTP file server; no workspace packages | `package.json`, `server.js`, `index.html`, `app.js`, `styles.css` | Implemented |
| Stack | Node built-ins; browser HTML/CSS/vanilla JS; no installed runtime dependencies declared | `package.json`, `server.js:1-3`, `index.html:33` | Implemented and source verified |
| Server/API | GET/HEAD static files only, bound to `127.0.0.1:8767`; no JSON endpoints | `server.js:5-31` | Implemented and source verified; live server not asserted |
| Persistence/schema | `localStorage` key `clip-commerce-studio-research-v1` stores trend/offer/selection/UI state; IndexedDB v1 has `clips` store keyed by `id`. No server DB, migrations, or FK | `app.js:1-12`, `app.js:172-184` | Implemented and source verified |
| Trends | CSV parser, relative 0–100 chart and import | `app.js:27-62`, `app.js:100-121`, `app.js:221-225` | Implemented; current fixture E2E verified |
| Affiliate catalog | CSV import for TikTok/Shopee/Lazada labels; price × rate estimate; selection | `app.js:64-98`, `app.js:123-143`, `app.js:226-233` | Implemented; current fixture E2E verified |
| Clip storage | Browser video metadata check, 250 MB limit, IndexedDB blob, local preview/download | `app.js:145-152`, `app.js:185-213`, `app.js:235-245` | Implemented; current fixture E2E verified |
| AI integration | No provider SDK, gateway, prompts, model calls, voice, image generation, agents | `package.json`, entire `app.js`; `README.md` states manual workflow | Missing |
| Asset management | Static SVG/PNG in `assets/`; no registry/versioned character assets | `assets/`, `server.js`, `app.js` | Partial: static files only |
| Rendering/queue | No render worker, encoder, FFmpeg call, queue, or output artifact | `package.json`, `server.js`, `app.js` | Missing |
| Authentication | No accounts, roles, sessions, authorization | `index.html`, `server.js`, `app.js` | Missing |
| Frontend | Five hash routes: research, compare, saved, clips, sources; no project/channel/studio editor | `index.html:11-30`, `app.js:25`, `app.js:162-169` | Implemented for research workflow; new screens missing |
| Tests | One Chromium Playwright script checks CSV→compare→select→upload and mobile width | `e2e.js:1-51`, `package.json:5` | Existing; run passed 2026-12-12; not a cross-browser gate |
| Deployment | Windows launchers and loopback HTTP server; no container, cloud config, CI, backup | `start.ps1`, `เปิดโปรเจกต์.cmd`, `server.js` | Local only |
| Documentation | README and one research-first design document | `README.md`, `docs/2026-12-07-research-first-design.md` | Implemented |
| Publishing | UI explicitly says no automatic post/cart tagging | `app.js:151`, `README.md:20` | Planned only |

## State categories

- **Implemented and verified:** source structure and JavaScript syntax; current Chromium fixture E2E passed for the research-to-upload journey and mobile width. The static server started locally; production deployment is not verified.
- **Implemented but not verified:** real exported CSV variants, large videos near quota, browser persistence after restart, accessibility, alternate browsers, production use.
- **Partially implemented:** product catalog as CSV-backed offers, clip library as browser blobs, asset handling as static files, cost view as estimated commission rather than generation cost.
- **Planned only:** affiliate API connections and publishing referenced in README/design; no adapters or publishing code.
- **Missing:** project model, account/role model, provider gateway, animation engine, registry/versioning, render queue, encoder, AI director, QC and generation budget.

## Technical debt and risks

1. `app.js` combines parsing, persistence, routing and rendering in one file. Split at stable seams only after regression tests protect behavior.
2. `localStorage` and IndexedDB are device/browser scoped. Clearing site data loses state; no backup/restore or integrity relation between offer IDs and clips (`README.md:23-24`, `app.js:209`).
3. CSV imports append without stable source IDs/deduplication (`app.js:223,228`); rates can become stale. `validHttps` checks scheme but not affiliate eligibility (`app.js:17`).
4. `server.js` serves any readable file below project root, including future secrets unless an explicit public-root boundary is added before credentials are introduced.
5. `e2e.js` hardcodes port 8767 and browser module assumptions; only one journey and one browser are covered.
6. No authentication or secure API key storage. Introducing external access before these controls would be unsafe.

## Progress conclusion

The current product is a usable **local research and manual clip intake prototype**, not an AI product video generator. Video generation was paused by the owner in the prior product scope. The new product and animation ambitions are target requirements and require separate implementation approval.
