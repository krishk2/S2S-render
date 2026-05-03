from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from backend.models import UserCreate, Token
from backend.database import users_collection

router = APIRouter(prefix="/auth", tags=["Authentication"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

async def get_current_user(token: str = Depends(oauth2_scheme)):
    user = await users_collection.find_one({"username": token})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")
    return user["username"]

@router.post("/register")
async def register(user: UserCreate):
    existing = await users_collection.find_one({"username": user.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username already registered")
    await users_collection.insert_one({"username": user.username, "password": user.password})
    return {"message": "User registered successfully"}

@router.post("/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = await users_collection.find_one({"username": form_data.username})
    if not user:
        # Auto-register for easier testing as per previous mock behavior
        await users_collection.insert_one({"username": form_data.username, "password": form_data.password})
    
    return {"access_token": form_data.username, "token_type": "bearer"}

@router.get("/me")
async def get_me(current_user: str = Depends(get_current_user)):
    return {"username": current_user}
