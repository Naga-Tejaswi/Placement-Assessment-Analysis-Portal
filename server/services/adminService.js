import Student from '../models/Student.js';
import WeeklyAssessment from '../models/WeeklyAssessment.js';
import AdminActivityLog from '../models/AdminActivityLog.js';
import { updateRanksForWeek, getRemarks } from './rankingService.js';
import { sendNotificationEmail } from './emailService.js';

// Add new student
export const addStudent = async (studentData, adminId) => {
  try {
    const existingStudent = await Student.findOne({
      $or: [{ email: studentData.email }, { rollNumber: studentData.rollNumber }],
    });

    if (existingStudent) {
      throw new Error('Student with this email or roll number already exists');
    }

    const student = new Student(studentData);
    await student.save();

    // Log activity (include adminId only when present)
    {
      const logPayload = {
        action: 'ADD_STUDENT',
        targetId: student._id,
        details: { name: student.name, email: student.email },
      };
      if (adminId) logPayload.adminId = adminId;
      await AdminActivityLog.create(logPayload);
    }

    return student;
  } catch (error) {
    console.error('Error adding student:', error);
    throw error;
  }
};

// Update student
export const updateStudent = async (studentId, updateData, adminId) => {
  try {
    const student = await Student.findByIdAndUpdate(studentId, updateData, {
      new: true,
      runValidators: true,
    });

    if (!student) {
      throw new Error('Student not found');
    }

    // Log activity (include adminId only when present)
    {
      const logPayload = {
        action: 'UPDATE_STUDENT',
        targetId: student._id,
        details: updateData,
      };
      if (adminId) logPayload.adminId = adminId;
      await AdminActivityLog.create(logPayload);
    }

    return student;
  } catch (error) {
    console.error('Error updating student:', error);
    throw error;
  }
};

// Delete student
export const deleteStudent = async (studentId, adminId) => {
  try {
    const student = await Student.findByIdAndDelete(studentId);

    if (!student) {
      throw new Error('Student not found');
    }

    // Delete all assessments for this student
    await WeeklyAssessment.deleteMany({ studentId });

    // Log activity (include adminId only when present)
    {
      const logPayload = {
        action: 'DELETE_STUDENT',
        targetId: studentId,
        details: { name: student.name, email: student.email },
      };
      if (adminId) logPayload.adminId = adminId;
      await AdminActivityLog.create(logPayload);
    }

    return student;
  } catch (error) {
    console.error('Error deleting student:', error);
    throw error;
  }
};

