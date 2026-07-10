import {
  addStudent,
  updateStudent,
  deleteStudent,
  getAllStudents,
  getStudentsForExport,
  submitAssessment,
  getRankings,
} from '../services/adminService.js';
import Student from '../models/Student.js';
import WeeklyAssessment from '../models/WeeklyAssessment.js';
import AdminActivityLog from '../models/AdminActivityLog.js';
import WeekSubmissionWindow from '../models/WeekSubmissionWindow.js';
import { updateRanksForWeek } from '../services/rankingService.js';

// Add student
export const addStudentController = async (req, res) => {
  try {
    const studentData = req.body;
    const adminId = req.user.id;

    const student = await addStudent(studentData, adminId);

    res.status(201).json({
      success: true,
      message: 'Student added successfully',
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        rollNumber: student.rollNumber,
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Update student
export const updateStudentController = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const adminId = req.user.id;

    const student = await updateStudent(id, updateData, adminId);

    res.status(200).json({
      success: true,
      message: 'Student updated successfully',
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        rollNumber: student.rollNumber,
        year: student.year,
        branch: student.branch,
        section: student.section,
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete student
export const deleteStudentController = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user.id;

    await deleteStudent(id, adminId);

    res.status(200).json({
      success: true,
      message: 'Student deleted successfully',
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all students
export const getAllStudentsController = async (req, res) => {
  try {
    const { branch, year, section, search, attempted, page = 1, limit = 10 } = req.query;

    const filters = {};
    if (branch) filters.branch = branch;
    if (year) filters.year = parseInt(year);
    if (section) filters.section = section;
    if (search) filters.search = search;
    if (attempted) filters.attempted = attempted;

    const result = await getAllStudents(
      filters,
      parseInt(page),
      parseInt(limit)
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Export student data
export const exportStudentsController = async (req, res) => {
  try {
    const { branch, year, section, search, attempted } = req.query;

    const filters = {};
    if (branch) filters.branch = branch;
    if (year) filters.year = parseInt(year);
    if (section) filters.section = section;
    if (search) filters.search = search;
    if (attempted) filters.attempted = attempted;

    const students = await getStudentsForExport(filters);

    const csvHeaders = [
      'Name',
      'Email',
      'Roll Number',
      'Phone',
      'Branch',
      'Year',
      'Section',
      'Created At',
      'Updated At',
    ];

    const csvRows = students.map((student) => [
      student.name,
      student.email,
      student.rollNumber,
      student.phone || '',
      student.branch,
      student.year,
      student.section,
      student.createdAt ? student.createdAt.toISOString() : '',
      student.updatedAt ? student.updatedAt.toISOString() : '',
    ]);

    const escapeCsvValue = (value) => {
      const stringValue = value == null ? '' : String(value);
      return `"${stringValue.replace(/"/g, '""')}"`;
    };

    const csvContent = [csvHeaders, ...csvRows]
      .map((row) => row.map(escapeCsvValue).join(','))
      .join('\r\n');

    const fileName = `students-${branch || 'all'}-${year || 'all'}-${section || 'all'}.csv`;

    res.setHeader('Content-Type', 'text/csv;charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(csvContent);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get single student
export const getStudentController = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await Student.findById(id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }

    // Get student assessments
    const assessments = await WeeklyAssessment.find({
      studentId: id,
    }).select('week aptitude verbal coding total');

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
      assessments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Submit assessment
export const submitAssessmentController = async (req, res) => {
  try {
    const assessmentData = req.body;
    const adminId = req.user.id;

    const assessment = await submitAssessment(assessmentData, adminId);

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
        classRank: assessment.classRank,
        branchRank: assessment.branchRank,
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete assessment for a student for a specific week
export const deleteAssessmentController = async (req, res) => {
  try {
    const { studentId, week } = req.query;

    if (!studentId || !week) {
      return res.status(400).json({ success: false, message: 'studentId and week are required' });
    }

    const assessment = await WeeklyAssessment.findOneAndDelete({ studentId, week });

    if (!assessment) {
      return res.status(404).json({ success: false, message: 'Assessment not found' });
    }

    // Recalculate ranks for the week
    await updateRanksForWeek(week);

    // Log admin activity
    try {
      await AdminActivityLog.create({
        adminId: req.user.id,
        action: 'DELETE_ASSESSMENT',
        details: { studentId, week },
      });
    } catch (err) {
      console.error('Failed to log admin activity for delete assessment:', err.message);
    }

    res.status(200).json({ success: true, message: 'Assessment deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get rankings
export const getRankingsController = async (req, res) => {
  try {
    const { week, branch, year } = req.query;

    if (!week) {
      return res.status(400).json({
        success: false,
        message: 'Week is required',
      });
    }

    const filters = {};
    if (branch) filters.branch = branch;
    if (year) filters.year = parseInt(year);

    const rankings = await getRankings(week, filters);

    res.status(200).json({
      success: true,
      rankings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get dashboard stats
export const getDashboardStats = async (req, res) => {
  try {
    const totalStudents = await Student.countDocuments();
    const todayAssessments = await WeeklyAssessment.countDocuments({
      submittedDate: {
        $gte: new Date(new Date().setHours(0, 0, 0, 0)),
        $lt: new Date(new Date().setHours(23, 59, 59, 999)),
      },
    });

    const studentScores = await WeeklyAssessment.aggregate([
      {
        $group: {
          _id: '$studentId',
          highestTotal: { $max: '$total' },
        },
      },
    ]);

    const highestScore =
      studentScores.length > 0
        ? Math.max(...studentScores.map((item) => item.highestTotal))
        : 0;
    const averageScore =
      studentScores.length > 0
        ? Math.round(
            studentScores.reduce((sum, item) => sum + item.highestTotal, 0) /
              studentScores.length
          )
        : 0;

    const scoreBuckets = [
      { name: '91-100', min: 91, max: 100, count: 0 },
      { name: '81-90', min: 81, max: 90, count: 0 },
      { name: '71-80', min: 71, max: 80, count: 0 },
      { name: '61-70', min: 61, max: 70, count: 0 },
      { name: '51-60', min: 51, max: 60, count: 0 },
      { name: '41-50', min: 41, max: 50, count: 0 },
      { name: '31-40', min: 31, max: 40, count: 0 },
      { name: '21-30', min: 21, max: 30, count: 0 },
      { name: '11-20', min: 11, max: 20, count: 0 },
      { name: '0-10', min: 0, max: 10, count: 0 },
    ];

    studentScores.forEach((student) => {
      const score = Number(student.highestTotal);
      if (score >= 91) scoreBuckets[0].count += 1;
      else if (score >= 81) scoreBuckets[1].count += 1;
      else if (score >= 71) scoreBuckets[2].count += 1;
      else if (score >= 61) scoreBuckets[3].count += 1;
      else if (score >= 51) scoreBuckets[4].count += 1;
      else if (score >= 41) scoreBuckets[5].count += 1;
      else if (score >= 31) scoreBuckets[6].count += 1;
      else if (score >= 21) scoreBuckets[7].count += 1;
      else if (score >= 11) scoreBuckets[8].count += 1;
      else scoreBuckets[9].count += 1;
    });

    const weekOrder = ['Week 1', 'Week 2', 'Week 3', 'Grand Test'];

    const weeklyAverageData = await WeeklyAssessment.aggregate([
      {
        $group: {
          _id: '$week',
          averageScore: { $avg: '$total' },
          count: { $sum: 1 },
        },
      },
    ]);

    const weeklyAverageScores = weekOrder.map((week) => {
      const weekData = weeklyAverageData.find((item) => item._id === week);
      return {
        week,
        averageScore: weekData ? Math.round(weekData.averageScore) : 0,
        assessments: weekData ? weekData.count : 0,
      };
    });

    const weeklyTop50Data = await WeeklyAssessment.aggregate([
      { $match: { week: { $in: weekOrder } } },
      { $sort: { week: 1, total: -1 } },
      {
        $group: {
          _id: '$week',
          totals: { $push: '$total' },
        },
      },
      {
        $project: {
          topTotals: { $slice: ['$totals', 50] },
        },
      },
      {
        $project: {
          averageTop50: {
            $cond: [
              { $gt: [{ $size: '$topTotals' }, 0] },
              { $avg: '$topTotals' },
              0,
            ],
          },
        },
      },
    ]);

    const weeklyTop50Averages = weekOrder.map((week) => {
      const weekData = weeklyTop50Data.find((item) => item._id === week);
      return {
        week,
        averageTop50: weekData ? Math.round(weekData.averageTop50) : 0,
      };
    });

    const averageTop50AllWeeks =
      weeklyTop50Averages.length > 0
        ? Math.round(
            weeklyTop50Averages.reduce((sum, item) => sum + item.averageTop50, 0) /
              weeklyTop50Averages.length
          )
        : 0;

    const topStudentsData = await WeeklyAssessment.aggregate([
      { $sort: { total: -1 } },
      { $limit: 50 },
      {
        $lookup: {
          from: 'students',
          localField: 'studentId',
          foreignField: '_id',
          as: 'student',
        },
      },
      { $unwind: { path: '$student', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          studentName: '$student.name',
          studentEmail: '$student.email',
          week: '$week',
          total: '$total',
        },
      },
    ]);

    const topStudents = topStudentsData.map((item, index) => ({
      id: index + 1,
      name: item.studentName || item.studentEmail || 'Unknown student',
      score: item.total || 0,
      week: item.week || 'N/A',
    }));

    const attemptedStudentIds = await WeeklyAssessment.distinct('studentId');
    const attemptedStudents = attemptedStudentIds.length;
    const notAttemptedStudents = await Student.countDocuments({
      _id: {
        $nin: attemptedStudentIds,
      },
    });

    // Count weekly test submissions (Week 1-3) and grand test submissions
    const weeklyAssessmentsCount = await WeeklyAssessment.countDocuments({
      week: { $in: ['Week 1', 'Week 2', 'Week 3'] },
    });
    const weeklyTestTypesCount = 3; // Week 1-3

    const grandAssessmentsCount = await WeeklyAssessment.countDocuments({ week: 'Grand Test' });
    const grandTestTypesCount = 1; // Grand Test

    const recentActivities = await AdminActivityLog.find()
      .sort({ timestamp: -1 })
      .limit(5)
      .populate('adminId', 'name');

    res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        attemptedStudents,
        notAttemptedStudents,
        todayAssessments,
        highestScore,
        averageScore,
        marksDistribution: scoreBuckets,
        weeklyAverageScores,
        weeklyTests: {
          submissions: weeklyAssessmentsCount,
          types: weeklyTestTypesCount,
        },
        grandTests: {
          submissions: grandAssessmentsCount,
          types: grandTestTypesCount,
        },
        averageTop50AllWeeks,
        weeklyTop50Averages,
        topStudents,
      },
      recentActivities: recentActivities.map((activity) => ({
        id: activity._id,
        action: activity.action,
        admin: activity.adminId?.name,
        timestamp: activity.timestamp,
        details: activity.details,
      })),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get activity logs
export const getActivityLogs = async (req, res) => {
  try {
    const { limit = 20, page = 1 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const logs = await AdminActivityLog.find()
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('adminId', 'name email');

    const total = await AdminActivityLog.countDocuments();

    res.status(200).json({
      success: true,
      logs: logs.map((log) => ({
        id: log._id,
        action: log.action,
        admin: log.adminId?.name,
        timestamp: log.timestamp,
        details: log.details,
      })),
      pagination: {
        total,
        pages: Math.ceil(total / parseInt(limit)),
        currentPage: parseInt(page),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get submission windows
export const getSubmissionWindowsController = async (req, res) => {
  try {
    const windows = await WeekSubmissionWindow.find().sort('week');
    
    res.status(200).json({
      success: true,
      windows,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update submission window
export const updateSubmissionWindowController = async (req, res) => {
  try {
    const { week } = req.params;
    const { isOpen, openDate, closeDate, description, maxAttempts } = req.body;

    let window = await WeekSubmissionWindow.findOne({ week });

    if (!window) {
      // Create if doesn't exist
      window = new WeekSubmissionWindow({
        week,
        isOpen: isOpen || false,
        openDate,
        closeDate,
        description,
        maxAttempts,
      });
    } else {
      // Update existing
      if (isOpen !== undefined) window.isOpen = isOpen;
      if (openDate) window.openDate = openDate;
      if (closeDate) window.closeDate = closeDate;
      if (description !== undefined) window.description = description;
      if (maxAttempts !== undefined) window.maxAttempts = maxAttempts;
    }

    await window.save();

    res.status(200).json({
      success: true,
      message: 'Submission window updated successfully',
      window,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Bulk upload students from CSV/Excel
export const bulkUploadStudentsController = async (req, res) => {
  try {
    const { students } = req.body;
    const adminId = req.user.id;

    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid data format. Expected array of student objects.',
      });
    }

    const results = {
      successful: [],
      failed: [],
    };

    for (let i = 0; i < students.length; i++) {
      try {
        const studentData = students[i];

        // Validate required fields
        if (!studentData.email || !studentData.name) {
          results.failed.push({
            row: i + 1,
            email: studentData.email,
            error: 'Email and Name are required',
          });
          continue;
        }

        // Check if student already exists
        const existing = await Student.findOne({ email: studentData.email });

        if (existing) {
          // Update existing
          existing.name = studentData.name || existing.name;
          existing.phone = studentData.phone || existing.phone;
          existing.rollNumber = studentData.rollNumber || existing.rollNumber;
          existing.year = studentData.year || existing.year;
          existing.branch = studentData.branch || existing.branch;
          existing.section = studentData.section || existing.section;
          await existing.save();

          results.successful.push({
            email: existing.email,
            name: existing.name,
            status: 'updated',
          });
        } else {
          // Create new
          const newStudent = new Student({
            name: studentData.name,
            email: studentData.email,
            phone: studentData.phone || '',
            rollNumber: studentData.rollNumber || '',
            year: studentData.year || 1,
            branch: studentData.branch || 'CSE',
            section: studentData.section || 'A',
            photo: studentData.photo || '',
          });

          await newStudent.save();

          results.successful.push({
            email: newStudent.email,
            name: newStudent.name,
            status: 'created',
          });
        }
      } catch (error) {
        results.failed.push({
          row: i + 1,
          email: students[i]?.email,
          error: error.message,
        });
      }
    }

    // Log activity
    await AdminActivityLog.create({
      adminId,
      action: 'BULK_UPLOAD_STUDENTS',
      details: {
        successful: results.successful.length,
        failed: results.failed.length,
        total: students.length,
      },
    });

    res.status(200).json({
      success: true,
      message: `Bulk upload completed: ${results.successful.length} successful, ${results.failed.length} failed`,
      results,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
