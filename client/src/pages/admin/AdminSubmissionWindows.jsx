import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layouts/DashboardLayout';
import { Card, Badge, Button } from '../../components/common/FormElements';
import { useToast } from '../../hooks/useToast';
import { Calendar, Clock, Lock, Unlock } from 'lucide-react';
import api from '../../services/api';
import { sortWeeks } from '../../utils/weekUtils';

export const AdminSubmissionWindows = () => {
  const [windows, setWindows] = useState({});
  const [loading, setLoading] = useState(true);
  const [editingWeek, setEditingWeek] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    isOpen: false,
    openDate: '',
    closeDate: '',
    allowAptitude: true,
    allowReasoning: true,
    allowVerbal: true,
    allowCoding: true,
    allowTotal: true,
    description: '',
  });
  const [newWindowData, setNewWindowData] = useState({
    week: '',
    isOpen: false,
    openDate: '',
    closeDate: '',
    allowAptitude: true,
    allowReasoning: true,
    allowVerbal: true,
    allowCoding: true,
    allowTotal: true,
    description: '',
  });
  const { addToast } = useToast();

  useEffect(() => {
    fetchWindows();
  }, []);

  const fetchWindows = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/submission-windows');
      const windowList = res.data.submissionWindows || res.data.windows || [];
      const windowMap = {};
      windowList.forEach((window) => {
        windowMap[window.week] = window;
      });
      setWindows(windowMap);
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to load submission windows', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNewWindow = () => {
    setNewWindowData({
      week: '',
      isOpen: false,
      openDate: '',
      closeDate: '',
      allowAptitude: true,
      allowReasoning: true,
      allowVerbal: true,
      allowCoding: true,
      allowTotal: true,
      description: '',
    });
    setIsAddModalOpen(true);
  };

  const handleSaveNewWindow = async () => {
    if (!newWindowData.week.trim()) {
      addToast('Please enter a valid week name.', 'error');
      return;
    }

    try {
      const payload = {
        isOpen: newWindowData.isOpen,
        openDate: newWindowData.openDate ? new Date(newWindowData.openDate).toISOString() : null,
        closeDate: newWindowData.closeDate ? new Date(newWindowData.closeDate).toISOString() : null,
        allowAptitude: newWindowData.allowAptitude,
        allowReasoning: newWindowData.allowReasoning,
        allowVerbal: newWindowData.allowVerbal,
        allowCoding: newWindowData.allowCoding,
        allowTotal: newWindowData.allowTotal,
        description: newWindowData.description,
      };

      const res = await api.put(`/admin/submission-window/${encodeURIComponent(newWindowData.week)}`, payload);
      setWindows((prev) => ({
        ...prev,
        [res.data.window.week]: res.data.window,
      }));
      setIsAddModalOpen(false);
      addToast('New assessment window added successfully', 'success');
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to add new submission window', 'error');
    }
  };

  const handleDeleteWindow = async (week) => {
    if (!window.confirm(`Delete ${week} and remove it from the available assessment list?`)) {
      return;
    }

    try {
      await api.delete(`/admin/submission-window/${encodeURIComponent(week)}`);
      setWindows((prev) => {
        const nextWindows = { ...prev };
        delete nextWindows[week];
        return nextWindows;
      });
      if (editingWeek === week) {
        setEditingWeek(null);
      }
      addToast('Submission window deleted successfully', 'success');
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to delete submission window', 'error');
    }
  };

  const handleEdit = (week) => {
    const window = windows[week];
    setEditingWeek(week);
    setFormData({
      isOpen: window?.isOpen || false,
      openDate: window?.openDate ? new Date(window.openDate).toISOString().slice(0, 16) : '',
      closeDate: window?.closeDate ? new Date(window.closeDate).toISOString().slice(0, 16) : '',
      allowAptitude: window?.allowAptitude !== false,
      allowReasoning: window?.allowReasoning !== false,
      allowVerbal: window?.allowVerbal !== false,
      allowCoding: window?.allowCoding !== false,
      allowTotal: window?.allowTotal !== false,
      description: window?.description || '',
    });
  };

  const handleSave = async () => {
    try {
      if (!editingWeek) return;

      const payload = {
        isOpen: formData.isOpen,
        openDate: formData.openDate ? new Date(formData.openDate).toISOString() : null,
        closeDate: formData.closeDate ? new Date(formData.closeDate).toISOString() : null,
        allowAptitude: formData.allowAptitude,
        allowReasoning: formData.allowReasoning,
        allowVerbal: formData.allowVerbal,
        allowCoding: formData.allowCoding,
        allowTotal: formData.allowTotal,
        description: formData.description,
      };

      const res = await api.put(`/admin/submission-window/${encodeURIComponent(editingWeek)}`, payload);
      setWindows({
        ...windows,
        [editingWeek]: res.data.window,
      });
      setEditingWeek(null);
      addToast('Submission window updated successfully', 'success');
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to update submission window', 'error');
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="text-center">
          <p>Loading submission windows...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Submission Windows</h1>
            <p className="text-gray-600 mt-2">Configure when students can submit assessments</p>
          </div>
          <button
            onClick={handleAddNewWindow}
            className="w-full sm:w-auto bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Add Assessment Window
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {sortWeeks(Object.keys(windows))
            .map((week) => {
              const window = windows[week];
              const isEditing = editingWeek === week;

            if (isEditing) {
              return (
                <Card key={week} className="border-2 border-blue-300">
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-800">{week}</h3>

                    <div className="space-y-3">
                      <div>
                        <label className="flex items-center gap-2 mb-2">
                          <input
                            type="checkbox"
                            checked={formData.isOpen}
                            onChange={(e) => setFormData({ ...formData, isOpen: e.target.checked })}
                            className="w-4 h-4"
                          />
                          <span className="text-sm font-medium text-gray-700">
                            {formData.isOpen ? 'Open for submission' : 'Closed'}
                          </span>
                        </label>
                      </div>

                      <div>
                        <label className="text-sm text-gray-600">Open Date</label>
                        <input
                          type="datetime-local"
                          value={formData.openDate}
                          onChange={(e) => setFormData({ ...formData, openDate: e.target.value })}
                          className="w-full mt-1 p-2 border rounded"
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-600">Close Date</label>
                        <input
                          type="datetime-local"
                          value={formData.closeDate}
                          onChange={(e) => setFormData({ ...formData, closeDate: e.target.value })}
                          className="w-full mt-1 p-2 border rounded"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4 mt-2 sm:grid-cols-5">
                        <label className="flex items-center gap-2 text-sm text-gray-700">
                          <input
                            type="checkbox"
                            checked={formData.allowAptitude}
                            onChange={(e) => setFormData({ ...formData, allowAptitude: e.target.checked })}
                            className="w-4 h-4"
                          />
                          Aptitude
                        </label>
                        <label className="flex items-center gap-2 text-sm text-gray-700">
                          <input
                            type="checkbox"
                            checked={formData.allowReasoning}
                            onChange={(e) => setFormData({ ...formData, allowReasoning: e.target.checked })}
                            className="w-4 h-4"
                          />
                          Reasoning
                        </label>
                        <label className="flex items-center gap-2 text-sm text-gray-700">
                          <input
                            type="checkbox"
                            checked={formData.allowVerbal}
                            onChange={(e) => setFormData({ ...formData, allowVerbal: e.target.checked })}
                            className="w-4 h-4"
                          />
                          Verbal
                        </label>
                        <label className="flex items-center gap-2 text-sm text-gray-700">
                          <input
                            type="checkbox"
                            checked={formData.allowCoding}
                            onChange={(e) => setFormData({ ...formData, allowCoding: e.target.checked })}
                            className="w-4 h-4"
                          />
                          Programming
                        </label>
                        <label className="flex items-center gap-2 text-sm text-gray-700">
                          <input
                            type="checkbox"
                            checked={formData.allowTotal}
                            onChange={(e) => setFormData({ ...formData, allowTotal: e.target.checked })}
                            className="w-4 h-4"
                          />
                          Assessment Score
                        </label>
                      </div>

                      <div>
                        <label className="text-sm text-gray-600">Description</label>
                        <textarea
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          className="w-full mt-1 p-2 border rounded"
                          rows="3"
                        />
                      </div>
                    </div>

                    <div className="flex gap-2 pt-4">
                      <button
                        onClick={handleSave}
                        className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingWeek(null)}
                        className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </Card>
              );
            }

            return (
              <Card key={week} className={`${window?.isOpen ? 'border-l-4 border-green-600' : 'border-l-4 border-gray-400'}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex flex-col gap-2 mb-3 sm:flex-row sm:items-center sm:gap-4">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-semibold text-gray-800">{week}</h3>
                        {window?.openDate && (
                          <span className="text-sm text-gray-500">
                            {formatDateTime(window.openDate)}
                          </span>
                        )}
                      </div>
                      <Badge variant={window?.isOpen ? 'green' : 'gray'}>
                        {window?.isOpen ? 'Open' : 'Closed'}
                      </Badge>
                    </div>

                    <div className="space-y-2 text-sm">
                      {window?.openDate && (
                        <div className="flex items-center gap-2 text-gray-600">
                          <Clock className="w-4 h-4" />
                          <span>Opens: {formatDateTime(window.openDate)}</span>
                        </div>
                      )}
                      {window?.closeDate && (
                        <div className="flex items-center gap-2 text-gray-600">
                          <Calendar className="w-4 h-4" />
                          <span>Closes: {formatDateTime(window.closeDate)}</span>
                        </div>
                      )}
                      {window?.description && (
                        <div className="text-gray-600">
                          <p className="font-medium">Note: {window.description}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDeleteWindow(week)}
                      className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => handleEdit(week)}
                      className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Add Assessment Window</h2>
                <p className="text-sm text-gray-600">Create a new submission window for students.</p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-gray-500 hover:text-gray-800"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="text-sm text-gray-700 font-medium">Week Name</label>
                <input
                  type="text"
                  value={newWindowData.week}
                  onChange={(e) => setNewWindowData({ ...newWindowData, week: e.target.value })}
                  className="w-full mt-1 p-3 border rounded-lg"
                  placeholder="e.g. Week 4 or Final Test"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm text-gray-700 font-medium">Open Date</label>
                  <input
                    type="datetime-local"
                    value={newWindowData.openDate}
                    onChange={(e) => setNewWindowData({ ...newWindowData, openDate: e.target.value })}
                    className="w-full mt-1 p-3 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-700 font-medium">Close Date</label>
                  <input
                    type="datetime-local"
                    value={newWindowData.closeDate}
                    onChange={(e) => setNewWindowData({ ...newWindowData, closeDate: e.target.value })}
                    className="w-full mt-1 p-3 border rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={newWindowData.allowAptitude}
                    onChange={(e) => setNewWindowData({ ...newWindowData, allowAptitude: e.target.checked })}
                    className="w-4 h-4"
                  />
                  Aptitude
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={newWindowData.allowVerbal}
                    onChange={(e) => setNewWindowData({ ...newWindowData, allowVerbal: e.target.checked })}
                    className="w-4 h-4"
                  />
                  Verbal
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={newWindowData.allowCoding}
                    onChange={(e) => setNewWindowData({ ...newWindowData, allowCoding: e.target.checked })}
                    className="w-4 h-4"
                  />
                  Programming
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={newWindowData.allowTotal}
                    onChange={(e) => setNewWindowData({ ...newWindowData, allowTotal: e.target.checked })}
                    className="w-4 h-4"
                  />
                  Assessment Score
                </label>
              </div>

              <div>
                <label className="text-sm text-gray-700 font-medium">Description</label>
                <textarea
                  value={newWindowData.description}
                  onChange={(e) => setNewWindowData({ ...newWindowData, description: e.target.value })}
                  className="w-full mt-1 p-3 border rounded-lg"
                  rows="3"
                  placeholder="Optional note for students"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveNewWindow}
                className="w-full sm:w-auto bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                Save Window
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
