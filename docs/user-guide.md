# Academic Advisor User Guide — StudentRisk

Welcome to the **StudentRisk Academic Advisor Portal**. This guide walks academic advisors and student-support staff through every workflow in the application, from signing in to logging interventions and exporting cohort reports.

---

## 1. Registration & Sign In (JWT Authentication)

When you open StudentRisk in your browser (for example, `http://localhost:5000` locally or via your Cloudflare Quick Tunnel URL), you are greeted by the **Advisor Portal** authentication screen.

### Signing In
1. Keep the **Sign In** tab selected.
2. Enter your **University Email** and **Password**.
   - *Quick Demo:* Click **Fill Demo Advisor Credentials** to populate the pre-seeded demo account (`advisor@university.edu` / `Advisor@2026`), if seeded in your database.
3. Click **Sign In to Dashboard**.
4. The backend validates your credentials and issues a signed **JSON Web Token (JWT)** stored in `localStorage` (`studentrisk_token`). All subsequent API requests attach `Authorization: Bearer <token>` automatically.

### Creating a New Advisor Account
1. Switch to the **Create Account** tab.
2. Fill in **Full Name**, **Department** (defaults to `Computer Science` if left blank), **University Email**, and **Password** (minimum 6 characters).
3. Click **Create Account & Continue** to register and immediately enter the dashboard.

### Signing Out
- Click **Sign Out** at the bottom of the left navigation sidebar at any time to clear your local JWT session.

---

## 2. Cohort Analytics Dashboard

After signing in, you land on the **Dashboard** (`#dashboard`), which provides a real-time snapshot of your entire student cohort:

- **Top KPI Cards:**
  - **Total Students:** Total active profiles in the cohort.
  - **At-Risk Students:** Count of students flagged as at-risk (`is_at_risk = true`).
  - **Not At-Risk Students:** Count of students currently on track.
  - **Risk Ratio & Cohort Avg Score:** Overall percentage of at-risk students alongside the cohort's mean assessment score.
- **Risk Distribution (Doughnut Chart):** Visual breakdown of At-Risk vs. Safe students.
- **Student Performance Trend (Line Chart):** Plots average assessment scores across the first 15 cohort records, color-coding at-risk students in rose and safe students in teal.
- **Top Risk Factors:** Ranks the most common warning signals among at-risk students (e.g., low average score, frequent submission delays, multiple previous attempts).
- **Recent Predictions:** Displays the latest ML evaluations logged in MongoDB; click any linked student card to jump directly to their profile.
- **Students Requiring Attention:** Prioritized table of the top 5 highest-risk students sorted by risk probability. Click **View** on any row to open that student's profile.

---

## 3. Students Directory & Filtering

Navigate to **Students Directory** (`#students`) in the left sidebar to browse and search all student records.

### Search & Filter Controls
- **Search Box:** Type a **Student ID** (e.g., `STU-1002`) or **Student Name** (debounced live search).
- **Risk Status Filter:** Filter by `All Risk Statuses`, `At-Risk`, `Safe`, `High Risk`, `Moderate Risk`, or `Low Risk`.
- **Age Band Filter:** Filter by `0-35 (18-35)`, `35-55`, or `55<=`.
- **Education Level Filter:** Filter by `HE Qualification`, `A Level or Equivalent`, `Lower Than A Level`, `No Formal quals`, or `Post Graduate Qualification`.

### Pagination & CSV Export
- Use **Previous** and **Next** below the table to page through results (10 records per page).
- Click **Export CSV** in the filter bar to download `students_directory.csv` containing the filtered cohort (up to 100 matching records) with columns for ID, Name, Demographics, Academic Metrics, Status, Risk Level, and Risk Probability.

---

## 4. Individual Student Profile & Risk Gauge

Click **View** on any student row (or select **Student Profile** in the sidebar) to open `#profile/<student_id>`.

### Profile Sections
1. **Header Card:** Shows student name, avatar initial, Student ID, Region, IMD Band, and current Risk Badge.
   - Click **← Back to Directory** to return to the directory.
   - Click **Re-run Prediction** to prefill the **New Prediction** form with this student's current metrics for a fresh evaluation.
