# REST API Reference — StudentRisk

The StudentRisk backend exposes a RESTful JSON API under `/api/v1`, served by Node.js + Express (`PORT=5000` locally, `PORT=7860` on Hugging Face Spaces).

> **Interactive Swagger UI:**  
> Live interactive OpenAPI 3.0 documentation is automatically served at **`/api-docs`** (e.g., `http://127.0.0.1:5000/api-docs`), where you can inspect schemas and execute requests directly in your browser.

---

## Authentication & Error Conventions

### JWT Bearer Authentication
All application endpoints (except `/api/v1/health`, `/api/v1/auth/register`, and `/api/v1/auth/login`) are protected by the `protect` middleware (`backend/src/middlewares/authMiddleware.js`). Include the JWT returned on login/registration in the `Authorization` header:

```http
Authorization: Bearer <your_jwt_token>
```

### Standard Error Responses
Errors are returned in a consistent JSON structure via `errorHandler.js` and validation middlewares:

- **400 Validation Error (Joi / Input Check):**
  ```json
  {
    "error": "Validation Error",
    "details": ["\"avg_score\" must be less than or equal to 100"]
  }
  ```
- **401 Unauthorized:**
  ```json
  {
    "error": "Unauthorized",
    "message": "Authentication token is missing. Please sign in."
  }
  ```
- **404 Not Found / 503 Service Unavailable:**
  ```json
  {
    "error": "Not Found",
    "message": "Student with id \"STU-9999\" was not found"
  }
  ```

---

## 1. System & Model Metadata

### `GET /api/v1/health`
Check Node.js server uptime, MongoDB Atlas connection state, and FastAPI ML service reachability. **Public.**

- **Response `200 OK` (or `503 Service Unavailable` if degraded):**
  ```json
  {
    "status": "ok",
    "timestamp": "2026-12-23T08:00:00.000Z",
    "services": {
      "node": { "status": "ok", "uptime_seconds": 142 },
      "mongodb": { "status": "connected", "connected": true },
      "ml_service": {
        "reachable": true,
        "url": "http://127.0.0.1:8000/health",
        "status": "ok",
        "model_loaded": true
      }
    }
  }
  ```

### `GET /api/v1/model-info`
Retrieve metadata, evaluation metrics, risk thresholds, and expected feature names for the OULAD-trained Random Forest model. **Protected (JWT).**

- **Response `200 OK`:**
  ```json
  {
    "model_name": "StudentRisk Early Warning Classifier",
    "algorithm": "Random Forest Classifier",
    "dataset": "Open University Learning Analytics Dataset (OULAD)",
    "target": "is_at_risk (0 = Safe, 1 = At-Risk)",
    "metrics": {
      "accuracy": 0.8526,
      "recall": 0.8312,
      "precision": 0.8952,
      "f1_score": 0.862,
      "accuracy_percentage": "85.26%",
      "recall_percentage": "83.12%",
      "precision_percentage": "89.52%",
      "f1_percentage": "86.20%"
    },
    "risk_thresholds": {
      "Low": "< 0.40",
      "Moderate": "0.40 - 0.70",
      "High": "> 0.70"
    },
    "features": {
      "numerical": [
        "num_of_prev_attempts",
        "studied_credits",
        "avg_score",
        "min_score",
        "max_score",
        "num_assessments",
        "avg_submission_delay"
      ],
      "categorical": [
        "gender",
        "region",
        "highest_education",
        "imd_band",
        "age_band",
        "disability"
      ]
    }
  }
  ```

---

## 2. Authentication Endpoints

### `POST /api/v1/auth/register`
Register a new advisor account (or admin account when invoked with an authenticated `admin` Bearer JWT) and receive a signed JWT. **Public (uses `optionalProtect` middleware).**

- **Request Body:**
  ```json
  {
    "name": "Dr. Ebrahim Ramadan",
    "email": "advisor@university.edu",
    "password": "Advisor@2026",
    "department": "Computer Science",
    "role": "advisor"
  }
  ```
  *(Required: `name` [2–80 chars], `email`, `password` [min 6 chars]. Optional: `department`, `role` [`advisor` | `admin` — explicit role assignment is restricted to authenticated `admin` callers; all public registrations default to `advisor`].)*

