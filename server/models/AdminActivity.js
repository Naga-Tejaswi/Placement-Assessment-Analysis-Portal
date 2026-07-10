import mongoose from 'mongoose';

const adminActivitySchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: true,
    },
    action: {
      type: String,
      enum: ['CREATE', 'UPDATE', 'DELETE', 'VIEW', 'EXPORT', 'IMPORT'],
      required: true,
    },
    entity: {
      type: String,
      enum: ['STUDENT', 'ASSESSMENT', 'MARKS', 'REPORT'],
      required: true,
    },
    entityId: {
      type: String,
      required: true,
    },
    description: String,
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export default mongoose.model('AdminActivity', adminActivitySchema);
