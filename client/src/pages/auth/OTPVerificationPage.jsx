import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader, ArrowLeft, Clock } from 'lucide-react';
import { Card, Button, Input } from '../../components/common/FormElements';
import { useToast } from '../../hooks/useToast';
import { useAuth } from '../../hooks/useAuth';
import { verifyOTP, resendOTP } from '../../services/authService';

export const OTPVerificationPage = () => {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes
  const [error, setError] = useState('');
  const { addToast } = useToast();
  const { login } = useAuth();
  const navigate = useNavigate();
  const timerInterval = useRef(null);

  const email = sessionStorage.getItem('loginEmail');
  const userType = sessionStorage.getItem('loginUserType');

  // Redirect if no email
  useEffect(() => {
    if (!email || !userType) {
      navigate('/login');
      return;
    }
  }, [email, userType, navigate]);

  // Timer for OTP expiry
  useEffect(() => {
    timerInterval.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerInterval.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerInterval.current);
  }, []);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!otp || otp.length !== 6) {
      setError('Please enter a valid 6-digit OTP');
      return;
    }

    setLoading(true);

    try {
      const response = await verifyOTP(email, otp, userType);
      addToast('Login successful!', 'success');

      // Store token and user info
      login(response.data.user, response.data.token);

      // Clear session storage
      sessionStorage.removeItem('loginEmail');
      sessionStorage.removeItem('loginUserType');

      // Redirect based on user type
      if (userType === 'student') {
        navigate('/dashboard');
      } else {
        navigate('/admin/dashboard');
      }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        'OTP verification failed. Please try again.';
      setError(message);
      addToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setResending(true);
    try {
      const response = await resendOTP(email, userType);
      addToast(response.data.message, 'success');
      setTimeLeft(300);
      setOtp('');
      setError('');
    } catch (error) {
      const message =
        error.response?.data?.message ||
        'Failed to resend OTP. Please try again.';
      addToast(message, 'error');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white px-4">
      <div className="w-full max-w-md">
        {/* Back Button */}
        <button
          onClick={() => navigate('/login')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Login
        </button>

        <Card className="shadow-lg">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-block w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <span className="text-2xl">✉️</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-800">Verify OTP</h2>
            <p className="text-gray-600 mt-2">
              We've sent a 6-digit code to your email
            </p>
            <p className="text-sm text-gray-500 mt-1">{email}</p>
          </div>

          {/* Timer */}
          <div className="flex items-center justify-center mb-6 p-3 bg-blue-50 rounded-lg">
            <Clock className="w-5 h-5 text-blue-600 mr-2" />
            <span className="text-sm font-medium text-blue-600">
              OTP expires in {minutes}:{seconds.toString().padStart(2, '0')}
            </span>
          </div>

          {/* OTP Form */}
          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <Input
                type="text"
                label="Enter OTP Code"
                placeholder="000000"
                maxLength="6"
                value={otp}
                onChange={(e) => {
                  if (/^\d*$/.test(e.target.value)) {
                    setOtp(e.target.value);
                  }
                }}
                error={error}
              />
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full flex items-center justify-center gap-2"
              disabled={loading || timeLeft === 0}
            >
              {loading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Verifying...
                </>
              ) : (
                'Verify OTP'
              )}
            </Button>
          </form>

          {/* Resend OTP */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600 mb-2">Didn't receive the code?</p>
            <button
              onClick={handleResendOTP}
              disabled={resending || timeLeft > 270} // Can resend after 30 seconds
              className="text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {resending ? 'Sending...' : 'Resend OTP'}
            </button>
            {timeLeft > 270 && (
              <p className="text-xs text-gray-500 mt-2">
                You can resend OTP in {timeLeft - 270} seconds.
              </p>
            )}
          </div>
        </Card>

        {/* Tips */}
        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800">
            ⚠️ <strong>Tip:</strong> Check your spam folder if you don't see the email.
          </p>
        </div>
      </div>
    </div>
  );
};
