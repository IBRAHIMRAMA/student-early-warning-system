# System Architecture — StudentRisk

**StudentRisk** is designed around a **decoupled 3-tier microservice architecture** that separates the advisor-facing web interface, the API Gateway / business-logic tier, the Python machine learning inference service, and the persistent cloud database. This separation allows the Node.js API layer and the Python scikit-learn runtime to scale, deploy, and update independently while maintaining a strict API contract.

---

## 1. High-Level 3-Tier Architecture

| Tier | Technology | Responsibility | Default Port |
|---|---|---|---|
| **1. Presentation Tier (Frontend)** | HTML5, Tailwind CSS (CDN), Vanilla ES Modules (`frontend/js/`), Chart.js 4 | Single-Page Application (SPA) for academic advisors: authentication, cohort analytics, student directory, risk gauges, live prediction form, intervention log, and CSV export. | Served statically by Express (`5000` local / `7860` HF Spaces) |
| **2. Application Tier (API Gateway)** | Node.js 20, Express 4, Mongoose 8, Joi, JWT (`jsonwebtoken`), Swagger UI (`swagger-ui-express`) | Central gateway handling CORS, JWT verification (`protect`), Joi input validation & OULAD feature mapping (`validateStudent`), explainable risk-factor derivation (`riskAnalysisService.js`), centralized error handling (`errorHandler.js`), and persistence. | `5000` (local) / `7860` (HF Spaces) |
| **3. ML Microservice Tier** | Python 3.11, FastAPI, Uvicorn, scikit-learn `1.6.1`, pandas, joblib | Loads the serialized Random Forest pipeline (`ml-service/model.joblib`) at startup via lifespan hooks and exposes `/health` and `/predict` endpoints. | `8000` |
| **Data Tier** | MongoDB Atlas | Stores `User` (advisors/admins), `Student` (profiles, assessment histories, embedded `interventions`), and `PredictionLog` (audit trail of ML inferences). | Cloud (`MONGO_URI`) |

---

## 2. End-to-End Request & Middleware Flow

```mermaid
flowchart TB
    subgraph Client["Tier 1: Frontend SPA (Browser)"]
        UI["Academic Advisor Portal\n(frontend/index.html + frontend/js/views/*)"]
    end

    subgraph Gateway["Tier 2: Node.js + Express API Gateway (Port 5000 / 7860)"]
        Static["Express Static Middleware\nServes frontend/"]
        Swagger["Swagger UI (/api-docs)\nbackend/src/config/swagger.js"]
        CORS["CORS + express.json()"]
        AuthMW["JWT Auth Middleware\nprotect (authMiddleware.js)"]
        ValMW["Input Validation & OULAD Mapper\nvalidateStudent (validateStudent.js)"]
        Ctrl["Controllers\n(auth, dashboard, students, prediction, health, modelInfo)"]
        RiskSvc["Risk Analysis Service\n(riskAnalysisService.js)\nLow / Moderate / High + Recommendations"]
        MLSvc["ML Client (mlService.js)\nAxios HTTP Client"]
        ErrMW["Centralized Error Handling\nnotFoundHandler + errorHandler (errorHandler.js)"]
    end

    subgraph ML["Tier 3: Python FastAPI ML Service (Port 8000)"]
        Health["GET /health"]
        Predict["POST /predict\nPydantic Schema (StudentFeatures)"]
        Model["Random Forest Pipeline\n(ml-service/model.joblib)"]
    end

    subgraph DB["Data Tier: MongoDB Atlas"]
        Users[("users")]
        Students[("students\n(+ embedded interventions)")]
        Logs[("predictionlogs")]
    end

    UI -->|"Static Assets (GET /)"| Static
    UI -->|"REST + Bearer JWT (/api/v1/*)"| CORS
    CORS --> AuthMW
    AuthMW -->|"Validates JWT & attaches req.user"| ValMW
    ValMW -->|"Normalizes 13 OULAD features"| Ctrl
    Ctrl -->|"POST /predict (JSON)"| MLSvc
    MLSvc -->|"HTTP POST :8000/predict"| Predict
    MLSvc -->|"HTTP GET :8000/health"| Health
    Predict --> Model
    Model -->|"prediction (0/1) + risk_probability"| Ctrl
    Ctrl --> RiskSvc
    RiskSvc -->|"risk_level + key_factors + recommendations"| Ctrl
    Ctrl <-->|"Mongoose ODM"| Users
    Ctrl <-->|"Mongoose ODM"| Students
    Ctrl <-->|"Mongoose ODM"| Logs
    Ctrl -.->|"next(err) / 404"| ErrMW
    ErrMW -.->|"Structured JSON { error, message }"| UI
```

---

## 3. Request Lifecycle Walkthrough (`POST /api/v1/predict`)

