export const sortWeeks = (weeks = []) => {
  const normalized = [...new Set((weeks || []).filter(Boolean))];

  return normalized.sort((a, b) => {
    const weekMatchA = /^Week\s+(\d+)$/i.exec(a?.trim() || '');
    const weekMatchB = /^Week\s+(\d+)$/i.exec(b?.trim() || '');

    if (weekMatchA && weekMatchB) {
      return Number(weekMatchA[1]) - Number(weekMatchB[1]);
    }

    if (weekMatchA) return -1;
    if (weekMatchB) return 1;

    if (a?.toLowerCase() === 'grand test') return 1;
    if (b?.toLowerCase() === 'grand test') return -1;

    return a.localeCompare(b);
  });
};

export const buildWeekOptions = (windows = [], assessments = []) => {
  const weeks = [];

  (windows || []).forEach((window) => {
    if (window?.week) weeks.push(window.week);
  });

  (assessments || []).forEach((assessment) => {
    if (assessment?.week) weeks.push(assessment.week);
  });

  return sortWeeks(weeks);
};
