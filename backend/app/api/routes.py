
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.orm import Session
from fastapi import HTTPException
from app.actuarial.pricing import calculate_premium

from app.database import get_db
import json
import pandas as pd

from pathlib import Path

from app.actuarial.glm import (
    design_matrix,
    predict_glm
)
from app.actuarial.sensitivity import calculate_scenarios

router = APIRouter(
    prefix="/api",
    tags=["Insurance Analytics"]
)


# 1. Get members
@router.get("/members")
def get_members(
    db: Session = Depends(get_db),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0)
):
    query = text("""
        SELECT *
        FROM members
        ORDER BY member_id
        LIMIT :limit OFFSET :offset
    """)

    result = db.execute(
        query,
        {"limit": limit, "offset": offset}
    )

    return [dict(row) for row in result.mappings()]


# 2. Get policies
@router.get("/policies")
def get_policies(
    db: Session = Depends(get_db),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0)
):
    query = text("""
        SELECT *
        FROM policies
        ORDER BY policy_id
        LIMIT :limit OFFSET :offset
    """)

    result = db.execute(
        query,
        {"limit": limit, "offset": offset}
    )

    return [dict(row) for row in result.mappings()]


# 3. Get claims
@router.get("/claims")
def get_claims(
    db: Session = Depends(get_db),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0)
):
    query = text("""
        SELECT *
        FROM claims
        ORDER BY claim_id
        LIMIT :limit OFFSET :offset
    """)

    result = db.execute(
        query,
        {"limit": limit, "offset": offset}
    )

    return [dict(row) for row in result.mappings()]


# 4. Portfolio summary
@router.get("/summary")
def get_summary(
    year: int | None = None,
    plan: Literal[
        "Basic", "Standard", "Premium"
    ] | None = None,
    db: Session = Depends(get_db)
):
    query = text("""
        WITH claims_by_policy AS (
            SELECT
                policy_id,
                COUNT(*) AS claim_count,
                SUM(incurred_amount) AS incurred,
                SUM(paid_amount) AS paid,
                SUM(outstanding_amount) AS outstanding
            FROM claims
            GROUP BY policy_id
        ),
        totals AS (
            SELECT
                COUNT(DISTINCT p.member_id)
                    AS total_members,
                COUNT(*) AS total_policies,
                COALESCE(SUM(p.exposure_months), 0)
                    AS member_months,
                COALESCE(SUM(p.earned_exposure), 0)
                    AS earned_exposure,
                COALESCE(SUM(p.earned_premium), 0)
                    AS earned_premium,
                COALESCE(SUM(c.claim_count), 0)
                    AS total_claims,
                COALESCE(SUM(c.incurred), 0)
                    AS incurred_claims,
                COALESCE(SUM(c.paid), 0)
                    AS paid_claims,
                COALESCE(SUM(c.outstanding), 0)
                    AS outstanding_claims
            FROM policies p
            LEFT JOIN claims_by_policy c
                ON p.policy_id = c.policy_id
            WHERE
                (CAST(:year AS INTEGER) IS NULL
                 OR p.policy_year = :year)
                AND
                (CAST(:plan AS TEXT) IS NULL
                 OR p.plan = :plan)
        )
        SELECT
            *,
            ROUND(
                total_claims /
                NULLIF(earned_exposure, 0), 4
            ) AS claim_frequency,
            ROUND(
                incurred_claims /
                NULLIF(total_claims, 0), 2
            ) AS claim_severity,
            ROUND(
                incurred_claims /
                NULLIF(earned_exposure, 0), 2
            ) AS pure_premium,
            ROUND(
                incurred_claims /
                NULLIF(member_months, 0), 2
            ) AS pmpm_claim_cost,
            ROUND(
                100 * incurred_claims /
                NULLIF(earned_premium, 0), 2
            ) AS loss_ratio_pct
        FROM totals
    """)

    result = db.execute(
        query,
        {"year": year, "plan": plan}
    )

    return dict(result.mappings().one())

