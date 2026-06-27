# Atheel Wear — Full Stack Clothing Store

A production-ready starter e-commerce project for **Atheel Wear**, a clothing brand selling hoodies, t-shirts, shirts, custom printing, and general tailoring services.

The project is intentionally simple to deploy: the Node.js backend can serve both the API and the static storefront from one hosting service.

## Structure

```text
atheel-wear-fullstack/
├── frontend/          # Static storefront + admin dashboard
├── backend/           # Dependency-free Node.js REST API
├── docs/              # Deployment and market review notes
├── package.json       # Root scripts for one-service deployment
└── render.yaml        # Render blueprint for full-stack deployment
```

## Main features

### Storefront

- Responsive homepage.
- Product catalogue with search, category, gender, sale-only, and sorting filters.
- Product details modal with size, color, quantity, fabric/care, and custom notes.
- Cart drawer with subtotal, shipping, and total.
- Checkout form with Cash on Delivery flow.
- Custom printing and tailoring request form.
- Newsletter capture.
- WhatsApp contact button.
- Delivery, return, and support policy section.
- Local fallback mode when no backend is connected.

### Admin Dashboard

- Token-protected dashboard.
- Summary cards: products, orders, quote requests, revenue.
- Orders table and status management.
- Product table with delete action.
- Custom quote request table.
- Add product form.

### Backend API

- `GET /api/health`
- `GET /api/products`
- `GET /api/products/:slug`
- `POST /api/orders`
- `GET /api/track?id=&phone=`
- `POST /api/quotes`
- `POST /api/newsletter`
- `GET /api/admin/summary`
- `GET /api/admin/orders`
- `PUT /api/admin/orders/:id`
- `GET /api/admin/quotes`
- `PUT /api/admin/quotes/:id`
- `POST /api/admin/products`
- `PUT /api/admin/products/:id`
- `DELETE /api/admin/products/:id`

## Run locally

From the project root:

```bash
npm start
```

Then open:

```text
http://localhost:4000
```

Admin page:

```text
http://localhost:4000/admin.html
```

Default local admin token:

```text
atheel-admin-2026
```

For production, set a stronger `ADMIN_TOKEN` environment variable.

## Test

From the project root:

```bash
npm test
```

The smoke test checks:

- Static storefront serving.
- API health.
- Products API.
- Admin product creation.
- Checkout/order creation.
- Order tracking.
- Quote request creation.
- Newsletter API.
- Admin order reading.
- Order status update.

## Deployment options

### Recommended: one full-stack service on Render

Use the root `render.yaml`, or create a web service manually:

```text
Build Command: cd backend && npm install --omit=dev
Start Command: node backend/server.js
```

Environment variables:

```text
ADMIN_TOKEN=use-a-strong-secret-token
ALLOWED_ORIGIN=*
```

Do not set `FRONTEND_DIR` when deploying the full project from the root folder; the backend resolves it automatically.

This serves both:

```text
/                 Storefront
/admin.html       Admin dashboard
/api/...          Backend API
```

### Optional: frontend-only demo on Netlify

Upload the `frontend` folder to Netlify Drop. In that mode, orders/products use browser `localStorage` unless a backend URL is added in:

```text
frontend/assets/js/config.js
```

For split hosting, change:

```js
API_BASE: 'same-origin'
```

To:

```js
API_BASE: 'https://YOUR-RENDER-BACKEND.onrender.com'
```

## Files to customize before real launch

- `frontend/assets/js/config.js`
  - Change `WHATSAPP_NUMBER`.
  - Keep `API_BASE: 'same-origin'` for one-service deployment.
- `backend/.env.example`
  - Use as a template for production variables.
- Product images and descriptions.
- Return/shipping policy text.

## Notes

- Current database is JSON-file based. It is suitable for MVP and testing.
- For high traffic or real long-term production, migrate to PostgreSQL or MongoDB.
- Current payment flow is Cash on Delivery. Online payment can be added later through a payment provider.
