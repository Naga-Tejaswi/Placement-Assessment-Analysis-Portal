import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layouts/DashboardLayout';
import { Card, Button, Input, Select } from '../../components/common/FormElements';
import { useToast } from '../../hooks/useToast';
import { addStudent } from '../../services/authService';

export const AdminAddStudent = () => {
  const [rollNumber, setRollNumber] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [clgEmail, setClgEmail] = useState('');
  const [branch, setBranch] = useState('CSE');
  const [year, setYear] = useState('1');
  const [section, setSection] = useState('A');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!rollNumber || !firstName || !lastName || !clgEmail || !branch || !year || !section) {
      addToast('Please fill in all required fields.', 'error');
      return;
    }

    const studentData = {
      rollNumber: rollNumber.trim(),
      name: `${firstName.trim()} ${lastName.trim()}`,
      email: clgEmail.trim(),
      branch,
      year: Number(year),
      section,
      phone: phone.trim() || '',
    };

    setLoading(true);
    try {
      await addStudent(studentData);
      addToast('Student created successfully.', 'success');
      navigate('/admin/students');
    } catch (error) {
      addToast(
        error.response?.data?.message || 'Failed to create student.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-gray-800">Add Student</h1>
          <p className="text-gray-600 mt-2">
            Create a single student with the required college details.
          </p>
        </div>

        <Card className="border-2 border-blue-200">
          <h3 className="text-2xl font-bold text-gray-800 mb-6">Student Details</h3>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Roll Number"
                placeholder="Enter roll number"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
              />
              <Input
                label="College Email"
                type="email"
                placeholder="Enter college email"
                value={clgEmail}
                onChange={(e) => setClgEmail(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="First Name"
                placeholder="Enter first name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
              <Input
                label="Last Name"
                placeholder="Enter last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Select
                label="Branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                options={['CSE', 'ECE', 'ME', 'CE', 'EE'].map((option) => ({
                  label: option,
                  value: option,
                }))}
              />
              <Select
                label="Year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                options={['1', '2', '3', '4'].map((option) => ({
                  label: option,
                  value: option,
                }))}
              />
              <Select
                label="Section"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                options={['A', 'B', 'C', 'D'].map((option) => ({
                  label: option,
                  value: option,
                }))}
              />
            </div>

            <Input
              label="Phone (optional)"
              placeholder="Enter phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <Button
                type="submit"
                variant="primary"
                disabled={loading}
                className="w-full md:w-auto"
              >
                {loading ? 'Saving...' : 'Save Student'}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full md:w-auto"
                onClick={() => navigate('/admin/students')}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </DashboardLayout>
  );
};
