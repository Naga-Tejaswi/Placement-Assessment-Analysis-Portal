import express from 'express';
import {
  sendOTPController,
  verifyOTPController,
  resendOTPController,
} from '../controllers/authController.js';

const router = express.Router();

// Send OTP
router.post('/send-otp', sendOTPController);

// Verify OTP
router.post('/verify-otp', verifyOTPController);

// Resend OTP
router.post('/resend-otp', resendOTPController);

export default router;
