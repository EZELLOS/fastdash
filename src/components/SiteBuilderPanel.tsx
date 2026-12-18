import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Menu as MenuIcon,
  LayoutTemplate,
  Plus,
  Trash2,
  ExternalLink,
  RotateCcw,
  Upload,
  Eye,
  EyeOff,
  Sliders,
  Sparkles,
  Copy,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import { DEFAULT_MENU_ITEMS_FOR_BUILDER } from '@/components/layout/AppLayout';
import { PAGE_TEMPLATES, createDefaultBlock } from '@/pages/PageBuilderEditor';
import { Badge, Button, Card, FieldLabel, Input, Select } from '@/components/ui';
import { cn, generateId } from '@/lib/utils';
import type {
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
    initialPageId ? 'pages' : 'pages'
  );

  // New Custom Page form
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');

  useEffect(() => {
    if (initialPageId) {
      navigate(`/builder/${initialPageId}`, { replace: true });
    }
  }, [initialPageId, navigate]);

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

  // --- WordPress Pages + Launch Full-Screen Elementor Editor ---
  const makeUniqueSlug = (raw: string) => {
    const base =
      raw
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9ก-๙-]/g, '')
        .replace(/-{2,}/g, '-') || `page-${Date.now().toString(36)}`;
    let slug = base;
    let n = 2;
    while (customPages.some((p) => p.slug === slug)) {
      slug = `${base}-${n++}`;
    }
    return slug;
  };

  const handleCreatePage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPageTitle.trim()) return;
    const page: CustomSitePage = {
      id: generateId('pg'),
      slug: makeUniqueSlug(newPageSlug.trim() || newPageTitle.trim()),
      title: newPageTitle.trim(),
      subtitle: 'หน้าเพจที่สร้างจาก Page Builder',
      showInSidebar: true,
      blocks: [
        {
          ...createDefaultBlock('banner'),
          title: `ยินดีต้อนรับสู่หน้า ${newPageTitle.trim()}`,
          content: 'ลาก Widget จากแถบซ้ายมาวาง หรือคลิกที่กล่องนี้เพื่อแก้ไขสีและเนื้อหาได้ทันทีครับ',
        },
      ],
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    patchSiteControl({ customPages: [...customPages, page] });
    setNewPageTitle('');
    setNewPageSlug('');
    pushToast('สร้างหน้าใหม่แล้ว', 'กำลังเปิดตัวแก้ไข Elementor...');
    navigate(`/builder/${page.id}`);
  };

  const createFromTemplate = (tplId: string) => {
    const tpl = PAGE_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    const page: CustomSitePage = {
      id: generateId('pg'),
      slug: makeUniqueSlug(tpl.id),
      title: tpl.name,
      subtitle: tpl.desc,
      showInSidebar: true,
      blocks: tpl.buildBlocks(),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    patchSiteControl({ customPages: [...customPages, page] });
    pushToast(`สร้างหน้า "${tpl.name}" แล้ว`, 'เปิดโหมดแก้ไข Elementor ทันที');
    navigate(`/builder/${page.id}`);
  };

  const toggleSidebarVisibility = (pageId: string) => {
    patchSiteControl({
      customPages: customPages.map((p) =>
        p.id === pageId ? { ...p, showInSidebar: !p.showInSidebar } : p
      ),
    });
  };

  const duplicatePage = (pg: CustomSitePage) => {
    const copy: CustomSitePage = {
      ...pg,
      id: generateId('pg'),
      title: `${pg.title} (สำเนา)`,
      slug: makeUniqueSlug(`${pg.slug}-copy`),
      blocks: pg.blocks.map((b) => ({
        ...b,
        id: generateId('blk'),
        style: b.style ? { ...b.style } : undefined,
        items: b.items?.map((it) => ({ ...it, id: generateId('it') })),
      })),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    patchSiteControl({ customPages: [...customPages, copy] });
    pushToast('ทำสำเนาหน้าเพจแล้ว');
  };

  const deleteCustomPage = (pageId: string) => {
    if (!window.confirm('ยืนยันลบหน้านี้?')) return;
    patchSiteControl({ customPages: customPages.filter((p) => p.id !== pageId) });
    pushToast('ลบหน้าเพจแล้ว', undefined, 'info');
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation bar (WordPress + Elementor Style) */}
      <Card className="p-3 bg-gradient-to-r from-[#FAF8FE] via-white to-[#F4EFFC] border-[#E7DFFC] flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center rounded-[11px] bg-[#F2EDFC] p-1 gap-1">
          {[
            { id: 'pages', label: 'หน้าเพจ (Elementor Pro)', icon: LayoutTemplate },
            { id: 'menus', label: 'จัดการเมนู (WP Menus)', icon: MenuIcon },
            { id: 'general', label: 'ตั้งค่าเว็บ & Login', icon: Sliders },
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
          SUB-TAB 1: WORDPRESS PAGES + LAUNCH FULL-SCREEN ELEMENTOR PRO
         ==================================================================== */}
      {subTab === 'pages' && (
        <div className="space-y-5">
          {/* Quick Create + Starter Templates */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="lg:col-span-5 p-5 space-y-3 bg-gradient-to-br from-white to-[#FAF8FE]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#402D7F] text-white flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-[14.5px] font-bold text-[#28243A]">สร้างหน้าใหม่ด้วย Elementor</h3>
                  <p className="text-[11.5px] text-[#5E5A72]">ลากวาง Widget, แบ่งคอลัมน์, ปรับสีแบบเห็นหน้าจริงทันที</p>
                </div>
              </div>
              <form onSubmit={handleCreatePage} className="space-y-2.5 pt-1">
                <Input
                  value={newPageTitle}
                  onChange={(e) => setNewPageTitle(e.target.value)}
                  required
                  placeholder="ชื่อหน้าใหม่ เช่น คู่มือ SOP ทีม SEO"
                  className="h-9 text-[13px] bg-white"
                />
                <Input
                  value={newPageSlug}
                  onChange={(e) => setNewPageSlug(e.target.value)}
                  placeholder="URL Slug (ไม่บังคับ) เช่น seo-sop"
                  className="h-8.5 text-[12px] font-mono bg-white"
                />
                <Button type="submit" className="w-full justify-center">
                  <Plus className="w-4 h-4" /> สร้างหน้า &amp; เปิดตัวแก้ไข Elementor
                </Button>
              </form>
            </Card>

            <Card className="lg:col-span-7 p-5 space-y-3">
              <h3 className="text-[14px] font-bold text-[#28243A]">หรือสร้างไวใน 1 คลิกจากเทมเพลตสำเร็จรูป</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {PAGE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => createFromTemplate(tpl.id)}
                    className="p-3.5 rounded-[12px] border border-[#E4DFF2] bg-[#FAF8FE] hover:border-[#402D7F] hover:bg-[#F2EDFC]/70 text-left flex flex-col justify-between gap-2 transition-all cursor-pointer"
                  >
                    <div>
                      <p className="text-[12.5px] font-bold text-[#312166]">{tpl.name}</p>
                      <p className="text-[11px] text-[#5E5A72] mt-1 leading-relaxed">{tpl.desc}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#402D7F]">
                      <Sparkles className="w-3 h-3" /> ใช้เทมเพลตนี้
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          </div>

          {/* WordPress-style All Pages Table */}
          <Card className="overflow-hidden">
            <div className="p-4 bg-[#FAF8FE] border-b border-[#ECE9F3] flex items-center justify-between gap-2">
              <div>
                <h3 className="text-[14.5px] font-bold text-[#28243A]">
                  หน้าเพจทั้งหมด ({customPages.length})
                </h3>
                <p className="text-[12px] text-[#5E5A72]">
                  กดปุ่ม &quot;แก้ไขด้วย Elementor&quot; เพื่อเปิดโหมดออกแบบเต็มจอแบบลากวาง (Drag &amp; Drop)
                </p>
              </div>
            </div>

            {customPages.length === 0 ? (
              <div className="p-10 text-center space-y-2 text-[#706C84]">
                <LayoutTemplate className="w-8 h-8 mx-auto text-[#C7B7F5]" />
                <p className="text-[13.5px] font-semibold text-[#28243A]">ยังไม่มีหน้าเพจที่สร้างเอง</p>
                <p className="text-[12px]">สร้างหน้าใหม่ หรือคลิกเลือกเทมเพลตด้านบนเพื่อเริ่มใช้งาน Elementor Editor ได้เลยครับ</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[12.5px]">
                  <thead>
                    <tr className="bg-[#F6F2FD] text-[#312166] border-b border-[#E5DFF5] text-[11.5px]">
                      <th className="px-4 py-2.5 font-semibold">ชื่อหน้า &amp; เส้นทาง URL</th>
                      <th className="px-3 py-2.5 font-semibold text-center w-28">จำนวน Block</th>
                      <th className="px-3 py-2.5 font-semibold text-center w-36">เมนูแถบซ้าย</th>
                      <th className="px-4 py-2.5 font-semibold text-right w-72">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EEF7] bg-white">
                    {customPages.map((pg) => (
                      <tr key={pg.id} className="hover:bg-[#FAF8FE]">
                        <td className="px-4 py-3">
                          <p className="text-[13.5px] font-bold text-[#28243A]">{pg.title}</p>
                          <p className="text-[11.5px] text-[#706C84] font-mono">/p/{pg.slug}</p>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <Badge tone="purple">{pg.blocks.length} Widgets</Badge>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => toggleSidebarVisibility(pg.id)}
                            className={cn(
                              'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer',
                              pg.showInSidebar
                                ? 'bg-[#39B982]/14 text-[#238E60]'
                                : 'bg-[#F3F0FA] text-[#706C84]'
                            )}
                          >
                            {pg.showInSidebar ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            {pg.showInSidebar ? 'แสดงในเมนู' : 'ซ่อนจากเมนู'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button size="sm" onClick={() => navigate(`/builder/${pg.id}`)}>
                              <Sparkles className="w-3.5 h-3.5" /> แก้ไขด้วย Elementor
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => navigate(`/p/${pg.slug}`)}
                              title="เปิดดูหน้าจริง"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Button>
                            <button
                              type="button"
                              onClick={() => duplicatePage(pg)}
                              title="ทำสำเนาหน้า"
                              className="p-1.5 rounded-lg border border-[#ECE9F3] text-[#5E5A72] hover:text-[#402D7F] hover:bg-[#FAF8FE] cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteCustomPage(pg.id)}
                              title="ลบหน้านี้"
                              className="p-1.5 rounded-lg border border-[#ECE9F3] text-[#5E5A72] hover:text-[#C94B5F] hover:bg-[#FFF5F7] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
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
          SUB-TAB 3: GENERAL SITE CONTROL & LOGIN SWITCH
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
    </div>
  );
};
