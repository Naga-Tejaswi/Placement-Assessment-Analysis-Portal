import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layouts/DashboardLayout';
import { Card, Badge } from '../../components/common/FormElements';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../hooks/useToast';
import { getStudentPerformance } from '../../services/authService';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, Target, Award } from 'lucide-react';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B'];

export const StudentAnalytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await getStudentPerformance();
        setAnalytics(response.data.analytics);
      } catch (error) {
        addToast(
          error.response?.data?.message || 'Failed to load analytics',
          'error'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [addToast]);

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSkeleton count={4} type="card" />
      </DashboardLayout>
    );
  }

  if (!analytics) {
    return (
      <DashboardLayout>
        <Card className="border-2 border-yellow-200 bg-yellow-50">
          <p className="text-yellow-800 font-medium">
            No assessment data available yet. Complete assessments to see analytics.
          </p>
        </Card>
      </DashboardLayout>
    );
  }

  const pieData = [
    {
      name: 'Aptitude',
      value: analytics.subjectWisePerformance.aptitude,
    },
    {
      name: 'Verbal',
      value: analytics.subjectWisePerformance.verbal,
    },
    {
      name: 'Programming',
      value: analytics.subjectWisePerformance.coding,
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-800">Performance Analytics</h1>
          <p className="text-gray-600 mt-2">
            View your comprehensive assessment performance and trends
          </p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-l-4 border-blue-600">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Highest Score</p>
                <p className="text-3xl font-bold text-blue-600 mt-2">
                  {analytics.overallStats.highestScore}
                </p>
              </div>
              <Award className="w-8 h-8 text-blue-600 opacity-20" />
            </div>
          </Card>

          <Card className="border-l-4 border-green-600">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Average Score</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {Math.round(analytics.overallStats.averageScore)}
                </p>
              </div>
              <Target className="w-8 h-8 text-green-600 opacity-20" />
            </div>
          </Card>

          <Card className="border-l-4 border-amber-600">
            <div>
              <p className="text-gray-600 text-sm">Best Week</p>
              <p className="text-lg font-bold text-amber-600 mt-2">
                {analytics.overallStats.bestWeek}
              </p>
            </div>
          </Card>

          <Card className="border-l-4 border-red-600">
            <div>
              <p className="text-gray-600 text-sm">Lowest Week</p>
              <p className="text-lg font-bold text-red-600 mt-2">
                {analytics.overallStats.worstWeek}
              </p>
            </div>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Weekly Performance Line Chart */}
          <Card>
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              Weekly Performance Trend
            </h3>
            {analytics.weeklyPerformance.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={analytics.weeklyPerformance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis domain={[0, 100]} />
                  <Tooltip
                    formatter={(value) => Math.round(value)}
                    contentStyle={{
                      backgroundColor: '#f3f4f6',
                      border: 'none',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="total"
                    stroke="#3B82F6"
                    name="Assessment Score"
                    strokeWidth={2}
                    dot={{ fill: '#3B82F6', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-8">
                No data available
              </p>
            )}
          </Card>

          {/* Subject-wise Performance */}
          <Card>
            <h3 className="text-xl font-bold text-gray-800 mb-6">
              Subject-wise Average Performance
            </h3>
            {Object.values(analytics.subjectWisePerformance).some((v) => v > 0) ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={[
                    {
                      subject: 'Aptitude',
                      score: analytics.subjectWisePerformance.aptitude,
                    },
                    {
                      subject: 'Verbal',
                      score: analytics.subjectWisePerformance.verbal,
                    },
                    {
                      subject: 'Programming',
                      score: analytics.subjectWisePerformance.coding,
                    },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="subject" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip
                    formatter={(value) => Math.round(value)}
                    contentStyle={{
                      backgroundColor: '#f3f4f6',
                      border: 'none',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar
                    dataKey="score"
                    fill="#10B981"
                    radius={[8, 8, 0, 0]}
                    name="Score"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-8">
                No data available
              </p>
            )}
          </Card>

          {/* Performance Distribution */}
          <Card>
            <h3 className="text-xl font-bold text-gray-800 mb-6">
              Performance Distribution
            </h3>
            {pieData.some((d) => d.value > 0) ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-8">
                No data available
              </p>
            )}
          </Card>

          {/* Performance Summary */}
          <Card>
            <h3 className="text-xl font-bold text-gray-800 mb-6">
              Performance Summary
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                <span className="text-gray-700">Assessments Completed</span>
                <span className="text-2xl font-bold text-blue-600">
                  {analytics.weeklyPerformance.length}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <span className="text-gray-700">Average Score</span>
                <span className="text-2xl font-bold text-green-600">
                  {Math.round(analytics.overallStats.averageScore)}%
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                <span className="text-gray-700">Best Subject</span>
                <span className="text-lg font-bold text-purple-600">
                  {
                    Object.keys(analytics.subjectWisePerformance).sort(
                      (a, b) =>
                        analytics.subjectWisePerformance[b] -
                        analytics.subjectWisePerformance[a]
                    )[0]
                  }
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};
