import mongoose from 'mongoose';

const weekSubmissionWindowSchema = new mongoose.Schema(
  {
    week: {
      type: String,
      required: [true, 'Please provide week'],
      enum: ['Week 1', 'Week 2', 'Week 3', 'Grand Test'],
      unique: true,
    },
    isOpen: {
      type: Boolean,
      default: false,
    },
    openDate: {
      type: Date,
    },
    closeDate: {
      type: Date,
    },
    description: {
      type: String,
      default: '',
    },
    maxAttempts: {
      type: Number,
      default: 1,
    },
  },
  { timestamps: true }
);

export default mongoose.model('WeekSubmissionWindow', weekSubmissionWindowSchema);
