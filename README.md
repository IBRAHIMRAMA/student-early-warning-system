# 🎓 StudentRisk — Academic Advisor Early Warning System

[![Architecture](https://img.shields.io/badge/Architecture-3--Tier%20Microservices-0F294A?style=flat-square)](docs/architecture.md)
[![Backend](https://img.shields.io/badge/API%20Gateway-Node.js%20%2B%20Express%205000-0D9488?style=flat-square)](docs/api-docs.md)
[![ML Service](https://img.shields.io/badge/ML%20Microservice-FastAPI%20%2B%20Random%20Forest-2563EB?style=flat-square)](ml-service/main.py)
[![Swagger](https://img.shields.io/badge/OpenAPI-Swagger%20UI%20%2Fapi--docs-85EA2D?style=flat-square&logo=swagger&logoColor=black)](docs/api-docs.md)
[![Deployment](https://img.shields.io/badge/Deploy-Docker%20%2B%20Cloudflare%20Quick%20Tunnel-F38020?style=flat-square&logo=cloudflare&logoColor=white)](#option-c-public-live-exposure-cloudflare-quick-tunnel)

**StudentRisk** is an end-to-end, AI-powered Academic Early Warning System built to help university academic advisors proactively detect at-risk students *during* the semester—before midterm or final failures occur—inspect explainable risk factors, and track targeted advisor interventions.

---

## 📚 Documentation Index

| Document | Description |
|---|---|
| **[System Architecture](docs/architecture.md)** | 3-tier decoupled design, request/middleware flow diagrams, and Docker + Cloudflare Quick Tunnel deployment topologies |
| **[Advisor User Guide](docs/user-guide.md)** | Step-by-step walkthrough for login, cohort analytics, filtering, student profiles, interventions, and CSV export |
| **[REST API Reference](docs/api-docs.md)** | Complete endpoint reference (Auth, Dashboard, Students, Interventions, ML Predictions) + Swagger `/api-docs` |
| **[Market Readiness & Limitations](docs/market-readiness.md)** | Value proposition, competitor matrix, B2B SaaS commercialization tiers, and ethical/data limitations |

---

## 🚀 Key Features

- **JWT Advisor Authentication:** Secure registration, login, and protected routes via `bcryptjs` password hashing and `jsonwebtoken` Bearer tokens.
- **Cohort Analytics Dashboard:** Live MongoDB aggregations displaying cohort KPIs (Total Students, At-Risk, Safe, Risk Ratio, Cohort Avg Score), Doughnut & Performance Trend charts, Top Risk Factors, and Students Requiring Attention.
- **Students Directory & CSV Export:** Debounced search by Student ID or name, filtering by risk status, age band, and education level, server-side pagination, and one-click CSV export (`students_directory.csv`).
- **Individual Student Profile & Risk Gauge:** Semi-circular risk probability gauge (`Low < 40%`, `Moderate 40%–70%`, `High > 70%`), assessment progression chart, explainable risk factors, and interactive recommendation checklists.
- **Advisor Intervention Log:** Record outreach actions (`Warning Email`, `1-on-1 Advising Session`, `Academic Tutoring Referral`, `Follow-up Call`) and toggle follow-up status between `Pending` and `Completed`.
- **Live ML Risk Inference:** Interactive prediction form with sample presets (`Sample At-Risk` / `Sample Safe`), Joi input validation & OULAD feature mapping, real-time FastAPI Random Forest scoring (`85.26%` accuracy, `83.12%` recall, `89.52%` precision, `86.20%` F1 on OULAD), and automatic MongoDB logging.
- **Interactive Swagger UI:** Full OpenAPI 3.0 specification served at `/api-docs`.

---

## 🏗️ System Architecture Overview

StudentRisk uses a **decoupled 3-tier microservice architecture** with centralized validation, error handling, and database persistence. For full Mermaid diagrams and deployment flows, see **[docs/architecture.md](docs/architecture.md)**.

```text
┌─────────────────────────────┐      REST + JWT       ┌──────────────────────────────────┐
│  Tier 1: Frontend SPA       │ ◄───────────────────► │  Tier 2: Node.js + Express API   │
│  (HTML5, Tailwind, Chart.js)│                       │  Gateway (Port 5000)             │
└─────────────────────────────┘                       │  • JWT Auth & Joi Validation     │
                                                      │  • Risk Explainability Service   │
                                                      │  • Swagger UI (/api-docs)        │
                                                      └────────┬─────────────────┬───────┘
                                                               │                 │
                                              Mongoose ODM     │                 │ HTTP Inference
                                                               ▼                 ▼
                                                      ┌─────────────────┐ ┌───────────────────────┐
                                                      │  MongoDB Atlas  │ │ Tier 3: FastAPI ML    │
                                                      │  Users, Students│ │ Random Forest (OULAD) │
                                                      │  & Pred. Logs   │ │ (Port 8000)           │
                                                      └─────────────────┘ └───────────────────────┘
```

---

## ⚙️ Installation & Reproducible Setup

### Prerequisites
- **Option 1 (Recommended):** [Docker Desktop](https://www.docker.com/products/docker-desktop/) (with Docker Compose v2)
- **Option 2 (Manual Local):** **Node.js ≥ 20**, **Python ≥ 3.11**, and a **MongoDB Atlas** URI

### 1. Configure Environment Variables
Copy `.env.example` to `.env` (for Docker Compose) and/or `backend/.env` (for manual Node execution), then fill in your `MONGO_URI` and `JWT_SECRET`:

```bash
cp .env.example .env
```

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGO_URI` | ✅ | — | MongoDB Atlas connection string |
| `JWT_SECRET` | ✅ | — | Secret key used to sign JWT tokens |
| `JWT_EXPIRES_IN` | — | `7d` | JWT token lifetime |
| `PORT` | — | `5000` | Express server port |
| `ML_SERVICE_URL` | — | `http://127.0.0.1:8000` | FastAPI ML inference URL (`http://ml-service:8000` in Docker Compose) |

---

### Option A: Run with Docker Compose (Recommended)

```bash
# 1. Ensure .env exists at the repository root with MONGO_URI and JWT_SECRET
cp .env.example .env

# 2. Build and start both containers (ml-service :8000 & backend :5000)
docker-compose up --build
```
*(Or using Compose v2 plugin syntax: `docker compose up --build`)*

- **Web Portal:** `http://localhost:5000`
- **Swagger API Docs:** `http://localhost:5000/api-docs`
- **ML Health Check:** `http://localhost:8000/health`

To stop the stack:
```bash
docker-compose down
```

---

### Option B: Manual Local Setup (FastAPI + Node.js)

**1. Start the Python FastAPI ML Microservice (`:8000`):**
```bash
cd ml-service
python -m venv .venv

# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

**2. Seed Demo Data & Start the Node.js API Gateway (`:5000`) in a new terminal:**
```bash
cd backend
cp ../.env.example .env    # Update MONGO_URI & JWT_SECRET inside backend/.env
npm install
npm run seed               # Optional: seeds demo advisor (advisor@university.edu / Advisor@2026) & sample students
npm start                  # Starts Express + static frontend on http://localhost:5000
```

---

### Option C: Public Live Exposure (Cloudflare Quick Tunnel)

Once the application is running locally on port `5000` (via Docker Compose or manual local setup), expose it securely over HTTPS for live demonstrations and evaluation using Cloudflare Quick Tunnel:

```bash
cloudflared tunnel --protocol http2 --url http://localhost:5000
```

Cloudflare generates an instant public `https://*.trycloudflare.com` URL forwarding traffic directly to your local Express API Gateway and Frontend SPA (`http://localhost:5000`).

---

## 📸 Demo Screenshots

| Advisor Login & Registration | Cohort Analytics Dashboard |
| :---: | :---: |
| ![Advisor Login](docs/screenshots/login.png) | ![Cohort Dashboard](docs/screenshots/dashboard.png) |
| **Live ML Prediction Results** | **Individual Student Profile & Intervention Log** |
| ![Prediction Results](docs/screenshots/prediction-results.png) | ![Student Profile](docs/screenshots/student-profile.png) |

---

## 💼 Market Readiness & Limitations Summary

- **Why StudentRisk?** Shifts advising from **reactive** post-exam intervention to **proactive** mid-semester support by pairing OULAD-trained Random Forest risk scoring with explainable risk factors and an actionable intervention workflow.
- **Commercial Model:** Designed for **B2B EdTech SaaS** adoption across universities, private academies, and international schools—spanning a **Freemium/Pilot tier**, **Per-Student annual institutional subscription**, and **Enterprise SIS/LMS API integration**.
- **Key Limitations:**
  - Model accuracy depends on the quality, timeliness, and completeness of historical assessment and engagement records (and requires local calibration when transferring beyond the OULAD dataset distribution).
  - StudentRisk is strictly an **assistive decision-support tool** for academic advisors—never an autonomous grading, disciplinary, or dismissal mechanism.

👉 Read the full analysis in **[docs/market-readiness.md](docs/market-readiness.md)**, **[docs/user-guide.md](docs/user-guide.md)**, and **[docs/api-docs.md](docs/api-docs.md)**.

---

## 📁 Repository Structure

```text
student-early-warning-system/
├── backend/                    # Node.js / Express API Gateway (Port 5000)
│   ├── server.js               # Entry point & MongoDB bootstrap
│   ├── package.json            # Dependencies & scripts (start, dev, seed)
│   ├── Dockerfile              # Backend container image for docker-compose
│   └── src/
│       ├── app.js              # Express setup, CORS, Swagger (/api-docs), static frontend
│       ├── config/             # MongoDB Atlas connection & OpenAPI 3.0 spec
│       ├── controllers/        # Auth, Dashboard, Students, Interventions, Predictions, Health
│       ├── middlewares/        # JWT protect, Joi validateStudent, centralized errorHandler
│       ├── models/             # Mongoose schemas (User, Student, PredictionLog)
│       ├── routes/             # /api/v1 router
│       ├── seed/               # Cohort & demo advisor seeder (seedStudents.js)
│       └── services/           # FastAPI ML client & explainable riskAnalysisService
├── frontend/                   # Academic Advisor SPA (HTML, Tailwind, Chart.js, ES Modules)
│   ├── index.html
│   ├── css/styles.css
│   └── js/                     # api.js, app.js, utils.js, views/*
├── ml-service/                 # Python FastAPI ML Microservice (Port 8000)
│   ├── main.py                 # FastAPI app (/health, /predict)
│   ├── model.joblib            # Serialized Random Forest pipeline (OULAD)
│   ├── requirements.txt        # Python dependencies
│   └── Dockerfile              # ML container image for docker-compose
├── docs/                       # University Evaluation & Engineering Documentation
│   ├── architecture.md
│   ├── user-guide.md
│   ├── api-docs.md
│   ├── market-readiness.md
│   └── screenshots/            # Demo screenshot assets
├── Dockerfile                  # Combined single-container image (FastAPI + Node.js)
├── start.sh                    # Combined container startup script
├── docker-compose.yml          # Multi-container local orchestration
├── .env.example                # Safe environment variable template
└── README.md
```

---

## 👥 Team & Contributors

## 👥 Team & Contributors

| Team Member | GitHub | Track / Role |
| :--- | :--- | :--- |
| **Ibrahim Ramadan** |  Backend Architecture, API Gateway & Deployment |
| **Mahmoud Mohamed Abdelgalil Abouarab**  | Frontend UI/UX & Dashboard Visualization |
| **Ahmed Ehab Ibrahim El-Sayed**  | Machine Learning Model (OULAD) & FastAPI Microservice |
| **Abdelrahman Mohamed Mohsen Awad**  | Machine Learning Model (OULAD) & FastAPI Microservice |
| **Ahmed El-Sayed El-Gohary**  | Database Modeling, Testing & Documentation |

> *University Selected Topics / Capstone Evaluation Project — **StudentRisk (Academic Advisor Early Warning System)**
