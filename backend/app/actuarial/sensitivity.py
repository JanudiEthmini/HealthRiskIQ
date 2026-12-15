def calculate_scenarios(
    frequency,
    severity,
    trend_pct=6,
    trend_shock_pct=3,
    frequency_shock_pct=10,
    projection_years=1,
    expense_pct=20,
    profit_pct=5
):
    if expense_pct + profit_pct >= 100:
        raise ValueError(
            "Expenses and profit must total less than 100%."
        )

    scenarios = [
        ("Base Case", trend_pct, 0),
        ("Lower Inflation", trend_pct - trend_shock_pct, 0),
        ("Higher Inflation", trend_pct + trend_shock_pct, 0),
        ("Lower Frequency", trend_pct, -frequency_shock_pct),
        ("Higher Frequency", trend_pct, frequency_shock_pct),
        (
            "Adverse Scenario",
            trend_pct + trend_shock_pct,
            frequency_shock_pct
        )
    ]

    denominator = (
        1 - expense_pct / 100 - profit_pct / 100
    )

    base_premium = (
        frequency * severity *
        (1 + trend_pct / 100) ** projection_years
    ) / denominator

    results = []

    for name, trend, frequency_change in scenarios:

        adjusted_frequency = frequency * (
            1 + frequency_change / 100
        )

        adjusted_severity = severity * (
            1 + trend / 100
        ) ** projection_years

        pure_premium = (
            adjusted_frequency * adjusted_severity
        )

        gross_premium = pure_premium / denominator

        difference = gross_premium - base_premium

        difference_pct = (
            difference / base_premium * 100
            if base_premium > 0 else None
        )

        results.append({
            "scenario": name,
            "medical_inflation_pct": trend,
            "frequency_change_pct": frequency_change,
            "adjusted_frequency": round(adjusted_frequency, 4),
            "adjusted_severity": round(adjusted_severity, 2),
            "pure_premium": round(pure_premium, 2),
            "gross_premium": round(gross_premium, 2),
            "premium_change": round(difference, 2),
            "premium_change_pct": (
                round(difference_pct, 2)
                if difference_pct is not None else None
            )
        })

    return results