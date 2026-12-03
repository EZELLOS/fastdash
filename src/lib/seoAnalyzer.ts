export interface SeoCheckItem {
  id: string;
  group: 'SEO' | 'AEO' | 'EEAT' | 'Readability';
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface ThaiTypoIssue {
  wrong: string;
  correct: string;
  count: number;
}

export interface SeoAnalysisResult {
  overallScore: number; // 0..100
  seoScore: number; // 0..100
  aeoScore: number; // 0..100
  charCount: number;
  wordEstimate: number;
  headingCounts: { h1: number; h2: number; h3: number };
  keywordCount: number;
  keywordDensity: number; // %
  checks: SeoCheckItem[];
  typos: ThaiTypoIssue[];
}

/** Common Thai misspellings & spacing issues */
const COMMON_THAI_TYPOS: Array<[string, string]> = [
  ['อนุญาติ', 'อนุญาต'],
  ['สังเกตุ', 'สังเกต'],
  ['ลิขสิทธ์', 'ลิขสิทธิ์'],
  ['สัปห์ดา', 'สัปดาห์'],
  ['อัพเดท', 'อัปเดต'],
  ['อัพโหลด', 'อัปโหลด'],
  ['เวปไซต์', 'เว็บไซต์'],
  ['เว็ปไซต์', 'เว็บไซต์'],
  ['เวปไซด์', 'เว็บไซต์'],
  ['คอนเท้นต์', 'คอนเทนต์'],
  ['คอนเท้น', 'คอนเทนต์'],
  ['คลิ๊ก', 'คลิก'],
  ['ลิ้งค์', 'ลิงก์'],
  ['ลิ้งก์', 'ลิงก์'],
  ['ลิงค์', 'ลิงก์'],
  ['เพ็คเกจ', 'แพ็กเกจ'],
  ['แพ็คเกจ', 'แพ็กเกจ'],
  ['โปรโมชั่น', 'โปรโมชัน'],
  ['อ๊อฟฟิศ', 'ออฟฟิศ'],
  ['ออฟฟิส', 'ออฟฟิศ'],
  ['เบื้องต้อน', 'เบื้องต้น'],
  ['พึ่งพา', 'พึ่งพา'],
  ['มาตราฐาน', 'มาตรฐาน'],
  ['โอกาศ', 'โอกาส'],
  ['ประสพการณ์', 'ประสบการณ์'],
  ['ปฎิบัติ', 'ปฏิบัติ'],
  ['กฏหมาย', 'กฎหมาย'],
  ['กฏเกณฑ์', 'กฎเกณฑ์'],
  ['คลีนิก', 'คลินิก'],
  ['คลีนิค', 'คลินิก'],
  ['บุคลากรณ์', 'บุคลากร'],
  ['สัมนา', 'สัมมนา'],
  ['ผลลัพท์', 'ผลลัพธ์'],
  ['ผลลัพธ์์', 'ผลลัพธ์'],
  ['สรรพคุณ์', 'สรรพคุณ'],
  ['ประสิทธิภาพ์', 'ประสิทธิภาพ'],
  ['อัตโนมัต', 'อัตโนมัติ'],
  ['รับประทาน์', 'รับประทาน'],
  ['ซอฟแวร์', 'ซอฟต์แวร์'],
  ['อินเตอร์เน็ต', 'อินเทอร์เน็ต'],
  ['อีเมล์', 'อีเมล'],
  ['แฟชั่น', 'แฟชัน'],
  ['เวอร์ชั่น', 'เวอร์ชัน'],
  ['ฟังก์ชั่น', 'ฟังก์ชัน'],
  ['แอพพลิเคชั่น', 'แอปพลิเคชัน'],
  ['แอพ', 'แอป'],
  ['สมาร์ทโฟน', 'สมาร์ตโฟน'],
  ['ดิจิตอล', 'ดิจิทัล'],
];

function countOccurrences(haystack: string, needle: string): number {
  if (!needle.trim()) return 0;
  const escaped = needle.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = haystack.match(new RegExp(escaped, 'gi'));
  return matches ? matches.length : 0;
}

export function analyzeArticleSeoAeo(input: {
  focusKeyword: string;
  metaTitle: string;
  metaDescription: string;
  bodyContent: string;
}): SeoAnalysisResult {
  const kw = input.focusKeyword.trim();
  const title = input.metaTitle.trim();
  const desc = input.metaDescription.trim();
  const body = input.bodyContent ?? '';
  const plainBody = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^[#>*\-\d.]+\s+/gm, '')
    .trim();

  const charCount = plainBody.replace(/\s+/g, '').length;
  // Rough Thai/English word estimate (~4.5 Thai chars per word or whitespace tokens)
  const enWords = (plainBody.match(/[A-Za-z0-9]+/g) ?? []).length;
  const thaiChars = (plainBody.match(/[\u0E00-\u0E7F]/g) ?? []).length;
  const wordEstimate = enWords + Math.round(thaiChars / 4.5);

  const lines = body.split(/\r?\n/);
  const h1Lines = lines.filter((l) => /^#\s+/.test(l.trim()));
  const h2Lines = lines.filter((l) => /^##\s+/.test(l.trim()));
  const h3Lines = lines.filter((l) => /^###\s+/.test(l.trim()));
  const headingText = [...h2Lines, ...h3Lines].join(' ');

  const keywordCount = kw ? countOccurrences(plainBody, kw) : 0;
  const keywordDensity = wordEstimate > 0 && kw ? Number(((keywordCount / wordEstimate) * 100).toFixed(2)) : 0;

  const firstChunk = plainBody.slice(0, Math.max(250, Math.round(plainBody.length * 0.12)));
  const kwInTitle = Boolean(kw && countOccurrences(title, kw) > 0);
  const kwInDesc = Boolean(kw && countOccurrences(desc, kw) > 0);
  const kwInIntro = Boolean(kw && countOccurrences(firstChunk, kw) > 0);
  const kwInSubheading = Boolean(kw && countOccurrences(headingText, kw) > 0);

  const hasLinks = /https?:\/\/|\[[^\]]+\]\([^)]+\)/i.test(body);
  const hasImages = /!\[[^\]]*\]\([^)]+\)|<img\s/i.test(body);
  const hasBulletsOrTable =
    lines.some((l) => /^(\s*[-*•]\s+|\s*\d+\.\s+)/.test(l)) || lines.some((l) => /^\|.*\|$/.test(l.trim()));
  const hasFaq =
    /(คำถามที่พบบ่อย|faq|q&a|\?|คืออะไร|อย่างไร|ทำไม|ต่างกันอย่างไร|เหมาะกับใคร)/i.test(body);

  const paragraphs = body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith('#') && !p.startsWith('|'));
  const hasDirectAnswer = paragraphs.some((p) => {
    const len = p.replace(/\s+/g, '').length;
    return len >= 80 && len <= 360;
  });
  const longParagraphs = paragraphs.filter((p) => p.replace(/\s+/g, '').length > 520).length;

  const checks: SeoCheckItem[] = [
    // --- SEO Checks (Rank Math Style) ---
    {
      id: 'kw-title',
      group: 'SEO',
      label: 'Focus Keyword ใน Meta Title',
      status: !kw ? 'warn' : kwInTitle ? 'pass' : 'fail',
      detail: !kw
        ? 'ยังไม่ได้ระบุคีย์เวิร์ดหลัก'
        : kwInTitle
        ? `พบคำว่า "${kw}" ใน Title แล้ว`
        : `ควรใส่คำว่า "${kw}" ลงใน Meta Title`,
    },
    {
      id: 'title-len',
      group: 'SEO',
      label: 'ความยาว Meta Title (40–65 ตัวอักษร)',
      status: title.length >= 40 && title.length <= 65 ? 'pass' : title.length >= 20 && title.length <= 75 ? 'warn' : 'fail',
      detail: `ปัจจุบัน ${title.length} ตัวอักษร (แนะนำ 45–60 ตัวอักษร เพื่อไม่ให้ถูกตัดบน Google)`,
    },
    {
      id: 'kw-desc',
      group: 'SEO',
      label: 'Focus Keyword ใน Meta Description',
      status: !kw ? 'warn' : kwInDesc ? 'pass' : 'fail',
      detail: !kw
        ? 'ยังไม่ได้ระบุคีย์เวิร์ดหลัก'
        : kwInDesc
        ? `พบคำว่า "${kw}" ใน Meta Description แล้ว`
        : `ควรใส่คำว่า "${kw}" ใน Meta Description เพื่อเพิ่ม CTR`,
    },
    {
      id: 'desc-len',
      group: 'SEO',
      label: 'ความยาว Meta Description (110–160 ตัวอักษร)',
      status: desc.length >= 110 && desc.length <= 165 ? 'pass' : desc.length >= 70 && desc.length <= 185 ? 'warn' : 'fail',
      detail: `ปัจจุบัน ${desc.length} ตัวอักษร (แนะนำ 120–160 ตัวอักษร)`,
    },
    {
      id: 'kw-intro',
      group: 'SEO',
      label: 'Focus Keyword ในย่อหน้าแรก (10% แรก)',
      status: !kw ? 'warn' : kwInIntro ? 'pass' : 'fail',
      detail: kwInIntro ? 'พบคีย์เวิร์ดหลักในส่วนเปิดเรื่องแล้ว' : 'ควรกล่าวถึงคีย์เวิร์ดหลักตั้งแต่ย่อหน้าแรก',
    },
    {
      id: 'kw-sub',
      group: 'SEO',
      label: 'Focus Keyword ในหัวข้อย่อย (H2 / H3)',
      status: !kw ? 'warn' : kwInSubheading ? 'pass' : h2Lines.length === 0 ? 'fail' : 'warn',
      detail: kwInSubheading
        ? `พบคีย์เวิร์ดในหัวข้อ H2/H3 แล้ว (H2: ${h2Lines.length}, H3: ${h3Lines.length})`
        : 'ใส่หัวข้อด้วย ## (H2) หรือ ### (H3) พร้อมคีย์เวิร์ดหลักอย่างน้อย 1 จุด',
    },
    {
      id: 'content-len',
      group: 'SEO',
      label: 'ความยาวเนื้อหา (แนะนำ ≥ 600 คำ)',
      status: wordEstimate >= 600 ? 'pass' : wordEstimate >= 300 ? 'warn' : 'fail',
      detail: `ประมาณ ${wordEstimate.toLocaleString()} คำ (${charCount.toLocaleString()} ตัวอักษร)`,
    },
    {
      id: 'kw-density',
      group: 'SEO',
      label: 'ความหนาแน่นคีย์เวิร์ด (0.5% – 2.5%)',
      status: !kw
        ? 'warn'
        : keywordDensity >= 0.4 && keywordDensity <= 2.8
        ? 'pass'
        : keywordDensity > 2.8
        ? 'warn'
        : 'fail',
      detail: kw ? `พบ ${keywordCount} ครั้ง (${keywordDensity}%)` : 'ระบุคีย์เวิร์ดเพื่อคำนวณ Density',
    },
    {
      id: 'links-media',
      group: 'SEO',
      label: 'มีลิงก์อ้างอิง / รูปภาพประกอบ',
      status: hasLinks && hasImages ? 'pass' : hasLinks || hasImages ? 'warn' : 'fail',
      detail: `ลิงก์: ${hasLinks ? 'มี' : 'ยังไม่มี'} · รูปภาพ/Alt: ${hasImages ? 'มี' : 'ยังไม่มี'}`,
    },

    // --- AEO Checks (Answer Engine / AI Overview) ---
    {
      id: 'aeo-structure',
      group: 'AEO',
      label: 'โครงสร้างหัวข้อ H2 / H3 ชัดเจนสำหรับ AI',
      status: h2Lines.length >= 2 ? 'pass' : h2Lines.length === 1 ? 'warn' : 'fail',
      detail: `พบ H1: ${h1Lines.length}, H2: ${h2Lines.length}, H3: ${h3Lines.length} (แนะนำมี H2 ≥ 2 หัวข้อขึ้นไป)`,
    },
    {
      id: 'aeo-direct',
      group: 'AEO',
      label: 'มี Direct Answer สรุปคำตอบกระชับ (80–360 ตัวอักษร)',
      status: hasDirectAnswer ? 'pass' : 'fail',
      detail: hasDirectAnswer
        ? 'มีย่อหน้าสรุปกระชับ เหมาะสำหรับ Google AI Overview / ChatGPT ดึงไปตอบ'
        : 'ควรเพิ่มย่อหน้าสรุปคำตอบตรงประเด็น 2–3 บรรทัดใต้หัวข้อหลัก',
    },
    {
      id: 'aeo-faq',
      group: 'AEO',
      label: 'มีรูปแบบคำถาม–คำตอบ / FAQ',
      status: hasFaq ? 'pass' : 'warn',
      detail: hasFaq
        ? 'พบโครงสร้างคำถาม/FAQ ที่ตอบ Search Intent โดยตรง'
        : 'แนะนำเพิ่มหัวข้อ "คำถามที่พบบ่อย (FAQ)" หรือหัวข้อเชิงคำถาม (คืออะไร / อย่างไร)',
    },
    {
      id: 'aeo-lists',
      group: 'AEO',
      label: 'มี Bullet List / ลำดับขั้นตอน / ตารางเปรียบเทียบ',
      status: hasBulletsOrTable ? 'pass' : 'warn',
      detail: hasBulletsOrTable
        ? 'มีรายการแบบ Bullet/ตาราง ช่วยให้ AI และผู้อ่านสแกนข้อมูลไวขึ้น'
        : 'เพิ่มรายการแบบ - หรือ 1. 2. 3. เพื่อให้ AI Extract ข้อมูลได้แม่นยำ',
    },
    // --- E-E-A-T & Traffic Recovery Checks ---
    {
      id: 'eeat-authority',
      group: 'EEAT',
      label: 'สัญญาณความน่าเชื่อถือ (E-E-A-T: ผู้เชี่ยวชาญ / แหล่งอ้างอิง)',
      status: /(แพทย์|หมอ|เภสัชกร|ผู้เชี่ยวชาญ|ผู้เขียน|งานวิจัย|สถิติ|อ้างอิง|เคสจริง|ประสบการณ์|review|study|source)/i.test(body)
        ? 'pass'
        : 'warn',
      detail: /(แพทย์|หมอ|เภสัชกร|ผู้เชี่ยวชาญ|ผู้เขียน|งานวิจัย|สถิติ|อ้างอิง|เคสจริง|ประสบการณ์|review|study|source)/i.test(body)
        ? 'พบคำบ่งชี้ความน่าเชื่อถือ/แหล่งอ้างอิง ช่วยสู้ Google Core Update'
        : 'แนะนำเพิ่มชื่อผู้ตรวจทาน/ผู้เชี่ยวชาญ แหล่งอ้างอิง หรือประสบการณ์จริงเพื่อเสริม E-E-A-T',
    },
    {
      id: 'eeat-freshness',
      group: 'EEAT',
      label: 'ความสดใหม่ของเนื้อหา (ระบุปี 2026 / 2569 / อัปเดตล่าสุด)',
      status: /(2026|2569|ล่าสุด|อัปเดต)/i.test(`${title} ${desc} ${body}`) ? 'pass' : 'warn',
      detail: /(2026|2569|ล่าสุด|อัปเดต)/i.test(`${title} ${desc} ${body}`)
        ? 'มีสัญญาณความสดใหม่ (2026/ล่าสุด) ช่วยเพิ่มโอกาสติด AI Overview'
        : 'แนะนำระบุปีล่าสุด (2026 / 2569) หรือวันอัปเดตเพื่อให้ Google & AI มองว่าเนื้อหาสดใหม่',
    },
    {
      id: 'eeat-value',
      group: 'EEAT',
      label: 'เนื้อหาเชิงลึก / เปรียบเทียบ / ข้อดี-ข้อเสีย (กัน Zero-Click)',
      status: /(ข้อดี|ข้อเสีย|เปรียบเทียบ|ต่างกัน|ราคา|รีวิว|ตาราง|แนะนำ|เหมาะกับใคร)/i.test(body)
        ? 'pass'
        : 'warn',
      detail: /(ข้อดี|ข้อเสีย|เปรียบเทียบ|ต่างกัน|ราคา|รีวิว|ตาราง|แนะนำ|เหมาะกับใคร)/i.test(body)
        ? 'มีมิติเปรียบเทียบ/ข้อดี-ข้อเสีย กระตุ้นให้คนคลิกอ่านต่อแม้มี AI Overview'
        : 'เพิ่มหัวข้อ "ข้อดี-ข้อเสีย / เปรียบเทียบ / เหมาะกับใคร" เพื่อดึงคลิกที่ AI ตอบแทนไม่ได้',
    },
    {
      id: 'readability-para',
      group: 'Readability',
      label: 'ความยาวแต่ละย่อหน้าอ่านง่ายบนมือถือ',
      status: paragraphs.length === 0 ? 'warn' : longParagraphs === 0 ? 'pass' : 'warn',
      detail:
        longParagraphs === 0
          ? 'ทุกย่อหน้าความยาวกำลังดี อ่านง่าย'
          : `พบ ${longParagraphs} ย่อหน้าที่ยาวเกิน 520 ตัวอักษร แนะนำแบ่งเป็น 2 ย่อหน้า`,
    },
  ];

  // Thai typo scanner
  const typos: ThaiTypoIssue[] = [];
  const fullText = `${title}\n${desc}\n${body}`;
  for (const [wrong, correct] of COMMON_THAI_TYPOS) {
    if (wrong === correct) continue;
    const c = countOccurrences(fullText, wrong);
    if (c > 0) {
      typos.push({ wrong, correct, count: c });
    }
  }
  // Check double spaces
  const doubleSpaces = (body.match(/[^\n] {2,}[^\n]/g) ?? []).length;
  if (doubleSpaces > 0) {
    typos.push({ wrong: 'เว้นวรรคซ้อน 2 ช่องขึ้นไป', correct: 'เว้นวรรค 1 ช่อง', count: doubleSpaces });
  }

  const scoreGroup = (items: SeoCheckItem[]) => {
    if (items.length === 0) return 0;
    const pts = items.reduce((s, i) => s + (i.status === 'pass' ? 1 : i.status === 'warn' ? 0.5 : 0), 0);
    return Math.round((pts / items.length) * 100);
  };

  const seoScore = scoreGroup(checks.filter((c) => c.group === 'SEO'));
  const aeoScore = scoreGroup(checks.filter((c) => c.group === 'AEO' || c.group === 'EEAT' || c.group === 'Readability'));
  const typoPenalty = Math.min(12, typos.length * 3);
  const overallScore = Math.max(0, Math.round(seoScore * 0.55 + aeoScore * 0.45) - typoPenalty);

  return {
    overallScore,
    seoScore,
    aeoScore,
    charCount,
    wordEstimate,
    headingCounts: { h1: h1Lines.length, h2: h2Lines.length, h3: h3Lines.length },
    keywordCount,
    keywordDensity,
    checks,
    typos,
  };
}

