# Droply — Backend Conventions

## 1. Purpose

This document defines the backend coding conventions for Droply. It keeps the
reusable application patterns from the supplied backend reference while
removing feature-specific conventions from the other project.

These conventions apply to Droply's FastAPI backend. The actual repository
scaffold remains the source of truth for exact class signatures, imports,
dependency wiring, and module locations. Before implementing a feature,
inspect the existing code and follow its established patterns.

Droply's MVP is stateless on the server. The user download history is stored
locally by the frontend in IndexedDB. The backend does not persist user history,
download records, or downloaded media.

## 2. Layering and request flow

Use the following layered flow:

```text
HTTP router
  -> request schema
  -> service
  -> repository (when a repository boundary is useful)
  -> integration or pure utility
  -> GenericAppResult / CrudResult
  -> ServiceResult
  -> ApiBaseResponse
```

A service may call a pure utility directly when no repository or external
integration is needed:

```text
HTTP router
  -> request schema
  -> service
  -> pure utility
  -> ServiceResult
  -> ApiBaseResponse
```

Responsibilities:

- **Routers** define HTTP endpoints, declare request/response models, obtain
  dependencies, invoke services, and translate service results into HTTP
  responses. Business logic does not belong in routers.
- **Schemas** define and validate request and response data using Pydantic.
  Keep API models separate from provider-specific response structures.
- **Services** orchestrate a use case, apply business rules, call utilities,
  repositories, or integrations, and return `ServiceResult`.
- **Repositories** provide an abstraction around data access or integration
  access when that boundary is useful. They return `CrudResult`.
- **Integrations** encapsulate provider-specific protocols and clients. They
  return `GenericAppResult` and must not leak provider exceptions or response
  formats into routers.
- **Common utilities** contain pure, reusable functions that do not depend on
  FastAPI request state or external network calls.

Do not add a repository layer mechanically when a service can safely use a
small pure utility. Conversely, keep provider-specific network details out of
services when an integration module is appropriate.

## 3. Result wrappers

Use the shared result wrappers already present in the scaffold. Do not create
parallel success/error response systems.

### `GenericAppResult[D, E]`

- Located in `app/common/app_result.py` in the supplied reference scaffold.
- Shared success/failure container for generic operations and integrations.
- Exposes `data` on success and `error` on failure.
- External integration clients should use this wrapper.

### `CrudResult[D, E]`

- Located in `app/repositories/__init__.py` in the supplied reference scaffold.
- Used for repository outcomes.
- Success and failure factories carry an HTTP status code.
- Repository failures can be converted to a service error using
  `to_service_error()`.

### `ServiceResult[D, E]`

- Located in `app/services/__init__.py` in the supplied reference scaffold.
- Used as the return type of service methods.
- Carries the service name and HTTP status code.
- Converts the service outcome into `ApiBaseResponse[D, E]` for the router.

### `ApiBaseResponse[D, E]`

- Shared response envelope returned by HTTP routers.
- Routers should normally pass FastAPI's `Response` object to the service
  result's `to_HTTP_api_base_response()` conversion method, following the
  scaffold's exact signature.

The paths and method names above come from the supplied backend reference.
If the Droply scaffold differs, inspect it and update this document to match
the actual implementation rather than inventing compatibility wrappers.

## 4. Error conventions

- Use the shared `AppError` payload and `AppErrorType` when they exist in the
  scaffold.
- `AppError` is an error data model, not necessarily an exception class.
  Do not raise it as an exception unless the actual implementation explicitly
  supports that behavior.
- Keep standard user-facing messages in the shared messages/constants module
  when the scaffold provides one.
- Do not return raw Python exceptions, stack traces, provider payloads,
  internal filesystem paths, or secret values to clients.
- Convert expected failures into the established result wrapper.
- Unexpected errors should be logged safely and converted into a generic
  failure using the repository/service error-handling helpers already present.
- Do not echo submitted URLs, filenames, authorization data, or other
  user-supplied values in validation errors.
- Keep error messages stable and useful to the frontend. Distinguish invalid
  input, unsupported source, provider unavailable, size limit, timeout,
  concurrency limit, and interrupted transfer where the shared error model
  permits.

