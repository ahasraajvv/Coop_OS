# 🧠 CoopOS — Master Project Memory & Architecture Knowledge Base
> **Target Audience:** AI Models, Autonomous Coding Agents, and Lead Developers.  
> **Purpose:** Comprehensive, single-source-of-truth reference for the entire CoopOS codebase. Reading this file provides complete end-to-end understanding of backend APIs, database models, frontend state, business formulas, design system tokens, replication pipelines, and security guardrails without needing exploratory searches.

---

## 1. Executive Project Summary
- **Project Name:** CoopOS (Commercial Poultry Farm ERP & CRM Workstation)
- **Primary Domain:** Enterprise Resource Planning and Customer Relationship Management tailored for commercial broiler, layer, and country chicken (*பெருவிடை நாட்டுக்கோழி*) farming.
- **Repository Root:** `c:\Users\ahasr\Coop_OS`
- **Live Production URL:** `https://Ahas.pythonanywhere.com/`
- **Target Form Factor:** Full-screen laptop/desktop workstation optimized for 13"-16" laptop screens and desktop monitors.
- **Language / Localization:** Instant runtime bilingual toggle between English (`en`) and Tamil (`ta`, தமிழ்), persisted in `localStorage('coopOS_lang')`.

---

## 2. 🔴 CRITICAL DATABASE LOCKDOWN PROTOCOL & SECURITY SAFEGUARDS
- **Zero-Tolerance Rule:** **NEVER** run database migrations (`manage.py migrate`, `makemigrations`), drop tables, delete records outside UI workflows, reset databases, or alter database schemas.
- **Applies To:** BOTH Local SQLite (`db.sqlite3`) AND Remote Neon Cloud PostgreSQL.
- **Mandatory Authorization Code:** Any database schema alteration or migration strictly requires the user to explicitly provide the secret authorization code in their prompt:
  ```text
  redmigratedb006
  ```
- **Zero Exceptions:** Without this exact secret code provided directly by the user in the prompt, all database alteration commands are **STRICTLY FORBIDDEN**.

---

## 3. Technology Stack & Runtime Architecture

| Layer | Technologies Used | Key Packages / Notes |
|---|---|---|
| **Frontend Framework** | React 19, Vite 8, React DOM 19 | Pure Single Page Application (SPA) located in `frontend/` |
| **Styling & Icons** | Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React | Linear/Vercel-inspired dark obsidian theme (`#090a0f`, `#10141f`) |
| **Charts & Visuals** | Recharts 2.x | Responsive container, ComposedChart, BarChart, PieChart |
| **Backend Framework** | Django 6.1 (Python 3.12+) | Django REST Framework (DRF), `rest_framework.authtoken` |
| **Databases** | Dual-Database Architecture | **Default:** Neon Cloud PostgreSQL (or local SQLite if offline). **Replica:** `db.sqlite3` |
| **Data Replication** | 3-Level Data Sync Engine | Cloud DB ➔ Local SQLite replica ➔ Compressed Git Vault (`data_vault/`) |
| **Serving Mechanism** | Django Static Serving | Vite builds directly to `farm/static/farm/dist/`. Django serves built SPA via `index.html`. |
| **Local Proxy (Dev)** | Vite Proxy on port 5173 | Proxies `/api` requests to `http://127.0.0.1:8000` |
| **Windows Scripts** | Batch & VBScript | `start_coopos.bat`, `stop_coopos.bat`, `open_coopos.vbs` |

---

## 4. Repository Directory Layout

