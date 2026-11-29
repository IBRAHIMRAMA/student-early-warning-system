# ── Hugging Face Spaces — single-container deployment ──────────────────
# Exposes port 7860 (Spaces requirement).
# Runs FastAPI (uvicorn) on :8000 in the background and
# the Node.js/Express server on :7860 in the foreground.
# ───────────────────────────────────────────────────────────────────────

FROM python:3.11-slim

# ── System deps + Node.js 20 ──────────────────────────────────────────
RUN apt-get update && \
    apt-get install -y --no-install-recommends curl ca-certificates && \
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && \
    apt-get install -y --no-install-recommends nodejs && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# ── Python dependencies (ML service) ─────────────────────────────────
COPY ml-service/requirements.txt /app/ml-service/requirements.txt
RUN pip install --no-cache-dir -r /app/ml-service/requirements.txt

# ── Node.js dependencies (backend) ───────────────────────────────────
COPY backend/package.json backend/package-lock.json /app/backend/
RUN cd /app/backend && npm ci --omit=dev

# ── Application source ───────────────────────────────────────────────
COPY ml-service/ /app/ml-service/
COPY backend/   /app/backend/
COPY frontend/  /app/frontend/

# ── Startup script ───────────────────────────────────────────────────
COPY start.sh /app/start.sh
RUN chmod +x /app/start.sh

# ── Environment defaults for Spaces ──────────────────────────────────
ENV PORT=7860
ENV ML_SERVICE_URL=http://127.0.0.1:8000

EXPOSE 7860

CMD ["/app/start.sh"]
