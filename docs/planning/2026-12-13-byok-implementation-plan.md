# AI API Key Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Let a local user enter, check and remove their own OpenAI/Gemini API keys without writing secrets to disk or browser storage.

**Architecture:** Add an in-memory provider key store behind same-origin JSON endpoints on the existing loopback Node server. Add a Settings route to the current vanilla JS app. Restrict the static server to explicit public files before introducing API endpoints.

**Tech Stack:** Existing Node built-ins, browser JavaScript/CSS, `node:test`, existing Playwright E2E.

**Spec:** `docs/specifications/BYOK-DESIGN.md` (owner approved 2026-12-13).

## Global Constraints

- OpenAI and Gemini only in v1; TikTok/Shopee authorization is separate.
- Keys are process-memory only, never returned or persisted; closing server clears them.
- Server remains on `127.0.0.1`; no arbitrary provider URL or code execution.
- Preserve Trends CSV, affiliate CSV, selected offers and clip upload.

## Review Focus

- Cross-origin web page tries to submit a key: reject mutation.
- User places future secret files under project root: static server cannot serve them.
- Provider returns an error containing echoed key: client receives generic error only.
- Test request hangs: bounded timeout and no retry.
- App restarts: status returns unconfigured.

## Task 1: Server key API and static boundary

**Files:** Modify `server.js`; create `tests/key-api.test.js`.

**Interfaces:** `createServer({providerFetch?})`; `GET /api/keys/status`, `PUT/DELETE /api/keys/:provider`, `POST /api/keys/:provider/test`.

- [x] Write failing Node HTTP tests for status, save/remove, origin/body/provider errors, fixed test destinations and private-file denial.
- [x] Run `node --test tests/key-api.test.js` and observe target failures.
- [x] Implement the minimal server API, in-memory store, response redaction, fixed destinations and static allowlist.
- [x] Run Node tests until pass; run `node --check server.js`.

## Task 2: Settings route and browser flow

**Files:** Modify `index.html`, `app.js`, `styles.css`, `e2e.js`, `README.md`.

**Interfaces:** `#settings`, masked key inputs, Save/Test/Remove actions; call only same-origin key API.

- [x] Add failing E2E assertions for Settings navigation, masked input and save/remove status using synthetic key; keep existing journey.
- [x] Run E2E against current app and observe Settings failure.
- [x] Implement route, status rendering, API actions and copy explaining session-only storage.
- [x] Run Node and E2E regression; inspect desktop/mobile layout; update README.

## Task 3: Verification and handoff

- [x] Check no key appears in response/status/localStorage, logs or tracked files; check working tree and `git diff --check`.
- [x] Record exact test results and limitations, including that no live provider key was supplied.

