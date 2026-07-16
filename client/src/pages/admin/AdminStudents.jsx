import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layouts/DashboardLayout';
import { Card, Button, Select } from '../../components/common/FormElements';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../hooks/useToast';
import { getAllStudents, deleteStudent, exportStudents, uploadStudentFile, getUploadedFiles, deleteUploadedFile, getStudent, submitAssessment } from '../../services/authService';
import api from '../../services/api';
import { Edit, Trash2, Plus, Eye } from 'lucide-react';
import { getWeekNumber, formatDate } from '../../utils/helpers';
import { sortWeeks } from '../../utils/weekUtils';

export const AdminStudents = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({
    week: '',
    branch: '',
    year: '',
    section: '',
    attempted: '',
    highestScore: false,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [uploadLoading, setUploadLoading] = useState(false);
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewStudentData, setViewStudentData] = useState(null);
  const [isEditingAssessment, setIsEditingAssessment] = useState(false);
  const [editForm, setEditForm] = useState({ aptitude: '', verbal: '', coding: '', total: '' });
  const [weeks, setWeeks] = useState(['Week 1', 'Week 2', 'Week 3', 'Grand Test']);
  const branches = ['CSE', 'ECE', 'ME', 'CE', 'EE'];
  const years = [1, 2, 3, 4];
  const sections = ['A', 'B', 'C', 'D'];

  useEffect(() => {
    const attemptedParam = searchParams.get('attempted');
    const highestScoreParam = searchParams.get('highestScore');

    setFilters((prevFilters) => ({
      ...prevFilters,
      attempted: attemptedParam || '',
      highestScore: highestScoreParam === 'true',
    }));
  }, [searchParams]);

  useEffect(() => {
    fetchStudents();
    fetchUploadedFiles();
  }, [filters, currentPage]);

  useEffect(() => {
    fetchSubmissionWindows();
  }, []);

  const fetchUploadedFiles = async () => {
    try {
      const response = await getUploadedFiles();
      setUploadedFiles(response.data.files || []);
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to load uploaded files', 'error');
    }
  };

  const fetchSubmissionWindows = async () => {
    try {
      const response = await api.get('/admin/submission-windows');
      const availableWeeks = sortWeeks((response.data.windows || []).map((window) => window.week));
      setWeeks(availableWeeks.length > 0 ? availableWeeks : ['Week 1', 'Week 2', 'Week 3', 'Grand Test']);
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to load available weeks', 'error');
    }
  };

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const response = await getAllStudents({
        ...filters,
        page: currentPage,
        limit: 10,
      });
      setStudents(response.data.students);
      setPagination(response.data.pagination);
    } catch (error) {
      addToast(
        error.response?.data?.message || 'Failed to load students',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  // Return array of page items to render (numbers and 'ellipsis')
  const getPageItems = () => {
    const total = pagination.pages || 0;
    const current = currentPage || 1;
    const maxButtons = 7; // including first/last when possible
    if (total <= maxButtons) return Array.from({ length: total }, (_, i) => i + 1);

    const pages = [];
    const left = Math.max(2, current - 2);
    const right = Math.min(total - 1, current + 2);

    pages.push(1);
    if (left > 2) pages.push('left-ellipsis');

    for (let p = left; p <= right; p++) pages.push(p);

    if (right < total - 1) pages.push('right-ellipsis');
    pages.push(total);

    return pages;
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      try {
        await deleteStudent(id);
        addToast('Student deleted successfully', 'success');
        fetchStudents();
      } catch (error) {
        addToast(
          error.response?.data?.message || 'Failed to delete student',
          'error'
        );
      }
    }
  };

  const handleExport = async () => {
    try {
      const response = await exportStudents(filters);
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const fileName = `students-${filters.branch || 'all'}-${filters.year || 'all'}-${filters.section || 'all'}.csv`;
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      addToast('Student export downloaded', 'success');
    } catch (error) {
      addToast(
        error.response?.data?.message || 'Failed to export students',
        'error'
      );
    }
  };

  const downloadTemplate = () => {
    const template = `email,name,rollnumber,year,branch,section,phone
student1@mictech.edu.in,Student One,STU001,2,CSE,A,9876543210
student2@mictech.edu.in,Student Two,STU002,2,CSE,B,9876543211
student3@mictech.edu.in,Student Three,STU003,3,ECE,A,9876543212`;

    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'students-template.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    addToast('Template downloaded', 'success');
  };

  const handleFilterChange = (key, value) => {
    setFilters({ ...filters, [key]: value });
    setCurrentPage(1);
  };

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files?.[0] || null);
  };

  const handleUploadStudents = async () => {
    if (!selectedFile) {
      addToast('Please choose a file to upload.', 'error');
      return;
    }

    try {
      setUploadLoading(true);
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await uploadStudentFile(formData);
      addToast(response.data.message, 'success');

      if (response.data.results?.failed?.length > 0) {
        addToast(
          `${response.data.results.failed.length} students failed: ${response.data.results.failed[0]?.error}`,
          'warning'
        );
      }

      setSelectedFile(null);
      fetchStudents();
      fetchUploadedFiles();
    } catch (error) {
      addToast(
        error.response?.data?.message || 'Upload failed: ' + error.message,
        'error'
      );
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDeleteUploadedFile = async (id) => {
    if (!window.confirm('Are you sure you want to delete this uploaded file?')) return;

    try {
      setLoading(true);
      await deleteUploadedFile(id);
      addToast('Uploaded file deleted successfully', 'success');
      fetchUploadedFiles();
    } catch (error) {
      addToast(
        error.response?.data?.message || 'Failed to delete uploaded file',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-800">Students</h1>
            <p className="text-gray-600 mt-2">Manage student information</p>
          </div>
          <Button
            variant="primary"
            onClick={() => navigate('/admin/add-student')}
            className="flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Student
          </Button>
        </div>

        {/* View Student Modal */}
        {isViewModalOpen && viewStudentData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="bg-white rounded-lg w-full max-w-xl p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xl font-bold">{viewStudentData.student.name}</h3>
                  <p className="text-sm text-gray-600">{viewStudentData.student.rollNumber} • {viewStudentData.student.branch} / {viewStudentData.student.year}</p>
                </div>
                <div className="flex items-center gap-4">
                  {!isEditingAssessment && (
                    <button
                      onClick={() => setIsEditingAssessment(true)}
                      className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                      Edit
                    </button>
                  )}
                  <button
                    onClick={() => { setIsViewModalOpen(false); setViewStudentData(null); setIsEditingAssessment(false); }}
                    className="text-gray-500 hover:text-gray-800"
                  >
                    Close
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <h4 className="text-sm text-gray-700 font-medium">Week: {viewStudentData.week}</h4>
                {viewStudentData.assessment ? (
                  <div className="mt-3">
                    {!isEditingAssessment ? (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4">
                          <p className="text-gray-600 text-sm">Aptitude & Reasoning</p>
                          <p className="text-2xl font-bold text-blue-600 mt-2">{Math.round(viewStudentData.assessment.aptitude || 0)}</p>
                        </div>
                        <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4">
                          <p className="text-gray-600 text-sm">Verbal</p>
                          <p className="text-2xl font-bold text-indigo-600 mt-2">{Math.round(viewStudentData.assessment.verbal || 0)}</p>
                        </div>
                        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4">
                          <p className="text-gray-600 text-sm">Programming</p>
                          <p className="text-2xl font-bold text-purple-600 mt-2">{Math.round(viewStudentData.assessment.coding || 0)}</p>
                        </div>
                        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4">
                          <p className="text-gray-600 text-sm">Assessment Score</p>
                          <p className="text-2xl font-bold text-green-600 mt-2">{Math.round(viewStudentData.assessment.total || 0)}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 border rounded">
                          <label className="text-sm text-gray-700">Aptitude</label>
                          <input type="number" min="0" max="100" value={editForm.aptitude} onChange={(e) => setEditForm({ ...editForm, aptitude: e.target.value })} className="w-full mt-2 p-2 border rounded" />
                        </div>
                        <div className="p-3 border rounded">
                          <label className="text-sm text-gray-700">Verbal</label>
                          <input type="number" min="0" max="100" value={editForm.verbal} onChange={(e) => setEditForm({ ...editForm, verbal: e.target.value })} className="w-full mt-2 p-2 border rounded" />
                        </div>
                        <div className="p-3 border rounded">
                          <label className="text-sm text-gray-700">Programming</label>
                          <input type="number" min="0" max="100" value={editForm.coding} onChange={(e) => setEditForm({ ...editForm, coding: e.target.value })} className="w-full mt-2 p-2 border rounded" />
                        </div>
                        <div className="p-3 border rounded">
                          <label className="text-sm text-gray-700">Assessment Score</label>
                          <input type="number" min="0" max="100" value={editForm.total} onChange={(e) => setEditForm({ ...editForm, total: e.target.value })} className="w-full mt-2 p-2 border rounded" />
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 p-4 bg-yellow-50 border rounded">No assessment found for {viewStudentData.week}.</div>
                )}

                {viewStudentData.assessment && (
                  <div className="mt-4 text-sm text-gray-600">
                    <p>Submitted on: {viewStudentData.assessment.submittedDate ? formatDate(viewStudentData.assessment.submittedDate) : 'N/A'}</p>
                    <p>Remarks: {viewStudentData.assessment.remarks || 'N/A'}</p>
                  </div>
                )}

                {/* Save / Cancel buttons when editing */}
                {isEditingAssessment && (
                  <div className="mt-4 flex items-center gap-3">
                    <button
                      onClick={async () => {
                        // validate
                        const apt = Number(editForm.aptitude);
                        const verb = Number(editForm.verbal);
                        const cod = Number(editForm.coding);
                        const tot = Number(editForm.total);
                        if ([apt, verb, cod, tot].some((v) => Number.isNaN(v) || v < 0 || v > 100)) {
                          addToast('All scores must be numbers between 0 and 100', 'error');
                          return;
                        }

                        try {
                          setLoading(true);
                          await submitAssessment({ studentId: viewStudentData.student.id || viewStudentData.student._id, week: viewStudentData.week, aptitude: apt, verbal: verb, coding: cod, total: tot });
                          addToast('Assessment updated', 'success');

                          // update modal view
                          setViewStudentData((prev) => ({
                            ...prev,
                            assessment: {
                              ...(prev.assessment || {}),
                              aptitude: apt,
                              verbal: verb,
                              coding: cod,
                              total: tot,
                              submittedDate: prev.assessment?.submittedDate || new Date().toISOString(),
                            },
                          }));
                          setIsEditingAssessment(false);
                        } catch (err) {
                          addToast(err.response?.data?.message || 'Failed to update assessment', 'error');
                        } finally {
                          setLoading(false);
                        }
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => {
                        // cancel, reset form
                        if (viewStudentData.assessment) {
                          setEditForm({ aptitude: viewStudentData.assessment.aptitude ?? '', verbal: viewStudentData.assessment.verbal ?? '', coding: viewStudentData.assessment.coding ?? '', total: viewStudentData.assessment.total ?? '' });
                        } else {
                          setEditForm({ aptitude: '', verbal: '', coding: '', total: '' });
                        }
                        setIsEditingAssessment(false);
                      }}
                      className="px-4 py-2 bg-gray-200 rounded"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        {/* Upload Students */}
        <Card className="mb-6 bg-blue-50 border-blue-200">
          <h3 className="font-bold text-gray-800 mb-4">📤 Bulk Upload Students</h3>
          <p className="text-sm text-gray-700 mb-4">
            <strong>Instructions:</strong> Create a CSV file with columns: email, name, rollnumber, year, branch, section, phone. 
            All uploaded students will immediately be able to login and receive OTP.
          </p>
          
          <div className="bg-white rounded-lg p-4 mb-4 border border-blue-100">
            <p className="text-xs text-gray-600 mb-2">📋 CSV Format Example:</p>
            <pre className="text-xs bg-gray-100 p-2 rounded overflow-auto">
email,name,rollnumber,year,branch,section,phone
student1@mictech.edu.in,John Doe,STU001,2,CSE,A,9876543210
student2@mictech.edu.in,Jane Smith,STU002,2,CSE,B,9876543211
            </pre>
          </div>

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:flex-wrap">
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileChange}
              className="border border-gray-300 rounded-lg px-4 py-3 text-sm text-gray-700 flex-1 min-w-[200px]"
            />
            <Button 
              variant="primary" 
              onClick={handleUploadStudents}
              disabled={uploadLoading}
              className="md:w-auto"
            >
              {uploadLoading ? 'Uploading...' : '✅ Upload Students'}
            </Button>
            <Button 
              variant="outline" 
              onClick={downloadTemplate}
              className="md:w-auto"
            >
              📥 Download Template
            </Button>
          </div>

          {selectedFile && (
            <p className="text-sm text-green-700 mt-3 font-medium">
              ✓ Selected: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
            </p>
          )}
        </Card>

        {/* Uploaded Sheets */}
        <Card className="mb-6 bg-white border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-800">Uploaded Student Sheets</h3>
              <p className="text-sm text-gray-600">Manage files you uploaded via bulk student import.</p>
            </div>
            <Button variant="outline" size="sm" onClick={fetchUploadedFiles}>
              Refresh
            </Button>
          </div>

          {uploadedFiles.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-sm font-semibold text-gray-700">File</th>
                    <th className="px-4 py-3 text-sm font-semibold text-gray-700">Uploaded By</th>
                    <th className="px-4 py-3 text-sm font-semibold text-gray-700">Size</th>
                    <th className="px-4 py-3 text-sm font-semibold text-gray-700">Uploaded At</th>
                    <th className="px-4 py-3 text-sm font-semibold text-gray-700 text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {uploadedFiles.map((file) => (
                    <tr key={file._id} className="border-t hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-800">{file.originalName}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{file.uploadedBy?.name || file.uploadedBy?.email || 'Unknown'}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{(file.size / 1024).toFixed(1)} KB</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{new Date(file.uploadedAt).toLocaleString()}</td>
                      <td className="px-4 py-3 text-center">
                        <button
                          className="text-red-600 hover:text-red-800"
                          onClick={() => handleDeleteUploadedFile(file._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-sm text-gray-600 py-8 text-center">No uploaded sheets found.</div>
          )}
        </Card>

        {/* Filters */}
        <Card>
          <h3 className="font-bold text-gray-800 mb-4">Filters</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <Select
              value={filters.week}
              onChange={(e) => handleFilterChange('week', e.target.value)}
              options={weeks.map((w) => ({ label: w, value: w }))}
              placeholder="Select Week"
            />
            <Select
              value={filters.branch}
              onChange={(e) => handleFilterChange('branch', e.target.value)}
              options={branches.map((b) => ({ label: b, value: b }))}
              placeholder="Branch"
            />
            <Select
              value={filters.year}
              onChange={(e) => handleFilterChange('year', e.target.value)}
              options={years.map((y) => ({ label: `Year ${y}`, value: y }))}
              placeholder="Year"
            />
            <Select
              value={filters.section}
              onChange={(e) => handleFilterChange('section', e.target.value)}
              options={sections.map((s) => ({ label: `Section ${s}`, value: s }))}
              placeholder="Section"
            />
            <Select
              value={filters.attempted}
              onChange={(e) => handleFilterChange('attempted', e.target.value)}
              options={[
                { label: 'All Students', value: '' },
                { label: 'Attempted', value: 'attempted' },
                { label: 'Unattempted', value: 'unattempted' },
              ]}
              placeholder="Filter"
            />
            <Button
              variant="secondary"
              onClick={() => {
                setFilters({
                  week: '',
                  branch: '',
                  year: '',
                  section: '',
                  attempted: '',
                  highestScore: false,
                });
                setCurrentPage(1);
              }}
            >
              Clear
            </Button>
          </div>
        </Card>

        {/* Students Table */}
        {loading ? (
          <LoadingSkeleton count={5} type="table" />
        ) : students.length > 0 ? (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Roll Number
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Branch / Year
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Section
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                      Email
                    </th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr
                      key={student._id}
                      className="border-t hover:bg-gray-50 transition"
                    >
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {student.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {student.rollNumber}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {student.branch} / {student.year}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {student.section}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {student.email}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={async () => {
                              try {
                                setLoading(true);
                                const res = await getStudent(student._id);
                                const studentData = res.data.student;
                                const assessments = res.data.assessments || [];

                                // determine current week — prefer admin filter if set
                                const weekNumber = getWeekNumber();
                                const availableWeeks = weeks.length > 0 ? weeks : ['Week 1'];
                                const computedWeek = availableWeeks[Math.min(Math.max(weekNumber - 1, 0), availableWeeks.length - 1)] || availableWeeks[0];
                                const selectedWeek = filters.week && filters.week !== '' ? filters.week : computedWeek;

                                const currentAssessment = assessments.find((a) => a.week === selectedWeek) || null;

                                setViewStudentData({ student: studentData, assessment: currentAssessment, week: selectedWeek });
                                if (currentAssessment) {
                                  setEditForm({
                                    aptitude: currentAssessment.aptitude ?? '',
                                    verbal: currentAssessment.verbal ?? '',
                                    coding: currentAssessment.coding ?? '',
                                    total: currentAssessment.total ?? '',
                                  });
                                } else {
                                  setEditForm({ aptitude: '', verbal: '', coding: '', total: '' });
                                }
                                setIsViewModalOpen(true);
                              } catch (err) {
                                addToast(err.response?.data?.message || 'Failed to load student details', 'error');
                              } finally {
                                setLoading(false);
                              }
                            }}
                            className="text-blue-600 hover:text-blue-700 transition"
                          >
                            <Eye className="w-5 h-5" />
                          </button>
                          <button
                            onClick={async () => {
                              try {
                                setLoading(true);
                                const res = await getStudent(student._id);
                                const studentData = res.data.student;
                                const assessments = res.data.assessments || [];

                                // determine week to edit (prefer filter week)
                                const weekNumber = getWeekNumber();
                                const availableWeeks = weeks.length > 0 ? weeks : ['Week 1'];
                                const computedWeek = availableWeeks[Math.min(Math.max(weekNumber - 1, 0), availableWeeks.length - 1)] || availableWeeks[0];
                                const selectedWeek = filters.week && filters.week !== '' ? filters.week : computedWeek;

                                const currentAssessment = assessments.find((a) => a.week === selectedWeek) || null;

                                setViewStudentData({ student: studentData, assessment: currentAssessment, week: selectedWeek });
                                setIsViewModalOpen(true);
                                setIsEditingAssessment(true);

                                if (currentAssessment) {
                                  setEditForm({ aptitude: currentAssessment.aptitude ?? '', verbal: currentAssessment.verbal ?? '', coding: currentAssessment.coding ?? '', total: currentAssessment.total ?? '' });
                                } else {
                                  setEditForm({ aptitude: '', verbal: '', coding: '', total: '' });
                                }
                              } catch (err) {
                                addToast(err.response?.data?.message || 'Failed to load student details', 'error');
                              } finally {
                                setLoading(false);
                              }
                            }}
                            className="text-gray-600 hover:text-blue-600 transition"
                          >
                            <Edit className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => handleDelete(student._id)}
                            className="text-gray-600 hover:text-red-600 transition"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-between mt-6 pt-6 border-t">
                <p className="text-sm text-gray-600">
                  Showing {(currentPage - 1) * 10 + 1} to{' '}
                  {Math.min(currentPage * 10, pagination.total)} of{' '}
                  {pagination.total} students
                </p>
                <div className="flex gap-2 items-center">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  >
                    Previous
                  </Button>

                  {getPageItems().map((item, idx) => {
                    if (item === 'left-ellipsis' || item === 'right-ellipsis') {
                      return (
                        <span key={item + idx} className="px-3 py-1 text-sm text-gray-500">…</span>
                      );
                    }

                    return (
                      <Button
                        key={item}
                        variant={currentPage === item ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => setCurrentPage(item)}
                      >
                        {item}
                      </Button>
                    );
                  })}

                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage === pagination.pages}
                    onClick={() => setCurrentPage(Math.min(pagination.pages, currentPage + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </Card>
        ) : (
          <Card className="text-center py-12">
            <p className="text-gray-500">No students found. Try adjusting your filters.</p>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};
