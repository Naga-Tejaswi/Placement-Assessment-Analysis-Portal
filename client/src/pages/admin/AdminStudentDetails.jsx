import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layouts/DashboardLayout';
import { Card, Badge, Button } from '../../components/common/FormElements';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../hooks/useToast';
import { getStudent, submitAssessment, getAdminSubmissionWindows } from '../../services/authService';
import { formatDate, formatScore } from '../../utils/helpers';
import { ArrowLeft, Edit, CheckCircle, XCircle, Clock, Calendar, User } from 'lucide-react';
import { sortWeeks } from '../../utils/weekUtils';

export const AdminStudentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [student, setStudent] = useState(null);
  const [assessments, setAssessments] = useState({});
  const [submissionWindows, setSubmissionWindows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingWeek, setEditingWeek] = useState(null);
  const [formState, setFormState] = useState({ aptitude: '', reasoning: '', verbal: '', coding: '', total: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const [studentRes, windowRes] = await Promise.all([
          getStudent(id),
          getAdminSubmissionWindows(),
        ]);

        setStudent(studentRes.data.student);
        const assessmentMap = {};
        (studentRes.data.assessments || []).forEach((assessment) => {
          assessmentMap[assessment.week] = assessment;
        });
        setAssessments(assessmentMap);

        const windows = windowRes.data.submissionWindows || [];
        const sortedWeeks = sortWeeks(windows.map((window) => window.week));
        const sortedWindows = sortedWeeks.map((week) => windows.find((window) => window.week === week)).filter(Boolean);
        setSubmissionWindows(sortedWindows);
      } catch (error) {
        addToast(error.response?.data?.message || 'Failed to load student dashboard', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, addToast]);

  const handleEdit = (week) => {
    const assessment = assessments[week] || {};
    setEditingWeek(week);
    setFormState({
      aptitude: assessment.aptitude ?? '',
      reasoning: assessment.reasoning ?? '',
      verbal: assessment.verbal ?? '',
      coding: assessment.coding ?? '',
      total: assessment.total ?? '',
    });
  };

  const handleCancel = () => {
    setEditingWeek(null);
    setFormState({ aptitude: '', reasoning: '', verbal: '', coding: '', total: '' });
  };

  const computeTotal = (aptitudeValue, reasoningValue, verbalValue, codingValue) => {
    const aptitude = Number(aptitudeValue);
    const reasoning = Number(reasoningValue);
    const verbal = Number(verbalValue);
    const coding = Number(codingValue);

    if ([aptitude, reasoning, verbal, coding].some((value) => Number.isNaN(value))) {
      return '';
    }

    return Math.round((aptitude + reasoning + verbal + coding) / 4);
  };

  const handleSave = async () => {
    const aptitude = Number(formState.aptitude);
    const reasoning = Number(formState.reasoning);
    const verbal = Number(formState.verbal);
    const coding = Number(formState.coding);
    let total = formState.total === '' ? computeTotal(aptitude, reasoning, verbal, coding) : Number(formState.total);

    if ([aptitude, reasoning, verbal, coding].some((value) => Number.isNaN(value) || value < 0 || value > 100)) {
      addToast('Scores must be numbers between 0 and 100.', 'error');
      return;
    }

    if (Number.isNaN(total) || total < 0 || total > 100) {
      addToast('Total score must be a number between 0 and 100.', 'error');
      return;
    }

    try {
      setSaving(true);
      const response = await submitAssessment({
        studentId: id,
        week: editingWeek,
        aptitude,
        reasoning,
        verbal,
        coding,
        total,
      });

      const updatedAssessment = {
        week: response.data.assessment.week,
        aptitude: response.data.assessment.aptitude,
        reasoning: response.data.assessment.reasoning,
        verbal: response.data.assessment.verbal,
        coding: response.data.assessment.coding,
        total: response.data.assessment.total,
      };

      setAssessments((prev) => ({
        ...prev,
        [editingWeek]: updatedAssessment,
      }));
      setEditingWeek(null);
      addToast('Assessment updated successfully', 'success');
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to save assessment', 'error');
    } finally {
      setSaving(false);
    }
  };

  const getTotalSubmitted = () =>
    Object.values(assessments).filter((assessment) => assessment && assessment.total !== undefined).length;

  const getStatusIcon = (week) => {
    const assessment = assessments[week];
    if (assessment?.total !== undefined) {
      return <CheckCircle className="w-5 h-5 text-green-600" />;
    }
    return <Clock className="w-5 h-5 text-gray-600" />;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSkeleton count={3} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <Button variant="outline" onClick={() => navigate('/admin/students')}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to students
          </Button>
          <div>
            <h1 className="text-4xl font-bold text-gray-800">{student?.name}</h1>
            <p className="text-gray-600 mt-1">
              {student?.rollNumber} • {student?.branch} / {student?.year} • Section {student?.section}
            </p>
          </div>
        </div>

        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="w-24 h-24 bg-blue-200 rounded-lg flex items-center justify-center">
                <User className="w-12 h-12 text-blue-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">{student?.name}</h2>
                <p className="text-gray-600">{student?.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <p className="text-sm text-gray-600">Roll Number</p>
                <p className="font-semibold text-gray-800">{student?.rollNumber}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Year</p>
                <p className="font-semibold text-gray-800">{student?.year} Year</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Branch</p>
                <p className="font-semibold text-gray-800">{student?.branch}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Section</p>
                <p className="font-semibold text-gray-800">{student?.section}</p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="border-2 border-green-200 bg-green-50">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-gray-600 text-sm">Assessments Submitted</p>
              <p className="text-3xl font-bold text-green-600 mt-2">
                {getTotalSubmitted()} / {submissionWindows.length || 4}
              </p>
            </div>
            <CheckCircle className="w-12 h-12 text-green-400" />
          </div>
        </Card>

        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Assessment Weeks</h2>
          <div className="overflow-x-auto bg-white rounded-lg border">
            <table className="min-w-full border-collapse">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Week</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Aptitude</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Reasoning</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Verbal</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Programming</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Total</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const weekKeys = sortWeeks([
                    ...new Set([
                      ...submissionWindows.map((window) => window.week),
                      ...Object.keys(assessments),
                      'Week 1',
                      'Week 2',
                      'Week 3',
                      'Grand Test',
                    ]),
                  ]);

                  return weekKeys.map((week) => {
                    const window = submissionWindows.find((item) => item.week === week);
                    const assessment = assessments[week];
                    const isSubmitted = assessment?.total !== undefined;
                    const statusLabel = isSubmitted ? 'SUBMITTED' : 'NOT SUBMITTED';

                    return (
                      <tr key={week} className="border-t last:border-b hover:bg-gray-50 transition">
                        <td className="px-4 py-3 text-sm text-gray-800">{week}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{assessment?.aptitude ?? '-'}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{assessment?.reasoning ?? '-'}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{assessment?.verbal ?? '-'}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{assessment?.coding !== undefined ? formatScore(assessment.coding) : '-'}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{assessment?.total !== undefined ? formatScore(assessment.total) : '-'}</td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-800">{statusLabel}</td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleEdit(week)}
                            className="inline-flex items-center gap-2 rounded-lg border border-blue-600 px-3 py-1 text-blue-600 hover:bg-blue-50"
                          >
                            <Edit className="w-4 h-4" />
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        </div>

        {editingWeek && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8">
            <div className="w-full max-w-3xl rounded-3xl bg-white p-6 shadow-2xl border border-gray-200">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-4">
                <div>
                  <h3 className="text-2xl font-semibold text-gray-800">Edit {editingWeek}</h3>
                  <p className="text-gray-600">Update scores for this week and save changes for the student.</p>
                </div>
                <button onClick={handleCancel} className="text-red-600 hover:text-red-800 inline-flex items-center gap-2">
                  <XCircle className="w-4 h-4" /> Close
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {['aptitude', 'reasoning', 'verbal', 'coding', 'total'].map((field) => (
                  <div key={field} className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 capitalize">
                      {field === 'coding' ? 'Programming' : field === 'total' ? 'Assessment Score' : field}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={formState[field] ?? ''}
                      onChange={(e) => setFormState({ ...formState, [field]: e.target.value })}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3 justify-end">
                <Button variant="secondary" onClick={handleCancel}>Cancel</Button>
                <Button variant="primary" onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
