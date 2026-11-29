import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Globe,
  Mail,
  Phone,
  Copy,
  Check,
  Palette,
  FileText,
  Video,
  HardDrive,
  AlertCircle,
  Edit2,
  Share2,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import { Badge, Button, Card, FieldLabel, Input, Modal, ProgressBar, Tabs, Textarea, statusTone } from '@/components/ui';
import { formatDate, thLabel } from '@/lib/utils';

export const ClientDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { db, canAccessClient, updateClient, pushToast } = useAgency();

  const [tab, setTab] = useState('guideline');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const [eBrandName, setEBrandName] = useState('');
  const [eCompanyName, setECompanyName] = useState('');
  const [eContact, setEContact] = useState('');
  const [ePhone, setEPhone] = useState('');
  const [eEmail, setEEmail] = useState('');
  const [eLine, setELine] = useState('');
  const [eWeb, setEWeb] = useState('');
  const [eThaiFont, setEThaiFont] = useState('');
  const [eEnFont, setEEnFont] = useState('');
  const [eIdentity, setEIdentity] = useState('');
  const [eTone, setETone] = useState('');
  const [eRestrictions, setERestrictions] = useState('');
  const [eNotes, setENotes] = useState('');

  const client = db.clients.find((c) => c.id === id);

  const openEditProfile = () => {
    if (!client) return;
    setEBrandName(client.brandName);
    setECompanyName(client.companyName);
    setEContact(client.contactPerson);
    setEPhone(client.phone);
    setEEmail(client.email);
    setELine(client.lineContact);
    setEWeb(client.website);
    setEThaiFont(client.brandGuideline.thaiFont);
    setEEnFont(client.brandGuideline.englishFont);
    setEIdentity(client.brandGuideline.brandIdentity);
    setETone(client.brandGuideline.toneOfVoice);
    setERestrictions(client.brandGuideline.designRestrictions.join('\n'));
    setENotes(client.notes);
    setEditOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    updateClient(client.id, {
      brandName: eBrandName.trim() || client.brandName,
      companyName: eCompanyName.trim() || client.companyName,
      contactPerson: eContact,
      phone: ePhone,
      email: eEmail,
      lineContact: eLine,
      website: eWeb,
      notes: eNotes,
      brandGuideline: {
        ...client.brandGuideline,
        thaiFont: eThaiFont,
        englishFont: eEnFont,
        brandIdentity: eIdentity,
        toneOfVoice: eTone,
        designRestrictions: eRestrictions
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      },
    });
    setEditOpen(false);
  };

  if (!client || !canAccessClient(client.id)) {
    return (
      <Card className="p-10 text-center space-y-3">
        <p className="text-[16px] font-semibold">
          {!client ? 'ไม่พบข้อมูลลูกค้า' : 'คุณไม่มีสิทธิ์เข้าถึงข้อมูลลูกค้ารายนี้'}
        </p>
        <Button variant="outline" onClick={() => navigate('/clients')}>
          <ArrowLeft className="w-4 h-4" /> กลับหน้ารายชื่อลูกค้า
        </Button>
      </Card>
    );
  }

  const clientProjects = db.projects.filter((p) => p.clientId === client.id);
  const clientArtworks = db.artworks.filter((a) => a.clientId === client.id);
  const clientWebsites = db.websites.filter((w) => w.clientId === client.id);
  const clientContent = db.contentItems.filter((c) => c.clientId === client.id);
  const clientMeetings = db.meetings.filter((m) => m.clientId === client.id);
  const clientAssets = db.assets.filter((a) => a.clientId === client.id);

  const copyColor = (hex: string) => {
    navigator.clipboard?.writeText(hex);
    setCopiedHex(hex);
    pushToast(`คัดลอกรหัสสี ${hex} แล้ว`, undefined, 'info');
    setTimeout(() => setCopiedHex(null), 1500);
  };

  const allColors = [
    client.brandGuideline.primaryColor,
    client.brandGuideline.secondaryColor,
    ...client.brandGuideline.accentColors,
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Button variant="ghost" size="sm" onClick={() => navigate('/clients')}>
          <ArrowLeft className="w-4 h-4" /> กลับหน้ารายชื่อลูกค้า
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => navigate(`/portal/${client.id}`)}>
            <Share2 className="w-3.5 h-3.5" /> ส่งงานลูกค้า (เปิดพอร์ทัล)
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              navigator.clipboard?.writeText(`${window.location.origin}/portal/${client.id}`);
              pushToast(
                `คัดลอกลิงก์ส่งงาน ${client.brandName} แล้ว`,
                'ส่งลิงก์นี้ในแชท LINE ให้ลูกค้าตรวจงานได้เลย'
              );
            }}
          >
            <Copy className="w-3.5 h-3.5 text-[#402D7F]" /> คัดลอกลิงก์ส่งลูกค้า
          </Button>
          <Button variant="secondary" size="sm" onClick={openEditProfile}>
            <Edit2 className="w-3.5 h-3.5" /> แก้ไขข้อมูลและ Brand Guideline
          </Button>
        </div>
      </div>

      <Card className="p-6 bg-gradient-banner border-[#E7DFFC]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            {client.logoUrl ? (
              <img
                src={client.logoUrl}
                alt={client.brandName}
                className="h-16 w-16 rounded-[16px] object-cover border border-[#ECE9F3] bg-white shrink-0 shadow-soft-md"
              />
            ) : (
              <div
                style={{ backgroundColor: client.logoColor }}
                className="h-16 w-16 rounded-[16px] text-white font-bold text-[22px] flex items-center justify-center shrink-0 shadow-soft-md"
              >
                {client.brandName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-[24px] font-bold text-[#28243A]">{client.brandName}</h1>
                <Badge tone={statusTone(client.status)}>{thLabel(client.status)}</Badge>
              </div>
              <p className="text-[13.5px] text-[#5E5A72]">{client.companyName}</p>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {client.serviceTypes.map((srv) => (
                  <Badge key={srv} tone="purple">{srv}</Badge>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 bg-white/85 p-3.5 rounded-[14px] border border-[#ECE9F3]">
            <div className="px-3 text-center">
              <p className="text-[11px] text-[#5E5A72]">โปรเจกต์</p>
              <p className="text-[15px] font-bold text-[#28243A]">{clientProjects.length}</p>
            </div>
            <div className="px-3 border-l border-[#ECE9F3] text-center">
              <p className="text-[11px] text-[#5E5A72]">งานกราฟิก</p>
              <p className="text-[15px] font-bold text-[#28243A]">{clientArtworks.length}</p>
            </div>
            <div className="px-3 border-l border-[#ECE9F3] text-center">
              <p className="text-[11px] text-[#5E5A72]">เว็บไซต์</p>
              <p className="text-[15px] font-bold text-[#28243A]">{clientWebsites.length}</p>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#E7DFFC] flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] text-[#28243A]">
          <span><strong>ผู้ติดต่อ:</strong> {client.contactPerson}</span>
          <span className="flex items-center gap-1.5 text-[#5E5A72]"><Phone className="w-3.5 h-3.5 text-[#402D7F]" /> {client.phone}</span>
          <span className="flex items-center gap-1.5 text-[#5E5A72]"><Mail className="w-3.5 h-3.5 text-[#402D7F]" /> {client.email}</span>
          <span className="text-[#5E5A72]"><strong>LINE:</strong> {client.lineContact}</span>
          {client.website && (
            <a href={client.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[#402D7F] hover:underline">
              <Globe className="w-3.5 h-3.5" /> {client.website}
            </a>
          )}
        </div>
      </Card>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'guideline', label: 'Brand Guideline' },
          { id: 'projects', label: 'โปรเจกต์ทั้งหมด', count: clientProjects.length },
          { id: 'creative', label: 'กราฟิกและบทความ', count: clientArtworks.length + clientContent.length },
          { id: 'assets', label: 'ไฟล์ของลูกค้า', count: clientAssets.length },
          { id: 'history', label: 'ประชุมและเว็บไซต์', count: clientMeetings.length + clientWebsites.length },
        ]}
      />

      {tab === 'guideline' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="p-5 lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <Palette className="w-4.5 h-4.5 text-[#402D7F]" />
              <h2 className="text-[16px] font-semibold">ชุดสีประจำแบรนด์ (HEX / RGB / CMYK)</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {allColors.map((col, idx) => (
                <div key={idx} className="p-3 rounded-[12px] border border-[#ECE9F3] flex items-center gap-3.5 hover:border-[#C7B7F5]">
                  <div
                    style={{ backgroundColor: col.hex }}
                    className="h-14 w-14 rounded-[10px] shrink-0 border border-black/10 shadow-xs"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-[13.5px] font-semibold text-[#28243A] truncate">{col.name}</p>
                      <button
                        onClick={() => copyColor(col.hex)}
                        className="p-1 rounded-md text-[#5E5A72] hover:bg-[#F2EDFC] hover:text-[#402D7F] cursor-pointer"
                        title="คัดลอก HEX"
                      >
                        {copiedHex === col.hex ? <Check className="w-3.5 h-3.5 text-[#39B982]" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className="text-[11.5px] font-mono text-[#312166]">HEX: {col.hex}</p>
                    <p className="text-[11px] text-[#5E5A72]">RGB: {col.rgb}</p>
                    <p className="text-[11px] text-[#706C84]">CMYK: {col.cmyk}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#F1EEF7]">
              <div className="p-3.5 rounded-[12px] bg-[#F8F6FD]">
                <p className="text-[11px] font-semibold text-[#402D7F]">ฟอนต์ภาษาไทย</p>
                <p className="text-[16px] font-bold text-[#28243A] mt-1">{client.brandGuideline.thaiFont}</p>
                <p className="text-[11.5px] text-[#5E5A72] mt-0.5">น้ำหนัก: {client.brandGuideline.fontWeights}</p>
              </div>
              <div className="p-3.5 rounded-[12px] bg-[#F8F6FD]">
                <p className="text-[11px] font-semibold text-[#402D7F]">ฟอนต์ภาษาอังกฤษ</p>
                <p className="text-[16px] font-bold text-[#28243A] mt-1">{client.brandGuideline.englishFont}</p>
                <p className="text-[11.5px] text-[#5E5A72] mt-0.5">น้ำหนัก: {client.brandGuideline.fontWeights}</p>
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-4">
            <div>
              <h3 className="text-[14px] font-semibold text-[#28243A]">อัตลักษณ์แบรนด์ (Brand Identity)</h3>
              <p className="text-[13px] text-[#5E5A72] mt-1 leading-relaxed">{client.brandGuideline.brandIdentity}</p>
            </div>
            <div className="pt-3 border-t border-[#F1EEF7]">
              <h3 className="text-[14px] font-semibold text-[#28243A]">น้ำเสียงในการสื่อสาร (Tone of Voice)</h3>
              <p className="text-[13px] text-[#5E5A72] mt-1 leading-relaxed">{client.brandGuideline.toneOfVoice}</p>
            </div>
            <div className="pt-3 border-t border-[#F1EEF7]">
              <h3 className="text-[14px] font-semibold text-[#C94B5F] flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" /> ข้อห้ามในการออกแบบ
              </h3>
              <ul className="mt-2 space-y-1.5 text-[12.5px] text-[#5E5A72] list-disc pl-4">
                {client.brandGuideline.designRestrictions.length > 0 ? (
                  client.brandGuideline.designRestrictions.map((r, i) => <li key={i}>{r}</li>)
                ) : (
                  <li>ไม่มีข้อห้ามเพิ่มเติม</li>
                )}
              </ul>
            </div>
            <div className="pt-3 border-t border-[#F1EEF7]">
              <h3 className="text-[14px] font-semibold text-[#28243A]">บันทึกเพิ่มเติม</h3>
              <p className="text-[12.5px] text-[#5E5A72] mt-1">{client.notes || '—'}</p>
            </div>
          </Card>
        </div>
      )}

      {tab === 'projects' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {clientProjects.map((p) => (
            <Card key={p.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#28243A]">{p.name}</h3>
                  <p className="text-[12px] text-[#5E5A72]">{p.projectType} · {formatDate(p.startDate)} – {formatDate(p.endDate)}</p>
                </div>
                <Badge tone={statusTone(p.status)}>{thLabel(p.status)}</Badge>
              </div>
              <p className="text-[12.5px] text-[#5E5A72]">{p.description}</p>
              <div className="space-y-1">
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-[#5E5A72]">ความคืบหน้า</span>
                  <span className="font-semibold text-[#402D7F]">{p.progress}%</span>
                </div>
                <ProgressBar value={p.progress} />
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'creative' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5 space-y-3">
            <h3 className="text-[15px] font-semibold flex items-center gap-2"><Palette className="w-4 h-4 text-[#402D7F]" /> งานกราฟิก ({clientArtworks.length})</h3>
            {clientArtworks.map((a) => (
              <div key={a.id} className="p-3 rounded-[11px] bg-[#F8F6FD] flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-semibold text-[#28243A]">{a.name}</p>
                  <p className="text-[11.5px] text-[#5E5A72]">{a.dimensions} · แก้ไขแล้ว {a.usedRevisions}/{a.revisionQuota} ครั้ง</p>
                </div>
                <Badge tone={statusTone(a.status)}>{thLabel(a.status)}</Badge>
              </div>
            ))}
          </Card>
          <Card className="p-5 space-y-3">
            <h3 className="text-[15px] font-semibold flex items-center gap-2"><FileText className="w-4 h-4 text-[#402D7F]" /> แพลนบทความ ({clientContent.length})</h3>
            {clientContent.map((c) => (
              <div key={c.id} className="p-3 rounded-[11px] bg-[#F8F6FD] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#28243A] truncate">{c.topic}</p>
                  <p className="text-[11.5px] text-[#5E5A72]">{c.category} · {c.platform} · {formatDate(c.publishDate)}</p>
                </div>
                <Badge tone={statusTone(c.status)}>{thLabel(c.status)}</Badge>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'assets' && (
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[15px] font-semibold flex items-center gap-2"><HardDrive className="w-4 h-4 text-[#402D7F]" /> คลังไฟล์ของลูกค้า</h3>
            <Button variant="secondary" size="sm" onClick={() => navigate('/assets')}>เปิดคลังไฟล์กลาง</Button>
          </div>
          {clientAssets.length === 0 ? (
            <p className="text-[13px] text-[#706C84] py-6 text-center">ยังไม่มีไฟล์สำหรับลูกค้ารายนี้</p>
          ) : (
            <div className="divide-y divide-[#F1EEF7]">
              {clientAssets.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-semibold text-[#28243A]">{a.name}</p>
                    <p className="text-[11.5px] text-[#5E5A72]">{a.folder} · {a.fileSize} · อัปโหลด {formatDate(a.uploadedAt)}</p>
                  </div>
                  <Badge tone="purple">{a.category}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'history' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5 space-y-3">
            <h3 className="text-[15px] font-semibold flex items-center gap-2"><Video className="w-4 h-4 text-[#402D7F]" /> โน้ตและสรุปคุยงาน ({clientMeetings.length})</h3>
            {clientMeetings.map((m) => (
              <div key={m.id} className="p-3.5 rounded-[11px] bg-[#F8F6FD] space-y-1">
                <p className="text-[13.5px] font-semibold text-[#28243A]">{m.topic}</p>
                <p className="text-[11.5px] text-[#5E5A72]">{m.dateTime.replace('T', ' ')} · {m.location}</p>
                <p className="text-[12px] text-[#312166] mt-1">{m.aiSummary}</p>
              </div>
            ))}
          </Card>
          <Card className="p-5 space-y-3">
            <h3 className="text-[15px] font-semibold flex items-center gap-2"><Globe className="w-4 h-4 text-[#402D7F]" /> เว็บไซต์ที่ดูแล ({clientWebsites.length})</h3>
            {clientWebsites.map((w) => (
              <div key={w.id} className="p-3.5 rounded-[11px] bg-[#F8F6FD] flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13.5px] font-semibold text-[#28243A]">{w.name}</p>
                  <p className="text-[11.5px] text-[#5E5A72]">{w.url} · Uptime {w.monitor.uptimePercent}%</p>
                </div>
                <Badge tone={statusTone(w.health)}>{thLabel(w.health)}</Badge>
              </div>
            ))}
          </Card>
        </div>
      )}

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`แก้ไขข้อมูลและ Brand Guideline — ${client.brandName}`}
        size="lg"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="ชื่อแบรนด์" required>
              <Input value={eBrandName} onChange={(e) => setEBrandName(e.target.value)} required />
            </FieldLabel>
            <FieldLabel label="ชื่อบริษัท" required>
              <Input value={eCompanyName} onChange={(e) => setECompanyName(e.target.value)} required />
            </FieldLabel>
            <FieldLabel label="ผู้ติดต่อหลัก">
              <Input value={eContact} onChange={(e) => setEContact(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="เบอร์โทรศัพท์">
              <Input value={ePhone} onChange={(e) => setEPhone(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="อีเมล">
              <Input value={eEmail} onChange={(e) => setEEmail(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="LINE ติดต่อ">
              <Input value={eLine} onChange={(e) => setELine(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="เว็บไซต์">
              <Input value={eWeb} onChange={(e) => setEWeb(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="ฟอนต์ภาษาไทย">
              <Input value={eThaiFont} onChange={(e) => setEThaiFont(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="ฟอนต์ภาษาอังกฤษ">
              <Input value={eEnFont} onChange={(e) => setEEnFont(e.target.value)} />
            </FieldLabel>
          </div>
          <FieldLabel label="อัตลักษณ์แบรนด์ (Brand Identity)">
            <Textarea rows={2} value={eIdentity} onChange={(e) => setEIdentity(e.target.value)} />
          </FieldLabel>
          <FieldLabel label="น้ำเสียงในการสื่อสาร (Tone of Voice)">
            <Textarea rows={2} value={eTone} onChange={(e) => setETone(e.target.value)} />
          </FieldLabel>
          <FieldLabel label="ข้อห้ามในการออกแบบ (แยกข้อด้วยการขึ้นบรรทัดใหม่)">
            <Textarea rows={3} value={eRestrictions} onChange={(e) => setERestrictions(e.target.value)} />
          </FieldLabel>
          <FieldLabel label="บันทึกเพิ่มเติม">
            <Textarea rows={2} value={eNotes} onChange={(e) => setENotes(e.target.value)} />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>ยกเลิก</Button>
            <Button type="submit">บันทึกการแก้ไข</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
