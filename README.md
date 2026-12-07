# Chilies & Pepperoni

Full-stack online food ordering storefront and kitchen management portal for **Chilies & Pepperoni** (Accra, Ghana), built with **React + Vite**, **Django REST Framework**, **Neon Lakebase Postgres**, **Neon Object Storage**, and **Paystack**.

## Features

- **Customer Storefront (`/`)**
  - Featured dish showcase, live category filtering, search, and direct add-to-bag controls.
  - Persistent shopping bag with per-item kitchen preparation notes and dynamic Accra delivery zone fee calculation.
  - Live operating schedule enforcement that automatically closes online ordering outside configured delivery hours, days, or closed dates.
  - Paystack checkout (Mobile Money, Visa, Mastercard) with required policy & allergen acknowledgement.
  - Built-in Terms of Service, Privacy Policy (Ghana Data Protection Act, 2012 — Act 843), Allergen & Food Safety Notice, and Refund Policy modal.
- **Kitchen Admin Portal (`/manage-site`)**
  - Fixed-navigation dashboard with live storefront sync across tabs.
  - Product & category management (create, edit, remove, inline price updates, availability toggles, direct image URLs, and Neon Object Storage photo uploads).
  - Store ordering & delivery service toggles, operating hours/days, closed dates, and delivery zone fees.
  - Order queue management, status updates, and dispatch rider CRUD/assignment.

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite, `react-icons`, `react-toastify` (hosted on **Vercel**) |
| **Backend** | Django, Django REST Framework, Gunicorn, WhiteNoise (hosted on **Render**) |
| **Database** | Neon Lakebase Postgres (`psycopg[binary]`, `dj-database-url`) |
| **Media Storage** | Neon Object Storage (`public_read` S3-compatible bucket via `boto3`, path-style SigV4) |
| **Payments** | Paystack |

## Project Structure

```text
.
├── backend/
│   ├── api/                 # Models, serializers, views, storage.py, management commands
│   ├── backend/             # Django settings, URLs, WSGI
│   ├── build.sh             # Render build script (static, direct-DB migrate, first-run seed)
│   └── requirements.txt
├── frontend/
│   ├── src/                 # Components, pages, API service, schedule helpers
│   ├── vercel.json          # SPA rewrites & security headers
│   └── vite.config.js
├── neon.ts                  # Neon Infrastructure-as-Code (Postgres + public_read assets bucket)
├── render.yaml              # Render Web Service Blueprint
└── .env.example             # Environment variable template
```

## Local Development

### Prerequisites
- Python 3.12+
- Node.js 20+
- [Neon CLI](https://neon.com/docs/cli/install) (`npm i -g neon@latest`)

### 1. Pull Neon Environment Variables
```bash
neon login
neon deploy
```
This provisions the `assets` bucket declared in `neon.ts` and writes `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, and `AWS_*` credentials into `.env.local`.

### 2. Backend Setup
```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r backend/requirements.txt

# Run migrations over Neon's direct (unpooled) connection
USE_DIRECT_DB=1 python backend/manage.py migrate
python backend/manage.py seed_data
python backend/manage.py createsuperuser

python backend/manage.py runserver
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The storefront runs at `http://localhost:5173` (proxying `/api` to `http://127.0.0.1:8000`) and the admin portal is at `http://localhost:5173/manage-site`.

## Deployment (Render + Vercel)

### Backend on Render
1. Connect this repository to Render (uses [render.yaml](render.yaml) with Root Directory `backend`, Build Command `./build.sh`, Health Check `/api/health/`).
2. Add the environment variables listed in [.env.example](.env.example):
   - `DATABASE_URL` (Neon pooled connection string)
   - `DATABASE_URL_UNPOOLED` (Neon direct connection string for migrations)
   - `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `NEON_STORAGE_BUCKET=assets`
   - `DEBUG=False`, `SECRET_KEY`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`
   - `PAYSTACK_PUBLIC_KEY`, `PAYSTACK_SECRET_KEY` (use live keys in production)
3. Run `python manage.py createsuperuser` once via Render Shell to create your production admin login.

### Frontend on Vercel
1. Import this repository in Vercel and set **Root Directory** to `frontend`.
2. Add the environment variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com`
3. Deploy — [frontend/vercel.json](frontend/vercel.json) automatically handles SPA routing (including `/manage-site`) and security headers.