2. **Risk Overview Gauge:** Semi-circular gauge displaying the ML model's predicted dropout/failure probability (`0%–100%`) and risk tier:
   - **Low Risk:** `< 40%` (Teal)
   - **Moderate Risk:** `40% – 70%` (Amber)
   - **High Risk:** `> 70%` (Rose)
3. **Academic Performance Chart:** Line chart tracking the student's `assessment_history` scores across completed coursework.
4. **Student Details Grid:** Displays Gender, Age Band, Education, Disability status, Studied Credits, Previous Attempts, Avg Score, Min/Max Score, Assessments completed, and Average Submission Delay (days).
5. **Key Risk Factors:** Explainable signals derived from the student's metrics.
6. **Advisor Recommendations:** Interactive checklist of suggested actions (checked items persist locally per student in `localStorage`).

---

## 5. Advisor Intervention Log (`Pending` / `Completed`)

At the bottom of every **Student Profile** page is the **Advisor Intervention Log**, persisted directly inside the student's MongoDB record:

1. **Log a New Intervention:**
   - Choose an **Action Type** from the dropdown:
     - `Warning Email`
     - `1-on-1 Advising Session`
     - `Academic Tutoring Referral`
     - `Follow-up Call`
   - Enter a descriptive **Intervention Note** (e.g., *"Scheduled advising check-in for Friday at 2 PM"*).
   - Click **Log Action**. The entry is saved with status **`Pending`**, tagged with your advisor name and timestamp.
2. **Update Follow-Up Status:**
   - Click **Mark Completed** on any `Pending` entry once the outreach is finished.
   - You can also click **Mark Pending** to reopen a completed intervention if further follow-up is needed.

---

## 6. Live ML Risk Inference (`New Prediction`)

Click **New Prediction** (`#predict`) in the sidebar or the **+ New Prediction** header button to evaluate a student in real time using the FastAPI Random Forest microservice.

### Running an Evaluation
1. *(Optional)* Enter an existing **Student ID** (to update that student's record) or leave it blank to auto-generate the next sequential ID (e.g., `STU-1026`), along with an optional **Student Name**.
2. *(Optional)* Click **Sample At-Risk** or **Sample Safe** to auto-fill realistic test profiles.
3. Enter the required academic and demographic fields:
   - **Scores:** `Avg Score`, `Min Score`, `Max Score` (`0–100`, where `Min <= Avg <= Max`).
   - **Engagement:** `Assessments` count, `Avg Delay (days)` (negative = early, positive = late), `Studied Credits` (`> 0`), `Prev Attempts` (`>= 0`).
   - **Demographics:** `Gender`, `Age Band`, `Highest Education`, `Disability`, `Region`, and `IMD Band`.
4. Click **Run Risk Prediction**.
5. The right-hand **Prediction Output** panel immediately displays:
   - Semi-circular **Risk Probability Gauge** and **Risk Level Badge** (`Low`, `Moderate`, `High`).
   - Confirmation banner showing the created/updated MongoDB student record and prediction log.
   - **Key Insights** and **Recommended Actions** tailored to the input metrics.

---

## 7. Prediction Results History & CSV Export

Open **Prediction Results** (`#predictions`) to audit historical evaluations:

- **Summary KPIs & Trend Chart:** Shows total logged predictions, High/Moderate/Low counts on the current page, and a chronological **Risk Trend Over Time** line chart.
- **Search & Filter:** Search by Student ID, region, education, or key factor, and filter by `High`, `Moderate`, or `Low` risk level.
- **Export CSV:** Click **Export CSV** to download `prediction_results_log.csv` with timestamps, student IDs, scores, risk probabilities, risk levels, and key factors.

---

## 8. Settings & Model Info

Open **Settings & Model Info** (`#settings`) to:
- Update your **Advisor Display Name** and adjust your local **Risk Alert Threshold** slider (`10%–90%`).
- Inspect the live **ML Model & Evaluation Metrics** fetched from `/api/v1/model-info` (Algorithm, OULAD dataset reference, Accuracy `85.26%`, Recall `83.12%`, Precision `89.52%`, F1 Score `86.20%`, risk thresholds, and the 13 input features).
