import express from 'express';
import { verifyStudent } from '../middleware/auth.js';
import {
  getStudentProfile,
  getCurrentWeekAssessment,
  getStudentAssessments,
  getWeekAssessment,
  getStudentPerformance,
  getSubmissionWindowsController,
  submitAssessmentController as studentSubmitAssessment,
  getSubmissionStatusController,
} from '../controllers/studentController.js';

const router = express.Router();

// Get student profile
router.get('/profile', verifyStudent, getStudentProfile);

// Get all submission windows available to students
router.get('/submission-windows', verifyStudent, getSubmissionWindowsController);

// Get current week assessment
router.get('/current-week', verifyStudent, getCurrentWeekAssessment);

// Get submission status for a week
router.get('/submission-status/:week', verifyStudent, getSubmissionStatusController);

// Get all assessments
router.get('/assessments', verifyStudent, getStudentAssessments);

// Get specific week assessment
router.get('/week/:week', verifyStudent, getWeekAssessment);

// Get performance analytics
router.get('/performance', verifyStudent, getStudentPerformance);

// Student submit assessment for current week
router.post('/assessment', verifyStudent, studentSubmitAssessment);

export default router;
