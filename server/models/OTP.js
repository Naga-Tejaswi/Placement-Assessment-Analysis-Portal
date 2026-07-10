import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
  },
  otp: {
    type: String,
    required: true,
  },
  expiryTime: {
    type: Date,
    required: true,
    expires: 300, // Auto-delete after 5 minutes
  },
  attempts: {
    type: Number,
    default: 0,
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  userType: {
    type: String,
    enum: ['student', 'admin'],
    required: true,
  },
});

otpSchema.index({ email: 1, userType: 1 }, { unique: true });

export default mongoose.model('OTP', otpSchema);
