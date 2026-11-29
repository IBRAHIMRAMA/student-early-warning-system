# 🎓 StudentRisk — Academic Advisor Early Warning System

**StudentRisk** is an end-to-end, AI-powered early warning platform designed to help university academic advisors proactively identify at-risk students early in the semester, inspect individualized risk factors, and log targeted interventions.

---

## 🚀 Key Features

- **JWT Advisor Authentication:** Secure advisor registration, login, and persistent session management.
- **Cohort Analytics Dashboard:** Real-time KPIs (total cohort size, at-risk ratio, average assessment score), risk distribution doughnut charts, and performance trend visualizations.
- **Students Directory & Filtering:** Search by Student ID or name, filter by risk status, age band, or education level, and export filtered reports to CSV.
- **Individual Student Profile & Risk Gauge:** Probability gauge powered by a Random Forest classifier, coursework progression charts, and key risk factor breakdowns.
- **Advisor Intervention Log:** Track outreach actions (Warning Emails, 1-on-1 Advising Sessions, Tutoring Referrals, Follow-up Calls) with live status updates (`Pending` / `Completed`).
- **Live ML Risk Inference:** Interactive assessment form with instant probability scoring, risk level classification (`Low`, `Moderate`, `High`), and actionable advisor recommendations.
- **Swagger API Documentation:** Interactive OpenAPI docs available at `/api-docs`.

---

## 🏗️ System Architecture

```text
┌───────────────────────────┐      REST / JWT       ┌──────────────────────────────┐
│   Frontend Web Portal     │ ◄───────────────────► │   Node.js / Express API      │
│ (HTML5, Tailwind, Chart.js)│                       │   (Port 5000 + Swagger UI)   │
└───────────────────────────┘                       └──────┬───────────────┬───────┘
                                                           │               │
                                          Mongoose ODM     │               │ HTTP Inference
                                                           ▼               ▼
                                              ┌─────────────────┐  ┌───────────────────────┐
                                              │  MongoDB Atlas  │  │ FastAPI ML Service    │
                                              │ (Users, Students│  │ Random Forest (OULAD) │
                                              │  & Predictions) │  │ (Port 8000)           │
                                              └─────────────────┘  └───────────────────────┘
```

---

## ⚡ Quick Start (Local)

### Prerequisites
- **Node.js ≥ 20**, **Python ≥ 3.11**, and a **MongoDB Atlas** connection string.

```bash
# 1 — Clone the repo
git clone https://github.com/IBRAHIMRAMA/student-early-warning-system.git
cd student-early-warning-system

# 2 — Start the ML service
cd ml-service
python -m venv .venv && .venv/Scripts/activate   # Windows
pip install -r requirements.txt
uvicorn main:app --port 8000 &

# 3 — Start the backend (serves the frontend too)
cd ../backend
cp ../.env.example .env          # fill in MONGO_URI & JWT_SECRET
npm install
npm start                        # → http://localhost:5000
```

---

## 🐳 Docker Compose (Local Multi-Container)

```bash
# 1 — Create .env from the template
cp .env.example .env
# Edit .env → set MONGO_URI, JWT_SECRET

# 2 — Build & run
docker compose up --build

# Services:
#   Backend + Frontend → http://localhost:5000
#   ML Service         → http://localhost:8000
#   Swagger UI         → http://localhost:5000/api-docs
```

To stop: `docker compose down`

### Expose locally via Cloudflare Tunnel (optional)

```bash
cloudflared tunnel --url http://localhost:5000
```

---

## 🤗 Deploy to Hugging Face Spaces (Free)

The root `Dockerfile` is configured for **Hugging Face Spaces (Docker SDK)** — a single container that runs both the ML service and the Node.js backend on port `7860`.

### Steps

1. **Create a new Space** at [huggingface.co/new-space](https://huggingface.co/new-space):
   - SDK: **Docker**
   - Visibility: Public or Private

2. **Set Secrets** in the Space Settings → Repository secrets:
   | Variable | Example |
   |---|---|
   | `MONGO_URI` | `mongodb+srv://user:pass@cluster.mongodb.net/db` |
   | `JWT_SECRET` | `a_long_random_string` |

3. **Push the repo** to the Space:
   ```bash
   git remote add hf https://huggingface.co/spaces/<YOUR_USERNAME>/student-early-warning-system
   git push hf main
   ```

4. The Space will build the root `Dockerfile`, start `start.sh`, and expose the app at:
   ```
   https://<YOUR_USERNAME>-student-early-warning-system.hf.space
   ```

---

## 📁 Project Structure

```
student-early-warning-system/
├── backend/                # Node.js / Express API
│   ├── server.js           # Entry point (PORT=5000)
│   ├── src/
│   │   ├── app.js          # Express app + static frontend mount
│   │   ├── config/         # DB connection, Swagger config
│   │   ├── controllers/    # Route handlers
│   │   ├── middlewares/     # Auth, validation, error handling
│   │   ├── models/         # Mongoose schemas
│   │   ├── routes/         # API route definitions
│   │   ├── seed/           # Sample student data seeder
│   │   └── services/       # ML service client, risk analysis
│   ├── Dockerfile          # Backend container (for docker-compose)
│   └── .dockerignore
├── frontend/               # Static SPA (served by Express)
│   ├── index.html
│   ├── css/styles.css
│   └── js/                 # Vanilla JS modules
├── ml-service/             # Python FastAPI ML service
│   ├── main.py             # FastAPI app (/health, /predict)
│   ├── model.joblib         # Trained Random Forest pipeline
│   ├── requirements.txt
│   ├── Dockerfile          # ML container (for docker-compose)
│   └── .dockerignore
├── Dockerfile              # Single-container for HF Spaces
├── start.sh                # Entrypoint for HF Spaces container
├── docker-compose.yml      # Local multi-container orchestration
├── .env.example            # Environment variable template
└── README.md
```

---

## 🔑 Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGO_URI` | ✅ | — | MongoDB Atlas connection string |
| `JWT_SECRET` | ✅ | — | Secret key for JWT signing |
| `JWT_EXPIRES_IN` | — | `7d` | Token expiration duration |
| `PORT` | — | `5000` | Backend server port |
| `ML_SERVICE_URL` | — | `http://127.0.0.1:8000` | FastAPI ML service URL |
