import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatCurrency(amount: number, currency = '฿'): string {
  return `${currency}${amount.toLocaleString('th-TH', { maximumFractionDigits: 0 })}`;
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: '2-digit' });
}

export function daysUntil(dateStr?: string): number {
  if (!dateStr) return 999;
  const target = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

const THAI_LABELS: Record<string, string> = {
  // Employee status
  Working: 'กำลังทำงาน',
  'On Leave': 'ลางาน',
  'Sick Leave': 'ลาป่วย',
  'Personal Leave': 'ลากิจ',
  Vacation: 'ลาพักร้อน',
  Resigned: 'ลาออกแล้ว',

  // Approval / Leave / General
  Pending: 'รอดำเนินการ',
  Approved: 'อนุมัติแล้ว',
  Rejected: 'ไม่อนุมัติ',
  Active: 'ใช้งานอยู่',
  Inactive: 'ไม่ใช้งาน',
  Archived: 'เก็บถาวร',
  Completed: 'เสร็จสิ้น',
  Delayed: 'ล่าช้า',

  // Tasks
  'In Progress': 'กำลังทำ',
  'Pending Approval': 'รออนุมัติ',
  'In Revision': 'กำลังแก้ไข',
  Overdue: 'เลยกำหนด',
  Low: 'ต่ำ',
  Medium: 'ปานกลาง',
  High: 'สูง',
  Urgent: 'เร่งด่วน',

  // Artwork
  New: 'งานใหม่',
  Briefing: 'รับบรีฟ',
  'Internal Review': 'ตรวจภายใน',
  'Client Review': 'รอลูกค้าตรวจ',
  Revision: 'แก้ไขงาน',
  Open: 'รอแก้ไข',
  Resolved: 'แก้ไขแล้ว',

  // Content
  Idea: 'ไอเดีย',
  Planning: 'วางแผน',
  Writing: 'กำลังเขียน',
  Reviewing: 'รอตรวจทาน',
  Designing: 'ออกแบบภาพ',
  Scheduled: 'ตั้งเวลาลง',
  Published: 'เผยแพร่แล้ว',
  'Up to date': 'อัปเดตล่าสุด',
  'Needs Update': 'ควรอัปเดต',
  'Review Due': 'ถึงรอบรีวิว',

  // Websites
  Healthy: 'ปกติ',
  Warning: 'ต้องเฝ้าระวัง',
  Critical: 'วิกฤต',
  Offline: 'ออฟไลน์',
  Collected: 'ครบแล้ว',
  Partial: 'ได้บางส่วน',
  Missing: 'ยังไม่ส่งข้อมูล',
  Verified: 'สำรองข้อมูลแล้ว',
  Failed: 'ล้มเหลว',

  // Subscriptions
  'Expiring Soon': 'ใกล้หมดอายุ',
  Unused: 'ไม่ได้ใช้งาน',
  Cancelled: 'ยกเลิกแล้ว',
  Company: 'บริษัท',
  Client: 'ลูกค้า',

  // Roles
  Administrator: 'ผู้ดูแลระบบ',
  Management: 'ผู้บริหาร',
  'Department Manager': 'หัวหน้าแผนก',
  Employee: 'พนักงาน',
  'Guest / Client': 'ลูกค้า / ผู้เยี่ยมชม',

  // Departments
  'Graphic Design': 'กราฟิกดีไซน์',
  'Video Production': 'ผลิตวิดีโอ',
  'Website Development': 'พัฒนาเว็บไซต์',
  'SEO & Content': 'SEO & คอนเทนต์',
  'Account Executive': 'ดูแลลูกค้า (AE)',
  Marketing: 'การตลาดดิจิทัล',
  Administration: 'บริหารงานทั่วไป',
};

export function thLabel(value: string): string {
  return THAI_LABELS[value] ?? value;
}
