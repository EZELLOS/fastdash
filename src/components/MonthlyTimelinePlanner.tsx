import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Printer,
  Trash2,
  Pencil,
  Sparkles,
  Calendar,
  Palette,
  RotateCcw,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import { Button, Card, FieldLabel, Input, Modal, Select } from '@/components/ui';
import type { MonthlyTimelineRow } from '@/types/agency';
import { generateId } from '@/lib/utils';

const STORAGE_KEY = 'fastdash_monthly_timelines_v1';

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

interface TimelineTheme {
  id: string;
  label: string;
  swatch: string;
  bannerBg: string;
  projectBg: string;
  weeks: [string, string, string, string, string];
  subHeaderBg: string;
  subHeaderText: string;
  weekendBg: string;
  borderColor: string;
}

const TIMELINE_THEMES: TimelineTheme[] = [
  {
    id: 'purple',
    label: 'Fastflow Purple',
    swatch: '#402D7F',
    bannerBg: 'linear-gradient(125deg, #5F3FBC 0%, #402D7F 52%, #A38AEF 100%)',
    projectBg: '#5638AC',
    weeks: ['#402D7F', '#8869DE', '#977CE6', '#6F4ECA', '#5E3EB8'],
    subHeaderBg: '#F2EDFC',
    subHeaderText: '#312166',
    weekendBg: '#EAE2FB',
    borderColor: '#E7DFFC',
  },
  {
    id: 'cyan',
    label: 'Ocean Cyan',
    swatch: '#00A9B5',
    bannerBg: 'linear-gradient(125deg, #008B9B 0%, #00A9B5 55%, #38C6D4 100%)',
    projectBg: '#0E7490',
    weeks: ['#0891B2', '#06B6D4', '#22B8CF', '#0284C7', '#0369A1'],
    subHeaderBg: '#ECFEFF',
    subHeaderText: '#0E7490',
    weekendBg: '#CFFAFE',
    borderColor: '#CFFAFE',
  },
  {
    id: 'emerald',
    label: 'Emerald Mint',
    swatch: '#10B981',
    bannerBg: 'linear-gradient(125deg, #047857 0%, #10B981 55%, #34D399 100%)',
    projectBg: '#065F46',
    weeks: ['#059669', '#10B981', '#22C55E', '#0D9488', '#0F766E'],
    subHeaderBg: '#ECFDF5',
    subHeaderText: '#047857',
    weekendBg: '#D1FAE5',
    borderColor: '#D1FAE5',
  },
  {
    id: 'coral',
    label: 'Sunset Coral',
    swatch: '#F26D5B',
    bannerBg: 'linear-gradient(125deg, #D94E4E 0%, #F26D5B 55%, #FB923C 100%)',
    projectBg: '#B91C1C',
    weeks: ['#E11D48', '#F43F5E', '#FB7185', '#F97316', '#EA580C'],
    subHeaderBg: '#FFF1F2',
    subHeaderText: '#BE123C',
    weekendBg: '#FFE4E6',
    borderColor: '#FFE4E6',
  },
  {
    id: 'navy',
    label: 'Executive Navy',
    swatch: '#1E3A5F',
    bannerBg: 'linear-gradient(125deg, #0F172A 0%, #1E3A5F 55%, #3B5998 100%)',
    projectBg: '#0F172A',
    weeks: ['#1E3A5F', '#2B4C7E', '#3B629E', '#334155', '#1E293B'],
    subHeaderBg: '#F1F5F9',
    subHeaderText: '#1E3A5F',
    weekendBg: '#E2E8F0',
    borderColor: '#E2E8F0',
  },
];

function buildBrandTheme(hex: string): TimelineTheme {
  return {
    id: 'brand',
    label: 'สีประจำแบรนด์ลูกค้า',
    swatch: hex,
    bannerBg: `linear-gradient(125deg, ${hex} 0%, ${hex}DD 60%, ${hex}AA 100%)`,
    projectBg: hex,
    weeks: [hex, `${hex}E6`, `${hex}CC`, `${hex}E6`, hex],
    subHeaderBg: `${hex}14`,
    subHeaderText: hex,
    weekendBg: `${hex}22`,
    borderColor: `${hex}38`,
  };
}

