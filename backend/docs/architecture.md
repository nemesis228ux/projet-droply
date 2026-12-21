# Droply — Backend Architecture

## 1. Purpose and scope

Droply is a web application that lets a user submit a media URL, inspect the
download options supported by an authorized source, and request a temporary
file transfer to their own device.

The backend is a stateless FastAPI application. It validates requests,
orchestrates supported source adapters, performs bounded processing in
memory or temporary storage, and returns the shared API response envelope.

The MVP targets a strictly free deployment:

- Frontend: Vercel Hobby.
- Backend: one Render Free web service.
- User download history: browser-local IndexedDB in the frontend.
- No application database on the backend.
- No PostgreSQL, server-side SQLite, persistent disk, paid object storage,
  paid queue, or separately hosted worker is required by the MVP.

Render Free may sleep, restart, or discard local files. A running operation
may be interrupted. The backend must therefore treat all local processing
files and in-memory task state as temporary and must not promise durability.

This document defines Droply's backend architecture. It replaces the generic
architecture document for the Droply project. The backend conventions described
in `backend-conventions.md` remain normative for result wrappers, errors,
settings, and request handling unless this document explicitly specializes
them for Droply.

## 2. Core architectural principles

1. **Stateless backend:** no user history, accounts, sessions, or durable task
   records are stored by the backend in the MVP.
2. **Local history:** the frontend stores download metadata in IndexedDB.
   History is never sent to the backend and is not synchronized across devices.
3. **Layered request flow:** routers validate and delegate; services orchestrate;
   repositories are used only where an adapter boundary is useful; integrations
   encapsulate external providers and media-source tooling.
4. **Shared result conventions:** use `GenericAppResult`, `CrudResult`,
   `ServiceResult`, `AppError`, and `ApiBaseResponse` as specified in
   `backend-conventions.md`.
5. **Explicit source support:** only explicitly supported and authorized sources
   may be processed. Do not implement a generic arbitrary-URL proxy.
6. **Bounded work:** every analysis and transfer has limits for input length,
   duration, file size, redirects, concurrency, and resource consumption.
7. **Temporary files only:** use controlled temporary directories and clean up
   promptly. Never rely on Render's local filesystem for persistence.
8. **No hidden paid dependency:** the MVP must not require a paid database,
   worker, storage service, or queue to function.
9. **Fail clearly:** if a source, format, or operation is unsupported, or a
   free-tier limit is reached, return a stable error rather than pretending
   that the operation succeeded.

## 3. Request flow and result conventions

### 3.1 Standard request flow

```text
HTTP router
  -> request schema
  -> service
  -> repository (only when an adapter boundary is needed)
  -> integration or pure utility
  -> CrudResult / GenericAppResult
  -> ServiceResult
  -> ApiBaseResponse
```

A service may call a pure utility directly when no repository or external
integration is involved:

```text
HTTP router
  -> request schema
  -> service
  -> pure validation / transformation
  -> ServiceResult
  -> ApiBaseResponse
```

### 3.2 Result wrappers by layer

Follow `backend-conventions.md`:

- `GenericAppResult[D, E]` from `app/common/app_result.py` is the shared
  success/failure wrapper for external integrations and generic operations.
- Repositories return `CrudResult[D, E]` from `app/repositories/__init__.py`.
  Repository failures can be converted to service failures with
  `to_service_error()`.
- Services return `ServiceResult[D, E]` from `app/services/__init__.py`.
  It carries the service name and HTTP status and converts to
  `ApiBaseResponse[D, E]`.
- Routers return `ApiBaseResponse[D, E]`, normally using FastAPI's
  `Response` with the service result's `to_HTTP_api_base_response()` method.
- `AppError` in `app/common/business_error.py` is a Pydantic error payload,
  not an exception class.
- Use `AppErrorType` and `Messages` from the existing common modules. Do not
  invent a parallel error hierarchy.
- Use `RepositoriesUtils.handle_unexpected_error()` for unexpected repository
  exceptions, following the existing convention.

