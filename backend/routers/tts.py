from fastapi import APIRouter, HTTPException, Depends, Form, UploadFile, File
from fastapi.responses import Response
from typing import Optional

from backend.services.hf_inference import generate_tts, clone_voice
from backend.routers.auth import get_current_user
from backend.database import log_generation

router = APIRouter(prefix="/tts", tags=["Text to Speech"])

@router.post("/")
async def text_to_speech(
    text: str = Form(...),
    voice: str = Form("en-US-AriaNeural"),
    reference_audio: Optional[UploadFile] = File(None),
    current_user: str = Depends(get_current_user)
):
    try:
        if reference_audio:
            ref_bytes = await reference_audio.read()
            audio_bytes = await clone_voice(text, ref_bytes)
            await log_generation(current_user, "TTS (Clone)")
        else:
            audio_bytes = await generate_tts(text, voice)
            await log_generation(current_user, "TTS (Standard)")
            
        return Response(content=audio_bytes, media_type="audio/wav")
    except Exception as e:
        print(f"TTS Router Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
