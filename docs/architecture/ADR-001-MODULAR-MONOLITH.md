# ADR-001: Modular monolith with shared scene evaluator

Status: proposed, pending owner approval. Date: 2026-12-12.

## Context

Current source is a local static Node/vanilla JS app (`server.js`, `app.js`), with no DB, jobs or AI. Two content engines need shared project, media and cost services. A 10-clips/day target does not justify microservices by itself.

## Decision

Add modules behind one application API; isolate render workers only when heavy rendering is implemented. Preserve existing UI/data path. Use one deterministic scene evaluator package for browser preview and final frame evaluation, with renderer/encoder adapters. Persist immutable asset and scene versions.

## Alternatives

- Rewrite into Next.js/FastAPI/PostgreSQL at once: broad framework support, high migration/regression cost; rejected for MVP.
- Separate services per engine: independent deployment, duplicate identity/assets/jobs and operational overhead; deferred.
- Browser-only animation with direct export: cheap prototype, weak durability and long-render reliability; suitable only for a proof.

## Consequences

Module interfaces and shared contracts need discipline. Heavy workers can scale independently later. Existing research functions remain available while new routes stay behind a feature flag. Revisit once concurrency, multi-user usage or render volume is measured.
