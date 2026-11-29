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
  Users,
  Sparkles,
  ArrowUpRight,
  Layers,
} from 'lucide-react';
import { Button, Card } from '@/components/ui';

const ALL_FEATURES = [
  {
    group: 'งานหลักและลูกค้า',
    items: [
      { name: 'แดชบอร์ดภาพรวม', desc: 'ดูสรุปงานใกล้ส่งและภาพรวมทั้งออฟฟิศ', to: '/' },
      { name: 'โปรเจกต์และงาน', desc: 'บอร์ด Trello ลากเปลี่ยนสถานะ + เช็กลิสต์', to: '/projects' },
      { name: 'ศูนย์อนุมัติงาน', desc: 'รวมงานรอตรวจ กดอนุมัติหรือสั่งแก้ในที่เดียว', to: '/approvals' },
      { name: 'จัดการลูกค้า', desc: 'เก็บข้อมูลแบรนด์ สี/ฟอนต์ และกำหนดสิทธิ์คนดูแล', to: '/clients' },
    ],
  },
  {
    group: 'กราฟิก คอนเทนต์ และเว็บ',
    items: [
      { name: 'กราฟิกและครีเอทีฟ', desc: 'บอร์ดรายเดือน · อัปโหลดรูป · ปักหมุดแก้ · Sign-off', to: '/creative' },
      { name: 'แพลน Timeline รายเดือน', desc: 'ตาราง 5 สัปดาห์ ลากปรับวัน + ปริ้น A4 แนวนอน', to: '/timeline' },
      { name: 'แพลนบทความและคอนเทนต์', desc: 'ตารางสไตล์ Google Sheet + แชร์ให้ลูกค้าตรวจได้', to: '/content' },
      { name: 'จัดการเว็บไซต์ & คลังไฟล์', desc: 'เตือนโดเมน/โฮสติ้งหมดอายุ + รวมลิงก์ Drive/Figma', to: '/websites' },
    ],
  },
  {
    group: 'ทีมและออฟฟิศ',
    items: [
      { name: 'โน้ตและสรุปคุยงาน', desc: 'จดสด ปักหมุด แตกเป็นงาน และคัดลอกส่ง LINE', to: '/meetings' },
      { name: 'บัญชีและรหัสผ่าน', desc: 'เก็บล็อกอินเว็บ อีเมลบริษัท โปรแกรม และ Subscription', to: '/credentials' },
      { name: 'งานประจำ · พนักงาน · แพ็กเกจ', desc: 'ตั้งงานซ้ำรายเดือน ดูตารางทีม และเตือนต่ออายุ', to: '/automations' },
      { name: 'ตั้งค่า & สำรองข้อมูล', desc: 'Backup/Restore JSON และส่งออก Excel (CSV)', to: '/settings' },
    ],
  },
];

const ROLE_CARDS = [
  {
    role: 'ทีมกราฟิก',
    color: '#402D7F',
    icon: Palette,
    bullets: ['บอร์ดรายเดือน · อัปโหลดรูปงาน', 'เช็กหมุดจุดแก้ · ก๊อป Text Design', 'แนบลิงก์ PSD / AI / Canva'],
  },
  {
    role: 'ทีมคอนเทนต์ / SEO',
    color: '#39B982',
    icon: CalendarDays,
    bullets: ['ลงตารางบทความ · แนบ Google Docs', 'วางแพลน Timeline รายเดือน (A4)', 'ช่วยตรวจคำผิดในหน้ากราฟิก'],
  },
  {
    role: 'ทีมเว็บไซต์',
    color: '#6D9CEB',
    icon: Globe,
    bullets: ['เช็กวันหมดอายุโดเมน / โฮสติ้ง', 'ติ๊กเช็กลิสต์ส่งงานเว็บ', 'เก็บรหัสผ่านในหน้าบัญชีรหัสผ่าน'],
  },
  {
    role: 'หัวหน้า / แอดมิน',
    color: '#E9AC50',
    icon: Users,
    bullets: ['กดอนุมัติในศูนย์อนุมัติ & การ์ดกราฟิก', 'เลือกงานส่งลิงก์ให้ลูกค้าตรวจ', 'กำหนดสิทธิ์แบรนด์ & Backup ข้อมูล'],
  },
];

