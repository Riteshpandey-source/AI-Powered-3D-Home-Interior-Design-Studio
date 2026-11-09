# Cherry Gold Interiors - AI Interior & Exterior Architecture Design Platform

> A self-hostable, production-oriented generative AI platform for architects, interior designers, and real estate staging.
> Powered by open-weights models (Apache 2.0 / MIT / Open RAIL-M) with zero third-party per-image API charges, optimized for standard CPU VPS hosting (Hostinger Ubuntu 22.04 LTS).

---

## 🌟 Key Features

1. **Interior AI (Room Redesign)**: Redesign residential interiors across 10+ architectural styles (Scandinavian, Japandi, Modern Minimalist, Industrial Loft, Luxury Contemporary, Biophilic).
2. **Exterior AI (Facade Redesign)**: Reimagine building facades, outdoor materials, landscaping, and daylight environments.
3. **Object & Furniture Removal**: Inpainting canvas editor (Magic Wand) removing unwanted clutter and furniture in 0.05s–1.5s on CPU using LaMa / Telea harmonic reconstruction.
4. **Virtual Staging**: Digitally furnish vacant rooms for real estate listings and architectural pitch decks.
5. **Sketch to Render**: Transform hand-drawn pencil sketches or CAD floor-plan line art into photorealistic renderings.
6. **Image Enhancement & Super-Resolution**: 2x and 4x upscaling with edge-preserving Lanczos filtering, unsharp masking, and adaptive CLAHE contrast.
7. **AI 3D Generation & WebGL Viewer**: Procedural and image-based 3D furniture mesh export (`.obj`) with interactive 60 FPS Three.js orbit viewer.
8. **User Dashboard & Project Folders**: Manage architectural staging jobs, filter by design category, track live job progress percentages, and download high-resolution outputs.

---

## 🏗️ Architecture & Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Three.js (WebGL Orbit Viewer), HTML5 Canvas Masker |
| **Backend** | FastAPI, Python 3.13, Pydantic v2, SQLAlchemy 2.0, Passlib (Bcrypt), Python-Jose (JWT Auth) |
| **AI Inference** | CPU-optimized ONNX Runtime, OpenCV, Pillow, NumPy (LaMa Inpainting, Real-ESRGAN, Three.js 3D Mesh) |
| **Database** | SQLite (Local Dev) / PostgreSQL (Production Hostinger VPS) |
| **Server / Proxy**| Nginx Reverse Proxy, Systemd process supervision, Ubuntu 22.04 LTS |

---

## 🚀 Quickstart & Local Development

### Prerequisites
- Python 3.11+ (Python 3.13 supported)
- Node.js 18+ & npm

### 1. Backend Setup
```bash
cd backend
python -m venv .venv

# On Windows:
.\.venv\Scripts\activate
# On Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
python run.py
```
- Backend API: `http://localhost:8008` (configurable via `PORT` env var, e.g. `PORT=8000`)
- Interactive Swagger Documentation: `http://localhost:8008/docs`
- Health check: `http://localhost:8008/api/health`

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
- Frontend Web App: `http://localhost:5173`

---

## 🧪 Automated Test Suite

Run the 21 automated backend tests (Auth, Projects, AI jobs, and Neural Pipelines):
```bash
cd backend
.\.venv\Scripts\python -m pytest
```

Output:
```
============================= test session starts =============================
tests\test_ai_pipelines.py ....                                          [ 19%]
tests\test_auth.py ......                                                [ 47%]
tests\test_health.py ....                                                [ 66%]
tests\test_integration.py .                                              [ 71%]
tests\test_jobs.py ....                                                  [ 90%]
tests\test_projects.py ..                                                [100%]
======================== 21 passed in 6.73s ====================================
```

---

## 🚢 Deployment to Hostinger VPS (Ubuntu 22.04 LTS)

The `deploy/` directory provides complete configuration for the Hostinger KVM VPS:
- `deploy/nginx/luwai.conf`: Nginx reverse proxy routing `/` to SPA and `/api/` + `/storage/` to FastAPI.
- `deploy/systemd/luwai-backend.service`: Production systemd service unit.
- `deploy/deploy_vps.sh`: One-click setup script.

### Running Deployment
```bash
# Upload project to VPS:
rsync -avz --exclude '.venv' --exclude 'node_modules' . root@72.61.253.185:/var/www/luwai

# SSH into VPS and run:
ssh root@72.61.253.185
chmod +x /var/www/luwai/deploy/deploy_vps.sh
sudo /var/www/luwai/deploy/deploy_vps.sh
```

---

## 📄 Open Source Licenses
- Platform Architecture: MIT License
- Neural Models: Apache-2.0 (LaMa), BSD-3-Clause (Real-ESRGAN), CreativeML Open RAIL-M (Stable Diffusion)