Request-validation failures should be handled centrally by the application's
existing FastAPI exception handler, if present. Return the standard response
envelope and a generic safe message without exposing internal validation
details or submitted values.

## 5. Settings and application setup

Follow the existing Pydantic Settings pattern in the scaffold.

- Keep the shared settings object in the established configuration module
  (the supplied reference uses `app/core/config.py`).
- Load configuration from environment variables and a local `.env` file
  according to the existing settings configuration.
- Keep local `.env` files out of version control.
- Maintain `backend/.env.example` with every setting required to run the
  backend and safe example values.
- The application entry point configures FastAPI metadata, lifespan,
  logging, CORS, and the versioned API router, following the scaffold.
- Parse allowed CORS origins using the existing configuration convention.
- Do not introduce legacy aliases or unrelated environment variables without
  a concrete compatibility requirement.

Potential Droply settings (names are proposals; align them with the actual
settings model):

- `ENV`
- `ALLOWED_ORIGINS`
- `MAX_SOURCE_URL_LENGTH`
- `MAX_DOWNLOAD_SIZE_BYTES`
- `MAX_DOWNLOAD_DURATION_SECONDS`
- `MAX_CONCURRENT_DOWNLOADS`
- Provider credentials/configuration only for providers actually selected
  for the MVP.

Never add settings for unrelated providers or features that Droply does not
use. Never place backend secrets in frontend `VITE_` variables.

## 6. Router conventions

- Keep endpoints grouped by API version and feature, following the existing
  router structure.
- Keep route handlers thin.
- Declare request and response schemas explicitly.
- Use FastAPI dependency injection for services and shared dependencies,
  following the patterns already present.
- Return the common `ApiBaseResponse` envelope.
- Use the service result's response conversion method rather than rebuilding
  response dictionaries in each endpoint.
- Apply rate limits and other endpoint dependencies consistently.
- Do not perform outbound provider requests, file processing, or business
  orchestration directly inside a router.

## 7. Schema conventions

- Use Pydantic models for API input and output.
- Validate and normalize user input at the boundary.
- Set explicit maximum lengths and numeric bounds for resource-sensitive
  fields.
- Keep provider-specific models inside the relevant integration when they
  are not part of Droply's public API.
- Do not expose internal provider objects, temporary paths, local server
  filenames, credentials, or raw exception messages.
- Use stable field names and enum values so the frontend can depend on the API
  contract.
- Avoid returning fields that the frontend does not need.

## 8. Service conventions

- Use one service class or focused service module per meaningful use case,
  consistent with the existing scaffold.
- Services own orchestration and business rules, not HTTP serialization.
- Inject dependencies through the established FastAPI dependency pattern.
- Return `ServiceResult` for success and failure.
- Convert repository failures with the existing `to_service_error()` helper
  when available.
- Keep pure calculations and parsing in testable utility functions.
- Do not store user history or durable download task state in a service.
- Do not assume in-memory state survives a Render restart or is shared across
  multiple instances.

Possible Droply use cases include URL/source validation, source metadata and
options analysis, and temporary file transfer. Final service boundaries should
be based on the implemented MVP and the actual scaffold.

## 9. Repository conventions

- Use repositories only when they provide a meaningful boundary around data
  access or an integration.
- Repository methods return `CrudResult`.
- Use the existing repository success/failure factories and status-code
  conventions.
- Convert repository failures to service failures using the established
  helper.
- Handle unexpected repository exceptions through the shared utility, if
  present.
- Do not create a database repository for user history: history belongs to
  frontend IndexedDB in the MVP.
- Do not create a repository that implies durable server-side media storage
  or task persistence.

## 10. Integration conventions

- Keep each external provider or source adapter isolated in
  `app/integrations/`.
- Integration clients return `GenericAppResult`.
- Encapsulate provider request construction, authentication, response parsing,
  timeout handling, and provider-specific error mapping inside the adapter.
- Use bounded connection/read/overall timeouts.
- Validate provider hosts and redirect destinations according to the security
  rules in `architecture.md`.
- Do not accept arbitrary user-supplied hosts as a generic fetch target.
- Do not forward arbitrary user headers, cookies, credentials, or proxy
  configuration.
