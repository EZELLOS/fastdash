import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ExternalLink, Pencil, FileText, Info, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import { Button, Card, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

export const CustomPageView: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { db, updateSettings } = useAgency();
  const navigate = useNavigate();

  const customPages = db.settings.siteControl?.customPages ?? [];
  const page = customPages.find((p) => p.slug === slug);

  if (!page) {
    return (
      <Card className="p-10 text-center space-y-3">
        <FileText className="w-8 h-8 text-[#C7B7F5] mx-auto" />
        <h2 className="text-[16px] font-bold text-[#28243A]">ไม่พบหน้าที่ต้องการ</h2>
        <p className="text-[12.5px] text-[#5E5A72]">หน้านี้อาจถูกลบหรือเปลี่ยน URL Slug แล้ว</p>
        <div className="flex justify-center gap-2 pt-2">
          <Button variant="outline" onClick={() => navigate('/')}>กลับหน้าหลัก</Button>
          <Button onClick={() => navigate('/settings')}>ไปที่ตัวสร้างหน้าเว็บ</Button>
        </div>
      </Card>
    );
  }

  const toggleChecklistItem = (blockId: string, itemId: string) => {
    const nextPages = customPages.map((p) => {
      if (p.id !== page.id) return p;
      return {
        ...p,
        blocks: p.blocks.map((b) => {
          if (b.id !== blockId) return b;
          return {
            ...b,
            items: (b.items ?? []).map((it) => (it.id === itemId ? { ...it, done: !it.done } : it)),
          };
        }),
      };
    });
    updateSettings({
      siteControl: {
        ...(db.settings.siteControl ?? {}),
        customPages: nextPages,
      },
    });
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <PageHeader
        title={page.title}
        description={page.subtitle || 'หน้าเพจที่สร้างจากตัวสร้างหน้าเว็บ (Page Builder)'}
        actions={
          <Button variant="secondary" onClick={() => navigate(`/settings?tab=builder&page=${page.id}`)}>
            <Pencil className="w-3.5 h-3.5" /> แก้ไขหน้านี้
          </Button>
        }
      />

      <div className="space-y-4">
        {page.blocks.length === 0 ? (
          <Card className="p-8 text-center text-[13px] text-[#706C84]">
            ยังไม่มีเนื้อหาในหน้านี้ — กดปุ่ม &quot;แก้ไขหน้านี้&quot; เพื่อเพิ่ม Block ได้เลยครับ
          </Card>
        ) : (
          page.blocks.map((block) => {
            if (block.type === 'heading') {
              return (
                <div key={block.id} className="pt-2">
                  <h2 className="text-[19px] font-bold text-[#28243A]">{block.title || 'หัวข้อ'}</h2>
                  {block.content && <p className="text-[13px] text-[#5E5A72] mt-0.5">{block.content}</p>}
                </div>
              );
            }

            if (block.type === 'text') {
              return (
                <Card key={block.id} className="p-5 space-y-2">
                  {block.title && <h3 className="text-[15px] font-bold text-[#312166]">{block.title}</h3>}
                  <p className="text-[13.5px] text-[#28243A] leading-relaxed whitespace-pre-line">
                    {block.content}
                  </p>
                </Card>
              );
            }

            if (block.type === 'banner') {
              const tone = block.tone ?? 'purple';
              return (
                <div
                  key={block.id}
                  className={cn(
                    'p-4 rounded-[14px] border flex items-start gap-3',
                    tone === 'purple' && 'bg-[#F8F6FD] border-[#DCD4F0] text-[#312166]',
                    tone === 'success' && 'bg-[#39B982]/10 border-[#39B982]/30 text-[#1F7A53]',
                    tone === 'warning' && 'bg-[#E9AC50]/12 border-[#E9AC50]/35 text-[#9A6516]',
                    tone === 'danger' && 'bg-[#FFF5F7] border-[#F5C6D0] text-[#B83249]'
                  )}
                >
                  {tone === 'success' ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  ) : tone === 'warning' || tone === 'danger' ? (
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-5 h-5 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    {block.title && <p className="text-[14px] font-bold">{block.title}</p>}
                    {block.content && <p className="text-[13px] opacity-90 whitespace-pre-line">{block.content}</p>}
                  </div>
                </div>
              );
            }

            if (block.type === 'links') {
              return (
                <Card key={block.id} className="p-5 space-y-3">
                  {block.title && <h3 className="text-[15px] font-bold text-[#28243A]">{block.title}</h3>}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {(block.items ?? []).map((link) => (
                      <a
                        key={link.id}
                        href={link.url || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="p-3 rounded-[11px] border border-[#ECE9F3] bg-[#FAF8FE] hover:border-[#402D7F] hover:bg-[#F2EDFC]/60 transition-all flex items-center justify-between gap-2 text-[13px] font-semibold text-[#312166]"
                      >
                        <span className="truncate">{link.label || link.url}</span>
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
                <Card key={block.id} className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-bold text-[#28243A]">{block.title || 'เช็กลิสต์'}</h3>
                    <span className="text-[12px] font-semibold text-[#402D7F]">
                      {doneCount}/{items.length} เสร็จแล้ว
                    </span>
                  </div>
                  <div className="space-y-2">
                    {items.map((it) => (
                      <label
                        key={it.id}
                        className="flex items-center gap-2.5 p-2.5 rounded-[10px] border border-[#ECE9F3] hover:bg-[#FAF8FE] cursor-pointer text-[13px]"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(it.done)}
                          onChange={() => toggleChecklistItem(block.id, it.id)}
                          className="accent-[#402D7F]"
                        />
                        <span className={it.done ? 'line-through text-[#8B86A0]' : 'text-[#28243A]'}>{it.label}</span>
                      </label>
                    ))}
                  </div>
                </Card>
              );
            }

            return null;
          })
        )}
      </div>
    </div>
  );
};
