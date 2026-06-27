# Atheel Wear Deployment Guide

## Best deployment: Render full-stack service

Deploy the project from the root folder, not from the backend folder only.

### Render settings

```text
Build Command: cd backend && npm install --omit=dev
Start Command: node backend/server.js
```

### Environment variables

```text
ADMIN_TOKEN=<strong-secret-token>
ALLOWED_ORIGIN=*
```

Do not set `FRONTEND_DIR` for the standard full-stack deployment. The backend automatically serves the frontend from `../frontend` relative to `backend/server.js`.

## Local run

```bash
npm start
```

Open:

```text
http://localhost:4000
http://localhost:4000/admin.html
```

## Admin login

Use the value of `ADMIN_TOKEN`. The default local token is:

```text
atheel-admin-2026
```

Change it before public deployment.
