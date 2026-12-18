import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Monitor,
  Tablet,
  Smartphone,
  Undo2,
  Redo2,
  ExternalLink,
  LayoutGrid,
  Sliders,
  Layers,
  Settings,
  Sparkles,
  Heading,
  AlignLeft,
  Image as ImageIcon,
  MousePointerClick,
  Minus,
  Megaphone,
  BarChart3,
  Link2,
  CheckSquare,
  ListCollapse,
  Globe,
  Code2,
  GripVertical,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Plus,
  Upload,
  AlignCenter,
  AlignRight,
  Check,
  X,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import { PageBlockRenderer, getColSpanClass } from '@/components/PageBlockRenderer';
import { Button, Input, Select } from '@/components/ui';
import { cn, generateId } from '@/lib/utils';
import type {
  CustomPageBlock,
  CustomPageBlockStyle,
  CustomPageBlockType,
  CustomSitePage,
} from '@/types/agency';

interface WidgetDef {
  type: CustomPageBlockType;
  label: string;
  category: 'basic' | 'pro';
  icon: React.ComponentType<{ className?: string }>;
}

const WIDGET_CATALOG: WidgetDef[] = [
  { type: 'heading', label: 'หัวข้อ', category: 'basic', icon: Heading },
  { type: 'text', label: 'กล่องข้อความ', category: 'basic', icon: AlignLeft },
  { type: 'image', label: 'รูปภาพ', category: 'basic', icon: ImageIcon },
  { type: 'button', label: 'ปุ่มกด CTA', category: 'basic', icon: MousePointerClick },
  { type: 'divider', label: 'เส้นคั่น', category: 'basic', icon: Minus },
  { type: 'banner', label: 'กล่องประกาศ', category: 'pro', icon: Megaphone },
  { type: 'stats', label: 'การ์ดตัวเลข KPI', category: 'pro', icon: BarChart3 },
  { type: 'links', label: 'การ์ดลิงก์ด่วน', category: 'pro', icon: Link2 },
  { type: 'checklist', label: 'เช็กลิสต์ SOP', category: 'pro', icon: CheckSquare },
  { type: 'accordion', label: 'คำถามพับได้ FAQ', category: 'pro', icon: ListCollapse },
  { type: 'embed', label: 'ฝังเว็บ / YouTube', category: 'pro', icon: Globe },
  { type: 'html', label: 'โค้ด HTML / JS', category: 'pro', icon: Code2 },
];

const BG_PRESETS = [
  { label: 'ปกติ', value: '' },
  { label: 'ขาว', value: '#FFFFFF' },
  { label: 'ม่วงอ่อน', value: '#F5F0FE' },
  { label: 'ม่วงเข้ม', value: '#402D7F' },
  { label: 'เขียวอ่อน', value: '#EDF9F3' },
  { label: 'เหลืองอ่อน', value: '#FFF9EC' },
  { label: 'ชมพูอ่อน', value: '#FFF3F6' },
];

const TEXT_PRESETS = [
  { label: 'ปกติ', value: '' },
  { label: 'ดำเข้ม', value: '#28243A' },
  { label: 'ม่วงหลัก', value: '#402D7F' },
  { label: 'ขาว', value: '#FFFFFF' },
  { label: 'เทา', value: '#5E5A72' },
];

export function createDefaultBlock(type: CustomPageBlockType): CustomPageBlock {
  const id = generateId('blk');
  switch (type) {
    case 'heading':
      return {
        id,
        type,
        title: 'หัวข้อส่วนใหม่',
        content: 'คำอธิบายสั้นๆ ใต้หัวข้อ (ลบออกได้หากไม่ต้องการ)',
        style: { colSpan: 12, align: 'left', fontSize: 'lg' },
      };
    case 'text':
      return {
        id,
        type,
        title: 'หัวข้อกล่องข้อความ',
        content: 'พิมพ์เนื้อหา รายละเอียด หรือคู่มือการทำงานที่นี่ สามารถปรับสีพื้นหลัง ขนาดตัวอักษร และแบ่งเป็น 2–3 คอลัมน์ได้จากแถบซ้าย',
        style: { colSpan: 12, align: 'left', padding: 'md', radius: 'lg' },
      };
    case 'image':
      return {
        id,
        type,
        title: 'คำบรรยายใต้ภาพ',
        content: '',
        imageUrl: '',
        style: { colSpan: 6, align: 'center', padding: 'sm', radius: 'lg' },
      };
    case 'button':
      return {
        id,
        type,
        title: 'เปิดดูเอกสาร',
        url: 'https://docs.google.com',
        buttonStyle: 'primary',
        style: { colSpan: 12, align: 'left', padding: 'md', radius: 'lg' },
      };
    case 'divider':
      return {
        id,
        type,
        title: '',
        style: { colSpan: 12, padding: 'md' },
      };
    case 'banner':
      return {
        id,
        type,
        title: 'ประกาศสำคัญสำหรับทีม',
        content: 'ใช้กล่องนี้สำหรับแจ้งข่าวสาร กฎการทำงาน หรือเตือนกำหนดส่งงานสำคัญ',
        tone: 'purple',
        style: { colSpan: 12, padding: 'md', radius: 'lg' },
      };
    case 'stats':
      return {
        id,
        type,
        title: 'สรุปตัวเลขสำคัญ',
        style: { colSpan: 12, padding: 'md', radius: 'lg' },
        items: [
          { id: generateId('st'), label: 'เป้าหมายเดือนนี้', value: '120', content: 'บทความ SEO/AEO' },
          { id: generateId('st'), label: 'ลูกค้าที่ดูแล', value: '14', content: 'แบรนด์ Active' },
          { id: generateId('st'), label: 'อัตราตรงเวลา', value: '98%', content: 'เดือนปัจจุบัน' },
        ],
      };
    case 'links':
      return {
        id,
        type,
        title: 'รวมลิงก์เครื่องมือด่วน',
        style: { colSpan: 12, padding: 'md', radius: 'lg' },
        items: [
          { id: generateId('lnk'), label: 'Google Search Console', url: 'https://search.google.com/search-console' },
          { id: generateId('lnk'), label: 'Google Analytics 4', url: 'https://analytics.google.com' },
          { id: generateId('lnk'), label: 'Google Drive ทีม', url: 'https://drive.google.com' },
        ],
      };
    case 'checklist':
      return {
        id,
        type,
        title: 'เช็กลิสต์มาตรฐาน (SOP)',
        style: { colSpan: 12, padding: 'md', radius: 'lg' },
        items: [
          { id: generateId('chk'), label: 'ตรวจสอบ Keyword หลักและโครงสร้าง H1/H2', done: false },
          { id: generateId('chk'), label: 'ตรวจคำผิดภาษาไทยและลิงก์ภายใน', done: false },
          { id: generateId('chk'), label: 'ตั้งเวลาเผยแพร่และส่งรายงานลูกค้า', done: false },
        ],
      };
    case 'accordion':
      return {
        id,
        type,
        title: 'คำถามที่พบบ่อย / คู่มือย่อ',
        style: { colSpan: 12, padding: 'md', radius: 'lg' },
        items: [
          {
            id: generateId('acc'),
            label: 'ขั้นตอนการส่งตรวจบทความก่อนลงเว็บจริง',
            content: '1. ใส่เนื้อหาในระบบตรวจ SEO/AEO\n2. เช็กคะแนนให้ได้ 80+ ขึ้นไป\n3. เปลี่ยนสถานะเป็นรอตรวจทาน',
          },
          {
            id: generateId('acc'),
            label: 'หากเว็บไซต์ลูกค้าเข้าไม่ได้ต้องทำอย่างไร?',
            content: 'เช็กสถานะในหน้าดูแลเว็บไซต์ ตรวจสอบวันหมดอายุ Domain/Host และแจ้งทีมดูแลเซิร์ฟเวอร์ทันที',
          },
        ],
      };
    case 'embed':
      return {
        id,
        type,
        title: 'วิดีโอ / แดชบอร์ดฝังในหน้า',
        url: '',
        style: { colSpan: 12, padding: 'md', radius: 'lg' },
      };
    case 'html':
      return {
        id,
        type,
        title: '',
        content: `<div style="padding:16px;border-radius:12px;background:#F6F2FD;border:1px solid #DCD4F0;display:flex;align-items:center;justify-content:space-between;gap:12px;">
  <div>
    <strong style="color:#402D7F;font-size:15px;">Custom HTML / JS ทำงานได้จริง!</strong>
    <p id="msg" style="margin:4px 0 0;font-size:13px;color:#5E5A72;">ลองแก้โค้ดทางแถบซ้าย หรือวาง Embed / Widget ของคุณได้เลย</p>
  </div>
  <button onclick="document.getElementById('msg').textContent='คลิกทำงานแล้วเมื่อ ' + new Date().toLocaleTimeString('th-TH')" style="padding:8px 14px;border:none;border-radius:8px;background:#402D7F;color:#fff;font-weight:600;cursor:pointer;">
    ทดสอบคลิก
  </button>
</div>`,
        style: { colSpan: 12, padding: 'sm', radius: 'lg' },
      };
  }
}

