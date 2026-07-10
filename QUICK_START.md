# 🚀 Quick Start Guide

Get the Student Assessment Portal up and running in minutes!

## Prerequisites Checklist

- ✅ Node.js v16+ installed
- ✅ npm or yarn
- ✅ MongoDB Atlas account (free tier okay)
- ✅ Gmail account with app password
- ✅ Git (optional)

## 5-Minute Setup

### Step 1: Backend Setup (2 minutes)

```bash
# Navigate to server
cd server

# Create .env file
cp .env.example .env

# Edit .env - Replace these values:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/student-assessment-portal
# EMAIL_USER=your-email@gmail.com
# EMAIL_PASSWORD=your-16-char-app-password

# Install dependencies
npm install

# Start server
npm run dev
```

✅ Backend running on `http://localhost:5000`

### Step 2: Frontend Setup (2 minutes)

```bash
# Open new terminal, navigate to client
cd client

# Create .env file
cp .env.example .env

# Install dependencies
npm install

# Start frontend
npm run dev
```

✅ Frontend running on `http://localhost:5173`

### Step 3: Test Login (1 minute)

1. Open http://localhost:5173 in browser
2. Select "Student" or "Admin"
3. Enter test email: `test@example.com`
4. Click "Send OTP"
5. Check your email for OTP code
6. Enter OTP and login

## API Testing

### Test Backend Health

```bash
curl http://localhost:5000/api/health
# Expected: {"status":"Server is running","timestamp":"..."}
```

### Test OTP Endpoint

```bash
curl -X POST http://localhost:5000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","userType":"student"}'
```

## Initial Data Setup

### Add Test Student (via Admin)

```bash
# Use this data in Admin panel

Name: John Doe
Email: john@example.com
Phone: 9876543210
Roll Number: CS001
Year: 2
Branch: CSE
Section: A
```

### Add Test Marks

```bash
# Go to Admin → Marks Management

Student ID: (copy from student list)
Week: Week 1
Aptitude: 85
Verbal: 78
Coding: 92
```

## MongoDB Atlas Setup

### Create Free Cluster

1. Go to mongodb.com/cloud/atlas
2. Create account (free)
3. Create new cluster
4. Get connection string
5. Replace in `server/.env`

```
mongodb+srv://username:password@cluster0.mongodb.net/student-assessment-portal?retryWrites=true&w=majority
```

## Gmail App Password Setup

### Enable 2FA

1. Go to myaccount.google.com/security
2. Enable "2-Step Verification"
3. Create "App Password"
   - Select: Mail
   - Device: Windows Computer
4. Copy 16-character password
5. Paste in `server/.env`

## Common Commands

```bash
# Frontend
npm run dev      # Development server
npm run build    # Production build
npm run preview  # Preview build

# Backend
npm run dev      # Development server
npm start        # Production server
```

## Troubleshooting

### Issue: OTP not sending
**Solution:**
```bash
# Check Gmail app password
# Enable "Less secure app access" in Gmail

# Test email service
curl -X POST http://localhost:5000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"your-email@gmail.com","userType":"student"}'
```

### Issue: CORS errors
**Solution:**
- Frontend URL: http://localhost:5173
- Backend URL: http://localhost:5000
- Check `server/.env`: `CORS_ORIGIN=http://localhost:5173`

### Issue: MongoDB connection failed
**Solution:**
1. Verify connection string format
2. Check IP whitelist: MongoDB Atlas → Network Access
3. Allow 0.0.0.0/0 for development

### Issue: Port already in use
**Solution:**
```bash
# Unix/Mac
lsof -ti:5000 | xargs kill -9
lsof -ti:5173 | xargs kill -9

# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

## Project Structure

```
student-assessment-portal/
├── client/              # React frontend
│   ├── src/
│   ├── vite.config.js
│   └── package.json
│
├── server/              # Express backend
│   ├── config/          # Configuration
│   ├── controllers/     # Controllers
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   └── package.json
│
├── SETUP_GUIDE.md       # Detailed setup
├── API_DOCUMENTATION.md # API reference
└── README.md            # Main documentation
```

## Next Steps

1. ✅ Login as student
2. ✅ View dashboard
3. ✅ Add marks as admin
4. ✅ View rankings
5. ✅ Check analytics

## Advanced Setup

### Deployment

See [DEPLOYMENT_GUIDE.md](../DEPLOYMENT_GUIDE.md) for:
- Vercel frontend deployment
- Render backend deployment
- MongoDB Atlas production setup

### Testing API

See [API_DOCUMENTATION.md](../API_DOCUMENTATION.md) for:
- Complete API reference
- Request/response examples
- Error handling

## Features Available

### Student
- ✅ View assessments
- ✅ See rankings
- ✅ Performance charts
- ✅ Email notifications

### Admin
- ✅ Manage students
- ✅ Upload marks
- ✅ View rankings
- ✅ Activity logs
- ✅ Dashboard stats

## Getting Help

### Check Logs

```bash
# Backend logs
tail -f server/logs.txt

# Browser console
F12 → Console tab
```

### Verify Setup

```bash
# Check Node version
node --version  # Should be v16+

# Check npm version
npm --version

# Check MongoDB connection
# Use MongoDB Compass to test
```

## Quick Testing Checklist

- [ ] Frontend loads
- [ ] Backend API responds
- [ ] OTP sends to email
- [ ] Can login with OTP
- [ ] Can view dashboard
- [ ] Can add student (admin)
- [ ] Can upload marks (admin)
- [ ] Rankings update correctly

## Performance Tips

```bash
# Frontend
npm run build     # Build for production
npm run preview   # Test production build

# Backend
# Use .env NODE_ENV=production
# Enable compression middleware
```

## Security Notes

✅ Change `JWT_SECRET` in production
✅ Use HTTPS in production
✅ Enable CORS properly
✅ Use strong database passwords
✅ Disable debug logs in production

---

## Support

For detailed information:
- [SETUP_GUIDE.md](../SETUP_GUIDE.md) - Full setup instructions
- [API_DOCUMENTATION.md](../API_DOCUMENTATION.md) - API reference
- [DEPLOYMENT_GUIDE.md](../DEPLOYMENT_GUIDE.md) - Deployment steps
- [README.md](../README.md) - Project overview

---

**You're all set! Happy coding! 🎉**

Last Updated: January 2024
