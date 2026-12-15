# Build React frontend

FROM node:24-bookworm-slim AS frontend-build

WORKDIR /app

COPY frontend/package*.json ./

RUN npm ci

COPY frontend/ ./

RUN npm run build


# Build Python backend

FROM python:3.14-slim

WORKDIR /app

COPY backend/requirements.txt ./requirements.txt

RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ ./backend/

COPY data/ ./data/

COPY --from=frontend-build /app/dist ./frontend/dist/

WORKDIR /app/backend

CMD ["sh", "-c", "exec python -m uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]