// Get all students with filters and pagination
export const getAllStudents = async (filters = {}, page = 1, limit = 10) => {
  try {
    const query = {};

      if (filters.branch) query.branch = filters.branch;
    if (filters.year) query.year = filters.year;
    if (filters.section) query.section = filters.section;
    if (filters.search) {
      query.$or = [
        { name: { $regex: filters.search, $options: 'i' } },
        { email: { $regex: filters.search, $options: 'i' } },
        { rollNumber: { $regex: filters.search, $options: 'i' } },
      ];
    }

    let weekStudentIds;
    if (filters.week) {
      weekStudentIds = await WeeklyAssessment.distinct('studentId', {
        week: filters.week,
      });
    }

    if (filters.highestScore) {
      const topAssessment = await WeeklyAssessment.findOne().sort({ total: -1 }).lean();
      if (topAssessment && topAssessment.total !== undefined) {
        const topStudentIds = await WeeklyAssessment.distinct('studentId', {
          total: topAssessment.total,
        });
        query._id = { $in: topStudentIds };
      } else {
        query._id = { $in: [] };
      }
    } else if (filters.attempted) {
      const attemptedQuery = filters.week ? { week: filters.week } : {};
      const attemptedStudentIds = await WeeklyAssessment.distinct('studentId', attemptedQuery);
      if (filters.attempted === 'attempted') {
        query._id = { $in: attemptedStudentIds };
      } else if (filters.attempted === 'unattempted') {
        query._id = { $nin: attemptedStudentIds };
      }
    } else if (weekStudentIds) {
      query._id = { $in: weekStudentIds };
    }

    const skip = (page - 1) * limit;
    const students = await Student.find(query).skip(skip).limit(limit).sort({
      createdAt: -1,
    });

    const total = await Student.countDocuments(query);

    return {
      students,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    console.error('Error getting students:', error);
    throw error;
  }
};

export const getStudentsForExport = async (filters = {}) => {
  try {
    const query = {};

    if (filters.branch) query.branch = filters.branch;
    if (filters.year) query.year = filters.year;
    if (filters.section) query.section = filters.section;
    if (filters.search) {
      query.$or = [
        { name: { $regex: filters.search, $options: 'i' } },
        { email: { $regex: filters.search, $options: 'i' } },
        { rollNumber: { $regex: filters.search, $options: 'i' } },
      ];
    }

    let weekStudentIds;
    if (filters.week) {
      weekStudentIds = await WeeklyAssessment.distinct('studentId', {
        week: filters.week,
      });
    }

    if (filters.attempted) {
      const attemptedQuery = filters.week ? { week: filters.week } : {};
      const attemptedStudentIds = await WeeklyAssessment.distinct('studentId', attemptedQuery);
      if (filters.attempted === 'attempted') {
        query._id = { $in: attemptedStudentIds };
      } else if (filters.attempted === 'unattempted') {
        query._id = { $nin: attemptedStudentIds };
      }
    } else if (weekStudentIds) {
      query._id = { $in: weekStudentIds };
    }

    const students = await Student.find(query).sort({ createdAt: -1 });
    return students;
  } catch (error) {
    console.error('Error getting students for export:', error);
    throw error;
  }
};

// Add or update marks
export const submitAssessment = async (assessmentData, adminId) => {
  try {
    const student = await Student.findById(assessmentData.studentId);
    if (!student) {
      throw new Error('Student not found');
    }

    let assessment = await WeeklyAssessment.findOne({
      studentId: assessmentData.studentId,
      week: assessmentData.week,
    });

    let isNewAssessment = false;
    if (assessment) {
      // Update existing
      assessment.aptitude = assessmentData.aptitude !== undefined && assessmentData.aptitude !== null ? assessmentData.aptitude : assessment.aptitude;
      assessment.reasoning = assessmentData.reasoning !== undefined && assessmentData.reasoning !== null ? assessmentData.reasoning : assessment.reasoning;
      assessment.verbal = assessmentData.verbal !== undefined && assessmentData.verbal !== null ? assessmentData.verbal : assessment.verbal;
      assessment.coding = assessmentData.coding !== undefined && assessmentData.coding !== null ? assessmentData.coding : assessment.coding;
      // Use manual total if provided, otherwise compute average
      if (assessmentData.total !== undefined && assessmentData.total !== null) {
        assessment.total = Number(assessmentData.total);
      } else {
        const scores = [assessment.aptitude, assessment.reasoning, assessment.verbal, assessment.coding].filter(
          (score) => typeof score === 'number' && !Number.isNaN(score)
        );
        assessment.total = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      }
      assessment.percentage = assessment.total;
      assessment.remarks = getRemarks(assessment.total);
      assessment.submittedBy = adminId;
      assessment.submittedDate = new Date();
    } else {
      isNewAssessment = true;
      // Create new
      const scores = [assessmentData.aptitude, assessmentData.reasoning, assessmentData.verbal, assessmentData.coding].filter(
        (score) => typeof score === 'number' && !Number.isNaN(score)
      );
      const computedTotal =
        assessmentData.total !== undefined && assessmentData.total !== null
          ? Number(assessmentData.total)
          : scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

      assessment = new WeeklyAssessment({
        studentId: assessmentData.studentId,
        week: assessmentData.week,
        aptitude: assessmentData.aptitude,
        reasoning: assessmentData.reasoning,
        verbal: assessmentData.verbal,
        coding: assessmentData.coding,
        total: computedTotal,
        percentage: computedTotal,
        remarks: getRemarks(computedTotal),
        submittedBy: adminId,
      });
    }

    await assessment.save();

    // Update ranks for the week
    await updateRanksForWeek(assessmentData.week);

    assessment = await WeeklyAssessment.findById(assessment._id);

    // Send email notification
    await sendNotificationEmail(
      student.email,
      student.name,
      assessmentData.week,
      assessment.total
    );

    // Log activity (include adminId only when present)
    {
      const logPayload = {
        action: assessment ? 'UPDATE_MARKS' : 'ADD_MARKS',
        targetId: assessmentData.studentId,
        details: {
          week: assessmentData.week,
          marks: assessment.total,
        },
      };
      if (adminId) logPayload.adminId = adminId;
      await AdminActivityLog.create(logPayload);
    }

    return assessment;
  } catch (error) {
    console.error('Error submitting assessment:', error);
    throw error;
  }
};

// Get rankings
export const getRankings = async (week, filters = {}) => {
  try {
    const { branch, year, section, attempted } = filters;

    // Build a student filter for branch/year/section when needed
    const studentFilter = {};
    if (branch) studentFilter.branch = branch;
    if (year) studentFilter.year = year;
    if (section) studentFilter.section = section;

    if (attempted === 'unattempted') {
      const attemptedStudentIds = await WeeklyAssessment.distinct('studentId', { week });
      const unattemptedStudents = await Student.find({
        ...studentFilter,
        _id: { $nin: attemptedStudentIds },
      }).sort({ rollNumber: 1 });

      return unattemptedStudents.map((student, index) => ({
        rank: index + 1,
        studentId: student._id,
        name: student.name,
        email: student.email,
        rollNumber: student.rollNumber,
        branch: student.branch,
        year: student.year,
        section: student.section,
        total: 0,
        aptitude: 0,
        verbal: 0,
        coding: 0,
        remarks: 'Unattempted',
      }));
    }

    const assessments = await WeeklyAssessment.find({ week })
      .populate('studentId')
      .sort({ total: -1 });

    let filteredAssessments = assessments;
    if (branch) {
      filteredAssessments = filteredAssessments.filter(
        (a) => a.studentId.branch === branch
      );
    }
    if (year) {
      filteredAssessments = filteredAssessments.filter(
        (a) => a.studentId.year === year
      );
    }
    if (section) {
      filteredAssessments = filteredAssessments.filter(
        (a) => a.studentId.section === section
      );
    }

    const attemptedRankings = filteredAssessments.map((assessment, index) => ({
      rank: index + 1,
      studentId: assessment.studentId._id,
      name: assessment.studentId.name,
      email: assessment.studentId.email,
      rollNumber: assessment.studentId.rollNumber,
      branch: assessment.studentId.branch,
      year: assessment.studentId.year,
      section: assessment.studentId.section,
      total: assessment.total,
      aptitude: assessment.aptitude,
      verbal: assessment.verbal,
      coding: assessment.coding,
      remarks: assessment.remarks,
    }));

    if (!attempted) {
      const attemptedStudentIds = filteredAssessments.map((assessment) => assessment.studentId._id);
      const unattemptedStudents = await Student.find({
        ...studentFilter,
        _id: { $nin: attemptedStudentIds },
      }).sort({ rollNumber: 1 });

      const unattemptedRankings = unattemptedStudents.map((student, index) => ({
        rank: attemptedRankings.length + index + 1,
        studentId: student._id,
        name: student.name,
        email: student.email,
        rollNumber: student.rollNumber,
        branch: student.branch,
        year: student.year,
        section: student.section,
        total: 0,
        aptitude: 0,
        verbal: 0,
        coding: 0,
        remarks: 'Unattempted',
      }));

      return [...attemptedRankings, ...unattemptedRankings];
    }

    return attemptedRankings;
  } catch (error) {
    console.error('Error getting rankings:', error);
    throw error;
  }
};
