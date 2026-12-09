export interface UptimeCheckTarget {
  id: string;
  url: string;
}

export interface UptimeCheckResult {
  id: string;
  url: string;
  ok: boolean;
  httpStatus: number;
  responseTimeMs: number;
  dailyStatus: 'ok' | 'warning' | 'down';
}

function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '::1' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (/^127\.|^10\.|^192\.168\.|^169\.254\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  return false;
}

async function pingSingleSite(target: UptimeCheckTarget): Promise<UptimeCheckResult> {
  const raw = (target.url || '').trim();
  const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const startedAt = Date.now();

  try {
    const parsed = new URL(normalized);
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || isPrivateHost(parsed.hostname)) {
      return { id: target.id, url: raw, ok: false, httpStatus: 0, responseTimeMs: 0, dailyStatus: 'warning' };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);

    try {
      const res = await fetch(parsed.toString(), {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'FastflowUptimeBot/1.0 (+https://fastflow.fastclick.co.th)',
          Accept: 'text/html,*/*;q=0.8',
        },
      });
      clearTimeout(timer);
      const ms = Date.now() - startedAt;

      if (res.status >= 200 && res.status < 400) {
        return {
          id: target.id,
          url: parsed.toString(),
          ok: true,
          httpStatus: res.status,
          responseTimeMs: ms,
          dailyStatus: ms >= 3000 ? 'warning' : 'ok',
        };
      }
      if (res.status === 401 || res.status === 403 || res.status === 429) {
        // WAF/Cloudflare challenge — server is online
        return {
          id: target.id,
          url: parsed.toString(),
          ok: true,
          httpStatus: res.status,
          responseTimeMs: ms,
          dailyStatus: 'warning',
        };
      }
      return {
        id: target.id,
        url: parsed.toString(),
        ok: false,
        httpStatus: res.status,
        responseTimeMs: ms,
        dailyStatus: 'down',
      };
    } catch {
      clearTimeout(timer);
      return {
        id: target.id,
        url: parsed.toString(),
        ok: false,
        httpStatus: 0,
        responseTimeMs: Date.now() - startedAt,
        dailyStatus: 'down',
      };
    }
  } catch {
    return { id: target.id, url: raw, ok: false, httpStatus: 0, responseTimeMs: 0, dailyStatus: 'warning' };
  }
}

export async function runBatchUptimeCheck(targets: UptimeCheckTarget[]): Promise<UptimeCheckResult[]> {
  const safeTargets = targets.slice(0, 60);
  return Promise.all(safeTargets.map(pingSingleSite));
}

// Vercel Serverless Function Handler (POST /api/check-uptime)
export default async function handler(
  req: { method?: string; body?: unknown },
  res: { status: (code: number) => { json: (body: unknown) => void }; setHeader: (k: string, v: string) => void }
) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const targets = (body as { targets?: UptimeCheckTarget[] })?.targets;
    if (!Array.isArray(targets) || targets.length === 0) {
      return res.status(400).json({ ok: false, error: 'กรุณาส่งรายการเว็บไซต์ที่ต้องการตรวจสอบ' });
    }
    const results = await runBatchUptimeCheck(targets);
    return res.status(200).json({ ok: true, results });
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'ไม่สามารถตรวจสอบสถานะเว็บไซต์ได้',
    });
  }
}
