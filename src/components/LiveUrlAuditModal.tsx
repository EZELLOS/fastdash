import React, { useEffect, useState } from 'react';
import {
  Search,
  Globe,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
  Copy,
  Check,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { Badge, Button, Input, Modal } from '@/components/ui';
import { cn } from '@/lib/utils';

interface LiveAuditCheck {
  id: string;
  category: 'Technical' | 'On-Page' | 'AEO / AI' | 'Schema';
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

interface LiveSeoAuditResult {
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

interface LiveUrlAuditModalProps {
  open: boolean;
  initialUrl?: string;
  onClose: () => void;
}

export const LiveUrlAuditModal: React.FC<LiveUrlAuditModalProps> = ({
  open,
  initialUrl = '',
  onClose,
}) => {
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<LiveSeoAuditResult | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  useEffect(() => {
    if (open) {
      setUrlInput(initialUrl || '');
      setError('');
    }
  }, [open, initialUrl]);

  const handleAudit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const target = urlInput.trim();
    if (!target) {
      setError('กรุณากรอก URL หน้าเว็บที่ต้องการสแกน');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch(`/api/seo-audit?url=${encodeURIComponent(target)}`);
      const json = (await res.json()) as { ok: boolean; data?: LiveSeoAuditResult; error?: string };
      if (!json.ok || !json.data) {
        setError(json.error || 'ไม่สามารถสแกน URL นี้ได้');
        return;
      }
      setResult(json.data);
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อระบบสแกน URL');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyReport = async () => {
    if (!result) return;
    const fails = result.checks.filter((c) => c.status === 'fail');
    const warns = result.checks.filter((c) => c.status === 'warn');
    const lines = [
      `📊 รายงานตรวจ SEO & AEO: ${result.finalUrl}`,
      `คะแนนรวม: ${result.overallScore}/100 (HTTP ${result.httpStatus}, ${result.responseTimeMs}ms)`,
      `จำนวนคำ: ~${result.wordEstimate} คำ | H1: ${result.h1List.length}, H2: ${result.h2Count} | Schema: ${result.schemaTypes.join(', ') || 'ไม่พบ'}`,
      '',
      ...(fails.length > 0 ? ['❌ จุดที่ต้องแก้ด่วน:', ...fails.map((f) => `- ${f.label}: ${f.detail}`), ''] : []),
      ...(warns.length > 0 ? ['⚠️ จุดที่ควรปรับเพิ่ม:', ...warns.map((w) => `- ${w.label}: ${w.detail}`)] : []),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // ignore
    }
  };

  const sortedChecks = result
    ? [...result.checks].sort((a, b) => {
        const order = { fail: 0, warn: 1, pass: 2 };
        return order[a.status] - order[b.status];
      })
    : [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="สแกน URL เว็บจริง (Live SEO & AEO Audit)"
      subtitle="ตรวจจุดตายที่ทำให้ Traffic ตก: Title/Meta, H1, Schema JSON-LD, รูปขาด Alt, บอท AI ใน robots.txt และ llms.txt"
      size="xl"
    >
      <div className="space-y-4">
        <form onSubmit={handleAudit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Globe className="w-4 h-4 text-[#8B86A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="วาง URL หน้าเว็บลูกค้า เช่น https://example.co.th/blog/..."
              className="pl-9 h-10"
            />
          </div>
          <Button type="submit" disabled={loading} className="h-10 shrink-0">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {loading ? 'กำลังสแกนหน้าเว็บ...' : 'สแกนทันที'}
          </Button>
        </form>

        {error && (
          <div className="p-3 rounded-[11px] bg-[#FFF5F7] border border-[#F5C6D0] text-[#C94B5F] text-[12.5px] font-medium">
            {error}
          </div>
        )}

        {!result && !loading && !error && (
          <div className="p-8 rounded-[14px] bg-[#FAF8FE] border border-dashed border-[#DCD4F0] text-center space-y-2">
            <Sparkles className="w-7 h-7 text-[#402D7F] mx-auto" />
            <p className="text-[14px] font-semibold text-[#28243A]">วางลิงก์หน้าเว็บหรือหน้าบทความที่ Traffic ตก แล้วกดสแกนได้เลย</p>
            <p className="text-[12px] text-[#5E5A72]">
              ระบบจะตรวจทั้ง On-Page SEO, Schema JSON-LD, การบล็อกบอท AI (GPTBot / ClaudeBot / PerplexityBot) และไฟล์ llms.txt ให้อัตโนมัติ
            </p>
          </div>
        )}

        {result && (
          <div className="space-y-4">
            {/* Score & Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div
                className={cn(
                  'md:col-span-4 p-4 rounded-[14px] border flex items-center justify-between',
                  result.overallScore >= 80
                    ? 'bg-[#39B982]/12 border-[#39B982]/35 text-[#238E60]'
                    : result.overallScore >= 55
                    ? 'bg-[#E9AC50]/14 border-[#E9AC50]/35 text-[#B57B1F]'
                    : 'bg-[#E87586]/14 border-[#E87586]/35 text-[#C94B5F]'
                )}
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase opacity-80">SEO &amp; AEO Health</p>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-[32px] font-extrabold leading-none">{result.overallScore}</span>
                    <span className="text-[13px] font-semibold opacity-75">/ 100</span>
                  </div>
                </div>
                <Badge tone={result.overallScore >= 80 ? 'success' : result.overallScore >= 55 ? 'warning' : 'danger'}>
                  {result.overallScore >= 80 ? 'สุขภาพดี' : result.overallScore >= 55 ? 'ควรปรับปรุง' : 'ต้องแก้ด่วน'}
                </Badge>
              </div>

              <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-[12px] bg-[#FAF8FE] border border-[#ECE9F3]">
                  <p className="text-[11px] text-[#5E5A72]">HTTP / โหลด</p>
                  <p className="text-[14px] font-bold text-[#28243A] mt-0.5">
                    {result.httpStatus} · {result.responseTimeMs}ms
                  </p>
                </div>
                <div className="p-3 rounded-[12px] bg-[#FAF8FE] border border-[#ECE9F3]">
                  <p className="text-[11px] text-[#5E5A72]">เนื้อหา / หัวข้อ</p>
                  <p className="text-[14px] font-bold text-[#28243A] mt-0.5">
                    ~{result.wordEstimate} คำ
                  </p>
                </div>
                <div className="p-3 rounded-[12px] bg-[#FAF8FE] border border-[#ECE9F3]">
                  <p className="text-[11px] text-[#5E5A72]">Schema JSON-LD</p>
                  <p className="text-[14px] font-bold text-[#402D7F] mt-0.5">
                    {result.schemaTypes.length} ชนิด
                  </p>
                </div>
                <div className="p-3 rounded-[12px] bg-[#FAF8FE] border border-[#ECE9F3]">
                  <p className="text-[11px] text-[#5E5A72]">บอท AI / llms.txt</p>
                  <p className="text-[13px] font-bold mt-0.5">
                    {result.blockedAiBots.length > 0 ? (
                      <span className="text-[#C94B5F]">บล็อก {result.blockedAiBots.length} ตัว</span>
                    ) : (
                      <span className="text-[#238E60]">เปิดรับ AI</span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Target URL + Copy Report */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-[11px] bg-[#FAF8FE] border border-[#ECE9F3] text-[12px]">
              <a
                href={result.finalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[#402D7F] font-medium hover:underline truncate max-w-[70%]"
              >
                {result.finalUrl} <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <Button size="sm" variant="secondary" onClick={handleCopyReport}>
                {copiedReport ? <Check className="w-3.5 h-3.5 text-[#238E60]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedReport ? 'คัดลอกรายงานแล้ว' : 'คัดลอกรายงานส่งทีม/ลูกค้า'}
              </Button>
            </div>

            {/* Prioritized Checklist */}
            <div className="divide-y divide-[#F1EEF7] border border-[#ECE9F3] rounded-[13px] overflow-hidden max-h-[45vh] overflow-y-auto bg-white">
              {sortedChecks.map((chk) => (
                <div key={chk.id} className="p-3 flex items-start gap-2.5 hover:bg-[#FAF8FE]/60">
                  {chk.status === 'pass' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#39B982] shrink-0 mt-0.5" />
                  ) : chk.status === 'warn' ? (
                    <AlertTriangle className="w-4 h-4 text-[#E9AC50] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-[#E87586] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[12.5px] font-semibold text-[#28243A]">{chk.label}</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#F2EDFC] text-[#402D7F] text-[10px] font-semibold">
                        {chk.category}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#5E5A72] mt-0.5 break-words">{chk.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