/**
 * Generates a concise, SEO-friendly English URL slug from a Thai/English title & focus keyword.
 * Keeps English terms & numbers, translates common Thai SEO/agency/business words,
 * and caps to ~5 clean words (max ~52 chars).
 */
const THAI_TO_EN_SLUG_TERMS: Array<[string, string]> = [
  ['คำถามที่พบบ่อย', 'faq'],
  ['เปรียบเทียบ', 'compare'],
  ['ต่างกันอย่างไร', 'vs'],
  ['คืออะไร', 'what-is'],
  ['ทำไมต้อง', 'why'],
  ['วิธีเลือก', 'how-to-choose'],
  ['วิธีทำ', 'how-to'],
  ['วิธีการ', 'how-to'],
  ['ขั้นตอน', 'steps'],
  ['เทคนิค', 'tips'],
  ['เคล็ดลับ', 'tips'],
  ['แนวทาง', 'guide'],
  ['คู่มือ', 'guide'],
  ['แนะนำ', 'guide'],
  ['ดีที่สุด', 'best'],
  ['ยอดนิยม', 'top'],
  ['อันดับ', 'ranking'],
  ['รีวิว', 'review'],
  ['ราคา', 'price'],
  ['โปรโมชัน', 'promo'],
  ['โปรโมชั่น', 'promo'],
  ['ฟรี', 'free'],
  ['อัปเดต', 'update'],
  ['ล่าสุด', 'latest'],
  ['สรุป', 'summary'],
  ['ปัญหา', 'issues'],
  ['แก้ไข', 'fix'],
  ['ป้องกัน', 'prevent'],
  ['ดูแล', 'care'],
  ['รักษา', 'treatment'],
  ['คลินิก', 'clinic'],
  ['ความงาม', 'beauty'],
  ['ผิวหน้า', 'skincare'],
  ['สุขภาพ', 'health'],
  ['อาหารเสริม', 'supplement'],
  ['รถยนต์', 'car'],
  ['ไฟฟ้า', 'ev'],
  ['อสังหา', 'real-estate'],
  ['คอนโด', 'condo'],
  ['บ้าน', 'home'],
  ['เว็บไซต์', 'website'],
  ['เว็บ', 'web'],
  ['บทความ', 'article'],
  ['คอนเทนต์', 'content'],
  ['คีย์เวิร์ด', 'keyword'],
  ['การตลาด', 'marketing'],
  ['ออนไลน์', 'online'],
  ['ดิจิทัล', 'digital'],
  ['ธุรกิจ', 'business'],
  ['แบรนด์', 'brand'],
  ['ลูกค้า', 'customer'],
  ['ขายของ', 'ecommerce'],
  ['ร้านค้า', 'shop'],
  ['โฆษณา', 'ads'],
  ['เครื่องมือ', 'tools'],
  ['ระบบ', 'system'],
  ['บริการ', 'service'],
  ['บริษัท', 'company'],
  ['เอเจนซี่', 'agency'],
  ['เพิ่มยอดขาย', 'boost-sales'],
  ['ติดหน้าแรก', 'rank-first'],
  ['ค้นหา', 'search'],
  ['ออกแบบ', 'design'],
  ['กราฟิก', 'graphic'],
  ['วิดีโอ', 'video'],
  ['รีไรท์', 'rewrite'],
  ['ยาคุม', 'birth-control'],
  ['สิวเห่อ', 'acne-flare-up'],
  ['สิวอักเสบ', 'inflammatory-acne'],
  ['สิวอุดตัน', 'clogged-pores'],
  ['สิว', 'acne'],
  ['ฝ้า', 'melasma'],
  ['กระ', 'freckles'],
  ['ริ้วรอย', 'wrinkles'],
  ['ฟิลเลอร์', 'filler'],
  ['โบท็อกซ์', 'botox'],
  ['เลเซอร์', 'laser'],
  ['ศัลยกรรม', 'surgery'],
  ['เสริมจมูก', 'rhinoplasty'],
  ['ทำตา', 'eyelid-surgery'],
  ['จัดฟัน', 'braces'],
  ['ฟอกสีฟัน', 'teeth-whitening'],
  ['ทันตกรรม', 'dental'],
  ['ปกติไหม', 'is-it-normal'],
  ['อันตรายไหม', 'is-it-safe'],
  ['ดีไหม', 'worth-it'],
  ['กี่วัน', 'how-long'],
  ['ผลข้างเคียง', 'side-effects'],
  ['อาการ', 'symptoms'],
  ['สาเหตุ', 'causes'],
];

