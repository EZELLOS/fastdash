import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  KeyRound,
  Plus,
  Search,
  Eye,
  EyeOff,
  Copy,
  ExternalLink,
  Pencil,
  Trash2,
  Globe,
  AppWindow,
  CreditCard,
  Mail,
  ShieldCheck,
  Lock,
  Star,
  Layers,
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
  Select,
  Tabs,
  Textarea,
} from '@/components/ui';
import { generateId } from '@/lib/utils';
import {
  decryptVaultData,
  encryptVaultData,
  fetchEncryptedVault,
  saveEncryptedVault,
  type EncryptedVaultPayload,
} from '@/lib/vaultCrypto';

type CredentialCategory = 'Website' | 'CompanyEmail' | 'Software' | 'Subscription';

interface CredentialItem {
  id: string;
  title: string;
  category: CredentialCategory;
  clientId?: string; // undefined or 'internal' = บัญชีกลางออฟฟิศ
  loginUrl: string;
  username: string;
  password: string;
  note: string;
  adminOnly?: boolean;
  isPinned?: boolean;
  updatedAt: string;
}

const STORAGE_KEY = 'fastdash_credentials_v1';
const REQUIRE_VAULT_PIN = false; // Toggle to true when ready to enforce Master PIN lock screen

const CATEGORY_META: Record<
  CredentialCategory,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    tone: 'info' | 'purple' | 'warning' | 'success';
  }
> = {
  Website: { label: 'เว็บไซต์ที่ดูแล', icon: Globe, tone: 'info' },
  CompanyEmail: { label: 'อีเมลบริษัท', icon: Mail, tone: 'success' },
  Software: { label: 'โปรแกรม / เครื่องมือ', icon: AppWindow, tone: 'purple' },
  Subscription: { label: 'Subscription / แพ็กเกจ', icon: CreditCard, tone: 'warning' },
};

const SEED_CREDENTIALS: CredentialItem[] = [
  {
    id: 'cred-1',
    title: 'WordPress Admin — เว็บไซต์ลูกค้า',
    category: 'Website',
    clientId: 'cli-1',
    loginUrl: 'https://example.com/wp-admin',
    username: 'admin@fastclick.co.th',
    password: 'FC#Web2026!Secure',
    note: 'บัญชีผู้ดูแลหลักสำหรับอัปเดตปลั๊กอินและบทความ',
    adminOnly: false,
    updatedAt: '2026-11-28',
  },
  {
    id: 'cred-2',
    title: 'Adobe Creative Cloud (ทีมกราฟิก)',
    category: 'Software',
    clientId: 'internal',
    loginUrl: 'https://account.adobe.com',
    username: 'design@fastclick.co.th',
    password: 'Adobe@Fast2026',
    note: 'ใช้ได้ 2 เครื่องพร้อมกัน (Photoshop / Illustrator / Premiere)',
    adminOnly: false,
    updatedAt: '2026-11-28',
  },
  {
    id: 'cred-3',
    title: 'Canva Pro / Teams ออฟฟิศ',
    category: 'Subscription',
    clientId: 'internal',
    loginUrl: 'https://www.canva.com',
    username: 'team@fastclick.co.th',
    password: 'Canva#Team2026',
    note: 'ตัดบัตรบริษัททุกวันที่ 1 ของเดือน',
    adminOnly: false,
    updatedAt: '2026-11-28',
  },
];

function loadCredentials(): CredentialItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as CredentialItem[];
  } catch {
    // ignore
  }
  return SEED_CREDENTIALS;
}