const BAR_COLORS = [
  { name: 'ม่วง Fastflow', hex: '#402D7F' },
  { name: 'ลาเวนเดอร์', hex: '#9D82EA' },
  { name: 'เขียวมินต์', hex: '#39B982' },
  { name: 'ฟ้าซอฟต์', hex: '#6D9CEB' },
  { name: 'ส้มพาสเทล', hex: '#E9AC50' },
  { name: 'ชมพูโรส', hex: '#E87586' },
  { name: 'ม่วงเข้ม', hex: '#5B3CB4' },
  { name: 'ฟ้าใส', hex: '#38BDF8' },
];

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const ENG_MONTHS_SHORT = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

interface TimelineStore {
  rowsByKey: Record<string, MonthlyTimelineRow[]>;
  subtitlesByKey: Record<string, string>;
  themeByKey?: Record<string, string>;
}

function loadStore(): TimelineStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as TimelineStore;
  } catch {
    // ignore
  }
  return { rowsByKey: {}, subtitlesByKey: {}, themeByKey: {} };
}

function saveStore(store: TimelineStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
}

export function getSavedTimelineCount(clientId: string, monthKey: string): number {
  const store = loadStore();
  const rows = store.rowsByKey[`${clientId}__${monthKey}`];
  return rows ? rows.length : 0;
}

/** Build the 35-slot calendar mapping for a YYYY-MM month (Sun..Sat × 5 weeks) */
function buildMonthSlots(monthKey: string): (number | null)[] {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (Number.isNaN(y) || Number.isNaN(m) || m < 1 || m > 12) {
    return Array.from({ length: 35 }, (_, i) => (i < 31 ? i + 1 : null));
  }
  const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); // 0 = Sun
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: 35 }, (_, idx) => {
    const dayNum = idx - firstDow + 1;
    return dayNum >= 1 && dayNum <= daysInMonth ? dayNum : null;
  });
}

export function formatMonthDisplay(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  const idx = Number(m) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx > 11) return monthKey;
  return `${THAI_MONTHS_FULL[idx]} ${y} (${ENG_MONTHS_SHORT[idx]} ${y})`;
}

function defaultRowsFor(clientId: string, monthKey: string): MonthlyTimelineRow[] {
  return [
    {
      id: generateId('tl'),
      clientId,
      monthKey,
      title: 'วางแผนคอนเทนต์ & ประชุมบรีฟ',
      barLabel: 'วางแผนและอนุมัติหัวข้อ',
      startSlot: 2,
      endSlot: 6,
      color: '#402D7F',
    },
    {
      id: generateId('tl'),
      clientId,
      monthKey,
      title: 'ออกแบบภาพชุดที่ 1 (Post 01–04)',
      barLabel: 'ออกแบบและส่งตรวจ',
      startSlot: 5,
      endSlot: 12,
      color: '#6D9CEB',
    },
    {
      id: generateId('tl'),
      clientId,
      monthKey,
      title: 'ถ่ายทำและตัดต่อวิดีโอสั้น (Reels)',
      barLabel: 'ถ่ายทำ · ตัดต่อ · ส่งตรวจ',
      startSlot: 9,
      endSlot: 18,
      color: '#39B982',
    },
    {
      id: generateId('tl'),
      clientId,
      monthKey,
      title: 'ออกแบบภาพชุดที่ 2 (Post 05–08)',
      barLabel: 'ออกแบบและแก้ไข',
      startSlot: 15,
      endSlot: 23,
      color: '#9D82EA',
    },
    {
      id: generateId('tl'),
      clientId,
      monthKey,
      title: 'ยิงแอดโปรโมชัน & กระตุ้นยอดขาย',
      barLabel: 'รันแคมเปญและปรับงบ',
      startSlot: 18,
      endSlot: 29,
      color: '#E9AC50',
    },
    {
      id: generateId('tl'),
      clientId,
      monthKey,
      title: 'สรุปรายงานผลประจำเดือน',
      barLabel: 'จัดทำ Monthly Report',
      startSlot: 28,
      endSlot: 33,
      color: '#E87586',
    },
  ];
}

