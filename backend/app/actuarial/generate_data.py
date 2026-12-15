
from pathlib import Path

import numpy as np
import pandas as pd

# 1. Configuration
rng = np.random.default_rng(42)

ROOT = Path(__file__).resolve().parents[3]
DATA_DIR = ROOT / "data" / "raw"
DATA_DIR.mkdir(parents=True, exist_ok=True)

N_MEMBERS = 1000
YEARS = [2023, 2024, 2025]

members = []
policies = []
claims = []

plans = ["Basic", "Standard", "Premium"]
regions = ["Western", "Central", "Southern", "Other"]

plan_frequency = {
    "Basic": 0.8,
    "Standard": 1.0,
    "Premium": 1.2
}

plan_severity = {
    "Basic": 0.8,
    "Standard": 1.0,
    "Premium": 1.3
}

# 2. Generate synthetic members
for i in range(1, N_MEMBERS + 1):

    member_id = f"M{i:04d}"

    age_2023 = int(rng.integers(18, 66))
    birth_year = 2023 - age_2023

    plan = str(rng.choice(
        plans,
        p=[0.40, 0.40, 0.20]
    ))

    region = str(rng.choice(regions))

    members.append({
        "member_id": member_id,
        "birth_year": birth_year,
        "region": region
    })

    # 3. Generate annual policy records
    for year in YEARS:

        policy_id = f"P{i:04d}-{year}"
        age = year - birth_year

        exposure_months = int(rng.choice(
            [6, 9, 12],
            p=[0.10, 0.10, 0.80]
        ))

        exposure_years = exposure_months / 12

        start_date = pd.Timestamp(
            year=year, month=1, day=1
        )

        end_exclusive = start_date + pd.DateOffset(
            months=exposure_months
        )

        end_date = end_exclusive - pd.Timedelta(days=1)

        # Expected annual claim frequency
        age_factor = 1 + 0.015 * (age - 18)

        expected_frequency = (
            1.2
            * age_factor
            * plan_frequency[plan]
        )

        # Medical cost trend: 6% per year
        trend_factor = 1.06 ** (year - 2023)

        expected_severity = (
            18000
            * plan_severity[plan]
            * trend_factor
        )

        pure_premium = (
            expected_frequency * expected_severity
        )

        # 20% expense loading and 5% profit margin
        annual_premium = pure_premium / (1 - 0.20 - 0.05)

        earned_premium = (
            annual_premium * exposure_years
        )

        policies.append({
            "policy_id": policy_id,
            "member_id": member_id,
            "policy_year": year,
            "age": age,
            "plan": plan,
            "start_date": start_date.date(),
            "end_date": end_date.date(),
            "exposure_months": exposure_months,
            "earned_exposure": exposure_years,
            "annual_premium": round(annual_premium, 2),
            "earned_premium": round(earned_premium, 2)
        })

        # 4. Simulate claim frequency
        number_of_claims = rng.poisson(
            expected_frequency * exposure_years
        )

        # 5. Simulate individual claims
        for _ in range(number_of_claims):

            claim_id = f"C{len(claims) + 1:06d}"

            claim_type = str(rng.choice(
                ["Outpatient", "Inpatient", "Diagnostic"],
                p=[0.60, 0.20, 0.20]
            ))

            # Gamma-distributed claim severity
            shape = 2.0
            scale = expected_severity / shape

            incurred_amount = round(
                float(rng.gamma(shape, scale)), 2
            )

            # Simulate full or partial settlement
            if rng.random() < 0.70:
                paid_amount = incurred_amount
            else:
                paid_amount = round(
                    incurred_amount * rng.uniform(0.20, 0.90),
                    2
                )

            outstanding_amount = round(
                incurred_amount - paid_amount, 2
            )

            coverage_days = (
                end_exclusive - start_date
            ).days

            claim_date = start_date + pd.Timedelta(
                days=int(rng.integers(0, coverage_days))
            )

            claims.append({
                "claim_id": claim_id,
                "policy_id": policy_id,
                "claim_date": claim_date.date(),
                "claim_type": claim_type,
                "incurred_amount": incurred_amount,
                "paid_amount": paid_amount,
                "outstanding_amount": outstanding_amount
            })

# 6. Convert to DataFrames
members_df = pd.DataFrame(members)
policies_df = pd.DataFrame(policies)
claims_df = pd.DataFrame(claims)

# 7. Basic data validation
assert members_df["member_id"].is_unique
assert policies_df["policy_id"].is_unique
assert claims_df["claim_id"].is_unique

assert policies_df["member_id"].isin(
    members_df["member_id"]
).all()

assert claims_df["policy_id"].isin(
    policies_df["policy_id"]
).all()

assert np.allclose(
    claims_df["incurred_amount"],
    claims_df["paid_amount"] +
    claims_df["outstanding_amount"]
)

# 8. Export datasets
members_df.to_csv(
    DATA_DIR / "members.csv", index=False
)

policies_df.to_csv(
    DATA_DIR / "policies.csv", index=False
)

claims_df.to_csv(
    DATA_DIR / "claims.csv", index=False
)

# 9. Display summary
print("HealthRiskIQ synthetic data generated successfully.")
print(f"Members: {len(members_df):,}")
print(f"Policies: {len(policies_df):,}")
print(f"Claims: {len(claims_df):,}")
print("Data validation passed.")
print(f"Files saved in: {DATA_DIR}")