```text
Coop_OS/
├── AGENTS.md                  # Security protocols & database lockdown rules
├── PROJECT_MEMORY.md          # THIS FILE — complete AI knowledge base
├── README.md                  # General project overview & setup guide
├── manage.py                  # Django administrative CLI
├── requirements.txt           # Python dependencies
├── db.sqlite3                 # Local SQLite database (and replica target)
├── start_coopos.bat           # 1-click startup script (background server + browser launch)
├── stop_coopos.bat            # 1-click shutdown script (kills port 8000 processes)
├── open_coopos.vbs            # Silent VBScript launcher (no console window)
│
├── config/                    # Django core project configuration
│   ├── settings.py            # DB config (Neon PostgreSQL / SQLite), DRF auth, static, media
│   ├── urls.py                # Root router: /api/, /admin/, /login/, /api/login/, /api/logout/
│   ├── wsgi.py / asgi.py      # WSGI / ASGI entry points
│
├── data_vault/                # Level 3 immutable compressed disaster backup vault
│   ├── coopos_backup_latest.json.gz   # Gzip-compressed master JSON snapshot
│   └── manifest.json          # SHA-256 checksum, sync timestamp, record count breakdown
│
├── farm/                      # Django ERP Core Application
│   ├── models.py              # 7 Core Business Models
│   ├── views.py               # ViewSets, P&L actions, mortality, vaccinations, sync endpoint
│   ├── serializers.py         # DRF Serializers with inventory limit validators
│   ├── urls.py                # REST API routers & sync endpoint definition
│   ├── sync_service.py        # 3-Level Data Sync Engine implementation
│   ├── management/commands/   # Custom management CLI commands:
│   │   ├── backup_3levels.py  # Runs Neon -> SQLite -> data_vault sync CLI
│   │   ├── backup_business_data.py # Legacy backup tool
│   │   └── restore_business_data.py # Safe atomic restore from .json.gz / .json
│   ├── templates/farm/        # index.html (serves built React SPA) and login.html
│   └── static/farm/dist/      # Vite production build destination (assets/index.js, assets/index.css)
│
└── frontend/                  # React 19 Frontend Workstation
    ├── package.json           # Dependencies: react, recharts, lucide-react, @tailwindcss/vite
    ├── vite.config.js         # Build target configured to ../farm/static/farm/dist/
    ├── src/
    │   ├── main.jsx           # React root mounting ErrorBoundary and App
    │   ├── App.jsx            # Master state container, loadAllData, hash router, modals
    │   ├── App.css            # Global badge tokens (.badge-emerald, etc.) & micro-animations
    │   ├── index.css          # Tailwind imports, custom dark scrollbar, invoice print styles
    │   ├── api.js             # Fetch client, Token auth headers, error parsing, all REST calls
    │   ├── utils.js           # Currency (₹), numbers, dates, CSV export, bilingual dictionary
    │   └── components/
    │       ├── TopNavbar.jsx           # Command ribbon, ⌘K search, flock selector, quick actions
    │       ├── DashboardView.jsx       # 4 KPI cards, financial timeline, unit economics, recent sales
    │       ├── BatchesView.jsx         # Flock cards, batch detail audit drawer, P&L breakdown
    │       ├── CustomersView.jsx       # Buyer CRM directory, categories, order drawer, WhatsApp
    │       ├── SalesView.jsx           # Multi-parameter live weighment, dispatch ledger, analytics
    │       ├── ExpensesView.jsx        # Multi-batch scope, category board, matrix table, receipt modal
    │       ├── MortalityView.jsx       # Survivability index, diagnosed causes chart, incident table
    │       ├── VaccinationBoard.jsx    # 10-milestone protocol board, auto-provision, SOP reference
    │       ├── ReportsView.jsx         # P&L statement reconciliation, CSV data export center
    │       ├── ReinvestmentView.jsx    # 4 financial pillars, per-sale ROI ledger, next flock plan
    │       ├── BatchCalculatorView.jsx # Unit economics break-even calculator, live target pricer
    │       ├── Modals.jsx              # All 5 add/edit modals (Batch, Sale, Expense, Customer, Mortality)
    │       ├── InvoiceModal.jsx        # Thermal print layout (#printable-invoice) & PDF export
    │       ├── LoginView.jsx           # Enterprise workstation sign-in screen
    │       ├── Toast.jsx               # Floating glass notification pills
    │       ├── ErrorBoundary.jsx       # Catches render errors safely without losing state
    │       └── Sidebar.jsx             # Legacy component preserved for fallback compatibility
```

---

## 5. Backend Database Architecture (7 Core Models)

### Model 1: `Batch` (Table: `farm_batch`)
Represents an individual poultry flock batch from chick arrival to complete dispatch.
- `batch_no`: `PositiveIntegerField(primary_key=True)` — User-assigned or auto-incremented flock number (e.g. 1, 2, 3).
- `date`: `DateField` — Flock chick arrival date.
- `buying_price`: `DecimalField(max_digits=10, decimal_places=2)` — Total chick acquisition outlay (₹).
- `no_of_chicks`: `IntegerField` — Initial chick count placed in the shed.

### Model 2: `BatchExpense` (Table: `farm_batchexpense`)
Operational outlays tied directly to a specific flock.
- `batch`: `ForeignKey(Batch, on_delete=models.CASCADE)`
- `date`: `DateField` — Transaction date.
- `expense_type`: `CharField(max_length=100)` — Preset or custom name (e.g., `Starter Feed`, `Vaccines`, `Bedding`).
- `amount`: `DecimalField(max_digits=10, decimal_places=2)` (₹).
- `notes`: `TextField(blank=True, default='')`.
- `bill_image`: `FileField(upload_to='bills/%Y/%m/', blank=True, null=True)` — Uploaded receipt image/PDF.

