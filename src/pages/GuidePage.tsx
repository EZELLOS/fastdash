import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Palette,
  CalendarRange,
  CalendarDays,
  Globe,
  KeyRound,
  NotebookPen,
  ExternalLink,
  Printer,
  Search,
  Database,
  CheckCircle2,
  MapPin,
  Users,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';

interface GuideSection {
  id: string;
  title: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  to: string;
  linkLabel: string;
  steps: string[];
  tip?: string;
}

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'creative',
    title: '1. จัดการงานกราฟิกและครีเอทีฟ (บอร์ดรายเดือน + ปักหมุดจุดแก้)',
    badge: 'กราฟิก & ตรวจงาน',
    icon: Palette,
    to: '/creative',
    linkLabel: 'ไปหน้ากราฟิก',
    steps: [
      'เลือกแบรนด์ลูกค้าด้านบน เพื่อดูบอร์ดรายเดือนเฉพาะเจ้านั้น (สามารถกดปุ่ม "พื้นหลังบอร์ด" มุมขวาบนเพื่อใส่รูปพื้นหลังแยกแบรนด์ได้)',
      'กด "+ เพิ่มการ์ดในเดือนนี้" หรือลากการ์ดข้ามเดือนได้เหมือน Trello และสลับมุมมองการ์ดแบบ "กะทัดรัด" หรือ "ภาพปกใหญ่" ได้',
      'เปิดการ์ด → กด "อัปโหลดใหม่" เพื่ออัปโหลดรูปงานจริง (ระบบจะเก็บรูปเก่าเข้าแกลเลอรีเวอร์ชันก่อนหน้าให้อัตโนมัติ พร้อมปุ่มโหลดทั้งไฟล์เก่า/ใหม่)',
      'ปักหมุดจุดแก้แบบ Figma: คลิกหรือแตะลงบนจุดที่อยากแก้บนรูปได้เลย พิมพ์แล้วกดปักหมุด · ลากย้ายหมุดได้ · หมุนลูกกลิ้งเมาส์หรือถ่าง 2 นิ้วบนมือถือเพื่อซูม 100–400%',
      'ตรวจงานหลายคน (Sign-off): คอนเทนต์และหัวหน้ากด "✓ ผ่าน" หรือ "✕ ขอแก้" ของตัวเองได้ ถ้ามีคนขอแก้การ์ดจะเด้งไป "แก้ไขงาน" อัตโนมัติ ถ้าผ่านครบทุกคนจะย้ายไป "รอลูกค้าตรวจ" ทันที (กดปุ่ม "รอฉันตรวจ" ด้านบนเพื่อกรองเฉพาะงานที่รอเรา)',
      'ใส่ข้อความบนภาพในช่อง Text Design (กดคัดลอก 1 คลิก), ติ๊กเช็กลิสต์ส่งงาน, และแปะลิงก์ไฟล์ต้นฉบับ (PSD / AI / Canva / Figma / Drive) ไว้ให้ทีมเปิดแก้ต่อได้',
    ],
    tip: 'กดปุ่ม "เต็มจอ" มุมขวาล่างของรูป เพื่อเปิดโหมด Figma Split-View (รูปใหญ่ด้านซ้าย + รายการจุดแก้ด้านขวา)',
  },
  {
    id: 'timeline',
    title: '2. แพลน Timeline รายเดือน & พิมพ์กระดาษ A4',
    badge: 'วางแผนรายเดือน',
    icon: CalendarRange,
    to: '/timeline',
    linkLabel: 'ไปหน้า Timeline',
    steps: [
      'เลือกแบรนด์ลูกค้าที่ต้องการวางแผน จากนั้นเลือกเดือน/ปีที่ด้านบน',
      'กด "+ เพิ่มรายการ" เพื่อสร้างแถวงานใหม่ หรือกด "ดึงงานเดือนนี้เข้าตาราง" เพื่อดึงงานกราฟิก/บทความของเดือนนั้นมาลงให้อัตโนมัติ',
      'ปรับวันแบบเร็ว: คลิกค้างแล้วลากบนช่องวันในแถวไหนก็ได้เพื่อยืด/ย้ายแท่งเวลา หรือคลิกที่แท่งสีเพื่อแก้ไขข้อความและเลือกสีแท่ง',
      'เลือกธีมสีตารางได้ 5 ธีม หรือกดปุ่ม "สีแบรนด์" เพื่อดึงสีประจำแบรนด์ลูกค้ามาใช้',
      'กดปุ่ม "พิมพ์ / บันทึก PDF (A4 แนวนอน)" เพื่อสั่งปริ้นหรือเซฟ PDF พอดีกระดาษ A4 แนวนอน',
    ],
    tip: 'เวลาสั่งพิมพ์ในหน้าต่าง Print ของเบราว์เซอร์ ให้ติ๊กถูกช่อง "Background graphics / กราฟิกพื้นหลัง" เพื่อให้สีแบนเนอร์และแท่งเวลาออกครบครับ',
  },
  {
    id: 'portal',
    title: '3. ส่งงานให้ลูกค้าตรวจผ่าน Client Portal',
    badge: 'สำหรับส่งลูกค้า',
    icon: ExternalLink,
    to: '/clients',
    linkLabel: 'ไปหน้าลูกค้า',
    steps: [
      'เข้าเมนู "จัดการลูกค้า" → คลิกเข้าแบรนด์ที่ต้องการ → กดปุ่ม "เปิด Client Portal" หรือคัดลอกลิงก์ส่งให้ลูกค้า',
      'ลูกค้าเปิดดูได้ทันทีทั้งบนคอมและมือถือโดยไม่ต้องล็อกอิน เห็นเฉพาะงานของแบรนด์ตัวเอง',
      'ลูกค้าสามารถแตะปักหมุดจุดแก้ลงบนรูปงานกราฟิกเองได้ และกด "ส่งจุดแก้ไข" หรือ "อนุมัติงานนี้" ได้ทันที',
    ],
  },
  {
    id: 'content',
    title: '4. แพลนบทความ & จัดการเว็บไซต์',
    badge: 'คอนเทนต์ & เว็บ',
    icon: CalendarDays,
    to: '/content',
    linkLabel: 'ไปหน้าบทความ',
    steps: [
      'ในหน้า "แพลนบทความและคอนเทนต์" เลือกเว็บไซต์ลูกค้า → แก้ไขตารางได้ทันทีเหมือน Google Sheet, เพิ่มคอลัมน์เองได้, แนบลิงก์ Google Docs และดูกราฟเป้ารายปี',
      'ในหน้า "จัดการเว็บไซต์" (/websites) ใช้บันทึกโดเมน โฮสติ้ง วันหมดอายุ และติ๊กเช็กลิสต์ส่งงานเว็บ',
    ],
  },
  {
    id: 'notes-creds',
    title: '5. โน้ตคุยงาน & บัญชีรหัสผ่าน',
    badge: 'ใช้งานประจำวัน',
    icon: NotebookPen,
    to: '/meetings',
    linkLabel: 'ไปหน้าโน้ตคุยงาน',
    steps: [
      'โน้ตและสรุปคุยงาน (/meetings): จดโน้ตตอนโทรคุยลูกค้าหรือวางแพลน แก้ไขสดๆ ได้ตลอด ติดแท็ก ปักหมุดไว้บนสุด กด "คัดลอกส่ง LINE" ใน 1 คลิก หรือแปลงรายการ To-Do เป็นงานในหน้าโปรเจกต์ได้ทันที',
      'บัญชีและรหัสผ่าน (/credentials): เก็บรหัสผ่านแยกหมวด เว็บไซต์ที่ดูแล · อีเมลบริษัท · โปรแกรม · Subscription กดเปิดตาดูรหัสหรือคัดลอก 1 คลิก และติ๊กจำกัดให้เห็นเฉพาะ Admin ได้',
    ],
  },
  {
    id: 'shortcuts-backup',
    title: '6. คีย์ลัดค้นหาด่วน & การสำรองข้อมูล (Backup / Excel)',
    badge: 'สำคัญสำหรับทีม',
    icon: Database,
    to: '/settings',
    linkLabel: 'ไปหน้าตั้งค่า',
    steps: [
      'กด Ctrl + K (หรือ ⌘ + K บน Mac) จากหน้าไหนก็ได้ เพื่อค้นหาลูกค้า งาน กราฟิก บทความ หรือโน้ตได้ทันที',
      'ปุ่ม "+ สร้างด่วน" มุมขวาบน ช่วยสร้างลูกค้า งาน บรีฟกราฟิก บทความ โน้ต หรือรหัสผ่านได้จากทุกหน้า',
      'เข้า "ตั้งค่าระบบ" → กด "สำรองข้อมูลทั้งระบบ (Backup JSON)" เก็บไฟล์ไว้ในเครื่องเป็นประจำเพื่อกันข้อมูลหาย และกด "ส่งออกเป็น Excel (CSV)" เพื่อนำไปทำรายงานต่อได้ทันที',
    ],
  },
];

