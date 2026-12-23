# Architecture and API contract

The app is small enough to understand without a framework. The browser renders a catalog served by a Node HTTP server. The server owns access decisions; client state is only for rendering and preferences.

| Method / path | Request | Response |
|---|---|---|
| GET / | None | HTML shell |
| GET /api/session | Optional cookie | expiry timestamp, current release URL, optional follow URL |
| GET /api/catalog | Optional cookie | Metadata-only preview or full authorized catalog, plus expiry |
| POST /api/unlock | JSON: {"url":"current release URL"} | 200 with expiry and signed cookie, 403 on mismatch, 400 on malformed input |

The pass contains an expiry and random nonce authenticated with HMAC-SHA256. Server validation rejects malformed tokens, changed signatures, timestamps in the past and timestamps more than 24 hours ahead. Cookie values are HttpOnly and SameSite=Strict; HTTPS production sessions use Secure and a __Host- prefix. Responses containing catalog or session data are marked private, no-store. There is no client-side signing secret.

The public path allowlist is intentionally small. The private source file is never a static response. Browser requests render only supplied text; no visitor HTML is inserted. POST requests require JSON, bounded request data, and a matching Origin when an Origin header is present. The server does not call external URLs supplied by visitors.

### Release rotation

Change RELEASE_URL to the creator's current approved post and restart/redeploy. URL comparison accepts canonical HTTPS Twitter/X status links, normalizes author casing and strips query strings; an old author/status ID will be rejected. This starter makes release selection explicit rather than scraping a social feed. A trusted API can populate configuration if your deployment genuinely needs automated release rotation and permits it.

### Model estimator

The illustrative memory budget reserves overhead: 45% of phone memory, 60% of Mac unified memory and CPU RAM, 75% of GPU VRAM. A model file smaller than that budget is labeled estimated fit. Actual memory depends on architecture, context length, runtime and quantization. No downloads or setups are triggered by the estimator.

### Extension ideas

- A database-backed catalog with versioning and author tools.
- Accessible per-category editorial cards.
- An authenticated administrative release selector.
- Rate limiting and operational monitoring at the edge.
- A genuinely authenticated subscriber system when required. Do not infer a subscription from social intent clicks.