interface PageTemplate {
  id: string;
  name: string;
  desc: string;
  buildBlocks: () => CustomPageBlock[];
}

export const PAGE_TEMPLATES: PageTemplate[] = [
  {
    id: 'sop',
    name: 'คู่มือการทำงาน (Team SOP)',
    desc: 'ประกาศ + เช็กลิสต์ขั้นตอน + คำถามพับได้ FAQ',
    buildBlocks: () => [
      {
        ...createDefaultBlock('banner'),
        title: 'คู่มือมาตรฐานการทำงานทีม FastClick',
        content: 'อัปเดตล่าสุดเพื่อใช้เป็นแนวทางเดียวกันทั้งทีม สามารถติ๊กเช็กลิสต์ขณะทำงานได้ทันที',
        tone: 'purple',
      },
      { ...createDefaultBlock('checklist'), style: { colSpan: 6, padding: 'md', radius: 'lg' } },
      { ...createDefaultBlock('accordion'), style: { colSpan: 6, padding: 'md', radius: 'lg' } },
    ],
  },
  {
    id: 'hub',
    name: 'ศูนย์รวมลิงก์ & KPI ทีม',
    desc: 'การ์ดตัวเลข KPI + รวมลิงก์เครื่องมือ + ปุ่ม CTA',
    buildBlocks: () => [
      { ...createDefaultBlock('stats') },
      { ...createDefaultBlock('links') },
      { ...createDefaultBlock('button'), title: 'เปิดโฟลเดอร์กลาง Google Drive', style: { colSpan: 12, align: 'center', padding: 'md', radius: 'lg' } },
    ],
  },
  {
    id: 'onboarding',
    name: 'หน้าต้อนรับพนักงานใหม่',
    desc: 'หัวข้อต้อนรับ + ข้อความ 2 คอลัมน์ + เช็กลิสต์วันแรก',
    buildBlocks: () => [
      {
        ...createDefaultBlock('heading'),
        title: 'ยินดีต้อนรับสู่ครอบครัว FastClick! 🎉',
        content: 'รวมทุกอย่างที่ต้องรู้ในสัปดาห์แรกของการเริ่มงาน',
        style: { colSpan: 12, align: 'center', fontSize: 'xl', bgColor: '#F5F0FE', padding: 'lg', radius: 'xl' },
      },
      {
        ...createDefaultBlock('text'),
        title: 'เวลาทำงาน & การสื่อสาร',
        content: 'เข้างาน 09:30 – 18:30 น.\nช่องทางหลัก: LINE กลุ่มทีม และ Fastflow OS',
        style: { colSpan: 6, padding: 'md', radius: 'lg' },
      },
      {
        ...createDefaultBlock('text'),
        title: 'บุคคลที่ติดต่อได้ทันที',
        content: 'ติดปัญหาเรื่องรหัสผ่าน เว็บลูกค้า หรือเบิกอุปกรณ์ ทัก Admin ทีมได้เลยครับ',
        style: { colSpan: 6, padding: 'md', radius: 'lg' },
      },
      {
        ...createDefaultBlock('checklist'),
        title: 'เช็กลิสต์วันแรกของพนักงานใหม่',
        items: [
          { id: generateId('chk'), label: 'เข้าใช้งานอีเมลบริษัทและ Fastflow OS', done: false },
          { id: generateId('chk'), label: 'อ่านคู่มือ SEO/AEO และระบบส่งงาน', done: false },
          { id: generateId('chk'), label: 'ทดสอบเข้า Google Search Console ของแบรนด์ที่ดูแล', done: false },
        ],
      },
    ],
  },
];