@router.get("/pricing")
def get_pricing(
    year: int = Query(2025, ge=2023, le=2025),
    plan: Literal["Basic", "Standard", "Premium"] | None = None,
    age_min: int = Query(18, ge=0),
    age_max: int = Query(100, le=120),
    trend_pct: float = Query(6, ge=-50, le=100),
    projection_years: int = Query(1, ge=0, le=10),
    expense_pct: float = Query(20, ge=0, lt=100),
    profit_pct: float = Query(5, ge=0, lt=100),
    db: Session = Depends(get_db)
):
    if age_min > age_max:
        raise HTTPException(
            status_code=422,
            detail="Minimum age cannot exceed maximum age."
        )

    query = text("""
        WITH claims_by_policy AS (
            SELECT
                policy_id,
                COUNT(*) AS claim_count,
                SUM(incurred_amount) AS incurred
            FROM claims
            GROUP BY policy_id
        )
        SELECT
            COALESCE(SUM(c.claim_count), 0) AS total_claims,
            COALESCE(SUM(c.incurred), 0) AS incurred_claims,
            COALESCE(SUM(p.earned_exposure), 0) AS earned_exposure
        FROM policies p
        LEFT JOIN claims_by_policy c
            ON p.policy_id = c.policy_id
        WHERE p.policy_year = :year
          AND (
              CAST(:plan AS TEXT) IS NULL
              OR p.plan = :plan
          )
          AND p.age BETWEEN :age_min AND :age_max
    """)

    result = db.execute(
        query,
        {
            "year": year,
            "plan": plan,
            "age_min": age_min,
            "age_max": age_max
        }
    ).mappings().one()

    try:
        pricing = calculate_premium(
            total_claims=int(result["total_claims"]),
            incurred_claims=float(result["incurred_claims"]),
            earned_exposure=float(result["earned_exposure"]),
            trend_pct=trend_pct,
            projection_years=projection_years,
            expense_pct=expense_pct,
            profit_pct=profit_pct
        )
    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    return {
        "year": year,
        "plan": plan or "All Plans",
        "age_min": age_min,
        "age_max": age_max,
        "total_claims": int(result["total_claims"]),
        "earned_exposure": float(result["earned_exposure"]),
        "warning": (
            "Limited historical data"
            if result["total_claims"] < 30
            else None
        ),
        **pricing
    }

@router.get("/predict")
def predict_risk(
    age: int = Query(40, ge=18, le=100),
    plan: Literal["Basic", "Standard", "Premium"] = "Standard",
    year: int = Query(2025, ge=2023, le=2030)
):
    model_path = (
        Path(__file__).resolve().parents[1]
        / "models"
        / "glm_models.json"
    )

    if not model_path.exists():
        raise HTTPException(
            status_code=503,
            detail="Predictive models have not been trained."
        )

    with open(model_path, "r", encoding="utf-8") as file:
        models = json.load(file)

    input_data = pd.DataFrame([{
        "age": age,
        "plan": plan,
        "policy_year": year
    }])

    X = design_matrix(input_data)

    frequency = float(
        predict_glm(X, models["frequency"])[0]
    )

    severity = float(
        predict_glm(X, models["severity"])[0]
    )

    expected_cost = frequency * severity

    return {
        "age": age,
        "plan": plan,
        "year": year,
        "predicted_frequency": round(frequency, 4),
        "predicted_severity": round(severity, 2),
        "expected_annual_claim_cost": round(expected_cost, 2),
        "expected_monthly_claim_cost": round(
            expected_cost / 12, 2
        ),
        "model": "Poisson-Gamma GLM"
    }

@router.get("/model-metrics")
def get_model_metrics():

    path = (
        Path(__file__).resolve().parents[3]
        / "data"
        / "processed"
        / "model_metrics.csv"
    )

    if not path.exists():
        raise HTTPException(
            status_code=404,
            detail="Model metrics not available."
        )

    df = pd.read_csv(path)

    return df.to_dict(orient="records")[0]

@router.get("/model-validation")
def get_model_validation():

    path = (
        Path(__file__).resolve().parents[3]
        / "data"
        / "processed"
        / "risk_predictions.csv"
    )

    if not path.exists():
        raise HTTPException(
            status_code=404,
            detail="Risk predictions not available."
        )

    df = pd.read_csv(path)

    df["absolute_error"] = (
        df["predicted_incurred"] -
        df["total_incurred"]
    ).abs()

    result = df.groupby("plan").agg(
        actual_claims=("total_incurred", "sum"),
        predicted_claims=("predicted_incurred", "sum"),
        absolute_error=("absolute_error", "sum")
    ).reset_index()

    result["difference"] = (
        result["predicted_claims"] -
        result["actual_claims"]
    )

    denominator = result["actual_claims"].replace(0, float("nan"))

    result["WAPE_pct"] = (
        result["absolute_error"] / denominator
    ) * 100

    result["Bias_pct"] = (
        result["difference"] / denominator
    ) * 100

    result = result.round(2)

    return result.astype(object).where(
        pd.notna(result), None
    ).to_dict(orient="records")

