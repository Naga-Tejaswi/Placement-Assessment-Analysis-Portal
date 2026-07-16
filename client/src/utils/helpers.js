export const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (date) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getPerformanceColor = (percentage) => {
  if (percentage >= 80) return 'text-green-600';
  if (percentage >= 60) return 'text-blue-600';
  if (percentage >= 40) return 'text-yellow-600';
  return 'text-red-600';
};

export const getPerformanceBgColor = (percentage) => {
  if (percentage >= 80) return 'bg-green-100';
  if (percentage >= 60) return 'bg-blue-100';
  if (percentage >= 40) return 'bg-yellow-100';
  return 'bg-red-100';
};

export const getRemarks = (percentage) => {
  if (percentage >= 80) return 'Excellent';
  if (percentage >= 60) return 'Good';
  if (percentage >= 40) return 'Average';
  return 'Needs Improvement';
};

export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

export const getWeekNumber = () => {
  const startDate = new Date(new Date().getFullYear(), 0, 1);
  const currentDate = new Date();
  const daysDiff = (currentDate - startDate) / (1000 * 60 * 60 * 24);
  const weekNumber = Math.ceil((daysDiff + startDate.getDay() + 1) / 7);
  return Math.min(weekNumber, 9);
};

export const getWeeks = () => {
  return ['Week 1', 'Week 2', 'Week 3', 'Grand Test'];
};

export const formatScore = (value) => {
  if (value === null || value === undefined || value === '') {
    return 'N/A';
  }
  return Math.round(value);
};

export const calculateGPA = (percentage) => {
  return (percentage / 100) * 4.0;
};

export const roundToTwo = (num) => {
  return Math.round(num * 100) / 100;
};