- Do not expose raw provider errors or signed URLs to the frontend.
- Mock external calls in ordinary tests; integration tests should use
  controlled fixtures.

Only add provider credentials to settings and `.env.example` when that
provider is actually part of the approved Droply MVP.

## 11. URL and download safety conventions

A downloader must contact approved sources, unlike a string-only URL
inspection tool. Therefore:

- Treat every submitted URL and every provider response as untrusted.
- Validate URL scheme, hostname, port, and source support before outbound
  requests.
- Use an explicit allowlist of supported sources.
- Reject localhost, private, loopback, link-local, reserved, and internal
  destinations.
- Revalidate redirect targets; disable automatic redirects unless the adapter
  can validate each hop.
- Apply strict timeouts, redirect limits, file-size limits, and concurrency
  limits.
- Stream large responses rather than buffering unbounded content in memory.
- Generate filenames on the server and sanitize any suggested display name.
- Use temporary files only and clean them up on success and failure where
  possible.
- Assume Render Free can restart at any time and remove temporary files.
- Never bypass DRM, access controls, paywalls, or platform restrictions.
- Support only content the user is authorized to download.

## 12. Statelessness and free-tier constraints

Droply's MVP targets Vercel Hobby for the frontend and Render Free for the
backend.

The backend must not depend on:

- PostgreSQL or server-side SQLite;
- a persistent server disk;
- Redis or a durable task queue;
- a separate background worker;
- permanent server-side media storage;
- durable download history or task records.

Render Free can sleep, restart, and lose local files. Active operations may
be interrupted. Keep processing bounded and communicate these limitations
clearly through stable API errors.

The frontend stores history metadata in IndexedDB. The backend must not accept,
store, or synchronize that history.

## 13. Logging and privacy

- Use the shared logging setup.
- Never log provider credentials, cookies, authorization headers, signed URLs,
  or raw downloaded content.
- Avoid logging full submitted URLs because query strings can contain tokens.
- Prefer request/operation identifiers, source identifiers, duration, outcome,
  and coarse size metrics.
- Do not log or persist user history.
- Do not log raw provider responses unless they have been safely redacted.
- Return generic errors to clients while retaining only safe diagnostic
  information in server logs.

## 14. Rate limiting and resource protection

The current scaffold has process-level concurrency controls but no per-client
rate limiter. Do not trust `X-Forwarded-For` or another forwarded client address
until the proxy that supplies it has been verified and configured as trusted.
Per-client rate limiting is deferred until the client-IP source on the deployed
Render service can be verified. Once verified, apply conservative limits to
expensive endpoints:

- requests per client over a defined interval;
- simultaneous processing operations;
- maximum URL length;
- maximum output file size;
- connection, read, and total operation timeouts;
- maximum redirect hops;
- bounded memory usage.

If rate limiting is implemented in-process, document that it is per process
and is not a globally coordinated quota across multiple instances. The MVP is
not designed for high concurrency or guaranteed availability.

## 15. Testing conventions

Follow the existing test framework, fixtures, naming, and folder layout.

Organize tests by layer and feature where practical:

- API tests for health, validation, options, and transfer endpoints.
- Service tests for orchestration, result mapping, and limit enforcement.
- Utility tests for URL parsing, allowlist matching, filename sanitization,
  and validation boundaries.
- Integration tests for provider protocol parsing, redirects, timeouts, and
  error mapping.
- Security tests for SSRF cases, including localhost, private IPs, malformed
  URLs, user-info, unusual ports, and unsafe redirects.

Mock external network calls in normal test runs. Tests must not download real
media or depend on a live provider. Use fixtures and controlled responses.

Do not remove or weaken existing tests simply to obtain a passing build.

## 16. Documentation and change management

When adding or changing a backend feature:

1. Inspect the actual scaffold and relevant existing implementations.
2. Check this document and `architecture.md`.
3. Check that the design remains compatible with the zero-cost MVP.
4. Identify affected routers, schemas, services, repositories, integrations,
   settings, and tests.
5. Propose the smallest consistent change.
6. Update API and architecture documentation when an approved decision changes.
7. Report tests, changed files, limitations, and risks.

Do not silently add a database, authentication system, durable queue, worker,
persistent storage, or paid provider dependency.
