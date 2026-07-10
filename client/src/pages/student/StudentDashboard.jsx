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
import { formatDate, getRemarks, getPerformanceColor } from '../../utils/helpers';

const WEEKS = ['Week 1', 'Week 2', 'Week 3', 'Grand Test'];

export const StudentDashboard = () => {
  const [student, setStudent] = useState(null);
  const [allAssessments, setAllAssessments] = useState({});
  const [weekStatuses, setWeekStatuses] = useState({});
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

        // Fetch submission status for each week
        const statusMap = {};
        for (const week of WEEKS) {
          try {
            const statusRes = await getSubmissionStatus(week);
            statusMap[week] = statusRes.data;
          } catch (error) {
            console.log(`Error fetching status for ${week}:`, error);
            statusMap[week] = { status: 'error', reason: 'Error loading status' };
          }
        }
        setWeekStatuses(statusMap);

        // Initialize forms
        const formsMap = {};
        WEEKS.forEach(week => {
          formsMap[week] = { aptitude: '', verbal: '', coding: '', total: '' };
        });
        setForms(formsMap);

        // Initialize submitting state
        const submittingMap = {};
        WEEKS.forEach(week => {
          submittingMap[week] = false;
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

  const handleSubmit = async (week) => {
    try {
      setSubmitting(prev => ({ ...prev, [week]: true }));
      
      const payload = {
        week,
        aptitude: Number(forms[week].aptitude),
        verbal: Number(forms[week].verbal),
        coding: Number(forms[week].coding),
        total: Number(forms[week].total),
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
        [week]: { aptitude: '', verbal: '', coding: '', total: '' }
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
      [week]: { aptitude: '', verbal: '', coding: '', total: '' }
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
                  {getTotalSubmitted()} / 4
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
            {WEEKS.map((week) => {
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
                        <p className="text-gray-600 text-sm mb-2">Coding</p>
                        <p className="text-2xl font-bold text-purple-600">{assessment.coding}</p>
                        <p className="text-xs text-gray-500 mt-1">/100</p>
                      </div>

                      <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4 text-center border-2 border-green-300">
                        <p className="text-gray-600 text-sm mb-2 font-bold">Total</p>
                        <p className="text-2xl font-bold text-green-600">{Math.round(assessment.total)}</p>
                      </div>
                    </div>
                  )}

                  {/* Submission Form - If Open and Not Submitted */}
                  {isOpen && !isSubmitted && (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                        <div>
                          <label className="text-sm font-medium text-gray-700">Aptitude</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="0-100"
                            value={forms[week]?.aptitude || ''}
                            onChange={(e) => setForms(prev => ({
                              ...prev,
                              [week]: { ...prev[week], aptitude: e.target.value }
                            }))}
                            className="w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="text-sm font-medium text-gray-700">Verbal</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="0-100"
                            value={forms[week]?.verbal || ''}
                            onChange={(e) => setForms(prev => ({
                              ...prev,
                              [week]: { ...prev[week], verbal: e.target.value }
                            }))}
                            className="w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="text-sm font-medium text-gray-700">Coding</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="0-100"
                            value={forms[week]?.coding || ''}
                            onChange={(e) => setForms(prev => ({
                              ...prev,
                              [week]: { ...prev[week], coding: e.target.value }
                            }))}
                            className="w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="text-sm font-medium text-gray-700">Total</label>
                          <input
                            type="number"
                            min="0"
                            max="300"
                            placeholder="0-300"
                            value={forms[week]?.total || ''}
                            onChange={(e) => setForms(prev => ({
                              ...prev,
                              [week]: { ...prev[week], total: e.target.value }
                            }))}
                            className="w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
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
            })}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
