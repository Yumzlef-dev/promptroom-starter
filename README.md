# Promptroom Starter

**Build your own AI prompt library, with a release-based 24-hour access flow.**

Promptroom Starter is a portable, dependency-free reference implementation inspired by the Promptroom experience. It is designed for creators, educators and developers who want to organize original AI prompts and local-model guidance in a single responsive website.

The repository deliberately contains **six newly written example prompts and three illustrative model rows**. It is not a mirror of the hosted Promptroom library. The production catalog, account identifiers, hosting configuration and session keys are not included.

## Features

- Search and filter a prompt catalog by category.
- Favorites, grid/list layout and light/dark theme stored on the visitor's device.
- Editable template fields, copy-to-clipboard and Markdown prompt export.
- A conservative model-fit estimator for phone RAM, Mac unified memory, GPU VRAM or system RAM. The sample models are illustrative, not recommendations.
- Public previews and server-protected full records. A current release-post URL grants a signed session lasting exactly 24 hours.
- Optional social-profile link. No follow, like, repost, or social sign-in is required or verified.
- Built-in HTTP integration tests, no dependencies, and a standard Node.js deployment path.

## Quickstart

Requires Node.js 22 or newer.

```sh
git clone https://github.com/artemprokop916-crypto/promptroom-starter.git
cd promptroom-starter
cp .env.example .env
openssl rand -hex 32
# Paste the output into SESSION_SECRET in .env.
# Set RELEASE_URL to your own current release post.
npm run check
npm run dev
```

Open `http://127.0.0.1:8787`. Click **Get access**, then paste the exact URL configured in `.env`. The library refreshes after unlocking. No X account or external API is needed for local tests. The default illustrative URL is intentionally not an actual promotion.

### Configuration

| Variable | Required | Meaning |
|---|---|---|
| SESSION_SECRET | Yes | Random server-only key, at least 32 characters. Never put it in JavaScript or Git. |
| RELEASE_URL | Yes | Canonical current X release post URL; rotate this value when you release new content. |
| FOLLOW_URL | No | Optional X profile link (no access requirement). |
| CATALOG_FILE | No | Local path to an unpublished ES module exporting prompts and localModels. |
| HOST / PORT | No | Listen address and port; defaults to 127.0.0.1:8787. |
| NODE_ENV | No | Set production behind HTTPS to use a Secure, HttpOnly cookie. |
| APP_ORIGIN | Production | Public HTTPS origin for browser-origin checking, e.g. https://library.example.com. |

The included `.env.example` has no keys. The service fails closed when required configuration is missing.

### Use your own catalog

Copy `catalog.example.mjs` to an untracked file named `catalog.private.mjs`. Set `CATALOG_FILE=./catalog.private.mjs` and replace the example records. Each prompt has a stable id, title, category, model label, description, fields array and template string. Template placeholders use double braces around field keys. Model records have id, title, category, estimated file bytes, description and a server-only guide. Validate every claim and link before publishing real model records.

Full content stays in the server process. Public preview records are allowlisted instead of copying all properties. The HTTP server only serves explicitly named frontend files. Do not place a private catalog in a static directory or add it to Git.

### Access flow

```mermaid
flowchart LR
    A[Browser] -->|GET catalog| B[Node HTTP server]
    B -->|Redacted preview| A
    A -->|POST current release URL| C[Validate configured URL]
    C -->|Valid: signed cookie, 24h| A
    A -->|GET catalog with cookie| D[Verify HMAC and expiry]
    D -->|Valid| E[Full catalog]
    D -->|Missing or expired| F[Preview only]
    E --> A
    F --> A
```

Access is not a social identity check. A public release link can be shared, and an authorized user can copy downloaded content. This pattern is a time-limited convenience gate, not a payment system or DRM. The server validates a normalized URL against trusted configured release metadata; it never fetches visitor-supplied URLs. Changing the release URL affects future unlocks; existing valid sessions continue until their original expiry. Renewing a pass requires entering the current release URL again. Changing the secret revokes all old sessions. The browser clears displayed full content when the pass expires.

## Project map

| File | Responsibility |
|---|---|
| index.html, style.css | Responsive UI and accessible control structure |
| app.js | Search, templates, local preferences, session UI |
| catalog.example.mjs | New, fictional demo data |
| server.mjs | HTTP routes, preview filtering, configuration and security headers |
| session.mjs | Exact release URL normalization, HMAC-signed expiry and cookie policy |
| server.test.mjs | Unit and HTTP integration tests |
| ARCHITECTURE.md | Endpoint contract, trust boundaries, tests and extension points |
| DEPLOYMENT.md | Deployment, release rotation and production checklist |
| SECURITY.md | Scope, limitations and responsible private reporting |
| LICENSE / THIRD_PARTY.md | Licensing and attribution |

## Tests

```sh
npm run check
```

Tests do not access X or Hugging Face. They verify URL normalization, token tampering, expiry, preview redaction, same-origin request checks, secure cookie flags, rejection of private file requests, and renewal. Add browser and representative-device smoke tests for your own release.

## Deployment

Deploy as a Node server behind an HTTPS reverse proxy or use a platform that supports Node.js 22+. Read [DEPLOYMENT.md](DEPLOYMENT.md) before going public. This repo is intentionally hosting-provider-neutral; it does not contain production project IDs or credentials.

## License

MIT for the starter code and newly authored demonstration content. See [LICENSE](LICENSE) and [THIRD_PARTY.md](THIRD_PARTY.md). For any real model weights or third-party assets you add, follow their respective terms.
