import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layouts/DashboardLayout';
import { Card } from '../../components/common/FormElements';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../hooks/useToast';
import { getRankings } from '../../services/authService';
import api from '../../services/api';
import { Trophy, Target, Download, Trash2 } from 'lucide-react';
import { deleteAssessment } from '../../services/authService';
import { Badge } from '../../components/common/FormElements';
import { sortWeeks } from '../../utils/weekUtils';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export const AdminRankings = () => {
  const [searchParams] = useSearchParams();
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedWeek, setSelectedWeek] = useState('');
  const [currentWeek, setCurrentWeek] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedAttempted, setSelectedAttempted] = useState('');
  const [filterOptions, setFilterOptions] = useState({
    branches: [],
    years: [],
    sections: [],
  });
  const [selectedTop, setSelectedTop] = useState('');
  const [weeks, setWeeks] = useState(['Week 1']);
  const isUnattempted = selectedAttempted === 'unattempted';
  const { addToast } = useToast();

  const topOptions = [
    { label: 'All', value: '' },
    { label: 'Top 1', value: '1' },
    { label: 'Top 10', value: '10' },
    { label: 'Top 50', value: '50' },
    { label: 'Top 100', value: '100' },
  ];

  const getDisplayedRankings = () => {
    if (!selectedTop) return rankings;
    const n = parseInt(selectedTop, 10);
    if (Number.isNaN(n) || n <= 0) return rankings;
    return rankings.slice(0, n);
  };

  useEffect(() => {
    // Check for filter parameter from URL
    const filterParam = searchParams.get('filter');
    if (filterParam === 'attempted') {
      setSelectedAttempted('attempted');
      setSelectedTop('');
    } else if (filterParam === 'unattempted') {
      setSelectedAttempted('unattempted');
      setSelectedTop('');
    } else if (filterParam === 'topScore') {
      setSelectedAttempted('attempted');
      setSelectedTop('1');
    } else {
      setSelectedAttempted('');
      setSelectedTop('');
    }
    fetchAvailableWeeks(filterParam);
  }, [searchParams]);

  useEffect(() => {
    fetchRankings();
  }, [selectedWeek, selectedYear, selectedBranch, selectedSection, selectedAttempted, selectedTop]);

  const getActiveWindow = (windows) => {
    const now = new Date();
    return windows.find((window) => {
      if (window?.isOpen) return true;
      if (window?.openDate && window?.closeDate) {
        const openDate = new Date(window.openDate);
        const closeDate = new Date(window.closeDate);
        return openDate <= now && closeDate >= now;
      }
      return false;
    });
  };

  const fetchAvailableWeeks = async (filterParam = '') => {
    try {
      const response = await api.get('/admin/submission-windows');
      const windowList = response.data.submissionWindows || response.data.windows || [];
      const availableWeeks = sortWeeks(windowList.map((window) => window.week));
      const nextWeeks = availableWeeks.length > 0 ? availableWeeks : [];
      setWeeks(nextWeeks);

      const activeWindow = getActiveWindow(windowList);
      const initialWeek = activeWindow?.week || nextWeeks[0] || '';

      if (filterParam === 'topScore') {
        setSelectedWeek(initialWeek);
      } else if (!selectedWeek || !nextWeeks.includes(selectedWeek)) {
        setSelectedWeek(initialWeek);
      }
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to load available weeks', 'error');
    }
  };

  const fetchRankings = async () => {
    try {
      setLoading(true);
      const response = await getRankings({
        week: selectedWeek,
        year: selectedYear || undefined,
        branch: selectedBranch || undefined,
        section: selectedSection || undefined,
        attempted: selectedAttempted || undefined,
        top: selectedTop || undefined,
      });
      const rankedStudents = response.data.rankings || [];
      setRankings(rankedStudents);
      // Use fixed options as requested
      setFilterOptions({
        branches: ['CSE', 'ECE', 'IT', 'EEE', 'MECH', 'AIDS', 'AIML', 'CIVIL'],
        years: ['1', '2', '3', '4'],
        sections: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
      });
    } catch (error) {
      addToast(
        error.response?.data?.message || 'Failed to load rankings',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const getMedalEmoji = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return '';
  };

  const exportToCSV = () => {
    const dataToExport = getDisplayedRankings();
    if (dataToExport.length === 0) {
      addToast('No data to export', 'warning');
      return;
    }

    // Prepare CSV content
    const headers = ['Rank', 'Student Name', 'Roll Number', 'Branch', 'Aptitude', 'Verbal', 'Programming', 'Assessment Score', 'Status'];
    const rows = dataToExport.map(student => [
      student.rank,
      student.name,
      student.rollNumber,
      student.branch,
      student.aptitude,
      student.verbal,
      student.coding,
      Math.round(student.total),
      student.remarks
    ]);

    // Create CSV content
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${selectedWeek}_Rankings_${new Date().toLocaleDateString()}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast('Rankings exported successfully!', 'success');
  };

  const scoreBuckets = () => {
    const buckets = [
      { name: 'Above 90', min: 90, max: 100, count: 0 },
      { name: '80 - 90', min: 80, max: 89, count: 0 },
      { name: '70 - 80', min: 70, max: 79, count: 0 },
      { name: '60 - 70', min: 60, max: 69, count: 0 },
      { name: 'Below 60', min: 0, max: 59, count: 0 },
    ];

    const displayed = getDisplayedRankings();
    displayed.forEach((student) => {
      const score = Number(student.total);
      if (score >= 90) buckets[0].count += 1;
      else if (score >= 80) buckets[1].count += 1;
      else if (score >= 70) buckets[2].count += 1;
      else if (score >= 60) buckets[3].count += 1;
      else buckets[4].count += 1;
    });

    return buckets;
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-800">Rankings</h1>
          <p className="text-gray-600 mt-2">
            View student rankings by week, year, branch, and section
          </p>
        </div>

        {/* Week Selection */}
        <Card>
          <div className="flex gap-2 flex-wrap justify-between items-center">
            <div className="flex gap-2 flex-wrap">
              {weeks.map((week) => (
                <button
                  key={week}
                  onClick={() => setSelectedWeek(week)}
                  className={`px-4 py-2 rounded-lg font-medium transition ${
                    selectedWeek === week
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {week}
                </button>
              ))}
            </div>
            <button
              onClick={exportToCSV}
              disabled={loading || rankings.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
            >
              <Download className="w-5 h-5" />
              Export CSV
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-4">
            <label className="text-sm font-medium text-gray-700">
              <span className="mb-1 block">Year</span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="">All Years</option>
                {filterOptions.years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-gray-700">
              <span className="mb-1 block">Branch</span>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="">All Branches</option>
                {filterOptions.branches.map((branch) => (
                  <option key={branch} value={branch}>
                    {branch}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-gray-700">
              <span className="mb-1 block">Section</span>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="">All Sections</option>
                {filterOptions.sections.map((section) => (
                  <option key={section} value={section}>
                    {section}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-gray-700">
              <span className="mb-1 block">Filter</span>
              <select
                value={selectedAttempted}
                onChange={(e) => setSelectedAttempted(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="">All Students</option>
                <option value="attempted">Attempted</option>
                <option value="unattempted">Unattempted</option>
              </select>
            </label>

            <label className="text-sm font-medium text-gray-700">
              <span className="mb-1 block">Show</span>
              <select
                value={selectedTop}
                onChange={(e) => setSelectedTop(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-700 focus:border-blue-500 focus:outline-none"
              >
                {topOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {(selectedYear || selectedBranch || selectedSection) && (
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => {
                  setSelectedYear('');
                  setSelectedBranch('');
                  setSelectedSection('');
                }}
                className="text-sm font-medium text-blue-600 hover:text-blue-800"
              >
                Clear filters
              </button>
            </div>
          )}
        </Card>

        {/* Rankings Table */}
        {loading ? (
          <LoadingSkeleton count={5} type="table" />
        ) : rankings.length > 0 ? (
          <>
            <Card>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-gray-600 text-sm">Total Ranked</p>
                  <p className="text-2xl font-bold text-gray-800 mt-2">
                    {getDisplayedRankings().length}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Highest Score</p>
                  <p className="text-2xl font-bold text-gray-800 mt-2">
                    {Math.round(Math.max(...getDisplayedRankings().map((r) => r.total)))}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Average Score</p>
                  <p className="text-2xl font-bold text-gray-800 mt-2">
                    {Math.round(
                      getDisplayedRankings().reduce((sum, r) => sum + r.total, 0) /
                        Math.max(1, getDisplayedRankings().length)
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Lowest Score</p>
                  <p className="text-2xl font-bold text-gray-800 mt-2">
                    {Math.round(Math.min(...getDisplayedRankings().map((r) => r.total)))}
                  </p>
                </div>
              </div>
            </Card>

            <Card>
              <h3 className="text-xl font-bold text-gray-800 mb-4">Score Distribution</h3>
              <div style={{ width: '100%', height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scoreBuckets()} margin={{ top: 20, right: 20, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3B82F6" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-blue-50 to-indigo-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-900">
                        Student Name
                      </th>
                      {isUnattempted ? null : (
                        <th className="px-6 py-4 text-left text-sm font-bold text-gray-900">
                          Rank
                        </th>
                      )}
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-900">
                        Roll Number
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-900">
                        Branch
                      </th>
                      {isUnattempted ? null : (
                        <>
                          <th className="px-6 py-4 text-center text-sm font-bold text-gray-900">
                            Aptitude
                          </th>
                          <th className="px-6 py-4 text-center text-sm font-bold text-gray-900">
                            Verbal
                          </th>
                          <th className="px-6 py-4 text-center text-sm font-bold text-gray-900">
                            Programming
                          </th>
                          <th className="px-6 py-4 text-center text-sm font-bold text-gray-900">
                            <Target className="w-5 h-5 inline mr-2" />
                            Assessment Score
                          </th>
                        </>
                      )}
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-900">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {getDisplayedRankings().map((student, index) => (
                      <tr
                        key={index}
                        className={`border-t transition ${
                          index < 3 && !isUnattempted
                            ? 'bg-yellow-50 hover:bg-yellow-100'
                            : 'hover:bg-gray-50'
                        }`}
                      >
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          {student.name}
                        </td>
                        {isUnattempted ? null : (
                          <td className="px-6 py-4 text-sm font-bold text-gray-900">
                            <span className="text-lg">
                              {getMedalEmoji(student.rank)}
                            </span>
                            <span className="ml-2">#{student.rank}</span>
                          </td>
                        )}
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {student.rollNumber}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">
                          <Badge variant="blue">{student.branch}</Badge>
                        </td>
                        {isUnattempted ? null : (
                          <>
                            <td className="px-6 py-4 text-center text-sm font-medium text-gray-900">
                              {student.aptitude}
                            </td>
                            <td className="px-6 py-4 text-center text-sm font-medium text-gray-900">
                              {student.verbal}
                            </td>
                            <td className="px-6 py-4 text-center text-sm font-medium text-gray-900">
                              {student.coding}
                            </td>
                            <td className="px-6 py-4 text-center text-sm font-bold text-gray-900">
                              <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded-full">
                                {Math.round(student.total)}
                              </span>
                            </td>
                          </>
                        )}
                        <td className="px-6 py-4 text-sm flex items-center gap-3">
                          <Badge
                            variant={
                              student.remarks === 'Excellent'
                                ? 'green'
                                : student.remarks === 'Good'
                                ? 'blue'
                                : student.remarks === 'Average'
                                ? 'yellow'
                                : 'red'
                            }
                          >
                            {student.remarks}
                          </Badge>
                          <button
                            onClick={async () => {
                              if (!window.confirm('Delete this assessment? This action cannot be undone.')) return;
                              try {
                                await deleteAssessment(student.studentId || student.studentId?._id, selectedWeek);
                                addToast('Assessment deleted', 'success');
                                fetchRankings();
                              } catch (err) {
                                addToast(err.response?.data?.message || 'Failed to delete assessment', 'error');
                              }
                            }}
                            className="ml-2 text-red-600 hover:text-red-800 p-1 rounded"
                            title="Delete assessment"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        ) : (
          <Card className="text-center py-12">
            <p className="text-gray-500">
              No assessment data available for {selectedWeek}
            </p>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};