interface MonthlyTimelinePlannerProps {
  clientId: string;
  monthKey: string;
  onMonthChange: (nextMonth: string) => void;
}

export const MonthlyTimelinePlanner: React.FC<MonthlyTimelinePlannerProps> = ({
  clientId,
  monthKey,
  onMonthChange,
}) => {
  const { db, pushToast } = useAgency();

  const [store, setStore] = useState<TimelineStore>(() => loadStore());

  // Drag-to-paint state on timeline cells
  const [dragRowId, setDragRowId] = useState<string | null>(null);
  const [dragAnchorSlot, setDragAnchorSlot] = useState<number | null>(null);
  const [dragCurrentSlot, setDragCurrentSlot] = useState<number | null>(null);

  // Edit / Create row modal
  const [editingRow, setEditingRow] = useState<MonthlyTimelineRow | null>(null);
  const [rowTitle, setRowTitle] = useState('');
  const [rowBarLabel, setRowBarLabel] = useState('');
  const [rowStart, setRowStart] = useState(2);
  const [rowEnd, setRowEnd] = useState(8);
  const [rowColor, setRowColor] = useState('#402D7F');

  const activeClient = db.clients.find((c) => c.id === clientId);
  const activeKey = `${clientId}__${monthKey}`;

  const rows: MonthlyTimelineRow[] = useMemo(() => {
    const existing = store.rowsByKey[activeKey];
    if (existing) return existing;
    return defaultRowsFor(clientId, monthKey);
  }, [store.rowsByKey, activeKey, clientId, monthKey]);

  const subtitle =
    store.subtitlesByKey[activeKey] ??
    (activeClient ? `แผนคอนเทนต์ประจำเดือน · ${activeClient.brandName}` : 'แผนคอนเทนต์ประจำเดือน');

  const themeId = store.themeByKey?.[activeKey] ?? 'purple';
  const activeTheme: TimelineTheme = useMemo(() => {
    if (themeId === 'brand' && activeClient?.logoColor) {
      return buildBrandTheme(activeClient.logoColor);
    }
    return TIMELINE_THEMES.find((t) => t.id === themeId) ?? TIMELINE_THEMES[0];
  }, [themeId, activeClient?.logoColor]);

  const slots = useMemo(() => buildMonthSlots(monthKey), [monthKey]);

  const updateTheme = (val: string) => {
    setStore((prev) => {
      const next: TimelineStore = {
        ...prev,
        themeByKey: { ...(prev.themeByKey ?? {}), [activeKey]: val },
      };
      saveStore(next);
      return next;
    });
  };

  const updateRows = (nextRows: MonthlyTimelineRow[]) => {
    setStore((prev) => {
      const next: TimelineStore = {
        ...prev,
        rowsByKey: { ...prev.rowsByKey, [activeKey]: nextRows },
      };
      saveStore(next);
      return next;
    });
  };

  const updateSubtitle = (val: string) => {
    setStore((prev) => {
      const next: TimelineStore = {
        ...prev,
        subtitlesByKey: { ...prev.subtitlesByKey, [activeKey]: val },
      };
      saveStore(next);
      return next;
    });
  };

  // Finish drag-to-paint anywhere on window mouseup
  useEffect(() => {
    const handleMouseUp = () => {
      if (dragRowId && dragAnchorSlot !== null && dragCurrentSlot !== null) {
        const s = Math.min(dragAnchorSlot, dragCurrentSlot);
        const e = Math.max(dragAnchorSlot, dragCurrentSlot);
        updateRows(
          rows.map((r) => (r.id === dragRowId ? { ...r, startSlot: s, endSlot: e } : r))
        );
      }
      setDragRowId(null);
      setDragAnchorSlot(null);
      setDragCurrentSlot(null);
    };
    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  });

  const handleOpenAddRow = () => {
    const color = BAR_COLORS[rows.length % BAR_COLORS.length].hex;
    setEditingRow({
      id: '__new__',
      clientId,
      monthKey,
      title: '',
      barLabel: '',
      startSlot: 2,
      endSlot: 8,
      color,
    });
    setRowTitle('');
    setRowBarLabel('');
    setRowStart(2);
    setRowEnd(8);
    setRowColor(color);
  };

  const handleOpenEditRow = (row: MonthlyTimelineRow) => {
    setEditingRow(row);
    setRowTitle(row.title);
    setRowBarLabel(row.barLabel);
    setRowStart(row.startSlot);
    setRowEnd(row.endSlot);
    setRowColor(row.color);
  };

  const handleSaveRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow || !rowTitle.trim()) return;
    const safeStart = Math.max(1, Math.min(35, Math.min(rowStart, rowEnd)));
    const safeEnd = Math.max(1, Math.min(35, Math.max(rowStart, rowEnd)));

    if (editingRow.id === '__new__') {
      const created: MonthlyTimelineRow = {
        id: generateId('tl'),
        clientId,
        monthKey,
        title: rowTitle.trim(),
        barLabel: rowBarLabel.trim() || rowTitle.trim(),
        startSlot: safeStart,
        endSlot: safeEnd,
        color: rowColor,
      };
      updateRows([...rows, created]);
      pushToast('เพิ่มรายการใน Timeline แล้ว', created.title);
    } else {
      updateRows(
        rows.map((r) =>
          r.id === editingRow.id
            ? {
                ...r,
                title: rowTitle.trim(),
                barLabel: rowBarLabel.trim() || rowTitle.trim(),
                startSlot: safeStart,
                endSlot: safeEnd,
                color: rowColor,
              }
            : r
        )
      );
      pushToast('อัปเดตรายการใน Timeline แล้ว', rowTitle.trim());
    }
    setEditingRow(null);
  };

  const handleDeleteRow = (rowId: string) => {
    updateRows(rows.filter((r) => r.id !== rowId));
    pushToast('ลบรายการออกจาก Timeline แล้ว');
  };

  const handleImportFromSystem = () => {
    if (!activeClient) return;
    const artworksInMonth = db.artworks.filter(
      (a) =>
        a.clientId === activeClient.id &&
        (a.monthKey === monthKey || a.deadline.startsWith(monthKey))
    );
    const contentsInMonth = db.contentItems.filter(
      (c) => c.clientId === activeClient.id && c.publishDate.startsWith(monthKey)
    );

    const imported: MonthlyTimelineRow[] = [];
    const dayToSlot = (dateStr: string): number => {
      const day = Number(dateStr.slice(8, 10));
      const foundIdx = slots.findIndex((s) => s === day);
      return foundIdx >= 0 ? foundIdx + 1 : Math.min(35, Math.max(1, day || 5));
    };

    artworksInMonth.forEach((art, idx) => {
      const endS = dayToSlot(art.deadline);
      const startS = Math.max(1, endS - 4);
      imported.push({
        id: generateId('tl'),
        clientId: activeClient.id,
        monthKey,
        title: art.name,
        barLabel: `${art.artworkType} · ส่ง ${art.deadline.slice(8, 10)}/${art.deadline.slice(5, 7)}`,
        startSlot: startS,
        endSlot: endS,
        color: BAR_COLORS[idx % BAR_COLORS.length].hex,
      });
    });

    contentsInMonth.forEach((c, idx) => {
      const endS = dayToSlot(c.publishDate);
      const startS = Math.max(1, endS - 5);
      imported.push({
        id: generateId('tl'),
        clientId: activeClient.id,
        monthKey,
        title: c.topic,
        barLabel: `${c.platform} · ลง ${c.publishDate.slice(8, 10)}/${c.publishDate.slice(5, 7)}`,
        startSlot: startS,
        endSlot: endS,
        color: BAR_COLORS[(artworksInMonth.length + idx) % BAR_COLORS.length].hex,
      });
    });

    if (imported.length === 0) {
      pushToast('ยังไม่มีงานของแบรนด์นี้ในเดือนที่เลือก', 'กด "+ เพิ่มรายการ" เพื่อสร้างเองได้เลย', 'info');
      return;
    }

    updateRows([...rows, ...imported]);
    pushToast(`ดึงงานเข้าระบบ Timeline แล้ว ${imported.length} รายการ`, activeClient.brandName);
  };

  const handlePrintA4 = () => {
    document.body.classList.add('printing-timeline');
    const cleanup = () => {
      document.body.classList.remove('printing-timeline');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  };

  return (
    <div className="space-y-4">
      {/* Control Toolbar (hidden when printing) */}
      <Card className="p-4 space-y-3 no-print">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3 w-full sm:w-auto">
            <div className="w-full sm:w-44">
              <FieldLabel label="เลือกเดือน / ปี">
                <Input type="month" value={monthKey} onChange={(e) => onMonthChange(e.target.value)} />
              </FieldLabel>
            </div>

            <div className="w-full sm:w-72">
              <FieldLabel label="ข้อความใต้หัวข้อบนใบ Timeline">
                <Input
                  value={subtitle}
                  onChange={(e) => updateSubtitle(e.target.value)}
                  placeholder="ชื่อแคมเปญหรือแผนประจำเดือน..."
                />
              </FieldLabel>
            </div>

            <div>
              <FieldLabel label="ธีมสีตาราง">
                <div className="flex items-center gap-1.5 h-[38px]">
                  {TIMELINE_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateTheme(t.id)}
                      style={{ backgroundColor: t.swatch }}
                      title={t.label}
                      className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                        themeId === t.id ? 'ring-2 ring-offset-2 ring-[#28243A] scale-110' : 'hover:scale-105'
                      }`}
                    />
                  ))}
                  {activeClient?.logoColor && (
                    <button
                      type="button"
                      onClick={() => updateTheme('brand')}
                      style={{ backgroundColor: activeClient.logoColor }}
                      title={`ใช้สีแบรนด์ ${activeClient.brandName}`}
                      className={`px-2 h-6 rounded-full text-[10px] font-bold text-white cursor-pointer transition-transform ${
                        themeId === 'brand' ? 'ring-2 ring-offset-2 ring-[#28243A] scale-105' : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      สีแบรนด์
                    </button>
                  )}
                </div>
              </FieldLabel>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleImportFromSystem}>
              <Sparkles className="w-3.5 h-3.5" /> ดึงงานเดือนนี้เข้าตาราง
            </Button>
            <Button variant="secondary" size="sm" onClick={handleOpenAddRow}>
              <Plus className="w-3.5 h-3.5" /> เพิ่มรายการ
            </Button>
            <Button size="sm" onClick={handlePrintA4}>
              <Printer className="w-3.5 h-3.5" /> พิมพ์ / บันทึก PDF (A4 แนวนอน)
            </Button>
          </div>
        </div>

        <p className="text-[11.5px] text-[#77738A] flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#402D7F]" />
          <strong>วิธีใช้งานแบบเร็ว:</strong> คลิกค้างแล้วลากบนช่องวันในแถวไหนก็ได้เพื่อย้าย/ยืดแท่งเวลาได้ทันที หรือคลิกที่แท่งสีเพื่อแก้ไขข้อความและสี
        </p>
      </Card>

      {/* PRINTABLE A4 LANDSCAPE TIMELINE SHEET — Print-Safe Grid & Custom Theme */}
      <div
        id="a4-timeline-print-area"
        style={{ borderColor: activeTheme.borderColor }}
        className="bg-white rounded-[18px] border shadow-soft p-4 overflow-x-auto select-none"
      >
        <div id="a4-timeline-print-inner" className="min-w-[980px] space-y-2.5">
          {/* Top Banner Header — Clean solid/gradient without backdrop-filter seams on print */}
          <div
            style={{ background: activeTheme.bannerBg }}
            className="relative rounded-[14px] px-6 py-3.5 overflow-hidden text-white"
          >
            <div className="relative z-10 flex items-center justify-between gap-4">
              {/* Brand Identity Pill */}
              <div className="flex items-center gap-3 bg-white/15 border border-white/30 rounded-[12px] px-3.5 py-2 shrink-0">
                {activeClient?.logoUrl ? (
                  <img
                    src={activeClient.logoUrl}
                    alt={activeClient.brandName}
                    className="w-8 h-8 rounded-lg object-cover bg-white p-0.5"
                  />
                ) : (
                  <div
                    style={{ backgroundColor: activeClient?.logoColor ?? '#312166' }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[12px] font-bold text-white"
                  >
                    {(activeClient?.brandName ?? 'FD').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="text-left">
                  <p className="text-[9.5px] uppercase tracking-wider text-white/80 font-semibold">CLIENT BRAND</p>
                  <p className="text-[13.5px] font-bold leading-tight">{activeClient?.brandName ?? 'Fastflow'}</p>
                </div>
              </div>

              {/* Center Title */}
              <div className="flex-1 text-center">
                <h2 className="text-[22px] font-extrabold tracking-wide leading-tight">
                  MONTHLY <span className="font-light text-white/85">TIMELINE</span>
                </h2>
                <div className="mt-1 flex items-center justify-center gap-2 text-[12px] font-medium text-white/95">
                  <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
                  <span>{subtitle}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
                </div>
              </div>

              {/* Month/Year Pill */}
              <div className="px-3.5 py-2 rounded-[12px] bg-white/15 border border-white/30 text-right shrink-0">
                <p className="text-[9px] uppercase tracking-wider text-white/80 font-semibold">MONTH / YEAR</p>
                <p className="text-[12px] font-bold text-white">{formatMonthDisplay(monthKey)}</p>
              </div>
            </div>
          </div>

          {/* 5-Week Gantt Table — Unified 210px + 35x1fr Grid for Pixel-Perfect A4 Print Alignment */}
          <div
            style={{ borderColor: activeTheme.borderColor }}
            className="border rounded-[12px] overflow-hidden"
          >
            {/* Row 1: PROJECT + WEEK 1..5 */}
            <div
              style={{ display: 'grid', gridTemplateColumns: '210px repeat(35, minmax(0, 1fr))' }}
              className="text-white text-[10.5px] font-bold"
            >
              <div
                style={{ backgroundColor: activeTheme.projectBg }}
                className="px-3 py-2 flex items-center justify-center tracking-wide border-r border-white/30"
              >
                รายการคอนเทนต์ / PROJECT
              </div>
              {activeTheme.weeks.map((bg, idx) => (
                <div
                  key={idx}
                  style={{ backgroundColor: bg, gridColumn: 'span 7 / span 7' }}
                  className={`py-2 text-center tracking-wider ${idx < 4 ? 'border-r border-white/30' : ''}`}
                >
                  WEEK {idx + 1}
                </div>
              ))}
            </div>

            {/* Row 2: Weekday Letters S M T W T F S + Date Number */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '210px repeat(35, minmax(0, 1fr))',
                backgroundColor: activeTheme.subHeaderBg,
                color: activeTheme.subHeaderText,
                borderBottomColor: activeTheme.borderColor,
              }}
              className="text-[9.5px] font-bold border-b"
            >
              <div
                style={{ borderRightColor: activeTheme.borderColor }}
                className="px-3 py-1.5 flex items-center justify-between border-r"
              >
                <span>ทั้งหมด {rows.length} รายการ</span>
                <span className="no-print text-[9px] text-[#77738A] font-medium">ลากปรับวันได้</span>
              </div>
              {slots.map((dayNum, idx) => {
                const isWeekBoundary = (idx + 1) % 7 === 0 && idx < 34;
                const isWeekend = idx % 7 === 0 || idx % 7 === 6;
                return (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: isWeekend ? activeTheme.weekendBg : undefined,
                      borderRightColor: isWeekBoundary ? '#C8BEDF' : activeTheme.borderColor,
                    }}
                    className={`py-1 flex flex-col items-center justify-center leading-tight ${
                      idx < 34 ? 'border-r' : ''
                    }`}
                  >
                    <span>{DAY_LETTERS[idx % 7]}</span>
                    <span className="text-[8px] opacity-70 font-medium">{dayNum ?? ''}</span>
                  </div>
                );
              })}
            </div>

            {/* Data Rows */}
            <div className="divide-y divide-[#ECE9F3]">
              {rows.map((row, rowIdx) => {
                const isRowDragging =
                  dragRowId === row.id && dragAnchorSlot !== null && dragCurrentSlot !== null;
                const displayStart = isRowDragging
                  ? Math.min(dragAnchorSlot!, dragCurrentSlot!)
                  : row.startSlot;
                const displayEnd = isRowDragging
                  ? Math.max(dragAnchorSlot!, dragCurrentSlot!)
                  : row.endSlot;
                const spanCols = Math.max(1, displayEnd - displayStart + 1);

                return (
                  <div
                    key={row.id}
                    style={{ display: 'grid', gridTemplateColumns: '210px repeat(35, minmax(0, 1fr))' }}
                    className={`relative group ${rowIdx % 2 === 0 ? 'bg-white' : 'bg-[#FAF9FE]'}`}
                  >
                    {/* Left Project/Content Name Column */}
                    <div className="px-3 py-2 border-r border-[#E5E2EE] flex items-center justify-between gap-1.5 min-h-[38px]">
                      <button
                        type="button"
                        onClick={() => handleOpenEditRow(row)}
                        className="text-left text-[11px] font-semibold text-[#28243A] hover:text-[#402D7F] leading-snug line-clamp-2 cursor-pointer flex-1"
                        title="คลิกเพื่อแก้ไขรายการนี้"
                      >
                        {row.title}
                      </button>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity no-print shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEditRow(row)}
                          className="p-1 rounded text-[#77738A] hover:text-[#402D7F] hover:bg-[#F3F0FA] cursor-pointer"
                          title="แก้ไข"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          className="p-1 rounded text-[#A5A1B2] hover:text-[#E87586] hover:bg-[#FEF2F4] cursor-pointer"
                          title="ลบแถว"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* 35 Day Cells + Overlay Gantt Bar */}
                    <div
                      style={{
                        gridColumn: 'span 35 / span 35',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(35, minmax(0, 1fr))',
                      }}
                      className="relative"
                    >
                      {Array.from({ length: 35 }, (_, idx) => {
                        const slotNum = idx + 1;
                        const isWeekBoundary = slotNum % 7 === 0 && slotNum < 35;
                        const isWeekend = idx % 7 === 0 || idx % 7 === 6;
                        return (
                          <div
                            key={slotNum}
                            onMouseDown={() => {
                              setDragRowId(row.id);
                              setDragAnchorSlot(slotNum);
                              setDragCurrentSlot(slotNum);
                            }}
                            onMouseEnter={() => {
                              if (dragRowId === row.id) {
                                setDragCurrentSlot(slotNum);
                              }
                            }}
                            className={`h-full min-h-[38px] cursor-crosshair transition-colors hover:bg-[#402D7F]/10 ${
                              idx < 34
                                ? isWeekBoundary
                                  ? 'border-r border-[#DCD6EB]'
                                  : 'border-r border-[#F3F0FA]'
                                : ''
                            } ${isWeekend ? 'bg-[#F8F6FD]/60' : ''}`}
                          />
                        );
                      })}

                      {/* Colored Horizontal Timeline Bar */}
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditRow(row);
                        }}
                        style={{
                          left: `${((displayStart - 1) / 35) * 100}%`,
                          width: `${(spanCols / 35) * 100}%`,
                          backgroundColor: row.color,
                        }}
                        title={`${row.title} — ${row.barLabel} (คลิกเพื่อแก้ไข)`}
                        className="absolute top-1/2 -translate-y-1/2 h-[22px] rounded-full px-2.5 flex items-center justify-between gap-1.5 text-white cursor-pointer hover:brightness-105 transition-all z-10 pointer-events-auto"
                      >
                        <span className="text-[10px] font-semibold truncate leading-none">
                          {row.barLabel}
                        </span>
                        <span className="w-2 h-2 rounded-full bg-white shrink-0" />
                      </div>
                    </div>
                  </div>
                );
              })}

              {rows.length === 0 && (
                <div className="py-10 text-center text-[12.5px] text-[#A5A1B2]">
                  ยังไม่มีรายการในเดือนนี้ กดปุ่ม &quot;+ เพิ่มรายการ&quot; ด้านบนเพื่อเริ่มวางแผนได้เลย
                </div>
              )}
            </div>
          </div>

          {/* Subtle Print Footer */}
          <div className="flex items-center justify-between text-[10px] text-[#A5A1B2] px-1 pt-0.5">
            <span>Fastflow · Monthly Content Timeline · {activeClient?.brandName}</span>
            <button
              type="button"
              onClick={() => {
                updateRows(defaultRowsFor(clientId, monthKey));
                pushToast('รีเซ็ตเป็นโครงสร้างเริ่มต้นแล้ว');
              }}
              className="no-print text-[11px] text-[#77738A] hover:text-[#402D7F] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> รีเซ็ตตารางเริ่มต้น
            </button>
          </div>
        </div>
      </div>

      {/* ADD / EDIT TIMELINE ROW MODAL */}
      <Modal
        open={Boolean(editingRow)}
        onClose={() => setEditingRow(null)}
        title={editingRow?.id === '__new__' ? 'เพิ่มรายการใน Monthly Timeline' : 'แก้ไขรายการ Timeline'}
        subtitle="กำหนดชื่อคอนเทนต์ ช่วงวัน (Week 1–5) และสีของแท่งเวลา"
        size="md"
      >
        <form onSubmit={handleSaveRow} className="space-y-4">
          <FieldLabel label="ชื่อรายการ / โปรเจกต์ (คอลัมน์ซ้าย)" required>
            <Input
              value={rowTitle}
              onChange={(e) => setRowTitle(e.target.value)}
              required
              placeholder="พิมพ์ชื่อคอนเทนต์หรือกิจกรรม..."
            />
          </FieldLabel>

          <FieldLabel label="ข้อความบนแท่งสี">
            <Input
              value={rowBarLabel}
              onChange={(e) => setRowBarLabel(e.target.value)}
              placeholder="พิมพ์รายละเอียดสั้นๆ ที่จะแสดงบนแท่งสี..."
            />
          </FieldLabel>

          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="เริ่มช่องที่ (Week 1–5)">
              <Select value={String(rowStart)} onChange={(e) => setRowStart(Number(e.target.value))}>
                {slots.map((dayNum, idx) => {
                  const slotNum = idx + 1;
                  const wk = Math.floor(idx / 7) + 1;
                  return (
                    <option key={slotNum} value={slotNum}>
                      W{wk} · {DAY_LETTERS[idx % 7]} {dayNum ? `(วันที่ ${dayNum})` : ''}
                    </option>
                  );
                })}
              </Select>
            </FieldLabel>

            <FieldLabel label="สิ้นสุดช่องที่ (Week 1–5)">
              <Select value={String(rowEnd)} onChange={(e) => setRowEnd(Number(e.target.value))}>
                {slots.map((dayNum, idx) => {
                  const slotNum = idx + 1;
                  const wk = Math.floor(idx / 7) + 1;
                  return (
                    <option key={slotNum} value={slotNum}>
                      W{wk} · {DAY_LETTERS[idx % 7]} {dayNum ? `(วันที่ ${dayNum})` : ''}
                    </option>
                  );
                })}
              </Select>
            </FieldLabel>
          </div>

          <div className="space-y-1.5">
            <span className="text-[12px] font-semibold text-[#28243A] flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-[#402D7F]" /> เลือกสีแท่งเวลา
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {BAR_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setRowColor(c.hex)}
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                  className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                    rowColor === c.hex ? 'ring-2 ring-offset-2 ring-[#28243A] scale-110' : 'hover:scale-105'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#F1EEF7]">
            {editingRow && editingRow.id !== '__new__' ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  handleDeleteRow(editingRow.id);
                  setEditingRow(null);
                }}
              >
                <Trash2 className="w-3.5 h-3.5 text-[#E87586]" /> ลบรายการนี้
              </Button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingRow(null)}>
                ยกเลิก
              </Button>
              <Button type="submit">บันทึก</Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
