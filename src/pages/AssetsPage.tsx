import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  FolderOpen,
  Download,
  Trash2,
  Copy,
  Image as ImageIcon,
  Wand2,
  KeyRound,
  Palette,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  FieldLabel,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
  statusTone,
} from '@/components/ui';
import type { AssetItem } from '@/types/agency';
import { formatCurrency, formatDate, thLabel } from '@/lib/utils';

export const AssetsPage: React.FC = () => {
  const { db, currentUser, addAsset, deleteAsset, pushToast } = useAgency();

  const [tab, setTab] = useState('library');
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('All');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteAssetTarget, setDeleteAssetTarget] = useState<AssetItem | null>(null);

  const [assetName, setAssetName] = useState('');
  const [assetClientId, setAssetClientId] = useState(db.clients[0]?.id ?? '');
  const [assetCategory, setAssetCategory] = useState<AssetItem['category']>('Logo');
  const [assetFolder, setAssetFolder] = useState('/Brand Assets');

  const [fnClient, setFnClient] = useState('AURABOTANICA');
  const [fnProject, setFnProject] = useState('Q4FESTIVE');
  const [fnType, setFnType] = useState('IG_POST');
  const [fnDim, setFnDim] = useState('1080x1350');
  const [fnVer, setFnVer] = useState('v01');
  const [fnExt, setFnExt] = useState('png');

  const [imgPreview, setImgPreview] = useState<string | null>(null);
  const [imgOrigSize, setImgOrigSize] = useState(0);
  const [imgNewSize, setImgNewSize] = useState(0);
  const [imgWidth, setImgWidth] = useState(1200);
  const [imgQuality, setImgQuality] = useState(0.8);
  const [compressedUrl, setCompressedUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const generatedFileName = `${fnClient}_${fnProject}_${fnType}_${fnDim}_${new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, '')}_${fnVer}.${fnExt}`.replace(/\s+/g, '_');

  const filteredAssets = useMemo(() => {
    return db.assets.filter((a) => {
      if (clientFilter !== 'All' && a.clientId !== clientFilter) return false;
      if (search && !a.name.toLowerCase().includes(search.toLowerCase()) && !a.folder.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [db.assets, clientFilter, search]);

  const handleUploadAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName.trim()) return;
    const ext = assetName.includes('.') ? assetName.split('.').pop()?.toUpperCase() ?? 'FILE' : 'FILE';
    addAsset({
      name: assetName,
      clientId: assetClientId || undefined,
      category: assetCategory,
      fileType: ext,
      fileSize: `${(Math.random() * 6 + 0.5).toFixed(1)} MB`,
      folder: assetFolder,
      uploadedBy: currentUser.fullName,
      accessLevel: 'Internal',
    });
    setUploadOpen(false);
    setAssetName('');
  };

  const handleImageFile = (file: File) => {
    setImgOrigSize(Math.round(file.size / 1024));
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setImgPreview(dataUrl);
      processCanvas(dataUrl, imgWidth, imgQuality);
    };
    reader.readAsDataURL(file);
  };

  const processCanvas = (src: string, targetW: number, quality: number) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, targetW / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const out = canvas.toDataURL('image/webp', quality);
      setCompressedUrl(out);
      const bytes = Math.round((out.length * 3) / 4);
      setImgNewSize(Math.round(bytes / 1024));
    };
    img.src = src;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="คลังไฟล์และเครื่องมือ"
        description="ศูนย์รวมไฟล์แบรนด์ เครื่องมือตั้งชื่อไฟล์และบีบอัดภาพ WebP อัตโนมัติ และจัดการลิขสิทธิ์ซอฟต์แวร์"
        actions={
          <Button onClick={() => setUploadOpen(true)}>
            <Plus className="w-4 h-4" /> อัปโหลดไฟล์
          </Button>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'library', label: 'คลังไฟล์กลาง', count: db.assets.length },
          { id: 'tools', label: 'เครื่องมือจัดการไฟล์และภาพ' },
          { id: 'brand', label: 'ศูนย์รวมสีและฟอนต์แบรนด์' },
          { id: 'licenses', label: 'ลิขสิทธิ์ซอฟต์แวร์', count: db.licenses.length },
        ]}
      />

      {tab === 'library' && (
        <div className="space-y-4">
          <Card className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-[#706C84] absolute left-3 top-3.5 sm:top-2.5" aria-hidden="true" />
              <Input
                aria-label="ค้นหาชื่อไฟล์หรือโฟลเดอร์"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อไฟล์หรือโฟลเดอร์..."
                className="pl-8"
              />
            </div>
            <Select
              aria-label="กรองตามโฟลเดอร์หรือลูกค้า"
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="w-full sm:w-48"
            >
              <option value="All">ทุกโฟลเดอร์และลูกค้า</option>
              {db.clients.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
            </Select>
          </Card>

          {/* Mobile Stacked Card View (< md) (5.2) */}
          <div className="md:hidden space-y-3">
            {filteredAssets.map((a) => (
              <Card key={a.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="h-9 w-9 rounded-lg bg-[#F2EDFC] text-[#402D7F] text-[11px] font-bold flex items-center justify-center shrink-0">
                      {a.fileType}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold text-[#28243A] break-words">{a.name}</p>
                      <p className="text-[12px] text-[#5E5A72] flex items-center gap-1 mt-0.5 truncate">
                        <FolderOpen className="w-3.5 h-3.5 text-[#706C84] shrink-0" aria-hidden="true" />
                        {a.folder}
                      </p>
                    </div>
                  </div>
                  <Badge tone="purple">{a.category}</Badge>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#F1EEF7] text-[12px] text-[#5E5A72]">
                  <span>{a.fileSize} · {a.uploadedBy} · {formatDate(a.uploadedAt)}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`ดาวน์โหลดไฟล์ ${a.name}`}
                      onClick={() => pushToast('กำลังดาวน์โหลดไฟล์', a.name, 'info')}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`ลบไฟล์ ${a.name}`}
                      onClick={() => setDeleteAssetTarget(a)}
                    >
                      <Trash2 className="w-4 h-4 text-[#B83249]" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop & Tablet Table View (md+) */}
          <Card className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[12px] font-semibold text-[#5E5A72]">
                    <th className="py-3 px-4">ชื่อไฟล์</th>
                    <th className="py-3 px-4">โฟลเดอร์</th>
                    <th className="py-3 px-4">หมวดหมู่</th>
                    <th className="py-3 px-4">ขนาด</th>
                    <th className="py-3 px-4">อัปโหลดโดย</th>
                    <th className="py-3 px-4 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EEF7] text-[13px]">
                  {filteredAssets.map((a) => (
                    <tr key={a.id} className="hover:bg-[#F8F6FD]/60">
                      <td className="py-3.5 px-4 font-semibold text-[#28243A] flex items-center gap-2.5">
                        <span className="h-8 w-8 rounded-lg bg-[#F2EDFC] text-[#402D7F] text-[11px] font-bold flex items-center justify-center shrink-0">
                          {a.fileType}
                        </span>
                        <span className="truncate max-w-xs">{a.name}</span>
                      </td>
                      <td className="py-3.5 px-4 text-[#5E5A72] text-[12px]">
                        <span className="inline-flex items-center gap-1"><FolderOpen className="w-3.5 h-3.5 text-[#706C84]" aria-hidden="true" /> {a.folder}</span>
                      </td>
                      <td className="py-3.5 px-4"><Badge tone="purple">{a.category}</Badge></td>
                      <td className="py-3.5 px-4 text-[#5E5A72]">{a.fileSize}</td>
                      <td className="py-3.5 px-4 text-[#5E5A72] text-[12px]">{a.uploadedBy} · {formatDate(a.uploadedAt)}</td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`ดาวน์โหลดไฟล์ ${a.name}`}
                            title="ดาวน์โหลดไฟล์"
                            onClick={() => pushToast('กำลังดาวน์โหลดไฟล์', a.name, 'info')}
                          >
                            <Download className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`ลบไฟล์ ${a.name}`}
                            title="ลบไฟล์"
                            onClick={() => setDeleteAssetTarget(a)}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-[#B83249]" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <ConfirmDialog
            open={!!deleteAssetTarget}
            onClose={() => setDeleteAssetTarget(null)}
            onConfirm={() => {
              if (deleteAssetTarget) deleteAsset(deleteAssetTarget.id);
            }}
            title="ยืนยันการลบไฟล์"
            description={
              deleteAssetTarget
                ? `ต้องการลบไฟล์ "${deleteAssetTarget.name}" ออกจากคลังไฟล์กลางใช่หรือไม่?`
                : ''
            }
            confirmLabel="ลบไฟล์"
            variant="danger"
          />
        </div>
      )}

      {tab === 'tools' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Wand2 className="w-4.5 h-4.5 text-[#402D7F]" />
              <h3 className="text-[15px] font-semibold">เครื่องมือตั้งชื่อไฟล์มาตรฐานเอเจนซี</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FieldLabel label="รหัสลูกค้า"><Input value={fnClient} onChange={(e) => setFnClient(e.target.value.toUpperCase())} /></FieldLabel>
              <FieldLabel label="โปรเจกต์ / แคมเปญ"><Input value={fnProject} onChange={(e) => setFnProject(e.target.value.toUpperCase())} /></FieldLabel>
              <FieldLabel label="ประเภทชิ้นงาน"><Input value={fnType} onChange={(e) => setFnType(e.target.value.toUpperCase())} /></FieldLabel>
              <FieldLabel label="ขนาดภาพ"><Input value={fnDim} onChange={(e) => setFnDim(e.target.value)} /></FieldLabel>
              <FieldLabel label="เวอร์ชัน"><Input value={fnVer} onChange={(e) => setFnVer(e.target.value)} /></FieldLabel>
              <FieldLabel label="นามสกุลไฟล์">
                <Select value={fnExt} onChange={(e) => setFnExt(e.target.value)}>
                  <option>png</option>
                  <option>webp</option>
                  <option>jpg</option>
                  <option>pdf</option>
                  <option>mp4</option>
                  <option>psd</option>
                </Select>
              </FieldLabel>
            </div>
            <div className="p-3.5 rounded-[11px] bg-[#F2EDFC] border border-[#E7DFFC] flex items-center justify-between gap-2">
              <code className="text-[12.5px] font-semibold text-[#312166] break-all">{generatedFileName}</code>
              <Button
                size="sm"
                onClick={() => {
                  navigator.clipboard?.writeText(generatedFileName);
                  pushToast('คัดลอกชื่อไฟล์แล้ว', generatedFileName, 'info');
                }}
              >
                <Copy className="w-3.5 h-3.5" /> คัดลอก
              </Button>
            </div>
          </Card>

          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4.5 h-4.5 text-[#402D7F]" />
              <h3 className="text-[15px] font-semibold">ย่อขนาดและบีบอัดภาพเป็น WebP</h3>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleImageFile(e.target.files[0])}
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#C7B7F5] rounded-[12px] p-6 text-center bg-[#F8F6FD] hover:bg-[#F2EDFC]/60 cursor-pointer transition-colors"
            >
              <p className="text-[13px] font-semibold text-[#312166]">คลิกเพื่อเลือกไฟล์ภาพ PNG / JPG</p>
              <p className="text-[11.5px] text-[#5E5A72] mt-1">ประมวลผลในเบราว์เซอร์ทันที รวดเร็วและปลอดภัย</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FieldLabel label={`ความกว้างสูงสุด (${imgWidth}px)`}>
                <Input
                  type="number"
                  value={imgWidth}
                  onChange={(e) => {
                    const w = Number(e.target.value) || 800;
                    setImgWidth(w);
                    if (imgPreview) processCanvas(imgPreview, w, imgQuality);
                  }}
                />
              </FieldLabel>
              <FieldLabel label={`คุณภาพ WebP (${Math.round(imgQuality * 100)}%)`}>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={imgQuality}
                  onChange={(e) => {
                    const q = Number(e.target.value);
                    setImgQuality(q);
                    if (imgPreview) processCanvas(imgPreview, imgWidth, q);
                  }}
                  className="w-full accent-[#402D7F] mt-2"
                />
              </FieldLabel>
            </div>
            {compressedUrl && (
              <div className="p-3.5 rounded-[11px] bg-[#39B982]/10 border border-[#39B982]/25 flex items-center justify-between gap-3">
                <div className="text-[12.5px]">
                  <p className="font-semibold text-[#238E60]">แปลงเป็น WebP เรียบร้อย!</p>
                  <p className="text-[#5E5A72]">{imgOrigSize} KB → <strong>{imgNewSize} KB</strong></p>
                </div>
                <a
                  href={compressedUrl}
                  download={`optimized_${imgWidth}px.webp`}
                  className="px-3 py-1.5 rounded-lg bg-[#39B982] text-white text-[12px] font-medium hover:opacity-90"
                >
                  ดาวน์โหลด WebP
                </a>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'brand' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {db.clients.map((c) => (
            <Card key={c.id} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div style={{ backgroundColor: c.logoColor }} className="h-9 w-9 rounded-xl text-white font-bold flex items-center justify-center text-xs">
                    {c.brandName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-[15px] font-semibold text-[#28243A]">{c.brandName}</h3>
                    <p className="text-[11.5px] text-[#5E5A72]">{c.brandGuideline.thaiFont} / {c.brandGuideline.englishFont}</p>
                  </div>
                </div>
                <Palette className="w-4 h-4 text-[#402D7F]" />
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {[c.brandGuideline.primaryColor, c.brandGuideline.secondaryColor, ...c.brandGuideline.accentColors].map((col, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      navigator.clipboard?.writeText(col.hex);
                      pushToast(`คัดลอก ${col.hex} แล้ว`, col.name, 'info');
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#ECE9F3] hover:border-[#402D7F] text-[11.5px] cursor-pointer"
                  >
                    <span style={{ backgroundColor: col.hex }} className="h-3.5 w-3.5 rounded-full border border-black/10" />
                    <span className="font-mono">{col.hex}</span>
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'licenses' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[11.5px] font-semibold text-[#5E5A72]">
                  <th className="py-3 px-4">ซอฟต์แวร์ / เครื่องมือ</th>
                  <th className="py-3 px-4">ประเภท</th>
                  <th className="py-3 px-4">จำนวนสิทธิ์</th>
                  <th className="py-3 px-4">ค่าใช้จ่าย/เดือน</th>
                  <th className="py-3 px-4">วันหมดอายุ</th>
                  <th className="py-3 px-4">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EEF7] text-[13px]">
                {db.licenses.map((lic) => (
                  <tr key={lic.id} className="hover:bg-[#F8F6FD]/60">
                    <td className="py-3.5 px-4 font-semibold text-[#28243A] flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-[#402D7F]" /> {lic.name}
                    </td>
                    <td className="py-3.5 px-4"><Badge tone="purple">{lic.type}</Badge></td>
                    <td className="py-3.5 px-4">{lic.seats} ที่นั่ง</td>
                    <td className="py-3.5 px-4 font-semibold">{formatCurrency(lic.monthlyCost)}</td>
                    <td className="py-3.5 px-4 text-[#5E5A72]">{formatDate(lic.expirationDate)}</td>
                    <td className="py-3.5 px-4"><Badge tone={statusTone(lic.status)}>{thLabel(lic.status)}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="อัปโหลดไฟล์เข้าคลังกลาง">
        <form onSubmit={handleUploadAsset} className="space-y-4">
          <FieldLabel label="ชื่อไฟล์" required>
            <Input value={assetName} onChange={(e) => setAssetName(e.target.value)} required placeholder="เช่น Brand_Logo_Dark.svg" />
          </FieldLabel>
          <div className="grid grid-cols-2 gap-4">
            <FieldLabel label="โฟลเดอร์ลูกค้า">
              <Select value={assetClientId} onChange={(e) => setAssetClientId(e.target.value)}>
                <option value="">ไฟล์ส่วนกลางบริษัท</option>
                {db.clients.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="หมวดหมู่">
              <Select value={assetCategory} onChange={(e) => setAssetCategory(e.target.value as AssetItem['category'])}>
                <option>Logo</option>
                <option>Product Image</option>
                <option>Brand Guideline</option>
                <option>Font</option>
                <option>Design Template</option>
                <option>Stock Asset</option>
                <option>Document</option>
              </Select>
            </FieldLabel>
          </div>
          <FieldLabel label="ตำแหน่งโฟลเดอร์">
            <Input value={assetFolder} onChange={(e) => setAssetFolder(e.target.value)} />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>ยกเลิก</Button>
            <Button type="submit">อัปโหลด</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