Do not return raw provider exceptions, internal stack traces, temporary paths,
or unwrapped success/error dictionaries from routers.

## 4. Main backend folders

Preserve the existing scaffold and its folder names. The following describes
responsibilities; it is not permission to reorganize existing code.

- `app/routers/`: versioned HTTP endpoints and FastAPI dependency wiring.
- `app/schemas/`: Pydantic request and response models.
- `app/services/`: feature orchestration, source capability composition,
  validation decisions, and transfer lifecycle coordination.
- `app/common/`: shared result types, errors, constants, messages, and pure
  utilities.
- `app/integrations/`: provider-specific clients/adapters and media-source
  integrations. Sprint 3 adds the guarded YouTube options adapter here.
- `app/repositories/`: adapter wrappers around integration/data operations
  when the service needs a repository boundary. No database repository is
  required for user history in the MVP.
- `app/core/`: Pydantic settings, logging, concurrency controls, and shared
  runtime configuration.
- `app/settings/`: application lifespan, startup/shutdown setup, and CORS
  configuration, following the scaffold.
- `tests/`: focused API, service, utility, and integration protocol tests.
  Sprint 2 adds content-link validation tests; Sprint 3 adds options,
  transport-safety, and API tests under this directory.

### Current Droply scaffold and naming

The current backend contains a versioned router with `base_router.py` and
`example_router.py`, shared schemas under `app/schemas/shared/`, and the
`ServiceResult` wrapper in `app/services/__init__.py`. Sprint 2 added local
content-link validation. Sprint 3 adds a YouTube options route and a guarded
provider adapter; the validation route remains network-free.

Feature descriptions in this document define responsibilities, not filenames.
Choose any new module names from the approved Droply use case and the real
scaffold when planning implementation; do not treat names from reference
examples as existing modules or mandatory names.

## 5. MVP feature boundaries

### 5.1 Health

A lightweight health endpoint confirms that the API process is responding.
It must not perform expensive provider calls or trigger a media download.

### 5.2 Droply content-link validation and source identification

The backend accepts a user-submitted content link as untrusted input. The
initial locally recognized domains are `youtube.com`, `youtu.be`, and
`vimeo.com`. Recognition only classifies the URL host; it does not confirm
that a particular content item is available, authorized, or downloadable.
These domains are not permission to make outbound requests. Sprint 3 enables
external analysis only for YouTube through the guarded adapter described in
section 5.3. Vimeo remains local-only. Any additional provider must be reviewed
for source terms, host restrictions, redirect validation, DNS rebinding, and
resource limits before it is enabled.

Validation must:

- Enforce a documented maximum input length.
- Parse the URL structurally; do not rely on substring matching alone.
- Permit only explicitly supported schemes (normally HTTPS).
- Reject embedded credentials, malformed hosts, unsupported ports, and
  disallowed URL forms.
- Identify the hostname and match it against an explicit source/provider
  allowlist or adapter capability registry.
- Reject unsupported hosts before any outbound request.
- Never fetch arbitrary submitted URLs as a generic proxy.

The validation endpoint may inspect the submitted URL locally but must not
fetch it merely to decide whether it is syntactically valid or supported. The
options endpoint may contact its explicitly supported provider only after this
local validation succeeds.

### 5.3 Source analysis and available options

For an explicitly supported provider, a provider adapter may retrieve only
the metadata required to identify the content and its available options.
The service composes a provider-neutral response for the frontend.

Return only fields the source actually provides, for example:

- content title, if available;
- thumbnail URL, if safe and useful for display;
- duration, if available;
- supported output formats;
- available quality/resolution choices;
- estimated file size, only when the provider can provide a meaningful value.

Do not fabricate format availability, quality, duration, or file-size estimates.
Do not expose provider credentials or internal adapter details.

Sprint 3 adds `POST {API_PREFIX}/content-links/options`. It currently analyzes
YouTube links only. The integration uses yt-dlp with `download=False`; it does
not transfer media or expose provider stream URLs. Vimeo remains locally
recognized but is not enabled for external analysis.

