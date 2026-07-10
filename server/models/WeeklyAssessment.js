import mongoose from 'mongoose';

const weeklyAssessmentSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    week: {
      type: String,
      required: [true, 'Please provide week'],
      enum: ['Week 1', 'Week 2', 'Week 3', 'Grand Test'],
    },
    aptitude: {
      type: Number,
      required: [true, 'Please provide aptitude marks'],
      min: 0,
      max: 100,
    },
    verbal: {
      type: Number,
      required: [true, 'Please provide verbal marks'],
      min: 0,
      max: 100,
    },
    coding: {
      type: Number,
      required: [true, 'Please provide coding marks'],
      min: 0,
      max: 100,
    },
    total: {
      type: Number,
      default: 0,
    },
    classRank: {
      type: Number,
      default: 0,
    },
    branchRank: {
      type: Number,
      default: 0,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    remarks: {
      type: String,
      enum: ['Excellent', 'Good', 'Average', 'Needs Improvement'],
      default: 'Average',
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
    },
    submittedDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Compound index for unique assessment per student per week
weeklyAssessmentSchema.index({ studentId: 1, week: 1 }, { unique: true });

// Middleware to calculate total before saving
weeklyAssessmentSchema.pre('save', function (next) {
  // If a manual total was provided (non-zero), preserve it.
  // Otherwise compute average of the three sections.
  if (typeof this.total === 'number' && this.total > 0) {
    this.percentage = this.total;
  } else {
    const avg = (this.aptitude + this.verbal + this.coding) / 3;
    this.total = avg;
    this.percentage = avg;
  }
  next();
});

export default mongoose.model('WeeklyAssessment', weeklyAssessmentSchema);
