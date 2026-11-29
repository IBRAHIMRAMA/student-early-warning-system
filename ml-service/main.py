from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

MODEL_PATH = Path(__file__).resolve().parent / "model.joblib"

NUMERICAL_FEATURES = [
    "num_of_prev_attempts",
    "studied_credits",
    "avg_score",
    "min_score",
    "max_score",
    "num_assessments",
    "avg_submission_delay",
]

CATEGORICAL_FEATURES = [
    "gender",
    "region",
    "highest_education",
    "imd_band",
    "age_band",
    "disability",
]

FEATURE_COLUMNS = NUMERICAL_FEATURES + CATEGORICAL_FEATURES


class StudentFeatures(BaseModel):
    """Input features expected by the student risk prediction pipeline."""

    num_of_prev_attempts: int
    studied_credits: int
    avg_score: float
    min_score: float
    max_score: float
    num_assessments: int
    avg_submission_delay: float
    gender: str
    region: str
    highest_education: str
    imd_band: str
    age_band: str
    disability: str


class HealthResponse(BaseModel):
    """Health check response schema."""

    status: str
    model_loaded: bool


class PredictionResponse(BaseModel):
    """Prediction response schema."""

    prediction: int
    risk_probability: float


def _load_model(model_path: Path) -> Any:
    """Load the serialized scikit-learn pipeline from disk."""
    if not model_path.exists():
        raise FileNotFoundError(f"Model file not found at {model_path}")
    return joblib.load(model_path)


def _get_class_one_probability(model: Any, probabilities: Any) -> float:
    """Extract the predicted probability for class 1."""
    classes = list(getattr(model, "classes_", []))
    if 1 in classes:
        return float(probabilities[classes.index(1)])
    return float(probabilities[1])


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load the ML pipeline once on application startup."""
    app.state.model = _load_model(MODEL_PATH)
    yield
    app.state.model = None


app = FastAPI(title="Student Early Warning ML Service", lifespan=lifespan)


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return service health status and whether the model is loaded."""
    model_loaded = getattr(app.state, "model", None) is not None
    return HealthResponse(status="ok", model_loaded=model_loaded)


@app.post("/predict", response_model=PredictionResponse)
def predict(features: StudentFeatures) -> PredictionResponse:
    """Run risk prediction for a single student feature payload."""
    model = getattr(app.state, "model", None)
    if model is None:
        raise HTTPException(status_code=503, detail="Model is not loaded")

    input_df = pd.DataFrame([features.model_dump()], columns=FEATURE_COLUMNS)
    prediction = int(model.predict(input_df)[0])
    probabilities = model.predict_proba(input_df)[0]
    risk_probability = _get_class_one_probability(model, probabilities)

    return PredictionResponse(
        prediction=prediction,
        risk_probability=risk_probability,
    )
