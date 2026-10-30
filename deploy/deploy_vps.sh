#!/usr/bin/env bash
# ==============================================================================
# LuwAI Studio - Automated Hostinger VPS Deployment Script (Ubuntu 22.04 LTS)
# ==============================================================================
set -euo pipefail

echo "=================================================="
echo " Starting LuwAI Studio Deployment on Ubuntu 22.04"
echo "=================================================="

# 1. Verify root / sudo privileges
if [[ $EUID -ne 0 ]]; then
   echo "[ERROR] This script must be run as root or with sudo." 
   exit 1
fi

APP_DIR="/var/www/luwai"
BACKEND_DIR="${APP_DIR}/backend"
FRONTEND_DIR="${APP_DIR}/frontend"

# 2. System updates and base dependencies
echo "[1/7] Updating apt packages and installing core tools..."
apt-get update -y
apt-get install -y \
    curl \
    git \
    nginx \
    python3 \
    python3-pip \
    python3-venv \
    build-essential \
    libgl1 \
    libglib2.0-0

# 3. Install Node.js 20.x LTS if not present
if ! command -v node &> /dev/null; then
    echo "[2/7] Installing Node.js LTS..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
fi

echo "Node version: $(node -v)"
echo "NPM version: $(npm -v)"
echo "Python version: $(python3 --version)"

# 4. Set directory permissions
echo "[3/7] Setting up application structure at ${APP_DIR}..."
mkdir -p "${APP_DIR}"
mkdir -p "${BACKEND_DIR}/storage/uploads"
mkdir -p "${BACKEND_DIR}/storage/outputs"
mkdir -p "${BACKEND_DIR}/models"

# 5. Set up Python Virtual Environment & Install backend requirements
echo "[4/7] Setting up Python virtual environment..."
if [[ ! -d "${BACKEND_DIR}/.venv" ]]; then
    python3 -m venv "${BACKEND_DIR}/.venv"
fi

"${BACKEND_DIR}/.venv/bin/pip" install --upgrade pip setuptools wheel
"${BACKEND_DIR}/.venv/bin/pip" install -r "${BACKEND_DIR}/requirements.txt"

# Ensure .env exists in backend
if [[ ! -f "${BACKEND_DIR}/.env" ]]; then
    echo "Creating backend .env from production template..."
    cp "${APP_DIR}/deploy/.env.production.example" "${BACKEND_DIR}/.env"
    RANDOM_KEY=$(openssl rand -hex 32)
    sed -i "s/REPLACE_WITH_STRONG_RANDOM_SECRET_KEY_MIN_32_CHARS/${RANDOM_KEY}/" "${BACKEND_DIR}/.env"
fi

# 6. Build Frontend
echo "[5/7] Building Frontend SPA with Vite..."
cd "${FRONTEND_DIR}"
npm install --legacy-peer-deps
npm run build

# 7. Configure Systemd & Nginx
echo "[6/7] Installing Systemd Service and Nginx Reverse Proxy..."
cp "${APP_DIR}/deploy/systemd/luwai-backend.service" /etc/systemd/system/luwai-backend.service
cp "${APP_DIR}/deploy/nginx/luwai.conf" /etc/nginx/sites-available/luwai.conf

ln -sf /etc/nginx/sites-available/luwai.conf /etc/nginx/sites-enabled/luwai.conf
rm -f /etc/nginx/sites-enabled/default

# Fix ownership
chown -R www-data:www-data "${APP_DIR}"

systemctl daemon-reload
systemctl enable luwai-backend
systemctl restart luwai-backend

nginx -t
systemctl restart nginx

# 8. Post-deployment verification
echo "[7/7] Verifying live services..."
sleep 2

if curl -s http://127.0.0.1:8000/api/health | grep -q "healthy"; then
    echo "=================================================="
    echo " SUCCESS: LuwAI Studio is LIVE and Operational!"
    echo " Web UI:    http://72.61.253.185 (or your domain)"
    echo " API Docs:  http://72.61.253.185/docs"
    echo " Status:    http://72.61.253.185/api/health"
    echo "=================================================="
else
    echo "[WARNING] Backend health check did not respond with healthy status immediately."
    echo "Check journalctl: journalctl -u luwai-backend -n 50 --no-pager"
fi
