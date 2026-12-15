import hashlib
import secrets
import hmac


ITERATIONS = 600000


def hash_password(password):

    salt = secrets.token_bytes(16)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        ITERATIONS
    )

    return (
        f"pbkdf2_sha256${ITERATIONS}$"
        f"{salt.hex()}${password_hash.hex()}"
    )


def verify_password(password, stored_hash):

    try:
        algorithm, iterations, salt, saved_hash = (
            stored_hash.split("$")
        )

        if algorithm != "pbkdf2_sha256":
            return False

        if int(iterations) != ITERATIONS:
            return False

        calculated_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            bytes.fromhex(salt),
            int(iterations)
        )

        return hmac.compare_digest(
            calculated_hash,
            bytes.fromhex(saved_hash)
        )

    except (ValueError, TypeError):
        return False