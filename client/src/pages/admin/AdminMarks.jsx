import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layouts/DashboardLayout';
import { Card, Button, Input, Select } from '../../components/common/FormElements';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../hooks/useToast';
import { submitAssessment, getRankings } from '../../services/authService';
import api from '../../services/api';
import { Plus, BarChart3, TrendingUp } from 'lucide-react';
import { useState as useStateCallback } from 'react';
import { sortWeeks } from '../../utils/weekUtils';

export const AdminMarks = () => {
  const [studentId, setStudentId] = useState('');
  const [week, setWeek] = useState('Week 1');
  const [aptitude, setAptitude] = useState('');
  const [reasoning, setReasoning] = useState('');
  const [verbal, setVerbal] = useState('');
  const [coding, setCoding] = useState('');
  const [loading, setLoading] = useState(false);
  const [rankingWeek, setRankingWeek] = useState('Week 1');
  const [rankings, setRankings] = useState([]);
  const [showRankings, setShowRankings] = useState(false);
  const [weeks, setWeeks] = useState(['Week 1']);
  const { addToast } = useToast();

  useEffect(() => {
    fetchAvailableWeeks();
  }, []);

  const fetchAvailableWeeks = async () => {
    try {
      const res = await api.get('/admin/submission-windows');
      const windowList = res.data.submissionWindows || res.data.windows || [];
      const availableWeeks = sortWeeks(windowList.map((window) => window.week));
      const nextWeeks = availableWeeks.length > 0 ? availableWeeks : ['Week 1'];
      setWeeks(nextWeeks);
      if (!nextWeeks.includes(week)) {
        setWeek(nextWeeks[0]);
      }
      if (!nextWeeks.includes(rankingWeek)) {
        setRankingWeek(nextWeeks[0]);
      }
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to load available weeks', 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!studentId || !week || !aptitude || !reasoning || !verbal || !coding) {
      addToast('All fields are required', 'error');
      return;
    }

    if (aptitude < 0 || aptitude > 100 || reasoning < 0 || reasoning > 100 || verbal < 0 || verbal > 100 || coding < 0 || coding > 100) {
      addToast('Marks should be between 0 and 100', 'error');
      return;
    }

    setLoading(true);

    try {
      await submitAssessment({
        studentId,
        week,
        aptitude: parseInt(aptitude),
        reasoning: parseInt(reasoning),
        verbal: parseInt(verbal),
        coding: parseInt(coding),
      });

      addToast('Assessment submitted successfully', 'success');
      setStudentId('');
      setAptitude('');
      setReasoning('');
      setVerbal('');
      setCoding('');
    } catch (error) {
      addToast(
        error.response?.data?.message || 'Failed to submit assessment',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleViewRankings = async () => {
    try {
      const response = await getRankings({ week: rankingWeek });
      setRankings(response.data.rankings);
      setShowRankings(true);
    } catch (error) {
      addToast(
        error.response?.data?.message || 'Failed to load rankings',
        'error'
      );
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-800">Marks Management</h1>
          <p className="text-gray-600 mt-2">
            Upload and manage student weekly assessments
          </p>
        </div>

        {/* Upload Marks Form */}
        <Card className="border-2 border-blue-200">
          <h3 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <Plus className="w-6 h-6 text-blue-600" />
            Submit Assessment Marks
          </h3>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                type="text"
                label="Student ID"
                placeholder="Enter student ID"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
              />

              <Select
                label="Week"
                value={week}
                onChange={(e) => setWeek(e.target.value)}
                options={weeks.map((w) => ({ label: w, value: w }))}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Input
                type="number"
                label="Aptitude (0-100)"
                placeholder="Enter marks"
                value={aptitude}
                onChange={(e) => setAptitude(e.target.value)}
                min="0"
                max="100"
              />

              <Input
                type="number"
                label="Reasoning (0-100)"
                placeholder="Enter marks"
                value={reasoning}
                onChange={(e) => setReasoning(e.target.value)}
                min="0"
                max="100"
              />

              <Input
                type="number"
                label="Verbal (0-100)"
                placeholder="Enter marks"
                value={verbal}
                onChange={(e) => setVerbal(e.target.value)}
                min="0"
                max="100"
              />

              <Input
                type="number"
                label="Programming (0-100)"
                placeholder="Enter marks"
                value={coding}
                onChange={(e) => setCoding(e.target.value)}
                min="0"
                max="100"
              />
            </div>

            <Button
              variant="primary"
              size="lg"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2"
            >
              <BarChart3 className="w-5 h-5" />
              {loading ? 'Submitting...' : 'Submit Assessment'}
            </Button>
          </form>
        </Card>

        {/* View Rankings */}
        <Card>
          <h3 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-green-600" />
            View Rankings
          </h3>

          <div className="flex gap-4 mb-6">
            <Select
              value={rankingWeek}
              onChange={(e) => setRankingWeek(e.target.value)}
              options={weeks.map((w) => ({ label: w, value: w }))}
              className="flex-1"
            />
            <Button
              variant="primary"
              onClick={handleViewRankings}
            >
              View Rankings
            </Button>
          </div>

          {showRankings && rankings.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Rank
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Roll Number
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Branch/Year
                    </th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                      Aptitude
                    </th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                      Reasoning
                    </th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                      Verbal
                    </th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                      Programming
                    </th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                      Assessment Score
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rankings.map((student, index) => (
                    <tr
                      key={index}
                      className="border-t hover:bg-gray-50 transition"
                    >
                      <td className="px-6 py-4 text-sm font-bold text-gray-900">
                        {student.rank}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {student.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {student.rollNumber}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {student.branch}/{student.year}
                      </td>
                      <td className="px-6 py-4 text-center text-sm text-gray-700">
                        {student.aptitude}
                      </td>
                      <td className="px-6 py-4 text-center text-sm text-gray-700">
                        {student.reasoning}
                      </td>
                      <td className="px-6 py-4 text-center text-sm text-gray-700">
                        {student.verbal}
                      </td>
                      <td className="px-6 py-4 text-center text-sm text-gray-700">
                        {student.coding}
                      </td>
                      <td className="px-6 py-4 text-center text-sm font-bold text-gray-900">
                        {student.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
};
