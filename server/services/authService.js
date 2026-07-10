import Student from '../models/Student.js';
import Admin from '../models/Admin.js';
import OTP from '../models/OTP.js';
import { generateOTP, sendOTPEmail, saveOTP, verifyOTP } from '../utils/otp.js';
import { generateToken } from '../utils/jwt.js';

const normalizeEmail = (email) => email?.trim().toLowerCase();

export const getConfiguredAdminEmails = () => {
  const rawValue = process.env.ADMIN_EMAILS || process.env.ADMIN_EMAIL || '';

  return rawValue
    .split(',')
    .map((email) => normalizeEmail(email))
    .filter(Boolean);
};

export const isConfiguredAdminEmail = (email) => {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    return false;
  }

  return getConfiguredAdminEmails().includes(normalizedEmail);
};

const getOrCreateAdminAccount = async (email) => {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    return null;
  }

  if (!isConfiguredAdminEmail(normalizedEmail)) {
    return null;
  }

  let admin = await Admin.findOne({ email: normalizedEmail });
  if (!admin) {
    const baseName = normalizedEmail.split('@')[0] || 'Admin';
    const name = baseName
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .trim()
      .replace(/\b\w/g, (char) => char.toUpperCase()) || 'Admin';

    admin = await Admin.create({
      name,
      email: normalizedEmail,
      role: 'admin',
    });
  }

  return admin;
};

// Send OTP
export const sendOTP = async (email, userType) => {
  try {
    if (userType === 'student') {
      const student = await Student.findOne({ email });
      if (!student) {
        throw new Error('Student not found. Please register first.');
      }
    } else if (userType === 'admin') {
      const admin = await getOrCreateAdminAccount(email);
      if (!admin) {
        throw new Error('Admin not found. Please contact support or register first.');
      }
    }

    // Generate OTP
    const otp = generateOTP();

    // Send OTP via email (will throw error if email not configured)
    await sendOTPEmail(email, otp, userType);

    // Save OTP to database
    await saveOTP(email, otp, userType);

    return {
      success: true,
      message: 'OTP sent to your email. Please check your inbox.',
      email: email,
    };
  } catch (error) {
    console.error('Error sending OTP:', error);
    throw new Error(error.message || 'Failed to send OTP');
  }
};

// Verify OTP and generate JWT token
export const verifyOTPAndLogin = async (email, otp, userType) => {
  try {
    // Verify OTP
    await verifyOTP(email, otp, userType);

    let user;
    if (userType === 'student') {
      user = await Student.findOne({ email });
      if (!user) {
        throw new Error('Student not found');
      }
    } else if (userType === 'admin') {
      user = await getOrCreateAdminAccount(email);
      if (!user) {
        throw new Error('Admin not found');
      }
    }

    // Generate JWT token
    const token = generateToken(user._id, userType);

    // Delete OTP after successful verification
    await OTP.deleteOne({ email, userType });

    return {
      success: true,
      token: token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        userType: userType,
      },
    };
  } catch (error) {
    console.error('Error verifying OTP:', error);
    throw new Error(error.message || 'OTP verification failed');
  }
};

// Resend OTP
export const resendOTP = async (email, userType) => {
  try {
    // Delete existing OTP
    await OTP.deleteMany({ email, userType });

    // Generate new OTP
    const otp = generateOTP();

    // Send OTP via email (will throw error if email not configured)
    await sendOTPEmail(email, otp, userType);

    // Save OTP to database
    await saveOTP(email, otp, userType);

    return {
      success: true,
      message: 'OTP resent to your email. Please check your inbox.',
    };
  } catch (error) {
    console.error('Error resending OTP:', error);
    throw new Error(error.message || 'Failed to resend OTP');
  }
};