@router.get("/scenarios")
def get_scenarios(
    year: int = Query(2025, ge=2023, le=2025),
    plan: Literal["Basic", "Standard", "Premium"] | None = None,
    trend_pct: float = Query(6, ge=-20, le=40),
    trend_shock_pct: float = Query(3, ge=0, le=20),
    frequency_shock_pct: float = Query(10, ge=0, le=50),
    projection_years: int = Query(1, ge=1, le=5),
    expense_pct: float = Query(20, ge=0, lt=100),
    profit_pct: float = Query(5, ge=0, lt=100),
    db: Session = Depends(get_db)
):
    summary = get_summary(
        year=year,
        plan=plan,
        db=db
    )

    exposure = float(summary["earned_exposure"] or 0)

    claims = int(summary["total_claims"] or 0)

    incurred = float(summary["incurred_claims"] or 0)

    if exposure <= 0 or claims <= 0:
        raise HTTPException(
            status_code=422,
            detail="Insufficient historical claims data."
        )

    try:
        results = calculate_scenarios(
            frequency=claims / exposure,
            severity=incurred / claims,
            trend_pct=trend_pct,
            trend_shock_pct=trend_shock_pct,
            frequency_shock_pct=frequency_shock_pct,
            projection_years=projection_years,
            expense_pct=expense_pct,
            profit_pct=profit_pct
        )

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    return results

@router.get("/trend")
def get_medical_trend(
    plan: Literal["Basic", "Standard", "Premium"] | None = None,
    db: Session = Depends(get_db)
):
    results = []

    previous_severity = None

    for year in [2023, 2024, 2025]:

        summary = get_summary(
            year=year,
            plan=plan,
            db=db
        )

        exposure = float(
            summary["earned_exposure"] or 0
        )

        claims = int(
            summary["total_claims"] or 0
        )

        incurred = float(
            summary["incurred_claims"] or 0
        )

        severity = incurred / claims if claims > 0 else None

        frequency = claims / exposure if exposure > 0 else None

        pure_premium = (
            incurred / exposure if exposure > 0 else None
        )

        severity_change = None

        if severity is not None and previous_severity:
            severity_change = (
                severity / previous_severity - 1
            ) * 100

        results.append({
            "year": year,
            "total_claims": claims,
            "incurred_claims": round(incurred, 2),
            "claim_frequency": (
                round(frequency, 4)
                if frequency is not None else None
            ),
            "claim_severity": (
                round(severity, 2)
                if severity is not None else None
            ),
            "pure_premium": (
                round(pure_premium, 2)
                if pure_premium is not None else None
            ),
            "severity_growth_pct": (
                round(severity_change, 2)
                if severity_change is not None else None
            )
        })

        previous_severity = severity

    return results

@router.get("/claims-analysis")
def get_claims_analysis(
    year: int = Query(2025, ge=2023, le=2025),
    plan: Literal["Basic", "Standard", "Premium"] | None = None,
    db: Session = Depends(get_db)
):
    parameters = {
        "year": year,
        "plan": plan
    }

    type_query = text("""
        SELECT
            c.claim_type,
            COUNT(*) AS claim_count,
            SUM(c.incurred_amount) AS incurred,
            SUM(c.paid_amount) AS paid,
            SUM(c.outstanding_amount) AS outstanding,
            ROUND(AVG(c.incurred_amount), 2) AS average_severity
        FROM claims c
        JOIN policies p
            ON c.policy_id = p.policy_id
        WHERE p.policy_year = :year
          AND (
              CAST(:plan AS TEXT) IS NULL
              OR p.plan = :plan
          )
        GROUP BY c.claim_type
        ORDER BY incurred DESC
    """)

    monthly_query = text("""
        SELECT
            EXTRACT(MONTH FROM c.claim_date)::int AS month,
            COUNT(*) AS claim_count,
            SUM(c.incurred_amount) AS incurred
        FROM claims c
        JOIN policies p
            ON c.policy_id = p.policy_id
        WHERE p.policy_year = :year
          AND (
              CAST(:plan AS TEXT) IS NULL
              OR p.plan = :plan
          )
        GROUP BY month
        ORDER BY month
    """)

    by_type = db.execute(
        type_query, parameters
    ).mappings().all()

    monthly = db.execute(
        monthly_query, parameters
    ).mappings().all()

    summary = get_summary(
        year=year,
        plan=plan,
        db=db
    )

    return {
        "summary": summary,
        "by_type": [dict(row) for row in by_type],
        "monthly": [dict(row) for row in monthly]
    }