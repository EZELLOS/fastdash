import type { Employee } from '@/types/agency';

export type WorkspaceWidgetId =
  | 'kpi_strip'
  | 'content_progress'
  | 'website_daily_check'
  | 'expiry_alerts'
  | 'timeline_notes'
  | 'quick_pins'
  | 'scratchpad'
  | 'subscriptions_summary'
  | 'beta_my_tasks'
  | 'beta_creative_approvals';

export type WorkspaceWidgetSpan = 'half' | 'full';

export interface WorkspaceWidgetItem {
  id: WorkspaceWidgetId;
  visible: boolean;
  span: WorkspaceWidgetSpan;
}

export type WorkspacePresetId = 'seo_aeo' | 'executive_ae' | 'web_dev' | 'creative_beta';

export interface WorkspaceWidgetMeta {
  id: WorkspaceWidgetId;
  title: string;
  description: string;
  category: 'หลัก' | 'เสริม' | 'Beta';
  defaultSpan: WorkspaceWidgetSpan;
}

export const WORKSPACE_WIDGET_CATALOG: WorkspaceWidgetMeta[] = [
  {
    id: 'kpi_strip',
    title: 'แถบสรุปตัวเลขสำคัญ (KPI Strip)',
    description: 'ภาพรวมเว็บไซต์ บทความ AEO/SEO รายการใกล้หมดอายุ และแจ้งเตือน',
    category: 'หลัก',
    defaultSpan: 'full',
  },
  {
    id: 'content_progress',
    title: 'ความคืบหน้าบทความ AEO / SEO',
    description: 'Mini Pie เป้ารายปี + รายการบทความที่กำลังเขียนและรอตรวจทาน',
    category: 'หลัก',
    defaultSpan: 'full',
  },
  {
    id: 'website_daily_check',
    title: 'ตรวจเช็กเว็บไซต์วันนี้',
    description: 'สรุปสถานะตรวจเว็บวันนี้ พร้อมปุ่มลัด "ปกติทั้งหมดวันนี้"',
    category: 'หลัก',
    defaultSpan: 'half',
  },
  {
    id: 'expiry_alerts',
    title: 'รายการใกล้หมดอายุ (30 / 15 / 7 วัน)',
    description: 'รวม Domain, Host, SSL, แพ็กเกจ และไลเซนส์ที่ใกล้ครบกำหนด',
    category: 'หลัก',
    defaultSpan: 'half',
  },
  {
    id: 'timeline_notes',
    title: 'โน้ตคุยงาน & Timeline เดือนนี้',
    description: 'Action Items ที่ยังไม่เสร็จจากโน้ตคุยงานและภาพรวมงานเดือนนี้',
    category: 'หลัก',
    defaultSpan: 'full',
  },
  {
    id: 'quick_pins',
    title: 'ทางลัดส่วนตัว (ปักหมุดลูกค้า/เว็บ)',
    description: 'เข้าถึงลูกค้าและเว็บไซต์ที่เปิดบ่อยได้ในคลิกเดียว',
    category: 'เสริม',
    defaultSpan: 'half',
  },
  {
    id: 'scratchpad',
    title: 'โน้ตช่วยจำส่วนตัว (My Scratchpad)',
    description: 'กล่องจดโน้ตสั้นๆ หน้าแรก บันทึกอัตโนมัติเฉพาะเครื่องนี้',
    category: 'เสริม',
    defaultSpan: 'half',
  },
  {
    id: 'subscriptions_summary',
    title: 'สรุปแพ็กเกจรายเดือน (Subscriptions)',
    description: 'ยอดค่าใช้จ่ายเครื่องมือต่อเดือนและรอบต่ออายุถัดไป',
    category: 'เสริม',
    defaultSpan: 'half',
  },
  {
    id: 'beta_my_tasks',
    title: 'งานของฉัน & เดดไลน์ (Beta)',
    description: 'รายการงานที่ได้รับมอบหมายจากระบบโปรเจกต์',
    category: 'Beta',
    defaultSpan: 'half',
  },
  {
    id: 'beta_creative_approvals',
    title: 'กราฟิกรอตรวจ & ศูนย์อนุมัติ (Beta)',
    description: 'งานกราฟิกที่อยู่ระหว่าง Internal/Client Review',
    category: 'Beta',
    defaultSpan: 'half',
  },
];

export interface WorkspacePreset {
  id: WorkspacePresetId;
  label: string;
  shortLabel: string;
  description: string;
  widgets: WorkspaceWidgetItem[];
}

