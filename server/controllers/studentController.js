import Student from '../models/Student.js';
import WeeklyAssessment from '../models/WeeklyAssessment.js';
import WeekSubmissionWindow from '../models/WeekSubmissionWindow.js';
import {
  getStudentAnalytics,
  calculateClassRank,
  calculateBranchRank,
} from '../services/rankingService.js';

import { submitAssessment } from '../services/adminService.js';

// Get student profile
export const getStudentProfile = async (req, res) => {
  try {
    const studentId = req.user.id;

    const student = await Student.findById(studentId);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }

    res.status(200).json({
      success: true,
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        phone: student.phone,
        rollNumber: student.rollNumber,
        year: student.year,
        branch: student.branch,
        section: student.section,
        photo: student.photo,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get current week assessment
export const getCurrentWeekAssessment = async (req, res) => {
  try {
    const studentId = req.user.id;

    // Get current week number (1-8 or Grand Test)
    const weekNumber = getWeekNumber();
    const week = weekNumber === 9 ? 'Grand Test' : `Week ${weekNumber}`;

    const assessment = await WeeklyAssessment.findOne({
      studentId,
      week,
    });

    if (!assessment) {
      return res.status(200).json({
        success: true,
        assessment: null,
        message: 'No assessment found for current week',
      });
    }

    res.status(200).json({
      success: true,
      assessment: {
        id: assessment._id,
        week: assessment.week,
        aptitude: assessment.aptitude,
        reasoning: assessment.reasoning,
        verbal: assessment.verbal,
        coding: assessment.coding,
        total: assessment.total,
        classRank: assessment.classRank,
        branchRank: assessment.branchRank,
        percentage: assessment.percentage,
        remarks: assessment.remarks,
        submittedDate: assessment.submittedDate,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all assessments for student
export const getStudentAssessments = async (req, res) => {
  try {
    const studentId = req.user.id;

    const assessments = await WeeklyAssessment.find({ studentId }).sort({
      week: 1,
    });

    res.status(200).json({
      success: true,
      assessments: assessments.map((a) => ({
        id: a._id,
        week: a.week,
        aptitude: a.aptitude,
        reasoning: a.reasoning,
        verbal: a.verbal,
        coding: a.coding,
        total: a.total,
        classRank: a.classRank,
        branchRank: a.branchRank,
        percentage: a.percentage,
        remarks: a.remarks,
        submittedDate: a.submittedDate,
      })),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get specific week assessment
export const getWeekAssessment = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { week } = req.params;

    const assessment = await WeeklyAssessment.findOne({
      studentId,
      week,
    });

    if (!assessment) {
      return res.status(404).json({
        success: false,
        message: 'Assessment not found for this week',
      });
    }

    res.status(200).json({
      success: true,
      assessment: {
        id: assessment._id,
        week: assessment.week,
        aptitude: assessment.aptitude,
        reasoning: assessment.reasoning,
        verbal: assessment.verbal,
        coding: assessment.coding,
        total: assessment.total,
        classRank: assessment.classRank,
        branchRank: assessment.branchRank,
        percentage: assessment.percentage,
        remarks: assessment.remarks,
        submittedDate: assessment.submittedDate,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get student performance analytics
export const getStudentPerformance = async (req, res) => {
  try {
    const studentId = req.user.id;

    const analytics = await getStudentAnalytics(studentId);

    res.status(200).json({
      success: true,
      analytics,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all submission windows available to students
export const getSubmissionWindowsController = async (req, res) => {
  try {
    const windows = await WeekSubmissionWindow.find().sort({ openDate: 1, week: 1 });

    res.status(200).json({
      success: true,
      submissionWindows: windows,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Student submit assessment for current week
export const submitAssessmentController = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { week, aptitude, reasoning, verbal, coding, total } = req.body;

    if (!week) {
      return res.status(400).json({ success: false, message: 'week is required' });
    }

    // Check if week is open for submission
    const submissionWindow = await WeekSubmissionWindow.findOne({ week });

    if (!submissionWindow || !submissionWindow.isOpen) {
      return res.status(403).json({
        success: false,
        message: `${week} is not open for submission yet`,
      });
    }

    const isAllowed = {
      aptitude: submissionWindow.allowAptitude !== false,
      reasoning: submissionWindow.allowReasoning !== false,
      verbal: submissionWindow.allowVerbal !== false,
      coding: submissionWindow.allowCoding !== false,
      total: submissionWindow.allowTotal !== false,
    };

    if (!isAllowed.aptitude && aptitude !== undefined && aptitude !== null && aptitude !== '') {
      return res.status(403).json({ success: false, message: 'Aptitude entry is not allowed for this submission window.' });
    }

    if (!isAllowed.reasoning && reasoning !== undefined && reasoning !== null && reasoning !== '') {
      return res.status(403).json({ success: false, message: 'Reasoning entry is not allowed for this submission window.' });
    }

    if (!isAllowed.verbal && verbal !== undefined && verbal !== null && verbal !== '') {
      return res.status(403).json({ success: false, message: 'Verbal entry is not allowed for this submission window.' });
    }

    if (!isAllowed.coding && coding !== undefined && coding !== null && coding !== '') {
      return res.status(403).json({ success: false, message: 'Coding entry is not allowed for this submission window.' });
    }

    if (!isAllowed.total && total !== undefined && total !== null && total !== '') {
      return res.status(403).json({ success: false, message: 'Total entry is not allowed for this submission window.' });
    }

    // Check if within submission window dates
    const now = new Date();
    if (submissionWindow.openDate && now < submissionWindow.openDate) {
      return res.status(403).json({
        success: false,
        message: `${week} submission window has not started yet`,
      });
    }

    if (submissionWindow.closeDate && now > submissionWindow.closeDate) {
      return res.status(403).json({
        success: false,
        message: `${week} submission window has closed`,
      });
    }

    // Check if already submitted
    const existingAssessment = await WeeklyAssessment.findOne({
      studentId,
      week,
    });

    if (existingAssessment) {
      return res.status(409).json({
        success: false,
        message: `You have already submitted assessment for ${week}. Cannot submit again.`,
      });
    }

    const assessmentData = {
      studentId,
      week,
      aptitude:
        aptitude === undefined || aptitude === null || aptitude === ''
          ? undefined
          : Number(aptitude),
      reasoning:
        reasoning === undefined || reasoning === null || reasoning === ''
          ? undefined
          : Number(reasoning),
      verbal:
        verbal === undefined || verbal === null || verbal === ''
          ? undefined
          : Number(verbal),
      coding:
        coding === undefined || coding === null || coding === ''
          ? undefined
          : Number(coding),
      total:
        total === undefined || total === null || total === ''
          ? undefined
          : Number(total),
    };

    // Use admin service to create/update assessment; submittedBy will be null
    const assessment = await submitAssessment(assessmentData, null);

    res.status(201).json({
      success: true,
      message: 'Assessment submitted successfully',
      assessment: {
        id: assessment._id,
        week: assessment.week,
        total: assessment.total,
        aptitude: assessment.aptitude,
        verbal: assessment.verbal,
        coding: assessment.coding,
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Get submission status for a specific week
export const getSubmissionStatusController = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { week } = req.params;

    // Get submission window
    const submissionWindow = await WeekSubmissionWindow.findOne({ week });

    // Check if already submitted
    const existingAssessment = await WeeklyAssessment.findOne({
      studentId,
      week,
    });

    const now = new Date();
    let status = 'closed';
    let reason = '';

    if (submissionWindow) {
      if (!submissionWindow.isOpen) {
        status = 'not_opened';
        reason = `${week} is not open for submission yet`;
      } else if (submissionWindow.openDate && now < submissionWindow.openDate) {
        status = 'pending';
        reason = `${week} submission window will open on ${new Date(submissionWindow.openDate).toLocaleString()}`;
      } else if (submissionWindow.closeDate && now > submissionWindow.closeDate) {
        status = 'closed';
        reason = `${week} submission window closed on ${new Date(submissionWindow.closeDate).toLocaleString()}`;
      } else if (existingAssessment) {
        status = 'submitted';
        reason = `Already submitted on ${new Date(existingAssessment.submittedDate).toLocaleString()}`;
      } else {
        status = 'open';
        reason = `${week} is open for submission`;
        if (submissionWindow.closeDate) {
          reason += ` until ${new Date(submissionWindow.closeDate).toLocaleString()}`;
        }
      }
    } else if (existingAssessment) {
      status = 'submitted';
      reason = `Already submitted on ${new Date(existingAssessment.submittedDate).toLocaleString()}`;
    }

    res.status(200).json({
      success: true,
      status,
      allowAptitude: submissionWindow?.allowAptitude !== false,
      allowReasoning: submissionWindow?.allowReasoning !== false,
      allowVerbal: submissionWindow?.allowVerbal !== false,
      allowCoding: submissionWindow?.allowCoding !== false,
      allowTotal: submissionWindow?.allowTotal !== false,
      reason,
      submissionWindow,
      alreadySubmitted: !!existingAssessment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Helper function to get current week
function getWeekNumber() {
  const startDate = new Date(new Date().getFullYear(), 0, 1);
  const currentDate = new Date();
  const daysDiff = (currentDate - startDate) / (1000 * 60 * 60 * 24);
  const weekNumber = Math.ceil((daysDiff + startDate.getDay() + 1) / 7);
  return Math.min(weekNumber, 9); // Cap at 9 for Grand Test
}
