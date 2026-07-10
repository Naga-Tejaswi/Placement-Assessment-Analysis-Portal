# Student Assessment Portal - Deployment Guide

## Production Deployment Checklist

- [ ] Environment variables configured
- [ ] Database backups enabled
- [ ] SSL certificates installed
- [ ] CDN configured
- [ ] Monitoring setup
- [ ] Error logging enabled
- [ ] API rate limiting enabled

---

## Frontend Deployment on Vercel

### Step 1: Prepare Repository

```bash
# Initialize git if not done
git init
git add .
git commit -m "Initial commit"

# Create GitHub repository and push
git remote add origin https://github.com/yourusername/student-assessment-portal.git
git push -u origin main
```

### Step 2: Deploy on Vercel

1. Go to [Vercel.com](https://vercel.com)
2. Click "New Project"
3. Import your GitHub repository
4. Select the `client` folder as root directory
5. Set Environment Variables:
   ```
   VITE_API_URL=https://your-backend-render-url
   ```
6. Click "Deploy"

### Step 3: Configure Custom Domain (Optional)

1. In Vercel dashboard, go to Settings
2. Add your custom domain
3. Update DNS records as per Vercel instructions

---

## Backend Deployment on Render

### Step 1: Prepare Backend

```bash
# Create .env.production file
cd server
cat > .env.production << EOF
NODE_ENV=production
PORT=5000
MONGODB_URI=your_production_mongodb_connection_string
JWT_SECRET=your_production_secret_key_minimum_32_chars
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_SERVICE=gmail
OTP_EXPIRY=5
CORS_ORIGIN=https://your-vercel-frontend-url
EOF
```

### Step 2: Deploy on Render

1. Go to [Render.com](https://render.com)
2. Create new account or login
3. Click "New +" → "Web Service"
4. Connect GitHub repository
5. Configure:
   - **Name**: student-assessment-backend
   - **Runtime**: Node
   - **Build Command**: `cd server && npm install`
   - **Start Command**: `cd server && npm start`
6. Add Environment Variables (copy from .env.production)
7. Select Free Tier or Paid plan
8. Click "Create Web Service"

### Step 3: Configure MongoDB Atlas for Production

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a new project named "Student Portal Prod"
3. Create a dedicated production cluster
4. Configure Network Access:
   - Add Render IP address to IP Whitelist
   - Or allow access from 0.0.0.0/0 (not recommended)
5. Create database user:
   - Username: `student_portal_user`
   - Password: Use strong password (32+ chars)
6. Get connection string and update in `.env.production`

### Step 4: Test Deployment

```bash
# Test backend URL
curl https://your-backend-render-url/api/health

# Should return:
# {"status":"Server is running","timestamp":"2024-01-15T..."}

# Test OTP endpoint
curl -X POST https://your-backend-render-url/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","userType":"student"}'
```

---

## Docker Deployment (Optional)

### Create Docker Compose File

```yaml
# docker-compose.yml
version: '3.8'

services:
  backend:
    build:
      context: ./server
      dockerfile: Dockerfile
    ports:
      - "5000:5000"
    environment:
      - MONGODB_URI=${MONGODB_URI}
      - JWT_SECRET=${JWT_SECRET}
      - EMAIL_USER=${EMAIL_USER}
      - EMAIL_PASSWORD=${EMAIL_PASSWORD}
      - NODE_ENV=production

  frontend:
    build:
      context: ./client
      dockerfile: Dockerfile
    ports:
      - "80:80"
    environment:
      - VITE_API_URL=http://localhost:5000
```

### Create Dockerfile (Backend)

```dockerfile
# server/Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
```

### Create Dockerfile (Frontend)

```dockerfile
# client/Dockerfile
FROM node:18-alpine as build

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

---

## SSL/HTTPS Setup

### On Render (Automatic)

- Render automatically provides SSL certificates
- No additional configuration needed
- Certificate is renewed automatically

### Custom Domain with SSL

1. Add custom domain in Render dashboard
2. Render handles SSL automatically
3. Update DNS records to point to Render URL

---

## Monitoring and Logging

### Setup Error Tracking

```bash
# Install Sentry (Optional)
npm install --save @sentry/node

# In server.js:
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});
```

### Enable Logging on Render

1. Go to Render dashboard
2. Select your service
3. Click "Logs" tab
4. View real-time logs

### Database Monitoring

1. MongoDB Atlas → Monitoring tab
2. Set up performance alerts
3. Configure backup frequency (daily recommended)

---

## Performance Optimization

### Frontend

```bash
# Optimize build
npm run build

# Check bundle size
npm install -g vite-cli
vite analyze
```

### Backend

```javascript
// Enable compression middleware
import compression from 'compression';
app.use(compression());

// Enable caching headers
import helmet from 'helmet';
app.use(helmet());
```

### Database

- Create indexes on frequently queried fields
- Archive old data periodically
- Enable MongoDB compression

---

## Backup Strategy

### MongoDB Backup

1. Enable Atlas automatic backups
   - Go to Backup in MongoDB Atlas
   - Restore from automated snapshots

2. Manual backup command:
```bash
mongodump --uri "mongodb+srv://username:password@cluster.mongodb.net/student-assessment-portal"
```

### Environment Variables Backup

Store `.env.production` securely:
- Use password manager
- Version control: Add to `.env.example`
- Render dashboard: Environment Variables section

---

## Scaling for Production

### Horizontal Scaling

1. **Frontend**: Already handled by Vercel CDN
2. **Backend**: Upgrade Render plan
   - Free: Limited resources
   - Starter: 0.5 CPU, 512 MB RAM
   - Standard: 1 CPU, 512 MB RAM

### Database Scaling

1. Upgrade MongoDB cluster tier
2. Enable sharding if needed
3. Optimize query indexes

---

## Post-Deployment Checklist

- [ ] Test all login flows
- [ ] Verify email OTP sending
- [ ] Check API response times
- [ ] Monitor error logs
- [ ] Test database backups
- [ ] Verify SSL certificate
- [ ] Configure domain DNS
- [ ] Set up monitoring alerts
- [ ] Document deployment details
- [ ] Create incident response plan

---

## Rollback Procedure

### If Deployment Fails

```bash
# Render - Redeploy previous version
# 1. Go to Render dashboard
# 2. Service → Deployments
# 3. Click previous deployment
# 4. Click "Redeploy"

# Vercel - Revert deployment
# 1. Go to Vercel dashboard
# 2. Select deployment
# 3. Click three dots → Rollback
```

---

## Troubleshooting

### Backend Won't Start

```bash
# Check logs
curl https://your-render-url/api/health

# Check environment variables
# Render Dashboard → Environment
```

### Frontend Not Loading

```bash
# Clear cache
# Browser DevTools → Application → Clear Storage

# Check build
npm run build
```

### Database Connection Issues

```bash
# Test connection
mongosh "mongodb+srv://username:password@cluster.mongodb.net/student-assessment-portal"

# Verify IP whitelist in MongoDB Atlas
```

---

## Support Contacts

- **Vercel Support**: https://vercel.com/support
- **Render Support**: https://render.com/support
- **MongoDB Support**: https://www.mongodb.com/support

---

**Deployment Date:** January 2024
**Last Updated:** January 2024
