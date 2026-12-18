import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Sparkles, FileText } from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import { PageBlockRenderer, getColSpanClass } from '@/components/PageBlockRenderer';
import { Button, Card, PageHeader } from '@/components/ui';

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
          <Button onClick={() => navigate('/settings?tab=builder')}>ไปที่ตัวสร้างหน้าเว็บ</Button>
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
          <Button onClick={() => navigate(`/builder/${page.id}`)}>
            <Sparkles className="w-3.5 h-3.5" /> แก้ไขด้วย Elementor
          </Button>
        }
      />

      {page.blocks.length === 0 ? (
        <Card className="p-10 text-center space-y-3 text-[#706C84]">
          <p className="text-[13.5px]">ยังไม่มีเนื้อหาในหน้านี้ — กดปุ่มด้านล่างเพื่อเปิดโหมดลากวางแบบ Elementor ได้เลยครับ</p>
          <Button onClick={() => navigate(`/builder/${page.id}`)}>
            <Sparkles className="w-3.5 h-3.5" /> เปิดตัวแก้ไขหน้าเว็บ (Elementor)
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-12 gap-4">
          {page.blocks.map((block) => (
            <div key={block.id} className={getColSpanClass(block.style?.colSpan)}>
              <PageBlockRenderer
                block={block}
                interactive={true}
                onToggleChecklist={toggleChecklistItem}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
