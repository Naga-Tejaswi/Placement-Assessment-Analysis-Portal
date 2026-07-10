# Complete API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

All protected endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <token>
```

---

## Authentication Endpoints

### 1. Send OTP
**POST** `/auth/send-otp`

Request:
```json
{
  "email": "student@example.com",
  "userType": "student" // or "admin"
}
```

Response (200):
```json
{
  "success": true,
  "message": "OTP sent to your email",
  "email": "student@example.com"
}
```

### 2. Verify OTP & Login
**POST** `/auth/verify-otp`

Request:
```json
{
  "email": "student@example.com",
  "otp": "123456",
  "userType": "student"
}
```

Response (200):
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "student_id",
    "email": "student@example.com",
    "name": "John Doe",
    "userType": "student"
  }
}
```

### 3. Resend OTP
**POST** `/auth/resend-otp`

Request:
```json
{
  "email": "student@example.com",
  "userType": "student"
}
```

Response (200):
```json
{
  "success": true,
  "message": "OTP resent to your email"
}
```

---

## Student Endpoints

All require `Authorization: Bearer <token>` header

### 1. Get Student Profile
**GET** `/student/profile`

Response (200):
```json
{
  "success": true,
  "student": {
    "id": "student_id",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "9876543210",
    "rollNumber": "CS001",
    "year": 2,
    "branch": "CSE",
    "section": "A",
    "photo": "https://..."
  }
}
```

### 2. Get Current Week Assessment
**GET** `/student/current-week`

Response (200):
```json
{
  "success": true,
  "assessment": {
    "id": "assessment_id",
    "week": "Week 3",
    "aptitude": 85,
    "verbal": 78,
    "coding": 92,
    "total": 85,
    "classRank": 5,
    "branchRank": 12,
    "percentage": 85,
    "remarks": "Excellent",
    "submittedDate": "2024-01-15T10:30:00Z"
  }
}
```

### 3. Get All Assessments
**GET** `/student/assessments`

Response (200):
```json
{
  "success": true,
  "assessments": [
    { /* assessment object */ },
    { /* assessment object */ }
  ]
}
```

### 4. Get Specific Week Assessment
**GET** `/student/week/:week`

Parameters:
- `:week` - Week 1, Week 2, ..., Week 8, Grand Test

Response (200):
```json
{
  "success": true,
  "assessment": { /* assessment object */ }
}
```

### 5. Get Performance Analytics
**GET** `/student/performance`

Response (200):
```json
{
  "success": true,
  "analytics": {
    "weeklyPerformance": [
      {
        "week": "Week 1",
        "total": 75,
        "aptitude": 70,
        "verbal": 75,
        "coding": 80
      }
    ],
    "subjectWisePerformance": {
      "aptitude": 80,
      "verbal": 78,
      "coding": 82
    },
    "overallStats": {
      "highestScore": 92,
      "lowestScore": 65,
      "averageScore": 78,
      "bestWeek": "Week 3",
      "worstWeek": "Week 1"
    }
  }
}
```

---

## Admin Endpoints

All require `Authorization: Bearer <admin_token>` header

### 1. Get Dashboard Stats
**GET** `/admin/dashboard-stats`

Response (200):
```json
{
  "success": true,
  "stats": {
    "totalStudents": 150,
    "todayAssessments": 25,
    "highestScore": 95,
    "averageScore": 78,
    "pendingAssessments": 10
  },
  "recentActivities": [
    {
      "id": "activity_id",
      "action": "ADD_STUDENT",
      "admin": "Admin Name",
      "timestamp": "2024-01-15T10:30:00Z",
      "details": { /* details */ }
    }
  ]
}
```

### 2. Get All Students
**GET** `/admin/students`

Query Parameters:
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10)
- `search` - Search by name, email, rollNumber
- `branch` - Filter by branch (CSE, ECE, ME, CE, EE)
- `year` - Filter by year (1, 2, 3, 4)
- `section` - Filter by section (A, B, C, D)

Response (200):
```json
{
  "success": true,
  "students": [
    { /* student object */ }
  ],
  "pagination": {
    "total": 150,
    "page": 1,
    "limit": 10,
    "pages": 15
  }
}
```

### 3. Get Single Student
**GET** `/admin/student/:id`

Response (200):
```json
{
  "success": true,
  "student": { /* student object */ },
  "assessments": [
    {
      "week": "Week 1",
      "aptitude": 85,
      "verbal": 78,
      "coding": 92,
      "total": 85
    }
  ]
}
```

### 4. Add Student
**POST** `/admin/student`

Request:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "9876543210",
  "rollNumber": "CS001",
  "year": 2,
  "branch": "CSE",
  "section": "A"
}
```

Response (201):
```json
{
  "success": true,
  "message": "Student added successfully",
  "student": { /* student object */ }
}
```

### 5. Update Student
**PUT** `/admin/student/:id`

Request:
```json
{
  "name": "John Updated",
  "phone": "9876543211"
}
```

Response (200):
```json
{
  "success": true,
  "message": "Student updated successfully",
  "student": { /* student object */ }
}
```

### 6. Delete Student
**DELETE** `/admin/student/:id`

Response (200):
```json
{
  "success": true,
  "message": "Student deleted successfully"
}
```

### 7. Submit Assessment
**POST** `/admin/assessment`

Request:
```json
{
  "studentId": "student_id",
  "week": "Week 1",
  "aptitude": 85,
  "verbal": 78,
  "coding": 92
}
```

Response (201):
```json
{
  "success": true,
  "message": "Assessment submitted successfully",
  "assessment": {
    "id": "assessment_id",
    "week": "Week 1",
    "total": 85,
    "aptitude": 85,
    "verbal": 78,
    "coding": 92,
    "classRank": 5,
    "branchRank": 12
  }
}
```

### 8. Get Rankings
**GET** `/admin/rankings`

Query Parameters:
- `week` - Week name (required)
- `branch` - Filter by branch
- `year` - Filter by year

Response (200):
```json
{
  "success": true,
  "rankings": [
    {
      "rank": 1,
      "studentId": "student_id",
      "name": "Top Student",
      "rollNumber": "CS001",
      "branch": "CSE",
      "year": 2,
      "section": "A",
      "total": 92,
      "aptitude": 90,
      "verbal": 92,
      "coding": 94,
      "remarks": "Excellent"
    }
  ]
}
```

### 9. Get Activity Logs
**GET** `/admin/activity-logs`

Query Parameters:
- `page` - Page number
- `limit` - Items per page

Response (200):
```json
{
  "success": true,
  "logs": [
    {
      "id": "log_id",
      "action": "ADD_MARKS",
      "admin": "Admin Name",
      "timestamp": "2024-01-15T10:30:00Z",
      "details": { /* details */ }
    }
  ],
  "pagination": { /* pagination object */ }
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": ["Email is required", "Invalid email format"]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Invalid token"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Only admins can access this resource"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Student not found"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Internal server error"
}
```

---

## Rate Limiting

- OTP Send: 3 attempts per hour per email
- OTP Verify: 3 attempts per OTP
- General API: 100 requests per minute

---

## Status Codes

- `200` - OK
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

---

**Last Updated:** January 2024
