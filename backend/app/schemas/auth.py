from pydantic import BaseModel
from typing import Optional


class LoginRequest(BaseModel):
    login: str
    password: str
    key: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    password_change_required: bool = False


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