const ROLE_QUICK_CARDS = [
  {
    role: 'ทีมกราฟิก',
    color: '#402D7F',
    icon: Palette,
    menus: 'กราฟิกและครีเอทีฟ · Timeline · คลังไฟล์',
    focus: 'อัปโหลดรูปงาน ดูหมุดจุดแก้ คัดลอก Text Design และแนบลิงก์ PSD/AI',
  },
  {
    role: 'ทีมคอนเทนต์ / SEO',
    color: '#39B982',
    icon: CalendarDays,
    menus: 'แพลนบทความ · Timeline · กราฟิก (รอฉันตรวจ)',
    focus: 'ลงตารางบทความ วางแพลนรายเดือน และช่วยตรวจคำผิดบนงานกราฟิก',
  },
  {
    role: 'ทีมเว็บไซต์',
    color: '#6D9CEB',
    icon: Globe,
    menus: 'จัดการเว็บไซต์ · โปรเจกต์และงาน · บัญชีรหัสผ่าน',
    focus: 'ตามเช็กลิสต์ทำเว็บ เช็กวันหมดอายุโดเมน/โฮสติ้ง และเก็บรหัสผ่านเว็บ',
  },
  {
    role: 'หัวหน้า / แอดมิน',
    color: '#E9AC50',
    icon: Users,
    menus: 'ศูนย์อนุมัติงาน · จัดการลูกค้า · ตั้งค่าและ Backup',
    focus: 'ตรวจอนุมัติงาน แบ่งสิทธิ์ลูกค้า ส่งลิงก์ Portal และสำรองข้อมูลระบบ',
  },
];

