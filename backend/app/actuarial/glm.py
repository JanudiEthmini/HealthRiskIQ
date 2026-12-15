import numpy as np


FEATURE_NAMES = [
    "Intercept",
    "Age",
    "Policy Year",
    "Standard Plan",
    "Premium Plan"
]


def design_matrix(df):
    return np.column_stack([
        np.ones(len(df)),
        (df["age"].to_numpy() - 40) / 10,
        df["policy_year"].to_numpy() - 2023,
        (df["plan"] == "Standard").astype(float),
        (df["plan"] == "Premium").astype(float)
    ])


def fit_glm(X, y, family, weights=None):

    y = np.asarray(y, dtype=float)

    if weights is None:
        weights = np.ones(len(y))

    weights = np.asarray(weights, dtype=float)

    beta = np.zeros(X.shape[1])
    beta[0] = np.log(np.average(y, weights=weights))

    def loss(b):
        eta = X @ b

        if np.any(np.abs(eta) > 50):
            return np.inf

        mu = np.exp(eta)

        if family == "poisson":
            return np.sum(weights * (mu - y * eta))

        return np.sum(weights * (y / mu + eta))

    for iteration in range(100):

        eta = X @ beta
        mu = np.exp(eta)

        if family == "poisson":
            working_weights = weights * mu
            score = X.T @ (weights * (y - mu))

        elif family == "gamma":
            working_weights = weights
            score = X.T @ (weights * (y / mu - 1))

        else:
            raise ValueError("Unsupported GLM family")

        information = X.T @ (
            working_weights[:, None] * X
        )

        step = np.linalg.solve(information, score)

        old_loss = loss(beta)
        scale = 1.0

        for _ in range(30):
            candidate = beta + scale * step

            if loss(candidate) <= (
                old_loss + 1e-10 * max(1, abs(old_loss))
            ):
                break

            scale *= 0.5
        else:
            raise RuntimeError("GLM optimization failed")

        change = np.max(np.abs(candidate - beta))
        beta = candidate

        if change < 1e-8:
            return beta

    raise RuntimeError("GLM did not converge")


def predict_glm(X, coefficients):
    return np.exp(X @ np.asarray(coefficients))