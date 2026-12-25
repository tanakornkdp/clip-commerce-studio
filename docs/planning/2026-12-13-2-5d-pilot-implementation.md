# 2.5D Pilot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an isolated, deterministic 15-second “ยุ้งทำได้” 2.5D pilot preview and 1080×1920/30fps MP4 export without changing Product Video behavior.

**Architecture:** One pure frame evaluator resolves versioned assets and scene tracks at integer frame indices. A Three.js renderer consumes the evaluated state in both interactive preview and headless Chromium export; FFmpeg encodes captured frames. The existing Node app exposes only fixed animation assets and render job endpoints.

**Tech Stack:** Existing Node/vanilla JS app, Three.js, Playwright Core for local Chromium frame capture, FFmpeg static binary, Node test runner.

**Spec:** `docs/architecture/TARGET-ARCHITECTURE.md`, `docs/architecture/ADR-002-2-5D-RENDERER.md`, `docs/specifications/SCENE-JSON-SCHEMA.md`.

## Global Constraints

- Product research/import/select/upload and AI-key Settings remain intact.
- No AI-generated video; all motion is code/keyframe driven; separated character parts.
- Pin registry/scene versions and use the same frame evaluator for preview/export.
- Pilot art may be labeled placeholder until owner reference images are provided.
- Do not claim cinematic final quality or cost target without measured evidence.

## Review Focus

- Invalid/missing asset version must fail before preview/export.
- Arbitrary frame seek must equal sequential evaluation.
- Head/body/arms must animate independently; prop attaches to hand; no whole-sprite stretch.
- Export fails cleanly if Chrome/FFmpeg unavailable; no corrupt final artifact.
- Old routes and API-key access remain unchanged.

## Task 1 — Pure pilot scene and registry

**Files:** `animation/engine.mjs`, `animation/pilot.mjs`, `animation/registry.mjs`, `tests/animation.test.mjs`.

- [ ] Write failing tests for 450-frame contract, asset versions, scene timing, independent joints, prop swap, camera parallax, fire light and deterministic seek.
- [ ] Implement pure frame evaluator and versioned registry.
- [ ] Run Node tests until pass.

## Task 2 — Three.js preview in isolated route

**Files:** `animation/studio.mjs`, `animation/renderer.mjs`, `animation/pilot-art/*`, `app.js`, `index.html`, `styles.css`, `server.js`.

- [ ] Write failing browser smoke test for animation route and frame controls.
- [ ] Install Three.js and add allowlisted module/asset paths.
- [ ] Build modular rigged character, layered images, parallax camera, fire light/shadow and effects.
- [ ] Verify preview, seeking, mobile layout and Product Video regression.

## Task 3 — Deterministic MP4 export

**Files:** `animation/export-worker.js`, `server.js`, `package.json`, `tests/render-api.test.js`.

- [ ] Write failing export API tests for input validation, job status and generated metadata.
- [ ] Add Playwright Core + FFmpeg dependency, headless frame capture and encode job.
- [ ] Verify 450 frames, 1080×1920, 30fps MP4 with media probe; compare selected frame state.
- [ ] Document runtime requirements, limitations and measured export time.
