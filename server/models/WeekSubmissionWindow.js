import mongoose from 'mongoose';

const weekSubmissionWindowSchema = new mongoose.Schema(
  {
    week: {
      type: String,
      required: [true, 'Please provide week'],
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
    allowAptitude: {
      type: Boolean,
      default: true,
    },
    allowVerbal: {
      type: Boolean,
      default: true,
    },
    allowCoding: {
      type: Boolean,
      default: true,
    },
    allowReasoning: {
      type: Boolean,
      default: true,
    },
    allowTotal: {
      type: Boolean,
      default: true,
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
