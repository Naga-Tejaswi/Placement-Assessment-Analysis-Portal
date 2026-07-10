import Student from '../models/Student.js';
import WeeklyAssessment from '../models/WeeklyAssessment.js';

// Calculate class rank (same branch, year, section)
export const calculateClassRank = async (studentId, week) => {
  try {
    const student = await Student.findById(studentId);
    if (!student) throw new Error('Student not found');

    const assessments = await WeeklyAssessment.find({
      week: week,
    }).populate({
      path: 'studentId',
      match: {
        branch: student.branch,
        year: student.year,
        section: student.section,
      },
      select: '_id',
    });

    // Filter populated results and sort by total marks (descending)
    const studentAssessments = assessments
      .filter((a) => a.studentId !== null)
      .sort((a, b) => b.total - a.total);

    const rank = studentAssessments.findIndex(
      (a) => a.studentId._id.toString() === studentId.toString()
    );

    return rank + 1;
  } catch (error) {
    console.error('Error calculating class rank:', error);
    return null;
  }
};

// Calculate branch rank (same branch, year)
export const calculateBranchRank = async (studentId, week) => {
  try {
    const student = await Student.findById(studentId);
    if (!student) throw new Error('Student not found');

    const assessments = await WeeklyAssessment.find({
      week: week,
    }).populate({
      path: 'studentId',
      match: {
        branch: student.branch,
        year: student.year,
      },
      select: '_id',
    });

    const studentAssessments = assessments
      .filter((a) => a.studentId !== null)
      .sort((a, b) => b.total - a.total);

    const rank = studentAssessments.findIndex(
      (a) => a.studentId._id.toString() === studentId.toString()
    );

    return rank + 1;
  } catch (error) {
    console.error('Error calculating branch rank:', error);
    return null;
  }
};

// Update ranks for all students in a week
export const updateRanksForWeek = async (week) => {
  try {
    const assessments = await WeeklyAssessment.find({ week }).populate(
      'studentId'
    );

    if (assessments.length === 0) return;

    // Group by branch, year, section for class ranks
    const classGroups = {};
    assessments.forEach((assessment) => {
      const key = `${assessment.studentId.branch}-${assessment.studentId.year}-${assessment.studentId.section}`;
      if (!classGroups[key]) {
        classGroups[key] = [];
      }
      classGroups[key].push(assessment);
    });

    // Update class ranks
    Object.values(classGroups).forEach((group) => {
      group.sort((a, b) => b.total - a.total);
      group.forEach((assessment, index) => {
        assessment.classRank = index + 1;
      });
    });

    // Group by branch, year for branch ranks
    const branchGroups = {};
    assessments.forEach((assessment) => {
      const key = `${assessment.studentId.branch}-${assessment.studentId.year}`;
      if (!branchGroups[key]) {
        branchGroups[key] = [];
      }
      branchGroups[key].push(assessment);
    });

    // Update branch ranks
    Object.values(branchGroups).forEach((group) => {
      group.sort((a, b) => b.total - a.total);
      group.forEach((assessment, index) => {
        assessment.branchRank = index + 1;
      });
    });

    // Save all updated assessments
    await Promise.all(assessments.map((assessment) => assessment.save()));
  } catch (error) {
    console.error('Error updating ranks for week:', error);
  }
};

// Get performance remarks based on percentage
export const getRemarks = (percentage) => {
  if (percentage >= 80) return 'Excellent';
  if (percentage >= 60) return 'Good';
  if (percentage >= 40) return 'Average';
  return 'Needs Improvement';
};

// Get student performance analytics
export const getStudentAnalytics = async (studentId) => {
  try {
    const assessments = await WeeklyAssessment.find({ studentId }).sort({
      week: 1,
    });

    if (assessments.length === 0) {
      return {
        weeklyPerformance: [],
        subjectWisePerformance: { aptitude: 0, verbal: 0, coding: 0 },
        overallStats: {
          highestScore: 0,
          lowestScore: 0,
          averageScore: 0,
          bestWeek: null,
          worstWeek: null,
        },
      };
    }

    const weeklyPerformance = assessments.map((a) => ({
      week: a.week,
      total: a.total,
      aptitude: a.aptitude,
      verbal: a.verbal,
      coding: a.coding,
    }));

    const avgAptitude =
      assessments.reduce((sum, a) => sum + a.aptitude, 0) /
      assessments.length;
    const avgVerbal =
      assessments.reduce((sum, a) => sum + a.verbal, 0) / assessments.length;
    const avgCoding =
      assessments.reduce((sum, a) => sum + a.coding, 0) / assessments.length;

    const totals = assessments.map((a) => a.total);
    const highestScore = Math.max(...totals);
    const lowestScore = Math.min(...totals);
    const averageScore = totals.reduce((a, b) => a + b, 0) / totals.length;

    const bestWeekAssessment = assessments.reduce((max, a) =>
      a.total > max.total ? a : max
    );
    const worstWeekAssessment = assessments.reduce((min, a) =>
      a.total < min.total ? a : min
    );

    return {
      weeklyPerformance,
      subjectWisePerformance: {
        aptitude: Math.round(avgAptitude),
        verbal: Math.round(avgVerbal),
        coding: Math.round(avgCoding),
      },
      overallStats: {
        highestScore: Math.round(highestScore),
        lowestScore: Math.round(lowestScore),
        averageScore: Math.round(averageScore),
        bestWeek: bestWeekAssessment.week,
        worstWeek: worstWeekAssessment.week,
      },
    };
  } catch (error) {
    console.error('Error getting student analytics:', error);
    throw error;
  }
};