export const PageBuilderEditor: React.FC = () => {
  const { pageId } = useParams<{ pageId: string }>();
  const { db, updateSettings, pushToast } = useAgency();
  const navigate = useNavigate();

  const siteCtrl = db.settings.siteControl ?? {};
  const customPages = siteCtrl.customPages ?? [];
  const page = customPages.find((p) => p.id === pageId) ?? null;

  const [leftTab, setLeftTab] = useState<'widgets' | 'inspector' | 'navigator' | 'page'>('widgets');
  const [inspectorTab, setInspectorTab] = useState<'content' | 'style' | 'layout'>('content');
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [showTemplates, setShowTemplates] = useState(false);

  // Drag & Drop state (supports dragging new widget from left OR reordering existing block)
  const [dragPayload, setDragPayload] = useState<
    { kind: 'new'; widgetType: CustomPageBlockType } | { kind: 'move'; blockId: string } | null
  >(null);
  const [dragOverBlockId, setDragOverBlockId] = useState<string | null>(null);

  // Undo / Redo history for current page blocks
  const [past, setPast] = useState<CustomPageBlock[][]>([]);
  const [future, setFuture] = useState<CustomPageBlock[][]>([]);

  const selectedBlock = useMemo(
    () => page?.blocks.find((b) => b.id === selectedBlockId) ?? null,
    [page, selectedBlockId]
  );

  if (!page) {
    return (
      <div className="min-h-screen bg-[#F5F2FB] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-[#E4DFF2] p-8 max-w-md w-full text-center space-y-3 shadow-sm">
          <h2 className="text-[17px] font-bold text-[#28243A]">ไม่พบหน้าเพจที่ต้องการแก้ไข</h2>
          <p className="text-[13px] text-[#5E5A72]">หน้านี้อาจถูกลบไปแล้ว ลองกลับไปเลือกหน้าจาก Site Builder ครับ</p>
          <Button onClick={() => navigate('/settings?tab=builder')}>กลับไปที่ Site Builder</Button>
        </div>
      </div>
    );
  }

  const commitPagePatch = (patch: Partial<CustomSitePage>, recordHistory = false) => {
    if (recordHistory && patch.blocks) {
      setPast((prev) => [...prev.slice(-24), page.blocks]);
      setFuture([]);
    }
    const nextPages = customPages.map((p) =>
      p.id === page.id
        ? { ...p, ...patch, updatedAt: new Date().toISOString().slice(0, 10) }
        : p
    );
    updateSettings({
      siteControl: {
        ...siteCtrl,
        customPages: nextPages,
      },
    });
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const prevBlocks = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [page.blocks, ...f]);
    commitPagePatch({ blocks: prevBlocks }, false);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const nextBlocks = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, page.blocks]);
    commitPagePatch({ blocks: nextBlocks }, false);
  };

  const selectBlock = (blockId: string) => {
    setSelectedBlockId(blockId);
    setLeftTab('inspector');
  };

  const insertWidget = (type: CustomPageBlockType, atIndex?: number) => {
    const newBlock = createDefaultBlock(type);
    const next = [...page.blocks];
    if (typeof atIndex === 'number' && atIndex >= 0 && atIndex <= next.length) {
      next.splice(atIndex, 0, newBlock);
    } else {
      next.push(newBlock);
    }
    commitPagePatch({ blocks: next }, true);
    setSelectedBlockId(newBlock.id);
    setLeftTab('inspector');
    setInspectorTab('content');
  };

  const updateBlock = (blockId: string, patch: Partial<CustomPageBlock>) => {
    commitPagePatch({
      blocks: page.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    });
  };

  const updateBlockStyle = (blockId: string, stylePatch: Partial<CustomPageBlockStyle>) => {
    commitPagePatch({
      blocks: page.blocks.map((b) =>
        b.id === blockId ? { ...b, style: { ...(b.style ?? {}), ...stylePatch } } : b
      ),
    });
  };

  const duplicateBlock = (blockId: string) => {
    const idx = page.blocks.findIndex((b) => b.id === blockId);
    if (idx < 0) return;
    const original = page.blocks[idx];
    const cloned: CustomPageBlock = {
      ...original,
      id: generateId('blk'),
      style: original.style ? { ...original.style } : undefined,
      items: original.items?.map((it) => ({ ...it, id: generateId('it') })),
    };
    const next = [...page.blocks];
    next.splice(idx + 1, 0, cloned);
    commitPagePatch({ blocks: next }, true);
    setSelectedBlockId(cloned.id);
    setLeftTab('inspector');
  };

  const moveBlock = (blockId: string, dir: -1 | 1) => {
    const idx = page.blocks.findIndex((b) => b.id === blockId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= page.blocks.length) return;
    const next = [...page.blocks];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    commitPagePatch({ blocks: next }, true);
  };

  const reorderBlockTo = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const fromIdx = page.blocks.findIndex((b) => b.id === fromId);
    const toIdx = page.blocks.findIndex((b) => b.id === toId);
    if (fromIdx < 0 || toIdx < 0) return;
    const next = [...page.blocks];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    commitPagePatch({ blocks: next }, true);
  };

  const deleteBlock = (blockId: string) => {
    commitPagePatch({ blocks: page.blocks.filter((b) => b.id !== blockId) }, true);
    if (selectedBlockId === blockId) {
      setSelectedBlockId(null);
      setLeftTab('widgets');
    }
  };

  const handleImageUpload = (blockId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === 'string') {
        updateBlock(blockId, { imageUrl: result });
        pushToast('อัปโหลดรูปภาพเข้า Block แล้ว');
      }
    };
    reader.readAsDataURL(file);
  };

  const applyTemplate = (tpl: PageTemplate) => {
    const nextBlocks = tpl.buildBlocks();
    commitPagePatch({ blocks: [...page.blocks, ...nextBlocks] }, true);
    setShowTemplates(false);
    pushToast(`เพิ่มเทมเพลต "${tpl.name}" ลงในหน้าแล้ว`);
  };

  const getWidgetLabel = (type: CustomPageBlockType) =>
    WIDGET_CATALOG.find((w) => w.type === type)?.label ?? type;

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#EDE9F7] select-none">
      {/* ====================================================================
          TOP ELEMENTOR PRO TOOLBAR
         ==================================================================== */}
      <header className="h-13 shrink-0 bg-[#24194A] text-white px-3 flex items-center justify-between gap-3 border-b border-white/10 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/settings?tab=builder')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[12px] font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> กลับ
          </button>
          <div className="h-5 w-px bg-white/15 hidden sm:block" />
          <div className="min-w-0 hidden sm:block">
            <p className="text-[13px] font-bold truncate leading-tight">{page.title}</p>
            <p className="text-[10.5px] text-white/65 font-mono truncate">/p/{page.slug}</p>
          </div>
        </div>

        {/* Center: Responsive Viewport + Undo/Redo */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg bg-white/10 p-0.5">
            {[
              { id: 'desktop' as const, icon: Monitor, title: 'มุมมองคอมพิวเตอร์' },
              { id: 'tablet' as const, icon: Tablet, title: 'มุมมองแท็บเล็ต' },
              { id: 'mobile' as const, icon: Smartphone, title: 'มุมมองมือถือ' },
            ].map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  title={v.title}
                  onClick={() => setViewport(v.id)}
                  className={cn(
                    'p-1.5 rounded-md transition-colors cursor-pointer',
                    viewport === v.id ? 'bg-[#7A5AF8] text-white' : 'text-white/70 hover:text-white'
                  )}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center rounded-lg bg-white/10 p-0.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={past.length === 0}
              title="ย้อนกลับ (Undo)"
              className="p-1.5 rounded-md text-white/80 hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={future.length === 0}
              title="ทำซ้ำ (Redo)"
              className="p-1.5 rounded-md text-white/80 hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Templates + View Live */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowTemplates(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-[12px] font-semibold cursor-pointer transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#D8B4FE]" />
            <span className="hidden md:inline">เทมเพลตสำเร็จรูป</span>
          </button>

          <span className="hidden lg:inline-flex items-center gap-1 text-[11px] text-[#86EFAC] bg-[#39B982]/20 px-2.5 py-1 rounded-full font-semibold">
            <Check className="w-3 h-3" /> บันทึกอัตโนมัติ
          </span>

          <button
            type="button"
            onClick={() => navigate(`/p/${page.slug}`)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#7A5AF8] hover:bg-[#6941C6] text-white text-[12px] font-bold cursor-pointer shadow-sm transition-colors"
          >
            ดูหน้าจริง <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* ====================================================================
          MAIN SPLIT WORKSPACE (LEFT ELEMENTOR PANEL + RIGHT LIVE CANVAS)
         ==================================================================== */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT PANEL: ELEMENTOR SIDEBAR (330px) */}
        <aside className="w-[330px] shrink-0 bg-white border-r border-[#DCD4F0] flex flex-col min-h-0 shadow-sm z-10">
          {/* Panel Mode Tabs */}
          <div className="grid grid-cols-4 border-b border-[#ECE9F3] bg-[#FAF8FE] shrink-0">
            {[
              { id: 'widgets' as const, label: 'Widgets', icon: LayoutGrid },
              { id: 'inspector' as const, label: 'แก้ไข', icon: Sliders },
              { id: 'navigator' as const, label: 'ชั้นงาน', icon: Layers },
              { id: 'page' as const, label: 'หน้าเพจ', icon: Settings },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeftTab(t.id)}
                  className={cn(
                    'py-2.5 flex flex-col items-center gap-0.5 text-[11px] font-bold border-b-2 transition-colors cursor-pointer',
                    leftTab === t.id
                      ? 'border-[#402D7F] text-[#402D7F] bg-white'
                      : 'border-transparent text-[#706C84] hover:text-[#28243A]'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Panel Body */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-4 select-text">
            {/* TAB 1: WIDGETS PALETTE (Drag or Click) */}
            {leftTab === 'widgets' && (
              <>
                <p className="text-[11.5px] text-[#5E5A72] bg-[#FAF8FE] border border-[#ECE9F3] rounded-lg px-2.5 py-2">
                  💡 <strong>ลากไปวาง</strong> บนพื้นที่หน้าเว็บทางขวา หรือ <strong>คลิก</strong> เพื่อเพิ่มลงท้ายหน้าทันที
                </p>

                {(['basic', 'pro'] as const).map((cat) => (
                  <div key={cat} className="space-y-2">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#706C84]">
                      {cat === 'basic' ? 'องค์ประกอบพื้นฐาน (Basic)' : 'เครื่องมือเอเจนซี่ (Pro)'}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {WIDGET_CATALOG.filter((w) => w.category === cat).map((w) => {
                        const Icon = w.icon;
                        return (
                          <div
                            key={w.type}
                            draggable
                            onDragStart={(e) => {
                              setDragPayload({ kind: 'new', widgetType: w.type });
                              e.dataTransfer.effectAllowed = 'copy';
                            }}
                            onDragEnd={() => {
                              setDragPayload(null);
                              setDragOverBlockId(null);
                            }}
                            onClick={() => insertWidget(w.type)}
                            className="p-3 rounded-[12px] border border-[#E6E0F5] bg-white hover:border-[#402D7F] hover:bg-[#FAF8FE] hover:shadow-xs flex flex-col items-center justify-center gap-1.5 text-center cursor-grab active:cursor-grabbing transition-all"
                          >
                            <div className="w-8 h-8 rounded-lg bg-[#F2EDFC] text-[#402D7F] flex items-center justify-center">
                              <Icon className="w-4 h-4" />
                            </div>
                            <span className="text-[12px] font-semibold text-[#28243A]">{w.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </>
            )}

            {/* TAB 2: ELEMENTOR INSPECTOR (Content / Style / Layout) */}
            {leftTab === 'inspector' && (
              <>
                {!selectedBlock ? (
                  <div className="py-12 text-center space-y-2 text-[#706C84]">
                    <Sliders className="w-7 h-7 mx-auto text-[#C7B7F5]" />
                    <p className="text-[13px] font-bold text-[#28243A]">ยังไม่ได้เลือก Widget</p>
                    <p className="text-[12px]">คลิกที่กล่องใดก็ได้บนหน้าเว็บทางขวา เพื่อปรับแต่งเนื้อหา สี และคอลัมน์</p>
                    <Button size="sm" variant="outline" onClick={() => setLeftTab('widgets')}>
                      + เลือกเพิ่ม Widget
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#ECE9F3]">
                      <div>
                        <p className="text-[11px] text-[#706C84] font-semibold">กำลังแก้ไข Widget</p>
                        <p className="text-[14px] font-bold text-[#402D7F]">
                          {getWidgetLabel(selectedBlock.type)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => duplicateBlock(selectedBlock.id)}
                          title="ทำซ้ำ"
                          className="p-1.5 rounded-lg border border-[#ECE9F3] text-[#5E5A72] hover:text-[#402D7F] hover:bg-[#FAF8FE] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBlock(selectedBlock.id)}
                          title="ลบ"
                          className="p-1.5 rounded-lg border border-[#ECE9F3] text-[#5E5A72] hover:text-[#C94B5F] hover:bg-[#FFF5F7] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* 3 Elementor Sub-tabs: Content | Style | Layout */}
                    <div className="grid grid-cols-3 rounded-lg bg-[#F2EDFC] p-0.5 text-[11.5px] font-bold">
                      {[
                        { id: 'content' as const, label: 'เนื้อหา' },
                        { id: 'style' as const, label: 'สไตล์' },
                        { id: 'layout' as const, label: 'เลย์เอาต์' },
                      ].map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setInspectorTab(st.id)}
                          className={cn(
                            'py-1.5 rounded-md transition-all cursor-pointer',
                            inspectorTab === st.id
                              ? 'bg-[#402D7F] text-white shadow-xs'
                              : 'text-[#5E5A72] hover:text-[#28243A]'
                          )}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    {/* INSPECTOR: CONTENT */}
                    {inspectorTab === 'content' && (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-[11.5px] font-semibold text-[#5E5A72]">
                            {selectedBlock.type === 'button'
                              ? 'ข้อความบนปุ่ม'
                              : selectedBlock.type === 'divider'
                              ? 'ข้อความคั่นกลาง (ไม่บังคับ)'
                              : 'หัวข้อ'}
                          </label>
                          <Input
                            value={selectedBlock.title ?? ''}
                            onChange={(e) => updateBlock(selectedBlock.id, { title: e.target.value })}
                            placeholder="พิมพ์หัวข้อ..."
                            className="h-8.5 text-[12.5px]"
                          />
                        </div>

                        {(selectedBlock.type === 'heading' ||
                          selectedBlock.type === 'text' ||
                          selectedBlock.type === 'banner' ||
                          selectedBlock.type === 'image') && (
                          <div className="space-y-1">
                            <label className="text-[11.5px] font-semibold text-[#5E5A72]">
                              {selectedBlock.type === 'image' ? 'คำอธิบายใต้ภาพ' : 'เนื้อหาข้อความ'}
                            </label>
                            <textarea
                              value={selectedBlock.content ?? ''}
                              onChange={(e) => updateBlock(selectedBlock.id, { content: e.target.value })}
                              rows={selectedBlock.type === 'text' ? 5 : 3}
                              placeholder="พิมพ์รายละเอียด..."
                              className="w-full rounded-[10px] border border-[#E4DFF2] bg-[#FAF8FE] p-2.5 text-[12.5px] text-[#28243A] focus:outline-none focus:border-[#402D7F]"
                            />
                          </div>
                        )}

                        {selectedBlock.type === 'image' && (
                          <div className="space-y-2">
                            <label className="text-[11.5px] font-semibold text-[#5E5A72]">รูปภาพ</label>
                            <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#F2EDFC] border border-[#DCD4F0] text-[12px] font-semibold text-[#402D7F] hover:bg-[#E7DFFC] cursor-pointer">
                              <Upload className="w-3.5 h-3.5" /> อัปโหลดรูปจากเครื่อง
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleImageUpload(selectedBlock.id, f);
                                }}
                              />
                            </label>
                            <Input
                              value={selectedBlock.imageUrl ?? ''}
                              onChange={(e) => updateBlock(selectedBlock.id, { imageUrl: e.target.value })}
                              placeholder="หรือวางลิงก์รูป https://..."
                              className="h-8 text-[11.5px] font-mono"
                            />
                          </div>
                        )}

                        {(selectedBlock.type === 'button' || selectedBlock.type === 'embed') && (
                          <div className="space-y-1">
                            <label className="text-[11.5px] font-semibold text-[#5E5A72]">
                              {selectedBlock.type === 'button'
                                ? 'ลิงก์ปลายทาง (URL)'
                                : 'ลิงก์ YouTube / Google Sheets / Figma'}
                            </label>
                            <Input
                              value={selectedBlock.url ?? ''}
                              onChange={(e) => updateBlock(selectedBlock.id, { url: e.target.value })}
                              placeholder="https://..."
                              className="h-8.5 text-[12px] font-mono"
                            />
                          </div>
                        )}

                        {selectedBlock.type === 'html' && (
                          <div className="space-y-2.5">
                            <div className="space-y-1">
                              <label className="text-[11.5px] font-semibold text-[#5E5A72]">
                                โค้ด HTML / CSS / JavaScript
                              </label>
                              <textarea
                                value={selectedBlock.content ?? ''}
                                onChange={(e) => updateBlock(selectedBlock.id, { content: e.target.value })}
                                rows={12}
                                spellCheck={false}
                                placeholder="<div>วางโค้ด HTML, <style> และ <script> ที่นี่...</div>"
                                className="w-full rounded-[10px] border border-[#3B2E66] bg-[#1D1730] p-2.5 text-[11.5px] font-mono text-[#EAE4FF] leading-relaxed focus:outline-none focus:border-[#7A5AF8]"
                              />
                              <p className="text-[10.5px] text-[#706C84]">
                                ✅ รองรับ HTML + <code>&lt;style&gt;</code> + <code>&lt;script&gt;</code> ทำงานได้จริง (รันแยกใน Sandbox ปลอดภัย)
                              </p>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11.5px] font-semibold text-[#5E5A72]">
                                ความสูงกล่อง (px — เว้นว่างเพื่อปรับอัตโนมัติ)
                              </label>
                              <Input
                                type="number"
                                min={60}
                                max={2400}
                                value={selectedBlock.style?.height ?? ''}
                                onChange={(e) => {
                                  const v = e.target.value.trim();
                                  updateBlockStyle(selectedBlock.id, {
                                    height: v ? Number(v) : undefined,
                                  });
                                }}
                                placeholder="อัตโนมัติ (Auto)"
                                className="h-8 text-[12px] font-mono"
                              />
                            </div>
                          </div>
                        )}

                        {selectedBlock.type === 'button' && (
                          <div className="space-y-1">
                            <label className="text-[11.5px] font-semibold text-[#5E5A72]">รูปแบบปุ่ม</label>
                            <Select
                              value={selectedBlock.buttonStyle ?? 'primary'}
                              onChange={(e) =>
                                updateBlock(selectedBlock.id, {
                                  buttonStyle: e.target.value as 'primary' | 'secondary' | 'outline',
                                })
                              }
                              className="h-8.5 text-[12.5px]"
                            >
                              <option value="primary">ปุ่มทึบสีหลัก (Primary)</option>
                              <option value="secondary">ปุ่มสีพาสเทล (Secondary)</option>
                              <option value="outline">ปุ่มขอบเส้น (Outline)</option>
                            </Select>
                          </div>
                        )}

                        {selectedBlock.type === 'banner' && (
                          <div className="space-y-1">
                            <label className="text-[11.5px] font-semibold text-[#5E5A72]">โทนสีประกาศ</label>
                            <div className="grid grid-cols-4 gap-1.5">
                              {(['purple', 'success', 'warning', 'danger'] as const).map((tone) => (
                                <button
                                  key={tone}
                                  type="button"
                                  onClick={() => updateBlock(selectedBlock.id, { tone })}
                                  className={cn(
                                    'py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer',
                                    selectedBlock.tone === tone
                                      ? 'bg-[#402D7F] text-white border-[#402D7F]'
                                      : 'bg-white text-[#5E5A72] border-[#E4DFF2]'
                                  )}
                                >
                                  {tone === 'purple' ? 'ม่วง' : tone === 'success' ? 'เขียว' : tone === 'warning' ? 'เหลือง' : 'แดง'}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Items editor for links, checklist, stats, accordion */}
                        {(selectedBlock.type === 'links' ||
                          selectedBlock.type === 'checklist' ||
                          selectedBlock.type === 'stats' ||
                          selectedBlock.type === 'accordion') && (
                          <div className="space-y-2 pt-1">
                            <label className="text-[11.5px] font-semibold text-[#5E5A72]">
                              รายการภายใน ({(selectedBlock.items ?? []).length})
                            </label>
                            <div className="space-y-2">
                              {(selectedBlock.items ?? []).map((it) => (
                                <div
                                  key={it.id}
                                  className="p-2.5 rounded-[10px] border border-[#ECE9F3] bg-[#FAF8FE] space-y-1.5"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <Input
                                      value={it.label}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, {
                                          items: (selectedBlock.items ?? []).map((x) =>
                                            x.id === it.id ? { ...x, label: e.target.value } : x
                                          ),
                                        })
                                      }
                                      placeholder="หัวข้อ / ชื่อรายการ..."
                                      className="h-7.5 text-[12px] bg-white flex-1"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlock(selectedBlock.id, {
                                          items: (selectedBlock.items ?? []).filter((x) => x.id !== it.id),
                                        })
                                      }
                                      className="p-1 text-[#8B86A0] hover:text-[#C94B5F] cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  {selectedBlock.type === 'links' && (
                                    <Input
                                      value={it.url ?? ''}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, {
                                          items: (selectedBlock.items ?? []).map((x) =>
                                            x.id === it.id ? { ...x, url: e.target.value } : x
                                          ),
                                        })
                                      }
                                      placeholder="https://..."
                                      className="h-7.5 text-[11.5px] font-mono bg-white"
                                    />
                                  )}

                                  {selectedBlock.type === 'stats' && (
                                    <div className="grid grid-cols-2 gap-1.5">
                                      <Input
                                        value={it.value ?? ''}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, {
                                            items: (selectedBlock.items ?? []).map((x) =>
                                              x.id === it.id ? { ...x, value: e.target.value } : x
                                            ),
                                          })
                                        }
                                        placeholder="ตัวเลข เช่น 98%"
                                        className="h-7.5 text-[12px] font-bold bg-white"
                                      />
                                      <Input
                                        value={it.content ?? ''}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, {
                                            items: (selectedBlock.items ?? []).map((x) =>
                                              x.id === it.id ? { ...x, content: e.target.value } : x
                                            ),
                                          })
                                        }
                                        placeholder="คำอธิบายสั้น"
                                        className="h-7.5 text-[11.5px] bg-white"
                                      />
                                    </div>
                                  )}

                                  {selectedBlock.type === 'accordion' && (
                                    <textarea
                                      value={it.content ?? ''}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, {
                                          items: (selectedBlock.items ?? []).map((x) =>
                                            x.id === it.id ? { ...x, content: e.target.value } : x
                                          ),
                                        })
                                      }
                                      rows={2}
                                      placeholder="คำตอบ / รายละเอียด..."
                                      className="w-full rounded-lg border border-[#E4DFF2] bg-white p-2 text-[11.5px] focus:outline-none focus:border-[#402D7F]"
                                    />
                                  )}
                                </div>
                              ))}
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              className="w-full justify-center"
                              onClick={() =>
                                updateBlock(selectedBlock.id, {
                                  items: [
                                    ...(selectedBlock.items ?? []),
                                    {
                                      id: generateId('it'),
                                      label:
                                        selectedBlock.type === 'stats'
                                          ? 'ตัวชี้วัดใหม่'
                                          : selectedBlock.type === 'accordion'
                                          ? 'หัวข้อคำถามใหม่'
                                          : 'รายการใหม่',
                                      url: selectedBlock.type === 'links' ? 'https://' : undefined,
                                      value: selectedBlock.type === 'stats' ? '0' : undefined,
                                      content: selectedBlock.type === 'accordion' ? 'รายละเอียด...' : undefined,
                                      done: false,
                                    },
                                  ],
                                })
                              }
                            >
                              <Plus className="w-3.5 h-3.5" /> เพิ่มรายการ
                            </Button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* INSPECTOR: STYLE */}
                    {inspectorTab === 'style' && (
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <label className="text-[11.5px] font-semibold text-[#5E5A72]">การจัดวางข้อความ</label>
                          <div className="grid grid-cols-3 gap-1.5">
                            {[
                              { id: 'left' as const, icon: AlignLeft, label: 'ชิดซ้าย' },
                              { id: 'center' as const, icon: AlignCenter, label: 'กึ่งกลาง' },
                              { id: 'right' as const, icon: AlignRight, label: 'ชิดขวา' },
                            ].map((a) => {
                              const Icon = a.icon;
                              const active = (selectedBlock.style?.align ?? 'left') === a.id;
                              return (
                                <button
                                  key={a.id}
                                  type="button"
                                  onClick={() => updateBlockStyle(selectedBlock.id, { align: a.id })}
                                  className={cn(
                                    'py-1.5 rounded-lg border flex items-center justify-center gap-1 text-[11.5px] font-semibold cursor-pointer',
                                    active
                                      ? 'bg-[#402D7F] text-white border-[#402D7F]'
                                      : 'bg-white text-[#5E5A72] border-[#E4DFF2]'
                                  )}
                                >
                                  <Icon className="w-3.5 h-3.5" /> {a.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11.5px] font-semibold text-[#5E5A72]">ขนาดตัวอักษร</label>
                          <div className="grid grid-cols-4 gap-1.5">
                            {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                              <button
                                key={sz}
                                type="button"
                                onClick={() => updateBlockStyle(selectedBlock.id, { fontSize: sz })}
                                className={cn(
                                  'py-1.5 rounded-lg border text-[11.5px] font-bold uppercase cursor-pointer',
                                  (selectedBlock.style?.fontSize ?? 'md') === sz
                                    ? 'bg-[#402D7F] text-white border-[#402D7F]'
                                    : 'bg-white text-[#5E5A72] border-[#E4DFF2]'
                                )}
                              >
                                {sz}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11.5px] font-semibold text-[#5E5A72]">สีพื้นหลังกล่อง</label>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {BG_PRESETS.map((c) => (
                              <button
                                key={c.label}
                                type="button"
                                onClick={() => updateBlockStyle(selectedBlock.id, { bgColor: c.value })}
                                title={c.label}
                                className={cn(
                                  'w-7 h-7 rounded-lg border text-[10px] font-bold flex items-center justify-center cursor-pointer',
                                  (selectedBlock.style?.bgColor ?? '') === c.value
                                    ? 'ring-2 ring-[#402D7F] ring-offset-1 border-[#402D7F]'
                                    : 'border-[#DCD4F0]'
                                )}
                                style={{ backgroundColor: c.value || '#FAF8FE' }}
                              >
                                {!c.value && '×'}
                              </button>
                            ))}
                            <input
                              type="color"
                              value={selectedBlock.style?.bgColor || '#FFFFFF'}
                              onChange={(e) => updateBlockStyle(selectedBlock.id, { bgColor: e.target.value })}
                              title="เลือกสีเอง"
                              className="w-7 h-7 rounded cursor-pointer border border-[#DCD4F0]"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11.5px] font-semibold text-[#5E5A72]">สีตัวอักษร</label>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {TEXT_PRESETS.map((c) => (
                              <button
                                key={c.label}
                                type="button"
                                onClick={() => updateBlockStyle(selectedBlock.id, { textColor: c.value })}
                                title={c.label}
                                className={cn(
                                  'w-7 h-7 rounded-lg border text-[10px] font-bold flex items-center justify-center cursor-pointer',
                                  (selectedBlock.style?.textColor ?? '') === c.value
                                    ? 'ring-2 ring-[#402D7F] ring-offset-1 border-[#402D7F]'
                                    : 'border-[#DCD4F0]'
                                )}
                                style={{ backgroundColor: c.value || '#FAF8FE' }}
                              >
                                {!c.value && '×'}
                              </button>
                            ))}
                            <input
                              type="color"
                              value={selectedBlock.style?.textColor || '#28243A'}
                              onChange={(e) => updateBlockStyle(selectedBlock.id, { textColor: e.target.value })}
                              title="เลือกสีตัวอักษรเอง"
                              className="w-7 h-7 rounded cursor-pointer border border-[#DCD4F0]"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11.5px] font-semibold text-[#5E5A72]">ความโค้งมุม (Border Radius)</label>
                          <div className="grid grid-cols-4 gap-1.5">
                            {[
                              { id: 'none' as const, label: 'เหลี่ยม' },
                              { id: 'md' as const, label: 'โค้งน้อย' },
                              { id: 'lg' as const, label: 'มาตรฐาน' },
                              { id: 'xl' as const, label: 'โค้งมน' },
                            ].map((r) => (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() => updateBlockStyle(selectedBlock.id, { radius: r.id })}
                                className={cn(
                                  'py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer',
                                  (selectedBlock.style?.radius ?? 'lg') === r.id
                                    ? 'bg-[#402D7F] text-white border-[#402D7F]'
                                    : 'bg-white text-[#5E5A72] border-[#E4DFF2]'
                                )}
                              >
                                {r.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* INSPECTOR: LAYOUT (12-Col Grid Width & Padding) */}
                    {inspectorTab === 'layout' && (
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <label className="text-[11.5px] font-semibold text-[#5E5A72]">
                            ความกว้างคอลัมน์ (วางคู่กันได้เหมือน Elementor)
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              { span: 12 as const, label: 'เต็มหน้า (100%)', sub: '1 คอลัมน์' },
                              { span: 6 as const, label: 'ครึ่งหน้า (50%)', sub: 'วางคู่ 2 คอลัมน์' },
                              { span: 4 as const, label: '1 ใน 3 (33%)', sub: 'วางเรียง 3 คอลัมน์' },
                              { span: 8 as const, label: '2 ใน 3 (66%)', sub: 'คอลัมน์หลักกว้าง' },
                            ].map((opt) => {
                              const active = (selectedBlock.style?.colSpan ?? 12) === opt.span;
                              return (
                                <button
                                  key={opt.span}
                                  type="button"
                                  onClick={() => updateBlockStyle(selectedBlock.id, { colSpan: opt.span })}
                                  className={cn(
                                    'p-2.5 rounded-[10px] border text-left transition-all cursor-pointer',
                                    active
                                      ? 'bg-[#F2EDFC] border-[#402D7F] text-[#312166]'
                                      : 'bg-white border-[#E4DFF2] hover:border-[#402D7F]/50'
                                  )}
                                >
                                  <p className="text-[12px] font-bold">{opt.label}</p>
                                  <p className="text-[10.5px] text-[#706C84]">{opt.sub}</p>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11.5px] font-semibold text-[#5E5A72]">ระยะห่างภายใน (Padding)</label>
                          <div className="grid grid-cols-3 gap-1.5">
                            {[
                              { id: 'sm' as const, label: 'กระชับ' },
                              { id: 'md' as const, label: 'มาตรฐาน' },
                              { id: 'lg' as const, label: 'โปร่งกว้าง' },
                            ].map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => updateBlockStyle(selectedBlock.id, { padding: p.id })}
                                className={cn(
                                  'py-1.5 rounded-lg border text-[11.5px] font-semibold cursor-pointer',
                                  (selectedBlock.style?.padding ?? 'md') === p.id
                                    ? 'bg-[#402D7F] text-white border-[#402D7F]'
                                    : 'bg-white text-[#5E5A72] border-[#E4DFF2]'
                                )}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* TAB 3: NAVIGATOR (Layers Tree) */}
            {leftTab === 'navigator' && (
              <div className="space-y-2">
                <p className="text-[11.5px] font-bold text-[#5E5A72]">
                  โครงสร้างหน้าเพจ ({page.blocks.length} Widgets)
                </p>
                {page.blocks.length === 0 ? (
                  <p className="text-[12px] text-[#706C84] py-6 text-center">ยังไม่มี Widget ในหน้านี้</p>
                ) : (
                  page.blocks.map((blk, i) => (
                    <div
                      key={blk.id}
                      onClick={() => selectBlock(blk.id)}
                      className={cn(
                        'p-2.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-all',
                        selectedBlockId === blk.id
                          ? 'bg-[#F2EDFC] border-[#402D7F] text-[#312166]'
                          : 'bg-white border-[#ECE9F3] hover:bg-[#FAF8FE]'
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-[12px] font-bold truncate">
                          {i + 1}. {getWidgetLabel(blk.type)}
                        </p>
                        <p className="text-[11px] text-[#706C84] truncate">{blk.title || '(ไม่มีหัวข้อ)'}</p>
                      </div>
                      <span className="text-[10px] font-mono bg-[#F2EDFC] text-[#402D7F] px-1.5 py-0.5 rounded shrink-0">
                        {blk.style?.colSpan ?? 12}/12
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: PAGE SETTINGS */}
            {leftTab === 'page' && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[11.5px] font-semibold text-[#5E5A72]">ชื่อหน้าเพจ</label>
                  <Input
                    value={page.title}
                    onChange={(e) => commitPagePatch({ title: e.target.value })}
                    className="h-9 font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-semibold text-[#5E5A72]">คำอธิบายใต้หัวข้อหน้า</label>
                  <Input
                    value={page.subtitle ?? ''}
                    onChange={(e) => commitPagePatch({ subtitle: e.target.value })}
                    className="h-9 text-[12.5px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-semibold text-[#5E5A72]">URL Slug</label>
                  <Input
                    value={page.slug}
                    onChange={(e) =>
                      commitPagePatch({
                        slug: e.target.value
                          .toLowerCase()
                          .replace(/\s+/g, '-')
                          .replace(/[^a-z0-9ก-๙-]/g, ''),
                      })
                    }
                    className="h-9 font-mono text-[12px]"
                  />
                </div>
                <label className="flex items-center gap-2 p-3 rounded-lg bg-[#FAF8FE] border border-[#ECE9F3] cursor-pointer text-[12.5px] font-semibold text-[#28243A]">
                  <input
                    type="checkbox"
                    checked={page.showInSidebar}
                    onChange={(e) => commitPagePatch({ showInSidebar: e.target.checked })}
                    className="w-4 h-4 accent-[#402D7F]"
                  />
                  <span>แสดงหน้านี้ในแถบเมนูซ้ายอัตโนมัติ</span>
                </label>
              </div>
            )}
          </div>
        </aside>

        {/* ====================================================================
            RIGHT LIVE WYSIWYG CANVAS (ELEMENTOR PRO STYLE)
           ==================================================================== */}
        <main
          className="flex-1 overflow-y-auto p-5 md:p-8 flex justify-center items-start bg-ambient-mesh"
          onClick={() => setSelectedBlockId(null)}
        >
          <div
            className={cn(
              'w-full transition-all duration-300 bg-white/85 backdrop-blur-sm rounded-[20px] border border-[#DCD4F0] shadow-lg p-5 md:p-7 min-h-[78vh]',
              viewport === 'desktop' && 'max-w-5xl',
              viewport === 'tablet' && 'max-w-[768px]',
              viewport === 'mobile' && 'max-w-[390px]'
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Live Page Header Preview */}
            <div className="pb-4 mb-5 border-b border-[#ECE9F3]">
              <h1 className="text-[22px] font-extrabold text-[#28243A] tracking-tight">{page.title}</h1>
              {page.subtitle && <p className="text-[13px] text-[#5E5A72] mt-0.5">{page.subtitle}</p>}
            </div>

            {/* 12-Column Live Grid Canvas */}
            <div className="grid grid-cols-12 gap-4">
              {page.blocks.map((blk, idx) => {
                const isSelected = selectedBlockId === blk.id;
                const isDragOver = dragOverBlockId === blk.id;

                return (
                  <div
                    key={blk.id}
                    draggable
                    onDragStart={(e) => {
                      setDragPayload({ kind: 'move', blockId: blk.id });
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverBlockId(blk.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverBlockId === blk.id) setDragOverBlockId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (dragPayload?.kind === 'new') {
                        insertWidget(dragPayload.widgetType, idx);
                      } else if (dragPayload?.kind === 'move') {
                        reorderBlockTo(dragPayload.blockId, blk.id);
                      }
                      setDragPayload(null);
                      setDragOverBlockId(null);
                    }}
                    onDragEnd={() => {
                      setDragPayload(null);
                      setDragOverBlockId(null);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectBlock(blk.id);
                    }}
                    className={cn(
                      getColSpanClass(blk.style?.colSpan),
                      'group relative rounded-[16px] transition-all cursor-pointer',
                      isSelected
                        ? 'ring-2 ring-[#402D7F] ring-offset-2'
                        : 'hover:ring-2 hover:ring-[#7A5AF8]/60 hover:ring-offset-1',
                      isDragOver && 'ring-2 ring-dashed ring-[#7A5AF8] bg-[#F2EDFC]/40'
                    )}
                  >
                    {/* Floating Elementor Top-Center Action Bar */}
                    <div
                      className={cn(
                        'absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#402D7F] text-white text-[10.5px] font-bold shadow-md transition-opacity',
                        isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      )}
                    >
                      <span className="inline-flex items-center gap-1 pr-1.5 border-r border-white/25 cursor-grab">
                        <GripVertical className="w-3 h-3" /> {getWidgetLabel(blk.type)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveBlock(blk.id, -1);
                        }}
                        disabled={idx === 0}
                        title="เลื่อนขึ้น"
                        className="p-0.5 hover:bg-white/20 rounded disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveBlock(blk.id, 1);
                        }}
                        disabled={idx === page.blocks.length - 1}
                        title="เลื่อนลง"
                        className="p-0.5 hover:bg-white/20 rounded disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateBlock(blk.id);
                        }}
                        title="ทำซ้ำ"
                        className="p-0.5 hover:bg-white/20 rounded cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteBlock(blk.id);
                        }}
                        title="ลบ"
                        className="p-0.5 hover:bg-[#E11D48] rounded cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Live Rendered Widget */}
                    <PageBlockRenderer block={blk} interactive={false} />
                  </div>
                );
              })}

              {/* Drop Zone at Bottom of Canvas */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverBlockId('__BOTTOM__');
                }}
                onDragLeave={() => {
                  if (dragOverBlockId === '__BOTTOM__') setDragOverBlockId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragPayload?.kind === 'new') {
                    insertWidget(dragPayload.widgetType);
                  } else if (dragPayload?.kind === 'move' && page.blocks.length > 0) {
                    reorderBlockTo(dragPayload.blockId, page.blocks[page.blocks.length - 1].id);
                  }
                  setDragPayload(null);
                  setDragOverBlockId(null);
                }}
                className={cn(
                  'col-span-12 rounded-[16px] border-2 border-dashed p-6 text-center transition-all flex flex-col items-center justify-center gap-2',
                  dragOverBlockId === '__BOTTOM__'
                    ? 'border-[#402D7F] bg-[#F2EDFC] text-[#312166]'
                    : 'border-[#D8CEF0] bg-[#FAF8FE]/60 text-[#706C84]'
                )}
              >
                <p className="text-[12.5px] font-semibold">
                  ลาก Widget จากแถบซ้ายมาวางที่นี่ หรือกดปุ่มด้านล่าง
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setLeftTab('widgets')}
                  >
                    <Plus className="w-3.5 h-3.5" /> เลือก Widget
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowTemplates(true)}
                  >
                    <Sparkles className="w-3.5 h-3.5" /> แทรกเทมเพลตสำเร็จรูป
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ====================================================================
          TEMPLATES LIBRARY MODAL
         ==================================================================== */}
      {showTemplates && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowTemplates(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E4DFF2] max-w-2xl w-full p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#ECE9F3]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#402D7F]" />
                <h3 className="text-[16px] font-bold text-[#28243A]">คลังเทมเพลตสำเร็จรูป (Elementor Templates)</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplates(false)}
                className="p-1.5 rounded-lg hover:bg-[#F2EDFC] text-[#5E5A72] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PAGE_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="p-4 rounded-[14px] border border-[#E4DFF2] bg-[#FAF8FE] hover:border-[#402D7F] flex flex-col justify-between gap-3 transition-all"
                >
                  <div>
                    <p className="text-[13.5px] font-bold text-[#312166]">{tpl.name}</p>
                    <p className="text-[11.5px] text-[#5E5A72] mt-1 leading-relaxed">{tpl.desc}</p>
                  </div>
                  <Button size="sm" onClick={() => applyTemplate(tpl)} className="w-full justify-center">
                    <Plus className="w-3.5 h-3.5" /> แทรกเทมเพลตนี้
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
