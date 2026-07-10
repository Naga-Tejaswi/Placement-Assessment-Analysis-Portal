import nodemailer from 'nodemailer';
import { getTransporter } from '../config/email.js';
import OTP from '../models/OTP.js';

// Generate 6-digit OTP
export const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP via email
export const sendOTPEmail = async (email, otp, userType) => {
  const isEmailConfigured =
    process.env.EMAIL_SERVICE &&
    (process.env.EMAIL_SERVICE === 'ethereal' || 
     (process.env.EMAIL_USER && 
      process.env.EMAIL_PASSWORD &&
      !process.env.EMAIL_USER.includes('your_')));

  const mailOptions = {
    from: process.env.EMAIL_USER || 'noreply@assessment-portal.com',
    to: email,
    subject: 'Your Login OTP',
    html: `
      <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;">
        <div style="background-color: white; border-radius: 8px; padding: 30px; max-width: 400px; margin: 0 auto;">
          <h2 style="color: #333; text-align: center;">Placement Assessment Analysis Portal</h2>
          <p style="color: #666; text-align: center;">Your OTP for ${userType === 'admin' ? 'Admin' : 'Student'} login.</p>
          
          <div style="background-color: #f0f7ff; border-left: 4px solid #2196F3; padding: 15px; margin: 20px 0; border-radius: 4px;">
            <p style="margin: 0; color: #333;">Your 6-digit OTP is:</p>
            <h1 style="color: #2196F3; text-align: center; letter-spacing: 5px; margin: 10px 0;">${otp}</h1>
          </div>
          
          <p style="color: #999; font-size: 14px; text-align: center; margin: 20px 0;">This OTP is valid for 5 minutes.</p>
          <p style="color: #999; font-size: 12px; text-align: center;">Do not share this OTP with anyone.</p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; font-size: 11px; text-align: center;">© 2024 Placement Assessment Analysis Portal. All rights reserved.</p>
        </div>
      </div>
    `,
  };

  if (!isEmailConfigured) {
    console.error('❌ Email configuration is not set. OTP email cannot be sent. Please configure EMAIL_SERVICE in .env file.');
    throw new Error('Email is not configured. Please contact the administrator to configure email settings.');
  }

  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ OTP sent to ${email}`);
    if (process.env.EMAIL_SERVICE === 'ethereal') {
      console.log(`📧 Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    }
    return { success: true };
  } catch (error) {
    console.error('❌ Error sending OTP email:', error);
    throw new Error('Failed to send OTP email. Please check your email configuration.');
  }
};

// Save OTP to database
export const saveOTP = async (email, otp, userType) => {
  try {
    // Delete any existing OTP for this email
    await OTP.deleteMany({ email, userType });

    // Create new OTP record
    const otpRecord = new OTP({
      email,
      otp,
      userType,
      expiryTime: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
      attempts: 0,
      isVerified: false,
    });

    await otpRecord.save();
    return otpRecord;
  } catch (error) {
    console.error('Error saving OTP:', error);
    throw new Error('Failed to save OTP');
  }
};

// Verify OTP
export const verifyOTP = async (email, otp, userType) => {
  try {
    const otpRecord = await OTP.findOne({ email, userType });

    if (!otpRecord) {
      throw new Error('OTP not found or expired');
    }

    if (otpRecord.otp !== otp) {
      otpRecord.attempts += 1;
      await otpRecord.save();

      if (otpRecord.attempts >= 3) {
        await OTP.deleteOne({ _id: otpRecord._id });
        throw new Error('Too many failed attempts. Please request a new OTP.');
      }

      throw new Error('Invalid OTP');
    }

    if (new Date() > otpRecord.expiryTime) {
      throw new Error('OTP has expired');
    }

    // Mark as verified
    otpRecord.isVerified = true;
    await otpRecord.save();

    return true;
  } catch (error) {
    console.error('OTP verification error:', error);
    throw error;
  }
};
