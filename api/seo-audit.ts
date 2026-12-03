export interface LiveAuditCheck {
  id: string;
  category: 'Technical' | 'On-Page' | 'AEO / AI' | 'Schema';
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface LiveSeoAuditResult {
  url: string;
  finalUrl: string;
  httpStatus: number;
  responseTimeMs: number;
  isHttps: boolean;
  overallScore: number;
  title: string;
  metaDescription: string;
  canonical: string;
  metaRobots: string;
  h1List: string[];
  h2Count: number;
  h3Count: number;
  imageTotal: number;
  imageMissingAlt: number;
  internalLinks: number;
  externalLinks: number;
  wordEstimate: number;
  schemaTypes: string[];
  hasLlmsTxt: boolean;
  blockedAiBots: string[];
  checks: LiveAuditCheck[];
}

const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended'];

function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '::1' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (/^127\.|^10\.|^192\.168\.|^169\.254\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  return false;
}

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function getMetaContent(html: string, attrName: 'name' | 'property', value: string): string {
  const re1 = new RegExp(
    `<meta[^>]*${attrName}=["']${value}["'][^>]*content=["']([^"']*)["'][^>]*>`,
    'i'
  );
  const re2 = new RegExp(
    `<meta[^>]*content=["']([^"']*)["'][^>]*${attrName}=["']${value}["'][^>]*>`,
    'i'
  );
  return (html.match(re1)?.[1] ?? html.match(re2)?.[1] ?? '').trim();
}

function extractSchemaTypes(html: string): string[] {
  const found = new Set<string>();
  const scriptRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;

  const collect = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(collect);
      return;
    }
    const obj = node as Record<string, unknown>;
    if (typeof obj['@type'] === 'string') {
      found.add(obj['@type']);
    } else if (Array.isArray(obj['@type'])) {
      obj['@type'].forEach((t) => {
        if (typeof t === 'string') found.add(t);
      });
    }
    if (Array.isArray(obj['@graph'])) {
      obj['@graph'].forEach(collect);
    }
    Object.values(obj).forEach((v) => {
      if (v && typeof v === 'object') collect(v);
    });
  };

  while ((m = scriptRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(m[1].trim());
      collect(parsed);
    } catch {
      // ignore malformed JSON-LD blocks
    }
  }
  return Array.from(found);
}

function detectBlockedAiBots(robotsTxt: string): string[] {
  if (!robotsTxt) return [];
  const blocked = new Set<string>();
  const lines = robotsTxt.split(/\r?\n/).map((l) => l.replace(/#.*$/, '').trim());
  let currentAgents: string[] = [];

  for (const line of lines) {
    if (!line) {
      currentAgents = [];
      continue;
    }
    const uaMatch = line.match(/^user-agent\s*:\s*(.+)$/i);
    if (uaMatch) {
      currentAgents.push(uaMatch[1].trim());
      continue;
    }
    const disallowMatch = line.match(/^disallow\s*:\s*(.*)$/i);
    if (disallowMatch && disallowMatch[1].trim() === '/') {
      for (const agent of currentAgents) {
        if (agent === '*') {
          AI_BOTS.forEach((b) => blocked.add(b));
        } else {
          for (const bot of AI_BOTS) {
            if (agent.toLowerCase() === bot.toLowerCase()) {
              blocked.add(bot);
            }
          }
        }
      }
    }
  }
  return Array.from(blocked);
}

async function safeFetchText(url: string, timeoutMs = 6000): Promise<{ ok: boolean; status: number; text: string; finalUrl: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'FastflowSEOAuditBot/1.0 (+https://fastflow.fastclick.co.th)',
        Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
      },
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text, finalUrl: res.url || url };
  } catch {
    return { ok: false, status: 0, text: '', finalUrl: url };
  } finally {
    clearTimeout(timer);
  }
}

