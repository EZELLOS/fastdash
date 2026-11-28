import test from 'node:test';
import assert from 'node:assert/strict';
import { computeNextRunDate, isRecurringRuleDue, advanceRuleAfterGeneration } from '../src/lib/automationEngine.ts';
import { calculateDurationMinutes, validateTimeEntry, formatMinutesToHours } from '../src/lib/timeEngine.ts';
import type { RecurringTaskRule, TimeEntry } from '../src/types/agency.ts';

test('Recurrence Engine: computes Daily, Weekly, Monthly, Yearly, Custom intervals', () => {
  const baseRule: RecurringTaskRule = {
    id: 'r1',
    title: 'Weekly SEO Audit',
    description: '',
    projectId: 'p1',
    clientId: 'c1',
    assigneeId: 'e1',
    department: 'SEO & Content',
    priority: 'Medium',
    frequency: 'Daily',
    intervalDays: 1,
    weekdays: [],
    startDate: '2026-11-28',
    occurrencesGenerated: 0,
    nextRunDate: '2026-11-28',
    isActive: true,
  };

  assert.equal(computeNextRunDate({ ...baseRule, frequency: 'Daily' }, '2026-11-28'), '2026-11-29');
  assert.equal(computeNextRunDate({ ...baseRule, frequency: 'Custom', intervalDays: 10 }, '2026-11-28'), '2026-12-08');
  assert.equal(computeNextRunDate({ ...baseRule, frequency: 'Monthly' }, '2026-11-28'), '2026-12-28');
  assert.equal(computeNextRunDate({ ...baseRule, frequency: 'Yearly' }, '2026-11-28'), '2027-11-28');
  // 2026-11-28 is Saturday (day 6); next Monday (day 1) is 2026-11-30
  assert.equal(computeNextRunDate({ ...baseRule, frequency: 'Weekly', weekdays: [1] }, '2026-11-28'), '2026-11-30');
});

test('Recurrence Engine: prevents duplicate generation and stops at maxOccurrences', () => {
  const rule: RecurringTaskRule = {
    id: 'r2',
    title: 'Monthly Backup',
    description: '',
    projectId: 'p1',
    clientId: 'c1',
    assigneeId: 'e1',
    department: 'Website Development',
    priority: 'High',
    frequency: 'Monthly',
    intervalDays: 30,
    weekdays: [],
    startDate: '2026-11-01',
    maxOccurrences: 2,
    occurrencesGenerated: 1,
    lastGeneratedDate: '2026-10-01',
    nextRunDate: '2026-11-01',
    isActive: true,
  };

  assert.equal(isRecurringRuleDue(rule, '2026-11-28'), true);
  // Duplicate guard: same date already generated
  assert.equal(isRecurringRuleDue({ ...rule, lastGeneratedDate: '2026-11-01' }, '2026-11-28'), false);

  // Advancing past missed period & hitting maxOccurrences=2 disables rule
  const advanced = advanceRuleAfterGeneration(rule, '2026-11-28');
  assert.equal(advanced.occurrencesGenerated, 2);
  assert.equal(advanced.isActive, false);
  assert.equal(advanced.nextRunDate > '2026-11-28', true);
});

test('Time Engine: validates durations and blocks overlapping entries for same employee', () => {
  const existing: TimeEntry[] = [
    {
      id: 'te-1',
      employeeId: 'emp-1',
      startTime: '2026-11-28T09:00:00',
      endTime: '2026-11-28T11:00:00',
      durationMinutes: 120,
      description: 'Existing work',
      createdAt: '2026-11-28 11:00',
      updatedAt: '2026-11-28 11:00',
    },
  ];

  assert.equal(calculateDurationMinutes('2026-11-28T09:00:00', '2026-11-28T10:30:00'), 90);
  assert.equal(formatMinutesToHours(150), '2 ชม. 30 น.');

  // Invalid: end <= start
  assert.equal(
    validateTimeEntry({ employeeId: 'emp-1', startTime: '2026-11-28T12:00:00', endTime: '2026-11-28T11:00:00' }, existing).valid,
    false
  );

  // Overlap: same employee 10:00–12:00 overlaps 09:00–11:00
  assert.equal(
    validateTimeEntry({ employeeId: 'emp-1', startTime: '2026-11-28T10:00:00', endTime: '2026-11-28T12:00:00' }, existing).valid,
    false
  );

  // Allowed: different employee same time
  assert.equal(
    validateTimeEntry({ employeeId: 'emp-2', startTime: '2026-11-28T10:00:00', endTime: '2026-11-28T12:00:00' }, existing).valid,
    true
  );

  // Allowed: same employee adjacent 11:00–12:30
  assert.equal(
    validateTimeEntry({ employeeId: 'emp-1', startTime: '2026-11-28T11:00:00', endTime: '2026-11-28T12:30:00' }, existing).valid,
    true
  );
});