### Model 3: `InfraExpense` (Table: `farm_infraexpense`)
Farm-wide capital, overhead, and maintenance costs not bound to one single flock.
- `date`: `DateField`.
- `expense_type`: `CharField(max_length=100)` — (e.g., `Electricity / EB`, `Shed Repair`, `Motor Pump`).
- `amount`: `DecimalField(max_digits=10, decimal_places=2)` (₹).
- `notes`: `TextField(blank=True, default='')`.
- `bill_image`: `FileField(upload_to='bills/infra/%Y/%m/', blank=True, null=True)`.

### Model 4: `MortalityRate` (Table: `farm_mortalityrate`)
Flock bird loss logging for biosecurity audits.
- `batch`: `ForeignKey(Batch, on_delete=models.CASCADE)`.
- `date`: `DateTimeField` — Timestamp of death incident.
- `no_of_deaths`: `IntegerField` — Dead bird count (validated: cannot exceed remaining live flock).
- `reason_of_death`: `CharField(max_length=255)` — (e.g., `Severe Heatwave / Dehydration`, `Transport stress`).

### Model 5: `CustomerDetail` (Table: `farm_customerdetail`)
Commercial buyer and CRM directory account.
- `customer_id`: `IntegerField(primary_key=True)` — Auto-incrementing customer identifier.
- `customer_name`: `CharField(max_length=100)`.
- `contact_number`: `CharField(max_length=15)`.
- `email`: `EmailField(blank=True, default='')`.
- `address`: `TextField(blank=True, default='')`.
- `category`: `CharField(max_length=50, default='individual')` — Choices:
  - `restaurant` (Restaurant Owner / Mess / Hotel)
  - `butcher` (Butcher Shop / Chicken Stall)
  - `individual` (Individual Person / Farm Gate Direct)
  - `market` (Sold at Market / Shandy / Mandi)
  - `business` (Commercial Farm / Resort / Kitchen)
- `sub_category`: `CharField(max_length=100, blank=True, default='')`.

### Model 6: `BatchSale` (Table: `farm_batchsale`)
Commercial sales and dispatch orders ledger.
- `batch`: `ForeignKey(Batch, on_delete=models.CASCADE)`.
- `customer`: `ForeignKey(CustomerDetail, on_delete=models.CASCADE, null=True, blank=True)`.
- `date`: `DateField`.
- `sale_type`: `CharField(max_length=20, default='meat')` — Choices:
  - `meat` — Meat purpose (priced per Kg: `price_per_kg * kg`).
  - `breeding` — Breeding stock / live bird purpose (priced per bird: `price_per_bird * totalBirds`).
- `payment_method`: `CharField(max_length=20, default='cash')` — Choices: `cash`, `gpay` (UPI).
- `no_of_hens`: `IntegerField`.
- `no_of_roosters`: `IntegerField`.
- `kg`: `DecimalField(max_digits=10, decimal_places=3, null=True, blank=True)` — Total live biomass in Kg.
- `price_per_kg`: `DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)` (₹/kg).
- `price_per_bird`: `DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)` (₹/bird).
- `amount`: `DecimalField(max_digits=10, decimal_places=2)` — Total realized revenue (₹).

### Model 7: `VaccinationRecord` (Table: `farm_vaccinationrecord`)
Flock biosecurity and immunization scheduler.
- `batch`: `ForeignKey(Batch, on_delete=models.CASCADE)`.
- `day`: `IntegerField` — Age milestone in days (e.g., 1, 7, 10, 14, 21, 28, 35, 45, 55, 57).
- `vaccine_name`: `CharField(max_length=150)` — (e.g., `Ranikhet Lasota`, `IBD Gumboro`).
- `disease`: `CharField(max_length=150)` — Disease prevented.
- `dosage`: `CharField(max_length=150)`.
- `route`: `CharField(max_length=100, default='Drinking Water')`.
- `scheduled_date`: `DateField` — Target calendar date (`batch.date + day`).
- `is_completed`: `BooleanField(default=False)`.
- `administered_date`: `DateField(null=True, blank=True)`.
- `notes`: `TextField(blank=True, default='')`.

---

## 6. REST API Endpoints Specification

