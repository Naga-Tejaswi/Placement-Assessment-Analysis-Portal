# Multi-stage Docker build for Placement Assessment Analysis Portal
#
# ENVIRONMENT VARIABLES (configure in .env or container runtime):
#   NODE_ENV=production
#   PORT=5000
#   MONGODB_URI=mongodb://...      [required]
#   JWT_SECRET=...                [required]
#   EMAIL_SERVICE=...             [required for email/OTP]
#   EMAIL_USER=...                [required for email/OTP]
#   EMAIL_PASSWORD=...            [required for email/OTP]
#   CORS_ORIGIN=http://localhost:5173
#
# For Coolify health checks, this image includes curl.

# Stage 1: Builder
FROM node:20-alpine AS builder

WORKDIR /app

# Install build dependencies for native modules
RUN apk add --no-cache --virtual .build-deps python3 make g++

# Copy package manifests for client and server
COPY client/package.json client/package-lock.json* client/
COPY server/package.json server/package-lock.json* server/

# Install dependencies for both subprojects
RUN cd client && npm install --legacy-peer-deps
RUN cd server && npm install --legacy-peer-deps

# Copy source code
COPY client/ client/
COPY server/ server/

# Build client assets
RUN cd client && npm run build

# Stage 2: Production
FROM node:20-alpine AS production

WORKDIR /app

# Install curl for health checks
RUN apk add --no-cache curl

# Copy server package and install production dependencies only
COPY server/package.json server/package-lock.json* server/
RUN cd server && npm install --omit=dev --legacy-peer-deps

# Copy server source and built client assets from builder
COPY --from=builder /app/server /app/server
COPY --from=builder /app/client/dist /app/client/dist

# Set production mode
ENV NODE_ENV=production
EXPOSE 5000

# Healthcheck for Coolify or container orchestration
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:5000/api/health || exit 1

# Start the server
WORKDIR /app/server
CMD ["node", "server.js"]
