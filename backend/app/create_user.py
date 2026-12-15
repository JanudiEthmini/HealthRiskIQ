from getpass import getpass

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.database import engine
from app.security import hash_password


username = input("Enter username: ").strip()

password = getpass("Enter password: ")

confirm = getpass("Confirm password: ")


if not username or len(username) > 100:
    print("Invalid username.")
    raise SystemExit(1)


if not 15 <= len(password) <= 128:
    print("Password must contain 15 to 128 characters.")
    raise SystemExit(1)


if password != confirm:
    print("Passwords do not match.")
    raise SystemExit(1)


try:

    with engine.begin() as connection:

        connection.execute(
            text("""
                INSERT INTO app_users (
                    username,
                    password_hash
                )
                VALUES (
                    :username,
                    :password_hash
                )
            """),
            {
                "username": username,
                "password_hash": hash_password(password)
            }
        )

    print("Analyst account created successfully!")

except IntegrityError:
    print("Unable to create account. Username may already exist.")