- **Response `201 Created`:**
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "67691234abcd5678ef901234",
      "name": "Dr. Ebrahim Ramadan",
      "email": "advisor@university.edu",
      "role": "advisor",
      "department": "Computer Science"
    }
  }
  ```
- **Error `409 Conflict`:** Returned if `email` is already registered.

### `POST /api/v1/auth/login`
Authenticate an existing advisor with email and password. **Public.**

- **Request Body:**
  ```json
  {
    "email": "advisor@university.edu",
    "password": "Advisor@2026"
  }
  ```
- **Response `200 OK`:** Same `{ token, user }` payload as registration.
- **Error `401 Unauthorized`:** Invalid email or password.

### `GET /api/v1/auth/me`
Return the currently authenticated advisor's profile. **Protected (JWT).**

- **Response `200 OK`:**
  ```json
  {
    "user": {
      "id": "67691234abcd5678ef901234",
      "name": "Dr. Ebrahim Ramadan",
      "email": "advisor@university.edu",
      "role": "advisor",
      "department": "Computer Science"
    }
  }
  ```

---

## 3. Cohort Dashboard & Student Endpoints

### `GET /api/v1/dashboard/stats`
Aggregate live cohort metrics, top risk factors, highest-risk students requiring attention, and the 5 most recent predictions. **Protected (JWT).**

- **Response `200 OK`:**
  ```json
  {
    "total_students": 25,
    "at_risk_count": 10,
    "safe_count": 15,
    "risk_ratio": 0.4,
    "average_score": 68.42,
    "top_risk_factors": [
      { "factor": "Frequent late assignment submissions", "count": 6 }
    ],
    "students_requiring_attention": [
      {
        "student_id": "STU-1002",
        "name": "Liam OConnor",
        "avg_score": 38.3,
        "risk_probability": 0.88,
        "risk_level": "High",
        "is_at_risk": true,
        "key_factors": ["Critically low average assessment score"],
        "recommendations": ["Schedule immediate 1-on-1 academic coaching and tutoring"]
      }
    ],
    "recent_predictions": []
  }
  ```

### `GET /api/v1/students`
List students sorted by highest `risk_probability` descending, with search, filtering, and pagination. **Protected (JWT).**

- **Query Parameters:**
  | Parameter | Type | Description |
  |---|---|---|
  | `search` | string | Case-insensitive match on `student_id` or `name` |
  | `risk_status` | string | `at-risk`, `safe`, `Low`, `Moderate`, or `High` |
  | `age_band` | string | `0-35`, `35-55`, `55<=` (also accepts UI strings like `18-25`) |
  | `education` | string | OULAD or UI string (e.g., `HE Qualification`, `Bachelor's`, `High School`) |
  | `page` | integer | Page number (default: `1`) |
  | `limit` | integer | Items per page, max `100` (default: `10`) |

- **Response `200 OK`:**
  ```json
  {
    "data": [
      {
        "student_id": "STU-1002",
        "name": "Liam OConnor",
        "gender": "M",
        "age_band": "0-35",
        "highest_education": "Lower Than A Level",
        "avg_score": 38.3,
        "is_at_risk": true,
        "risk_probability": 0.88,
        "risk_level": "High"
      }
    ],
    "pagination": {
      "total": 25,
      "page": 1,
      "limit": 10,
      "total_pages": 3
    }
  }
  ```

### `GET /api/v1/students/:id`
Retrieve the complete profile for a single student by `student_id` (e.g., `STU-1001`) or MongoDB `_id`. **Protected (JWT).**

- **Response `200 OK`:** Full `Student` document including `assessment_history`, `key_factors`, `recommendations`, and `interventions`.
- **Error `404 Not Found`:** Returned if no matching student exists.

---

## 4. Intervention Log Endpoints

### `POST /api/v1/students/:studentId/interventions`
Append a new advisor intervention entry to a student's `interventions` array. The `advisorName` is automatically populated from `req.user.name` and initial `status` is set to `"Pending"`. **Protected (JWT).**

