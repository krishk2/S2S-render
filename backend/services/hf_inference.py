import os
import tempfile
import edge_tts
from fastapi import HTTPException
from gradio_client import Client, handle_file

HF_TOKEN = os.getenv("HF_TOKEN")
SPACE_URL = "Krishnakkp/voice-clone-cpu"

# --- Clients ---
_space_client = None
_space_status = "Not Initialized"

def _init_space_client():
    global _space_client, _space_status
    if not HF_TOKEN:
        _space_status = "Missing HF_TOKEN"
        return
    try:
        _space_client = Client(SPACE_URL, token=HF_TOKEN)
        _space_status = "Connected"
    except Exception as e:
        _space_status = f"Error: {str(e)}"
        print(f"⚠️ HF Space connection failed: {e}")

_init_space_client()

_gpu_client = None
_using_colab = False
_gpu_status = "Disconnected"

def _init_gpu_server(url: str = None):
    global _gpu_client, _using_colab, _gpu_status
    try:
        target_url = url or os.getenv("COLAB_URL")
        if target_url:
            _gpu_client = Client(target_url)
            _using_colab = True
            _gpu_status = "Connected"
            print(f"✅ Colab GPU Server connected: {target_url}")
        else:
            _gpu_client = None
            _using_colab = False
            _gpu_status = "Disconnected"
    except Exception as e:
        _gpu_status = f"Error: {str(e)}"
        print(f"❌ Colab connection failed: {e}")

_init_gpu_server()

def set_colab_url(url: str):
    _init_gpu_server(url)

def get_voice_clone_status():
    return {
        "using_colab": _using_colab,
        "gpu_connected": _gpu_client is not None,
        "gpu_status": _gpu_status,
        "space_connected": _space_client is not None,
        "space_status": _space_status,
        "active_provider": "Colab GPU" if (_using_colab and _gpu_client) else ("HF Space" if _space_client else "Local Fallback")
    }

# --- TTS (HF Space with Local Fallback) ---
async def generate_tts(text: str, voice: str = "en-US-AriaNeural") -> bytes:
    # 1. Try HF Space first
    if _space_client:
        try:
            try:
                result_path = _space_client.predict(text, voice, api_name="/tts")
            except:
                result_path = _space_client.predict(text, voice, api_name="tts")
            
            with open(result_path, "rb") as f:
                return f.read()
        except Exception as e:
            print(f"🟡 HF Space TTS failed ({e}), falling back to local...")

    # 2. Local Fallback (Always works, very fast)
    try:
        output_path = tempfile.mktemp(suffix=".wav")
        communicate = edge_tts.Communicate(text, voice)
        await communicate.save(output_path)
        with open(output_path, "rb") as f:
            audio_bytes = f.read()
        if os.path.exists(output_path): os.remove(output_path)
        return audio_bytes
    except Exception as e:
        print(f"❌ Local TTS Error: {e}")
        raise HTTPException(status_code=500, detail=f"TTS failed: {str(e)}")

# --- ASR (ONLY Colab GPU) ---
async def transcribe_audio(audio_bytes: bytes) -> str:
    if not _using_colab or not _gpu_client:
        raise HTTPException(status_code=503, detail="Colab GPU Server not connected.")

    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name
        
        try:
            # Try /transcribe then transcribe
            try:
                return _gpu_client.predict(handle_file(tmp_path), api_name="/transcribe")
            except:
                return _gpu_client.predict(handle_file(tmp_path), api_name="transcribe")
        finally:
            if os.path.exists(tmp_path): os.remove(tmp_path)
    except Exception as e:
        print(f"Colab ASR Error: {e}")
        raise HTTPException(status_code=500, detail=f"ASR failed on Colab: {str(e)}")

# --- Voice Cloning (TTS) ---
async def clone_voice(text: str, reference_audio_bytes: bytes) -> bytes:
    if not _using_colab or not _gpu_client:
        target_client = _gpu_client if (_using_colab and _gpu_client) else _space_client
        if not target_client:
            raise HTTPException(status_code=503, detail="No GPU Server or Space connected for cloning.")
    else:
        target_client = _gpu_client

    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as temp_ref:
            temp_ref.write(reference_audio_bytes)
            temp_ref_path = temp_ref.name
            
        try:
            if target_client == _gpu_client:
                try:
                    result_path = target_client.predict(text, handle_file(temp_ref_path), api_name="/clone")
                except:
                    result_path = target_client.predict(text, handle_file(temp_ref_path), api_name="clone")
            else:
                try:
                    result_path = target_client.predict(text, handle_file(temp_ref_path), "en-US-AriaNeural", api_name="/clone")
                except:
                    result_path = target_client.predict(text, handle_file(temp_ref_path), "en-US-AriaNeural", api_name="clone")
        finally:
            if os.path.exists(temp_ref_path): os.remove(temp_ref_path)
            
        with open(result_path, "rb") as f:
            return f.read()
    except Exception as e:
        print(f"Voice Clone Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# --- STS ---
async def apply_voice_conversion(source_audio_bytes: bytes, reference_audio_bytes: bytes) -> bytes:
    try:
        text = await transcribe_audio(source_audio_bytes)
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as temp_ref:
            temp_ref.write(reference_audio_bytes)
            temp_ref_path = temp_ref.name
            
        try:
            if _using_colab and _gpu_client:
                try:
                    result_path = _gpu_client.predict(text, handle_file(temp_ref_path), api_name="/clone")
                except:
                    result_path = _gpu_client.predict(text, handle_file(temp_ref_path), api_name="clone")
            else:
                try:
                    result_path = _space_client.predict(text, handle_file(temp_ref_path), "en-US-AriaNeural", api_name="/clone")
                except:
                    result_path = _space_client.predict(text, handle_file(temp_ref_path), "en-US-AriaNeural", api_name="clone")
        finally:
            if os.path.exists(temp_ref_path): os.remove(temp_ref_path)
            
        with open(result_path, "rb") as f:
            return f.read()
    except Exception as e:
        print(f"STS Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
