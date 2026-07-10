# Student Weekly Assessment Portal - Setup Guide

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- MongoDB Atlas account
- Gmail account (for email notifications)
- Git

## Project Structure

```
student-assessment-portal/
├── client/                  # React Frontend (Vite)
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── context/        # Context API
│   │   ├── hooks/          # Custom hooks
│   │   ├── services/       # API services
│   │   ├── utils/          # Utilities
│   │   ├── assets/         # Images, fonts
│   │   ├── App.jsx         # Main app
│   │   ├── main.jsx        # Entry point
│   │   └── index.css       # Global styles
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── .env
│
└── server/                  # Express Backend
    ├── config/             # Database & email config
    ├── controllers/        # Business logic
    ├── middleware/         # Auth & error handling
    ├── models/             # MongoDB schemas
    ├── routes/             # API routes
    ├── services/           # Business services
    ├── utils/              # Utilities
    ├── uploads/            # Uploaded files
    ├── server.js           # Entry point
    ├── package.json
    └── .env
```

## Backend Setup

### 1. Environment Configuration

Navigate to the server directory and create a `.env` file:

```bash
cd server
cp .env.example .env
```

Configure the `.env` file:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Atlas Connection
MONGODB_URI=mongodb+srv://username:password@cluster0.mongodb.net/student-assessment-portal?retryWrites=true&w=majority

# JWT Configuration
JWT_SECRET=your_very_secret_key_change_in_production_minimum_32_chars
JWT_EXPIRE=7d

# Email Configuration (Gmail SMTP)
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_SERVICE=gmail

# OTP Configuration
OTP_EXPIRY=5

# CORS Configuration
CORS_ORIGIN=http://localhost:5173
```

### 2. Install Dependencies

```bash
npm install
```

### 3. MongoDB Atlas Setup

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free account or login
3. Create a new project and cluster
4. Get connection string
5. Replace username and password in `MONGODB_URI`

### 4. Gmail App Password Setup (For Email OTP)

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable 2-Step Verification
3. Create an App Password:
   - Select "Mail" and "Windows Computer"
   - Copy the generated 16-character password
   - Paste it in `EMAIL_PASSWORD` in `.env`

### 5. Start Backend Server

```bash
# Development with hot reload
npm run dev

# Production
npm start
```

Server will run on `http://localhost:5000`

## Frontend Setup

### 1. Environment Configuration

Navigate to the client directory:

```bash
cd client
cp .env.example .env
```

Configure the `.env` file:

```env
VITE_API_URL=http://localhost:5000
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start Frontend Development Server

```bash
npm run dev
```

Frontend will run on `http://localhost:5173`

## API Testing

### Test Login Flow

1. **Send OTP**
   ```bash
   POST http://localhost:5000/api/auth/send-otp
   Content-Type: application/json

   {
     "email": "student@example.com",
     "userType": "student"
   }
   ```

2. **Verify OTP**
   ```bash
   POST http://localhost:5000/api/auth/verify-otp
   Content-Type: application/json

   {
     "email": "student@example.com",
     "otp": "123456",
     "userType": "student"
   }
   ```

### Response Example
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "64f7a8c9d1e2f3g4h5i6j7k8",
    "email": "student@example.com",
    "name": "John Doe",
    "userType": "student"
  }
}
```

## Database Schema

### Students Collection
```javascript
{
  _id: ObjectId,
  name: String,
  email: String (unique),
  phone: String,
  rollNumber: String (unique),
  year: Number (1-4),
  branch: String (CSE|ECE|ME|CE|EE),
  section: String (A|B|C|D),
  photo: String (url),
  createdAt: Date,
  updatedAt: Date
}
```

### WeeklyAssessments Collection
```javascript
{
  _id: ObjectId,
  studentId: ObjectId (ref: Student),
  week: String (Week 1-8, Grand Test),
  aptitude: Number (0-100),
  verbal: Number (0-100),
  coding: Number (0-100),
  total: Number (calculated),
  classRank: Number,
  branchRank: Number,
  percentage: Number,
  remarks: String,
  submittedBy: ObjectId (ref: Admin),
  submittedDate: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### OTP Collection
```javascript
{
  _id: ObjectId,
  email: String,
  otp: String,
  expiryTime: Date (auto-expires after 5 min),
  attempts: Number,
  isVerified: Boolean,
  userType: String (student|admin),
  createdAt: Date
}
```

## Available Features

### Student Features
- ✅ OTP-based login
- ✅ View current week assessment
- ✅ View previous assessments
- ✅ Performance analytics with charts
- ✅ View class and branch ranks
- ✅ Performance status (Excellent/Good/Average/Needs Improvement)

### Admin Features
- ✅ Student management (Add/Edit/Delete/Search)
- ✅ Upload weekly marks
- ✅ Update marks and rankings
- ✅ View student rankings
- ✅ Dashboard with statistics
- ✅ Activity logging
- ✅ Filter students by year/branch/section

## Deployment

### Frontend Deployment (Vercel)

1. Push code to GitHub
2. Go to [Vercel](https://vercel.com)
3. Import your repository
4. Set environment variable:
   ```
   VITE_API_URL=https://your-backend-url
   ```
5. Deploy

### Backend Deployment (Render)

1. Create `.env` file in root:
   ```env
   NODE_ENV=production
   PORT=5000
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_production_secret
   EMAIL_USER=your_gmail
   EMAIL_PASSWORD=your_app_password
   CORS_ORIGIN=https://your-frontend-url
   ```

2. Go to [Render](https://render.com)
3. Create new Web Service
4. Connect GitHub repository
5. Set:
   - Build Command: `npm install`
   - Start Command: `npm start`
6. Add environment variables
7. Deploy

### MongoDB Atlas Production Setup

1. Create a production cluster
2. Enable IP whitelist
3. Create database user
4. Get production connection string
5. Update `MONGODB_URI` in production `.env`

## Troubleshooting

### OTP Not Sending
- Verify Gmail app password is correct
- Enable "Less secure app access" if needed
- Check spam folder

### CORS Errors
- Verify `CORS_ORIGIN` in backend `.env`
- Ensure frontend URL matches

### MongoDB Connection Issues
- Verify connection string
- Check IP whitelist in MongoDB Atlas
- Ensure credentials are correct

### Port Already in Use
```bash
# Kill process on port 5000 (Unix)
lsof -ti:5000 | xargs kill -9

# On Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

## Performance Optimization

1. **Frontend**
   - Build for production: `npm run build`
   - Enable gzip compression
   - Optimize images

2. **Backend**
   - Use connection pooling
   - Enable caching
   - Implement rate limiting

3. **Database**
   - Create indexes on frequently queried fields
   - Use pagination
   - Archive old data

## Security Best Practices

1. ✅ Use HTTPS only
2. ✅ Implement rate limiting
3. ✅ Validate all inputs
4. ✅ Use strong JWT secrets
5. ✅ Store passwords hashed (if needed)
6. ✅ Implement CORS properly
7. ✅ Use environment variables for secrets

## Support

For issues or questions:
1. Check error logs
2. Verify environment configuration
3. Check MongoDB connection
4. Review API response errors

---

**Happy Assessment Portal Building! 🚀**