The analysis is limited to 25 seconds, one concurrent operation per process,
30 returned formats, a one-hour maximum duration, and a 100 MB maximum
estimated format size. Metadata responses are capped at 10 MiB. Estimated
sizes may be absent and are not a transfer-time size guarantee.

### 5.4 Download and file transfer

The MVP performs bounded, temporary processing and transfers the result to the
user's browser. The backend does not archive downloaded media.

The chosen implementation must be compatible with a single Render Free web
service. Do not assume a durable background worker, Redis, persistent queue,
persistent disk, or always-on process.

The MVP uses one synchronous, bounded request/response operation per backend
process. yt-dlp runs in a short-lived subprocess, writes to a generated
temporary directory, and the API streams the completed file to the browser.
The subprocess is limited to 180 seconds and one concurrent transfer per
process. Actual output is capped at 100 MB, and the existing one-hour content
duration limit also applies. Adaptive video and audio streams are merged with
the FFmpeg executable supplied by `imageio-ffmpeg`. There is no task-status
endpoint, durable queue, progress guarantee, or resumable transfer.

Requirements:

- Enforce maximum file size, operation duration, and concurrent operations.
- Use generated temporary filenames; never trust a submitted filename or path.
- Keep temporary files in a controlled temporary directory.
- Delete temporary files on success, failure, cancellation, and shutdown where
  possible. Also tolerate abrupt process termination, since cleanup hooks
  cannot run after every platform restart.
- Set safe content headers and a sanitized download filename.
- Do not expose filesystem paths or provider URLs containing secrets.
- Return a clear error when an operation exceeds a limit or is interrupted.
- Do not claim that interrupted downloads can always resume.
- Do not store the downloaded media in IndexedDB; the browser handles the
  resulting file download.
- Validate the selected format ID against a fresh metadata analysis; never
  accept or return a provider stream URL.
- Allow provider media requests only to HTTPS YouTube hosts and scoped
  `googlevideo.com` subdomains, with public-IP validation, pinned connections,
  and redirect revalidation.

A restart, sleep/wake cycle, or instance replacement on Render Free can
interrupt a download. The UI and API must communicate this limitation.

### 5.5 User history

There is no backend history endpoint and no server-side history repository in
the MVP.

The frontend writes history metadata to IndexedDB after an operation reaches
the appropriate state. The backend must not receive or persist this history.
The history page reads IndexedDB directly through a frontend storage service.

The backend may return the metadata needed by the frontend to create a history
entry, but it must not write that entry anywhere server-side.

## 6. External integrations and repositories

### 6.1 Integrations

Each supported media source or external provider is isolated in
`app/integrations/`.

An integration is responsible for provider-specific protocol details, input
translation, response parsing, timeout handling, and mapping provider failures
into `GenericAppResult`.

Integrations must not:

- expose provider-specific exceptions to the router;
- accept arbitrary hosts as a general-purpose fetch target;
- bypass DRM, authentication controls, paywalls, or other technical
  restrictions;
- silently follow redirects to unvalidated destinations;
- log signed URLs, credentials, cookies, or sensitive query parameters.

### 6.2 Repositories

Use `app/repositories/` when a repository adapter provides a meaningful
boundary between services and integration/data access. Repository methods
return `CrudResult`.

The MVP has no persistent application database. Do not create a repository
for browser history, user accounts, download archives, or durable task state.

If an integration is simple and the existing codebase convention permits a
service to call it directly, do not add an unnecessary repository layer.
Follow the established project examples consistently.

## 7. Security and SSRF boundaries

A downloader has a different network boundary from a string-only URL analyzer:
it must contact supported providers to obtain metadata or media. This makes
strict destination control mandatory.

- Treat every submitted URL, redirect, provider response, and filename as
  untrusted.
- Use an explicit allowlist of supported provider hostnames and carefully
  scoped subdomains.