export const WORKSPACE_PRESETS: WorkspacePreset[] = [
  {
    id: 'seo_aeo',
    label: 'SEO / AEO Specialist (ค่าเริ่มต้น)',
    shortLabel: 'SEO / AEO',
    description: 'เน้นความคืบหน้าบทความ AEO/SEO, ตรวจเว็บรายวัน, แจ้งเตือนหมดอายุ และโน้ตคุยงาน',
    widgets: [
      { id: 'kpi_strip', visible: true, span: 'full' },
      { id: 'content_progress', visible: true, span: 'full' },
      { id: 'website_daily_check', visible: true, span: 'half' },
      { id: 'expiry_alerts', visible: true, span: 'half' },
      { id: 'timeline_notes', visible: true, span: 'full' },
      { id: 'quick_pins', visible: false, span: 'half' },
      { id: 'scratchpad', visible: false, span: 'half' },
      { id: 'subscriptions_summary', visible: false, span: 'half' },
      { id: 'beta_my_tasks', visible: false, span: 'half' },
      { id: 'beta_creative_approvals', visible: false, span: 'half' },
    ],
  },
  {
    id: 'executive_ae',
    label: 'ผู้บริหาร / Account Executive',
    shortLabel: 'ผู้บริหาร / AE',
    description: 'เน้นภาพรวมลูกค้า, วันหมดอายุ, ค่าใช้จ่ายแพ็กเกจ, บทความรายปี และโน้ตคุยงาน',
    widgets: [
      { id: 'kpi_strip', visible: true, span: 'full' },
      { id: 'expiry_alerts', visible: true, span: 'half' },
      { id: 'subscriptions_summary', visible: true, span: 'half' },
      { id: 'content_progress', visible: true, span: 'full' },
      { id: 'timeline_notes', visible: true, span: 'half' },
      { id: 'quick_pins', visible: true, span: 'half' },
      { id: 'website_daily_check', visible: false, span: 'half' },
      { id: 'scratchpad', visible: false, span: 'half' },
      { id: 'beta_my_tasks', visible: false, span: 'half' },
      { id: 'beta_creative_approvals', visible: false, span: 'half' },
    ],
  },
  {
    id: 'web_dev',
    label: 'ทีมดูแลเว็บไซต์ (Web Dev)',
    shortLabel: 'ทีมดูแลเว็บ',
    description: 'เน้นตารางตรวจเช็กเว็บวันนี้, แจ้งเตือน Domain/Host/SSL, ทางลัดเว็บ และโน้ตช่วยจำ',
    widgets: [
      { id: 'kpi_strip', visible: true, span: 'full' },
      { id: 'website_daily_check', visible: true, span: 'full' },
      { id: 'expiry_alerts', visible: true, span: 'half' },
      { id: 'quick_pins', visible: true, span: 'half' },
      { id: 'scratchpad', visible: true, span: 'full' },
      { id: 'content_progress', visible: false, span: 'full' },
      { id: 'timeline_notes', visible: false, span: 'full' },
      { id: 'subscriptions_summary', visible: false, span: 'half' },
      { id: 'beta_my_tasks', visible: false, span: 'half' },
      { id: 'beta_creative_approvals', visible: false, span: 'half' },
    ],
  },
  {
    id: 'creative_beta',
    label: 'ครีเอทีฟ & โปรเจกต์ (Beta)',
    shortLabel: 'ครีเอทีฟ (Beta)',
    description: 'รวม Widget Beta: งานของฉัน, กราฟิกรอตรวจ/อนุมัติ, โน้ตคุยงาน และ Scratchpad',
    widgets: [
      { id: 'kpi_strip', visible: true, span: 'full' },
      { id: 'beta_my_tasks', visible: true, span: 'half' },
      { id: 'beta_creative_approvals', visible: true, span: 'half' },
      { id: 'timeline_notes', visible: true, span: 'half' },
      { id: 'scratchpad', visible: true, span: 'half' },
      { id: 'content_progress', visible: false, span: 'full' },
      { id: 'website_daily_check', visible: false, span: 'half' },
      { id: 'expiry_alerts', visible: false, span: 'half' },
      { id: 'quick_pins', visible: false, span: 'half' },
      { id: 'subscriptions_summary', visible: false, span: 'half' },
    ],
  },
];

export interface SavedWorkspaceConfig {
  presetId: WorkspacePresetId;
  widgets: WorkspaceWidgetItem[];
  pinnedClientIds: string[];
  scratchpadText: string;
}

const STORAGE_PREFIX = 'fastflow_my_workspace_v1_';

export function getDefaultPresetForEmployee(emp?: Employee): WorkspacePresetId {
  if (!emp) return 'seo_aeo';
  if (emp.department === 'SEO & Content') return 'seo_aeo';
  if (emp.department === 'Website Development') return 'web_dev';
  if (emp.department === 'Account Executive' || emp.role === 'Management') return 'executive_ae';
  // Primary default requested: SEO / AEO Specialist
  return 'seo_aeo';
}

export function getPresetWidgets(presetId: WorkspacePresetId): WorkspaceWidgetItem[] {
  const preset = WORKSPACE_PRESETS.find((p) => p.id === presetId) ?? WORKSPACE_PRESETS[0];
  return preset.widgets.map((w) => ({ ...w }));
}

export function loadWorkspaceConfig(employee?: Employee): SavedWorkspaceConfig {
  const empId = employee?.id ?? 'default';
  const defaultPreset = getDefaultPresetForEmployee(employee);
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${empId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedWorkspaceConfig>;
      if (parsed && Array.isArray(parsed.widgets)) {
        // Backfill any newly added widgets so saved configs stay complete
        const knownIds = new Set(parsed.widgets.map((w) => w.id));
        const mergedWidgets: WorkspaceWidgetItem[] = [
          ...parsed.widgets.filter((w) => WORKSPACE_WIDGET_CATALOG.some((m) => m.id === w.id)),
          ...WORKSPACE_WIDGET_CATALOG.filter((m) => !knownIds.has(m.id)).map((m) => ({
            id: m.id,
            visible: false,
            span: m.defaultSpan,
          })),
        ];
        return {
          presetId: parsed.presetId ?? defaultPreset,
          widgets: mergedWidgets,
          pinnedClientIds: Array.isArray(parsed.pinnedClientIds) ? parsed.pinnedClientIds : [],
          scratchpadText: typeof parsed.scratchpadText === 'string' ? parsed.scratchpadText : '',
        };
      }
    }
  } catch {
    // Fallback to default
  }
  return {
    presetId: defaultPreset,
    widgets: getPresetWidgets(defaultPreset),
    pinnedClientIds: [],
    scratchpadText: '',
  };
}

export function saveWorkspaceConfig(employeeId: string, config: SavedWorkspaceConfig): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${employeeId}`, JSON.stringify(config));
  } catch {
    // ignore quota errors
  }
}