function saveCredentials(items: CredentialItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export const CredentialsPage: React.FC = () => {
  const { db, canSeeAllClients, canAccessClient, pushToast } = useAgency();
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState<CredentialItem[]>(() => (REQUIRE_VAULT_PIN ? [] : loadCredentials()));
  const [vaultStatus, setVaultStatus] = useState<'loading' | 'setup' | 'locked' | 'unlocked'>(
    REQUIRE_VAULT_PIN ? 'loading' : 'unlocked'
  );
  const [vaultPayload, setVaultPayload] = useState<EncryptedVaultPayload | null>(null);
  const [masterPin, setMasterPin] = useState<string>(''); // kept in memory ONLY while unlocked
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinBusy, setPinBusy] = useState(false);

  const [categoryTab, setCategoryTab] = useState<'All' | CredentialCategory>('All');
  const [clientFilter, setClientFilter] = useState<string>('All');
  const [groupByClient, setGroupByClient] = useState<boolean>(true);
  const [search, setSearch] = useState('');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  // Load encrypted vault on mount (only when REQUIRE_VAULT_PIN is enabled)
  useEffect(() => {
    if (!REQUIRE_VAULT_PIN) return;
    let active = true;
    (async () => {
      const res = await fetchEncryptedVault();
      if (!active) return;
      if (res.payload) {
        setVaultPayload(res.payload);
        setVaultStatus('locked');
      } else {
        setVaultStatus('setup');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Auto-lock vault after 15 minutes when PIN mode is enabled
  useEffect(() => {
    if (!REQUIRE_VAULT_PIN || vaultStatus !== 'unlocked') return;
    const timer = setTimeout(() => {
      setMasterPin('');
      setItems([]);
      setRevealedIds({});
      setVaultStatus('locked');
      pushToast('ล็อกตู้นิรภัยอัตโนมัติแล้ว', 'กรุณาใส่ Master PIN เพื่อเปิดดูรหัสผ่านอีกครั้ง', 'info');
    }, 15 * 60 * 1000);
    return () => clearTimeout(timer);
  }, [vaultStatus, items]);

  const handleSetupVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim().length < 6) {
      setPinError('กรุณาตั้ง Master PIN อย่างน้อย 6 ตัวอักษร');
      return;
    }
    if (pinInput !== pinConfirm) {
      setPinError('Master PIN ทั้ง 2 ช่องไม่ตรงกัน');
      return;
    }
    setPinBusy(true);
    setPinError('');
    try {
      // Migrate any existing local credentials into AES-256-GCM encrypted vault
      const initialList = loadCredentials();
      const encrypted = await encryptVaultData(initialList, pinInput);
      const saveRes = await saveEncryptedVault(encrypted);
      // Remove legacy plain-text credentials from localStorage
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      setVaultPayload(encrypted);
      setMasterPin(pinInput);
      setItems(initialList);
      setVaultStatus('unlocked');
      setPinInput('');
      setPinConfirm('');
      pushToast(
        'เปิดใช้งานตู้นิรภัย AES-256 แล้ว',
        saveRes.ok ? 'เข้ารหัสและซิงก์ขึ้น Supabase เรียบร้อย' : 'เข้ารหัสเก็บในเครื่องแล้ว (รอรัน SQL ตาราง encrypted_vault)',
        'success'
      );
    } catch {
      setPinError('เกิดข้อผิดพลาดในการเข้ารหัส กรุณาลองใหม่');
    } finally {
      setPinBusy(false);
    }
  };

  const handleUnlockVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultPayload || !pinInput) return;
    setPinBusy(true);
    setPinError('');
    try {
      const decrypted = await decryptVaultData<CredentialItem[]>(vaultPayload, pinInput);
      setMasterPin(pinInput);
      setItems(Array.isArray(decrypted) ? decrypted : []);
      setVaultStatus('unlocked');
      setPinInput('');
    } catch {
      setPinError('Master PIN ไม่ถูกต้อง ไม่สามารถถอดรหัสได้');
    } finally {
      setPinBusy(false);
    }
  };

  const handleLockVault = () => {
    setMasterPin('');
    setItems([]);
    setRevealedIds({});
    setVaultStatus('locked');
    pushToast('ล็อกตู้นิรภัยแล้ว', undefined, 'info');
  };

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CredentialCategory>('Website');
  const [clientId, setClientId] = useState<string>('internal');
  const [loginUrl, setLoginUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [note, setNote] = useState('');
  const [adminOnly, setAdminOnly] = useState(false);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingId(null);
      setTitle('');
      setCategory('Website');
      setClientId('internal');
      setLoginUrl('');
      setUsername('');
      setPassword('');
      setNote('');
      setAdminOnly(false);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const isAdmin = canSeeAllClients;

  const accessibleClients = useMemo(
    () => db.clients.filter((c) => canAccessClient(c.id)),
    [db.clients, canAccessClient]
  );

  const persist = (next: CredentialItem[]) => {
    setItems(next);
    if (!masterPin) {
      saveCredentials(next);
      return;
    }
    encryptVaultData(next, masterPin)
      .then((encrypted) => {
        setVaultPayload(encrypted);
        return saveEncryptedVault(encrypted);
      })
      .catch(() => {
        pushToast('บันทึกรหัสผ่านไม่สำเร็จ', 'กรุณาลองใหม่อีกครั้ง', 'danger');
      });
  };

  const visibleItems = useMemo(() => {
    return items
      .filter((item) => {
        if (item.adminOnly && !isAdmin) return false;
        if (item.clientId && item.clientId !== 'internal' && !canAccessClient(item.clientId)) {
          return false;
        }
        if (categoryTab !== 'All' && item.category !== categoryTab) return false;
        if (clientFilter !== 'All') {
          if (clientFilter === 'internal') {
            if (item.clientId && item.clientId !== 'internal') return false;
          } else if (item.clientId !== clientFilter) {
            return false;
          }
        }
        if (search.trim()) {
          const q = search.toLowerCase();
          const clientName =
            db.clients.find((c) => c.id === item.clientId)?.brandName.toLowerCase() ?? '';
          if (
            !item.title.toLowerCase().includes(q) &&
            !item.username.toLowerCase().includes(q) &&
            !item.note.toLowerCase().includes(q) &&
            !clientName.includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));
  }, [items, isAdmin, canAccessClient, categoryTab, clientFilter, search, db.clients]);

  const groupedByClient = useMemo(() => {
    const groups = new Map<string, { id: string; label: string; color: string; items: CredentialItem[] }>();
    for (const item of visibleItems) {
      const isInternal = !item.clientId || item.clientId === 'internal';
      const client = !isInternal ? db.clients.find((c) => c.id === item.clientId) : null;
      const key = client ? client.id : 'internal';
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        groups.set(key, {
          id: key,
          label: client ? client.brandName : 'บัญชีกลางของออฟฟิศ',
          color: client ? client.logoColor : '#402D7F',
          items: [item],
        });
      }
    }
    return Array.from(groups.values()).sort((a, b) => {
      if (a.id === 'internal') return -1;
      if (b.id === 'internal') return 1;
      return a.label.localeCompare(b.label, 'th');
    });
  }, [visibleItems, db.clients]);

  const togglePin = (item: CredentialItem) => {
    const nextPinned = !item.isPinned;
    persist(items.map((x) => (x.id === item.id ? { ...x, isPinned: nextPinned } : x)));
    pushToast(nextPinned ? 'ปักหมุดไว้บนสุดแล้ว' : 'ยกเลิกปักหมุดแล้ว', item.title, 'info');
  };

  const counts = useMemo(() => {
    const base = items.filter((item) => {
      if (item.adminOnly && !isAdmin) return false;
      if (item.clientId && item.clientId !== 'internal' && !canAccessClient(item.clientId)) return false;
      return true;
    });
    return {
      All: base.length,
      Website: base.filter((i) => i.category === 'Website').length,
      CompanyEmail: base.filter((i) => i.category === 'CompanyEmail').length,
      Software: base.filter((i) => i.category === 'Software').length,
      Subscription: base.filter((i) => i.category === 'Subscription').length,
    };
  }, [items, isAdmin, canAccessClient]);

  const openCreateModal = () => {
    setEditingId(null);
    setTitle('');
    setCategory(categoryTab === 'All' ? 'Website' : categoryTab);
    setClientId(clientFilter !== 'All' ? clientFilter : 'internal');
    setLoginUrl('');
    setUsername('');
    setPassword('');
    setNote('');
    setAdminOnly(false);
    setModalOpen(true);
  };

  const openEditModal = (item: CredentialItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setClientId(item.clientId || 'internal');
    setLoginUrl(item.loginUrl);
    setUsername(item.username);
    setPassword(item.password);
    setNote(item.note);
    setAdminOnly(Boolean(item.adminOnly));
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !username.trim()) return;
    const normalizedUrl =
      loginUrl.trim() && !/^https?:\/\//i.test(loginUrl.trim())
        ? `https://${loginUrl.trim()}`
        : loginUrl.trim();
    const today = new Date().toISOString().slice(0, 10);

    if (editingId) {
      persist(
        items.map((i) =>
          i.id === editingId
            ? {
                ...i,
                title: title.trim(),
                category,
                clientId,
                loginUrl: normalizedUrl,
                username: username.trim(),
                password,
                note: note.trim(),
                adminOnly,
                updatedAt: today,
              }
            : i
        )
      );
      pushToast('อัปเดตบัญชีรหัสผ่านแล้ว', title.trim());
    } else {
      const created: CredentialItem = {
        id: generateId('cred'),
        title: title.trim(),
        category,
        clientId,
        loginUrl: normalizedUrl,
        username: username.trim(),
        password,
        note: note.trim(),
        adminOnly,
        updatedAt: today,
      };
      persist([created, ...items]);
      pushToast('เพิ่มบัญชีรหัสผ่านแล้ว', created.title);
    }
    setModalOpen(false);
  };

  const handleDelete = (item: CredentialItem) => {
    persist(items.filter((i) => i.id !== item.id));
    pushToast('ลบบัญชีรหัสผ่านแล้ว', item.title);
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast(`คัดลอก ${label} แล้ว`);
    } catch {
      pushToast('คัดลอกไม่สำเร็จ', undefined, 'warning');
    }
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (vaultStatus === 'loading') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Card className="px-6 py-5 text-[13px] font-semibold text-[#402D7F]">
          กำลังโหลดตู้นิรภัยรหัสผ่าน (AES-256)...
        </Card>
      </div>
    );
  }

  if (vaultStatus === 'setup' || vaultStatus === 'locked') {
    const isSetup = vaultStatus === 'setup';
    return (
      <div className="max-w-md mx-auto py-10">
        <Card className="p-6 sm:p-7 space-y-5 border-[#E7DFFC]">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-primary text-white flex items-center justify-center shadow-purple-glow">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-[19px] font-bold text-[#28243A]">
              {isSetup ? 'ตั้งค่า Master PIN ตู้นิรภัยรหัสผ่าน' : 'ปลดล็อกตู้นิรภัยรหัสผ่าน'}
            </h1>
            <p className="text-[12.5px] text-[#5E5A72] leading-relaxed">
              {isSetup
                ? 'รหัสผ่านทั้งหมดจะถูกเข้ารหัสด้วย AES-256-GCM ก่อนส่งขึ้นฐานข้อมูล (ไม่มีใครอ่านได้หากไม่มี Master PIN ของทีม)'
                : 'กรอก Master PIN ของทีมเพื่อถอดรหัสและเปิดดูบัญชีรหัสผ่าน (ล็อกอัตโนมัติใน 15 นาที)'}
            </p>
          </div>

          <form onSubmit={isSetup ? handleSetupVault : handleUnlockVault} className="space-y-3.5">
            <FieldLabel label="Master PIN ของทีม (อย่างน้อย 6 ตัวอักษร)" required>
              <Input
                type="password"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  if (pinError) setPinError('');
                }}
                autoFocus
                placeholder="กรอก Master PIN..."
                className="h-10"
              />
            </FieldLabel>

            {isSetup && (
              <FieldLabel label="ยืนยัน Master PIN อีกครั้ง" required>
                <Input
                  type="password"
                  value={pinConfirm}
                  onChange={(e) => {
                    setPinConfirm(e.target.value);
                    if (pinError) setPinError('');
                  }}
                  placeholder="กรอก Master PIN ซ้ำอีกครั้ง..."
                  className="h-10"
                />
              </FieldLabel>
            )}

            {pinError && (
              <p className="text-[12px] font-medium text-[#C94B5F] bg-[#FFF5F7] border border-[#F5C6D0] rounded-lg px-3 py-2">
                {pinError}
              </p>
            )}

            <Button type="submit" disabled={pinBusy} className="w-full h-10 justify-center">
              <ShieldCheck className="w-4 h-4" />
              {pinBusy ? 'กำลังประมวลผล...' : isSetup ? 'เข้ารหัสและเปิดใช้งานตู้นิรภัย' : 'ปลดล็อกตู้นิรภัย'}
            </Button>
          </form>

          <p className="text-[11px] text-center text-[#706C84]">
            🔒 Zero-Knowledge AES-256-GCM · Master PIN ไม่ถูกบันทึกในเซิร์ฟเวอร์ กรุณาจดเก็บไว้ให้ทีมทราบ
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="บัญชีและรหัสผ่าน"
        description="ศูนย์รวมบัญชีล็อกอินสำหรับเว็บไซต์ที่ดูแล อีเมลบริษัท โปรแกรม และ Subscription ของออฟฟิศและลูกค้า"
        actions={
          <div className="flex items-center gap-2">
            {REQUIRE_VAULT_PIN && (
              <Button variant="outline" onClick={handleLockVault}>
                <Lock className="w-4 h-4" /> ล็อกตู้นิรภัย
              </Button>
            )}
            <Button onClick={openCreateModal}>
              <Plus className="w-4 h-4" /> เพิ่มบัญชีรหัสผ่าน
            </Button>
          </div>
        }
      />

      {/* Filter Card */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            active={categoryTab}
            onChange={(id) => setCategoryTab(id as 'All' | CredentialCategory)}
            tabs={[
              { id: 'All', label: 'ทั้งหมด', count: counts.All },
              { id: 'Website', label: 'เว็บไซต์ที่ดูแล', count: counts.Website },
              { id: 'CompanyEmail', label: 'อีเมลบริษัท', count: counts.CompanyEmail },
              { id: 'Software', label: 'โปรแกรม / เครื่องมือ', count: counts.Software },
              { id: 'Subscription', label: 'Subscription', count: counts.Subscription },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#706C84] absolute left-3 top-2.5" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อระบบ, อีเมล, แบรนด์..."
                className="pl-8"
              />
            </div>
            <Select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="w-full sm:w-44"
            >
              <option value="All">ทุกแบรนด์และออฟฟิศ</option>
              <option value="internal">บัญชีกลางของออฟฟิศ</option>
              {accessibleClients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.brandName}
                </option>
              ))}
            </Select>
            <Button
              size="sm"
              variant={groupByClient ? 'primary' : 'outline'}
              onClick={() => setGroupByClient((v) => !v)}
              title="สลับจัดกลุ่มตามชื่อลูกค้า"
            >
              <Layers className="w-3.5 h-3.5" /> จัดกลุ่มตามลูกค้า
            </Button>
          </div>
        </div>
      </Card>

      {/* Credentials List (Grouped by Client OR Flat Grid, Pinned items always on top) */}
      {(() => {
        const renderCredentialCard = (item: CredentialItem) => {
          const meta = CATEGORY_META[item.category];
          const Icon = meta.icon;
          const client =
            item.clientId && item.clientId !== 'internal'
              ? db.clients.find((c) => c.id === item.clientId)
              : null;
          const isRevealed = Boolean(revealedIds[item.id]);

          return (
            <Card
              key={item.id}
              className={`p-4 hover:border-[#C7B7F5] transition-all flex flex-col justify-between gap-3.5 ${
                item.isPinned ? 'border-[#E9AC50]/55 bg-[#FFFDF8]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[11px] bg-[#F2EDFC] text-[#402D7F] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-[14.5px] font-bold text-[#28243A] truncate">{item.title}</h2>
                      {item.adminOnly && (
                        <span
                          title="เห็นได้เฉพาะผู้ดูแลระบบและผู้จัดการ"
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#FEF2F4] text-[#D44F64] text-[11px] font-semibold"
                        >
                          <Lock className="w-2.5 h-2.5" /> เฉพาะ Admin
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <Badge tone={meta.tone} className="text-[10.5px]">
                        {meta.label}
                      </Badge>
                      <Badge tone="neutral" className="text-[10.5px]">
                        {client ? client.brandName : 'บัญชีกลางออฟฟิศ'}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => togglePin(item)}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      item.isPinned
                        ? 'text-[#E9AC50] bg-[#E9AC50]/14 hover:bg-[#E9AC50]/24'
                        : 'text-[#8B86A0] hover:text-[#E9AC50] hover:bg-[#FAF8FE]'
                    }`}
                    title={item.isPinned ? 'ยกเลิกปักหมุด' : 'ปักหมุดไว้บนสุด'}
                  >
                    <Star className={`w-4 h-4 ${item.isPinned ? 'fill-[#E9AC50]' : ''}`} />
                  </button>
                  {item.loginUrl && (
                    <a
                      href={item.loginUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg text-[#402D7F] hover:bg-[#F3F0FA] transition-colors"
                      title="เปิดหน้าล็อกอิน"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="p-1.5 rounded-lg text-[#5E5A72] hover:text-[#402D7F] hover:bg-[#F3F0FA] cursor-pointer"
                    title="แก้ไข"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="p-1.5 rounded-lg text-[#706C84] hover:text-[#E87586] hover:bg-[#FEF2F4] cursor-pointer"
                    title="ลบ"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Username & Password Box */}
              <div className="space-y-2 p-3 rounded-[11px] bg-[#F8F6FD] border border-[#ECE9F3]">
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="text-[#5E5A72] w-20 shrink-0">บัญชีผู้ใช้</span>
                  <span className="font-mono font-medium text-[#28243A] truncate flex-1">
                    {item.username}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.username, 'บัญชีผู้ใช้')}
                    className="px-2 py-1 rounded-md bg-white border border-[#ECE9F3] text-[11px] font-medium text-[#312166] hover:border-[#402D7F] flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Copy className="w-3 h-3" /> คัดลอก
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 text-[12.5px] pt-2 border-t border-[#ECE9F3]">
                  <span className="text-[#5E5A72] w-20 shrink-0">รหัสผ่าน</span>
                  <span className="font-mono font-medium text-[#28243A] truncate flex-1">
                    {isRevealed ? item.password : '••••••••••••'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleReveal(item.id)}
                      className="p-1.5 rounded-md bg-white border border-[#ECE9F3] text-[#5E5A72] hover:text-[#402D7F] cursor-pointer"
                      title={isRevealed ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                    >
                      {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.password, 'รหัสผ่าน')}
                      className="px-2 py-1 rounded-md bg-white border border-[#ECE9F3] text-[11px] font-medium text-[#312166] hover:border-[#402D7F] flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> คัดลอก
                    </button>
                  </div>
                </div>
              </div>

              {item.note && (
                <p className="text-[12px] text-[#5E5A72] leading-relaxed">{item.note}</p>
              )}
            </Card>
          );
        };

        if (groupByClient) {
          return (
            <div className="space-y-5">
              {groupedByClient.map((group) => (
                <div key={group.id} className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-6 h-6 rounded-lg text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0"
                        style={{ backgroundColor: group.color }}
                      >
                        {group.label.slice(0, 2).toUpperCase()}
                      </span>
                      <h3 className="text-[14.5px] font-bold text-[#28243A]">{group.label}</h3>
                    </div>
                    <Badge tone="purple">{group.items.length} บัญชี</Badge>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {group.items.map(renderCredentialCard)}
                  </div>
                </div>
              ))}
            </div>
          );
        }

        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {visibleItems.map(renderCredentialCard)}
          </div>
        );
      })()}

      {visibleItems.length === 0 && (
        <Card className="p-10 text-center space-y-2">
          <KeyRound className="w-8 h-8 text-[#C7B7F5] mx-auto" />
          <p className="text-[13.5px] font-semibold text-[#28243A]">ยังไม่มีรายการบัญชีรหัสผ่านในหมวดนี้</p>
          <p className="text-[12px] text-[#5E5A72]">กดปุ่ม &quot;+ เพิ่มบัญชีรหัสผ่าน&quot; ด้านบนเพื่อบันทึกบัญชีแรก</p>
        </Card>
      )}

      {/* Security Notice */}
      <div className="flex items-center gap-2 text-[11.5px] text-[#5E5A72] px-1">
        <ShieldCheck className="w-4 h-4 text-[#402D7F] shrink-0" />
        <span>
          บัญชีที่ผูกกับแบรนด์ลูกค้าจะแสดงเฉพาะพนักงานที่มีสิทธิ์เข้าถึงแบรนด์นั้น และสามารถติ๊ก &quot;เฉพาะ Admin/Manager&quot; สำหรับบัญชีสำคัญได้
        </span>
      </div>

      {/* CREATE / EDIT CREDENTIAL MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'แก้ไขบัญชีและรหัสผ่าน' : 'เพิ่มบัญชีและรหัสผ่าน'}
        subtitle="เก็บรวมบัญชีเว็บไซต์ที่ดูแล โปรแกรม และ Subscription ให้ทีมค้นหาและคัดลอกได้ง่าย"
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FieldLabel label="ชื่อระบบ / เว็บไซต์ / โปรแกรม" required>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="เช่น WordPress Admin, cPanel, Canva Pro, ChatGPT..."
            />
          </FieldLabel>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel label="หมวดหมู่" required>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value as CredentialCategory)}
              >
                <option value="Website">เว็บไซต์ที่ดูแล</option>
                <option value="CompanyEmail">อีเมลบริษัท</option>
                <option value="Software">โปรแกรม / เครื่องมือ</option>
                <option value="Subscription">Subscription / แพ็กเกจ</option>
              </Select>
            </FieldLabel>

            <FieldLabel label="ผูกกับแบรนด์ / เจ้าของบัญชี">
              <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
                <option value="internal">บัญชีกลางของออฟฟิศ</option>
                {accessibleClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.brandName}
                  </option>
                ))}
              </Select>
            </FieldLabel>
          </div>

          <FieldLabel label="ลิงก์หน้าล็อกอิน (URL)">
            <Input
              value={loginUrl}
              onChange={(e) => setLoginUrl(e.target.value)}
              placeholder="https://..."
            />
          </FieldLabel>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel label="บัญชีผู้ใช้ / อีเมล (Username)" required>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="admin@..."
              />
            </FieldLabel>
            <FieldLabel label="รหัสผ่าน (Password)" required>
              <Input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="กรอกรหัสผ่าน..."
              />
            </FieldLabel>
          </div>

          <FieldLabel label="หมายเหตุเพิ่มเติม (เช่น 2FA, เบอร์รับ OTP, จำนวนเครื่อง)">
            <Textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="รายละเอียดเพิ่มเติม..."
            />
          </FieldLabel>

          <label className="flex items-center gap-2 text-[12.5px] text-[#28243A] cursor-pointer">
            <input
              type="checkbox"
              checked={adminOnly}
              onChange={(e) => setAdminOnly(e.target.checked)}
              className="w-4 h-4 rounded accent-[#402D7F] cursor-pointer"
            />
            <span>จำกัดให้เห็นเฉพาะผู้ดูแลระบบ (Admin / Manager)</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              ยกเลิก
            </Button>
            <Button type="submit">{editingId ? 'บันทึกการแก้ไข' : 'เพิ่มบัญชี'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
