# Squiggly — Social Commerce OS

Merchant posts product on Instagram → puts buy link in bio/comment → customer clicks → 3-tap checkout → order in merchant dashboard.

## Architecture

```
squiggly-app/
├── apps/
│   ├── api/          Fastify + TypeScript REST API (port 3001)
│   └── web/          Next.js 16 dashboard + storefront (port 3000)
├── packages/
│   └── db/           Prisma schema + migrations (PostgreSQL)
└── docker-compose.yml PostgreSQL + Redis
```

## Quick Start

### Prerequisites
- Node.js 18+
- Docker Desktop (for PostgreSQL + Redis)

### 1. Start infrastructure
```bash
docker compose up -d
```

### 2. Start API
```bash
cd apps/api
cp .env.example .env   # or edit .env directly
npm run dev
# API running at http://localhost:3001
```

### 3. Start dashboard
```bash
cd apps/web
cp .env.local.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:3001
npm run dev
# Dashboard at http://localhost:3000
```

## Environment Variables

### apps/api/.env
| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret for signing JWT tokens |
| `PORT` | API port (default: 3001) |
| `CASHFREE_APP_ID` | Cashfree payment gateway App ID |
| `CASHFREE_SECRET_KEY` | Cashfree secret key |
| `CASHFREE_ENV` | `TEST` or `PROD` |
| `OTP_EXPIRY_MINUTES` | OTP validity duration (default: 10) |
| `PLATFORM_FEE_PERCENTAGE` | Platform fee % (default: 2) |

### apps/web/.env.local
| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | API base URL |
| `NEXT_PUBLIC_APP_NAME` | App name displayed in UI |
| `NEXT_PUBLIC_APP_URL` | Frontend URL |

## API Documentation

Base URL: `http://localhost:3001/api/v1`

All authenticated endpoints require `Authorization: Bearer <token>` header.

### Response Format
```json
// Success
{ "code": 0, "message": "success", "data": {} }

// List
{ "code": 0, "message": "success", "data": [], "page_context": { "page": 1, "per_page": 25, "has_more_page": false, "total": 100 } }

// Error
{ "code": 1001, "message": "Validation failed", "errors": [] }
```

### Key Modules
| Module | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Products | `GET/POST /products`, `GET/PUT/DELETE /products/:id` |
| Orders | `GET/POST /orders`, `PUT /orders/:id/status` |
| Customers | `POST /customers/send-otp`, `POST /customers/verify-otp` |
| Links | `GET/POST /links`, `GET /links/:id/analytics` |
| Inventory | `POST /inventory/adjust`, `GET /inventory/low-stock` |
| Taxes | `GET /taxes/hsn/:code`, `POST /taxes/calculate` |
| Discounts | `POST /discounts/validate` |
| Storefront | `GET /storefront/:slug` (public), `POST /storefront/:slug/checkout` |
| Analytics | `GET /analytics/overview`, `GET /analytics/revenue` |

## Dashboard Features

- **Inbox** — WhatsApp + Instagram unified inbox
- **Orders** — Full order lifecycle management
- **Products** — HSN/SAC codes, GST rates, inventory tracking
- **POS** — Tablet-friendly point-of-sale
- **Books** — Invoices, expenses, P&L (India GST ready)
- **Links** — Buy links with QR codes, analytics
- **Automation** — Trigger-action rules for WhatsApp/Instagram
- **Broadcasts** — Campaign management
- **Analytics** — Revenue, conversion funnel, channel attribution

## Storefront

Public URL: `http://localhost:3000/s/:shortCode`

Mobile-first checkout with OTP phone verification and address collection.

## Tech Stack

- **Backend**: Fastify 4, TypeScript, Prisma 5, PostgreSQL
- **Frontend**: Next.js 16, Tailwind CSS, shadcn/ui, Recharts, Zustand, React Query
- **Auth**: JWT (merchant), OTP phone (storefront customers)
- **Payments**: Cashfree (UPI, cards, netbanking)
- **Infra**: Docker (PostgreSQL 15, Redis 7)
