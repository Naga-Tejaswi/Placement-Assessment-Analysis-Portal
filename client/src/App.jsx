import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import { ToastProvider, ToastContext } from './context/ToastContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { ToastContainer } from './components/common/Toast';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { OTPVerificationPage } from './pages/auth/OTPVerificationPage';

// Student Pages
import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentResults } from './pages/student/StudentResults';
import { StudentAnalytics } from './pages/student/StudentAnalytics';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminStudents } from './pages/admin/AdminStudents';
import { AdminAddStudent } from './pages/admin/AdminAddStudent';
import { AdminMarks } from './pages/admin/AdminMarks';
import { AdminRankings } from './pages/admin/AdminRankings';
import { AdminSubmissionWindows } from './pages/admin/AdminSubmissionWindows';
import { AdminStudentDetails } from './pages/admin/AdminStudentDetails';

const App = () => {
  return (
    <Router>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/verify-otp" element={<OTPVerificationPage />} />

            {/* Student Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute userType="student">
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/results"
              element={
                <ProtectedRoute userType="student">
                  <StudentResults />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute userType="student">
                  <StudentAnalytics />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute userType="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/students"
              element={
                <ProtectedRoute userType="admin">
                  <AdminStudents />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/add-student"
              element={
                <ProtectedRoute userType="admin">
                  <AdminAddStudent />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/marks"
              element={
                <ProtectedRoute userType="admin">
                  <AdminMarks />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/rankings"
              element={
                <ProtectedRoute userType="admin">
                  <AdminRankings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/student/:id"
              element={
                <ProtectedRoute userType="admin">
                  <AdminStudentDetails />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/submission-windows"
              element={
                <ProtectedRoute userType="admin">
                  <AdminSubmissionWindows />
                </ProtectedRoute>
              }
            />

            {/* Default redirect - send authenticated users to their dashboards */}
            <Route path="/" element={<HomeRedirect />} />
            <Route path="*" element={<HomeRedirect />} />
          </Routes>

          {/* Toast Container */}
          <ToastContextConsumer />
        </ToastProvider>
      </AuthProvider>
    </Router>
  );
};

// Helper component to access toast context
const ToastContextConsumer = () => {
  const context = React.useContext(ToastContext);
  if (!context) return null;
  return <ToastContainer toasts={context.toasts} removeToast={context.removeToast} />;
};

export default App;

// Redirects to appropriate page based on auth
const HomeRedirect = () => {
  const { isAuthenticated, user } = React.useContext(AuthContext);

  if (isAuthenticated && user) {
    if (user.userType === 'student') return <Navigate to="/dashboard" replace />;
    if (user.userType === 'admin') return <Navigate to="/admin/dashboard" replace />;
  }

  return <Navigate to="/login" replace />;
};
