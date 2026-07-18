import {
  addStudent,
  updateStudent,
  deleteStudent,
  getAllStudents,
  getStudentsForExport,
  submitAssessment,
  getRankings,
} from '../services/adminService.js';
import { saveUploadMetadata, listUploadedFiles, deleteUploadById } from '../services/uploadService.js';
import Student from '../models/Student.js';
import WeeklyAssessment from '../models/WeeklyAssessment.js';
import AdminActivityLog from '../models/AdminActivityLog.js';
import WeekSubmissionWindow from '../models/WeekSubmissionWindow.js';
import { updateRanksForWeek } from '../services/rankingService.js';
import XLSX from 'xlsx';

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

const parseStudentsFromWorksheet = (rows) => {
  if (!Array.isArray(rows) || rows.length < 2) {
    return [];
  }

  const headers = rows[0].map((header) => String(header || '').trim().toLowerCase());
  const emailIndex = headers.findIndex((header) => header === 'email' || header === 'studentemail' || header === 'student email');
  const nameIndex = headers.findIndex((header) => header === 'name' || header === 'studentname' || header === 'student name' || header === 'full name');
  const firstNameIndex = headers.findIndex((header) => header === 'first name' || header === 'firstname' || header === 'first_name');
  const lastNameIndex = headers.findIndex((header) => header === 'last name' || header === 'lastname' || header === 'last_name');
  const phoneIndex = headers.findIndex((header) => header === 'phone' || header === 'phone no' || header === 'phone number' || header === 'mobile');
  const rollIndex = headers.findIndex((header) => header.includes('roll'));
  const yearIndex = headers.findIndex((header) => header === 'year');
  const branchIndex = headers.findIndex((header) => header === 'branch');
  const sectionIndex = headers.findIndex((header) => header === 'section');
  const photoIndex = headers.findIndex((header) => header === 'photo' || header === 'image' || header === 'profile photo');

  if (emailIndex === -1 || (nameIndex === -1 && (firstNameIndex === -1 || lastNameIndex === -1))) {
    return [];
  }

  const students = [];

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row || row.length === 0) continue;

    const email = String(row[emailIndex] || '').trim();
    let name = String(row[nameIndex] || '').trim();
    if (!name && firstNameIndex !== -1 && lastNameIndex !== -1) {
      const firstName = String(row[firstNameIndex] || '').trim();
      const lastName = String(row[lastNameIndex] || '').trim();
      name = [firstName, lastName].filter(Boolean).join(' ');
    }

    if (!email || !name) continue;

    const student = {
      email,
      name,
      phone: String(row[phoneIndex] || '').trim() || '',
      rollNumber: String(row[rollIndex] || '').trim() || '',
      year: parseInt(String(row[yearIndex] || ''), 10) || 1,
      branch: String(row[branchIndex] || 'CSE').trim() || 'CSE',
      section: String(row[sectionIndex] || 'A').trim() || 'A',
      photo: String(row[photoIndex] || '').trim() || '',
    };

    students.push(student);
  }

  return students;
};

