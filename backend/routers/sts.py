from fastapi import APIRouter, HTTPException, UploadFile, File, Depends
from fastapi.responses import Response
from backend.services.hf_inference import apply_voice_conversion
from backend.routers.auth import get_current_user
from backend.database import log_generation

router = APIRouter(prefix="/sts", tags=["Speech to Speech"])

@router.post("/")
async def speech_to_speech(
    source_audio: UploadFile = File(...),
    reference_audio: UploadFile = File(...),
    current_user: str = Depends(get_current_user)
):
    try:
        source_bytes = await source_audio.read()
        ref_bytes = await reference_audio.read()
        
        audio_bytes = await apply_voice_conversion(source_bytes, ref_bytes)
        await log_generation(current_user, "STS")
        
        return Response(content=audio_bytes, media_type="audio/wav")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
