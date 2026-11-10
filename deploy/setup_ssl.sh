#!/usr/bin/env bash
# ==============================================================================
# Cherry Gold Interiors (REA) - SSL Provisioning & Safe Nginx Bootstrap Script
# ==============================================================================
# Solves the Nginx boot dependency: guarantees that Nginx can start safely
# even before real Let's Encrypt certificates are issued.
# ==============================================================================
set -euo pipefail

DOMAIN="srv1316315.hstgr.cloud"
CERT_DIR="/etc/letsencrypt/live/${DOMAIN}"
CERTBOT_DIR="/var/www/certbot"

echo "==> Step 1: Ensuring ACME webroot and cert directories exist..."
sudo mkdir -p "${CERTBOT_DIR}"
sudo mkdir -p "${CERT_DIR}"

# Step 2: Check if real or temporary certificate exists
if [ ! -f "${CERT_DIR}/fullchain.pem" ] || [ ! -f "${CERT_DIR}/privkey.pem" ]; then
    echo "==> No SSL certificate found. Generating temporary bootstrap self-signed certificate..."
    sudo openssl req -x509 -nodes -days 1 -newkey rsa:2048 \
        -keyout "${CERT_DIR}/privkey.pem" \
        -out "${CERT_DIR}/fullchain.pem" \
        -subj "/CN=${DOMAIN}"
    echo "==> Temporary bootstrap certificate generated successfully."
else
    echo "==> Existing SSL certificate detected at ${CERT_DIR}."
fi

echo "==> Step 3: Testing Nginx syntax..."
sudo nginx -t

echo "==> Step 4: Reloading Nginx..."
sudo systemctl reload nginx

echo "==> Safe Nginx bootstrap complete!"
echo "To obtain real production certificates via Let's Encrypt, run:"
echo "    sudo certbot certonly --webroot -w ${CERTBOT_DIR} -d ${DOMAIN} --agree-tos --email admin@${DOMAIN} --non-interactive"
echo "    sudo systemctl reload nginx"

