
-- 1. Members table
CREATE TABLE IF NOT EXISTS members (
    member_id VARCHAR(20) PRIMARY KEY,
    birth_year INTEGER NOT NULL,
    region VARCHAR(50) NOT NULL
);

-- 2. Policies table
CREATE TABLE IF NOT EXISTS policies (
    policy_id VARCHAR(30) PRIMARY KEY,
    member_id VARCHAR(20) NOT NULL
        REFERENCES members(member_id),
    policy_year INTEGER NOT NULL,
    age INTEGER NOT NULL CHECK (age >= 0),
    plan VARCHAR(30) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    exposure_months INTEGER NOT NULL
        CHECK (exposure_months BETWEEN 1 AND 12),
    earned_exposure NUMERIC(8,6) NOT NULL
        CHECK (earned_exposure > 0 AND earned_exposure <= 1),
    annual_premium NUMERIC(14,2) NOT NULL
        CHECK (annual_premium >= 0),
    earned_premium NUMERIC(14,2) NOT NULL
        CHECK (earned_premium >= 0),
    CHECK (end_date >= start_date)
);

-- 3. Claims table
CREATE TABLE IF NOT EXISTS claims (
    claim_id VARCHAR(30) PRIMARY KEY,
    policy_id VARCHAR(30) NOT NULL
        REFERENCES policies(policy_id),
    claim_date DATE NOT NULL,
    claim_type VARCHAR(50) NOT NULL,
    incurred_amount NUMERIC(14,2) NOT NULL
        CHECK (incurred_amount >= 0),
    paid_amount NUMERIC(14,2) NOT NULL
        CHECK (paid_amount >= 0),
    outstanding_amount NUMERIC(14,2) NOT NULL
        CHECK (outstanding_amount >= 0),
    CHECK (
        incurred_amount =
        paid_amount + outstanding_amount
    )
);

-- 4. Database indexes
CREATE INDEX IF NOT EXISTS idx_policy_member
ON policies(member_id);

CREATE INDEX IF NOT EXISTS idx_policy_year
ON policies(policy_year);

CREATE INDEX IF NOT EXISTS idx_claim_policy
ON claims(policy_id);

CREATE INDEX IF NOT EXISTS idx_claim_date
ON claims(claim_date);
