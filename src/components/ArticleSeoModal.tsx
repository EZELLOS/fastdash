import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  SpellCheck,
  Wand2,
  FileText,
  Search,
  Link2,
  Check,
  Code2,
  Copy,
  ShieldCheck,
  Plus,
} from 'lucide-react';
import { Badge, Button, FieldLabel, Input, Modal } from '@/components/ui';
import {
  analyzeArticleSeoAeo,
  generateArticleFaqSchemaJsonLd,
  generateSmartEnglishSlug,
} from '@/lib/seoAnalyzer';
import { cn } from '@/lib/utils';
import type { ContentItem } from '@/types/agency';

interface ArticleSeoModalProps {
  open: boolean;
  item: ContentItem | null;
  domainName?: string;
  siblingArticles?: ContentItem[];
  onClose: () => void;
  onSave: (patch: Partial<ContentItem>) => void;
}

export const ArticleSeoModal: React.FC<ArticleSeoModalProps> = ({
  open,
  item,
  domainName,
  siblingArticles = [],
  onClose,
  onSave,
}) => {
  const [focusKeyword, setFocusKeyword] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [bodyContent, setBodyContent] = useState('');
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [generatingSlug, setGeneratingSlug] = useState(false);
  const [schemaCopied, setSchemaCopied] = useState(false);

  // Track which item ID is currently hydrated so auto-save never writes stale state
  const hydratedItemIdRef = useRef<string | null>(null);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  useEffect(() => {
    if (!open || !item) {
      hydratedItemIdRef.current = null;
      return;
    }
    if (hydratedItemIdRef.current === item.id) return;
    hydratedItemIdRef.current = item.id;
    setFocusKeyword(item.targetKeyword ?? '');
    setMetaTitle(item.metaTitle || item.topic || '');
    setSlug(item.slug ?? '');
    setMetaDescription(item.metaDescription || '');
    setBodyContent(item.bodyContent || '');
    setSaveState('saved');
  }, [item?.id, open]);

  const analysis = useMemo(
    () =>
      analyzeArticleSeoAeo({
        focusKeyword,
        metaTitle,
        metaDescription,
        bodyContent,
      }),
    [focusKeyword, metaTitle, metaDescription, bodyContent]
  );

  const schemaBundle = useMemo(
    () =>
      generateArticleFaqSchemaJsonLd({
        title: metaTitle || item?.topic || '',
        description: metaDescription,
        domainName,
        slug,
        bodyContent,
      }),
    [metaTitle, item?.topic, metaDescription, domainName, slug, bodyContent]
  );

  const suggestedInternalLinks = useMemo(() => {
    if (!siblingArticles || siblingArticles.length === 0) return [];
    const tokens = `${focusKeyword} ${metaTitle} ${item?.topic ?? ''}`
      .toLowerCase()
      .split(/[\s,./\-?!()]+/)
      .filter((t) => t.length >= 2);
    const cleanDomain = (domainName || 'example.co.th').replace(/^https?:\/\//, '').replace(/\/.*$/, '');

    return siblingArticles
      .map((sib) => {
        const hay = `${sib.topic} ${sib.targetKeyword}`.toLowerCase();
        const overlap = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
        const url = sib.slug
          ? `https://${cleanDomain}/${sib.slug}`
          : sib.articleUrl || `https://${cleanDomain}/`;
        return { sib, overlap, url };
      })
      .sort((a, b) => b.overlap - a.overlap)
      .slice(0, 5);
  }, [siblingArticles, focusKeyword, metaTitle, item?.topic, domainName]);

  const handleCopySchema = async () => {
    try {
      await navigator.clipboard.writeText(schemaBundle.scriptTag);
      setSchemaCopied(true);
      setTimeout(() => setSchemaCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleInsertInternalLink = (title: string, url: string) => {
    const mdLink = `\nอ่านเพิ่มเติม: [${title}](${url})`;
    setBodyContent((prev) => `${prev.trimEnd()}${mdLink}\n`);
  };

  // Auto-save debounced whenever any field changes
  useEffect(() => {
    if (!open || !item || hydratedItemIdRef.current !== item.id) return;
    setSaveState('saving');
    const timer = setTimeout(() => {
      onSaveRef.current({
        targetKeyword: focusKeyword.trim(),
        metaTitle: metaTitle.trim(),
        slug: slug.trim(),
        metaDescription: metaDescription.trim(),
        bodyContent,
        seoScore: analysis.seoScore,
        aeoScore: analysis.aeoScore,
      });
      setSaveState('saved');
    }, 350);
    return () => clearTimeout(timer);
  }, [open, item?.id, focusKeyword, metaTitle, slug, metaDescription, bodyContent, analysis.seoScore, analysis.aeoScore]);

  // Flush latest values immediately when closing via the top-right X button
  const handleCloseViaX = () => {
    if (item && hydratedItemIdRef.current === item.id) {
      onSaveRef.current({
        targetKeyword: focusKeyword.trim(),
        metaTitle: metaTitle.trim(),
        slug: slug.trim(),
        metaDescription: metaDescription.trim(),
        bodyContent,
        seoScore: analysis.seoScore,
        aeoScore: analysis.aeoScore,
      });
    }
    onClose();
  };

  const handleGenerateSlug = async () => {
    setGeneratingSlug(true);
    try {
      const generated = await generateSmartEnglishSlug(metaTitle || item?.topic || '', focusKeyword);
      if (generated) setSlug(generated);
    } finally {
      setGeneratingSlug(false);
    }
  };

  const sanitizeSlugInput = (val: string) =>
    val
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-{2,}/g, '-');

  const applyTypoFix = (wrong: string, correct: string) => {
    if (wrong.startsWith('เว้นวรรคซ้อน')) {
      setBodyContent((prev) => prev.replace(/ {2,}/g, ' '));
      return;
    }
    const re = new RegExp(wrong.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    setMetaTitle((prev) => prev.replace(re, correct));
    setMetaDescription((prev) => prev.replace(re, correct));
    setBodyContent((prev) => prev.replace(re, correct));
  };

  const applyAllTypoFixes = () => {
    let t = metaTitle;
    let d = metaDescription;
    let b = bodyContent;
    for (const typo of analysis.typos) {
      if (typo.wrong.startsWith('เว้นวรรคซ้อน')) {
        b = b.replace(/ {2,}/g, ' ');
      } else {
        const re = new RegExp(typo.wrong.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        t = t.replace(re, typo.correct);
        d = d.replace(re, typo.correct);
        b = b.replace(re, typo.correct);
      }
    }
    setMetaTitle(t);
    setMetaDescription(d);
    setBodyContent(b);
  };

  const scoreToneColor =
    analysis.overallScore >= 80
      ? 'text-[#238E60] bg-[#39B982]/14 border-[#39B982]/35'
      : analysis.overallScore >= 55
      ? 'text-[#B57B1F] bg-[#E9AC50]/16 border-[#E9AC50]/35'
      : 'text-[#C94B5F] bg-[#E87586]/14 border-[#E87586]/35';

  return (
    <Modal
      open={open && Boolean(item)}
      onClose={handleCloseViaX}
      closeOnBackdropClick={false}
      closeOnEscape={false}
      title="ตัวตรวจโครงสร้าง SEO / AEO & คำผิด (แบบ Rank Math)"
      subtitle={item?.topic || 'วางหรือพิมพ์เนื้อหาบทความ — บันทึกอัตโนมัติ ปิดหน้าต่างที่กากบาท (✕) มุมขวาบน'}
      size="xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Content & Meta Editor */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel label="Focus Keyword (คีย์เวิร์ดหลัก)">
              <Input
                value={focusKeyword}
                onChange={(e) => setFocusKeyword(e.target.value)}
                placeholder="เช่น ทำ SEO คืออะไร"
              />
            </FieldLabel>
            <FieldLabel label={`Meta Title (${metaTitle.length}/60)`}>
              <Input
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="หัวข้อที่แสดงบน Google"
              />
            </FieldLabel>
          </div>

          {/* URL Slug + Auto English Slug Generator */}
          <FieldLabel label="URL Slug (ภาษาอังกฤษกระชับสำหรับ SEO)">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Link2 className="w-3.5 h-3.5 text-[#8B86A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={slug}
                  onChange={(e) => setSlug(sanitizeSlugInput(e.target.value))}
                  placeholder="เช่น what-is-aeo-seo-guide"
                  className="pl-8 font-mono text-[12.5px]"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleGenerateSlug}
                disabled={generatingSlug}
                title="แปลและคิด Slug ภาษาอังกฤษสั้นกระชับจากหัวข้อและคีย์เวิร์ด"
              >
                <Wand2 className="w-3.5 h-3.5" /> {generatingSlug ? 'กำลังคิด...' : 'คิด Slug อัตโนมัติ'}
              </Button>
            </div>
          </FieldLabel>

          <FieldLabel label={`Meta Description (${metaDescription.length}/160)`}>
            <textarea
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              rows={2}
              placeholder="คำอธิบายสั้นๆ กระตุ้นการคลิกบนหน้าค้นหา Google (แนะนำ 120–160 ตัวอักษร)"
              className="w-full rounded-[10px] border border-[#E4DFF2] bg-white px-3 py-2 text-[12.5px] text-[#28243A] focus:outline-none focus:border-[#402D7F]"
            />
          </FieldLabel>

          {/* Google SERP Preview */}
          <div className="p-3 rounded-[12px] bg-[#FAF8FE] border border-[#ECE9F3] space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] text-[#5E5A72]">
              <Search className="w-3 h-3 text-[#402D7F]" />
              <span>ตัวอย่างการแสดงผลบน Google (SERP Preview)</span>
            </div>
            <p className="text-[11.5px] text-[#39B982] truncate font-mono">
              https://{domainName || 'example.co.th'}/{slug || 'your-article-slug'}
            </p>
            <p className="text-[14.5px] font-semibold text-[#1A0DAB] truncate">
              {metaTitle || item?.topic || 'หัวข้อบทความของคุณ'}
            </p>
            <p className="text-[12px] text-[#4D5156] line-clamp-2">
              {metaDescription || 'ใส่ Meta Description เพื่อดูตัวอย่างข้อความใต้ลิงก์บน Google...'}
            </p>
          </div>

          <FieldLabel label="เนื้อหาบทความ (รองรับ Markdown: # H1, ## H2, ### H3, - Bullet หรือวางจาก Google Docs)">
            <textarea
              value={bodyContent}
              onChange={(e) => setBodyContent(e.target.value)}
              rows={11}
              placeholder={'# หัวข้อหลัก (H1)\n\nสรุปคำตอบสั้นๆ ตรงประเด็น (Direct Answer) สำหรับ AI Overview...\n\n## หัวข้อย่อยที่ 1 (H2)\n- จุดสำคัญข้อที่ 1\n- จุดสำคัญข้อที่ 2\n\n## คำถามที่พบบ่อย (FAQ)\n### คำถามที่ 1 คืออะไร?\nคำตอบ...'}
              className="w-full rounded-[12px] border border-[#E4DFF2] bg-white p-3 text-[13px] leading-relaxed text-[#28243A] font-sans focus:outline-none focus:border-[#402D7F]"
            />
          </FieldLabel>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#5E5A72] bg-[#FAF8FE] px-3 py-2 rounded-[10px] border border-[#ECE9F3]">
            <span>คำโดยประมาณ: <strong className="text-[#28243A]">{analysis.wordEstimate.toLocaleString()} คำ</strong> ({analysis.charCount.toLocaleString()} ตัวอักษร)</span>
            <span>H1: <strong>{analysis.headingCounts.h1}</strong> · H2: <strong>{analysis.headingCounts.h2}</strong> · H3: <strong>{analysis.headingCounts.h3}</strong></span>
            <span>Density: <strong className="text-[#402D7F]">{analysis.keywordDensity}%</strong></span>
          </div>
        </div>

        {/* Right: Rank Math-style Live Score + Checklist + Thai Typo Checker */}
        <div className="lg:col-span-5 space-y-3.5 max-h-[68vh] overflow-y-auto pr-1">
          {/* Score Card */}
          <div className={cn('p-4 rounded-[14px] border flex items-center justify-between gap-3', scoreToneColor)}>
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-wide opacity-80">คะแนนรวม SEO / AEO</p>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-[32px] font-extrabold leading-none">{analysis.overallScore}</span>
                <span className="text-[13px] font-semibold opacity-75">/ 100</span>
              </div>
              <p className="text-[11.5px] mt-1 font-medium">
                SEO: {analysis.seoScore}% · AEO: {analysis.aeoScore}%
              </p>
            </div>
            <div className="text-right space-y-1">
              <Badge tone={analysis.overallScore >= 80 ? 'success' : analysis.overallScore >= 55 ? 'warning' : 'danger'}>
                {analysis.overallScore >= 80 ? 'พร้อมเผยแพร่' : analysis.overallScore >= 55 ? 'พอใช้ · ปรับเพิ่มได้' : 'ต้องปรับโครงสร้าง'}
              </Badge>
            </div>
          </div>

          {/* Thai Typo Checker Box */}
          <div className="p-3.5 rounded-[12px] border border-[#ECE9F3] bg-white space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-[12.5px] font-bold text-[#28243A] flex items-center gap-1.5">
                <SpellCheck className="w-4 h-4 text-[#402D7F]" /> ตรวจคำผิดภาษาไทยเบื้องต้น
              </h4>
              {analysis.typos.length > 0 ? (
                <Button size="sm" variant="secondary" onClick={applyAllTypoFixes}>
                  <Wand2 className="w-3 h-3" /> แก้ทั้งหมด ({analysis.typos.length})
                </Button>
              ) : (
                <Badge tone="success">ไม่พบคำผิด</Badge>
              )}
            </div>
            {analysis.typos.length > 0 && (
              <div className="space-y-1.5">
                {analysis.typos.map((typo) => (
                  <div
                    key={typo.wrong}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#FFF5F7] border border-[#F5C6D0] text-[12px]"
                  >
                    <span className="truncate">
                      <span className="line-through text-[#C94B5F] font-medium">{typo.wrong}</span>
                      {' → '}
                      <strong className="text-[#238E60]">{typo.correct}</strong>
                      <span className="text-[11px] text-[#706C84] ml-1">({typo.count} จุด)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => applyTypoFix(typo.wrong, typo.correct)}
                      className="px-2 py-0.5 rounded-md bg-white border border-[#E4DFF2] text-[11px] font-semibold text-[#402D7F] hover:bg-[#F2EDFC] cursor-pointer shrink-0"
                    >
                      แก้เลย
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SEO, AEO & E-E-A-T Checklist */}
          {(['SEO', 'AEO', 'EEAT', 'Readability'] as const).map((group) => {
            const items = analysis.checks.filter((c) => c.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group} className="p-3.5 rounded-[12px] border border-[#ECE9F3] bg-white space-y-2">
                <h4 className="text-[12.5px] font-bold text-[#312166] flex items-center gap-1.5">
                  {group === 'SEO' ? (
                    <FileText className="w-3.5 h-3.5 text-[#402D7F]" />
                  ) : group === 'EEAT' ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-[#39B982]" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-[#402D7F]" />
                  )}
                  {group === 'SEO'
                    ? 'เกณฑ์ SEO (แบบ Rank Math)'
                    : group === 'AEO'
                    ? 'เกณฑ์ AEO (Google AI Overview / ChatGPT)'
                    : group === 'EEAT'
                    ? 'เกณฑ์ E-E-A-T & กู้ Traffic (Core Update)'
                    : 'ความอ่านง่าย (Readability)'}
                </h4>
                <div className="space-y-1.5">
                  {items.map((chk) => (
                    <div key={chk.id} className="flex items-start gap-2 text-[12px]">
                      {chk.status === 'pass' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#39B982] shrink-0 mt-0.5" />
                      ) : chk.status === 'warn' ? (
                        <AlertTriangle className="w-4 h-4 text-[#E9AC50] shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#E87586] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-[#28243A] leading-snug">{chk.label}</p>
                        <p className="text-[11px] text-[#706C84]">{chk.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Internal Link Suggester */}
          {suggestedInternalLinks.length > 0 && (
            <div className="p-3.5 rounded-[12px] border border-[#ECE9F3] bg-white space-y-2">
              <h4 className="text-[12.5px] font-bold text-[#312166] flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#402D7F]" /> แนะนำ Internal Link ในเว็บเดียวกัน
              </h4>
              <div className="space-y-1.5">
                {suggestedInternalLinks.map(({ sib, url }) => (
                  <div
                    key={sib.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#FAF8FE] border border-[#ECE9F3] text-[11.5px]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#28243A] truncate">{sib.topic}</p>
                      <p className="text-[10.5px] text-[#706C84] truncate">{sib.targetKeyword || url}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInsertInternalLink(sib.topic, url)}
                      className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-white border border-[#E4DFF2] text-[11px] font-semibold text-[#402D7F] hover:bg-[#F2EDFC] cursor-pointer shrink-0"
                    >
                      <Plus className="w-3 h-3" /> แทรก
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 1-Click Schema JSON-LD Generator */}
          <div className="p-3.5 rounded-[12px] border border-[#ECE9F3] bg-[#FAF8FE] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-[12.5px] font-bold text-[#312166] flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-[#402D7F]" />
                Schema JSON-LD ({schemaBundle.faqCount > 0 ? `Article + FAQ ${schemaBundle.faqCount} ข้อ` : 'Article'})
              </h4>
              <Button size="sm" variant="secondary" onClick={handleCopySchema}>
                {schemaCopied ? <Check className="w-3.5 h-3.5 text-[#238E60]" /> : <Copy className="w-3.5 h-3.5" />}
                {schemaCopied ? 'คัดลอกโค้ดแล้ว' : 'คัดลอก Schema'}
              </Button>
            </div>
            <p className="text-[11px] text-[#5E5A72]">
              ก๊อปปี้ไปวางในช่อง Custom HTML / Rank Math Schema ของเว็บลูกค้า เพื่อดันติด AI Overview &amp; Rich Snippet
            </p>
          </div>
        </div>
      </div>

      {/* Subtle Auto-Save Status Bar (Close via top-right X only) */}
      <div className="flex items-center justify-between gap-2 pt-3 mt-4 border-t border-[#ECE9F3] text-[12px]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#238E60]">
          <Check className="w-3.5 h-3.5" />
          {saveState === 'saving' ? 'กำลังบันทึกอัตโนมัติ...' : 'บันทึกเนื้อหาและคะแนนอัตโนมัติแล้ว'}
        </span>
        <span className="text-[#706C84]">กดปุ่มกากบาท (✕) มุมขวาบนเพื่อปิดหน้าต่างนี้</span>
      </div>
    </Modal>
  );
};