Base URL: `/api/` (All endpoints except `/api/login/` require `Authorization: Token <token>`)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/login/` | Authenticates username/password; returns `{ "token": "<hash>" }` |
| `POST` | `/api/logout/` | Revokes and deletes the current user's auth token |
| `GET` / `POST` | `/api/batches/` | List all batches / Create new batch |
| `GET` / `PATCH` / `DELETE` | `/api/batches/{id}/` | Retrieve, update, or delete a batch |
| `GET` | `/api/batches/{id}/BatchRevenue/` | Returns `{ batch_no, total_revenue, meat_revenue, breeding_revenue }` |
| `GET` | `/api/batches/{id}/BatchExpense/` | Returns `{ batch_no, total_expenses }` |
| `GET` | `/api/batches/{id}/Mortality_Rate/` | Returns `{ mortality_rate, no_of_deaths, total_sold, total_kg, Remaining_chicks }` |
| `GET` | `/api/batches/{id}/ProfitORLose/` | Returns `{ revenue, buying_price, feed_expense, total_expenses, profit_or_loss, status }` |
| `GET` | `/api/batches/{id}/WeeklySales/` | Returns `{ batch_no, weekly_sales: [{ week, sales_count, total_amount }] }` |
| `GET` | `/api/batches/{id}/vaccinations/` | Auto-provisions and returns the standard 10-milestone protocol |
| `GET` / `POST` | `/api/vaccinations/` | List or create vaccination records |
| `POST` | `/api/vaccinations/{id}/toggle/` | Toggles completed status and updates `administered_date` |
| `GET` / `POST` | `/api/batch-sales/` | List (with nested customer/batch) or create dispatch record |
| `GET` / `PATCH` / `DELETE` | `/api/batch-sales/{id}/` | Retrieve, update, or delete sale |
| `GET` / `POST` | `/api/batch-expenses/` | List or create direct flock expense (supports multipart/form-data) |
| `GET` / `PATCH` / `DELETE` | `/api/batch-expenses/{id}/` | Retrieve, update, or delete flock expense |
| `GET` / `POST` | `/api/infra-expenses/` | List or create farm infrastructure overhead expense |
| `GET` / `PATCH` / `DELETE` | `/api/infra-expenses/{id}/` | Retrieve, update, or delete infra expense |
| `GET` / `POST` | `/api/mortality-rates/` | List or log mortality incident (validates against remaining flock) |
| `GET` / `PATCH` / `DELETE` | `/api/mortality-rates/{id}/` | Retrieve, update, or delete mortality incident |
| `GET` / `POST` | `/api/customer-details/` | List (supports `?category=&sub_category=`) or create customer |
| `GET` / `PATCH` / `DELETE` | `/api/customer-details/{id}/` | Retrieve, update, or delete customer account |
| `GET` / `POST` | `/api/sync/` | GET sync status/manifest; POST triggers 3-level data replication |

---

## 7. 3-Level Data Synchronization Engine

Located in [farm/sync_service.py](file:///c:/Users/ahasr/Coop_OS/farm/sync_service.py):
1. **Level 1 (Production Cloud DB):** Primary live database on Neon Cloud PostgreSQL (configured via `DATABASE_URL`).
2. **Level 2 (Local Laptop Replica):** In `settings.py`, `DATABASES['local_replica']` targets the local `db.sqlite3`. On sync, records are atomically refreshed into the local SQLite file.
3. **Level 3 (Immutable GitHub Data Vault):** Full database serialization is written as a compressed Gzip archive to `data_vault/coopos_backup_latest.json.gz`. An accompanying `data_vault/manifest.json` tracks timestamp, SHA-256 checksum, and record counts.
4. **CLI Management Commands:**
   ```bash
   # Run full 3-level replication (optional --push-git to commit vault to git):
   python manage.py backup_3levels --push-git

   # Restore all records from a backup archive with rollback safety:
   python manage.py restore_business_data data_vault/coopos_backup_latest.json.gz
   ```

---

## 8. Frontend Architecture & State Management

### 8.1 Single Source of Truth (`frontend/src/App.jsx`)
- Root state holds master arrays: `batches`, `customers`, `sales`, `expenses`, `infraExpenses`, `mortalityLogs`.
- `loadAllData()` executes concurrent `Promise.all()` fetching.
- **Instant Local Computation (0ms Network Overhead):** Rather than calling backend endpoints repeatedly on every click, `App.jsx` computes deep metrics for every batch locally in memory:
  ```javascript
  const revenue = bSales.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
  const feedExpense = bExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const chickCost = Number(b.buying_price) || 0;
  const totalExpense = chickCost + feedExpense;
  const pnl = revenue - totalExpense;
  const totalDead = bDeaths.reduce((sum, m) => sum + (Number(m.no_of_deaths) || 0), 0);
  const totalSold = bSales.reduce((sum, s) => sum + (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0), 0);
  const remaining = Math.max(0, placed - totalDead - totalSold);
  const mortalityRate = placed > 0 ? (totalDead / placed) * 100 : 0;
  ```
- Result is stored in `batchMetrics[batchNo]` and `summaryMetrics`.

### 8.2 Client-Side Routing
Uses standard window hash routing with listener:
Valid views:
- `sales` (Default view)
- `expenses`
- `reinvestment`
- `customers`
- `mortality`
- `vaccinations`
- `reports`
- `dashboard`
- `batches`
- `calculator`

### 8.3 Design System Tokens & Guidelines
- **Canvas Base:** `#090a0f` / `#090b10`
- **Cards & Primary Surfaces:** `#10141f` with hairline border `border-white/[0.08]`
- **Subheaders & Elevated Items:** `#151926` with `border-white/[0.08]`
- **Recessed Wells & Inputs:** `#0c0f17` with hairline border `border-white/[0.08]` and focus rings `focus:border-emerald-500/50`
- **Badge Classes (defined in App.css):**
  - `.badge-emerald` (`bg-emerald-500/10 text-emerald-300 border border-emerald-500/25`)
  - `.badge-amber` (`bg-amber-500/10 text-amber-300 border border-amber-500/25`)
  - `.badge-rose` (`bg-rose-500/10 text-rose-300 border border-rose-500/25`)
  - `.badge-sky` (`bg-sky-500/10 text-sky-300 border border-sky-500/25`)
  - `.badge-neutral` (`bg-white/[0.06] text-slate-300 border border-white/[0.08]`)