const QUICK_HOWTO = [
  {
    title: 'กราฟิก & ปักหมุดจุดแก้',
    icon: Palette,
    to: '/creative',
    bullets: [
      'เลือกแบรนด์ด้านบน → ใส่รูปพื้นหลังแยกแบรนด์ได้',
      'อัปโหลดรูปใหม่ → รูปเก่าถูกเก็บเข้าแกลเลอรีอัตโนมัติ',
      'คลิก/แตะบนรูปเพื่อปักหมุดเลข 1, 2, 3 (ลากย้าย + ซูมได้)',
      'กด "✓ ผ่าน" ครบทุกคน → ย้ายไปรอลูกค้าตรวจอัตโนมัติ',
    ],
  },
  {
    title: 'ส่งงานลูกค้า (ไม่ต้องล็อกอิน)',
    icon: ExternalLink,
    to: '/creative',
    bullets: [
      'ส่งเฉพาะชิ้น: เปิดการ์ดกราฟิก → กด "ส่งงานชิ้นนี้ให้ลูกค้า"',
      'ส่งหลายชิ้น: กด "เลือกงานส่งลูกค้า" มุมขวาบน → ติ๊กเลือกชิ้นงาน',
      'ส่งตารางบทความ: หน้าบทความรายเว็บ → กด "แชร์ตารางให้ลูกค้า"',
      'ลูกค้าเปิดลิงก์ → ปักหมุด / อ่าน Docs / กดอนุมัติได้ทันที',
    ],
  },
  {
    title: 'แพลน Timeline รายเดือน (A4)',
    icon: CalendarRange,
    to: '/timeline',
    bullets: [
      'เลือกแบรนด์และเดือน → กด "+ เพิ่มรายการ" หรือ "ดึงงานเดือนนี้"',
      'คลิกค้างลากบนช่องวันเพื่อยืด/ย้ายแท่งเวลาได้ทันที',
      'เปลี่ยนธีมสีได้ 5 แบบ หรือใช้ "สีแบรนด์"',
      'กด "พิมพ์ / บันทึก PDF" (ติ๊ก Background graphics ให้สีออกครบ)',
    ],
  },
  {
    title: 'โน้ต · รหัสผ่าน · คีย์ลัด & Backup',
    icon: Database,
    to: '/settings',
    bullets: [
      'กด Ctrl + K ค้นหาลูกค้า งาน กราฟิก บทความ และโน้ตได้ทุกหน้า',
      'โน้ตคุยงาน: จดสด ปักหมุด และกด "คัดลอกส่ง LINE" ใน 1 คลิก',
      'บัญชีรหัสผ่าน: ซ่อนรหัส กดเปิดตา/คัดลอก และล็อกเฉพาะ Admin ได้',
      'หน้าตั้งค่า: กด Backup JSON สำรองทั้งระบบ หรือ Export Excel (CSV)',
    ],
  },
];

export const GuidePage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6 pb-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <Button variant="outline" size="sm" onClick={() => navigate('/settings')}>
          <ArrowLeft className="w-4 h-4" /> กลับหน้าตั้งค่าระบบ
        </Button>
        <Button size="sm" variant="secondary" onClick={() => window.print()}>
          <Printer className="w-4 h-4" /> พิมพ์ / บันทึก PDF
        </Button>
      </div>

      {/* Compact Hero */}
      <div
        style={{ background: 'linear-gradient(125deg, #312166 0%, #402D7F 55%, #6349B5 100%)' }}
        className="rounded-[18px] p-5 sm:p-6 text-white shadow-purple-glow flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/85">
            <BookOpen className="w-3.5 h-3.5" /> Fastflow Quick Guide
          </div>
          <h1 className="text-[22px] sm:text-[25px] font-extrabold tracking-tight">
            คู่มือการใช้งาน Fastflow (ฉบับสั้น)
          </h1>
          <p className="text-[12.5px] text-white/85">
            สรุปฟังก์ชันทั้งหมดและวิธีใช้งานแบบกระชับ อ่านจบใน 1 นาที
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11.5px] shrink-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15">
            <Search className="w-3.5 h-3.5" /> Ctrl+K ค้นหาด่วน
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15">
            <KeyRound className="w-3.5 h-3.5" /> Login: test / 12345
          </span>
        </div>
      </div>

      {/* Section 1: All Functions Overview */}
      <div className="space-y-3">
        <h2 className="text-[15.5px] font-bold text-[#28243A] flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#402D7F]" /> ระบบนี้มีฟังก์ชันอะไรบ้าง?
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          {ALL_FEATURES.map((grp) => (
            <Card key={grp.group} className="p-4 space-y-2.5">
              <h3 className="text-[13px] font-bold text-[#402D7F] pb-1.5 border-b border-[#F1EEF7]">
                {grp.group}
              </h3>
              <ul className="space-y-2">
                {grp.items.map((item) => (
                  <li key={item.name}>
                    <button
                      type="button"
                      onClick={() => navigate(item.to)}
                      className="w-full text-left group flex items-start justify-between gap-2 rounded-lg p-1.5 -mx-1.5 hover:bg-[#F8F6FD] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-[#28243A] group-hover:text-[#402D7F]">
                          • {item.name}
                        </p>
                        <p className="text-[11.5px] text-[#5E5A72] pl-2.5">{item.desc}</p>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#C7B7F5] group-hover:text-[#402D7F] shrink-0 mt-0.5 no-print" />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </div>

      {/* Section 2: Quick Role Guide */}
      <div className="space-y-3">
        <h2 className="text-[15.5px] font-bold text-[#28243A] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#402D7F]" /> แยกตามตำแหน่งงาน
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.role} className="p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div
                    style={{ backgroundColor: `${card.color}18`, color: card.color }}
                    className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0"
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-[13.5px] font-bold text-[#28243A]">{card.role}</h3>
                </div>
                <ul className="space-y-1 text-[12px] text-[#5E5A72]">
                  {card.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-[#402D7F] font-bold">•</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Section 3: Crisp Bullet How-To */}
      <div className="space-y-3">
        <h2 className="text-[15.5px] font-bold text-[#28243A] flex items-center gap-2">
          <NotebookPen className="w-4 h-4 text-[#402D7F]" /> วิธีใช้ฟีเจอร์หลัก (สั้นๆ)
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {QUICK_HOWTO.map((sec) => {
            const Icon = sec.icon;
            return (
              <Card key={sec.title} className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[14px] font-bold text-[#28243A] flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-[#F2EDFC] text-[#402D7F] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      {sec.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => navigate(sec.to)}
                      className="text-[11.5px] font-semibold text-[#402D7F] hover:underline inline-flex items-center gap-0.5 cursor-pointer no-print shrink-0"
                    >
                      เปิดหน้า <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <ul className="space-y-1.5">
                    {sec.bullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-2 text-[12.5px] text-[#28243A]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#39B982] shrink-0 mt-1" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};
