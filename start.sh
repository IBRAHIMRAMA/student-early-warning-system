#!/usr/bin/env bash
set -e

echo "▶ Starting FastAPI ML service on :8000 …"
cd /app/ml-service
uvicorn main:app --host 0.0.0.0 --port 8000 &
ML_PID=$!

# Wait until the ML service is healthy (up to 30 s)
for i in $(seq 1 30); do
  if curl -sf http://127.0.0.1:8000/health > /dev/null 2>&1; then
    echo "✔ ML service healthy"
    break
  fi
  sleep 1
done

echo "▶ Starting Node.js backend on :${PORT:-7860} …"
cd /app/backend
exec node server.js
