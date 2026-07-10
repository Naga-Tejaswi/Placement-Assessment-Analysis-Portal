import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layouts/DashboardLayout';
import { Card, Select, Button, Badge } from '../../components/common/FormElements';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../hooks/useToast';
import { getWeekAssessment } from '../../services/authService';
import { ChevronDown, TrendingUp } from 'lucide-react';
import { formatDate, getRemarks, getWeeks } from '../../utils/helpers';

export const StudentResults = () => {
  const [selectedWeek, setSelectedWeek] = useState('Week 1');
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  const weeks = getWeeks();

  useEffect(() => {
    const fetchAssessment = async () => {
      setLoading(true);
      try {
        const response = await getWeekAssessment(selectedWeek);
        if (response.data.assessment) {
          setAssessment(response.data.assessment);
        } else {
          setAssessment(null);
          addToast('No assessment data for this week', 'info');
        }
      } catch (error) {
        addToast(
          error.response?.data?.message || 'Failed to load assessment',
          'error'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAssessment();
  }, [selectedWeek, addToast]);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-800">Previous Results</h1>
          <p className="text-gray-600 mt-2">
            View your assessment results for each week
          </p>
        </div>

        {/* Week Selection */}
        <Card>
          <div className="flex flex-col md:flex-row gap-4">
            <Select
              label="Select Week"
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(e.target.value)}
              options={weeks.map((week) => ({
                label: week,
                value: week,
              }))}
              className="md:w-48"
            />
          </div>
        </Card>

        {/* Results */}
        {loading ? (
          <LoadingSkeleton count={1} type="card" />
        ) : assessment ? (
          <Card className="border-2 border-blue-200">
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between pb-6 border-b">
                <h2 className="text-2xl font-bold text-gray-800">
                  {assessment.week}
                </h2>
                <Badge variant="blue">{getRemarks(assessment.percentage)}</Badge>
              </div>

              {/* Marks Table */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4">
                  <p className="text-gray-600 text-sm">Aptitude & Reasoning</p>
                  <p className="text-3xl font-bold text-blue-600 mt-2">
                    {assessment.aptitude}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">/100</p>
                </div>

                <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4">
                  <p className="text-gray-600 text-sm">Verbal</p>
                  <p className="text-3xl font-bold text-indigo-600 mt-2">
                    {assessment.verbal}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">/100</p>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4">
                  <p className="text-gray-600 text-sm">Coding</p>
                  <p className="text-3xl font-bold text-purple-600 mt-2">
                    {assessment.coding}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">/100</p>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4">
                  <p className="text-gray-600 text-sm">Total Marks</p>
                  <p className="text-3xl font-bold text-green-600 mt-2">
                    {Math.round(assessment.total)}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">Average</p>
                </div>
              </div>

              {/* Performance Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-gray-600 text-sm">Class Rank</p>
                  <p className="text-2xl font-bold text-gray-800 mt-1">
                    {assessment.classRank || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Branch Rank</p>
                  <p className="text-2xl font-bold text-gray-800 mt-1">
                    {assessment.branchRank || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Percentage</p>
                  <p className="text-2xl font-bold text-gray-800 mt-1">
                    {Math.round(assessment.percentage)}%
                  </p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Performance</p>
                  <p className="text-2xl font-bold text-gray-800 mt-1">
                    {getRemarks(assessment.percentage)}
                  </p>
                </div>
              </div>

              {/* Submitted Date */}
              <div className="text-xs text-gray-500 pt-4 border-t">
                Submitted on: {formatDate(assessment.submittedDate)}
              </div>
            </div>
          </Card>
        ) : (
          <Card className="border-2 border-yellow-200 bg-yellow-50">
            <p className="text-yellow-800 font-medium">
              ℹ️ No assessment data available for {selectedWeek}
            </p>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};
