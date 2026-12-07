import pytest
from app.services.auth_service import get_password_hash, verify_password, create_access_token
import jwt
from app.config import settings

def test_password_hashing():
    raw_pass = "SecureAdmin123!"
    hashed = get_password_hash(raw_pass)
    assert hashed != raw_pass
    assert verify_password(raw_pass, hashed) is True
    assert verify_password("WrongPassword!", hashed) is False

def test_jwt_token_generation():
    payload = {"sub": "1", "email": "admin@smartcleanup.pro", "role": "administrator"}
    token = create_access_token(payload)
    assert isinstance(token, str)
    
    decoded = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    assert decoded["sub"] == "1"
    assert decoded["email"] == "admin@smartcleanup.pro"
    assert decoded["role"] == "administrator"
    assert "exp" in decoded
