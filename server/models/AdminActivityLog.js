import mongoose from 'mongoose';

const adminActivityLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      // optional: may be null for system or student-submitted events
    },
    action: {
      type: String,
      required: true,
      enum: [
        'ADD_STUDENT',
        'UPDATE_STUDENT',
        'DELETE_STUDENT',
        'BULK_UPLOAD_STUDENTS',
        'BULK_UPLOAD_STUDENTS_FILE',
        'ADD_MARKS',
        'UPDATE_MARKS',
        'DELETE_MARKS',
        'EXPORT_REPORT',
        'LOGIN',
        'LOGOUT',
      ],
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    details: {
      type: Object,
      default: {},
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export default mongoose.model('AdminActivityLog', adminActivityLogSchema);