- Do not provide a generic URL-fetch endpoint.
- Revalidate every redirect destination against the provider allowlist.
- Reject localhost, loopback, private, link-local, multicast, reserved, and
  otherwise non-public IP destinations.
- Resolve and validate host addresses before outbound connections; account for
  DNS rebinding and ensure the actual connection cannot silently switch to a
  forbidden destination where the HTTP client permits connection pinning.
- Disable redirects by default; if a provider requires redirects, handle them
  manually with a strict hop limit and validation at every hop.
- Restrict outbound protocols to the minimum required (normally HTTPS).
- Set connect, read, and total timeouts.
- Limit response size and stream data rather than loading unbounded media into
  memory.
- Do not forward arbitrary user headers, cookies, authorization values, or
  proxy settings to providers.
- Never request cloud metadata endpoints or internal service addresses.
- Apply rate limits and concurrency limits to expensive endpoints.

The Sprint 3 YouTube integration keeps `youtube_options_adapter.py` as the
service-facing orchestration module. `youtube_options_models.py` defines its
bounded result types, `youtube_network.py` owns guarded outbound transport,
`youtube_metadata.py` extracts and sanitizes provider metadata, and
`youtube_options_worker.py` implements the bounded subprocess protocol.

The adapter uses HTTPS only, a fixed host allowlist (including the exact
`www.google.com` host and scoped `googlevideo.com` subdomains for format
manifests and media), redirect revalidation, public-IP validation, and a
connection pinned to the validated address. It disables environment proxies
and uses only the guarded urllib request handler. Do not broaden the allowlist
or enable another yt-dlp network handler without equivalent redirect and
destination controls.

If a provider's documented workflow cannot be implemented without weakening
these controls, do not support that provider in the MVP.

## 8. Settings, application setup, and environment

Follow the settings conventions in `backend-conventions.md`.

- `app/core/config.py` creates the shared Pydantic Settings object.
- Settings load `.env` and environment variables with the project's established
  case-sensitivity behavior.
- Required settings must be listed in `backend/.env.example` and supplied in
  local/deployment environments.
- `app/main.py` configures FastAPI metadata, logging, lifespan, CORS, and the
  versioned API router.
- CORS origins are parsed from the comma-separated `ALLOWED_ORIGINS` setting,
  following the existing convention.
- Keep accepted legacy aliases only if the current scaffold already supports
  them; do not add unrelated aliases without a reason.

Droply-specific settings may include (names are proposals and must be aligned
with the actual settings model):

- `ENV`
- `ALLOWED_ORIGINS`
- `MAX_SOURCE_URL_LENGTH`
- `MAX_DOWNLOAD_SIZE_BYTES`
- `MAX_DOWNLOAD_DURATION_SECONDS`
- `MAX_CONCURRENT_DOWNLOADS`
- provider-specific configuration only for integrations actually selected.

Do not copy unrelated settings such as Gemini or HIBP credentials from another
application into Droply unless Droply genuinely uses those providers.

`backend/.env.example` must document every required setting with safe local
placeholder values. `backend/.env` is local-only and must never be committed.

## 9. Errors and HTTP behavior

- Use the shared `AppError`, `AppErrorType`, and `Messages`.
- Request-validation failures are handled centrally in `app/main.py`, following
  the existing global handler convention.
- Do not echo submitted URLs, provider responses, or user-supplied values in
  validation errors.
- Use stable, user-safe messages and appropriate HTTP status codes.
- Provider timeouts/unavailability should become a controlled service failure,
  not a success-shaped fallback.
- Distinguish unsupported source, invalid URL, provider unavailable, file too
  large, operation timeout, concurrency limit, and interrupted transfer where
  the existing error model allows.
- Unexpected exceptions are logged safely and returned as generic errors.
- Never return a traceback, secret, internal filesystem path, or raw provider
  response to the client.

## 10. Rate limiting and resource protection

The current scaffold has process-level concurrency controls but no per-client
rate limiter. Do not trust `X-Forwarded-For` or another forwarded client address
until the proxy that supplies it has been verified and configured as trusted.
Per-client rate limiting is deferred until the client-IP source on the deployed
Render service can be verified.

