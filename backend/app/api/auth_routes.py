import os
import hashlib
import secrets

from datetime import datetime, timedelta, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    Response
)

from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.security import hash_password, verify_password


auth_router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


COOKIE_SECURE = (
    os.getenv("COOKIE_SECURE", "true").lower() == "true"
)

COOKIE_NAME = (
    "__Host-healthriskiq_session"
    if COOKIE_SECURE
    else "healthriskiq_session"
)

SESSION_SECONDS = 8 * 60 * 60

ALLOWED_ORIGINS = {
    origin.strip()
    for origin in os.getenv(
        "AUTH_ALLOWED_ORIGINS", ""
    ).split(",")
    if origin.strip()
}

DUMMY_HASH = hash_password(
    secrets.token_urlsafe(32)
)


class LoginRequest(BaseModel):

    username: str = Field(
        min_length=1,
        max_length=100
    )

    password: str = Field(
        min_length=1,
        max_length=128
    )


def digest(value):

    return hashlib.sha256(
        value.encode("utf-8")
    ).hexdigest()


def check_origin(request):

    if request.headers.get("origin") not in ALLOWED_ORIGINS:

        raise HTTPException(
            status_code=403,
            detail="Request origin not allowed."
        )


def count_attempt(db, bucket):

    result = db.execute(
        text("""
            INSERT INTO app_login_limits (
                bucket, attempts, window_started
            )
            VALUES (:bucket, 1, NOW())

            ON CONFLICT (bucket)
            DO UPDATE SET

                attempts = CASE
                    WHEN app_login_limits.window_started
                        < NOW() - INTERVAL '5 minutes'
                    THEN 1
                    ELSE LEAST(
                        app_login_limits.attempts + 1, 21
                    )
                END,

                window_started = CASE
                    WHEN app_login_limits.window_started
                        < NOW() - INTERVAL '5 minutes'
                    THEN NOW()
                    ELSE app_login_limits.window_started
                END

            RETURNING attempts
        """),
        {"bucket": digest(bucket)}
    ).scalar_one()

    return result


def require_user(
    request: Request,
    response: Response,
    db: Session = Depends(get_db)
):

    token = request.cookies.get(COOKIE_NAME)

    if not token or len(token) > 128:

        raise HTTPException(
            status_code=401,
            detail="Authentication required."
        )

    user = db.execute(
        text("""
            SELECT
                u.user_id,
                u.username
            FROM app_sessions s
            JOIN app_users u
                ON s.user_id = u.user_id
            WHERE s.token_hash = :token_hash
              AND s.expires_at > NOW()
        """),
        {"token_hash": digest(token)}
    ).mappings().first()

    if user is None:

        raise HTTPException(
            status_code=401,
            detail="Session expired or invalid."
        )

    response.headers["Cache-Control"] = "no-store"

    return dict(user)


@auth_router.post("/login")
def login(
    credentials: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db)
):

    check_origin(request)

    ip = (
        request.client.host
        if request.client else "unknown"
    )

    username = credentials.username.strip()

    ip_attempts = count_attempt(
        db,
        "ip:" + ip
    )

    if ip_attempts > 20:

        db.commit()

        raise HTTPException(
            status_code=429,
            detail="Too many attempts. Please try again later."
        )

    account_attempts = count_attempt(
        db,
        "account:" + username.lower()
    )

    db.commit()

    if account_attempts > 5:

        raise HTTPException(
            status_code=429,
            detail="Too many attempts. Please try again later."
        )

    user = db.execute(
        text("""
            SELECT user_id, username, password_hash
            FROM app_users
            WHERE username = :username
        """),
        {"username": username}
    ).mappings().first()

    stored_hash = (
        user["password_hash"]
        if user else DUMMY_HASH
    )

    valid_password = verify_password(
        credentials.password,
        stored_hash
    )

    if not user or not valid_password:

        raise HTTPException(
            status_code=401,
            detail="Invalid username or password."
        )

    token = secrets.token_urlsafe(32)

    expires_at = datetime.now(
        timezone.utc
    ) + timedelta(seconds=SESSION_SECONDS)

    old_token = request.cookies.get(COOKIE_NAME)

    if old_token:

        db.execute(
            text("""
                DELETE FROM app_sessions
                WHERE token_hash = :token_hash
            """),
            {"token_hash": digest(old_token)}
        )

    db.execute(
        text("""
            DELETE FROM app_sessions
            WHERE expires_at <= NOW()
        """)
    )

    db.execute(
        text("""
            INSERT INTO app_sessions (
                token_hash,
                user_id,
                expires_at
            )
            VALUES (
                :token_hash,
                :user_id,
                :expires_at
            )
        """),
        {
            "token_hash": digest(token),
            "user_id": user["user_id"],
            "expires_at": expires_at
        }
    )

    db.execute(
        text("""
            DELETE FROM app_login_limits
            WHERE bucket = :bucket
               OR window_started
                  < NOW() - INTERVAL '1 hour'
        """),
        {
            "bucket": digest(
                "account:" + username.lower()
            )
        }
    )

    db.commit()

    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="strict",
        max_age=SESSION_SECONDS,
        path="/"
    )

    response.headers["Cache-Control"] = "no-store"

    return {
        "message": "Login successful",
        "username": user["username"]
    }


@auth_router.get("/me")
def get_current_user(
    user=Depends(require_user)
):

    return user


@auth_router.post("/logout")
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db)
):

    check_origin(request)

    token = request.cookies.get(COOKIE_NAME)

    if token:

        db.execute(
            text("""
                DELETE FROM app_sessions
                WHERE token_hash = :token_hash
            """),
            {"token_hash": digest(token)}
        )

        db.commit()

    response.delete_cookie(
        key=COOKIE_NAME,
        path="/",
        secure=COOKIE_SECURE,
        httponly=True,
        samesite="strict"
    )

    response.headers["Cache-Control"] = "no-store"

    return {"message": "Logout successful"}