import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Globe,
  ShieldCheck,
  Server,
  Activity,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  FileCheck,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Tabs,
  statusTone,
} from '@/components/ui';
import { daysUntil, formatCurrency, formatDate, thLabel } from '@/lib/utils';
import type { Website } from '@/types/agency';

export const WebsitesPage: React.FC = () => {
  const { db, canAccessClient, addWebsite, updateWebsite, pushToast } = useAgency();
  const [searchParams, setSearchParams] = useSearchParams();

  const visibleWebsites = db.websites.filter((w) => canAccessClient(w.clientId));
  const [selectedId, setSelectedId] = useState<string>(visibleWebsites[0]?.id ?? '');
  const [detailTab, setDetailTab] = useState('monitor');
  const [createOpen, setCreateOpen] = useState(false);

  const [clientId, setClientId] = useState(db.clients[0]?.id ?? '');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('https://');
  const [websiteType, setWebsiteType] = useState('เว็บไซต์บริษัท');
  const [cms, setCms] = useState('WordPress');
  const [responsibleId, setResponsibleId] = useState(db.employees.find((e) => e.department === 'Website Development')?.id ?? db.employees[0]?.id ?? '');
  const [domainExpiry, setDomainExpiry] = useState('2027-11-27');
  const [hostingProvider, setHostingProvider] = useState('Cloudways');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setCreateOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const selectedSite = visibleWebsites.find((w) => w.id === selectedId) ?? visibleWebsites[0] ?? null;

  const healthyCount = visibleWebsites.filter((w) => w.health === 'Healthy').length;
  const warningCount = visibleWebsites.filter((w) => w.health === 'Warning').length;
  const criticalCount = visibleWebsites.filter((w) => w.health === 'Critical' || w.health === 'Offline').length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) return;
    const domainName = url.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    addWebsite({
      clientId,
      name,
      url,
      websiteType,
      cms,
      responsibleId,
      health: 'Healthy',
      monitor: {
        isOnline: true,
        httpStatus: 200,
        uptimePercent: 100,
        responseTimeMs: 210,
        sslValidUntil: domainExpiry,
        lastDowntime: 'ไม่มีประวัติล่ม',
      },
      domain: {
        domainName,
        registrar: 'Cloudflare',
        registrationDate: new Date().toISOString().slice(0, 10),
        expirationDate: domainExpiry,
        annualCost: 950,
        autoRenewal: true,
      },
      hosting: {
        provider: hostingProvider,
        packageName: 'Managed Cloud 2GB',
        serverIp: '159.65.10.22',
        startDate: new Date().toISOString().slice(0, 10),
        expirationDate: domainExpiry,
        cost: 1500,
        billingCycle: 'Monthly',
        storageUsedGb: 5,
        storageTotalGb: 50,
      },
      maintenance: {
        lastInspection: new Date().toISOString().slice(0, 10),
        nextInspection: '2026-12-27',
        wpUpdated: true,
        pluginsUpdated: true,
        themeUpdated: true,
        backupStatus: 'Verified',
        securityScore: 95,
        performanceScore: 90,
      },
      launchChecklist: [
        'ตั้งค่าโดเมน',
        'ตั้งค่าโฮสติ้ง',
        'ติดตั้ง WordPress / CMS',
        'ติดตั้งธีม',
        'ติดตั้งปลั๊กอินจำเป็น',
        'ออกแบบหน้าเว็บไซต์',
        'ทดสอบการแสดงผลมือถือ',
        'ตั้งค่า SEO พื้นฐาน',
        'ปรับความเร็วเว็บไซต์',
        'ตั้งค่าความปลอดภัย SSL',
        'ตรวจสอบ QA รอบสุดท้าย',
        'เปิดใช้งานเว็บไซต์จริง',
      ].map((label, i) => ({ id: `wc-new-${i}`, label, done: i < 2 })),
      contentCollector: [
        { id: 'cc-new-1', section: 'ข้อความหน้าแรกและจุดขาย', status: 'Missing', note: 'รอลูกค้าส่งบรีฟ' },
        { id: 'cc-new-2', section: 'ภาพสินค้า / บริการ', status: 'Missing', note: 'รอถ่ายภาพ' },
        { id: 'cc-new-3', section: 'หน้าเกี่ยวกับเราและข้อมูลติดต่อ', status: 'Partial', note: 'ได้รับที่อยู่แล้ว' },
      ],
    });
    setCreateOpen(false);
    setName('');
    setUrl('https://');
  };

  const runHealthPing = (site: Website) => {
    const ms = Math.floor(180 + Math.random() * 140);
    updateWebsite(site.id, {
      monitor: { ...site.monitor, isOnline: true, httpStatus: 200, responseTimeMs: ms },
    });
    pushToast('ตรวจสอบสถานะสำเร็จ', `${site.domain.domainName} ตอบสนอง HTTP 200 ใน ${ms}ms`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="จัดการเว็บไซต์ลูกค้า"
        description="ติดตามสถานะออนไลน์ SSL วันหมดอายุโดเมนและโฮสติ้ง การบำรุงรักษา และเช็กลิสต์ก่อนเปิดเว็บ"
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> เพิ่มเว็บไซต์
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="เว็บไซต์ที่ดูแลทั้งหมด" value={db.websites.length} icon={<Globe className="w-5 h-5" />} accent="purple" />
        <StatCard label="สถานะปกติ" value={healthyCount} icon={<CheckCircle2 className="w-5 h-5" />} accent="success" />
        <StatCard label="ต้องเฝ้าระวัง" value={warningCount} icon={<AlertTriangle className="w-5 h-5" />} accent="warning" />
        <StatCard label="วิกฤต / ออฟไลน์" value={criticalCount} icon={<Activity className="w-5 h-5" />} accent="danger" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-3">
          {visibleWebsites.map((site) => {
            const client = db.clients.find((c) => c.id === site.clientId);
            const active = selectedSite?.id === site.id;
            const domDays = daysUntil(site.domain.expirationDate);
            return (
              <Card
                key={site.id}
                onClick={() => setSelectedId(site.id)}
                className={`p-4 cursor-pointer transition-all space-y-2.5 ${
                  active ? 'border-[#402D7F] ring-2 ring-[#402D7F]/15 bg-[#F8F6FD]/60' : 'hover:border-[#C7B7F5]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#402D7F]">{client?.brandName}</p>
                    <h3 className="text-[14.5px] font-bold text-[#28243A] truncate">{site.name}</h3>
                    <p className="text-[11.5px] text-[#5E5A72] truncate">{site.domain.domainName}</p>
                  </div>
                  <Badge tone={statusTone(site.health)}>{thLabel(site.health)}</Badge>
                </div>
                <div className="flex items-center justify-between text-[11.5px] text-[#5E5A72] pt-2 border-t border-[#F1EEF7]">
                  <span>Uptime {site.monitor.uptimePercent}%</span>
                  <span>{site.monitor.responseTimeMs} ms</span>
                  <span className={domDays <= 20 ? 'text-[#E87586] font-semibold' : ''}>
                    โดเมนเหลือ {domDays} วัน
                  </span>
                </div>
              </Card>
            );
          })}
        </div>

        {selectedSite && (
          <Card className="lg:col-span-8 p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F1EEF7]">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[18px] font-bold text-[#28243A]">{selectedSite.name}</h2>
                  <Badge tone={statusTone(selectedSite.health)}>{thLabel(selectedSite.health)}</Badge>
                </div>
                <a
                  href={selectedSite.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[12.5px] text-[#402D7F] hover:underline mt-0.5"
                >
                  {selectedSite.url} <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <Button size="sm" variant="secondary" onClick={() => runHealthPing(selectedSite)}>
                <RefreshCw className="w-3.5 h-3.5" /> ตรวจสอบสถานะตอนนี้
              </Button>
            </div>

            <Tabs
              active={detailTab}
              onChange={setDetailTab}
              tabs={[
                { id: 'monitor', label: 'สถานะ / โดเมน / โฮสติ้ง' },
                { id: 'maintenance', label: 'การบำรุงรักษา' },
                { id: 'checklist', label: 'เช็กลิสต์เปิดเว็บ' },
                { id: 'content', label: 'ติดตามข้อมูลลงเว็บ' },
              ]}
            />

            {detailTab === 'monitor' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-[11px] bg-[#F8F6FD]">
                    <p className="text-[11px] text-[#5E5A72]">สถานะ HTTP</p>
                    <p className="text-[16px] font-bold text-[#39B982] mt-0.5">{selectedSite.monitor.httpStatus} OK</p>
                  </div>
                  <div className="p-3 rounded-[11px] bg-[#F8F6FD]">
                    <p className="text-[11px] text-[#5E5A72]">Uptime (90 วัน)</p>
                    <p className="text-[16px] font-bold text-[#28243A] mt-0.5">{selectedSite.monitor.uptimePercent}%</p>
                  </div>
                  <div className="p-3 rounded-[11px] bg-[#F8F6FD]">
                    <p className="text-[11px] text-[#5E5A72]">ความเร็วตอบสนอง</p>
                    <p className="text-[16px] font-bold text-[#312166] mt-0.5">{selectedSite.monitor.responseTimeMs} ms</p>
                  </div>
                  <div className="p-3 rounded-[11px] bg-[#F8F6FD]">
                    <p className="text-[11px] text-[#5E5A72]">SSL หมดอายุ</p>
                    <p className="text-[13.5px] font-bold text-[#28243A] mt-1">{formatDate(selectedSite.monitor.sslValidUntil)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-[12px] border border-[#ECE9F3] space-y-2 text-[12.5px]">
                    <h4 className="font-semibold text-[#28243A] flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-[#402D7F]" /> ข้อมูลโดเมน (Domain)
                    </h4>
                    <div className="flex justify-between"><span className="text-[#5E5A72]">ชื่อโดเมน</span><span className="font-medium">{selectedSite.domain.domainName}</span></div>
                    <div className="flex justify-between"><span className="text-[#5E5A72]">ผู้ให้บริการ</span><span>{selectedSite.domain.registrar}</span></div>
                    <div className="flex justify-between">
                      <span className="text-[#5E5A72]">วันหมดอายุ</span>
                      <span className={daysUntil(selectedSite.domain.expirationDate) <= 20 ? 'text-[#E87586] font-semibold' : 'font-medium'}>
                        {formatDate(selectedSite.domain.expirationDate)} ({daysUntil(selectedSite.domain.expirationDate)} วัน)
                      </span>
                    </div>
                    <div className="flex justify-between"><span className="text-[#5E5A72]">ค่าต่ออายุรายปี</span><span>{formatCurrency(selectedSite.domain.annualCost)}/ปี</span></div>
                    <div className="flex justify-between items-center pt-1">
                      <span className="text-[#5E5A72]">ต่ออายุอัตโนมัติ</span>
                      <Badge tone={selectedSite.domain.autoRenewal ? 'success' : 'danger'}>
                        {selectedSite.domain.autoRenewal ? 'เปิดใช้งาน' : 'ปิดอยู่'}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-4 rounded-[12px] border border-[#ECE9F3] space-y-2 text-[12.5px]">
                    <h4 className="font-semibold text-[#28243A] flex items-center gap-1.5">
                      <Server className="w-4 h-4 text-[#402D7F]" /> ข้อมูลโฮสติ้ง (Hosting)
                    </h4>
                    <div className="flex justify-between"><span className="text-[#5E5A72]">ผู้ให้บริการ</span><span className="font-medium">{selectedSite.hosting.provider}</span></div>
                    <div className="flex justify-between"><span className="text-[#5E5A72]">แพ็กเกจ</span><span>{selectedSite.hosting.packageName}</span></div>
                    <div className="flex justify-between"><span className="text-[#5E5A72]">Server IP</span><span className="font-mono text-[11.5px]">{selectedSite.hosting.serverIp}</span></div>
                    <div className="flex justify-between"><span className="text-[#5E5A72]">วันต่ออายุ</span><span>{formatDate(selectedSite.hosting.expirationDate)}</span></div>
                    <div className="pt-1 space-y-1">
                      <div className="flex justify-between text-[11.5px]">
                        <span className="text-[#5E5A72]">พื้นที่ใช้งาน</span>
                        <span>{selectedSite.hosting.storageUsedGb} / {selectedSite.hosting.storageTotalGb} GB</span>
                      </div>
                      <ProgressBar
                        value={Math.round((selectedSite.hosting.storageUsedGb / selectedSite.hosting.storageTotalGb) * 100)}
                        color={selectedSite.hosting.storageUsedGb / selectedSite.hosting.storageTotalGb > 0.85 ? '#E87586' : '#402D7F'}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {detailTab === 'maintenance' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-[12px] bg-[#F8F6FD]">
                    <p className="text-[11.5px] text-[#5E5A72]">คะแนนความปลอดภัย</p>
                    <p className="text-[22px] font-bold text-[#39B982]">{selectedSite.maintenance.securityScore}/100</p>
                  </div>
                  <div className="p-3.5 rounded-[12px] bg-[#F8F6FD]">
                    <p className="text-[11.5px] text-[#5E5A72]">คะแนนความเร็ว</p>
                    <p className="text-[22px] font-bold text-[#402D7F]">{selectedSite.maintenance.performanceScore}/100</p>
                  </div>
                  <div className="p-3.5 rounded-[12px] bg-[#F8F6FD]">
                    <p className="text-[11.5px] text-[#5E5A72]">การสำรองข้อมูล (Backup)</p>
                    <div className="mt-1.5"><Badge tone={statusTone(selectedSite.maintenance.backupStatus)}>{thLabel(selectedSite.maintenance.backupStatus)}</Badge></div>
                  </div>
                </div>

                <div className="p-4 rounded-[12px] border border-[#ECE9F3] space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[13.5px] font-semibold flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#402D7F]" /> รายการตรวจเช็ก CMS ({selectedSite.cms})
                    </h4>
                    <Button
                      size="sm"
                      onClick={() => {
                        updateWebsite(selectedSite.id, {
                          health: 'Healthy',
                          maintenance: {
                            ...selectedSite.maintenance,
                            wpUpdated: true,
                            pluginsUpdated: true,
                            themeUpdated: true,
                            backupStatus: 'Verified',
                            lastInspection: new Date().toISOString().slice(0, 10),
                          },
                        });
                        pushToast('บันทึกการตรวจเช็กแล้ว', `${selectedSite.name} สถานะปกติ`);
                      }}
                    >
                      อัปเดตและตรวจเช็กครบแล้ว
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[12.5px]">
                    {[
                      { label: 'อัปเดต Core CMS', ok: selectedSite.maintenance.wpUpdated },
                      { label: 'อัปเดตปลั๊กอิน', ok: selectedSite.maintenance.pluginsUpdated },
                      { label: 'อัปเดตธีม', ok: selectedSite.maintenance.themeUpdated },
                    ].map((row) => (
                      <div key={row.label} className="p-3 rounded-lg bg-[#F8F6FD] flex items-center justify-between">
                        <span>{row.label}</span>
                        <Badge tone={row.ok ? 'success' : 'warning'}>{row.ok ? 'เรียบร้อย' : 'รอดำเนินการ'}</Badge>
                      </div>
                    ))}
                  </div>
                  <p className="text-[12px] text-[#5E5A72]">
                    ตรวจล่าสุด: <strong>{formatDate(selectedSite.maintenance.lastInspection)}</strong> · รอบถัดไป: <strong>{formatDate(selectedSite.maintenance.nextInspection)}</strong>
                  </p>
                </div>
              </div>
            )}

            {detailTab === 'checklist' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="font-semibold text-[#28243A]">เช็กลิสต์ก่อนเปิดใช้งานเว็บไซต์ (12 ขั้นตอน)</span>
                  <span className="text-[#402D7F] font-semibold">
                    เสร็จแล้ว {selectedSite.launchChecklist.filter((i) => i.done).length} / {selectedSite.launchChecklist.length}
                  </span>
                </div>
                <ProgressBar
                  value={Math.round(
                    (selectedSite.launchChecklist.filter((i) => i.done).length / selectedSite.launchChecklist.length) * 100
                  )}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {selectedSite.launchChecklist.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#ECE9F3] hover:bg-[#F8F6FD] cursor-pointer text-[13px]"
                    >
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() =>
                          updateWebsite(selectedSite.id, {
                            launchChecklist: selectedSite.launchChecklist.map((c) =>
                              c.id === item.id ? { ...c, done: !c.done } : c
                            ),
                          })
                        }
                        className="accent-[#402D7F]"
                      />
                      <span className={item.done ? 'line-through text-[#706C84]' : 'text-[#28243A]'}>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {detailTab === 'content' && (
              <div className="space-y-3">
                <h4 className="text-[14px] font-semibold flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-[#402D7F]" /> ติดตามข้อมูลและรูปภาพจากลูกค้า
                </h4>
                <div className="divide-y divide-[#F1EEF7] border border-[#ECE9F3] rounded-[12px] overflow-hidden">
                  {selectedSite.contentCollector.map((cc) => (
                    <div key={cc.id} className="p-3.5 flex items-center justify-between gap-3 bg-white">
                      <div>
                        <p className="text-[13px] font-semibold text-[#28243A]">{cc.section}</p>
                        <p className="text-[11.5px] text-[#5E5A72]">{cc.note}</p>
                      </div>
                      <Select
                        value={cc.status}
                        onChange={(e) =>
                          updateWebsite(selectedSite.id, {
                            contentCollector: selectedSite.contentCollector.map((x) =>
                              x.id === cc.id ? { ...x, status: e.target.value as typeof cc.status } : x
                            ),
                          })
                        }
                        className="w-36 h-8 text-[12px]"
                      >
                        <option value="Collected">ครบแล้ว</option>
                        <option value="Partial">ได้บางส่วน</option>
                        <option value="Missing">ยังไม่ส่งข้อมูล</option>
                      </Select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        )}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="เพิ่มเว็บไซต์ลูกค้าใหม่">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="ลูกค้า" required>
              <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
                {db.clients.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="ชื่อเว็บไซต์" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="เช่น เว็บไซต์หลักของแบรนด์" />
            </FieldLabel>
            <FieldLabel label="URL เว็บไซต์" required>
              <Input value={url} onChange={(e) => setUrl(e.target.value)} required placeholder="https://example.co.th" />
            </FieldLabel>
            <FieldLabel label="ระบบ CMS / Stack">
              <Input value={cms} onChange={(e) => setCms(e.target.value)} placeholder="WordPress / Next.js / Shopify" />
            </FieldLabel>
            <FieldLabel label="ประเภทเว็บไซต์">
              <Select value={websiteType} onChange={(e) => setWebsiteType(e.target.value)}>
                <option>เว็บไซต์บริษัท</option>
                <option>อีคอมเมิร์ซ (E-Commerce)</option>
                <option>Lead Generation</option>
                <option>Landing Page</option>
              </Select>
            </FieldLabel>
            <FieldLabel label="ผู้ดูแลเว็บไซต์">
              <Select value={responsibleId} onChange={(e) => setResponsibleId(e.target.value)}>
                {db.employees.filter((e) => e.isActive).map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="ผู้ให้บริการโฮสติ้ง">
              <Input value={hostingProvider} onChange={(e) => setHostingProvider(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="วันหมดอายุโดเมน">
              <Input type="date" value={domainExpiry} onChange={(e) => setDomainExpiry(e.target.value)} />
            </FieldLabel>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>ยกเลิก</Button>
            <Button type="submit">เพิ่มเว็บไซต์</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
