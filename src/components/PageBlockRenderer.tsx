import React, { useEffect, useState } from 'react';
import {
  ExternalLink,
  Info,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  Image as ImageIcon,
  Globe,
  Code2,
} from 'lucide-react';
import { Card } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { CustomPageBlock } from '@/types/agency';

interface PageBlockRendererProps {
  block: CustomPageBlock;
  onToggleChecklist?: (blockId: string, itemId: string) => void;
  interactive?: boolean;
}

export function getColSpanClass(colSpan?: 4 | 6 | 8 | 12): string {
  switch (colSpan) {
    case 4:
      return 'col-span-12 md:col-span-4';
    case 6:
      return 'col-span-12 md:col-span-6';
    case 8:
      return 'col-span-12 md:col-span-8';
    case 12:
    default:
      return 'col-span-12';
  }
}

function getAlignClass(align?: 'left' | 'center' | 'right'): string {
  if (align === 'center') return 'text-center items-center justify-center';
  if (align === 'right') return 'text-right items-end justify-end';
  return 'text-left items-start justify-start';
}

function getPaddingClass(padding?: 'sm' | 'md' | 'lg'): string {
  if (padding === 'sm') return 'p-3';
  if (padding === 'lg') return 'p-7';
  return 'p-5';
}

function getRadiusClass(radius?: 'none' | 'md' | 'lg' | 'xl'): string {
  if (radius === 'none') return 'rounded-none';
  if (radius === 'md') return 'rounded-[10px]';
  if (radius === 'xl') return 'rounded-[22px]';
  return 'rounded-[15px]';
}

function getHeadingSizeClass(size?: 'sm' | 'md' | 'lg' | 'xl'): string {
  if (size === 'sm') return 'text-[16px]';
  if (size === 'lg') return 'text-[24px]';
  if (size === 'xl') return 'text-[30px]';
  return 'text-[20px]';
}

function getBodySizeClass(size?: 'sm' | 'md' | 'lg' | 'xl'): string {
  if (size === 'sm') return 'text-[12px]';
  if (size === 'lg') return 'text-[15.5px]';
  if (size === 'xl') return 'text-[18px]';
  return 'text-[13.5px]';
}

function normalizeEmbedUrl(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  // Convert standard YouTube watch URL to embed URL
  const ytMatch = trimmed.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (ytMatch) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`;
  }
  return trimmed;
}

function buildHtmlSrcDoc(rawCode: string, blockId: string): string {
  const autoResizeScript = `
<script>
(function(){
  function sendHeight(){
    try {
      var h = Math.max(
        document.documentElement.scrollHeight || 0,
        document.body ? document.body.scrollHeight : 0
      );
      window.parent.postMessage({ type: 'FASTFLOW_HTML_HEIGHT', blockId: ${JSON.stringify(blockId)}, height: h }, '*');
    } catch(e) {}
  }
  window.addEventListener('load', sendHeight);
  window.addEventListener('resize', sendHeight);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(sendHeight).observe(document.documentElement);
  }
  setTimeout(sendHeight, 120);
  setTimeout(sendHeight, 500);
})();
</script>`;

  const trimmed = rawCode.trim();
  const isFullDoc = /^<!doctype html/i.test(trimmed) || /^<html[\s>]/i.test(trimmed);
  if (isFullDoc) {
    return trimmed.includes('</body>')
      ? trimmed.replace('</body>', `${autoResizeScript}</body>`)
      : `${trimmed}${autoResizeScript}`;
  }

  return `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    font-family: 'Prompt', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    color: #28243A;
    background: transparent;
  }