export async function runLiveSeoAudit(rawUrl: string): Promise<LiveSeoAuditResult> {
  const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
  const parsedUrl = new URL(normalized);
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error('รองรับเฉพาะ URL ที่ขึ้นต้นด้วย http:// หรือ https://');
  }
  if (isPrivateHost(parsedUrl.hostname)) {
    throw new Error('ไม่อนุญาตให้สแกนที่อยู่เครือข่ายภายใน (Localhost / Private IP)');
  }

  const origin = parsedUrl.origin;
  const startedAt = Date.now();

  const [pageRes, robotsRes, llmsRes] = await Promise.all([
    safeFetchText(parsedUrl.toString(), 9000),
    safeFetchText(`${origin}/robots.txt`, 4500),
    safeFetchText(`${origin}/llms.txt`, 4500),
  ]);

  const responseTimeMs = Date.now() - startedAt;
  if (pageRes.status === 0) {
    throw new Error('ไม่สามารถเชื่อมต่อหน้าเว็บปลายทางได้ (Timeout หรือเว็บปลายทางปฏิเสธการเชื่อมต่อ)');
  }

  const html = pageRes.text;
  const isHttps = pageRes.finalUrl.startsWith('https://');
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim();
  const metaDescription = getMetaContent(html, 'name', 'description');
  const metaRobots = getMetaContent(html, 'name', 'robots');
  const canonical =
    html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i)?.[1] ??
    html.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*>/i)?.[1] ??
    '';

  const h1List = Array.from(html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi))
    .map((m) => stripTags(m[1]))
    .filter(Boolean);
  const h2Count = (html.match(/<h2[\s>]/gi) ?? []).length;
  const h3Count = (html.match(/<h3[\s>]/gi) ?? []).length;

  const imgTags = html.match(/<img\b[^>]*>/gi) ?? [];
  const imageTotal = imgTags.length;
  const imageMissingAlt = imgTags.filter((tag) => {
    const alt = tag.match(/\balt=["']([^"']*)["']/i)?.[1];
    return !alt || !alt.trim();
  }).length;

  const hrefs = Array.from(html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)).map((m) => m[1].trim());
  let internalLinks = 0;
  let externalLinks = 0;
  for (const href of hrefs) {
    if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      continue;
    }
    if (href.startsWith('/') || href.includes(parsedUrl.hostname)) {
      internalLinks++;
    } else if (/^https?:\/\//i.test(href)) {
      externalLinks++;
    }
  }

  const bodyHtml = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? html;
  const plainText = stripTags(bodyHtml);
  const enWords = (plainText.match(/[A-Za-z0-9]+/g) ?? []).length;
  const thaiChars = (plainText.match(/[\u0E00-\u0E7F]/g) ?? []).length;
  const wordEstimate = enWords + Math.round(thaiChars / 4.5);

  const schemaTypes = extractSchemaTypes(html);
  const hasLlmsTxt = llmsRes.ok && llmsRes.text.trim().length > 20 && !/<html/i.test(llmsRes.text.slice(0, 120));
  const blockedAiBots = robotsRes.ok ? detectBlockedAiBots(robotsRes.text) : [];

  const isNoIndex = /noindex/i.test(metaRobots);
  const hasRichSchema = schemaTypes.some((t) =>
    ['Article', 'BlogPosting', 'NewsArticle', 'FAQPage', 'Product', 'LocalBusiness', 'Organization'].includes(t)
  );
  const hasFaqSchema = schemaTypes.includes('FAQPage');

  const checks: LiveAuditCheck[] = [
    {
      id: 'http-status',
      category: 'Technical',
      label: 'สถานะหน้าเว็บ (HTTP & HTTPS)',
      status: pageRes.status >= 200 && pageRes.status < 300 && isHttps ? 'pass' : 'fail',
      detail: `HTTP ${pageRes.status} · ${isHttps ? 'HTTPS ปลอดภัย' : 'ไม่ใช่ HTTPS'} · โหลด HTML ${responseTimeMs} ms`,
    },
    {
      id: 'indexable',
      category: 'Technical',
      label: 'อนุญาตให้ Google Index (Meta Robots)',
      status: isNoIndex ? 'fail' : 'pass',
      detail: isNoIndex
        ? `พบคำสั่ง "${metaRobots}" — Google จะไม่นำหน้านี้ขึ้นแสดงผล!`
        : metaRobots
        ? `Meta Robots: ${metaRobots}`
        : 'ปกติ (อนุญาตให้ Index)',
    },
    {
      id: 'canonical',
      category: 'Technical',
      label: 'Canonical URL ชัดเจน',
      status: canonical ? 'pass' : 'warn',
      detail: canonical ? canonical : 'ไม่พบแท็ก Canonical (อาจเกิดปัญหา Duplicate URL)',
    },
    {
      id: 'title',
      category: 'On-Page',
      label: 'ความยาว Title Tag (35–65 ตัวอักษร)',
      status: title.length >= 35 && title.length <= 65 ? 'pass' : title.length > 0 ? 'warn' : 'fail',
      detail: title ? `"${title}" (${title.length} ตัวอักษร)` : 'ไม่พบแท็ก <title>',
    },
    {
      id: 'meta-desc',
      category: 'On-Page',
      label: 'Meta Description (110–165 ตัวอักษร)',
      status: metaDescription.length >= 110 && metaDescription.length <= 165 ? 'pass' : metaDescription.length > 0 ? 'warn' : 'fail',
      detail: metaDescription ? `ยาว ${metaDescription.length} ตัวอักษร` : 'ไม่พบ Meta Description — ทำให้ CTR ตก',
    },
    {
      id: 'headings',
      category: 'On-Page',
      label: 'โครงสร้างหัวข้อ H1 / H2 / H3',
      status: h1List.length === 1 && h2Count >= 2 ? 'pass' : h1List.length === 0 ? 'fail' : 'warn',
      detail: `H1: ${h1List.length} · H2: ${h2Count} · H3: ${h3Count}${h1List.length > 1 ? ' (มี H1 มากกว่า 1 จุด)' : ''}`,
    },
    {
      id: 'content-depth',
      category: 'On-Page',
      label: 'ความสมบูรณ์ของเนื้อหา (≥ 500 คำ)',
      status: wordEstimate >= 500 ? 'pass' : wordEstimate >= 250 ? 'warn' : 'fail',
      detail: `ประมาณ ${wordEstimate.toLocaleString()} คำ · Internal Links: ${internalLinks} · External Links: ${externalLinks}`,
    },
    {
      id: 'img-alt',
      category: 'On-Page',
      label: 'รูปภาพมี Alt Text ครบถ้วน',
      status: imageTotal === 0 ? 'warn' : imageMissingAlt === 0 ? 'pass' : imageMissingAlt <= 2 ? 'warn' : 'fail',
      detail:
        imageTotal === 0
          ? 'ไม่พบรูปภาพในหน้านี้'
          : `รูปทั้งหมด ${imageTotal} รูป · ขาด Alt Text ${imageMissingAlt} รูป`,
    },
    {
      id: 'schema-markup',
      category: 'Schema',
      label: 'Schema JSON-LD (Structured Data)',
      status: hasRichSchema ? 'pass' : schemaTypes.length > 0 ? 'warn' : 'fail',
      detail:
        schemaTypes.length > 0
          ? `พบ: ${schemaTypes.slice(0, 6).join(', ')}${hasFaqSchema ? ' (มี FAQPage ดีมากสำหรับ AEO!)' : ' (แนะนำเพิ่ม FAQPage / Article)'}`
          : 'ไม่พบ Schema JSON-LD เลย — แนะนำติด Article + FAQPage Schema ด่วน',
    },
    {
      id: 'ai-bots',
      category: 'AEO / AI',
      label: 'อนุญาตบอท AI เข้าเก็บข้อมูล (robots.txt)',
      status: blockedAiBots.length === 0 ? 'pass' : 'fail',
      detail:
        blockedAiBots.length === 0
          ? 'ไม่พบการบล็อก GPTBot / ClaudeBot / PerplexityBot / Google-Extended'
          : `พบบล็อกบอท AI ใน robots.txt: ${blockedAiBots.join(', ')} (ทำให้ไม่ติด AI Overview / ChatGPT!)`,
    },
    {
      id: 'llms-txt',
      category: 'AEO / AI',
      label: 'ไฟล์ llms.txt สำหรับ AI Crawler',
      status: hasLlmsTxt ? 'pass' : 'warn',
      detail: hasLlmsTxt
        ? `พบไฟล์ ${origin}/llms.txt พร้อมใช้งานแล้ว`
        : 'ยังไม่พบไฟล์ /llms.txt (แนะนำเพิ่มเพื่อช่วยให้ ChatGPT / Perplexity เข้าใจเว็บดีขึ้น)',
    },
  ];

  const pts = checks.reduce((s, c) => s + (c.status === 'pass' ? 1 : c.status === 'warn' ? 0.5 : 0), 0);
  const overallScore = Math.round((pts / checks.length) * 100);

  return {
    url: parsedUrl.toString(),
    finalUrl: pageRes.finalUrl,
    httpStatus: pageRes.status,
    responseTimeMs,
    isHttps,
    overallScore,
    title,
    metaDescription,
    canonical,
    metaRobots,
    h1List,
    h2Count,
    h3Count,
    imageTotal,
    imageMissingAlt,
    internalLinks,
    externalLinks,
    wordEstimate,
    schemaTypes,
    hasLlmsTxt,
    blockedAiBots,
    checks,
  };
}

// Vercel Serverless Function Handler (GET /api/seo-audit?url=...)
export default async function handler(
  req: { method?: string; query?: Record<string, string | string[] | undefined> },
  res: { status: (code: number) => { json: (body: unknown) => void }; setHeader: (k: string, v: string) => void }
) {
  res.setHeader('Cache-Control', 'no-store');
  const raw = req.query?.url;
  const targetUrl = Array.isArray(raw) ? raw[0] : raw;
  if (!targetUrl || !targetUrl.trim()) {
    return res.status(400).json({ ok: false, error: 'กรุณาระบุพารามิเตอร์ url' });
  }
  try {
    const result = await runLiveSeoAudit(targetUrl);
    return res.status(200).json({ ok: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'ไม่สามารถสแกน URL ได้';
    return res.status(400).json({ ok: false, error: message });
  }
}