- **Request Body:**
  ```json
  {
    "actionType": "1-on-1 Advising Session",
    "note": "Met with student to create a weekly coursework catch-up schedule."
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "intervention": {
      "_id": "67695678abcd1234ef909999",
      "actionType": "1-on-1 Advising Session",
      "note": "Met with student to create a weekly coursework catch-up schedule.",
      "status": "Pending",
      "advisorName": "Dr. Ebrahim Ramadan",
      "createdAt": "2026-12-23T08:15:00.000Z"
    },
    "interventions": []
  }
  ```

### `PATCH /api/v1/students/:studentId/interventions/:interventionId`
Toggle an intervention's `status` between `"Pending"` and `"Completed"`, or set it explicitly via the request body. **Protected (JWT).**

- **Request Body (Optional):**
  ```json
  {
    "status": "Completed"
  }
  ```
  *(If omitted, the status toggles automatically.)*
- **Response `200 OK`:**
  ```json
  {
    "intervention": {
      "_id": "67695678abcd1234ef909999",
      "actionType": "1-on-1 Advising Session",
      "note": "Met with student to create a weekly coursework catch-up schedule.",
      "status": "Completed",
      "advisorName": "Dr. Ebrahim Ramadan",
      "createdAt": "2026-12-23T08:15:00.000Z"
    },
    "interventions": []
  }
  ```

---

## 5. ML Prediction Endpoints

### `POST /api/v1/predict`
Validate and normalize student features, call the Python FastAPI `/predict` service, classify risk (`Low` / `Moderate` / `High`), generate explainable factors and recommendations, upsert the `Student` document, and log the inference in `PredictionLog`. **Protected (JWT).**

- **Request Body Schema (`validateStudent.js`):**
  ```json
  {
    "student_id": "STU-1026",
    "name": "Alice Johnson",
    "gender": "Female",
    "disability": "No",
    "highest_education": "Bachelor's",
    "age_band": "18-25",
    "region": "East Anglian Region",
    "imd_band": "20-30%",
    "studied_credits": 60,
    "num_of_prev_attempts": 0,
    "avg_score": 75.5,
    "min_score": 60.0,
    "max_score": 90.0,
    "num_assessments": 5,
    "avg_submission_delay": 0.0
  }
  ```
  - `student_id` & `name`: Optional (if `student_id` is omitted, a sequential `STU-XXXX` ID is generated).
  - `region` & `imd_band`: Optional (default to `"East Anglian Region"` and `"20-30%"`).
  - Accepts both UI-friendly strings (`"Male"`, `"No"`, `"Bachelor's"`, `"18-25"`) and raw OULAD codes (`"M"`, `"N"`, `"HE Qualification"`, `"0-35"`).

- **Response `200 OK`:**
  ```json
  {
    "prediction_log_id": "67698888abcd1234ef901111",
    "student_id": "STU-1026",
    "student_name": "Alice Johnson",
    "student_updated": true,
    "student": { "...": "Full updated Student document" },
    "input_features": { "...": "Normalized 13 OULAD features" },
    "prediction": 0,
    "is_at_risk": false,
    "risk_probability": 0.184,
    "risk_level": "Low",
    "key_factors": [
      "Consistent assessment scores above passing threshold",
      "On-time or early assignment submissions"
    ],
    "recommendations": [
      "Maintain current study schedule and encourage continued engagement"
    ],
    "createdAt": "2026-12-23T08:20:00.000Z"
  }
  ```

### `GET /api/v1/predictions`
Retrieve paginated prediction audit logs sorted newest-first. **Protected (JWT).**

- **Query Parameters:**
  | Parameter | Type | Description |
  |---|---|---|
  | `search` | string | Matches `student_id`, `risk_level`, `key_factors`, `region`, or `highest_education` |
  | `risk_level` | string | `Low`, `Moderate`, or `High` |
  | `page` | integer | Page number (default: `1`) |
  | `limit` | integer | Items per page, max `100` (default: `10`) |

- **Response `200 OK`:** `{ data: [...], pagination: { total, page, limit, total_pages } }`.

---

## 6. Direct Python ML Microservice Endpoints (Internal Port `8000`)

The FastAPI service (`ml-service/main.py`) exposes two internal endpoints consumed by the Node.js gateway:

- **`GET /health`** → Returns `{ "status": "ok", "model_loaded": true }`.
- **`POST /predict`** → Accepts the 13 normalized OULAD features (`StudentFeatures`) and returns `{ "prediction": 0 | 1, "risk_probability": float }`.
