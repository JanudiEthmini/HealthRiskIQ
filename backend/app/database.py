import os

from pathlib import Path
from dotenv import load_dotenv

from sqlalchemy import create_engine, URL
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker


BASE_DIR = Path(__file__).resolve().parents[1]

load_dotenv(BASE_DIR / ".env")


cloud_url = os.getenv("DATABASE_URL")


if cloud_url:

    DATABASE_URL = make_url(cloud_url).set(
        drivername="postgresql+psycopg"
    )

else:

    DATABASE_URL = URL.create(

        drivername="postgresql+psycopg",

        username=os.getenv("DB_USER"),

        password=os.getenv("DB_PASSWORD"),

        host=os.getenv("DB_HOST", "localhost"),

        port=int(os.getenv("DB_PORT", "5432")),

        database=os.getenv("DB_NAME")
    )


engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)


SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False
)


def get_db():

    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()