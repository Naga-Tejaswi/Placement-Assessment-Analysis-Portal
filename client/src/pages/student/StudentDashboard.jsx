import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layouts/DashboardLayout';
import { Card, Badge } from '../../components/common/FormElements';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../hooks/useToast';
import {
  getStudentProfile,
  getSubmissionStatus,
  submitStudentAssessment,
  getWeekAssessment,
  getStudentAssessments,
  getSubmissionWindows,
} from '../../services/authService';
import {
  User,
  BookOpen,
  Award,
  Calendar,
  Building,
  Users,
  Lock,
  CheckCircle,
  Clock,
} from 'lucide-react';
import { formatDate, getRemarks, getPerformanceColor, formatScore } from '../../utils/helpers';
import { sortWeeks } from '../../utils/weekUtils';

export const StudentDashboard = () => {
  const [student, setStudent] = useState(null);
  const [allAssessments, setAllAssessments] = useState({});
  const [weekStatuses, setWeekStatuses] = useState({});
  const [submissionWindows, setSubmissionWindows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [forms, setForms] = useState({});
  const [submitting, setSubmitting] = useState({});
  const { addToast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch student profile
        const profileRes = await getStudentProfile();
        setStudent(profileRes.data.student);

        // Fetch all assessments
        try {
          const assessmentsRes = await getStudentAssessments();
          const assessmentMap = {};
          assessmentsRes.data.assessments?.forEach(assessment => {
            assessmentMap[assessment.week] = assessment;
          });
          setAllAssessments(assessmentMap);
        } catch (err) {
          console.log('No assessments yet');
        }

        // Fetch student submission windows
        let windowList = [];
        try {
          const windowsRes = await getSubmissionWindows();
          windowList = windowsRes.data.submissionWindows || [];
          const weekOrder = sortWeeks(windowList.map((window) => window.week));
          windowList.sort((a, b) => {
            const aIndex = weekOrder.indexOf(a.week);
            const bIndex = weekOrder.indexOf(b.week);
            return aIndex - bIndex;
          });
          setSubmissionWindows(windowList);
        } catch (err) {
          console.log('No submission windows available', err);
        }

        // Fetch submission status for each available window
        const statusMap = {};
        for (const window of windowList) {
          try {
            const statusRes = await getSubmissionStatus(window.week);
            statusMap[window.week] = statusRes.data;
          } catch (error) {
            console.log(`Error fetching status for ${window.week}:`, error);
            statusMap[window.week] = { status: 'error', reason: 'Error loading status' };
          }
        }
        setWeekStatuses(statusMap);

        // Initialize forms
        const formsMap = {};
        windowList.forEach(window => {
          formsMap[window.week] = { aptitude: '', reasoning: '', verbal: '', coding: '', total: '' };
        });
        setForms(formsMap);

        // Initialize submitting state
        const submittingMap = {};
        windowList.forEach(window => {
          submittingMap[window.week] = false;
        });
        setSubmitting(submittingMap);
      } catch (error) {
        addToast(
          error.response?.data?.message || 'Failed to load data',
          'error'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [addToast]);

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSkeleton count={3} />
      </DashboardLayout>
    );
  }

  const validateScores = (week) => {
    const weekValues = forms[week] || {};
    const fields = ['aptitude', 'reasoning', 'verbal', 'coding', 'total'];

    for (const field of fields) {
      const rawValue = weekValues[field];
      if (rawValue === '' || rawValue === undefined) {
        continue;
      }

      const numericValue = Number(rawValue);
      if (Number.isNaN(numericValue) || numericValue < 0 || numericValue > 100) {
        addToast('Score values must be numeric and between 0 and 100.', 'error');
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (week) => {
    const confirmMessage = 'Please check your scores before submitting. Once submitted, they may not be editable. Do you want to continue?';
    if (!window.confirm(confirmMessage)) {
      return;
    }

    try {
      setSubmitting(prev => ({ ...prev, [week]: true }));
      
      const payload = {
        week,
        aptitude: forms[week].aptitude === '' ? undefined : Number(forms[week].aptitude),
        reasoning: forms[week].reasoning === '' ? undefined : Number(forms[week].reasoning),
        verbal: forms[week].verbal === '' ? undefined : Number(forms[week].verbal),
        coding: forms[week].coding === '' ? undefined : Number(forms[week].coding),
        total: forms[week].total === '' ? undefined : Number(forms[week].total),
      };

      const res = await submitStudentAssessment(payload);
      addToast(res.data.message || 'Submitted successfully', 'success');
      
      // Refresh all assessments to show submitted marks
      try {
        const assessmentsRes = await getStudentAssessments();
        const assessmentMap = {};
        assessmentsRes.data.assessments?.forEach(assessment => {
          assessmentMap[assessment.week] = assessment;
        });
        setAllAssessments(assessmentMap);
      } catch (err) {
        console.log('Error refreshing assessments:', err);
      }
      
      // Refresh statuses
      const statusRes = await getSubmissionStatus(week);
      setWeekStatuses(prev => ({ ...prev, [week]: statusRes.data }));
      
      // Clear form
      setForms(prev => ({
        ...prev,
        [week]: { aptitude: '', reasoning: '', verbal: '', coding: '', total: '' }
      }));
    } catch (err) {
      addToast(err.response?.data?.message || 'Submission failed', 'error');
    } finally {
      setSubmitting(prev => ({ ...prev, [week]: false }));
    }
  };

  const handleReset = (week) => {
    setForms(prev => ({
      ...prev,
      [week]: { aptitude: '', reasoning: '', verbal: '', coding: '', total: '' }
    }));
  };

  const handleInputChange = (week, field, value) => {
    const cleaned = value.replace(/[^0-9]/g, '');
    const numericValue = cleaned === '' ? '' : Number(cleaned);
    const normalizedValue =
      cleaned === ''
        ? ''
        : numericValue > 100
        ? 100
        : numericValue;

    setForms(prev => ({
      ...prev,
      [week]: { ...prev[week], [field]: normalizedValue }
    }));
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'open':
        return <Clock className="w-5 h-5 text-green-600" />;
      case 'submitted':
        return <CheckCircle className="w-5 h-5 text-blue-600" />;
      case 'closed':
      case 'not_opened':
      case 'pending':
        return <Lock className="w-5 h-5 text-red-600" />;
      default:
        return <Clock className="w-5 h-5 text-gray-600" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'open':
        return 'bg-green-50 border-green-200';
      case 'submitted':
        return 'bg-blue-50 border-blue-200';
      case 'closed':
        return 'bg-red-50 border-red-200';
      case 'not_opened':
        return 'bg-orange-50 border-orange-200';
      case 'pending':
        return 'bg-yellow-50 border-yellow-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const getTotalSubmitted = () => Object.keys(allAssessments).length;
  const totalWindows = submissionWindows.length;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Welcome Section */}
        <div>
          <h1 className="text-4xl font-bold text-gray-800">
            Welcome, {student?.name}!
          </h1>
          <p className="text-gray-600 mt-2">
            Complete your weekly assessments. Admin can open/close weeks anytime.
          </p>
        </div>

        {/* Student Information Card */}
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200">
          <div className="flex items-start gap-6">
            {/* Avatar */}
            <div className="w-24 h-24 bg-blue-200 rounded-lg flex items-center justify-center">
              <User className="w-12 h-12 text-blue-600" />
            </div>

            {/* Details */}
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                {student?.name}
              </h2>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Roll Number</p>
                  <p className="font-semibold text-gray-800">
                    {student?.rollNumber}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Email</p>
                  <p className="font-semibold text-gray-800 truncate">
                    {student?.email}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Year</p>
                  <p className="font-semibold text-gray-800">
                    {student?.year} Year
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Branch</p>
                  <p className="font-semibold text-gray-800">
                    {student?.branch}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Section</p>
                  <p className="font-semibold text-gray-800">
                    {student?.section}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Progress Summary */}
        <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
          <Card className="border-2 border-green-200 bg-green-50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Assessments Submitted</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {getTotalSubmitted()} / {totalWindows || 4}
                </p>
              </div>
              <CheckCircle className="w-12 h-12 text-green-400" />
            </div>
          </Card>
        </div>

        {/* All Weeks Section */}
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-6">All Assessment Weeks</h2>
          <div className="space-y-4">
            {submissionWindows.length === 0 ? (
              <div className="p-6 bg-white rounded-lg border text-center">
                <p className="text-gray-600">No assessment windows are configured yet. Please check back later.</p>
              </div>
            ) : (
              submissionWindows.map((window) => {
                const week = window.week;
                const status = weekStatuses[week] || {};
                const assessment = allAssessments[week];
                const isOpen = status.status === 'open';
                const isSubmitted = status.status === 'submitted';

                return (
                  <Card key={week} className={`border-2 ${getStatusColor(status.status)}`}>
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4 pb-4 border-b">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(status.status)}
                        <div>
                          <h3 className="text-lg font-bold text-gray-800">{week}</h3>
                          <p className="text-sm text-gray-600">
                            Status: <span className="font-semibold">{status.status?.toUpperCase() || 'ERROR'}</span>
                          </p>
                        </div>
                      </div>
                      <Badge variant={isSubmitted ? 'blue' : isOpen ? 'green' : 'gray'}>
                        {isSubmitted ? 'SUBMITTED' : isOpen ? 'OPEN' : 'CLOSED'}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 mb-4 text-sm text-gray-600">
                      {window.openDate && (
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          <span>Opens: {new Date(window.openDate).toLocaleString()}</span>
                        </div>
                      )}
                      {window.closeDate && (
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          <span>Closes: {new Date(window.closeDate).toLocaleString()}</span>
                        </div>
                      )}
                    </div>

                    {/* Status Message */}
                    <div className="mb-4 p-3 bg-white rounded-lg border">
                      <p className="text-sm text-gray-700">{status.reason || 'Loading...'}</p>
                    </div>

                    {/* Assessment Scores - If Submitted */}
                    {isSubmitted && assessment && (
                      <div className="grid grid-cols-4 gap-4 mb-6">
                        <div className="bg-white rounded-lg p-4 text-center border">
                          <p className="text-gray-600 text-sm mb-2">Aptitude</p>
                          <p className="text-2xl font-bold text-blue-600">{assessment.aptitude}</p>
                          <p className="text-xs text-gray-500 mt-1">/100</p>
                        </div>

                        <div className="bg-white rounded-lg p-4 text-center border">
                          <p className="text-gray-600 text-sm mb-2">Verbal</p>
                          <p className="text-2xl font-bold text-indigo-600">{assessment.verbal}</p>
                          <p className="text-xs text-gray-500 mt-1">/100</p>
                        </div>

                        <div className="bg-white rounded-lg p-4 text-center border">
                          <p className="text-gray-600 text-sm mb-2">Programming</p>
                          <p className="text-2xl font-bold text-purple-600">{formatScore(assessment.coding)}</p>
                          <p className="text-xs text-gray-500 mt-1">/100</p>
                        </div>

                        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4 text-center border-2 border-green-300">
                          <p className="text-gray-600 text-sm mb-2 font-bold">Assignment Score</p>
                          <p className="text-2xl font-bold text-green-600">{formatScore(assessment.total)}</p>
                        </div>
                      </div>
                    )}

                    {/* Submission Form - If Open and Not Submitted */}
                    {isOpen && !isSubmitted && (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
                          <div>
                            <label className="text-sm font-medium text-gray-700">Aptitude</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              maxLength="3"
                              placeholder="0-100"
                              value={forms[week]?.aptitude || ''}
                              onChange={(e) => handleInputChange(week, 'aptitude', e.target.value)}
                              disabled={status.allowAptitude === false}
                              className={`w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${status.allowAptitude === false ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                            />
                            {status.allowAptitude === false && (
                              <p className="text-xs text-red-600 mt-1">Disabled by admin</p>
                            )}
                          </div>

                          <div>
                            <label className="text-sm font-medium text-gray-700">Reasoning</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              maxLength="3"
                              placeholder="0-100"
                              value={forms[week]?.reasoning || ''}
                              onChange={(e) => handleInputChange(week, 'reasoning', e.target.value)}
                              disabled={status.allowReasoning === false}
                              className={`w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${status.allowReasoning === false ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                            />
                            {status.allowReasoning === false && (
                              <p className="text-xs text-red-600 mt-1">Disabled by admin</p>
                            )}
                          </div>

                          <div>
                            <label className="text-sm font-medium text-gray-700">Verbal</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              maxLength="3"
                              placeholder="0-100"
                              value={forms[week]?.verbal || ''}
                              onChange={(e) => handleInputChange(week, 'verbal', e.target.value)}
                              disabled={status.allowVerbal === false}
                              className={`w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${status.allowVerbal === false ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                            />
                            {status.allowVerbal === false && (
                              <p className="text-xs text-red-600 mt-1">Disabled by admin</p>
                            )}
                          </div>

                          <div>
                            <label className="text-sm font-medium text-gray-700">Programming</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              maxLength="3"
                              placeholder="0-100"
                              value={forms[week]?.coding || ''}
                              onChange={(e) => handleInputChange(week, 'coding', e.target.value)}
                              disabled={status.allowCoding === false}
                              className={`w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${status.allowCoding === false ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                            />
                            {status.allowCoding === false && (
                              <p className="text-xs text-red-600 mt-1">Disabled by admin</p>
                            )}
                          </div>

                          <div>
                            <label className="text-sm font-medium text-gray-700">Assessment Score</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              maxLength="3"
                              placeholder="0-100"
                              value={forms[week]?.total || ''}
                              onChange={(e) => handleInputChange(week, 'total', e.target.value)}
                              disabled={status.allowTotal === false}
                              className={`w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${status.allowTotal === false ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                            />
                            {status.allowTotal === false && (
                              <p className="text-xs text-red-600 mt-1">Disabled by admin</p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <button
                            className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-green-700"
                            disabled={submitting[week]}
                            onClick={() => handleSubmit(week)}
                          >
                            {submitting[week] ? 'Submitting...' : 'Submit Assessment'}
                          </button>

                          <button
                            className="px-4 py-2 border border-gray-300 rounded-lg font-medium hover:bg-gray-50"
                            onClick={() => handleReset(week)}
                          >
                            Reset
                          </button>
                        </div>
                      </>
                    )}

                    {/* Closed Message */}
                    {!isOpen && !isSubmitted && (
                      <div className="p-4 bg-white rounded-lg text-center border">
                        <p className="text-gray-600 font-medium">
                          {status.reason || 'Submission window is closed'}
                        </p>
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
