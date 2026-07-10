import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide an email'],
      unique: true,
      lowercase: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email',
      ],
    },
    phone: {
      type: String,
      required: [true, 'Please provide a phone number'],
    },
    rollNumber: {
      type: String,
      required: [true, 'Please provide a roll number'],
      unique: true,
    },
    year: {
      type: Number,
      required: [true, 'Please provide year'],
      enum: [1, 2, 3, 4],
    },
    branch: {
      type: String,
      required: [true, 'Please provide branch'],
      enum: ['CSE', 'ECE', 'ME', 'CE', 'EE'],
    },
    section: {
      type: String,
      required: [true, 'Please provide section'],
      enum: ['A', 'B', 'C', 'D'],
    },
    photo: {
      type: String,
      default: null,
    },
    password: {
      type: String,
      select: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Index for efficient querying
studentSchema.index({ branch: 1, year: 1, section: 1 });
studentSchema.index({ email: 1 });
studentSchema.index({ rollNumber: 1 });

export default mongoose.model('Student', studentSchema);
