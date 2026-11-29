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