export const resolveDashboardWeek = (windows = []) => {
  const normalizedWindows = [...windows].sort((a, b) => {
    const aDate = a.openedAt ? new Date(a.openedAt).getTime() : 0;
    const bDate = b.openedAt ? new Date(b.openedAt).getTime() : 0;

    return aDate - bDate;
  });

  const openWindow = normalizedWindows.find((window) => window.isOpen);
  if (openWindow) {
    return openWindow.week;
  }

  return normalizedWindows.length > 0
    ? normalizedWindows[normalizedWindows.length - 1].week
    : null;
};
