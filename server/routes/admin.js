import express from 'express';
import { verifyAdmin } from '../middleware/auth.js';
import {
  addStudentController,
  updateStudentController,
  deleteStudentController,
  getAllStudentsController,
  exportStudentsController,
  getStudentController,
  submitAssessmentController,
  deleteAssessmentController,
  getRankingsController,
  getDashboardStats,
  getActivityLogs,
  getSubmissionWindowsController,
  updateSubmissionWindowController,
  bulkUploadStudentsController,
} from '../controllers/adminController.js';

const router = express.Router();

// Student management
router.post('/student', verifyAdmin, addStudentController);
router.post('/students/bulk-upload', verifyAdmin, bulkUploadStudentsController);
router.put('/student/:id', verifyAdmin, updateStudentController);
router.delete('/student/:id', verifyAdmin, deleteStudentController);
router.get('/students', verifyAdmin, getAllStudentsController);
router.get('/students/export', verifyAdmin, exportStudentsController);
router.get('/student/:id', verifyAdmin, getStudentController);

// Assessment management
router.post('/assessment', verifyAdmin, submitAssessmentController);
router.delete('/assessment', verifyAdmin, deleteAssessmentController);

// Submission windows management
router.get('/submission-windows', verifyAdmin, getSubmissionWindowsController);
router.put('/submission-window/:week', verifyAdmin, updateSubmissionWindowController);

// Rankings
router.get('/rankings', verifyAdmin, getRankingsController);

// Dashboard
router.get('/dashboard-stats', verifyAdmin, getDashboardStats);

// Activity logs
router.get('/activity-logs', verifyAdmin, getActivityLogs);

export default router;
