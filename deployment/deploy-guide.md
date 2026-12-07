# Production Deployment Guide - Smart File Cleanup & Duplicate Detector

This document outlines deployment procedures for multi-cloud production targets across **Azure, AWS, Render, Railway, DigitalOcean, and Vercel**.

---

## 1. Cloud Architecture Overview

```
                      +-----------------------+
                      |   Cloud DNS & SSL     |
                      |   (Cloudflare/Nginx)  |
                      +-----------+-----------+
                                  |
            +---------------------+---------------------+
            |                                           |
+-----------v-----------+                   +-----------v-----------+
|    React Dashboard    |                   |    FastAPI Backend    |
| (Vercel / SWA / S3)   |                   |  (App Service/ECS)    |
+-----------------------+                   +-----------+-----------+
                                                        |
                                            +-----------v-----------+
                                            |  PostgreSQL Database  |
                                            |  (Neon / RDS / Azure) |
                                            +-----------------------+
                                                        ^
                                                        | REST & WebSockets
                                            +-----------+-----------+
                                            | Desktop Client Agents |
                                            | (Windows, Mac, Linux) |
                                            +-----------------------+
```

---

## 2. Database Options

### Option A: Neon Serverless PostgreSQL
1. Create a project at [Neon.tech](https://neon.tech).
2. Copy the pooled connection string:
   ```env
   DATABASE_URL=postgresql://user:pass@ep-cool-fog-123.us-east-2.aws.neon.tech/smartcleanup?sslmode=require
   ```
3. Set this environment variable in your backend deployment.

### Option B: AWS RDS PostgreSQL or Azure Database for PostgreSQL
1. Provision a PostgreSQL 16 instance.
2. Enable SSL (`sslmode=require`).
3. Set `DATABASE_URL` accordingly.

---

## 3. Backend Deployment

### Target 1: Render.com
1. Click **New +** ➔ **Web Service**.
2. Connect your repository.
3. Configure:
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Add environment variables from `deployment/env.example`.

### Target 2: Railway.app
1. Click **New Project** ➔ **Deploy from GitHub Repo**.
2. Railway detects Dockerfile or Python automatically.
3. Add a PostgreSQL database service with 1 click; Railway automatically injects `DATABASE_URL`.

### Target 3: Azure App Service / AWS ECS
1. Build and push the Docker image to Azure Container Registry (ACR) or Amazon ECR:
   ```bash
   docker build -t your-registry.azurecr.io/smart-file-cleanup-backend:latest ./backend
   docker push your-registry.azurecr.io/smart-file-cleanup-backend:latest
   ```
2. In Azure App Service: Configure Container ➔ Select ACR image ➔ Set App Settings.

---

## 4. Frontend Deployment

### Target 1: Vercel
1. Import repository on [Vercel](https://vercel.com).
2. Set:
   - **Framework Preset:** Vite
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variable:
   - `VITE_API_BASE_URL`: URL of your deployed FastAPI backend.

### Target 2: Azure Static Web Apps (SWA)
1. In Azure Portal: Create **Static Web App**.
2. Build details:
   - App location: `/frontend`
   - Output location: `dist`
3. Azure automatically commits `.github/workflows/azure-static-web-apps.yml`.

---

## 5. Docker Compose Self-Hosted Deployment

For self-hosting on Ubuntu/Debian, DigitalOcean Droplet, or AWS EC2:

```bash
# 1. Clone repository
git clone https://github.com/your-org/smart-file-cleanup.git
cd smart-file-cleanup

# 2. Configure environment
cp deployment/env.example .env
nano .env

# 3. Launch stack
docker compose up -d --build

# 4. Verify status
docker compose ps
curl http://localhost/health
```
