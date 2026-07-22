import api from './api';

// Send OTP
export const sendOTP = (email, userType) => {
  return api.post('/auth/send-otp', { email, userType });
};

// Verify OTP
export const verifyOTP = (email, otp, userType) => {
  return api.post('/auth/verify-otp', { email, otp, userType });
};

// Resend OTP
export const resendOTP = (email, userType) => {
  return api.post('/auth/resend-otp', { email, userType });
};

// Get student profile
export const getStudentProfile = () => {
  return api.get('/student/profile');
};

// Get current week assessment
export const getCurrentWeekAssessment = () => {
  return api.get('/student/current-week');
};

// Get submission status for a week
export const getSubmissionStatus = (week) => {
  return api.get(`/student/submission-status/${encodeURIComponent(week)}`);
};

// Get all assessments
export const getStudentAssessments = () => {
  return api.get('/student/assessments');
};

// Get all submission windows available to students
export const getSubmissionWindows = () => {
  return api.get('/student/submission-windows');
};

// Get all submission windows available to admin
export const getAdminSubmissionWindows = () => {
  return api.get('/admin/submission-windows');
};

// Get specific week assessment
export const getWeekAssessment = (week) => {
  return api.get(`/student/week/${week}`);
};

// Get student performance
export const getStudentPerformance = () => {
  return api.get('/student/performance');
};

// Student: Submit assessment for current week
export const submitStudentAssessment = (assessmentData) => {
  return api.post('/student/assessment', assessmentData);
};

// Admin: Get dashboard stats
export const getDashboardStats = () => {
  return api.get('/admin/dashboard-stats');
};

// Admin: Get all students
export const getAllStudents = (params) => {
  return api.get('/admin/students', { params });
};

// Admin: Get single student
export const getStudent = (id) => {
  return api.get(`/admin/student/${id}`);
};

// Admin: Add student
export const addStudent = (studentData) => {
  return api.post('/admin/student', studentData);
};

// Admin: Update student
export const updateStudent = (id, studentData) => {
  return api.put(`/admin/student/${id}`, studentData);
};

// Admin: Delete student
export const deleteStudent = (id) => {
  return api.delete(`/admin/student/${id}`);
};

// Admin: Submit assessment
export const submitAssessment = (assessmentData) => {
  return api.post('/admin/assessment', assessmentData);
};

// Admin: Get rankings
export const getRankings = (params) => {
  return api.get('/admin/rankings', { params });
};

// Admin: Delete assessment by studentId and week
export const deleteAssessment = (studentId, week) => {
  return api.delete('/admin/assessment', { params: { studentId, week } });
};

// Admin: Export students
export const exportStudents = (params) => {
  return api.get('/admin/students/export', {
    params,
    responseType: 'blob',
  });
};

// Admin: Bulk upload students
export const bulkUploadStudents = (students) => {
  return api.post('/admin/students/bulk-upload', { students });
};

// Admin: Upload a student sheet file
export const uploadStudentFile = (formData) => {
  return api.post('/admin/students/bulk-upload-file', formData);
};

// Admin: List uploaded student files
export const getUploadedFiles = () => {
  return api.get('/admin/students/uploaded-files');
};

// Admin: Delete an uploaded student file
export const deleteUploadedFile = (id) => {
  return api.delete(`/admin/students/uploaded-files/${id}`);
};

// Admin: Get activity logs
export const getActivityLogs = (params) => {
  return api.get('/admin/activity-logs', { params });
};