export const bulkUploadStudentsFileController = async (req, res) => {
  try {
    const file = req.file;
    const adminId = req.user.id;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }

    const workbook = XLSX.readFile(file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
    const students = parseStudentsFromWorksheet(rows);

    if (students.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid student data found in the uploaded file',
      });
    }

    await saveUploadMetadata({
      originalName: file.originalname,
      fileName: file.filename,
      path: file.path,
      size: file.size,
      mimeType: file.mimetype,
      uploadedBy: adminId,
    });

    const results = {
      successful: [],
      failed: [],
    };

    for (let i = 0; i < students.length; i += 1) {
      try {
        const studentData = students[i];

        const existing = await Student.findOne({ email: studentData.email });
        if (existing) {
          existing.name = studentData.name || existing.name;
          existing.phone = studentData.phone || existing.phone;
          existing.rollNumber = studentData.rollNumber || existing.rollNumber;
          existing.year = studentData.year || existing.year;
          existing.branch = studentData.branch || existing.branch;
          existing.section = studentData.section || existing.section;
          existing.photo = studentData.photo || existing.photo;
          await existing.save();

          results.successful.push({ email: existing.email, name: existing.name, status: 'updated' });
        } else {
          const newStudent = new Student(studentData);
          await newStudent.save();
          results.successful.push({ email: newStudent.email, name: newStudent.name, status: 'created' });
        }
      } catch (error) {
        results.failed.push({ row: i + 2, email: students[i]?.email, error: error.message });
      }
    }

    await AdminActivityLog.create({
      adminId,
      action: 'BULK_UPLOAD_STUDENTS_FILE',
      details: {
        successful: results.successful.length,
        failed: results.failed.length,
        total: students.length,
        file: file.originalname,
      },
    });

    res.status(200).json({
      success: true,
      message: `File uploaded and processed: ${results.successful.length} successful, ${results.failed.length} failed`,
      results,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const listUploadedFilesController = async (req, res) => {
  try {
    const files = await listUploadedFiles();
    res.status(200).json({ success: true, files });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteUploadedFileController = async (req, res) => {
  try {
    const { id } = req.params;
    await deleteUploadById(id);
    res.status(200).json({ success: true, message: 'Uploaded file deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get all students
export const getAllStudentsController = async (req, res) => {
  try {
    const { branch, year, section, week, attempted, highestScore, page = 1, limit = 10 } = req.query;

    const filters = {};
    if (branch) filters.branch = branch;
    if (year) filters.year = parseInt(year);
    if (section) filters.section = section;
    if (week) filters.week = week;
    if (attempted) filters.attempted = attempted;
    if (highestScore === 'true') filters.highestScore = true;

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
    const { branch, year, section, week, attempted } = req.query;

    const filters = {};
    if (branch) filters.branch = branch;
    if (year) filters.year = parseInt(year);
    if (section) filters.section = section;
    if (week) filters.week = week;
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
    const { week, branch, year, section } = req.query;

    if (!week) {
      return res.status(400).json({
        success: false,
        message: 'Week is required',
      });
    }

    const filters = {};
    if (branch) filters.branch = branch;
    if (year) filters.year = parseInt(year);
    if (section) filters.section = section;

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

    // Compute marks distribution as average count across all weeks
    const distinctWeeks = await WeeklyAssessment.distinct('week');

    if (distinctWeeks && distinctWeeks.length > 0) {
      // For each bucket, sum counts across weeks then average
      for (let i = 0; i < scoreBuckets.length; i++) {
        const bucket = scoreBuckets[i];
        let totalCountAcrossWeeks = 0;

        for (const wk of distinctWeeks) {
          const countForWeek = await WeeklyAssessment.countDocuments({
            week: wk,
            total: { $gte: bucket.min, $lte: bucket.max },
          });
          totalCountAcrossWeeks += countForWeek;
        }

        // Average across weeks (rounded)
        bucket.count = Math.round(totalCountAcrossWeeks / distinctWeeks.length);
      }
    } else {
      // Fallback: if no weeks present, keep all counts at 0
    }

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

    // Count students who attempted the current week only
    // Find the currently open submission window
    let currentWeek = 'Week 1';
    const openWindow = await WeekSubmissionWindow.findOne({ isOpen: true });
    if (openWindow) {
      currentWeek = openWindow.week;
    } else {
      // If no open window, default to Week 1
      currentWeek = 'Week 1';
    }

    const attemptedStudentIds = await WeeklyAssessment.distinct('studentId', { week: currentWeek });
    const attemptedStudents = attemptedStudentIds.length;
    const notAttemptedStudents = await Student.countDocuments({
      _id: {
        $nin: attemptedStudentIds,
      },
    });

    // Count weekly test submissions (exclude Grand Test) and grand test submissions
    const weeklyAssessmentsCount = await WeeklyAssessment.countDocuments({
      week: { $ne: 'Grand Test' },
    });

    // Compute number of distinct weeks configured (exclude Grand Test from "weeks")
    const totalWeeks = await WeekSubmissionWindow.countDocuments({ week: { $ne: 'Grand Test' } });

    const grandAssessmentsCount = await WeeklyAssessment.countDocuments({ week: 'Grand Test' });
    const grandTestTypesCount = await WeekSubmissionWindow.countDocuments({ week: 'Grand Test' });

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
        currentWeek,
        todayAssessments,
        highestScore,
        averageScore,
        marksDistribution: scoreBuckets,
        weeklyAverageScores,
        weeklyTests: {
          submissions: weeklyAssessmentsCount,
          types: totalWeeks,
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
    const windows = await WeekSubmissionWindow.find();
    const weekOrder = ['Week 1', 'Week 2', 'Week 3', 'Grand Test'];

    windows.sort((a, b) => {
      const aIndex = weekOrder.indexOf(a.week);
      const bIndex = weekOrder.indexOf(b.week);

      if (aIndex !== -1 || bIndex !== -1) {
        if (aIndex === -1) return 1;
        if (bIndex === -1) return -1;
        return aIndex - bIndex;
      }

      return a.week.localeCompare(b.week);
    });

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
    const {
      isOpen,
      openDate,
      closeDate,
      description,
      maxAttempts,
      allowAptitude,
      allowVerbal,
      allowCoding,
      allowTotal,
    } = req.body;

    let window = await WeekSubmissionWindow.findOne({ week });

    if (!window) {
      // Create if doesn't exist
      window = new WeekSubmissionWindow({
        week,
        isOpen: isOpen || false,
        openDate,
        closeDate,
        allowAptitude: allowAptitude !== undefined ? allowAptitude : true,
        allowVerbal: allowVerbal !== undefined ? allowVerbal : true,
        allowCoding: allowCoding !== undefined ? allowCoding : true,
        allowTotal: allowTotal !== undefined ? allowTotal : true,
        description,
        maxAttempts,
      });
    } else {
      // Update existing
      if (isOpen !== undefined) window.isOpen = isOpen;
      if (openDate) window.openDate = openDate;
      if (closeDate) window.closeDate = closeDate;
      if (allowAptitude !== undefined) window.allowAptitude = allowAptitude;
      if (allowVerbal !== undefined) window.allowVerbal = allowVerbal;
      if (allowCoding !== undefined) window.allowCoding = allowCoding;
      if (allowTotal !== undefined) window.allowTotal = allowTotal;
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

export const deleteSubmissionWindowController = async (req, res) => {
  try {
    const { week } = req.params;

    const deletedWindow = await WeekSubmissionWindow.findOneAndDelete({ week });

    if (!deletedWindow) {
      return res.status(404).json({
        success: false,
        message: 'Submission window not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Submission window deleted successfully',
      week,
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