- **Numerics:** Always use `font-mono tabular-nums tracking-tight` for prices, bird counts, weights, and dates.
- **Invoice Print Isolation:** `#printable-invoice` in `InvoiceModal.jsx` remains clean white with black text for physical thermal paper printing, while the dialog backdrop is obsidian glass.

---

## 9. Key Business Logic & Standard Protocols

### 9.1 Commercial Standard Vaccination Schedule
CoopOS follows the commercial Tamil Nadu veterinary poultry protocol (auto-provisioned on flock creation):
1. **Day 1:** Marex Vaccine (HVT Strain) — Subcutaneous Injection (0.2 ml / chick).
2. **Day 7:** Ranikhet F1 (RD-F1) — Eye/Nasal Drop (1 drop / chick).
3. **Day 10:** Nose Chipping (Debeaking) — Upper 1/3 Beak Trim to prevent pecking and feed wastage.
4. **Day 14:** IBD Vaccine (Gumboro Intermediate) — Eye Drop or Drinking Water.
5. **Day 21:** Ranikhet Lasota (RD Lasota) — Cold Drinking Water Mix.
6. **Day 28:** IBD Booster (Gumboro Booster) — Drinking Water Mix.
7. **Day 35:** Fowl Pox Vaccine — Wing Web Puncture (0.02 ml / chick).
8. **Day 45:** Ranikhet Lasota Booster — Drinking Water Mix.
9. **Day 55:** Albomar Deworming — Morning Drinking Water (45 ml / 100 chicks).
10. **Day 57:** RDVK Vaccine (Ranikhet K Strain) — Intramuscular Injection (0.05 ml / chick).

### 9.2 Commercial Feed Cost Benchmarks
- **Target Cost Ratio:** Feed should comprise 62% – 68% of total production cost.
- **Warning Threshold:** If Feed cost exceeds 72%, check for feed wastage, feeder height misalignment, or low Feed Conversion Ratio (FCR).
- **DOC (Chick Purchase) Target:** 18% – 22% of total outlay.
- **Medicines & Vaccines Target:** < 5% of total outlay.
- **Labor & Utilities Target:** 5% – 8% of total outlay.

---

## 10. Operational Cheat Sheet for Developers & AI Models

### 10.1 How to Start & Stop the System
```bash
# Start Django Server (Backend)
.\venv\Scripts\activate
python manage.py runserver 127.0.0.1:8000

# Start Vite React Dev Server (Hot-Reload on :5173)
cd frontend
npm run dev

# Build Frontend for Django Production Serving
cd frontend
npm run build
# Output goes to ../farm/static/farm/dist/
```

### 10.2 How to Run Unit Tests
```bash
python manage.py test
```

### 10.3 Making Changes Safely
1. **Frontend UI Changes:** Work directly in `frontend/src/`. Test with `npm --prefix frontend run build` to verify zero compile errors.
2. **Backend API Changes:** Edit `farm/views.py`, `farm/serializers.py`, or `farm/urls.py`.
3. **Database Changes:** **STOP.** Verify if secret code `redmigratedb006` was explicitly provided. If not, do NOT alter schemas or run migrations.
