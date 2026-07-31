# P11HB-02 — Invoice Processing AI

> **AI Automation Engineer Portfolio** | Business Process Automation

An end-to-end dual accounting automation system that processes both **Accounts Payable (AP)** and **Accounts Receivable (AR)** invoices, with executive dashboards, cash flow analysis, and an AI chat assistant scoped to global or invoice-level context.

---

## Live Demo

🌐 **[Live App](https://p11-hb-02-invoice-processing-ai.vercel.app)** — try it now
📹 **Demo Video** — coming soon

> **Note:** The AI chat assistant (CHAT-G / CHAT-R) runs on a local LLM (Ollama) in development. It's not available in this public demo since it requires more resources than free-tier hosting provides — the chat will show an explanatory message instead of an error. The demo video will show the full chat experience running locally.

---

## What It Does

1. Drop a supplier or customer invoice (text) into a watched folder
2. n8n automation extracts and validates it with a local LLM (Ollama + Granite 4.1:3b), routing it to the correct branch (Supplier → AP / Customer → AR)
3. PostgreSQL persists the data across 10 relational tables (invoices, line items, validations, payments, suppliers, customers)
4. A FastAPI REST API serves AP, AR, combined, and payment endpoints
5. A React dashboard visualizes a combined AP+AR executive view, a smart invoice detail view (auto-detects AP/AR), and a Cash Flow Analysis dashboard
6. A dual AI chat assistant answers questions — globally (all AP+AR data) or scoped to a specific invoice

---

## Architecture

Invoice Files (text)
→ n8n (Event-driven automation + Idempotent ETL, dual AP/AR routing)
→ Ollama / Granite 4.1:3b (Local LLM — Prompt Engineering + keyword fallback rules)
→ PostgreSQL (Structured persistence — 10 tables)
→ FastAPI (RESTful API — AP, AR, combined, payments, AI chat)
→ React + Tailwind (3 dashboards + floating AI chat widget)

---

## Tech Stack

| Layer       | Technology                             |
| ----------- | -------------------------------------- |
| Automation  | n8n (Docker)                           |
| Database    | PostgreSQL                             |
| Backend     | FastAPI + Uvicorn                      |
| Frontend    | React + Vite + Tailwind CSS + Recharts |
| Local AI    | Ollama + Granite 4.1:3b                |
| HTTP Client | Axios                                  |
| Routing     | react-router-dom                       |

---

## Key Features

- **Dual AP + AR Pipeline** — single n8n workflow routes supplier and customer invoices through shared validation logic, diverging only where the data model requires it
- **Idempotent ETL** — `processed_files` tracking table guarantees the workflow can be re-run without duplicating records
- **AI-Assisted Validation** — LLM extraction with a deterministic keyword fallback rule (e.g. "arriendo", "licencia/software", "papelería") that overrides ambiguous categorization
- **Combined Executive Dashboard** — 10 KPI cards (5 supplier / 5 customer, themed rows), Net Cash Flow shown as a standalone indicator, 4 donut charts, monthly trend area chart, radar comparison AP vs AR, top-entities bar chart
- **Smart Invoice Detail View** — a single component auto-detects whether an invoice is AP or AR and renders the correct fields, customer behavior scoring, and payment history
- **Customer Behavior Scoring** — a 0-100 score (EXCELENTE / NORMAL / MAL PAGADOR) derived from real payment history, with a visual progress bar showing the exact percentage
- **Cash Flow Analysis Dashboard** — 30-day AP/AR projection, combined bar+line chart by month, month-over-month growth table
- **Dual AI Chat Assistant (CHAT-G / CHAT-R)** — global assistant on the main dashboard, invoice-scoped assistant on each invoice detail page; pre-calculated financial aggregates in SQL prevent LLM arithmetic hallucination
- **Business Rule Enforcement** — discount offers are automatically disabled for customers flagged as poor payers

---

## Dashboard Navigation

/ General Dashboard
│ ├── Filter: All / Suppliers / Customers
│ ├── Net Cash Flow indicator (next to filters)
│ ├── 10 KPI Cards (5 Suppliers / 5 Customers, themed rows)
│ ├── Monthly Trend (Area chart, AP vs AR)
│ ├── Radar Comparison (AP vs AR, normalized)
│ ├── Top Entities Bar Chart (Suppliers + Customers combined)
│ ├── 4 Donut Charts (by Status / by Category, AP + AR)
│ ├── Supplier Invoices Table (paginated, numbered)
│ ├── Customer Invoices Table (paginated, numbered)
│ └── AI Global Chat (floating widget)
│
/invoice/:id (AP) or /sales-invoice/:id (AR) Invoice Detail
│ ├── Auto-detects AP or AR from route
│ ├── Entity ficha (Supplier or Customer info)
│ ├── Customer Behavior & Management section (AR only)
│ │ ├── Purchase count / On-time payment % / Historical amount
│ │ ├── Behavior score bar (visual %, 0-100)
│ │ ├── Purchase history table
│ │ └── Reminder / discount offer actions
│ ├── Line Items table
│ ├── AI Validations
│ ├── Payment history
│ └── AI Chat scoped to this invoice (floating widget)
│
/cashflow Cash Flow Analysis
│ ├── Payable / Receivable (next 30 days) KPIs
│ ├── Net Projected Cash Flow
│ ├── Combined bar + line chart by month
│ └── Month-over-month growth table

---

## Local Setup

### Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL 15+
- Docker Desktop
- Ollama with `granite4.1:3b`

### 1. Clone the repository

git clone https://github.com/alexhruizdev/P11HB-02-Invoice-Processing-AI.git
cd P11HB-02-Invoice-Processing-AI

### 2. Database setup

psql -U postgres -c "CREATE DATABASE p11hb_02;"

### 3. Backend

cd backend
python -m venv .venv

Windows:

.venv\Scripts\activate
pip install fastapi uvicorn psycopg2-binary python-dotenv requests
uvicorn app:app --reload

### 4. Frontend

cd frontend
npm install
npm run dev

### 5. Ollama

ollama pull granite4.1:3b
ollama serve

### 6. n8n (Docker)

docker compose up -d

Open http://localhost:5678
Import workflow from n8n/workflows/ folder

### 7. Load sample data

Drop sample invoice files into the watched folder and trigger the n8n workflow manually — invoices are automatically routed to the Supplier (AP) or Customer (AR) branch.

---

## API Reference

| Method | Endpoint                  | Description                                                                   |
| ------ | ------------------------- | ----------------------------------------------------------------------------- |
| GET    | `/combined-dashboard`     | Combined AP+AR KPIs and net cash flow                                         |
| GET    | `/dashboard/charts`       | AP chart data (status, category, trend, top suppliers)                        |
| GET    | `/sales-dashboard/charts` | AR chart data (status, category, trend, top customers)                        |
| GET    | `/invoices`               | Paginated supplier invoices, filterable                                       |
| GET    | `/invoice/{id}`           | Supplier invoice detail (lines, validations, payments)                        |
| GET    | `/sales-invoices`         | Paginated customer invoices, filterable                                       |
| GET    | `/sales-invoice/{id}`     | Customer invoice detail (lines, validations, payments)                        |
| GET    | `/supplier/{id}`          | Supplier detail with invoice history                                          |
| GET    | `/customer/{id}`          | Customer detail with purchase + payment history                               |
| POST   | `/chat`                   | AI chat — `{"question": "...", "invoice_id": null, "sales_invoice_id": null}` |

---

## Project Structure

P11HB-02/
├── backend/
│ ├── app.py
│ ├── database.py
│ ├── routes.py ← AP/AR/combined dashboard endpoints
│ ├── ai_routes.py ← /chat endpoint (3 modes: AP / AR / global)
│ └── services/
│ ├── ai_service.py ← Ollama integration, dual context, anti-hallucination prompts
│ └── sql_service.py ← All database queries (AP, AR, combined)
├── frontend/
│ └── src/
│ ├── pages/
│ │ ├── Dashboard.jsx ← Combined AP+AR executive dashboard
│ │ ├── InvoiceDashboard.jsx ← Smart AP/AR invoice detail
│ │ └── CashflowDashboard.jsx
│ ├── components/
│ │ ├── Sidebar.jsx
│ │ └── ChatWidget.jsx ← Floating AI assistant (CHAT-G / CHAT-R)
│ └── services/
│ └── api.js
├── n8n/workflows/
└── README.md

---

## Key Engineering Decisions

| Decision                                   | Rationale                                                                                              |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Single n8n workflow, dual routing          | One `Route by Tipo` switch avoids duplicating ETL logic across two separate workflows                  |
| Pre-calculated financial aggregates in SQL | Small local LLMs are unreliable at arithmetic — the backend computes totals, the LLM only reports them |
| Business rules enforced in the backend     | Discount eligibility is computed server-side from real payment history, never inferred client-side     |
| Auto-detecting invoice component           | One `InvoiceDashboard.jsx` component serves both AP and AR, reducing duplicated UI logic               |
| Low temperature (0.1) for global chat      | Reduces creative rephrasing of financial figures, prioritizing literal accuracy over fluency           |

---

## Known Limitations

- Payment status (`estado`) on some AP invoices is manually seeded and does not yet derive from real payment records — unlike AR, which is fully payment-driven
- "Next 30 days" cash flow KPIs currently consider only `PENDIENTE` status, not `APROBADA`
- Customer behavior scoring logic lives in the frontend; a candidate for migration to the backend if reused elsewhere
- "Send reminder" and "Send discount offer" buttons are UI-only — no notification or offer persistence yet
- Local LLM inference (Ollama) is not available on free-tier cloud hosting; the public demo degrades gracefully with an explanatory message

---

## Roadmap — v2.0

- [ ] Persist reminder and discount-offer actions
- [ ] Migrate customer behavior scoring to the backend
- [ ] Cloud deploy: Vercel (frontend) + Render (backend) + Neon (PostgreSQL)
- [ ] JWT Authentication + roles
- [ ] Multi-tenant architecture
- [ ] CI/CD with GitHub Actions
- [ ] Chat history persistence

---

## Author

**Alex H. Ruiz** — AI Automation Engineer
Specialization: Business Process Automation & Higher Education AI

---

_Part of the **Proyecto 11HB** portfolio — AI Business Process Automation line._
_Previous project: [P11HB-01 — AI Meeting Intelligence Platform](https://github.com/alexhruizdev/P11HB-01-AI-Meeting-Intelligence-Platform)_
