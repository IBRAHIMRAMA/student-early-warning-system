# Market Readiness, Business Model & Limitations — StudentRisk

## 1. Value Proposition: Proactive Early Warning vs. Reactive Intervention

Higher-education institutions face substantial financial, reputational, and student-wellbeing costs from first-year attrition and late-semester module failures. Historically, academic advising operates **reactively**:

- **Traditional Reactive Workflow:** Advisors and faculty often discover struggling students only *after* midterm failures, final exams, or formal withdrawal requests—when remediation windows have already closed.
- **StudentRisk Proactive Workflow:** By continuously scoring continuous-assessment averages, score dips (`min_score`), submission delays (`avg_submission_delay`), credit load, and prior module attempts **mid-semester**, StudentRisk surfaces risk probabilities (`Low`, `Moderate`, `High`) alongside human-readable explanations and targeted intervention workflows *while there is still time to recover*.

---

## 2. Competitive Landscape & Comparison

| Capability | Manual / Excel Tracking | Traditional LMS (e.g., Moodle / Blackboard) | **StudentRisk (AI Early Warning)** |
|---|---|---|---|
| **Predictive AI Risk Scoring** | None (manual formulas/thresholds only) | Basic rule-based completion/grade alerts | **Random Forest ML Classifier** trained on OULAD (`85.26%` accuracy, `83.12%` recall) |
| **Explainable Risk Factors** | Advisor must manually inspect spreadsheets | Raw gradebook numbers without synthesis | **Automated key risk factors & tailored recommendations** per student |
| **Intervention Accountability** | Scattered emails / local notes | Limited or requires paid third-party plugins | **Built-in Intervention Log** (`Pending` / `Completed` tracking with timestamps) |
| **Cohort Analytics & Filtering** | Slow manual pivot tables | Course-by-course silos | **Unified Cohort Dashboard**, multi-criteria filtering, & 1-click **CSV Export** |
| **API & Microservice Integration** | None | Heavy monolithic SOAP/REST plugins | **Decoupled REST API + Swagger UI (`/api-docs`)** & independent FastAPI ML tier |
| **Deployment Flexibility** | Desktop files | High server & IT overhead | **Docker / Docker Compose + Cloudflare Quick Tunnel** ready |

---

## 3. Target Segments & B2B SaaS Business Model

StudentRisk is structured as a **B2B EdTech SaaS** solution designed for institutions seeking rapid deployment without replacing their existing Learning Management System (LMS).

### Target Customer Segments
1. **Public & Private Universities:** Undergraduate advising offices, student retention units, and online/hybrid degree programs.
2. **Private Academies & Bootcamps:** Intensive technical or vocational programs where early drop-off directly impacts cohort completion rates.
3. **International High Schools & Foundation Colleges:** Institutions preparing students for university credit-bearing curricula.

### Commercialization & Sustainability Tiers
| Tier | Target Audience | Pricing Model | Included Capabilities |
|---|---|---|---|
| **Freemium / Academic Pilot** | Individual departments, university evaluators, small cohorts | Free (up to 100 students / 1 semester pilot) | Full advisor portal, live ML inference, CSV import/export, Docker self-hosting |
| **Institutional SaaS** | Universities & multi-department academies | Annual per-student subscription (e.g., \$2–\$5 / active student / year) | Hosted multi-tenant MongoDB + ML inference, role-based advisor/admin controls, priority support |
| **Enterprise API & SIS Integration** | Large university systems & EdTech platforms | Custom annual license + API SLA | Automated LMS/SIS webhooks (Canvas/Moodle sync), custom model retraining on institutional historical data, SSO/SAML |

---

## 4. Clearly Stated Limitations & Responsible AI Guardrails

To ensure ethical deployment and transparent academic evaluation, StudentRisk explicitly acknowledges the following boundaries:

1. **Dependence on Historical Data Quality & Completeness:**
   - The current model (`ml-service/model.joblib`) is trained on the **Open University Learning Analytics Dataset (OULAD)**. Institutional differences in grading scales, credit systems, or demographic distributions can cause domain shift until fine-tuned on local historical cohorts.
   - Missing assessment logs, delayed grade entry by instructors, or incomplete submission timestamps reduce real-time prediction accuracy.
2. **Assistive Decision-Support Tool (Human-in-the-Loop):**
   - StudentRisk is designed strictly as an **assistive decision-support system**, **never** as an autonomous decision-maker.
   - Risk probabilities and automated recommendations must be interpreted by trained human academic advisors who understand personal, financial, or medical context that quantitative metrics cannot capture.
   - Predictions should never be used punitively (e.g., automatic dismissal or grading penalties); they exist solely to trigger supportive outreach.
3. **Demographic Fairness & Privacy Considerations:**
   - Because features such as `region`, `imd_band`, `age_band`, and `disability` are part of the OULAD schema, institutions deploying the model in production should conduct periodic fairness audits and ensure compliance with FERPA / GDPR data governance before ingesting live student records.
