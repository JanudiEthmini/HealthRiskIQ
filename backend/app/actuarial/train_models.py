from pathlib import Path
import json

import numpy as np
import pandas as pd

from app.actuarial.glm import (
    design_matrix,
    fit_glm,
    predict_glm,
    FEATURE_NAMES
)


# 1. Define paths

ROOT = Path(__file__).resolve().parents[3]

RAW = ROOT / "data" / "raw"
PROCESSED = ROOT / "data" / "processed"
MODELS = ROOT / "backend" / "app" / "models"

PROCESSED.mkdir(parents=True, exist_ok=True)
MODELS.mkdir(parents=True, exist_ok=True)


# 2. Load data

policies = pd.read_csv(RAW / "policies.csv")
claims = pd.read_csv(RAW / "claims.csv")


# 3. Aggregate claims

claim_summary = claims.groupby(
    "policy_id"
).agg(
    claim_count=("claim_id", "count"),
    total_incurred=("incurred_amount", "sum")
).reset_index()

df = policies.merge(
    claim_summary,
    on="policy_id",
    how="left",
    validate="one_to_one"
)

df[["claim_count", "total_incurred"]] = (
    df[["claim_count", "total_incurred"]].fillna(0)
)

df = df[df["earned_exposure"] > 0].copy()

df["claim_frequency"] = (
    df["claim_count"] / df["earned_exposure"]
)


# 4. Training and testing split

train = df[df["policy_year"] < 2025].copy()

test = df[df["policy_year"] == 2025].copy()


# 5. Train Poisson frequency model

frequency_coefficients = fit_glm(
    X=design_matrix(train),
    y=train["claim_frequency"],
    family="poisson",
    weights=train["earned_exposure"]
)

print("Poisson frequency model trained.")


# 6. Prepare severity data

severity_data = claims.merge(
    policies[[
        "policy_id",
        "age",
        "plan",
        "policy_year"
    ]],
    on="policy_id",
    validate="many_to_one"
)

severity_train = severity_data[
    (severity_data["policy_year"] < 2025) &
    (severity_data["incurred_amount"] > 0)
].copy()


# 7. Train Gamma severity model

severity_coefficients = fit_glm(
    X=design_matrix(severity_train),
    y=severity_train["incurred_amount"],
    family="gamma"
)

print("Gamma severity model trained.")


# 8. Generate predictions

X_test = design_matrix(test)

test["predicted_frequency"] = predict_glm(
    X_test,
    frequency_coefficients
)

test["predicted_severity"] = predict_glm(
    X_test,
    severity_coefficients
)

test["predicted_pure_premium"] = (
    test["predicted_frequency"] *
    test["predicted_severity"]
)

test["predicted_claim_count"] = (
    test["predicted_frequency"] *
    test["earned_exposure"]
)

test["predicted_incurred"] = (
    test["predicted_pure_premium"] *
    test["earned_exposure"]
)


# 9. Calculate performance metrics

actual = test["total_incurred"].to_numpy()
predicted = test["predicted_incurred"].to_numpy()

error = predicted - actual

mae = np.mean(np.abs(error))

rmse = np.sqrt(np.mean(error ** 2))

wape = (
    np.sum(np.abs(error)) /
    np.sum(actual)
) * 100

bias = (
    np.sum(error) /
    np.sum(actual)
) * 100


metrics = pd.DataFrame([{
    "model": "Poisson-Gamma GLM",
    "test_year": 2025,
    "MAE": round(mae, 2),
    "RMSE": round(rmse, 2),
    "WAPE_pct": round(wape, 2),
    "Bias_pct": round(bias, 2),
    "Actual_Claims": round(actual.sum(), 2),
    "Predicted_Claims": round(predicted.sum(), 2)
}])


# 10. Save predictions and metrics

test.to_csv(
    PROCESSED / "risk_predictions.csv",
    index=False
)

metrics.to_csv(
    PROCESSED / "model_metrics.csv",
    index=False
)


# 11. Save fitted model coefficients

model_data = {
    "features": FEATURE_NAMES,
    "training_years": [2023, 2024],
    "frequency": frequency_coefficients.tolist(),
    "severity": severity_coefficients.tolist()
}

with open(
    MODELS / "glm_models.json",
    "w",
    encoding="utf-8"
) as file:
    json.dump(model_data, file, indent=4)


# 12. Display results

print("\nTraining completed successfully!")

print("\nMODEL PERFORMANCE")

print(metrics.to_string(index=False))

print("\nModels and predictions saved successfully!")