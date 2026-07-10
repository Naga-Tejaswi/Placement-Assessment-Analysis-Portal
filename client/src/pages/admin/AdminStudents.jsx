import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layouts/DashboardLayout';
import { Card, Button, Input, Select } from '../../components/common/FormElements';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../hooks/useToast';
import { getAllStudents, deleteStudent, exportStudents, bulkUploadStudents } from '../../services/authService';
import { Search, Edit, Trash2, Plus, Eye, Download } from 'lucide-react';
import { useState as useStateCallback } from 'react';
import * as XLSX from 'xlsx';

export const AdminStudents = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({
    search: '',
    branch: '',
    year: '',
    section: '',
    attempted: '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedFile, setSelectedFile] = useState(null);
  const { addToast } = useToast();
  const navigate = useNavigate();

  const branches = ['CSE', 'ECE', 'ME', 'CE', 'EE'];
  const years = [1, 2, 3, 4];
  const sections = ['A', 'B', 'C', 'D'];

  useEffect(() => {
    fetchStudents();
  }, [filters, currentPage]);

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
      setLoading(true);
      
      // Read file
      const arrayBuffer = await selectedFile.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Parse to JSON with header row
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      if (jsonData.length < 2) {
        addToast('File must contain header and at least one student', 'error');
        return;
      }

      // Get header (first row, convert to lowercase)
      const headers = jsonData[0].map(h => String(h).trim().toLowerCase());
      const emailIndex = headers.indexOf('email');
      
      // Check for name column (single "name" or separate "first name"/"last name")
      let nameIndex = headers.indexOf('name');
      const firstNameIndex = headers.indexOf('first name');
      const lastNameIndex = headers.indexOf('last name');
      const firstNameAltIndex = headers.findIndex(h => h.includes('first'));
      const lastNameAltIndex = headers.findIndex(h => h.includes('last'));
      
      // Find roll number column (handles "roll no", "roll number", "rollnumber", etc.)
      const rollIndex = headers.findIndex(h => h.includes('roll'));
      
      if (emailIndex === -1) {
        addToast('File must have "email" column', 'error');
        return;
      }

      if (nameIndex === -1 && firstNameIndex === -1 && firstNameAltIndex === -1) {
        addToast('File must have "name" or "first name" column', 'error');
        return;
      }

      // Parse students from rows
      const students = [];
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (!row || row.length === 0) continue;

        // Construct name from available columns
        let name = '';
        if (nameIndex !== -1) {
          name = String(row[nameIndex] || '').trim();
        } else {
          const firstName = String(row[firstNameIndex !== -1 ? firstNameIndex : firstNameAltIndex] || '').trim();
          const lastName = String(row[lastNameIndex !== -1 ? lastNameIndex : lastNameAltIndex] || '').trim();
          name = `${firstName} ${lastName}`.trim();
        }

        // Get roll number or generate one
        let rollNumber = '';
        if (rollIndex !== -1) {
          rollNumber = String(row[rollIndex] || '').trim();
        }
        // If roll number is empty or undefined, generate one from email
        if (!rollNumber) {
          const emailPrefix = String(row[emailIndex] || '').split('@')[0].toUpperCase();
          rollNumber = `${emailPrefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }

        const student = {
          email: String(row[emailIndex] || '').trim(),
          name: name,
          phone: String(row[headers.indexOf('phone')] !== -1 ? row[headers.indexOf('phone')] : '9000000000').trim(),
          rollNumber: rollNumber,
          year: parseInt(row[headers.indexOf('year')] !== -1 ? row[headers.indexOf('year')] : 1),
          branch: String(row[headers.indexOf('branch')] !== -1 ? row[headers.indexOf('branch')] : 'CSE').trim(),
          section: String(row[headers.indexOf('section')] !== -1 ? row[headers.indexOf('section')] : 'A').trim(),
        };

        if (student.email && student.name) {
          students.push(student);
        }
      }

      if (students.length === 0) {
        addToast('No valid students found in file', 'error');
        return;
      }

      // Upload
      const response = await bulkUploadStudents(students);
      addToast(response.data.message, 'success');
      
      // Show results
      if (response.data.results.failed.length > 0) {
        addToast(
          `${response.data.results.failed.length} students failed: ${response.data.results.failed[0]?.error}`,
          'warning'
        );
      }

      // Refresh student list
      setSelectedFile(null);
      fetchStudents();
    } catch (error) {
      addToast(
        error.response?.data?.message || 'Upload failed: ' + error.message,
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
              disabled={loading}
              className="md:w-auto"
            >
              {loading ? 'Uploading...' : '✅ Upload Students'}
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

        {/* Filters */}
        <Card>
          <h3 className="font-bold text-gray-800 mb-4">Filters</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <Input
              type="text"
              placeholder="Search by name, email, or roll..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              icon={<Search className="w-5 h-5" />}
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
                  search: '',
                  branch: '',
                  year: '',
                  section: '',
                  attempted: '',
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
                            onClick={() =>
                              navigate(`/admin/student/${student._id}`)
                            }
                            className="text-blue-600 hover:text-blue-700 transition"
                          >
                            <Eye className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() =>
                              navigate(`/admin/edit-student/${student._id}`)
                            }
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
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(currentPage - 1)}
                  >
                    Previous
                  </Button>
                  {Array.from({ length: pagination.pages }).map((_, i) => (
                    <Button
                      key={i + 1}
                      variant={
                        currentPage === i + 1 ? 'primary' : 'secondary'
                      }
                      size="sm"
                      onClick={() => setCurrentPage(i + 1)}
                    >
                      {i + 1}
                    </Button>
                  ))}
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage === pagination.pages}
                    onClick={() => setCurrentPage(currentPage + 1)}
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
