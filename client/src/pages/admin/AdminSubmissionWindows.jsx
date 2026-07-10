import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layouts/DashboardLayout';
import { Card, Badge, Button } from '../../components/common/FormElements';
import { useToast } from '../../hooks/useToast';
import { Calendar, Clock, Lock, Unlock } from 'lucide-react';
import api from '../../services/api';

export const AdminSubmissionWindows = () => {
  const [windows, setWindows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingWeek, setEditingWeek] = useState(null);
  const [formData, setFormData] = useState({
    isOpen: false,
    openDate: '',
    closeDate: '',
    description: '',
  });
  const { addToast } = useToast();

  const weeks = ['Week 1', 'Week 2', 'Week 3', 'Grand Test'];

  useEffect(() => {
    fetchWindows();
  }, []);

  const fetchWindows = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/submission-windows');
      const windowMap = {};
      res.data.windows.forEach((window) => {
        windowMap[window.week] = window;
      });
      setWindows(windowMap);
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to load submission windows', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (week) => {
    const window = windows[week];
    setEditingWeek(week);
    setFormData({
      isOpen: window?.isOpen || false,
      openDate: window?.openDate ? new Date(window.openDate).toISOString().slice(0, 16) : '',
      closeDate: window?.closeDate ? new Date(window.closeDate).toISOString().slice(0, 16) : '',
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
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Submission Windows</h1>
          <p className="text-gray-600 mt-2">Configure when students can submit assessments</p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {weeks.map((week) => {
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
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-lg font-semibold text-gray-800">{week}</h3>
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

                  <button
                    onClick={() => handleEdit(week)}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                  >
                    Edit
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};
