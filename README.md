
# HealthRiskIQ

### Health Insurance Analytics & Risk Management Platform

HealthRiskIQ is a full-stack health insurance analytics platform designed to analyse insurance portfolio performance, assess financial risk, predict insurance claims and support data-driven decision-making.

## Key Features

- Executive dashboard with insurance performance indicators
- Claims frequency and severity analysis
- Premium pricing and loss ratio analysis
- Predictive risk modelling
- Statistical model validation
- Scenario and sensitivity analysis
- User authentication
- Interactive charts and filters

## Technologies Used

| Category | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| Data Analysis | Pandas, NumPy |
| Statistical Modelling | Poisson and Gamma GLM |
| Data Visualization | Recharts |
| Database Integration | SQLAlchemy, Psycopg |
| Version Control | Git, GitHub |
| Containerization | Docker |

## Application Screenshots

### Executive Overview
![Executive Overview](screenshots/overview.png)

### Claims Analysis
![Claims Analysis](screenshots/claims.png)

### Premium Pricing
![Premium Pricing](screenshots/pricing.png)

### Risk Prediction
![Risk Prediction](screenshots/risk.png)

### Model Validation
![Model Validation](screenshots/validation.png)

### Sensitivity Analysis
![Sensitivity Analysis](screenshots/sensitivity.png)

### User Authentication
![Login](screenshots/login.png)

## Dataset

The project uses synthetic health insurance data covering 2023–2025.

- 1,000 simulated insurance members
- 3,000 policy-year records
- Simulated insurance claims
- Multiple insurance plan categories

No real patient or confidential insurance data is used.

## Statistical Methodology

- Poisson regression for claim frequency modelling
- Gamma regression for claim severity modelling
- Expected claims cost estimation
- Exposure-based risk analysis
- Model training using 2023–2024 data
- Model validation using 2025 data

## Project Architecture

React Frontend → FastAPI Backend → PostgreSQL Database

## Running Locally

Prerequisites:
- Python
- Node.js and npm
- PostgreSQL

Configure the PostgreSQL database, import the synthetic datasets, create a user account and configure the backend environment variables before starting the application.

Backend API documentation:
http://127.0.0.1:8000/docs

Local application:
http://127.0.0.1:8000

## Project Limitations

This project is developed for educational and portfolio purposes using synthetic data. It is not intended for real-world insurance underwriting or medical decisions.

The application currently runs locally.

## Author

Janudi Ethmini

GitHub: https://github.com/JanudiEthmini