const EN_SLUG_STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'it', 'its', 'this', 'that', 'these', 'those', 'to', 'of', 'in', 'on',
  'at', 'for', 'with', 'from', 'by', 'about', 'as', 'into', 'than', 'then',
  'and', 'or', 'but', 'if', 'so', 'up', 'out', 'off', 'over', 'under',
  'i', 'you', 'your', 'my', 'we', 'our', 'they', 'their', 'do', 'does',
  'did', 'have', 'has', 'had', 'can', 'could', 'will', 'would', 'should',
  'taking', 'take', 'eating', 'eat', 'getting', 'get', 'got', 'making', 'make',
  'more', 'most', 'very', 'really', 'just', 'still', 'even', 'before', 'after',
  'when', 'while', 'where', 'there', 'here', 'what', 'which', 'who',
]);

function formatEnglishTextToSlug(enText: string, maxWords = 6, maxLen = 58): string {
  const rawWords = enText
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (rawWords.length === 0) return '';

  // Prefer meaningful content words (drop stop-words unless too few remain)
  const filtered = rawWords.filter((w) => !EN_SLUG_STOP_WORDS.has(w) && w.length > 1);
  const pool = filtered.length >= 2 ? filtered : rawWords;

  const deduped: string[] = [];
  for (const w of pool) {
    if (!deduped.includes(w)) deduped.push(w);
  }

  const chosen: string[] = [];
  let len = 0;
  for (const w of deduped) {
    if (chosen.length >= maxWords) break;
    const addLen = w.length + (chosen.length > 0 ? 1 : 0);
    if (len + addLen > maxLen && chosen.length >= 2) break;
    chosen.push(w);
    len += addLen;
  }
  return chosen.join('-');
}

