export type KeywordIntentType = 'AEO' | 'Commercial' | 'Informational';

export interface SavedKeywordIdea {
  id: string;
  websiteId: string;
  keyword: string;
  volume: number | null;
  kd: number | null; // 0..100
  intent: KeywordIntentType;
  cluster?: string;
  status: 'Saved' | 'SentToContent';
  createdAt: string;
}

const STORAGE_KEY = 'fastflow_keyword_bank_v1';

const AEO_PATTERN = /(คืออะไร|ดีไหม|ปกติไหม|กี่วัน|กี่เดือน|ทำไม|อย่างไร|ยังไง|วิธี|ผลข้างเคียง|อันตรายไหม|ต่างกัน|ห้าม|ช่วยอะไร|\?)/i;
const COMMERCIAL_PATTERN = /(ราคา|รีวิว|ยี่ห้อไหนดี|ที่ไหนดี|คลินิก|โปรโมชั|ซื้อ|สั่งซื้อ|รับทำ|บริษัท|แนะนำ|เปรียบเทียบ|ดีที่สุด|pantip)/i;

export function classifyKeywordIntent(kw: string): KeywordIntentType {
  if (COMMERCIAL_PATTERN.test(kw)) return 'Commercial';
  if (AEO_PATTERN.test(kw)) return 'AEO';
  return 'Informational';
}

export function calculateQuickWinScore(input: {
  keyword: string;
  volume: number | null;
  kd: number | null;
  intent: KeywordIntentType;
}): { score: number | null; tier: 'quick_win' | 'good' | 'later' | 'pending'; label: string } {
  if (input.volume === null || input.kd === null) {
    return { score: null, tier: 'pending', label: 'รอกรอก Vol/KD' };
  }
  const vol = Math.max(0, Number(input.volume) || 0);
  const kd = Math.min(100, Math.max(0, Number(input.kd) || 0));

  // 1. Volume (35 pts)
  let volPts = 10;
  if (vol >= 2000) volPts = 35;
  else if (vol >= 1000) volPts = 32;
  else if (vol >= 500) volPts = 28;
  else if (vol >= 200) volPts = 23;
  else if (vol >= 50) volPts = 16;

  // 2. KD inverted (35 pts — lower KD = higher score)
  const kdPts = Math.round(((100 - kd) / 100) * 35);

  // 3. AEO Opportunity (15 pts)
  const aeoPts = AEO_PATTERN.test(input.keyword) ? 15 : input.keyword.split(/\s+/).length >= 3 ? 10 : 6;

  // 4. Search Intent (15 pts)
  const intentPts = input.intent === 'Commercial' ? 15 : input.intent === 'AEO' ? 13 : 9;

  const score = Math.min(100, Math.max(0, volPts + kdPts + aeoPts + intentPts));
  if (score >= 75) {
    return { score, tier: 'quick_win', label: '🔥 Quick Win' };
  }
  if (score >= 55) {
    return { score, tier: 'good', label: '⭐ น่าทำ' };
  }
  return { score, tier: 'later', label: '⏳ เก็บไว้ก่อน' };
}

export function generateArticleTitleIdeas(keyword: string): Array<{ style: string; title: string }> {
  const kw = keyword.trim();
  if (!kw) return [];
  return [
    {
      style: 'AEO ตอบตรงประเด็น (ติด AI Overview)',
      title: `${kw} — สรุปคำตอบครบจบในหน้าเดียว (อัปเดต 2026)`,
    },
    {
      style: 'เจาะลึก / เช็กลิสต์',
      title: `7 เรื่องต้องรู้เกี่ยวกับ ${kw} ก่อนตัดสินใจ พร้อมวิธีดูแลที่ถูกต้อง`,
    },
    {
      style: 'เปรียบเทียบ / ข้อดี-ข้อเสีย (กัน Zero-Click)',
      title: `${kw} ดีจริงไหม? เทียบข้อดี–ข้อเสีย และเหมาะกับใครบ้าง`,
    },
    {
      style: 'แก้ปัญหา / คำแนะนำผู้เชี่ยวชาญ',
      title: `เจาะลึก ${kw}: สาเหตุ อาการ และวิธีแก้ไขให้เห็นผลจริง`,
    },
    {
      style: 'Commercial / แนะนำบริการ',
      title: `คู่มือเลือก ${kw} ยังไงให้คุ้มค่า ไม่พลาด พร้อมเช็กราคาล่าสุด 2026`,
    },
  ];
}

export function loadKeywordBank(): SavedKeywordIdea[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedKeywordIdea[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveKeywordBank(items: SavedKeywordIdea[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}
