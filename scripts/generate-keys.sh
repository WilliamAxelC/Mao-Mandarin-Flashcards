#!/usr/bin/env bash
# ==============================================================================
# Mao (猫) - Security Secrets Generator
# Generates cryptographic keys for ENCRYPTION_KEY, JWT_SECRET, and SESSION_SECRET
# ==============================================================================
set -euo pipefail

generate_hex_key() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -hex 32
  else
    # Fallback to /dev/urandom
    head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n'
  fi
}

generate_base64_secret() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -base64 32
  else
    # Fallback to /dev/urandom
    head -c 32 /dev/urandom | base64 | tr -d '\n'
  fi
}

echo "Generating cryptographic keys for Mao..."
echo "---------------------------------------------------------"
HEX_KEY=$(generate_hex_key)
JWT_SEC=$(generate_base64_secret)
SES_SEC=$(generate_base64_secret)

echo "ENCRYPTION_KEY (AES-256-GCM, 64 hex chars):"
echo "$HEX_KEY"
echo ""
echo "JWT_SECRET (Base64 32 bytes):"
echo "$JWT_SEC"
echo ""
echo "SESSION_SECRET (Base64 32 bytes):"
echo "$SES_SEC"
echo "---------------------------------------------------------"

if [ "${1:-}" = "--write-env" ] || [ "${1:-}" = "-w" ]; then
  ENV_FILE="${2:-.env}"
  if [ ! -f "$ENV_FILE" ]; then
    if [ -f ".env.example" ]; then
      cp .env.example "$ENV_FILE"
      echo "Created $ENV_FILE from .env.example"
    else
      touch "$ENV_FILE"
      echo "Created new $ENV_FILE"
    fi
  fi

  # Update keys in env file
  if grep -q "^ENCRYPTION_KEY=" "$ENV_FILE"; then
    sed -i "s|^ENCRYPTION_KEY=.*|ENCRYPTION_KEY=$HEX_KEY|" "$ENV_FILE"
  else
    echo "ENCRYPTION_KEY=$HEX_KEY" >> "$ENV_FILE"
  fi

  if grep -q "^JWT_SECRET=" "$ENV_FILE"; then
    sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$JWT_SEC|" "$ENV_FILE"
  else
    echo "JWT_SECRET=$JWT_SEC" >> "$ENV_FILE"
  fi

  if grep -q "^SESSION_SECRET=" "$ENV_FILE"; then
    sed -i "s|^SESSION_SECRET=.*|SESSION_SECRET=$SES_SEC|" "$ENV_FILE"
  else
    echo "SESSION_SECRET=$SES_SEC" >> "$ENV_FILE"
  fi

  echo "Successfully wrote generated secrets to $ENV_FILE!"
fi
