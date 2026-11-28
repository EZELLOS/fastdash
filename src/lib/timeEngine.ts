import type { TimeEntry } from '@/types/agency';

export function calculateDurationMinutes(startIso: string, endIso: string): number {
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return 0;
  return Math.max(1, Math.round((e - s) / 60000));
}

/**
 * Validates that a time entry has a valid range and does not overlap with
 * any existing time entry for the same employee (excluding optional `ignoreEntryId`).
 */
export function validateTimeEntry(
  candidate: { employeeId: string; startTime: string; endTime: string },
  existingEntries: TimeEntry[],
  ignoreEntryId?: string
): { valid: boolean; error?: string } {
  const start = new Date(candidate.startTime).getTime();
  const end = new Date(candidate.endTime).getTime();

  if (Number.isNaN(start) || Number.isNaN(end)) {
    return { valid: false, error: 'รูปแบบวันและเวลาไม่ถูกต้อง' };
  }
  if (end <= start) {
    return { valid: false, error: 'เวลาสิ้นสุดต้องมากกว่าเวลาเริ่มต้น' };
  }
  if (end - start > 16 * 3600 * 1000) {
    return { valid: false, error: 'ไม่สามารถบันทึกรายการเดียวเกิน 16 ชั่วโมงได้' };
  }

  const overlap = existingEntries.find((entry) => {
    if (entry.id === ignoreEntryId) return false;
    if (entry.employeeId !== candidate.employeeId) return false;
    const eStart = new Date(entry.startTime).getTime();
    const eEnd = new Date(entry.endTime).getTime();
    return start < eEnd && end > eStart;
  });

  if (overlap) {
    return {
      valid: false,
      error: `ช่วงเวลาทับซ้อนกับรายการที่มีอยู่แล้ว (${overlap.startTime.slice(11, 16)}–${overlap.endTime.slice(11, 16)})`,
    };
  }

  return { valid: true };
}

export function formatMinutesToHours(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} นาที`;
  if (mins === 0) return `${hrs} ชม.`;
  return `${hrs} ชม. ${mins} น.`;
}

export function formatSecondsClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}
