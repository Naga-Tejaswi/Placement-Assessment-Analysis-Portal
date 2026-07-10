import { sendOTP, verifyOTPAndLogin, resendOTP } from '../services/authService.js';

// Send OTP Controller
export const sendOTPController = async (req, res) => {
  try {
    const { email, userType } = req.body;

    if (!email || !userType) {
      return res.status(400).json({
        success: false,
        message: 'Email and userType are required',
      });
    }

    if (!['student', 'admin'].includes(userType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid userType. Must be student or admin',
      });
    }

    const result = await sendOTP(email, userType);

    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Verify OTP Controller
export const verifyOTPController = async (req, res) => {
  try {
    const { email, otp, userType } = req.body;

    if (!email || !otp || !userType) {
      return res.status(400).json({
        success: false,
        message: 'Email, OTP, and userType are required',
      });
    }

    const result = await verifyOTPAndLogin(email, otp, userType);

    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Resend OTP Controller
export const resendOTPController = async (req, res) => {
  try {
    const { email, userType } = req.body;

    if (!email || !userType) {
      return res.status(400).json({
        success: false,
        message: 'Email and userType are required',
      });
    }

    const result = await resendOTP(email, userType);

    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