Expensive analysis and download operations require:

- per-client request rate limits once a trustworthy client-IP source is
  established;
- a bounded number of simultaneous operations;
- maximum input length;
- maximum output size;
- connect/read/overall timeouts;
- bounded redirect count;
- bounded memory use and streaming where possible.

The existing concurrency controls are per process. Do not describe the API as
rate-limited by client until the deferred limiter has been implemented and
verified. Render Free is not a high-concurrency production environment.

## 11. Logging and privacy

- Do not log full submitted URLs by default; query strings may contain tokens.
- Do not log cookies, authorization headers, provider credentials, signed
  download URLs, or raw provider payloads.
- Prefer request IDs, operation type, source identifier, duration, outcome,
  and coarse size metrics.
- Never log downloaded media content.
- Do not log or persist user history.
- Do not claim that local history is backed up or synchronized.

## 12. Testing conventions

Follow the existing test layout and naming patterns in the scaffold. Keep
tests focused by layer:

- API tests for health, validation, options, and download behavior.
- Service tests for orchestration, limits, and error mapping.
- Utility tests for URL parsing, hostname matching, filename sanitization,
  and limit enforcement.
- Integration tests for provider protocol parsing, redirect policy, timeouts,
  and failure mapping. Mock external network calls in normal test runs.
- Security tests for SSRF cases, including private IPs, localhost, redirects,
  malformed URLs, user-info, unusual ports, and DNS rebinding scenarios where
  testable.

Tests must not download arbitrary real media or depend on external services
being available. Use controlled fixtures and mocked provider responses.

## 13. Deployment constraints: Vercel Hobby + Render Free

### Frontend

The frontend is deployed as a static Vite application on Vercel Hobby.
The public API base URL is configured in the frontend environment. Values
exposed through `VITE_` variables are public and must never contain secrets.

### Backend

The backend is deployed as one Render Free Web Service. The start command
must use the actual FastAPI module path discovered in the repository; do not
copy an assumed `uvicorn app.main:app` command without verifying it.

The service may sleep after inactivity and may take time to wake. Its local
filesystem is ephemeral. It can restart or be replaced, and active operations
may be interrupted.

### Explicit non-goals for the free MVP

- Persistent server filesystem.
- PostgreSQL or server-side SQLite for application data.
- Redis or a durable task queue.
- Dedicated background worker.
- Durable download task history.
- Cloud storage for completed files.
- Guaranteed uptime, resumable downloads, or high concurrency.

Any feature requiring one of these must be deferred, redesigned, or explicitly
approved as a future change to the zero-cost constraint.

## 14. Architectural decision record

| Decision | MVP choice | Reason |
|---|---|---|
| Backend framework | FastAPI | Project stack |
| Backend state | Stateless | No persistent server storage on free hosting |
| User history | Frontend IndexedDB | Local, free, no account required |
| Backend database | None | Not needed for MVP |
| File storage | Temporary only | Render Free filesystem is ephemeral |
| Deployment | Vercel Hobby + Render Free | Strict zero-cost target |
| Worker/queue | None | No paid worker or durable queue dependency |
| Media transfer | Synchronous, bounded request/response | No durable task state; interruptions are not resumable |
| FFmpeg | `imageio-ffmpeg` packaged executable | Merge adaptive audio/video streams without a system service |
| User mode | Guest | Simplifies MVP and privacy boundary |
| API responses | Shared project wrappers | Consistency with backend conventions |

## 15. Change management

Before implementing a new backend feature:

1. Inspect the actual repository and this architecture.
2. Check whether the feature fits the free-tier constraints.
3. Identify affected routers, schemas, services, integrations, repositories,
   settings, and tests.
4. Propose the smallest consistent change.
5. Wait for approval before implementation when working under the sprint plan.
6. Update this document when an approved architectural decision changes.

Do not silently add a database, persistent storage, account system, worker,
queue, or paid provider dependency.
