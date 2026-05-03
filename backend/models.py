from pydantic import BaseModel

class UserCreate(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TTSRequest(BaseModel):
    text: str
    voice: str = "en-US-AriaNeural"