1. **Client Request:** The advisor submits the prediction form in `frontend/js/views/predictView.js` (`POST /api/v1/predict` with `Authorization: Bearer <token>`).
2. **Authentication (`authMiddleware.js`):** `protect` extracts the Bearer JWT, verifies it against `process.env.JWT_SECRET`, loads the advisor from `User`, and attaches `req.user`. Missing, expired, or invalid tokens return `401 Unauthorized`.
3. **Validation & Feature Normalization (`validateStudent.js`):**
   - Validates all required fields with Joi (`abortEarly: false`, `stripUnknown: true`).
   - Maps human-friendly UI labels to exact OULAD model categories (e.g., `"Male"` → `"M"`, `"Yes"` → `"Y"`, `"Bachelor's"` → `"HE Qualification"`, `"18-25"` → `"0-35"`).
   - Returns `400 Bad Request` with an array of field-level `details` if validation fails.
4. **ML Microservice Inference (`mlService.js` → `ml-service/main.py`):**
   - Express sends the normalized 13 features via Axios (`timeout: 5000ms`) to `${ML_SERVICE_URL}/predict`.
   - FastAPI validates the payload with Pydantic (`StudentFeatures`), constructs a 1-row `pandas.DataFrame` ordered by `FEATURE_COLUMNS`, and runs `model.predict()` and `model.predict_proba()`.
   - Returns `{ prediction: 0 | 1, risk_probability: float }`.
   - If the ML service is unreachable or returns an invalid payload, `mlService.js` throws a `503` or `502` error forwarded to `errorHandler`.
5. **Explainability & Persistence (`predictionController.js` + `riskAnalysisService.js`):**
   - `classifyRiskLevel()` categorizes `risk_probability` into **`Low`** (`< 0.40`), **`Moderate`** (`0.40 – 0.70`), or **`High`** (`> 0.70`).
   - `analyzeStudentRisk()` inspects academic and engagement signals (`avg_score`, `min_score`, `avg_submission_delay`, `num_of_prev_attempts`, `num_assessments`, `studied_credits`, `disability`) to generate human-readable `key_factors` and actionable `recommendations`.
   - Upserts the `Student` document (auto-generating sequential `STU-XXXX` IDs if omitted) and writes an immutable entry to `PredictionLog`.
6. **Centralized Error Handling (`errorHandler.js`):**
   - Any unmatched API route reaches `notFoundHandler` (`404 Not Found`).
   - Any forwarded exception reaches `errorHandler`, returning `{ error, message }` with the appropriate HTTP status code (`err.statusCode || 500`).

---

## 4. Deployment Topologies

StudentRisk supports two primary containerized deployment modes in addition to local process execution.

```mermaid
flowchart LR
    subgraph Local["Setup A: Local Multi-Container (docker-compose.yml)"]
        direction TB
        CF["Optional: Cloudflare Tunnel\ncloudflared tunnel --url http://localhost:5000"] --> BE_DC["Container: backend\nNode.js :5000\nML_SERVICE_URL=http://ml-service:8000"]
        BE_DC -->|"Docker bridge network"| ML_DC["Container: ml-service\nFastAPI :8000\nHealthcheck: /health"]
        BE_DC --> Atlas1[("MongoDB Atlas")]
    end

    subgraph HF["Setup B: Hugging Face Spaces Single-Container (Dockerfile + start.sh)"]
        direction TB
        Space["HF Spaces Ingress\nHTTPS :443 → Container :7860"] --> StartSh["start.sh Entrypoint"]
        StartSh -->|"1. Background (:8000)"| ML_HF["Uvicorn FastAPI\n127.0.0.1:8000"]
        StartSh -->|"2. Waits for /health, then Foreground (:7860)"| BE_HF["Node.js Express\nPORT=7860\nML_SERVICE_URL=http://127.0.0.1:8000"]
        BE_HF -->|"Loopback HTTP"| ML_HF
        BE_HF -->|"HF Repo Secrets:\nMONGO_URI, JWT_SECRET"| Atlas2[("MongoDB Atlas")]
    end
```

### Local Development / Docker Compose vs. Hugging Face Spaces

| Aspect | Local Manual (Node + Python) | Docker Compose (`docker-compose.yml`) | Hugging Face Spaces (`Dockerfile` + `start.sh`) |
|---|---|---|---|
| **Container Topology** | Host processes (`.venv` + `node`) | 2 containers (`backend`, `ml-service`) | 1 combined container (`python:3.11-slim` + Node 20) |
| **Backend Port** | `5000` (from `backend/.env`) | `5000` (`ports: "5000:5000"`) | `7860` (`ENV PORT=7860`, Spaces requirement) |
| **ML Service URL** | `http://127.0.0.1:8000` | `http://ml-service:8000` | `http://127.0.0.1:8000` |
| **Secrets Injection** | `backend/.env` | Root `.env` (`env_file: .env`) | Hugging Face Space **Repository Secrets** (`MONGO_URI`, `JWT_SECRET`) |
| **Public Tunneling** | `cloudflared tunnel --url http://localhost:5000` | `cloudflared tunnel --url http://localhost:5000` | Built-in `https://<username>-<space>.hf.space` HTTPS ingress |