export function generateConciseEnglishSlug(title: string, keyword?: string): string {
  const source = `${keyword ?? ''} ${title}`.trim();
  if (!source) return '';

  const tokens: string[] = [];
  const pushToken = (tok: string) => {
    const clean = tok
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '')
      .replace(/^-+|-+$/g, '');
    if (!clean) return;
    for (const part of clean.split('-')) {
      if (part && !tokens.includes(part)) {
        tokens.push(part);
      }
    }
  };

  // 1. Extract explicit English words and 4-digit years / numbers (e.g. SEO, AEO, 2026, AI, Google)
  const enMatches = source.match(/[A-Za-z][A-Za-z0-9+]*|\b20\d{2}\b|\b\d+\b/g) ?? [];
  for (const m of enMatches) {
    pushToken(m.replace(/\+/g, ''));
  }

  // 2. Map common Thai topic/intent terms to concise English equivalents
  for (const [th, en] of THAI_TO_EN_SLUG_TERMS) {
    if (source.includes(th)) {
      pushToken(en);
    }
  }

  if (tokens.length === 0) {
    return 'seo-article-guide';
  }

  const slugParts: string[] = [];
  let totalLen = 0;
  for (const t of tokens) {
    if (slugParts.length >= 6) break;
    if (totalLen + t.length + (slugParts.length ? 1 : 0) > 58) break;
    slugParts.push(t);
    totalLen += t.length + (slugParts.length > 1 ? 1 : 0);
  }
  return slugParts.join('-');
}

