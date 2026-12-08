export type KeywordIntentType = 'AEO' | 'Commercial' | 'Informational';

export interface LiveKeywordSuggestion {
  keyword: string;
  intent: KeywordIntentType;
  isAeoQuestion: boolean;
  sourceGroup: 'core' | 'aeo' | 'commercial';
}

const AEO_PATTERN = /(คืออะไร|ดีไหม|ปกติไหม|กี่วัน|กี่เดือน|ทำไม|อย่างไร|ยังไง|วิธี|ผลข้างเคียง|อันตรายไหม|ต่างกัน|ห้าม|ช่วยอะไร|\?)/i;
const COMMERCIAL_PATTERN = /(ราคา|รีวิว|ยี่ห้อไหนดี|ที่ไหนดี|คลินิก|โปรโมชั|ซื้อ|สั่งซื้อ|รับทำ|บริษัท|แนะนำ|เปรียบเทียบ|ดีที่สุด|pantip)/i;

function classifyIntent(kw: string): { intent: KeywordIntentType; isAeoQuestion: boolean } {
  const isAeoQuestion = AEO_PATTERN.test(kw);
  if (COMMERCIAL_PATTERN.test(kw)) {
    return { intent: 'Commercial', isAeoQuestion };
  }
  if (isAeoQuestion) {
    return { intent: 'AEO', isAeoQuestion: true };
  }
  return { intent: 'Informational', isAeoQuestion: false };
}

async function fetchGoogleSuggest(query: string): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=th&gl=th&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Accept: 'application/json, text/plain, */*',
      },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    if (Array.isArray(data) && Array.isArray(data[1])) {
      return data[1].filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
    }
    return [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function runLiveKeywordIdeas(rawSeed: string): Promise<{
  seed: string;
  suggestions: LiveKeywordSuggestion[];
}> {
  const seed = rawSeed.trim();
  if (!seed) {
    throw new Error('กรุณากรอกคำตั้งต้น (Seed Keyword)');
  }

  const queries: Array<{ q: string; group: 'core' | 'aeo' | 'commercial' }> = [
    { q: seed, group: 'core' },
    { q: `${seed} คืออะไร`, group: 'aeo' },
    { q: `${seed} ดีไหม`, group: 'aeo' },
    { q: `${seed} วิธี`, group: 'aeo' },
    { q: `${seed} ปกติไหม`, group: 'aeo' },
    { q: `${seed} กี่วัน`, group: 'aeo' },
    { q: `${seed} ราคา`, group: 'commercial' },
    { q: `${seed} รีวิว`, group: 'commercial' },
    { q: `${seed} ยี่ห้อไหนดี`, group: 'commercial' },
    { q: `${seed} ที่ไหนดี`, group: 'commercial' },
  ];

  const results = await Promise.all(
    queries.map(async (item) => ({
      group: item.group,
      list: await fetchGoogleSuggest(item.q),
    }))
  );

  const seen = new Set<string>();
  const suggestions: LiveKeywordSuggestion[] = [];

  for (const r of results) {
    for (const kw of r.list) {
      const clean = kw.trim();
      const norm = clean.toLowerCase();
      if (!clean || seen.has(norm)) continue;
      seen.add(norm);
      const { intent, isAeoQuestion } = classifyIntent(clean);
      suggestions.push({
        keyword: clean,
        intent,
        isAeoQuestion,
        sourceGroup: r.group,
      });
    }
  }

  // Fallback templates if Google Suggest is rate-limited/unreachable
  if (suggestions.length === 0) {
    const fallbacks: Array<{ kw: string; group: 'core' | 'aeo' | 'commercial' }> = [
      { kw: `${seed} คืออะไร`, group: 'aeo' },
      { kw: `${seed} ดีไหม`, group: 'aeo' },
      { kw: `วิธีเลือก ${seed}`, group: 'aeo' },
      { kw: `${seed} ผลข้างเคียง`, group: 'aeo' },
      { kw: `${seed} ราคา`, group: 'commercial' },
      { kw: `รีวิว ${seed}`, group: 'commercial' },
      { kw: `${seed} ที่ไหนดี`, group: 'commercial' },
    ];
    for (const f of fallbacks) {
      const { intent, isAeoQuestion } = classifyIntent(f.kw);
      suggestions.push({ keyword: f.kw, intent, isAeoQuestion, sourceGroup: f.group });
    }
  }

  return { seed, suggestions };
}

// Vercel Serverless Function Handler (GET /api/keyword-ideas?seed=...)
export default async function handler(
  req: { query?: Record<string, string | string[] | undefined> },
  res: { status: (code: number) => { json: (body: unknown) => void }; setHeader: (k: string, v: string) => void }
) {
  res.setHeader('Cache-Control', 'no-store');
  const raw = req.query?.seed;
  const seed = Array.isArray(raw) ? raw[0] : raw;
  if (!seed || !seed.trim()) {
    return res.status(400).json({ ok: false, error: 'กรุณาระบุพารามิเตอร์ seed' });
  }
  try {
    const data = await runLiveKeywordIdeas(seed);
    return res.status(200).json({ ok: true, data });
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'ไม่สามารถดึงไอเดียคีย์เวิร์ดได้',
    });
  }
}