export const GuidePage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6 pb-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Button variant="outline" size="sm" onClick={() => navigate('/settings')}>
          <ArrowLeft className="w-4 h-4" /> กลับหน้าตั้งค่าระบบ
        </Button>
        <Button size="sm" variant="secondary" onClick={() => window.print()}>
          <Printer className="w-4 h-4" /> พิมพ์ / บันทึกคู่มือเป็น PDF
        </Button>
      </div>

      {/* Hero Banner */}
      <div
        style={{ background: 'linear-gradient(125deg, #312166 0%, #402D7F 55%, #6349B5 100%)' }}
        className="rounded-[20px] p-6 sm:p-8 text-white shadow-purple-glow space-y-3"
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11.5px] font-semibold">
          <BookOpen className="w-3.5 h-3.5" /> Fastflow Quick Start Guide
        </div>
        <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-tight leading-tight">
          คู่มือการใช้งานระบบ Fastflow แบบเข้าใจง่าย
        </h1>
        <p className="text-[13.5px] text-white/85 max-w-2xl leading-relaxed">
          รวมวิธีใช้งานทุกฟีเจอร์สำคัญของออฟฟิศไว้ในหน้าเดียว อ่านจบใน 2 นาที ใช้เป็นทั้งทีมตั้งแต่กราฟิก คอนเทนต์ เว็บไซต์ ไปจนถึงหัวหน้างาน
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11.5px]">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15">
            <Search className="w-3.5 h-3.5" /> กด Ctrl+K ค้นหาได้ทุกหน้า
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15">
            <MapPin className="w-3.5 h-3.5" /> แตะบนรูปกราฟิกเพื่อปักหมุดจุดแก้
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15">
            <KeyRound className="w-3.5 h-3.5" /> Login ทดสอบ: test / 12345
          </span>
        </div>
      </div>

      {/* Quick Role Cheat Sheet */}
      <div className="space-y-3">
        <h2 className="text-[16px] font-bold text-[#28243A] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#402D7F]" /> เริ่มต้นตามตำแหน่งของคุณ
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {ROLE_QUICK_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.role} className="p-4 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div
                    style={{ backgroundColor: `${card.color}18`, color: card.color }}
                    className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <h3 className="text-[14px] font-bold text-[#28243A]">{card.role}</h3>
                </div>
                <p className="text-[11.5px] font-semibold text-[#402D7F] bg-[#F8F6FD] px-2.5 py-1 rounded-lg">
                  {card.menus}
                </p>
                <p className="text-[12px] text-[#77738A] leading-relaxed">{card.focus}</p>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Detailed Step-by-Step Guide Cards */}
      <div className="space-y-4">
        <h2 className="text-[16px] font-bold text-[#28243A]">ขั้นตอนการใช้งานแต่ละระบบ</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {GUIDE_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <Card key={sec.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-[11px] bg-[#F2EDFC] text-[#402D7F] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <Badge tone="purple" className="text-[10px] mb-1">
                          {sec.badge}
                        </Badge>
                        <h3 className="text-[15px] font-bold text-[#28243A] leading-snug">
                          {sec.title}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <ul className="space-y-2">
                    {sec.steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2 text-[12.5px] text-[#28243A] leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-[#39B982] shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>

                  {sec.tip && (
                    <div className="p-2.5 rounded-[10px] bg-[#F8F6FD] border border-[#E7DFFC] text-[12px] text-[#312166]">
                      <strong>เคล็ดลับ:</strong> {sec.tip}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#F1EEF7] flex justify-end no-print">
                  <Button size="sm" variant="secondary" onClick={() => navigate(sec.to)}>
                    {sec.linkLabel} <ArrowUpRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};
