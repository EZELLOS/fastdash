import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Menu as MenuIcon,
  LayoutTemplate,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  RotateCcw,
  Upload,
  Eye,
  EyeOff,
  Heading,
  AlignLeft,
  Megaphone,
  Link2,
  CheckSquare,
  Sliders,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import { DEFAULT_MENU_ITEMS_FOR_BUILDER } from '@/components/layout/AppLayout';
import { Badge, Button, Card, FieldLabel, Input, Select } from '@/components/ui';
import { cn, generateId } from '@/lib/utils';
import type {
  CustomPageBlock,
  CustomPageBlockType,
  CustomSitePage,
  SiteControlConfig,
  SiteMenuGroupKey,
} from '@/types/agency';

interface SiteBuilderPanelProps {
  initialPageId?: string | null;
}

const GROUP_LABELS: Record<SiteMenuGroupKey, string> = {
  main: 'พื้นที่ทำงานหลัก',
  web_content: 'พื้นที่จัดการเว็บไซต์และคอนเทนต์',
  admin: 'บริหารจัดการและอัตโนมัติ',
  beta: 'Beta Test (ทดลองใช้งาน)',
};

export const SiteBuilderPanel: React.FC<SiteBuilderPanelProps> = ({ initialPageId }) => {
  const { db, updateSettings, pushToast } = useAgency();
  const navigate = useNavigate();

  const siteCtrl: SiteControlConfig = db.settings.siteControl ?? {};
  const customPages = siteCtrl.customPages ?? [];
  const menuOverrides = siteCtrl.menuOverrides ?? {};

  const [subTab, setSubTab] = useState<'general' | 'menus' | 'pages'>(
    initialPageId ? 'pages' : 'general'
  );
  const [selectedPageId, setSelectedPageId] = useState<string>(
    initialPageId || customPages[0]?.id || ''
  );

  // New Custom Page form
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');

  useEffect(() => {
    if (initialPageId) {
      setSubTab('pages');
      setSelectedPageId(initialPageId);
    }
  }, [initialPageId]);

  const patchSiteControl = (patch: Partial<SiteControlConfig>) => {
    updateSettings({
      siteControl: {
        ...siteCtrl,
        ...patch,
      },
    });
  };

  // --- Logo Upload ---
  const handleLogoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === 'string') {
        patchSiteControl({ customLogoUrl: result });
        pushToast('อัปเดตโลโก้เว็บแล้ว', 'แสดงบนแถบเมนูซ้ายทันที');
      }
    };
    reader.readAsDataURL(file);
  };

  // --- Menu Builder Actions ---
  const updateMenuItem = (
    to: string,
    patch: { label?: string; hidden?: boolean; group?: SiteMenuGroupKey }
  ) => {
    const cur = menuOverrides[to] ?? {};
    patchSiteControl({
      menuOverrides: {
        ...menuOverrides,
        [to]: { ...cur, ...patch },
      },
    });
  };

  const resetAllMenus = () => {
    patchSiteControl({ menuOverrides: {} });
    pushToast('รีเซ็ตเมนูทั้งหมดกลับเป็นค่าเริ่มต้นแล้ว', undefined, 'info');
  };

  // --- Elementor-style Custom Page Builder Actions ---
  const activePage = customPages.find((p) => p.id === selectedPageId) ?? customPages[0] ?? null;

  const handleCreatePage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPageTitle.trim()) return;
    const rawSlug = (newPageSlug.trim() || newPageTitle.trim())
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9ก-๙-]/g, '')
      .replace(/-{2,}/g, '-') || `page-${Date.now().toString(36)}`;

    const page: CustomSitePage = {
      id: generateId('pg'),
      slug: rawSlug,
      title: newPageTitle.trim(),
      subtitle: 'หน้าเพจที่สร้างเองจาก Page Builder',
      showInSidebar: true,
      blocks: [
        {
          id: generateId('blk'),
          type: 'banner',
          title: `ยินดีต้อนรับสู่หน้า ${newPageTitle.trim()}`,
          content: 'คุณสามารถเพิ่มหัวข้อ ข้อความ ลิงก์ด่วน หรือเช็กลิสต์ SOP ได้จากปุ่มด้านล่างครับ',
          tone: 'purple',
        },
      ],
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    patchSiteControl({ customPages: [...customPages, page] });
    setSelectedPageId(page.id);
    setNewPageTitle('');
    setNewPageSlug('');
    pushToast('สร้างหน้าใหม่แล้ว', `เปิดดูได้ที่ /p/${page.slug}`);
  };

  const updateActivePage = (patch: Partial<CustomSitePage>) => {
    if (!activePage) return;
    const nextPages = customPages.map((p) =>
      p.id === activePage.id
        ? { ...p, ...patch, updatedAt: new Date().toISOString().slice(0, 10) }
        : p
    );
    patchSiteControl({ customPages: nextPages });
  };

  const deleteCustomPage = (pageId: string) => {
    if (!window.confirm('ยืนยันลบหน้านี้?')) return;
    const next = customPages.filter((p) => p.id !== pageId);
    patchSiteControl({ customPages: next });
    if (selectedPageId === pageId) setSelectedPageId(next[0]?.id ?? '');
    pushToast('ลบหน้าเพจแล้ว', undefined, 'info');
  };

  const addBlock = (type: CustomPageBlockType) => {
    if (!activePage) return;
    const newBlock: CustomPageBlock = {
      id: generateId('blk'),
      type,
      title:
        type === 'heading'
          ? 'หัวข้อใหม่'
          : type === 'text'
          ? 'รายละเอียด'
          : type === 'banner'
          ? 'ประกาศสำคัญ'
          : type === 'links'
          ? 'รวมลิงก์เครื่องมือด่วน'
          : 'เช็กลิสต์ SOP',
      content: type === 'text' || type === 'banner' ? 'พิมพ์ข้อความที่นี่...' : '',
      tone: 'purple',
      items:
        type === 'links'
          ? [{ id: generateId('lnk'), label: 'Google Search Console', url: 'https://search.google.com/search-console' }]
          : type === 'checklist'
          ? [{ id: generateId('chk'), label: 'ขั้นตอนที่ 1: ตรวจสอบข้อมูล', done: false }]
          : undefined,
    };
    updateActivePage({ blocks: [...activePage.blocks, newBlock] });
  };

  const updateBlock = (blockId: string, patch: Partial<CustomPageBlock>) => {
    if (!activePage) return;
    updateActivePage({
      blocks: activePage.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    });
  };

  const moveBlock = (blockId: string, dir: -1 | 1) => {
    if (!activePage) return;
    const idx = activePage.blocks.findIndex((b) => b.id === blockId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= activePage.blocks.length) return;
    const next = [...activePage.blocks];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    updateActivePage({ blocks: next });
  };

  const deleteBlock = (blockId: string) => {
    if (!activePage) return;
    updateActivePage({ blocks: activePage.blocks.filter((b) => b.id !== blockId) });
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation bar (WordPress + Elementor Style) */}
      <Card className="p-3 bg-gradient-to-r from-[#FAF8FE] via-white to-[#F4EFFC] border-[#E7DFFC] flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center rounded-[11px] bg-[#F2EDFC] p-1 gap-1">
          {[
            { id: 'general', label: 'ตั้งค่าเว็บ & Login', icon: Sliders },
            { id: 'menus', label: 'จัดการเมนู (WP Menus)', icon: MenuIcon },
            { id: 'pages', label: 'สร้างหน้าเว็บ (Page Builder)', icon: LayoutTemplate },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as 'general' | 'menus' | 'pages')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-semibold transition-all cursor-pointer',
                  subTab === t.id
                    ? 'bg-[#402D7F] text-white shadow-xs'
                    : 'text-[#5E5A72] hover:text-[#28243A]'
                )}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
        <span className="text-[11.5px] text-[#5E5A72]">
          ✨ ปรับแต่งแล้วมีผลทันทีและซิงก์ทุกเครื่องผ่าน Supabase (ไม่ต้องแก้โค้ด)
        </span>
      </Card>

      {/* ====================================================================
          SUB-TAB 1: GENERAL SITE CONTROL & LOGIN SWITCH
         ==================================================================== */}
      {subTab === 'general' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Live Login Switch */}
          <Card className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#F2EDFC] text-[#402D7F] flex items-center justify-center shrink-0">
                  <Lock className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-[#28243A]">เปิด / ปิดหน้า Login ก่อนเข้าเว็บ</h3>
                  <p className="text-[12px] text-[#5E5A72] mt-0.5">
                    ควบคุมเองได้ทันทีไม่ต้องแก้โค้ด (ลิงก์ลูกค้า <code>/portal/:clientId</code> ยังเปิดได้ปกติเสมอ)
                  </p>
                </div>
              </div>
              <Badge tone={siteCtrl.requireLogin ? 'success' : 'warning'}>
                {siteCtrl.requireLogin ? 'เปิด Login อยู่' : 'ปิดชั่วคราว'}
              </Badge>
            </div>

            <div className="p-3.5 rounded-[12px] bg-[#FAF8FE] border border-[#ECE9F3] flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold text-[#28243A]">บังคับล็อกอินด้วยบัญชี Supabase Auth</p>
                <p className="text-[11.5px] text-[#706C84]">
                  {siteCtrl.requireLogin
                    ? 'คนนอกไม่สามารถเปิดดูข้อมูลภายในได้ ต้องใช้อีเมล/รหัสผ่านทีม'
                    : 'เปิดให้ทุกคนเข้าดูและเทสหน้าเว็บได้โดยไม่ต้องล็อกอิน'}
                </p>
              </div>
              <Button
                size="sm"
                variant={siteCtrl.requireLogin ? 'outline' : 'primary'}
                onClick={() => {
                  const next = !siteCtrl.requireLogin;
                  patchSiteControl({ requireLogin: next });
                  pushToast(
                    next ? 'เปิดระบบ Login จริงแล้ว 🔒' : 'ปิดหน้า Login ชั่วคราวแล้ว',
                    next ? 'ผู้ใช้ที่ยังไม่ได้ล็อกอินจะต้องเข้าสู่ระบบก่อน' : 'เปิดให้เข้าดูหน้าเว็บได้อิสระ'
                  );
                }}
              >
                {siteCtrl.requireLogin ? 'ปิดหน้า Login' : 'เปิดหน้า Login จริง'}
              </Button>
            </div>

            <div className="pt-2 border-t border-[#F1EEF7] space-y-2">
              <FieldLabel label="รอบแจ้งเตือนอัปเดตปลั๊กอิน WordPress (วัน)">
                <Select
                  value={String(siteCtrl.wpUpdateCycleDays ?? 30)}
                  onChange={(e) => {
                    patchSiteControl({ wpUpdateCycleDays: Number(e.target.value) || 30 });
                    pushToast('อัปเดตรอบแจ้งเตือนปลั๊กอิน WP แล้ว');
                  }}
                >
                  <option value="14">ทุก 14 วัน (2 สัปดาห์)</option>
                  <option value="30">ทุก 30 วัน (รายเดือน — แนะนำ)</option>
                  <option value="60">ทุก 60 วัน (2 เดือนครั้ง)</option>
                </Select>
              </FieldLabel>
            </div>
          </Card>

          {/* Brand Logo & Identity */}
          <Card className="p-5 space-y-4">
            <h3 className="text-[15px] font-bold text-[#28243A]">โลโก้และชื่อระบบบนแถบเมนูซ้าย</h3>
            <div className="flex items-center gap-4 p-3.5 rounded-[12px] bg-[#FAF8FE] border border-[#ECE9F3]">
              {siteCtrl.customLogoUrl ? (
                <img
                  src={siteCtrl.customLogoUrl}
                  alt="Site Logo"
                  className="w-12 h-12 rounded-xl object-cover border border-[#ECE9F3] bg-white shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-gradient-primary text-white font-bold flex items-center justify-center shrink-0">
                  FF
                </div>
              )}
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E4DFF2] text-[12px] font-semibold text-[#402D7F] hover:bg-[#F2EDFC] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> อัปโหลดโลโก้บริษัท
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleLogoUpload(f);
                      }}
                    />
                  </label>
                  {siteCtrl.customLogoUrl && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        patchSiteControl({ customLogoUrl: undefined });
                        pushToast('กลับไปใช้โลโก้ Fastflow เดิมแล้ว', undefined, 'info');
                      }}
                    >
                      ใช้โลโก้เดิม
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-[#706C84]">แนะนำรูปสี่เหลี่ยมจัตุรัสขนาดเล็ก (&lt; 100 KB)</p>
              </div>
            </div>

            <FieldLabel label="ชื่อที่แสดงข้างโลโก้ (พิมพ์ Fastflow เพื่อใช้โลโก้เดิม)">
              <Input
                value={db.settings.companyName}
                onChange={(e) => updateSettings({ companyName: e.target.value })}
                placeholder="Fastflow หรือ FastClick OS"
              />
            </FieldLabel>
          </Card>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 2: WORDPRESS-STYLE MENU MANAGER
         ==================================================================== */}
      {subTab === 'menus' && (
        <Card className="overflow-hidden">
          <div className="p-4 bg-[#FAF8FE] border-b border-[#ECE9F3] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[14.5px] font-bold text-[#28243A]">จัดการเมนูแถบซ้าย (เหมือน WordPress Menus)</h3>
              <p className="text-[12px] text-[#5E5A72]">
                เปลี่ยนชื่อเมนู, ซ่อนเมนูที่ยังไม่ใช้, หรือย้ายเมนูเข้า–ออกจาก Beta Test ได้ทันที
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={resetAllMenus}>
              <RotateCcw className="w-3.5 h-3.5" /> รีเซ็ตเมนูทั้งหมด
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F6F2FD] text-[#312166] border-b border-[#E5DFF5] text-[11.5px]">
                  <th className="px-4 py-2.5 font-semibold w-24 text-center">แสดงผล</th>
                  <th className="px-3 py-2.5 font-semibold">ชื่อเมนูที่แสดง</th>
                  <th className="px-3 py-2.5 font-semibold w-64">หมวดหมู่ใน Sidebar</th>
                  <th className="px-4 py-2.5 font-semibold text-right w-36">เส้นทาง (URL)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EEF7] bg-white">
                {DEFAULT_MENU_ITEMS_FOR_BUILDER.map((item) => {
                  const ov = menuOverrides[item.to] ?? {};
                  const isHidden = Boolean(ov.hidden) && item.to !== '/settings';
                  const currentLabel = ov.label ?? item.defaultLabel;
                  const currentGroup: SiteMenuGroupKey = ov.group ?? item.defaultGroup;
                  const isProtected = item.to === '/settings';

                  return (
                    <tr key={item.to} className={cn('hover:bg-[#FAF8FE]', isHidden && 'opacity-55')}>
                      <td className="px-4 py-2 text-center">
                        <button
                          type="button"
                          disabled={isProtected}
                          onClick={() => updateMenuItem(item.to, { hidden: !isHidden })}
                          title={isProtected ? 'ไม่สามารถซ่อนหน้าตั้งค่าได้' : isHidden ? 'กดเพื่อแสดงเมนู' : 'กดเพื่อซ่อนเมนู'}
                          className={cn(
                            'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                            isHidden
                              ? 'bg-[#F3F0FA] text-[#706C84]'
                              : 'bg-[#39B982]/14 text-[#238E60]'
                          )}
                        >
                          {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          {isHidden ? 'ซ่อน' : 'แสดง'}
                        </button>
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={currentLabel}
                          onChange={(e) => updateMenuItem(item.to, { label: e.target.value })}
                          className="h-8 text-[12.5px]"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Select
                          value={currentGroup}
                          onChange={(e) =>
                            updateMenuItem(item.to, { group: e.target.value as SiteMenuGroupKey })
                          }
                          className="h-8 text-[12px]"
                        >
                          {(Object.keys(GROUP_LABELS) as SiteMenuGroupKey[]).map((k) => (
                            <option key={k} value={k}>
                              {GROUP_LABELS[k]}
                            </option>
                          ))}
                        </Select>
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-[11.5px] text-[#706C84]">
                        {item.to}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ====================================================================
          SUB-TAB 3: ELEMENTOR-STYLE CUSTOM PAGE BUILDER
         ==================================================================== */}
      {subTab === 'pages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Panel: Page List + Create New Page */}
          <Card className="lg:col-span-4 p-4 space-y-4">
            <h3 className="text-[14.5px] font-bold text-[#28243A] flex items-center gap-1.5">
              <LayoutTemplate className="w-4 h-4 text-[#402D7F]" /> หน้าเพจที่สร้างเอง ({customPages.length})
            </h3>

            <form onSubmit={handleCreatePage} className="space-y-2 p-3 rounded-[12px] bg-[#FAF8FE] border border-[#ECE9F3]">
              <Input
                value={newPageTitle}
                onChange={(e) => setNewPageTitle(e.target.value)}
                required
                placeholder="ชื่อหน้าใหม่ เช่น คู่มือ SOP ทีม"
                className="h-8 text-[12.5px] bg-white"
              />
              <Input
                value={newPageSlug}
                onChange={(e) => setNewPageSlug(e.target.value)}
                placeholder="URL Slug (ไม่บังคับ) เช่น team-sop"
                className="h-8 text-[12px] font-mono bg-white"
              />
              <Button type="submit" size="sm" className="w-full justify-center">
                <Plus className="w-3.5 h-3.5" /> สร้างหน้าใหม่
              </Button>
            </form>

            <div className="space-y-1.5">
              {customPages.length === 0 ? (
                <p className="text-[12px] text-[#706C84] text-center py-4">
                  ยังไม่มีหน้าเพจที่สร้างเอง — พิมพ์ชื่อหน้าด้านบนเพื่อเริ่มสร้างแบบ Elementor ได้เลยครับ
                </p>
              ) : (
                customPages.map((pg) => (
                  <div
                    key={pg.id}
                    onClick={() => setSelectedPageId(pg.id)}
                    className={cn(
                      'p-2.5 rounded-[11px] border flex items-center justify-between gap-2 cursor-pointer transition-all',
                      activePage?.id === pg.id
                        ? 'bg-[#F2EDFC] border-[#402D7F] text-[#312166]'
                        : 'bg-white border-[#ECE9F3] hover:border-[#402D7F]/40'
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold truncate">{pg.title}</p>
                      <p className="text-[11px] text-[#706C84] font-mono truncate">/p/{pg.slug}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCustomPage(pg.id);
                      }}
                      className="p-1 rounded text-[#8B86A0] hover:text-[#C94B5F] cursor-pointer"
                      title="ลบหน้านี้"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Right Panel: Elementor-style Visual Block Editor */}
          <Card className="lg:col-span-8 p-5 space-y-4">
            {!activePage ? (
              <div className="py-12 text-center space-y-2 text-[#706C84]">
                <LayoutTemplate className="w-8 h-8 mx-auto text-[#C7B7F5]" />
                <p className="text-[13.5px] font-semibold text-[#28243A]">เลือกหรือสร้างหน้าใหม่ทางด้านซ้าย</p>
                <p className="text-[12px]">คุณสามารถวาง Block หัวข้อ, ข้อความ, ประกาศ, ลิงก์ด่วน และเช็กลิสต์ SOP ได้เหมือน Elementor</p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ECE9F3]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
                    <Input
                      value={activePage.title}
                      onChange={(e) => updateActivePage({ title: e.target.value })}
                      placeholder="ชื่อหน้า..."
                      className="h-9 font-bold"
                    />
                    <Input
                      value={activePage.subtitle ?? ''}
                      onChange={(e) => updateActivePage({ subtitle: e.target.value })}
                      placeholder="คำอธิบายสั้นๆ ใต้หัวข้อหน้า..."
                      className="h-9 text-[12.5px]"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[12px] text-[#28243A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={activePage.showInSidebar}
                        onChange={(e) => updateActivePage({ showInSidebar: e.target.checked })}
                        className="accent-[#402D7F]"
                      />
                      <span>แสดงในเมนูซ้าย</span>
                    </label>
                    <Button size="sm" variant="secondary" onClick={() => navigate(`/p/${activePage.slug}`)}>
                      ดูหน้าจริง <ExternalLink className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Elementor Widget Palette */}
                <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-[12px] bg-[#FAF8FE] border border-[#E7DFFC]">
                  <span className="text-[11.5px] font-bold text-[#402D7F] mr-1">+ เพิ่ม Block:</span>
                  {[
                    { type: 'heading' as const, label: 'หัวข้อ', icon: Heading },
                    { type: 'text' as const, label: 'ข้อความ', icon: AlignLeft },
                    { type: 'banner' as const, label: 'กล่องประกาศ', icon: Megaphone },
                    { type: 'links' as const, label: 'การ์ดลิงก์ด่วน', icon: Link2 },
                    { type: 'checklist' as const, label: 'เช็กลิสต์ SOP', icon: CheckSquare },
                  ].map((w) => {
                    const Icon = w.icon;
                    return (
                      <button
                        key={w.type}
                        type="button"
                        onClick={() => addBlock(w.type)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E4DFF2] text-[12px] font-semibold text-[#312166] hover:border-[#402D7F] hover:bg-[#F2EDFC] cursor-pointer transition-colors"
                      >
                        <Icon className="w-3.5 h-3.5 text-[#402D7F]" /> {w.label}
                      </button>
                    );
                  })}
                </div>

                {/* Blocks Canvas */}
                <div className="space-y-3">
                  {activePage.blocks.map((blk, idx) => (
                    <div
                      key={blk.id}
                      className="p-3.5 rounded-[12px] border border-[#E4DFF2] bg-white space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F5F2FA]">
                        <Badge tone="purple">
                          {blk.type === 'heading'
                            ? 'หัวข้อ'
                            : blk.type === 'text'
                            ? 'กล่องข้อความ'
                            : blk.type === 'banner'
                            ? 'กล่องประกาศ'
                            : blk.type === 'links'
                            ? 'การ์ดลิงก์ด่วน'
                            : 'เช็กลิสต์ SOP'}
                        </Badge>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveBlock(blk.id, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded hover:bg-[#F2EDFC] disabled:opacity-30 cursor-pointer"
                            title="เลื่อนขึ้น"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveBlock(blk.id, 1)}
                            disabled={idx === activePage.blocks.length - 1}
                            className="p-1 rounded hover:bg-[#F2EDFC] disabled:opacity-30 cursor-pointer"
                            title="เลื่อนลง"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteBlock(blk.id)}
                            className="p-1 rounded text-[#8B86A0] hover:text-[#C94B5F] cursor-pointer"
                            title="ลบ Block"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <Input
                        value={blk.title ?? ''}
                        onChange={(e) => updateBlock(blk.id, { title: e.target.value })}
                        placeholder="หัวข้อของ Block..."
                        className="h-8 text-[12.5px] font-semibold"
                      />

                      {(blk.type === 'heading' || blk.type === 'text' || blk.type === 'banner') && (
                        <textarea
                          value={blk.content ?? ''}
                          onChange={(e) => updateBlock(blk.id, { content: e.target.value })}
                          rows={blk.type === 'heading' ? 1 : 3}
                          placeholder="เนื้อหาข้อความ..."
                          className="w-full rounded-[10px] border border-[#E4DFF2] bg-[#FAF8FE] p-2.5 text-[12.5px] text-[#28243A] focus:outline-none focus:border-[#402D7F]"
                        />
                      )}

                      {blk.type === 'banner' && (
                        <div className="flex items-center gap-1.5 text-[11.5px]">
                          <span className="text-[#5E5A72]">สีกล่อง:</span>
                          {(['purple', 'success', 'warning', 'danger'] as const).map((tone) => (
                            <button
                              key={tone}
                              type="button"
                              onClick={() => updateBlock(blk.id, { tone })}
                              className={cn(
                                'px-2.5 py-0.5 rounded-full border text-[11px] font-semibold cursor-pointer',
                                blk.tone === tone ? 'bg-[#402D7F] text-white border-[#402D7F]' : 'bg-white text-[#5E5A72] border-[#E4DFF2]'
                              )}
                            >
                              {tone === 'purple' ? 'ม่วง' : tone === 'success' ? 'เขียว' : tone === 'warning' ? 'เหลือง' : 'แดง'}
                            </button>
                          ))}
                        </div>
                      )}

                      {(blk.type === 'links' || blk.type === 'checklist') && (
                        <div className="space-y-1.5">
                          {(blk.items ?? []).map((it) => (
                            <div key={it.id} className="flex items-center gap-2">
                              <Input
                                value={it.label}
                                onChange={(e) =>
                                  updateBlock(blk.id, {
                                    items: (blk.items ?? []).map((x) =>
                                      x.id === it.id ? { ...x, label: e.target.value } : x
                                    ),
                                  })
                                }
                                placeholder={blk.type === 'links' ? 'ชื่อปุ่มลิงก์...' : 'รายการเช็กลิสต์...'}
                                className="h-8 text-[12px] flex-1"
                              />
                              {blk.type === 'links' && (
                                <Input
                                  value={it.url ?? ''}
                                  onChange={(e) =>
                                    updateBlock(blk.id, {
                                      items: (blk.items ?? []).map((x) =>
                                        x.id === it.id ? { ...x, url: e.target.value } : x
                                      ),
                                    })
                                  }
                                  placeholder="https://..."
                                  className="h-8 text-[12px] flex-1 font-mono"
                                />
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(blk.id, {
                                    items: (blk.items ?? []).filter((x) => x.id !== it.id),
                                  })
                                }
                                className="p-1 text-[#8B86A0] hover:text-[#C94B5F] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              updateBlock(blk.id, {
                                items: [
                                  ...(blk.items ?? []),
                                  {
                                    id: generateId('it'),
                                    label: blk.type === 'links' ? 'ลิงก์ใหม่' : 'รายการใหม่',
                                    url: blk.type === 'links' ? 'https://' : undefined,
                                    done: false,
                                  },
                                ],
                              })
                            }
                          >
                            <Plus className="w-3 h-3" /> เพิ่มรายการ
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
