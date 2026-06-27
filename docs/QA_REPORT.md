# Atheel Wear – Final QA Report

Date: 2026-06-27

## Scope

This QA pass was run against a clean extraction of the final ZIP package.

## Fix applied during final QA

- Fixed `FRONTEND_DIR` handling so relative paths are resolved safely with `path.resolve()`.
- Removed the incorrect Render `FRONTEND_DIR=../frontend` override from the root `render.yaml`.
- Removed the secondary backend-only Render file to reduce deployment confusion.
- Hardened static file path traversal protection using `path.relative()`.

## Automated test

Command:

```bash
npm test
```

Result:

```text
Smoke tests passed
```

## Manual endpoint checks

| Area | Result |
|---|---|
| Health endpoint `/api/health` | Passed |
| Storefront `/` | Passed |
| Admin page `/admin.html` | Passed |
| CSS asset loading | Passed |
| Storefront JS loading | Passed |
| Admin JS loading | Passed |
| Products API | Passed |
| Product detail API | Passed |
| Order creation | Passed |
| Order tracking | Passed |
| Admin summary | Passed |
| Admin order listing | Passed |
| Order status update | Passed |
| Quote request creation | Passed |
| Newsletter signup | Passed |
| SPA/static fallback | Passed |
| JavaScript syntax checks | Passed |
| Internal static references | Passed |

## Final status

The package is ready for local testing and Render deployment from the root folder.

Recommended Render setup:

```text
Build Command: cd backend && npm install --omit=dev
Start Command: node backend/server.js
```

Required environment variables:

```text
ADMIN_TOKEN=<strong-secret-token>
ALLOWED_ORIGIN=*
```

Do not set `FRONTEND_DIR` when deploying the full project from the root folder.
