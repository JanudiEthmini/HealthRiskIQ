def calculate_premium(
    total_claims,
    incurred_claims,
    earned_exposure,
    trend_pct=6,
    projection_years=1,
    expense_pct=20,
    profit_pct=5
):
    if earned_exposure <= 0:
        raise ValueError("No exposure available for pricing.")

    if total_claims <= 0:
        raise ValueError("No claims available for pricing.")

    if expense_pct + profit_pct >= 100:
        raise ValueError(
            "Expenses and profit margin must total less than 100%."
        )

    frequency = total_claims / earned_exposure

    severity = incurred_claims / total_claims

    pure_premium = frequency * severity

    projected_premium = pure_premium * (
        1 + trend_pct / 100
    ) ** projection_years

    gross_premium = projected_premium / (
        1 - expense_pct / 100 - profit_pct / 100
    )

    monthly_premium = gross_premium / 12

    return {
        "claim_frequency": round(frequency, 4),
        "claim_severity": round(severity, 2),
        "pure_premium": round(pure_premium, 2),
        "projected_pure_premium": round(projected_premium, 2),
        "gross_annual_premium": round(gross_premium, 2),
        "monthly_premium": round(monthly_premium, 2),
        "trend_pct": trend_pct,
        "projection_years": projection_years,
        "expense_pct": expense_pct,
        "profit_pct": profit_pct
    }