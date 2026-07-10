import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Loader } from 'lucide-react';
import { Card, Button, Input } from '../../components/common/FormElements';
import { useToast } from '../../hooks/useToast';
import { sendOTP } from '../../services/authService';
import { validateEmail } from '../../utils/helpers';

export const LoginPage = () => {
  const [userType, setUserType] = useState('student');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showContactModal, setShowContactModal] = useState(false);
  const { addToast } = useToast();
  const navigate = useNavigate();

  const demoStudentEmail = 'student1@mictech.edu.in';
  const demoAdminEmail = 'pnagatejaswii@gmail.com';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    // Validation
    if (!email) {
      setErrors({ email: 'Email is required' });
      return;
    }

    if (!validateEmail(email)) {
      setErrors({ email: 'Please enter a valid email' });
      return;
    }

    setLoading(true);

    try {
      const response = await sendOTP(email, userType);
      addToast(response.data.message, 'success');

      // Store email and userType in sessionStorage for OTP page
      sessionStorage.setItem('loginEmail', email);
      sessionStorage.setItem('loginUserType', userType);
      navigate('/verify-otp');
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        'Failed to send OTP. Please try again.';
      addToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="w-full max-w-md">
        {/* Logo Section */}
        <div className="text-center mb-8">
          <div className="inline-block w-16 h-16 rounded-lg overflow-hidden mb-4 mx-auto">
            <img
              src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ6Xa-v91NF0y4KrhPSKMRFkD9qaOe8qoWDTV9e8Pg3svUT8ugC_1-FHEc&s=10"
              alt="Assessment Portal Logo"
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="text-3xl font-bold text-gray-800">Placement Assessment Analysis Portal</h1>
          <p className="text-gray-600 mt-2">Welcome back! Login to continue</p>
        </div>

        <Card className="shadow-lg">
          {/* User Type Selection */}
          <div className="mb-6">
            <p className="text-sm font-medium text-gray-700 mb-3">
              Select your role:
            </p>
            <div className="flex gap-4">
              <label className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="userType"
                  value="student"
                  checked={userType === 'student'}
                  onChange={(e) => setUserType(e.target.value)}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="ml-2 text-gray-700">Student</span>
              </label>
              <label className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="userType"
                  value="admin"
                  checked={userType === 'admin'}
                  onChange={(e) => setUserType(e.target.value)}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="ml-2 text-gray-700">Admin</span>
              </label>
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <Input
                type="email"
                label="Email Address"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                icon={<Mail className="w-5 h-5 text-gray-400" />}
              />
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full flex items-center justify-center gap-2"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Sending OTP...
                </>
              ) : (
                <>
                  <Lock className="w-5 h-5" />
                  Send OTP
                </>
              )}
            </Button>
          </form>

          {/* Info Message */}
          <p className="text-center text-sm text-gray-600 mt-6">
            We'll send a 6-digit code to your email. Use it to verify your login.
          </p>

        </Card>

        {/* Footer */}
        <p className="text-center text-sm text-gray-600 mt-8">
          Not registered?{' '}
          <button
            type="button"
            onClick={() => setShowContactModal(true)}
            className="text-blue-600 underline-offset-2 hover:underline font-medium"
          >
            Contact Admin
          </button>
        </p>

        {/* Contact Admin Modal */}
        {showContactModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
            <Card className="w-full max-w-md shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Contact Admin</h2>
                <button 
                  onClick={() => setShowContactModal(false)}
                  className="text-gray-500 hover:text-gray-700 text-2xl font-bold"
                >
                  ×
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="bg-blue-50 border-l-4 border-blue-600 p-4 rounded">
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Admin Registration:</strong>
                  </p>
                  <p className="text-sm text-gray-600">
                    Contact your institution's IT department or system administrator to register as a student or get admin access.
                  </p>
                </div>

                <div className="bg-green-50 border-l-4 border-green-600 p-4 rounded">
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Test Admin Access:</strong>
                  </p>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>📧 Email: <code className="bg-white px-2 py-1 rounded">pnagatejaswii@gmail.com</code></p>
                    <p>🔑 Login: Use email above and OTP</p>
                    <p>✨ No password required!</p>
                  </div>
                </div>

                      <div className="bg-blue-50 border-l-4 border-blue-600 p-4 rounded">
                        <p className="text-sm text-gray-700 mb-2">
                          <strong>Test Student Access:</strong>
                        </p>
                        <div className="text-sm text-gray-600 space-y-1">
                          <p>📧 Email: <code className="bg-white px-2 py-1 rounded">student1@mictech.edu.in</code></p>
                          <p>🔑 Login: Select Student then request OTP</p>
                          <p>✨ No password required!</p>
                        </div>
                      </div>

                <div className="bg-amber-50 border-l-4 border-amber-600 p-4 rounded">
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Need to Register?</strong>
                  </p>
                  <p className="text-sm text-gray-600">
                    Ask your admin to create your account using the Admin Dashboard at <code className="bg-white px-2 py-1 rounded text-xs">/admin/students</code>
                  </p>
                </div>
              </div>

              <Button 
                variant="primary" 
                size="lg" 
                className="w-full mt-6"
                onClick={() => setShowContactModal(false)}
              >
                Close
              </Button>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};
