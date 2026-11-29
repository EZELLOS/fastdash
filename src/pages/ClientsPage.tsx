import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Globe,
  Mail,
  Phone,
  ArrowUpRight,
  Archive,
  Users,
  ShieldCheck,
  Edit2,
  Upload,
  Copy,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  FieldLabel,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
  statusTone,
} from '@/components/ui';
import type { Client, ServiceType } from '@/types/agency';
import { thLabel } from '@/lib/utils';

const SERVICE_TYPES: ServiceType[] = [
  'Graphic Design',
  'Video Production',
  'Website Development',
  'SEO',
  'AEO',
  'Digital Marketing',
];

export const ClientsPage: React.FC = () => {
  const { db, currentUser, canSeeAllClients, canAccessClient, addClient, updateClient, deleteClient, pushToast } = useAgency();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('Active');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [assignClientId, setAssignClientId] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Client | null>(null);

  const [companyName, setCompanyName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [lineContact, setLineContact] = useState('');
  const [website, setWebsite] = useState('');
  const [clientStatus, setClientStatus] = useState<Client['status']>('Active');
  const [logoUrl, setLogoUrl] = useState('');
  const [selectedServices, setSelectedServices] = useState<ServiceType[]>(['Graphic Design', 'SEO']);
  const [primaryHex, setPrimaryHex] = useState('#402D7F');
  const [notes, setNotes] = useState('');

  const openCreateModal = () => {
    setEditingClient(null);
    setCompanyName('');
    setBrandName('');
    setContactPerson('');
    setPhone('');
    setEmail('');
    setLineContact('');
    setWebsite('');
    setClientStatus('Active');
    setLogoUrl('');
    setSelectedServices(['Graphic Design', 'SEO']);
    setPrimaryHex('#402D7F');
    setNotes('');
    setModalOpen(true);
  };

  const openEditModal = (c: Client) => {
    setEditingClient(c);
    setCompanyName(c.companyName);
    setBrandName(c.brandName);
    setContactPerson(c.contactPerson);
    setPhone(c.phone);
    setEmail(c.email);
    setLineContact(c.lineContact);
    setWebsite(c.website);
    setClientStatus(c.status);
    setLogoUrl(c.logoUrl ?? '');
    setSelectedServices(c.serviceTypes);
    setPrimaryHex(c.logoColor);
    setNotes(c.notes);
    setModalOpen(true);
  };

  const handleLogoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') setLogoUrl(ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filteredClients = useMemo(() => {
    return db.clients.filter((c) => {
      if (!canAccessClient(c.id)) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (serviceFilter !== 'All' && !c.serviceTypes.includes(serviceFilter as ServiceType)) return false;
      if (
        search &&
        !c.brandName.toLowerCase().includes(search.toLowerCase()) &&
        !c.companyName.toLowerCase().includes(search.toLowerCase()) &&
        !c.contactPerson.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [db.clients, canAccessClient, search, serviceFilter, statusFilter]);

  const assigningClient = db.clients.find((c) => c.id === assignClientId) ?? null;

  const toggleAssignedEmployee = (clientId: string, empId: string) => {
    const target = db.clients.find((c) => c.id === clientId);
    if (!target) return;
    const current = target.assignedEmployeeIds ?? [];
    const next = current.includes(empId)
      ? current.filter((id) => id !== empId)
      : [...current, empId];
    updateClient(clientId, { assignedEmployeeIds: next });
  };

  const toggleService = (srv: ServiceType) => {
    setSelectedServices((prev) => (prev.includes(srv) ? prev.filter((s) => s !== srv) : [...prev, srv]));
  };

  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim() || !companyName.trim()) return;
    if (editingClient) {
      updateClient(editingClient.id, {
        companyName,
        brandName,
        logoColor: primaryHex,
        logoUrl: logoUrl.trim() || undefined,
        contactPerson: contactPerson || 'ผู้ติดต่อหลัก',
        phone,
        email,
        lineContact,
        website,
        serviceTypes: selectedServices.length ? selectedServices : ['Digital Marketing'],
        status: clientStatus,
        notes,
        brandGuideline: {
          ...editingClient.brandGuideline,
          primaryColor: { ...editingClient.brandGuideline.primaryColor, hex: primaryHex },
        },
      });
      setModalOpen(false);
      setEditingClient(null);
      return;
    }

    const created = addClient({
      companyName,
      brandName,
      logoColor: primaryHex,
      logoUrl: logoUrl.trim() || undefined,
      contactPerson: contactPerson || 'ผู้ติดต่อหลัก',
      phone,
      email,
      lineContact,
      website,
      serviceTypes: selectedServices.length ? selectedServices : ['Digital Marketing'],
      status: clientStatus,
      monthlyRetainer: 0,
      assignedEmployeeIds: [currentUser.id],
      notes,
      brandGuideline: {
        primaryColor: { name: 'สีหลักของแบรนด์', hex: primaryHex, rgb: '121, 87, 213', cmyk: '43, 59, 0, 16' },
        secondaryColor: { name: 'สีพื้นหลังรอง', hex: '#F8F6FD', rgb: '248, 246, 253', cmyk: '2, 3, 0, 1' },
        accentColors: [],
        thaiFont: 'IBM Plex Sans Thai',
        englishFont: 'Inter',
        fontWeights: '400 Regular, 600 SemiBold',
        brandIdentity: 'ทันสมัย น่าเชื่อถือ และสื่อสารชัดเจน',
        toneOfVoice: 'สุภาพ เป็นกันเอง และให้ข้อมูลที่ถูกต้อง',
        designReferences: [],
        designRestrictions: [],
      },
    });
    setModalOpen(false);
    navigate(`/clients/${created.id}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="จัดการข้อมูลลูกค้า"
        description="ศูนย์รวมรายชื่อลูกค้า Brand Guideline ไฟล์แบรนด์ และประวัติงานทั้งหมดในที่เดียว"
        actions={
          <Button onClick={openCreateModal}>
            <Plus className="w-4 h-4" /> เพิ่มลูกค้าใหม่
          </Button>
        }
      />

      {!canSeeAllClients && (
        <div className="p-3.5 rounded-[12px] bg-[#F2EDFC] border border-[#E7DFFC] flex items-center gap-2.5 text-[12.5px] text-[#312166]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            สิทธิ์ของคุณ ({thLabel(currentUser.role)}): แสดงเฉพาะลูกค้าที่คุณได้รับมอบหมายให้ดูแล ({filteredClients.length} แบรนด์)
          </span>
        </div>
      )}

      <Card className="p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#706C84] absolute left-3 top-3.5 sm:top-2.5" aria-hidden="true" />
          <Input
            aria-label="ค้นหาลูกค้า"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อแบรนด์ บริษัท หรือผู้ติดต่อ..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <Select
            aria-label="กรองตามประเภทบริการ"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="w-full sm:w-48"
          >
            <option value="All">ทุกประเภทบริการ</option>
            {SERVICE_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select
            aria-label="กรองตามสถานะลูกค้า"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-36"
          >
            <option value="All">ทุกสถานะ</option>
            <option value="Active">ใช้งานอยู่</option>
            <option value="Inactive">ไม่ใช้งาน</option>
            <option value="Archived">เก็บถาวร</option>
          </Select>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredClients.map((client) => {
          const projectCount = db.projects.filter((p) => p.clientId === client.id).length;
          const artworkCount = db.artworks.filter((a) => a.clientId === client.id).length;
          const siteCount = db.websites.filter((w) => w.clientId === client.id).length;
          const portalUrl = `${window.location.origin}/portal/${client.id}`;
          return (
            <Card key={client.id} className="p-5 flex flex-col justify-between gap-4 hover:border-[#C7B7F5] hover:shadow-soft-md transition-all">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {client.logoUrl ? (
                      <img
                        src={client.logoUrl}
                        alt={client.brandName}
                        className="h-11 w-11 rounded-[12px] object-cover border border-[#ECE9F3] bg-white shrink-0 shadow-xs"
                      />
                    ) : (
                      <div
                        style={{ backgroundColor: client.logoColor }}
                        className="h-11 w-11 rounded-[12px] text-white font-bold text-[15px] flex items-center justify-center shrink-0 shadow-xs"
                      >
                        {client.brandName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="text-[16px] font-semibold text-[#28243A] truncate">{client.brandName}</h2>
                      <p className="text-[12px] text-[#5E5A72] truncate">{client.companyName}</p>
                    </div>
                  </div>
                  <Badge tone={statusTone(client.status)}>{thLabel(client.status)}</Badge>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-4">
                  {client.serviceTypes.map((srv) => (
                    <Badge key={srv} tone="purple">{srv}</Badge>
                  ))}
                </div>

                <div className="mt-4 pt-3.5 border-t border-[#F1EEF7] space-y-1.5 text-[12px] text-[#5E5A72]">
                  <p className="font-medium text-[#28243A]">{client.contactPerson}</p>
                  <p className="flex items-center gap-2 truncate"><Mail className="w-3.5 h-3.5 text-[#706C84]" /> {client.email || '—'}</p>
                  <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-[#706C84]" /> {client.phone || '—'} · LINE: {client.lineContact || '—'}</p>
                  {client.website && (
                    <p className="flex items-center gap-2 truncate"><Globe className="w-3.5 h-3.5 text-[#706C84]" /> {client.website}</p>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 p-2.5 rounded-[11px] bg-[#F8F6FD] text-center">
                  <div>
                    <p className="text-[14px] font-bold text-[#28243A]">{projectCount}</p>
                    <p className="text-[10.5px] text-[#5E5A72]">โปรเจกต์</p>
                  </div>
                  <div className="border-x border-[#ECE9F3]">
                    <p className="text-[14px] font-bold text-[#28243A]">{artworkCount}</p>
                    <p className="text-[10.5px] text-[#5E5A72]">งานกราฟิก</p>
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-[#28243A]">{siteCount}</p>
                    <p className="text-[10.5px] text-[#5E5A72]">เว็บไซต์</p>
                  </div>
                </div>

                {/* Assigned Team Bar */}
                <div className="mt-3 flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="text-[#5E5A72]">ผู้ดูแลแบรนด์:</span>
                  <div className="flex items-center gap-1.5">
                    <div className="flex -space-x-1.5">
                      {(client.assignedEmployeeIds ?? []).slice(0, 4).map((eid) => {
                        const emp = db.employees.find((e) => e.id === eid);
                        return emp ? <Avatar key={eid} name={emp.fullName} color={emp.avatarColor} size="xs" /> : null;
                      })}
                    </div>
                    {(client.assignedEmployeeIds?.length ?? 0) === 0 && (
                      <span className="text-[#706C84]">ยังไม่ระบุ</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F1EEF7]">
                <div className="flex items-center gap-1 flex-wrap">
                  {(canSeeAllClients || currentUser.role === 'Department Manager') && (
                    <Button variant="outline" size="sm" onClick={() => setAssignClientId(client.id)}>
                      <Users className="w-3.5 h-3.5 text-[#402D7F]" /> กำหนดผู้ดูแล
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      navigator.clipboard?.writeText(portalUrl);
                      pushToast(`คัดลอกลิงก์พอร์ทัลรวมของ ${client.brandName} แล้ว`);
                    }}
                    aria-label={`คัดลอกลิงก์พอร์ทัลรวมของ ${client.brandName}`}
                    title="คัดลอกลิงก์พอร์ทัลรวมของลูกค้า"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#402D7F]" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditModal(client)}
                    aria-label={`แก้ไขข้อมูลลูกค้า ${client.brandName}`}
                    title="แก้ไขข้อมูลลูกค้า"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </Button>
                  {canSeeAllClients && client.status !== 'Archived' && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setArchiveTarget(client)}
                      aria-label={`เก็บถาวรลูกค้า ${client.brandName}`}
                      title="เก็บถาวร"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
                <Button
                  size="sm"
                  onClick={() => navigate(`/clients/${client.id}`)}
                  className="ml-auto shrink-0"
                >
                  เปิดโปรไฟล์ <ArrowUpRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <ConfirmDialog
        open={!!archiveTarget}
        onClose={() => setArchiveTarget(null)}
        onConfirm={() => {
          if (archiveTarget) deleteClient(archiveTarget.id);
        }}
        title="ยืนยันการเก็บถาวรข้อมูลลูกค้า"
        description={
          archiveTarget
            ? `ต้องการเปลี่ยนสถานะแบรนด์ "${archiveTarget.brandName}" เป็นเก็บถาวรใช่หรือไม่? ข้อมูลงานและประวัติเดิมจะยังถูกเก็บรักษาไว้ในระบบ`
            : ''
        }
        confirmLabel="เก็บถาวร"
        variant="danger"
      />

      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingClient(null); }}
        title={editingClient ? `แก้ไขข้อมูลลูกค้า — ${editingClient.brandName}` : 'เพิ่มข้อมูลลูกค้าใหม่'}
        subtitle="แก้ไขรายละเอียดผู้ติดต่อ โลโก้ บริการที่ดูแล และสถานะลูกค้าได้ทันที"
        size="lg"
      >
        <form onSubmit={handleSaveClient} className="space-y-4">
          <FieldLabel label="โลโก้แบรนด์ (Brand Logo)">
            <div className="flex items-center gap-3 p-3 rounded-[11px] bg-[#F8F6FD] border border-[#ECE9F3]">
              {logoUrl ? (
                <img src={logoUrl} alt="Logo" className="h-12 w-12 rounded-[10px] object-cover border border-[#ECE9F3] bg-white shrink-0" />
              ) : (
                <div style={{ backgroundColor: primaryHex }} className="h-12 w-12 rounded-[10px] text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {(brandName || 'BR').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="flex-1 flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-white border border-[#ECE9F3] hover:border-[#402D7F] text-[12px] font-medium cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#402D7F]" /> อัปโหลดโลโก้
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleLogoUpload(e.target.files[0])} />
                </label>
                {logoUrl && (
                  <Button type="button" size="sm" variant="ghost" onClick={() => setLogoUrl('')}>ลบโลโก้</Button>
                )}
              </div>
            </div>
          </FieldLabel>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="ชื่อแบรนด์" required>
              <Input value={brandName} onChange={(e) => setBrandName(e.target.value)} required placeholder="เช่น Aura Botanica" />
            </FieldLabel>
            <FieldLabel label="ชื่อบริษัท" required>
              <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required placeholder="เช่น บริษัท ออร่า โบทานิก้า จำกัด" />
            </FieldLabel>
            <FieldLabel label="ชื่อผู้ติดต่อหลัก" required>
              <Input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} required placeholder="คุณ..." />
            </FieldLabel>
            <FieldLabel label="อีเมล">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="contact@brand.co.th" />
            </FieldLabel>
            <FieldLabel label="เบอร์โทรศัพท์">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="02-xxx-xxxx" />
            </FieldLabel>
            <FieldLabel label="LINE ติดต่อ">
              <Input value={lineContact} onChange={(e) => setLineContact(e.target.value)} placeholder="@brand_line" />
            </FieldLabel>
            <FieldLabel label="เว็บไซต์">
              <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." />
            </FieldLabel>
            <FieldLabel label="สถานะลูกค้า">
              <Select value={clientStatus} onChange={(e) => setClientStatus(e.target.value as Client['status'])}>
                <option value="Active">ใช้งานอยู่</option>
                <option value="Inactive">ไม่ใช้งาน</option>
                <option value="Archived">เก็บถาวร</option>
              </Select>
            </FieldLabel>
          </div>

          <FieldLabel label="สีหลักของแบรนด์ (Brand Primary Color)">
            <div className="flex items-center gap-2">
              <input type="color" value={primaryHex} onChange={(e) => setPrimaryHex(e.target.value)} className="h-9 w-12 rounded-lg border border-[#ECE9F3] cursor-pointer" />
              <Input value={primaryHex} onChange={(e) => setPrimaryHex(e.target.value)} className="w-36" />
            </div>
          </FieldLabel>

          <FieldLabel label="บริการที่ดูแล">
            <div className="flex flex-wrap gap-2">
              {SERVICE_TYPES.map((srv) => {
                const active = selectedServices.includes(srv);
                return (
                  <button
                    type="button"
                    key={srv}
                    onClick={() => toggleService(srv)}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#402D7F] text-white border-[#402D7F]'
                        : 'bg-[#F8F6FD] text-[#5E5A72] border-[#ECE9F3] hover:border-[#C7B7F5]'
                    }`}
                  >
                    {srv}
                  </button>
                );
              })}
            </div>
          </FieldLabel>

          <FieldLabel label="หมายเหตุเพิ่มเติม">
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="ข้อควรระวังของแบรนด์ หรือเงื่อนไขพิเศษ..." />
          </FieldLabel>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => { setModalOpen(false); setEditingClient(null); }}>ยกเลิก</Button>
            <Button type="submit">{editingClient ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูลลูกค้า'}</Button>
          </div>
        </form>
      </Modal>

      {/* Modal: กำหนดผู้ดูแลแบรนด์ (Client Access Control) */}
      <Modal
        open={Boolean(assigningClient)}
        onClose={() => setAssignClientId(null)}
        title={`กำหนดสิทธิ์ผู้ดูแล — ${assigningClient?.brandName ?? ''}`}
        subtitle="พนักงานที่ถูกเลือกจะมองเห็นลูกค้ารายนี้ รวมถึงเว็บไซต์ บทความ โปรเจกต์ และงานกราฟิกที่เกี่ยวข้อง (ผู้ดูแลระบบและผู้บริหารเห็นทั้งหมดอัตโนมัติ)"
      >
        {assigningClient && (
          <div className="space-y-3">
            <div className="divide-y divide-[#F1EEF7] border border-[#ECE9F3] rounded-[12px] overflow-hidden max-h-80 overflow-y-auto">
              {db.employees.filter((e) => e.isActive).map((emp) => {
                const isAdmin = emp.role === 'Administrator' || emp.role === 'Management';
                const checked = isAdmin || (assigningClient.assignedEmployeeIds ?? []).includes(emp.id);
                return (
                  <label
                    key={emp.id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 text-[13px] ${
                      isAdmin ? 'bg-[#F8F6FD]/80 opacity-80' : 'hover:bg-[#F8F6FD] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isAdmin}
                        onChange={() => toggleAssignedEmployee(assigningClient.id, emp.id)}
                        className="h-4 w-4 accent-[#402D7F]"
                      />
                      <Avatar name={emp.fullName} color={emp.avatarColor} size="sm" />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#28243A] truncate">{emp.fullName} ({emp.nickname})</p>
                        <p className="text-[11.5px] text-[#5E5A72] truncate">{emp.position} · {thLabel(emp.department)}</p>
                      </div>
                    </div>
                    <Badge tone={isAdmin ? 'purple' : checked ? 'success' : 'neutral'}>
                      {isAdmin ? 'เห็นทั้งหมด' : checked ? 'ดูแลแบรนด์นี้' : 'ไม่ได้ดูแล'}
                    </Badge>
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end pt-2">
              <Button onClick={() => setAssignClientId(null)}>เสร็จสิ้น</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
