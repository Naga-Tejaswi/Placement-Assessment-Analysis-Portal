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
      // Windows are admin-configurable, so their titles must not be restricted here.
      trim: true,
    },
    aptitude: {
      type: Number,
      min: 0,
      max: 100,
    },
    reasoning: {
      type: Number,
      min: 0,
      max: 100,
    },
    verbal: {
      type: Number,
      min: 0,
      max: 100,
    },
    coding: {
      type: Number,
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
  const providedMarks = [this.aptitude, this.reasoning, this.verbal, this.coding].filter(
    (mark) => typeof mark === 'number' && !Number.isNaN(mark)
  );

  if (typeof this.total === 'number' && !Number.isNaN(this.total) && this.total > 0) {
    this.percentage = this.total;
  } else if (providedMarks.length > 0) {
    const avg =
      providedMarks.reduce((sum, mark) => sum + mark, 0) / providedMarks.length;
    this.total = avg;
    this.percentage = avg;
  } else {
    this.total = 0;
    this.percentage = 0;
    this.remarks = 'N/A';
  }

  next();
});

export default mongoose.model('WeeklyAssessment', weeklyAssessmentSchema);
