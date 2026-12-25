# Bring Your Own API Key design

Status: approved and implemented for session-only OpenAI/Gemini key management, 2026-12-13. The local app still has no identity, AI content generation or full provider gateway (`server.js`, `app.js`, `docs/architecture/AI-PROVIDER-ARCHITECTURE.md`).

## Intent and scope

Let the owner enter and manage their own **OpenAI and Gemini AI API keys** in a Settings page. These providers are the initial assumption from the target architecture; TikTok Shop and Shopee use separate app authorization/affiliate permissions and are outside this first key form. Adding a key does not create video or automatically connect affiliate accounts.

## Approaches

1. **Server memory only (recommended for v1):** password field sends key to local loopback server, which keeps it in process memory. Show configured/unconfigured and test connection, never return key. Closing server clears it. No key file, browser storage or Git history. Lowest persistence risk; user re-enters after restart.
2. **Encrypted local vault:** saves key encrypted at rest, unlocked with a passphrase or OS credential service. Better convenience; requires unlock/recovery UX and platform-specific security review. Defer until user confirms need.
3. **Browser localStorage:** easy, but any script served to the same origin can read the raw key and browser data may sync/back up. Rejected.

## Proposed behavior

- Add `#settings` route with cards for OpenAI and Gemini, masked input, Save, Check connection and Remove. Explain that keys are held only while local server runs and are never displayed again.
- Local server endpoints: `GET /api/keys/status` returns provider booleans and last check result; `PUT /api/keys/:provider` accepts `{key}`; `DELETE /api/keys/:provider`; `POST /api/keys/:provider/test` calls the provider's fixed model-list endpoint. Never accept arbitrary provider URLs.
- Only allow JSON requests from the loopback origin; validate content type, provider allowlist, key length, body size, method and same-origin `Origin`/`Host`. Server remains bound to `127.0.0.1`. Return generic auth/network errors without reflecting key or provider response bodies that might contain secrets.
- OpenAI test uses server-side `Authorization: Bearer` to the official models endpoint; Gemini uses `x-goog-api-key` header to its official models endpoint. Use a timeout and no automatic retries. This is an outbound connection test, not a paid generation request.
- Restrict static serving to explicit public files/directories so future private data cannot be downloaded. Never log key or request body. Add `Cache-Control: no-store` for key API responses.
- Leave existing Trends CSV, affiliate CSV, selected products and clip flows intact. Existing tests remain regression gate.

## Acceptance and tests

Unit/integration tests cover provider allowlist, missing/malformed/oversize keys, same-origin enforcement, no secret in GET/status/errors/logs, key deletion, restart clearing memory, timeout and fixed provider destination. E2E covers Settings navigation, masked input, save/status/remove and existing Product Review flow. A live provider test requires the owner's own key and must not be simulated as successful.

## Decisions resolved and deferred

The owner confirmed AI API keys and approved this design. OpenAI/Gemini are the initial provider choices from the architecture. Persistent key storage and TikTok/Shopee authorization are deferred. No live provider key was supplied, so live authentication was not verified.
