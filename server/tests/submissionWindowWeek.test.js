import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveDashboardWeek } from '../utils/submissionWindowWeek.js';

test('uses the currently open submission window when one is active', () => {
  const week = resolveDashboardWeek([
    { week: 'Week 1', isOpen: false, openedAt: '2024-01-01T00:00:00.000Z' },
    { week: 'Week 2', isOpen: true, openedAt: '2024-01-15T00:00:00.000Z' },
  ]);

  assert.equal(week, 'Week 2');
});

test('keeps the last opened week after the window closes', () => {
  const week = resolveDashboardWeek([
    { week: 'Week 1', isOpen: false, openedAt: '2024-01-01T00:00:00.000Z' },
    { week: 'Week 2', isOpen: false, openedAt: '2024-01-15T00:00:00.000Z' },
  ]);

  assert.equal(week, 'Week 2');
});

test('switches to a newer week only when that newer window is opened', () => {
  const week = resolveDashboardWeek([
    { week: 'Week 1', isOpen: false, openedAt: '2024-01-01T00:00:00.000Z' },
    { week: 'Week 2', isOpen: false, openedAt: '2024-01-15T00:00:00.000Z' },
    { week: 'Week 3', isOpen: true, openedAt: '2024-02-01T00:00:00.000Z' },
  ]);

  assert.equal(week, 'Week 3');
});
