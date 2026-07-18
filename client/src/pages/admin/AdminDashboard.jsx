import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layouts/DashboardLayout';
import { Card, Button } from '../../components/common/FormElements';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../hooks/useToast';
import { getDashboardStats } from '../../services/authService';
import { Users, BarChart3, TrendingUp, Clock } from 'lucide-react';
import { formatDate } from '../../utils/helpers';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from 'recharts';

export const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeAction, setActiveAction] = useState('add-student');
  const { addToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await getDashboardStats();
        setStats(response.data.stats);
      } catch (error) {
        addToast(
          error.response?.data?.message || 'Failed to load dashboard',
          'error'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [addToast]);

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSkeleton count={4} type="card" />
      </DashboardLayout>
    );
  }

  if (!stats) {
    return (
      <DashboardLayout>
        <div className="space-y-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800">Admin Dashboard</h1>
            <p className="text-gray-600 mt-2">
              Overview of system statistics and recent activities
            </p>
          </div>
          <Card className="bg-yellow-50 border-l-4 border-yellow-500">
            <div className="flex items-center gap-4">
              <div className="text-4xl">⚠️</div>
              <div>
                <h3 className="text-xl font-bold text-yellow-800">No Active Submission Window</h3>
                <p className="text-yellow-700 mt-1">
                  Please open a submission window to view dashboard statistics. Go to Submission Windows to set up an active assessment period.
                </p>
                <Button
                  onClick={() => navigate('/admin/submission-windows')}
                  className="mt-4 bg-yellow-600 hover:bg-yellow-700"
                >
                  Go to Submission Windows
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-800">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">
            Overview of system statistics and recent activities
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Number of students attempted */}
          <Card
            className="border-l-4 border-blue-600 hover:shadow-lg cursor-pointer"
            onClick={() => navigate('/admin/rankings?filter=attempted')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/rankings?filter=attempted')}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Students Attempted</p>
                <p className="text-3xl font-bold text-blue-600 mt-2">
                  {stats?.attemptedStudents || 0}
                </p>
                <p className="text-xs text-gray-500 mt-1">for current week</p>
              </div>
              <Users className="w-10 h-10 text-blue-600 opacity-20" />
            </div>
          </Card>

          {/* No. of weeks / Total Grand Test attempted */}
          <Card
            className="border-l-4 border-cyan-600 hover:shadow-lg cursor-pointer"
            onClick={() => navigate('/admin/submission-windows')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/submission-windows')}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">No. of weeks / Total Grand Test attempted</p>
                <p className="text-3xl font-bold text-cyan-600 mt-2">
                  {`${stats?.weeklyTests?.types || 0} / ${stats?.grandTests?.submissions || 0}`}
                </p>
              </div>
              <Clock className="w-10 h-10 text-cyan-600 opacity-20" />
            </div>
          </Card>

          {/* Grand Test card removed per request */}

          {/* Not Attempted Students */}
          <Card className="border-l-4 border-purple-600 hover:shadow-lg cursor-pointer"
            onClick={() => navigate('/admin/rankings?filter=unattempted')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/rankings?filter=unattempted')}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Students Not Attempted</p>
                <p className="text-3xl font-bold text-purple-600 mt-2">
                  {stats?.notAttemptedStudents || 0}
                </p>
                <p className="text-xs text-gray-500 mt-1">for current week</p>
              </div>
              <BarChart3 className="w-10 h-10 text-purple-600 opacity-20" />
            </div>
          </Card>

          {/* Highest Score */}
          <Card
            className="border-l-4 border-amber-600 hover:shadow-lg cursor-pointer"
            onClick={() => navigate('/admin/rankings?filter=topScore')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/rankings?filter=topScore')}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Highest Score</p>
                <p className="text-3xl font-bold text-amber-600 mt-2">
                  {stats?.highestScore || 0}
                </p>
              </div>
              <TrendingUp className="w-10 h-10 text-amber-600 opacity-20" />
            </div>
          </Card>

        </div>

        {/* Analytics Charts */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-bold text-gray-800">Marks Distribution</h3>
                <p className="text-sm text-gray-500">How many assessments fall into each score range.</p>
              </div>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats?.marksDistribution || []}
                  margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12 }}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis allowDecimals={false} />
                  <Tooltip formatter={(value) => [`${value}`, 'Count']} />
                  <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]}>
                    <LabelList dataKey="count" position="top" fill="#1f2937" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="border-l-4 border-teal-600 hover:shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-gray-600 text-sm">Average top 50 score</p>
                <p className="text-3xl font-bold text-teal-600 mt-2">
                  {stats?.averageTop50AllWeeks || 0}
                </p>
              </div>
              <TrendingUp className="w-10 h-10 text-teal-600 opacity-20" />
            </div>
            <p className="text-sm text-gray-500 mt-3">
              Average of the top 50 student scores across all weeks.
            </p>
            <div className="mt-6 max-h-96 overflow-y-auto border-t border-gray-200 pt-4">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Top 50 Students</h3>
              <div className="space-y-3">
                {(stats?.topStudents || []).map((student) => (
                  <div key={student.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                    <div>
                      <p className="font-medium text-gray-800">{student.name}</p>
                      <p className="text-sm text-gray-500">{student.week}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-teal-600">{student.score}</p>
                    </div>
                  </div>
                ))}
                {!(stats?.topStudents?.length > 0) && (
                  <p className="text-sm text-gray-500">No student score data available yet.</p>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};
