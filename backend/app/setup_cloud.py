from pathlib import Path
from getpass import getpass

import subprocess
import csv
import psycopg

from psycopg import sql
from psycopg.conninfo import conninfo_to_dict

from app.security import hash_password


ROOT = Path(__file__).resolve().parents[2]

SCHEMA_DIR = ROOT / "backend" / "database"

RAW = ROOT / "data" / "raw"

TABLES = ["members", "policies", "claims"]

ALL_TABLES = TABLES + [
    "app_users",
    "app_sessions",
    "app_login_limits"
]


input(
    "Copy the Neon connection string, "
    "then press Enter: "
)

url = subprocess.run(
    ["powershell.exe", "-NoProfile", "-Command",
     "Get-Clipboard -Raw"],
    capture_output=True,
    text=True,
    check=True
).stdout.strip()


if not url.startswith(("postgresql://", "postgres://")):
    raise SystemExit("Invalid connection string.")


connection_info = conninfo_to_dict(url)

if not connection_info.get("host", "").endswith(".neon.tech"):
    raise SystemExit("A Neon cloud database is required.")


with psycopg.connect(url, autocommit=True) as conn:

    print("Connected to Neon PostgreSQL.")

    # 1. Create database tables

    existing = [
        conn.execute(
            "SELECT to_regclass(%s)",
            (f"public.{table}",)
        ).fetchone()[0]
        for table in ALL_TABLES
    ]

    if not any(existing):

        for file in [
            "schema.sql",
            "auth_schema.sql",
            "auth_limits.sql"
        ]:

            conn.execute(
                (SCHEMA_DIR / file).read_text(
                    encoding="utf-8-sig"
                ),
                prepare=False
            )

        print("Database tables created successfully.")

    elif not all(existing):

        raise SystemExit(
            "Partial database schema detected. "
            "Please inspect tables before continuing."
        )


    # 2. Check existing records

    counts = {}
    expected = {}

    for table in TABLES:

        counts[table] = conn.execute(
            sql.SQL("SELECT COUNT(*) FROM {}").format(
                sql.Identifier(table)
            )
        ).fetchone()[0]

        with open(
            RAW / f"{table}.csv",
            encoding="utf-8-sig",
            newline=""
        ) as file:

            expected[table] = sum(
                1 for _ in csv.reader(file)
            ) - 1


    # 3. Import the synthetic dataset

    if not any(counts.values()):

        with conn.transaction():

            for table in TABLES:

                with conn.cursor() as cursor:

                    with cursor.copy(
                        sql.SQL(
                            "COPY {} FROM STDIN "
                            "WITH (FORMAT CSV, HEADER TRUE)"
                        ).format(
                            sql.Identifier(table)
                        )
                    ) as copy:

                        with open(
                            RAW / f"{table}.csv",
                            "rb"
                        ) as file:

                            while chunk := file.read(65536):
                                copy.write(chunk)

                count = conn.execute(
                    sql.SQL(
                        "SELECT COUNT(*) FROM {}"
                    ).format(sql.Identifier(table))
                ).fetchone()[0]

                if count != expected[table]:
                    raise RuntimeError("Record count mismatch.")

                print(f"{table}: {count} records")

        print("Synthetic data imported successfully.")

    elif counts == expected:

        print("Data already imported. Skipping duplicate import.")

        for table, count in counts.items():
            print(f"{table}: {count} records")

    else:

        raise SystemExit(
            "Existing data does not match the CSV counts. "
            "Import stopped to prevent duplicates."
        )


    # 4. Create cloud analyst account

    user_count = conn.execute(
        "SELECT COUNT(*) FROM app_users"
    ).fetchone()[0]

    if user_count == 0:

        username = input(
            "Create cloud username: "
        ).strip()

        password = getpass(
            "Create cloud password: "
        )

        confirm = getpass(
            "Confirm password: "
        )

        if not username or len(username) > 100:
            raise SystemExit("Invalid username.")

        if password != confirm:
            raise SystemExit("Passwords do not match.")

        if not 15 <= len(password) <= 128:
            raise SystemExit(
                "Password must be 15 to 128 characters long."
            )

        conn.execute(
            """
            INSERT INTO app_users (
                username,
                password_hash
            )
            VALUES (%s, %s)
            """,
            (
                username,
                hash_password(password)
            )
        )

        print("Cloud analyst account created successfully.")

    else:

        print("Cloud analyst account already exists.")


print("\nCloud database setup completed!")