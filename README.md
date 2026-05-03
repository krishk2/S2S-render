# 🎙️ Voice Lab: Neural Speech Synthesis & Cloning

Voice Lab is a premium, high-performance web application for **Neural Text-to-Speech (TTS)** and **Zero-Shot Voice Cloning (STS)**. It features a cinematic, sci-fi-inspired UI with real-time audio visualization and dual-backend support (Hugging Face + Google Colab GPU).

---

## 🚀 Quick Start: Production Deployment (Hugging Face)

The fastest way to get Voice Lab running in production is using Hugging Face Spaces.

### 1. Create a New Space
- Go to [huggingface.co/new-space](https://huggingface.co/new-space).
- **SDK**: Select `Docker`.
- **Template**: Choose `Blank`.

### 2. Configure Secrets
In your Space **Settings > Variables and secrets**, add:
- `MONGODB_URI`: Your MongoDB connection string (Atlas or self-hosted).
- `HF_TOKEN`: Your Hugging Face API token.
- `JWT_SECRET`: A secure random string for user authentication.

### 3. Push the Code
```powershell
git init
git remote add origin https://huggingface.co/spaces/YOUR_USERNAME/YOUR_SPACE_NAME
git add .
git commit -m "feat: initial deployment"
git push -u origin main --force
```

---

## 💻 Local Development Setup

Follow these steps to run Voice Lab on your local machine.

### Prerequisites
- Python 3.10+
- FFmpeg (Required for audio processing)
- MongoDB account (Free tier on MongoDB Atlas works great)

### 1. Clone & Initialize
```bash
git clone <your-repo-url>
cd Speech2Speech
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Environment Variables
Create a `.env` file in the root directory:
```env
MONGODB_URI=mongodb+srv://...
HF_TOKEN=hf_...
JWT_SECRET=your_super_secret_key
```

### 4. Run the Backend
```bash
# From the root directory
uvicorn backend.main:app --reload --port 8000
```
Your app will be available at `http://127.0.0.1:8000`.

---

## ⚡ Google Colab GPU Acceleration

Voice Lab is designed to handle heavy inference. If you don't have a local GPU, you can use our **GPU Bridge** to connect a Google Colab instance to your frontend.

### 1. Launch the Colab
Open the `colab/S2S_GPU_Server.ipynb` (or equivalent) in Google Colab.

### 2. Start the Gradio Tunnel
Run the cells in Colab to start the server. It will generate a public URL like:
`https://789abcde.gradio.live`

### 3. Connect via Dashboard
1. Log in to your Voice Lab instance (local or HF).
2. Go to the **Dashboard**.
3. Paste the Gradio URL into the **GPU Inference Server** panel.
4. Click **Connect**. Your generations will now be powered by the Colab Tesla T4/A100 GPU!

---

## 📁 Project Structure
- `backend/`: FastAPI application, routers, and services.
- `frontend/`: Static HTML, CSS (Glassmorphism), and JS (Visualizers).
- `Dockerfile`: Production container configuration.
- `README.md`: Project documentation.

## 📄 License
MIT License - Developed with ❤️ by Anti-Gravity.