</style>
</head>
<body>
${trimmed}
${autoResizeScript}
</body>
</html>`;
}

export const PageBlockRenderer: React.FC<PageBlockRendererProps> = ({
  block,
  onToggleChecklist,
  interactive = true,
}) => {
  const [openAccordionId, setOpenAccordionId] = useState<string | null>(
    block.type === 'accordion' ? block.items?.[0]?.id ?? null : null
  );
  const [autoHeight, setAutoHeight] = useState<number>(220);

  useEffect(() => {
    if (block.type !== 'html') return;
    const onMsg = (ev: MessageEvent) => {
      if (
        ev.data &&
        ev.data.type === 'FASTFLOW_HTML_HEIGHT' &&
        ev.data.blockId === block.id &&
        typeof ev.data.height === 'number' &&
        ev.data.height > 20
      ) {
        setAutoHeight(Math.min(Math.max(ev.data.height + 8, 80), 2400));
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [block.id, block.type]);

  const st = block.style ?? {};
  const alignCls = getAlignClass(st.align);
  const padCls = getPaddingClass(st.padding);
  const radCls = getRadiusClass(st.radius);
  const customBoxStyle: React.CSSProperties = {
    ...(st.bgColor ? { backgroundColor: st.bgColor } : {}),
    ...(st.textColor ? { color: st.textColor } : {}),
  };

  if (block.type === 'heading') {
    return (
      <div
        style={customBoxStyle}
        className={cn(
          'w-full transition-all',
          st.bgColor ? `${padCls} ${radCls} border border-[#ECE9F3]` : 'py-1',
          alignCls
        )}
      >
        <h2
          className={cn(
            'font-extrabold tracking-tight leading-snug',
            !st.textColor && 'text-[#28243A]',
            getHeadingSizeClass(st.fontSize)
          )}
        >
          {block.title || 'หัวข้อใหม่'}
        </h2>
        {block.content && (
          <p
            className={cn(
              'mt-1 leading-relaxed',
              !st.textColor && 'text-[#5E5A72]',
              getBodySizeClass(st.fontSize === 'xl' ? 'lg' : 'md')
            )}
          >
            {block.content}
          </p>
        )}
      </div>
    );
  }

  if (block.type === 'text') {
    return (
      <Card
        style={customBoxStyle}
        className={cn('h-full space-y-2', padCls, radCls, alignCls)}
      >
        {block.title && (
          <h3 className={cn('text-[15.5px] font-bold', !st.textColor && 'text-[#312166]')}>
            {block.title}
          </h3>
        )}
        <p
          className={cn(
            'leading-relaxed whitespace-pre-line',
            !st.textColor && 'text-[#28243A]',
            getBodySizeClass(st.fontSize)
          )}
        >
          {block.content || 'คลิกที่กล่องข้อความเพื่อแก้ไขเนื้อหา...'}
        </p>
      </Card>
    );
  }

  if (block.type === 'image') {
    return (
      <Card
        style={customBoxStyle}
        className={cn('h-full overflow-hidden flex flex-col', st.padding === 'sm' ? 'p-2' : 'p-3', radCls, alignCls)}
      >
        {block.imageUrl ? (
          <img
            src={block.imageUrl}
            alt={block.title || 'รูปภาพประกอบ'}
            className={cn('w-full object-cover max-h-[420px]', radCls)}
          />
        ) : (
          <div className="w-full h-44 rounded-[12px] bg-[#F5F1FD] border border-dashed border-[#C7B7F5] flex flex-col items-center justify-center gap-1.5 text-[#706C84]">
            <ImageIcon className="w-7 h-7 text-[#9B87D8]" />
            <span className="text-[12px] font-medium">ยังไม่ได้ใส่รูปภาพ — อัปโหลดหรือวางลิงก์รูปทางแถบซ้าย</span>
          </div>
        )}
        {(block.title || block.content) && (
          <div className={cn('pt-2.5 px-1 w-full', alignCls)}>
            {block.title && (
              <p className={cn('text-[13.5px] font-bold', !st.textColor && 'text-[#28243A]')}>
                {block.title}
              </p>
            )}
            {block.content && (
              <p className={cn('text-[12px] mt-0.5', !st.textColor && 'text-[#5E5A72]')}>
                {block.content}
              </p>
            )}
          </div>
        )}
      </Card>
    );
  }

  if (block.type === 'button') {
    const variant = block.buttonStyle ?? 'primary';
    const btnCls = cn(
      'inline-flex items-center gap-2 font-semibold transition-all shadow-xs',
      st.padding === 'sm'
        ? 'px-3.5 py-2 text-[12.5px]'
        : st.padding === 'lg'
        ? 'px-7 py-3.5 text-[15px]'
        : 'px-5 py-2.5 text-[13.5px]',
      radCls,
      variant === 'primary' && 'bg-[#402D7F] text-white hover:bg-[#312166]',
      variant === 'secondary' && 'bg-[#F2EDFC] text-[#402D7F] hover:bg-[#E7DFFC] border border-[#D9CCF7]',
      variant === 'outline' && 'bg-white text-[#402D7F] border-2 border-[#402D7F] hover:bg-[#FAF8FE]'
    );

    return (
      <div className={cn('w-full flex py-1', alignCls)}>
        {interactive && block.url ? (
          <a
            href={block.url}
            target="_blank"
            rel="noreferrer"
            style={st.bgColor ? { backgroundColor: st.bgColor, color: st.textColor || '#ffffff', borderColor: st.bgColor } : undefined}
            className={btnCls}
          >
            <span>{block.title || 'คลิกที่นี่'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        ) : (
          <span
            style={st.bgColor ? { backgroundColor: st.bgColor, color: st.textColor || '#ffffff', borderColor: st.bgColor } : undefined}
            className={btnCls}
          >
            <span>{block.title || 'ปุ่มกด (CTA)'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
    );
  }

  if (block.type === 'divider') {
    return (
      <div className={cn('w-full flex items-center gap-3', st.padding === 'lg' ? 'py-6' : st.padding === 'sm' ? 'py-1.5' : 'py-3')}>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[#D8CEF0] to-transparent" />
        {block.title && (
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B86A0]">
            {block.title}
          </span>
        )}
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[#D8CEF0] to-transparent" />
      </div>
    );
  }

  if (block.type === 'banner') {
    const tone = block.tone ?? 'purple';
    return (
      <div
        style={customBoxStyle}
        className={cn(
          'h-full border flex items-start gap-3',
          padCls,
          radCls,
          !st.bgColor && tone === 'purple' && 'bg-gradient-to-r from-[#F8F5FE] to-[#F2EDFC] border-[#DCD4F0] text-[#312166]',
          !st.bgColor && tone === 'success' && 'bg-[#39B982]/10 border-[#39B982]/30 text-[#1F7A53]',
          !st.bgColor && tone === 'warning' && 'bg-[#E9AC50]/12 border-[#E9AC50]/35 text-[#9A6516]',
          !st.bgColor && tone === 'danger' && 'bg-[#FFF5F7] border-[#F5C6D0] text-[#B83249]'
        )}
      >
        {tone === 'success' ? (
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
        ) : tone === 'warning' || tone === 'danger' ? (
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
        ) : (
          <Info className="w-5 h-5 shrink-0 mt-0.5" />
        )}
        <div className="space-y-1 flex-1 min-w-0">
          {block.title && <p className="text-[14.5px] font-bold">{block.title}</p>}
          {block.content && (
            <p className={cn('opacity-90 whitespace-pre-line leading-relaxed', getBodySizeClass(st.fontSize))}>
              {block.content}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (block.type === 'stats') {
    const items = block.items ?? [];
    return (
      <Card style={customBoxStyle} className={cn('h-full space-y-3', padCls, radCls)}>
        {block.title && (
          <h3 className={cn('text-[15px] font-bold', !st.textColor && 'text-[#28243A]')}>
            {block.title}
          </h3>
        )}
        <div
          className={cn(
            'grid gap-3',
            items.length <= 2 ? 'grid-cols-1 sm:grid-cols-2' : items.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 lg:grid-cols-4'
          )}
        >
          {items.map((it) => (
            <div
              key={it.id}
              className="p-3.5 rounded-[12px] bg-[#FAF8FE] border border-[#ECE9F3] flex flex-col justify-between"
            >
              <span className="text-[11.5px] font-semibold text-[#706C84]">{it.label || 'หัวข้อ'}</span>
              <span className="text-[22px] font-extrabold text-[#402D7F] mt-1">{it.value || '0'}</span>
              {it.content && <span className="text-[11px] text-[#5E5A72] mt-0.5">{it.content}</span>}
            </div>
          ))}
        </div>
      </Card>
    );
  }

  if (block.type === 'links') {
    return (
      <Card style={customBoxStyle} className={cn('h-full space-y-3', padCls, radCls)}>
        {block.title && (
          <h3 className={cn('text-[15px] font-bold', !st.textColor && 'text-[#28243A]')}>
            {block.title}
          </h3>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {(block.items ?? []).map((link) => (
            <a
              key={link.id}
              href={interactive ? link.url || '#' : undefined}
              onClick={!interactive ? (e) => e.preventDefault() : undefined}
              target="_blank"
              rel="noreferrer"
              className="p-3 rounded-[11px] border border-[#ECE9F3] bg-[#FAF8FE] hover:border-[#402D7F] hover:bg-[#F2EDFC]/60 transition-all flex items-center justify-between gap-2 text-[13px] font-semibold text-[#312166]"
            >
              <span className="truncate">{link.label || link.url || 'ลิงก์ใหม่'}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#402D7F]" />
            </a>
          ))}
        </div>
      </Card>
    );
  }

  if (block.type === 'checklist') {
    const items = block.items ?? [];
    const doneCount = items.filter((i) => i.done).length;
    return (
      <Card style={customBoxStyle} className={cn('h-full space-y-3', padCls, radCls)}>
        <div className="flex items-center justify-between gap-2">
          <h3 className={cn('text-[15px] font-bold', !st.textColor && 'text-[#28243A]')}>
            {block.title || 'เช็กลิสต์'}
          </h3>
          <span className="text-[12px] font-semibold text-[#402D7F] bg-[#F2EDFC] px-2.5 py-0.5 rounded-full">
            {doneCount}/{items.length} เสร็จแล้ว
          </span>
        </div>
        <div className="space-y-2">
          {items.map((it) => (
            <label
              key={it.id}
              onClick={!interactive ? (e) => e.preventDefault() : undefined}
              className="flex items-center gap-2.5 p-2.5 rounded-[10px] border border-[#ECE9F3] hover:bg-[#FAF8FE] cursor-pointer text-[13px]"
            >
              <input
                type="checkbox"
                checked={Boolean(it.done)}
                onChange={() => interactive && onToggleChecklist?.(block.id, it.id)}
                readOnly={!interactive}
                className="w-4 h-4 accent-[#402D7F] rounded"
              />
              <span className={cn(it.done && 'line-through text-[#8B86A0]')}>{it.label}</span>
            </label>
          ))}
        </div>
      </Card>
    );
  }

  if (block.type === 'accordion') {
    const items = block.items ?? [];
    return (
      <Card style={customBoxStyle} className={cn('h-full space-y-3', padCls, radCls)}>
        {block.title && (
          <h3 className={cn('text-[15px] font-bold', !st.textColor && 'text-[#28243A]')}>
            {block.title}
          </h3>
        )}
        <div className="space-y-2">
          {items.map((it) => {
            const isOpen = openAccordionId === it.id;
            return (
              <div key={it.id} className="rounded-[11px] border border-[#ECE9F3] overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setOpenAccordionId(isOpen ? null : it.id)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-[13px] font-semibold text-[#28243A] hover:bg-[#FAF8FE] cursor-pointer"
                >
                  <span>{it.label || 'คำถาม / หัวข้อ'}</span>
                  <ChevronDown
                    className={cn(
                      'w-4 h-4 text-[#402D7F] transition-transform shrink-0',
                      isOpen && 'rotate-180'
                    )}
                  />
                </button>
                {isOpen && (
                  <div className="px-3.5 pb-3 pt-1 text-[12.5px] text-[#5E5A72] border-t border-[#F4F1FA] whitespace-pre-line leading-relaxed">
                    {it.content || 'รายละเอียดคำตอบ...'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    );
  }

  if (block.type === 'embed') {
    const src = normalizeEmbedUrl(block.url);
    return (
      <Card style={customBoxStyle} className={cn('h-full space-y-2.5', padCls, radCls)}>
        {block.title && (
          <h3 className={cn('text-[14.5px] font-bold', !st.textColor && 'text-[#28243A]')}>
            {block.title}
          </h3>
        )}
        {src ? (
          <div className="w-full aspect-video rounded-[12px] overflow-hidden border border-[#ECE9F3] bg-[#FAF8FE]">
            <iframe
              src={src}
              title={block.title || 'Embedded content'}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="w-full h-44 rounded-[12px] bg-[#F5F1FD] border border-dashed border-[#C7B7F5] flex flex-col items-center justify-center gap-1.5 text-[#706C84]">
            <Globe className="w-7 h-7 text-[#9B87D8]" />
            <span className="text-[12px] font-medium">วางลิงก์ YouTube, Google Sheets, Looker Studio หรือ Figma ทางแถบซ้าย</span>
          </div>
        )}
      </Card>
    );
  }

  if (block.type === 'html') {
    const code = (block.content ?? '').trim();
    const resolvedHeight = st.height && st.height >= 60 ? st.height : autoHeight;
    return (
      <Card style={customBoxStyle} className={cn('h-full space-y-2', padCls, radCls)}>
        {block.title && (
          <h3 className={cn('text-[14.5px] font-bold', !st.textColor && 'text-[#28243A]')}>
            {block.title}
          </h3>
        )}
        {code ? (
          <div className={cn('w-full overflow-hidden rounded-[10px]', !interactive && 'pointer-events-none')}>
            <iframe
              title={block.title || 'Custom HTML Widget'}
              srcDoc={buildHtmlSrcDoc(code, block.id)}
              sandbox="allow-scripts allow-forms allow-popups allow-modals"
              style={{ height: `${resolvedHeight}px` }}
              className="w-full border-0 bg-transparent block"
            />
          </div>
        ) : (
          <div className="w-full h-36 rounded-[12px] bg-[#F5F1FD] border border-dashed border-[#C7B7F5] flex flex-col items-center justify-center gap-1.5 text-[#706C84]">
            <Code2 className="w-7 h-7 text-[#9B87D8]" />
            <span className="text-[12px] font-medium">วางโค้ด HTML / CSS / JavaScript ทางแถบซ้ายเพื่อรันใช้งานจริง</span>
          </div>
        )}
      </Card>
    );
  }

  return null;
};