/**
 * Translates any Thai/English article title into a natural, concise English SEO URL slug.
 * Uses free MyMemory TH->EN translation with automatic fallback to local dictionary if offline.
 */
export async function generateSmartEnglishSlug(title: string, keyword?: string): Promise<string> {
  const primary = (title || keyword || '').trim();
  if (!primary) return '';

  const hasThai = /[\u0E00-\u0E7F]/.test(primary);
  if (!hasThai) {
    return formatEnglishTextToSlug(primary) || generateConciseEnglishSlug(title, keyword);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(primary.slice(0, 180))}&langpair=th|en`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const json = (await res.json()) as { responseData?: { translatedText?: string } };
      const translated = json.responseData?.translatedText?.trim();
      if (translated && !/MYMEMORY WARNING/i.test(translated)) {
        const slug = formatEnglishTextToSlug(translated, 6, 58);
        if (slug && slug.split('-').length >= 2) {
          return slug;
        }
      }
    }
  } catch {
    // Offline or timeout — gracefully fall back to local dictionary
  }

  return generateConciseEnglishSlug(title, keyword);
}

/**
 * Generates copy-ready JSON-LD <script> combining Article + FAQPage (if FAQ headings found)
 * for WordPress / Rank Math / AEO AI Overview optimization.
 */
export function generateArticleFaqSchemaJsonLd(input: {
  title: string;
  description: string;
  domainName?: string;
  slug?: string;
  bodyContent: string;
}): { scriptTag: string; faqCount: number } {
  const cleanDomain = (input.domainName || 'example.co.th').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  const url = `https://${cleanDomain}/${(input.slug || 'article').replace(/^\/+/, '')}`;
  const today = new Date().toISOString().slice(0, 10);

  // Extract Q&A pairs from Markdown headings ending with '?' or Thai question words
  const lines = (input.bodyContent || '').split(/\r?\n/);
  const faqs: Array<{ q: string; a: string }> = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const hMatch = line.match(/^#{2,3}\s+(.+)$/);
    if (!hMatch) continue;
    const heading = hMatch[1].trim();
    if (!/(\?|คืออะไร|อย่างไร|ทำไม|ปกติไหม|ดีไหม|กี่วัน|ต่างกัน)/.test(heading)) continue;
    const answerLines: string[] = [];
    for (let j = i + 1; j < lines.length; j++) {
      const next = lines[j].trim();
      if (/^#{1,3}\s+/.test(next)) break;
      if (next) answerLines.push(next.replace(/^[-*•]\s+/, ''));
      if (answerLines.join(' ').length > 320) break;
    }
    const answer = answerLines.join(' ').trim();
    if (answer) {
      faqs.push({ q: heading, a: answer });
    }
  }

  const graph: unknown[] = [
    {
      '@type': 'Article',
      headline: input.title || 'Article Title',
      description: input.description || '',
      mainEntityOfPage: url,
      datePublished: today,
      dateModified: today,
      publisher: {
        '@type': 'Organization',
        name: cleanDomain,
      },
    },
  ];

  if (faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.slice(0, 8).map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.a,
        },
      })),
    });
  }

  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
  return {
    scriptTag: `<script type="application/ld+json">\n${json}\n</script>`,
    faqCount: faqs.length,
  };
}
