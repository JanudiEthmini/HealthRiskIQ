import unittest
import numpy as np

from app.actuarial.pricing import calculate_premium
from app.actuarial.sensitivity import calculate_scenarios
from app.actuarial.glm import fit_glm, predict_glm


class TestPremiumPricing(unittest.TestCase):

    def test_frequency(self):

        result = calculate_premium(
            total_claims=150,
            incurred_claims=3000000,
            earned_exposure=100
        )

        self.assertAlmostEqual(
            result["claim_frequency"], 1.5
        )


    def test_pure_premium(self):

        result = calculate_premium(
            total_claims=150,
            incurred_claims=3000000,
            earned_exposure=100
        )

        self.assertAlmostEqual(
            result["pure_premium"], 30000
        )


    def test_gross_premium(self):

        result = calculate_premium(
            total_claims=150,
            incurred_claims=3000000,
            earned_exposure=100,
            trend_pct=6,
            expense_pct=20,
            profit_pct=5
        )

        self.assertAlmostEqual(
            result["gross_annual_premium"], 42400
        )


    def test_zero_exposure(self):

        with self.assertRaises(ValueError):

            calculate_premium(
                total_claims=150,
                incurred_claims=3000000,
                earned_exposure=0
            )


    def test_invalid_expenses(self):

        with self.assertRaises(ValueError):

            calculate_premium(
                total_claims=150,
                incurred_claims=3000000,
                earned_exposure=100,
                expense_pct=80,
                profit_pct=20
            )


class TestSensitivity(unittest.TestCase):

    def test_base_scenario(self):

        results = calculate_scenarios(
            frequency=1.5,
            severity=20000
        )

        base = next(
            row for row in results
            if row["scenario"] == "Base Case"
        )

        self.assertAlmostEqual(
            base["gross_premium"], 42400
        )


    def test_adverse_scenario(self):

        results = calculate_scenarios(
            frequency=1.5,
            severity=20000
        )

        adverse = next(
            row for row in results
            if row["scenario"] == "Adverse Scenario"
        )

        self.assertAlmostEqual(
            adverse["gross_premium"], 47960
        )


class TestGLM(unittest.TestCase):

    def test_poisson_model(self):

        X = np.ones((3, 1))

        y = np.array([1, 2, 3])

        beta = fit_glm(X, y, "poisson")

        predictions = predict_glm(X, beta)

        np.testing.assert_allclose(
            predictions,
            [2, 2, 2],
            rtol=1e-6
        )


    def test_gamma_model(self):

        X = np.ones((3, 1))

        y = np.array([100, 200, 300])

        beta = fit_glm(X, y, "gamma")

        predictions = predict_glm(X, beta)

        np.testing.assert_allclose(
            predictions,
            [200, 200, 200],
            rtol=1e-6
        )


if __name__ == "__main__":
    unittest.main()