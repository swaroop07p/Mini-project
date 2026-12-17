"""
backend/schemas/auth.py - Authentication and User Schemas.
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional

class UserSignupRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    role: Optional[str] = Field(default="teacher", description="Role: user, teacher, student, admin")

class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    name: str
    email: str
    role: str

class UserProfile(BaseModel):
    id: str
    name: str
    email: str
    role: str
    created_at: Optional[str] = None
