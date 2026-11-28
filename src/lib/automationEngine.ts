import type { RecurringTaskRule } from '@/types/agency';

/**
 * Computes the next scheduled ISO date (YYYY-MM-DD) for a RecurringTaskRule
 * strictly after `fromDateStr` using UTC-pure calendar arithmetic so results
 * are 100% consistent across all timezones (including Asia/Bangkok GMT+7).
 */
export function computeNextRunDate(rule: RecurringTaskRule, fromDateStr: string): string {
  const base = new Date(`${fromDateStr}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) return fromDateStr;

  const next = new Date(base.getTime());

  switch (rule.frequency) {
    case 'Daily':
      next.setUTCDate(next.getUTCDate() + 1);
      break;
    case 'Custom':
      next.setUTCDate(next.getUTCDate() + Math.max(1, rule.intervalDays || 1));
      break;
    case 'Weekly': {
      const days = rule.weekdays.length > 0 ? [...rule.weekdays].sort((a, b) => a - b) : [base.getUTCDay()];
      let found = false;
      for (let offset = 1; offset <= 7; offset++) {
        const candidate = new Date(base.getTime());
        candidate.setUTCDate(base.getUTCDate() + offset);
        if (days.includes(candidate.getUTCDay())) {
          next.setTime(candidate.getTime());
          found = true;
          break;
        }
      }
      if (!found) next.setUTCDate(next.getUTCDate() + 7);
      break;
    }
    case 'Monthly':
      next.setUTCMonth(next.getUTCMonth() + 1);
      break;
    case 'Yearly':
      next.setUTCFullYear(next.getUTCFullYear() + 1);
      break;
  }

  return next.toISOString().slice(0, 10);
}

/**
 * Evaluates whether a recurring rule is due on or before `todayStr`,
 * respecting active flag, endDate, maxOccurrences, and duplicate period prevention.
 */
export function isRecurringRuleDue(rule: RecurringTaskRule, todayStr: string): boolean {
  if (!rule.isActive) return false;
  if (rule.endDate && rule.nextRunDate > rule.endDate) return false;
  if (rule.maxOccurrences && rule.occurrencesGenerated >= rule.maxOccurrences) return false;
  if (rule.lastGeneratedDate === rule.nextRunDate) return false;
  return rule.nextRunDate <= todayStr;
}

/**
 * Advances a missed recurring rule safely past `todayStr` without spawning a storm
 * of duplicate tasks, while generating at most 1 catch-up task.
 */
export function advanceRuleAfterGeneration(rule: RecurringTaskRule, todayStr: string): {
  nextRunDate: string;
  lastGeneratedDate: string;
  occurrencesGenerated: number;
  isActive: boolean;
} {
  const generatedFor = rule.nextRunDate;
  let nextDate = computeNextRunDate(rule, generatedFor);

  let guard = 0;
  while (nextDate <= todayStr && guard < 366) {
    nextDate = computeNextRunDate(rule, nextDate);
    guard++;
  }

  const nextCount = rule.occurrencesGenerated + 1;
  const reachedMax = Boolean(rule.maxOccurrences && nextCount >= rule.maxOccurrences);
  const pastEnd = Boolean(rule.endDate && nextDate > rule.endDate);

  return {
    nextRunDate: nextDate,
    lastGeneratedDate: generatedFor,
    occurrencesGenerated: nextCount,
    isActive: !(reachedMax || pastEnd),
  };
}
