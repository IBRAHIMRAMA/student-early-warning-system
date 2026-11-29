FROM node:20-alpine

WORKDIR /app

# Copy and install backend deps first (cache layer)
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev

# Copy backend source
COPY backend/ .

# Copy frontend into /frontend so Express static resolves correctly
# app.js: path.resolve(__dirname=='/app/src', '../../frontend') → /frontend
COPY frontend/ /frontend/

EXPOSE 5000

CMD ["node", "server.js"]
