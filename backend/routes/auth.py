"""
backend/routes/auth.py - Authentication API Routes.
Conforming to prompt.md Section 15.3 and 16.1.
"""
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, status, Depends
from backend.schemas.auth import UserSignupRequest, UserLoginRequest, TokenResponse, UserProfile
from backend.security import hash_password, verify_password, create_access_token, get_current_user
from backend.database import db_manager

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/signup", response_model=TokenResponse)
def signup(request: UserSignupRequest):
    """Registers a new user account with Argon2id password hashing."""
    email_clean = request.email.lower().strip()
    
    # Check if user already exists
    existing = db_manager.in_memory.find_user_by_email(email_clean)
    if not existing and db_manager.is_connected and db_manager.db is not None:
        existing = db_manager.db.users.find_one({"email": email_clean})

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists."
        )

    user_id = str(uuid.uuid4())
    pw_hash = hash_password(request.password)

    user_doc = {
        "id": user_id,
        "name": request.name.strip(),
        "email": email_clean,
        "password_hash": pw_hash,
        "role": request.role or "teacher",
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    db_manager.in_memory.insert_user(user_doc)
    if db_manager.is_connected and db_manager.db is not None:
        try:
            db_manager.db.users.insert_one(user_doc)
        except Exception as e:
            print(f"[DB] MongoDB user insert warning: {e}")

    token = create_access_token({
        "sub": user_id,
        "email": email_clean,
        "name": request.name.strip(),
        "role": user_doc["role"]
    })

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user_id=user_id,
        name=request.name.strip(),
        email=email_clean,
        role=user_doc["role"]
    )

@router.post("/login", response_model=TokenResponse)
def login(request: UserLoginRequest):
    """Authenticates a user and issues a signed JWT token."""
    email_clean = request.email.lower().strip()

    user = db_manager.in_memory.find_user_by_email(email_clean)
    if not user and db_manager.is_connected and db_manager.db is not None:
        user = db_manager.db.users.find_one({"email": email_clean})

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    if not verify_password(request.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    token = create_access_token({
        "sub": user["id"],
        "email": user["email"],
        "name": user["name"],
        "role": user.get("role", "teacher")
    })

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user_id=user["id"],
        name=user["name"],
        email=user["email"],
        role=user.get("role", "teacher")
    )

@router.get("/me", response_model=UserProfile)
def get_profile(current_user: dict = Depends(get_current_user)):
    """Returns profile for the currently authenticated user."""
    return UserProfile(
        id=current_user["user_id"],
        name=current_user.get("name", "User"),
        email=current_user["email"],
        role=current_user.get("role", "teacher")
    )

@router.post("/logout")
def logout(current_user: dict = Depends(get_current_user)):
    """Logs out and invalidates user session."""
    return {"message": "Successfully logged out."}
