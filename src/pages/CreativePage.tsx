import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Layers,
  MessageSquare,
  Download,
  History,
  CheckCircle2,
  GitCompare,
  Sparkles,
  X,
  Upload,
  Copy,
  AlignLeft,
  CheckSquare,
  Trash2,
  Calendar,
  Image as ImageIcon,
  Paperclip,
  ZoomIn,
  Link2,
  ExternalLink,
  LayoutGrid,
  LayoutList,
  ImagePlus,
  UserCheck,
  RotateCcw,
  AlertCircle,
  Clock,
  MapPin,
  Send,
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
  ProgressBar,
  Select,
  Tabs,
  Textarea,
  statusTone,
} from '@/components/ui';
import type {
  Artwork,
  ArtworkReviewer,
  ArtworkReviewerStatus,
  ArtworkSourceLink,
  ArtworkStatus,
  ArtworkVersionImage,
  SourceFileType,
  SubtaskItem,
} from '@/types/agency';
import { formatDate, generateId, thLabel } from '@/lib/utils';
import { ArtworkPinCanvas } from '@/components/ArtworkPinCanvas';
import { triggerCelebration } from '@/lib/celebrate';
import { useTouchBoardDrag } from '@/lib/useTouchBoardDrag';
import { TouchDragGhostCard } from '@/components/TouchDragGhostCard';

const ARTWORK_STATUSES: ArtworkStatus[] = [
  'New',
  'Briefing',
  'In Progress',
  'Internal Review',
  'Client Review',
  'Revision',
  'Approved',
  'Completed',
];

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

function getPreviousVersions(art: Artwork): ArtworkVersionImage[] {
  if (art.previousVersions && art.previousVersions.length > 0) {
    return art.previousVersions;
  }
  if (art.previousImageUrl) {
    return [
      {
        id: 'legacy-v1',
        version: 'v1.0',
        imageUrl: art.previousImageUrl,
        uploadedAt: art.startDate || new Date().toISOString().slice(0, 10),
      },
    ];
  }
  return [];
}

function getArtworkMonthKey(art: Artwork): string {
  if (art.monthKey && /^\d{4}-\d{2}$/.test(art.monthKey)) return art.monthKey;
  if (art.deadline && /^\d{4}-\d{2}/.test(art.deadline)) return art.deadline.slice(0, 7);
  return new Date().toISOString().slice(0, 7);
}

function formatMonthLabel(monthKey: string, full = false): string {
  const [y, m] = monthKey.split('-');
  const monthIdx = Number(m) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return monthKey;
  const list = full ? THAI_MONTHS_FULL : THAI_MONTHS_SHORT;
  return `${list[monthIdx]} ${y}`;
}

/** Compress uploaded artwork image via HTML5 Canvas so it fits safely in localStorage */
function compressArtworkImage(file: File, maxWidth = 1000, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        try {
          const webp = canvas.toDataURL('image/webp', quality);
          if (webp.startsWith('data:image/webp')) {
            resolve(webp);
            return;
          }
        } catch {
          // fallback below
        }
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const CreativePage: React.FC = () => {
  const { db, currentUser, canAccessClient, addArtwork, updateArtwork, pushToast } = useAgency();
  const [searchParams, setSearchParams] = useSearchParams();

  const [view, setView] = useState('monthly');
  const [cardLayout, setCardLayout] = useState<'compact' | 'cover'>('compact');
  const [clientFilter, setClientFilter] = useState('All');
  const [pendingMyReviewOnly, setPendingMyReviewOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteVersionTarget, setDeleteVersionTarget] = useState<{ art: Artwork; versionId: string; versionLabel: string } | null>(null);
  const [selectedArtworkId, setSelectedArtworkId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [pinFullscreenOpen, setPinFullscreenOpen] = useState(false);
  const [hoverPreview, setHoverPreview] = useState<{ url: string; title: string; x: number; y: number } | null>(null);
  const [bgModalOpen, setBgModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareClientId, setShareClientId] = useState<string>(db.clients[0]?.id ?? '');
  const [shareSelectedIds, setShareSelectedIds] = useState<string[]>([]);

  // Per-client custom board background images (persisted in localStorage)
  const [clientBoardBgs, setClientBoardBgs] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('fastdash_creative_board_bg_v1');
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  // Extra month columns created by user (persisted in localStorage)
  const [customMonths, setCustomMonths] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('fastdash_creative_months');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [addingMonthOpen, setAddingMonthOpen] = useState(false);
  const [newMonthValue, setNewMonthValue] = useState(() => new Date().toISOString().slice(0, 7));

  // Trello Drag & Drop + Quick Add for Workflow Board & Monthly Board
  const [draggingArtId, setDraggingArtId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ArtworkStatus | null>(null);
  const [dragOverMonth, setDragOverMonth] = useState<string | null>(null);
  const [addingStage, setAddingStage] = useState<ArtworkStatus | null>(null);
  const [addingMonthCol, setAddingMonthCol] = useState<string | null>(null);
  const [quickArtTitle, setQuickArtTitle] = useState('');
  const boardScrollRef = useRef<HTMLDivElement>(null);

  const {
    touchGhost,
    touchOverCol,
    touchDraggingId,
    handleCardTouchStart,
    shouldSuppressClick,
  } = useTouchBoardDrag({
    boardRef: boardScrollRef,
    onDrop: (artId, targetCol) => {
      const art = db.artworks.find((a) => a.id === artId);
      if (!art) return;
      if (view === 'monthly') {
        if (getArtworkMonthKey(art) !== targetCol) {
          updateArtwork(art.id, { monthKey: targetCol });
          pushToast(`ย้ายไปเดือน ${formatMonthLabel(targetCol, true)} แล้ว`, art.name);
        }
      } else if (view === 'board') {
        const nextStatus = targetCol as ArtworkStatus;
        if (art.status !== nextStatus) {
          updateArtwork(art.id, { status: nextStatus });
          pushToast(`ย้ายงานไป "${thLabel(nextStatus)}" แล้ว`, art.name);
        }
      }
    },
  });

  // Create Modal state
  const [name, setName] = useState('');
  const [clientId, setClientId] = useState(db.clients[0]?.id ?? '');
  const [artworkType, setArtworkType] = useState('Social Media Banner');
  const [dimensions, setDimensions] = useState('1080 × 1350 px (4:5)');
  const [designerId, setDesignerId] = useState(
    db.employees.find((e) => e.department === 'Graphic Design')?.id ?? db.employees[0]?.id ?? ''
  );
  const [deadline, setDeadline] = useState('2026-12-08');
  const [monthKey, setMonthKey] = useState('2026-12');
  const [revisionQuota, setRevisionQuota] = useState(3);
  const [textDesign, setTextDesign] = useState('');
  const [description, setDescription] = useState('');
  const [createImageUrl, setCreateImageUrl] = useState<string | undefined>(undefined);

  // Detail Modal editable state
  const [selectedPrevVersionId, setSelectedPrevVersionId] = useState<string | null>(null);
  const [editTextDesign, setEditTextDesign] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [newCheckItem, setNewCheckItem] = useState('');
  const [srcLinkType, setSrcLinkType] = useState<SourceFileType>('PSD');
  const [srcLinkLabel, setSrcLinkLabel] = useState('');
  const [srcLinkUrl, setSrcLinkUrl] = useState('');
  const [newReviewerEmpId, setNewReviewerEmpId] = useState('');
  const [newReviewerRole, setNewReviewerRole] = useState('ทีมคอนเทนต์');
  const [reviewerNoteDrafts, setReviewerNoteDrafts] = useState<Record<string, string>>({});
  const [revNote, setRevNote] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  const latestUploadRef = useRef<HTMLInputElement | null>(null);
  const prevUploadRef = useRef<HTMLInputElement | null>(null);
  const createUploadRef = useRef<HTMLInputElement | null>(null);
  const boardBgUploadRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setCreateOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const selectedArtwork = db.artworks.find((a) => a.id === selectedArtworkId) ?? null;

  useEffect(() => {
    if (selectedArtwork) {
      setEditTextDesign(selectedArtwork.textDesign ?? '');
      setEditDescription(selectedArtwork.description ?? '');
      setNewCheckItem('');
      const prevs = getPreviousVersions(selectedArtwork);
      setSelectedPrevVersionId(prevs.length > 0 ? prevs[prevs.length - 1].id : null);
    } else {
      setSelectedPrevVersionId(null);
    }
  }, [selectedArtwork?.id]);

  const accessibleClients = useMemo(
    () => db.clients.filter((c) => canAccessClient(c.id)),
    [db.clients, canAccessClient]
  );

  const pendingMyReviewCount = useMemo(() => {
    return db.artworks.filter((a) => {
      if (!canAccessClient(a.clientId)) return false;
      return (a.reviewers ?? []).some(
        (r) => r.employeeId === currentUser.id && r.status !== 'Approved'
      );
    }).length;
  }, [db.artworks, canAccessClient, currentUser.id]);

  const filteredArtworks = useMemo(() => {
    return db.artworks.filter((a) => {
      if (!canAccessClient(a.clientId)) return false;
      if (clientFilter !== 'All' && a.clientId !== clientFilter) return false;
      if (pendingMyReviewOnly) {
        const waitingOnMe = (a.reviewers ?? []).some(
          (r) => r.employeeId === currentUser.id && r.status !== 'Approved'
        );
        if (!waitingOnMe) return false;
      }
      if (
        search &&
        !a.name.toLowerCase().includes(search.toLowerCase()) &&
        !a.artworkType.toLowerCase().includes(search.toLowerCase()) &&
        !(a.textDesign ?? '').toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [db.artworks, clientFilter, pendingMyReviewOnly, search, canAccessClient, currentUser.id]);

  // Sorted month columns (newest month first, like Trello DONE [JULY] -> [JUNE] -> [MAY])
  const monthColumns = useMemo(() => {
    const set = new Set<string>(customMonths);
    filteredArtworks.forEach((a) => set.add(getArtworkMonthKey(a)));
    if (set.size === 0) {
      set.add(new Date().toISOString().slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [filteredArtworks, customMonths]);

  const handleAddMonthColumn = () => {
    if (!newMonthValue || !/^\d{4}-\d{2}$/.test(newMonthValue)) return;
    if (!customMonths.includes(newMonthValue)) {
      const next = [...customMonths, newMonthValue];
      setCustomMonths(next);
      try {
        localStorage.setItem('fastdash_creative_months', JSON.stringify(next));
      } catch {
        // ignore storage error
      }
    }
    setAddingMonthOpen(false);
    pushToast('เพิ่มคอลัมน์เดือนแล้ว', formatMonthLabel(newMonthValue, true));
  };

  const handleCreateImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressArtworkImage(file);
      setCreateImageUrl(dataUrl);
    } catch {
      pushToast('อัปโหลดรูปไม่สำเร็จ', 'กรุณาเลือกไฟล์ JPG, PNG หรือ WebP', 'warning');
    }
    e.target.value = '';
  };

  const handleUploadBoardBg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || clientFilter === 'All') return;
    try {
      const dataUrl = await compressArtworkImage(file, 1280, 0.72);
      const next = { ...clientBoardBgs, [clientFilter]: dataUrl };
      setClientBoardBgs(next);
      try {
        localStorage.setItem('fastdash_creative_board_bg_v1', JSON.stringify(next));
      } catch {
        // ignore quota error
      }
      setBgModalOpen(false);
      pushToast('เปลี่ยนภาพพื้นหลังบอร์ดลูกค้าแล้ว');
    } catch {
      pushToast('อัปโหลดภาพพื้นหลังไม่สำเร็จ', 'กรุณาเลือกไฟล์ JPG, PNG หรือ WebP', 'warning');
    }
  };

  const handleClearBoardBg = () => {
    if (clientFilter === 'All') return;
    const next = { ...clientBoardBgs };
    delete next[clientFilter];
    setClientBoardBgs(next);
    try {
      localStorage.setItem('fastdash_creative_board_bg_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
    setBgModalOpen(false);
    pushToast('ล้างภาพพื้นหลังบอร์ดแล้ว', 'กลับไปใช้ธีมสีแบรนด์อัตโนมัติ');
  };

  const handleUploadVersionImage = async (
    art: Artwork,
    target: 'latest' | 'previous',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const dataUrl = await compressArtworkImage(file);
      const existingPrev = getPreviousVersions(art);
      const today = new Date().toISOString().slice(0, 10);

      if (target === 'latest') {
        const patch: Partial<Artwork> = {
          imageUrl: dataUrl,
          finalFiles: [file.name, ...art.finalFiles.filter((f) => f !== file.name)],
        };
        // Archive previous latest image into previousVersions history
        if (art.imageUrl) {
          const archived: ArtworkVersionImage = {
            id: generateId('ver'),
            version: `v${existingPrev.length + 1}.0`,
            imageUrl: art.imageUrl,
            fileName: art.finalFiles[0],
            uploadedAt: today,
          };
          const nextPrev = [...existingPrev, archived];
          patch.previousVersions = nextPrev;
          patch.previousImageUrl = archived.imageUrl;
          setSelectedPrevVersionId(archived.id);
        }
        updateArtwork(art.id, patch);
        pushToast('อัปโหลดรูปเวอร์ชันล่าสุดแล้ว', file.name);
      } else {
        const added: ArtworkVersionImage = {
          id: generateId('ver'),
          version: `v${existingPrev.length + 1}.0`,
          imageUrl: dataUrl,
          fileName: file.name,
          uploadedAt: today,
        };
        const nextPrev = [...existingPrev, added];
        updateArtwork(art.id, {
          previousVersions: nextPrev,
          previousImageUrl: added.imageUrl,
        });
        setSelectedPrevVersionId(added.id);
        pushToast(`เพิ่มรูปเวอร์ชันก่อนหน้า (${added.version}) แล้ว`, file.name);
      }
    } catch {
      pushToast('อัปโหลดรูปไม่สำเร็จ', 'ลองใช้ไฟล์ภาพขนาดเล็กลงหรือไฟล์ JPG/PNG', 'warning');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleDeletePreviousVersion = (art: Artwork, versionId: string) => {
    const existingPrev = getPreviousVersions(art);
    const nextPrev = existingPrev.filter((v) => v.id !== versionId);
    const last = nextPrev[nextPrev.length - 1];
    updateArtwork(art.id, {
      previousVersions: nextPrev,
      previousImageUrl: last?.imageUrl,
    });
    if (selectedPrevVersionId === versionId) {
      setSelectedPrevVersionId(last?.id ?? null);
    }
    pushToast('ลบเวอร์ชันเก่าออกจากแกลเลอรีแล้ว');
  };

  const handleDownloadImage = (url: string | undefined, fileBaseName: string, emptyHint: string) => {
    if (url) {
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileBaseName.replace(/[^\wก-๙\- ]+/g, '_')}.webp`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      pushToast('กำลังดาวน์โหลดไฟล์รูปภาพ', fileBaseName);
    } else {
      pushToast('ยังไม่มีรูปภาพที่อัปโหลด', emptyHint, 'info');
    }
  };

  const handleSaveBrief = (art: Artwork) => {
    updateArtwork(art.id, {
      textDesign: editTextDesign,
      description: editDescription,
    });
    pushToast('บันทึกบรีฟและข้อความบนภาพแล้ว', art.name);
  };

  const handleCopyTextDesign = async (text: string) => {
    if (!text.trim()) {
      pushToast('ยังไม่มีข้อความบนภาพให้คัดลอก', undefined, 'info');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      pushToast('คัดลอกข้อความ Text Design แล้ว', 'นำไปวางใน Photoshop / Canva ได้เลย');
    } catch {
      pushToast('คัดลอกไม่สำเร็จ', 'กรุณาเลือกข้อความแล้วกด Ctrl+C', 'warning');
    }
  };

  const handleAddChecklistItem = (art: Artwork) => {
    if (!newCheckItem.trim()) return;
    const nextList: SubtaskItem[] = [
      ...(art.checklist ?? []),
      { id: generateId('chk'), title: newCheckItem.trim(), done: false },
    ];
    updateArtwork(art.id, { checklist: nextList });
    setNewCheckItem('');
  };

  const handleToggleChecklistItem = (art: Artwork, itemId: string) => {
    const nextList = (art.checklist ?? []).map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    updateArtwork(art.id, { checklist: nextList });
  };

  const handleDeleteChecklistItem = (art: Artwork, itemId: string) => {
    const nextList = (art.checklist ?? []).filter((item) => item.id !== itemId);
    updateArtwork(art.id, { checklist: nextList });
  };

  const handleAddSourceLink = (art: Artwork) => {
    const rawUrl = srcLinkUrl.trim();
    if (!rawUrl) {
      pushToast('กรุณาวางลิงก์ไฟล์ก่อนเพิ่ม', undefined, 'warning');
      return;
    }
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const newLink: ArtworkSourceLink = {
      id: generateId('src'),
      label: srcLinkLabel.trim() || `ไฟล์ต้นฉบับ (${srcLinkType})`,
      url: normalizedUrl,
      fileType: srcLinkType,
      addedAt: new Date().toISOString().slice(0, 10),
    };
    updateArtwork(art.id, {
      sourceLinks: [...(art.sourceLinks ?? []), newLink],
    });
    setSrcLinkLabel('');
    setSrcLinkUrl('');
    pushToast('แนบลิงก์ไฟล์ต้นฉบับแล้ว', newLink.label);
  };

  const handleDeleteSourceLink = (art: Artwork, linkId: string) => {
    updateArtwork(art.id, {
      sourceLinks: (art.sourceLinks ?? []).filter((l) => l.id !== linkId),
    });
    pushToast('ลบลิงก์ไฟล์ต้นฉบับแล้ว');
  };

  /** Build default 3-person review chain: Content + Manager/Lead 1 + Manager/Lead 2 */
  const buildStandardReviewers = (): ArtworkReviewer[] => {
    const activeEmps = db.employees.filter((e) => e.isActive);
    const contentEmp =
      activeEmps.find((e) => e.department === 'SEO & Content') ?? activeEmps[0];
    const leads = activeEmps.filter(
      (e) =>
        e.id !== contentEmp?.id &&
        (e.role === 'Administrator' || e.role === 'Management' || e.role === 'Department Manager')
    );
    const lead1 = leads[0] ?? activeEmps.find((e) => e.id !== contentEmp?.id);
    const lead2 =
      leads[1] ?? activeEmps.find((e) => e.id !== contentEmp?.id && e.id !== lead1?.id);

    const list: ArtworkReviewer[] = [];
    if (contentEmp) {
      list.push({
        id: generateId('rvw'),
        employeeId: contentEmp.id,
        name: contentEmp.fullName,
        roleLabel: 'ทีมคอนเทนต์',
        status: 'Pending',
      });
    }
    if (lead1) {
      list.push({
        id: generateId('rvw'),
        employeeId: lead1.id,
        name: lead1.fullName,
        roleLabel: 'หัวหน้าตรวจ 1',
        status: 'Pending',
      });
    }
    if (lead2) {
      list.push({
        id: generateId('rvw'),
        employeeId: lead2.id,
        name: lead2.fullName,
        roleLabel: 'หัวหน้าตรวจ 2',
        status: 'Pending',
      });
    }
    return list;
  };

  const handleApplyStandardReviewers = (art: Artwork) => {
    const std = buildStandardReviewers();
    updateArtwork(art.id, { reviewers: std });
    pushToast('ตั้งชุดผู้ตรวจมาตรฐานแล้ว', `เพิ่มผู้ตรวจ ${std.length} คน (คอนเทนต์ + หัวหน้า 2 คน)`);
  };

  const handleAddReviewer = (art: Artwork) => {
    const emp = db.employees.find((e) => e.id === newReviewerEmpId);
    if (!emp) {
      pushToast('กรุณาเลือกพนักงานที่จะเป็นผู้ตรวจ', undefined, 'warning');
      return;
    }
    const existing = art.reviewers ?? [];
    if (existing.some((r) => r.employeeId === emp.id && r.roleLabel === newReviewerRole)) {
      pushToast('ผู้ตรวจคนนี้อยู่ในรายการแล้ว', emp.fullName, 'info');
      return;
    }
    const added: ArtworkReviewer = {
      id: generateId('rvw'),
      employeeId: emp.id,
      name: emp.fullName,
      roleLabel: newReviewerRole,
      status: 'Pending',
    };
    updateArtwork(art.id, { reviewers: [...existing, added] });
    setNewReviewerEmpId('');
    pushToast('เพิ่มผู้ตรวจงานแล้ว', `${emp.fullName} (${newReviewerRole})`);
  };

  const handleRemoveReviewer = (art: Artwork, reviewerId: string) => {
    updateArtwork(art.id, {
      reviewers: (art.reviewers ?? []).filter((r) => r.id !== reviewerId),
    });
  };

  const handleSetReviewerStatus = (
    art: Artwork,
    reviewerId: string,
    nextStatus: ArtworkReviewerStatus
  ) => {
    const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const noteText = (reviewerNoteDrafts[reviewerId] ?? '').trim();
    const targetReviewer = (art.reviewers ?? []).find((r) => r.id === reviewerId);

    const nextReviewers: ArtworkReviewer[] = (art.reviewers ?? []).map((r) =>
      r.id === reviewerId
        ? {
            ...r,
            status: nextStatus,
            note: nextStatus === 'Pending' ? '' : noteText || r.note,
            reviewedAt: nextStatus === 'Pending' ? undefined : nowStr,
          }
        : r
    );

    const patch: Partial<Artwork> = { reviewers: nextReviewers };

    // Auto-Move Board Logic!
    if (nextStatus === 'Changes Requested') {
      patch.status = 'Revision';
      if (noteText && targetReviewer) {
        patch.feedbacks = [
          {
            id: generateId('fb'),
            author: `${targetReviewer.name} (${targetReviewer.roleLabel})`,
            comment: noteText,
            revisionPoints: [],
            status: 'Open',
            createdAt: nowStr,
          },
          ...art.feedbacks,
        ];
      }
      updateArtwork(art.id, patch);
      setReviewerNoteDrafts((prev) => ({ ...prev, [reviewerId]: '' }));
      pushToast('ผู้ตรวจขอแก้ไขงาน', 'ย้ายการ์ดไป "แก้ไขงาน" อัตโนมัติ', 'warning');
      return;
    }

    if (nextStatus === 'Approved') {
      const allApproved =
        nextReviewers.length > 0 && nextReviewers.every((r) => r.status === 'Approved');
      if (allApproved && art.status !== 'Approved' && art.status !== 'Completed') {
        patch.status = 'Client Review';
        updateArtwork(art.id, patch);
        triggerCelebration();
        pushToast(
          `ผ่านการตรวจครบทุกคนแล้ว (${nextReviewers.length}/${nextReviewers.length})`,
          'ย้ายการ์ดไป "รอลูกค้าตรวจ" อัตโนมัติ'
        );
        return;
      }
      updateArtwork(art.id, patch);
      const approvedCount = nextReviewers.filter((r) => r.status === 'Approved').length;
      pushToast('บันทึกการตรวจผ่านแล้ว', `ผ่านแล้ว ${approvedCount}/${nextReviewers.length} คน`);
      return;
    }

    updateArtwork(art.id, patch);
    pushToast('รีเซ็ตสถานะผู้ตรวจเป็น "รอตรวจ" แล้ว', undefined, 'info');
  };

  const handleResubmitReview = (art: Artwork) => {
    const nextReviewers = (art.reviewers ?? []).map((r) =>
      r.status === 'Changes Requested' ? { ...r, status: 'Pending' as ArtworkReviewerStatus } : r
    );
    updateArtwork(art.id, {
      reviewers: nextReviewers,
      status: 'Internal Review',
    });
    pushToast('ส่งตรวจรอบใหม่แล้ว', 'ย้ายการ์ดไป "ตรวจภายใน" และแจ้งผู้ตรวจที่ขอแก้');
  };

  const handleCreateArtwork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !clientId) return;
    const client = db.clients.find((c) => c.id === clientId);
    addArtwork({
      name,
      clientId,
      projectId: db.projects.find((p) => p.clientId === clientId)?.id,
      artworkType,
      description,
      textDesign,
      monthKey: monthKey || deadline.slice(0, 7),
      dimensions,
      designerId,
      startDate: new Date().toISOString().slice(0, 10),
      deadline,
      status: 'Briefing',
      revisionQuota: Number(revisionQuota) || 3,
      usedRevisions: 0,
      previewGradient: `linear-gradient(135deg, ${client?.logoColor ?? '#402D7F'} 0%, #C7B7F5 100%)`,
      imageUrl: createImageUrl,
      checklist: [
        { id: generateId('chk'), title: 'วางข้อความ Text Design และเช็กตัวสะกด', done: false },
        { id: generateId('chk'), title: 'เช็กขนาดภาพและส่งตรวจก่อนโพสต์', done: false },
      ],
      reviewers: buildStandardReviewers(),
      referenceFiles: [],
      sourceFiles: [],
      finalFiles: [],
      revisions: [],
      feedbacks: [],
    });
    setCreateOpen(false);
    setName('');
    setDescription('');
    setTextDesign('');
    setCreateImageUrl(undefined);
  };

  const handleQuickAddCard = (opts: { status: ArtworkStatus; targetMonthKey: string }) => {
    if (!quickArtTitle.trim()) return;
    const targetClient =
      clientFilter !== 'All'
        ? db.clients.find((c) => c.id === clientFilter)
        : accessibleClients[0] ?? db.clients[0];
    addArtwork({
      name: quickArtTitle.trim(),
      clientId: targetClient?.id ?? '',
      artworkType: 'Social Media Banner',
      description: '',
      textDesign: '',
      monthKey: opts.targetMonthKey,
      dimensions: '1080 × 1350 px',
      designerId:
        db.employees.find((emp) => emp.department === 'Graphic Design')?.id ??
        db.employees[0]?.id ??
        '',
      startDate: new Date().toISOString().slice(0, 10),
      deadline: `${opts.targetMonthKey}-28`,
      status: opts.status,
      revisionQuota: 3,
      usedRevisions: 0,
      previewGradient: `linear-gradient(135deg, ${targetClient?.logoColor ?? '#402D7F'} 0%, #C7B7F5 100%)`,
      checklist: [
        { id: generateId('chk'), title: 'วางข้อความ Text Design', done: false },
        { id: generateId('chk'), title: 'ตรวจไฟนอลพร้อมโพสต์', done: false },
      ],
      reviewers: buildStandardReviewers(),
      referenceFiles: [],
      sourceFiles: [],
      finalFiles: [],
      revisions: [],
      feedbacks: [],
    });
    setQuickArtTitle('');
    setAddingStage(null);
    setAddingMonthCol(null);
  };

  const handleLogRevision = (art: Artwork) => {
    if (!revNote.trim()) return;
    const nextNum = art.usedRevisions + 1;
    updateArtwork(art.id, {
      usedRevisions: nextNum,
      status: 'Internal Review',
      revisions: [
        ...art.revisions,
        {
          id: generateId('rev'),
          version: `v${nextNum + 1}.0`,
          date: new Date().toISOString().slice(0, 10),
          notes: revNote,
          designerName: currentUser.fullName,
        },
      ],
    });
    setRevNote('');
    pushToast('บันทึกการแก้ไขงานแล้ว', `เวอร์ชัน v${nextNum + 1}.0`);
  };

  const renderTrelloCard = (art: Artwork, showMonth = false) => {
    const client = db.clients.find((c) => c.id === art.clientId);
    const designer = db.employees.find((e) => e.id === art.designerId);
    const isDragging = draggingArtId === art.id || touchDraggingId === art.id;
    const checklist = art.checklist ?? [];
    const doneChecks = checklist.filter((c) => c.done).length;
    const allChecksDone = checklist.length > 0 && doneChecks === checklist.length;
    const hasBrief = Boolean(art.textDesign?.trim() || art.description?.trim());
    const attachmentCount =
      (art.imageUrl ? 1 : 0) +
      getPreviousVersions(art).length +
      (art.sourceLinks?.length ?? 0) +
      art.finalFiles.length;

    const prevVers = getPreviousVersions(art);
    const latestCardImg = art.imageUrl || prevVers[prevVers.length - 1]?.imageUrl;
    const brandColor = client?.logoColor ?? '#402D7F';
    const isDesktopPointer =
      typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

    return (
      <div
        key={art.id}
        draggable={isDesktopPointer}
        onDragStart={() => {
          if (!isDesktopPointer) return;
          setHoverPreview(null);
          setDraggingArtId(art.id);
        }}
        onDragEnd={() => {
          setDraggingArtId(null);
          setDragOverStage(null);
          setDragOverMonth(null);
        }}
        onTouchStart={(e) =>
          handleCardTouchStart(e, {
            id: art.id,
            title: art.name,
            subtitle: client?.brandName,
            accentColor: brandColor,
          })
        }
        onClick={() => {
          if (shouldSuppressClick()) return;
          setSelectedArtworkId(art.id);
        }}
        className={`bg-white rounded-[12px] border border-[#ECE9F3] shadow-soft hover:border-[#402D7F] overflow-hidden cursor-pointer sm:cursor-grab sm:active:cursor-grabbing transition-all select-none sm:select-auto group/card ${
          isDragging ? 'opacity-35 scale-[0.97] border-dashed border-[#402D7F]' : ''
        }`}
      >
        {/* COMPACT THUMBNAIL MODE (Auto-pulls latest uploaded image + Hover Zoom Preview) */}
        {cardLayout === 'compact' ? (
          <>
            {/* Thin 3.5px Brand Color Accent Strip */}
            <div style={{ backgroundColor: brandColor }} className="h-[3.5px] w-full" />
            <div className="p-2.5 space-y-2">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {clientFilter === 'All' && client && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5E5A72] bg-[#F8F6FD] px-1.5 py-0.5 rounded">
                        <span
                          style={{ backgroundColor: brandColor }}
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                        />
                        <span className="truncate max-w-[92px]">{client.brandName}</span>
                      </span>
                    )}
                    <Badge tone={statusTone(art.status)} className="text-[9.5px] px-1.5 py-0">
                      {thLabel(art.status)}
                    </Badge>
                  </div>
                  <p className="text-[12.5px] font-semibold text-[#28243A] leading-snug line-clamp-2">
                    {art.name}
                  </p>
                </div>

                {/* Auto-pulled 58x58 Thumbnail (only shown when an image has been uploaded in the artwork) */}
                {latestCardImg && (
                  <div
                    onMouseEnter={(e) => {
                      if (!window.matchMedia('(hover: hover)').matches) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      setHoverPreview({
                        url: latestCardImg,
                        title: art.name,
                        x: rect.right,
                        y: rect.top,
                      });
                    }}
                    onMouseLeave={() => setHoverPreview(null)}
                    className="w-[58px] h-[58px] rounded-[9px] overflow-hidden border border-[#ECE9F3] bg-[#181523] shrink-0"
                  >
                    <img src={latestCardImg} alt={art.name} className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              {art.textDesign?.trim() && (
                <p className="text-[10.5px] text-[#5E5A72] bg-[#F8F6FD] rounded-md px-2 py-1 line-clamp-1 border border-[#F1EEF7]">
                  {art.textDesign}
                </p>
              )}
            </div>
          </>
        ) : (
          /* COVER MODE (Full-width cover image auto-pulled from latest upload) */
          <>
            {latestCardImg ? (
              <div className="relative h-36 bg-[#1A1626] overflow-hidden">
                <img src={latestCardImg} alt={art.name} className="w-full h-full object-cover" />
                <div className="absolute inset-x-0 top-0 p-2 flex items-center justify-between bg-gradient-to-b from-black/55 to-transparent">
                  <span className="text-[11px] font-semibold bg-black/45 text-white backdrop-blur-xs px-2 py-0.5 rounded-full">
                    {client?.brandName}
                  </span>
                  <Badge tone={statusTone(art.status)} className="bg-white/95 border-none text-[11px]">
                    {thLabel(art.status)}
                  </Badge>
                </div>
              </div>
            ) : (
              <div
                style={{ background: art.previewGradient }}
                className="h-11 px-3 py-1.5 flex items-center justify-between text-white"
              >
                <span className="text-[10.5px] font-semibold bg-black/20 backdrop-blur-xs px-2 py-0.5 rounded-full truncate max-w-[130px]">
                  {client?.brandName}
                </span>
                <Badge tone={statusTone(art.status)} className="bg-white/95 border-none text-[11px]">
                  {thLabel(art.status)}
                </Badge>
              </div>
            )}
            <div className="p-3 pb-2 space-y-2">
              <p className="text-[13px] font-semibold text-[#28243A] leading-snug line-clamp-2">{art.name}</p>
              {art.textDesign?.trim() && (
                <p className="text-[11px] text-[#5E5A72] bg-[#F8F6FD] rounded-md px-2 py-1 line-clamp-2 border border-[#F1EEF7]">
                  {art.textDesign}
                </p>
              )}
            </div>
          </>
        )}

        {/* Shared Trello-style Footer Indicators */}
        <div className="px-2.5 pb-2.5 pt-1.5 border-t border-[#F1EEF7] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap text-[11px] text-[#5E5A72]">
            {hasBrief && (
              <span title="มีข้อความบรีฟ / Text Design" className="text-[#402D7F]">
                <AlignLeft className="w-3.5 h-3.5" />
              </span>
            )}
            {checklist.length > 0 && (
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] font-semibold ${
                  allChecksDone
                    ? 'bg-[#E6F7EF] text-[#177A4D]'
                    : 'bg-[#F3F0FA] text-[#312166]'
                }`}
              >
                <CheckSquare className="w-3 h-3" />
                {doneChecks}/{checklist.length}
              </span>
            )}
            {(art.reviewers ?? []).length > 0 && (() => {
              const revs = art.reviewers ?? [];
              const approvedN = revs.filter((r) => r.status === 'Approved').length;
              const hasChanges = revs.some((r) => r.status === 'Changes Requested');
              const allOk = approvedN === revs.length;
              const tooltipText = revs
                .map(
                  (r) =>
                    `${r.roleLabel} (${r.name}): ${
                      r.status === 'Approved'
                        ? 'ผ่าน'
                        : r.status === 'Changes Requested'
                        ? 'ขอแก้'
                        : 'รอตรวจ'
                    }`
                )
                .join('\n');
              return (
                <span
                  title={tooltipText}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                    hasChanges
                      ? 'bg-[#FEF2F4] text-[#D44F64]'
                      : allOk
                      ? 'bg-[#E6F7EF] text-[#177A4D]'
                      : 'bg-[#F3F0FA] text-[#312166]'
                  }`}
                >
                  <UserCheck className="w-3 h-3" />
                  <span>
                    {approvedN}/{revs.length}
                  </span>
                  <span className="inline-flex items-center gap-0.5 ml-0.5">
                    {revs.map((r) => (
                      <span
                        key={r.id}
                        className={`w-1.5 h-1.5 rounded-full ${
                          r.status === 'Approved'
                            ? 'bg-[#22A06B]'
                            : r.status === 'Changes Requested'
                            ? 'bg-[#E87586]'
                            : 'bg-[#E9AC50]'
                        }`}
                      />
                    ))}
                  </span>
                </span>
              );
            })()}
            {attachmentCount > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[#5E5A72]">
                <Paperclip className="w-3 h-3" /> {attachmentCount}
              </span>
            )}
            {art.feedbacks.length > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[#5E5A72]">
                <MessageSquare className="w-3 h-3" /> {art.feedbacks.length}
              </span>
            )}
            {(art.pinComments ?? []).filter((p) => !p.resolved).length > 0 && (
              <span
                title="จำนวนหมุดจุดแก้ที่ยังเปิดอยู่"
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#FEF2F4] text-[#D44F64] text-[11px] font-semibold"
              >
                <MapPin className="w-3 h-3" />
                {(art.pinComments ?? []).filter((p) => !p.resolved).length}
              </span>
            )}
            {showMonth && (
              <span className="text-[10.5px] text-[#706C84]">{formatMonthLabel(getArtworkMonthKey(art))}</span>
            )}
          </div>
          {designer && <Avatar name={designer.fullName} color={designer.avatarColor} size="xs" />}
        </div>

        {/* Mobile Quick Move Control (< sm): HTML5 drag-and-drop is unsupported on touchscreens */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="sm:hidden px-2.5 py-2 bg-[#F8F6FD] border-t border-[#ECE9F3] flex items-center justify-between gap-2"
        >
          <span className="text-[11px] font-medium text-[#5E5A72] shrink-0">
            {showMonth ? 'ย้ายสถานะ:' : 'ย้ายเดือน:'}
          </span>
          {showMonth ? (
            <select
              aria-label={`ย้ายสถานะงาน ${art.name}`}
              value={art.status}
              onChange={(e) => {
                const nextStatus = e.target.value as ArtworkStatus;
                updateArtwork(art.id, { status: nextStatus });
                pushToast(`ย้ายงานไป "${thLabel(nextStatus)}" แล้ว`, art.name);
              }}
              className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-white border border-[#DCD6EE] text-[12px] font-medium text-[#312166] focus:outline-none focus:ring-2 focus:ring-[#402D7F]/25"
            >
              {ARTWORK_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {thLabel(st)}
                </option>
              ))}
            </select>
          ) : (
            <select
              aria-label={`ย้ายเดือนงาน ${art.name}`}
              value={getArtworkMonthKey(art)}
              onChange={(e) => {
                const nextMk = e.target.value;
                updateArtwork(art.id, { monthKey: nextMk });
                pushToast(`ย้ายไปเดือน ${formatMonthLabel(nextMk, true)} แล้ว`, art.name);
              }}
              className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-white border border-[#DCD6EE] text-[12px] font-medium text-[#312166] focus:outline-none focus:ring-2 focus:ring-[#402D7F]/25"
            >
              {monthColumns.map((mk) => (
                <option key={mk} value={mk}>
                  {formatMonthLabel(mk, true)}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    );
  };

  const activeBrand = clientFilter !== 'All' ? db.clients.find((c) => c.id === clientFilter) ?? null : null;
  const activeBoardBg = activeBrand ? clientBoardBgs[activeBrand.id] : undefined;

  return (
    <div className="space-y-5">
      {/* Hidden input for Per-Client Board Wallpaper */}
      <input
        ref={boardBgUploadRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUploadBoardBg}
      />

      <PageHeader
        title="จัดการงานกราฟิกและครีเอทีฟ"
        description="จัดการบอร์ดงานกราฟิกรายเดือน อัปโหลดรูปตรวจเวอร์ชัน ใส่ข้อความ Text Design และเช็กลิสต์ส่งงาน"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                const targetCid =
                  clientFilter !== 'All'
                    ? clientFilter
                    : accessibleClients[0]?.id ?? db.clients[0]?.id ?? '';
                setShareClientId(targetCid);
                const preselected = db.artworks
                  .filter(
                    (a) =>
                      a.clientId === targetCid &&
                      (a.status === 'Client Review' || a.status === 'Internal Review')
                  )
                  .map((a) => a.id);
                setShareSelectedIds(preselected);
                setShareModalOpen(true);
              }}
            >
              <Send className="w-4 h-4" /> เลือกงานส่งลูกค้า
            </Button>
            {activeBrand && view === 'monthly' && (
              <Button variant="outline" onClick={() => setBgModalOpen(true)} title={`ตั้งค่าพื้นหลังบอร์ดของ ${activeBrand.brandName}`}>
                <ImagePlus className="w-4 h-4" /> พื้นหลังบอร์ด
              </Button>
            )}
            {view === 'monthly' && (
              <Button variant="outline" onClick={() => setAddingMonthOpen(true)}>
                <Calendar className="w-4 h-4" /> เพิ่มเดือน
              </Button>
            )}
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" /> สร้างบรีฟงานกราฟิก
            </Button>
          </div>
        }
      />

      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            active={view}
            onChange={setView}
            tabs={[
              { id: 'monthly', label: 'บอร์ดรายเดือน', count: monthColumns.length },
              { id: 'board', label: 'บอร์ดขั้นตอนงาน' },
              { id: 'gallery', label: 'แกลเลอรีงานกราฟิก', count: filteredArtworks.length },
              { id: 'revisions', label: 'ติดตามโควตาแก้ไข' },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPendingMyReviewOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-[10px] text-[12px] font-semibold border cursor-pointer transition-all inline-flex items-center gap-1.5 ${
                pendingMyReviewOnly
                  ? 'bg-[#402D7F] text-white border-[#402D7F] shadow-soft'
                  : 'bg-[#F8F6FD] text-[#312166] border-[#E7DFFC] hover:border-[#402D7F]'
              }`}
              title={`แสดงเฉพาะงานที่รอ ${currentUser.fullName} ตรวจ`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>รอฉันตรวจ</span>
              {pendingMyReviewCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10.5px] font-bold ${
                    pendingMyReviewOnly ? 'bg-white/25 text-white' : 'bg-[#402D7F] text-white'
                  }`}
                >
                  {pendingMyReviewCount}
                </span>
              )}
            </button>
            {(view === 'monthly' || view === 'board') && (
              <div className="inline-flex items-center p-0.5 rounded-[10px] bg-[#F3F0FA] border border-[#ECE9F3]">
                <button
                  type="button"
                  onClick={() => setCardLayout('compact')}
                  className={`px-2.5 py-1 rounded-[8px] text-[11.5px] font-medium flex items-center gap-1 cursor-pointer transition-all ${
                    cardLayout === 'compact'
                      ? 'bg-white text-[#312166] shadow-2xs'
                      : 'text-[#5E5A72] hover:text-[#28243A]'
                  }`}
                  title="แสดงรูปย่อข้างชื่อ + ชี้เมาส์เพื่อขยายดู"
                >
                  <LayoutList className="w-3.5 h-3.5" /> กะทัดรัด
                </button>
                <button
                  type="button"
                  onClick={() => setCardLayout('cover')}
                  className={`px-2.5 py-1 rounded-[8px] text-[11.5px] font-medium flex items-center gap-1 cursor-pointer transition-all ${
                    cardLayout === 'cover'
                      ? 'bg-white text-[#312166] shadow-2xs'
                      : 'text-[#5E5A72] hover:text-[#28243A]'
                  }`}
                  title="แสดงภาพปกใหญ่เต็มการ์ด"
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> ภาพปกใหญ่
                </button>
              </div>
            )}
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#706C84] absolute left-3 top-3.5 sm:top-2.5" aria-hidden="true" />
              <Input
                aria-label="ค้นหางานกราฟิกหรือข้อความบนภาพ"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหางานหรือข้อความบนภาพ..."
                className="pl-8"
              />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-1 scroll-fade-x">
          <button
            type="button"
            onClick={() => setClientFilter('All')}
            className={`min-h-[38px] sm:min-h-0 px-3.5 py-1.5 rounded-full text-[12px] font-medium border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              clientFilter === 'All'
                ? 'bg-[#402D7F] text-white border-[#402D7F]'
                : 'bg-[#F8F6FD] text-[#5E5A72] border-[#ECE9F3]'
            }`}
          >
            ลูกค้าทั้งหมด ({db.artworks.filter((a) => canAccessClient(a.clientId)).length})
          </button>
          {accessibleClients.map((c) => {
            const count = db.artworks.filter((a) => a.clientId === c.id).length;
            const isSelected = clientFilter === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setClientFilter(c.id)}
                style={
                  isSelected
                    ? { backgroundColor: c.logoColor, borderColor: c.logoColor }
                    : undefined
                }
                className={`px-3 py-1.5 rounded-full text-[12px] font-medium border cursor-pointer transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                  isSelected
                    ? 'text-white shadow-soft'
                    : 'bg-white text-[#28243A] border-[#ECE9F3] hover:border-[#C7B7F5]'
                }`}
              >
                <span
                  style={{ backgroundColor: isSelected ? '#FFFFFF' : c.logoColor }}
                  className="w-2 h-2 rounded-full shrink-0"
                />
                {c.brandName} ({count})
              </button>
            );
          })}
        </div>
      </Card>

      {/* MONTHLY TRELLO BOARD VIEW (With Per-Client Brand Theme & Custom Background Wallpaper!) */}
      {view === 'monthly' && (
        <div
          style={
            activeBrand
              ? activeBoardBg
                ? {
                    backgroundImage: `linear-gradient(rgba(22, 18, 34, 0.42), rgba(22, 18, 34, 0.52)), url(${activeBoardBg})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }
                : {
                    background: `linear-gradient(135deg, ${activeBrand.logoColor}22 0%, #F8F7FC 52%, ${activeBrand.logoColor}18 100%)`,
                    borderColor: `${activeBrand.logoColor}44`,
                  }
              : undefined
          }
          className={`rounded-[18px] transition-all min-w-0 max-w-full ${
            activeBrand ? 'p-3 sm:p-4 border shadow-soft' : ''
          }`}
        >
          <p className="sm:hidden text-[11.5px] text-[#5E5A72] mb-2 px-1">
            ← แตะค้างที่การ์ดเพื่อลากย้ายเดือนแบบ Trello · ปัดซ้าย–ขวาเพื่อเลื่อนบอร์ด →
          </p>
          <div
            ref={boardScrollRef}
            style={{ WebkitOverflowScrolling: 'touch' }}
            className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-3 items-start w-full max-w-full overscroll-x-contain"
          >
          {monthColumns.map((mk) => {
            const items = filteredArtworks.filter((a) => getArtworkMonthKey(a) === mk);
            const doneCount = items.filter((a) => a.status === 'Approved' || a.status === 'Completed').length;
            const isOver = dragOverMonth === mk || touchOverCol === mk;
            return (
              <div
                key={mk}
                data-drop-col={mk}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverMonth !== mk) setDragOverMonth(mk);
                }}
                onDragLeave={() => {
                  if (dragOverMonth === mk) setDragOverMonth(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggingArtId) {
                    const art = db.artworks.find((a) => a.id === draggingArtId);
                    if (art && getArtworkMonthKey(art) !== mk) {
                      updateArtwork(art.id, { monthKey: mk });
                      pushToast(`ย้ายไปเดือน ${formatMonthLabel(mk, true)} แล้ว`, art.name);
                    }
                  }
                  setDraggingArtId(null);
                  setDragOverMonth(null);
                }}
                className={`w-[84vw] sm:w-[292px] shrink-0 snap-start rounded-[14px] p-3 border transition-all flex flex-col gap-2.5 ${
                  isOver
                    ? 'bg-[#F2EDFC] border-[#402D7F] ring-2 ring-[#402D7F]/25'
                    : activeBoardBg
                    ? 'bg-white/88 backdrop-blur-md border-white/60 shadow-soft-md'
                    : 'bg-[#F3F0FA]/85 border-[#ECE9F3]'
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <div>
                    <h2 className="text-[13.5px] font-bold text-[#28243A] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#402D7F]" />
                      {formatMonthLabel(mk, true)}
                    </h2>
                    <p className="text-[11px] text-[#5E5A72]">
                      เสร็จแล้ว {doneCount}/{items.length} ชิ้น
                    </p>
                  </div>
                  <span className="text-[11.5px] font-bold px-2.5 py-0.5 rounded-full bg-white text-[#402D7F] border border-[#ECE9F3]">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-2.5 sm:max-h-[68vh] sm:overflow-y-auto pr-0.5">
                  {items.map((art) => renderTrelloCard(art, false))}
                  {items.length === 0 && (
                    <div className="py-8 px-3 text-center text-[12px] text-[#706C84] border border-dashed border-[#DDD6F3] rounded-[11px] bg-white/50">
                      ยังไม่มีการ์ดในเดือนนี้ ลากมาวางหรือกดเพิ่มการ์ดด้านล่าง
                    </div>
                  )}
                </div>

                {addingMonthCol === mk ? (
                  <div className="p-2.5 rounded-[11px] bg-white border border-[#402D7F] space-y-2">
                    <textarea
                      autoFocus
                      rows={2}
                      value={quickArtTitle}
                      onChange={(e) => setQuickArtTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey && quickArtTitle.trim()) {
                          e.preventDefault();
                          handleQuickAddCard({ status: 'Briefing', targetMonthKey: mk });
                        }
                        if (e.key === 'Escape') {
                          setAddingMonthCol(null);
                          setQuickArtTitle('');
                        }
                      }}
                      placeholder="พิมพ์ชื่องานกราฟิก แล้วกด Enter..."
                      className="w-full text-[12.5px] text-[#28243A] placeholder:text-[#706C84] focus:outline-none resize-none"
                    />
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        onClick={() => handleQuickAddCard({ status: 'Briefing', targetMonthKey: mk })}
                      >
                        เพิ่มการ์ด
                      </Button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingMonthCol(null);
                          setQuickArtTitle('');
                        }}
                        className="p-1.5 rounded-lg text-[#5E5A72] hover:bg-[#F3F0FA] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingMonthCol(mk);
                      setQuickArtTitle('');
                    }}
                    className="w-full py-2 px-2.5 rounded-[10px] text-left text-[12.5px] font-medium text-[#5E5A72] hover:bg-white hover:text-[#312166] transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> เพิ่มการ์ดในเดือนนี้
                  </button>
                )}
              </div>
            );
          })}

          {/* Add Month Column Button at the right end of the Trello board */}
          <button
            type="button"
            onClick={() => setAddingMonthOpen(true)}
            className={`w-[240px] shrink-0 rounded-[14px] p-4 border-2 border-dashed font-semibold text-[13px] flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              activeBoardBg
                ? 'border-white/50 bg-black/35 backdrop-blur-sm text-white hover:bg-black/50'
                : 'border-[#D8CFF3] bg-white/75 hover:bg-[#F8F6FD] hover:border-[#402D7F] text-[#312166]'
            }`}
          >
            <Plus className="w-4 h-4" /> เพิ่มคอลัมน์เดือนใหม่
          </button>
          </div>
        </div>
      )}

      {/* GALLERY VIEW */}
      {view === 'gallery' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredArtworks.map((art) => {
            const client = db.clients.find((c) => c.id === art.clientId);
            const designer = db.employees.find((e) => e.id === art.designerId);
            const revPct = Math.min(100, Math.round((art.usedRevisions / Math.max(1, art.revisionQuota)) * 100));
            const checklist = art.checklist ?? [];
            const doneChecks = checklist.filter((c) => c.done).length;
            return (
              <Card
                key={art.id}
                onClick={() => setSelectedArtworkId(art.id)}
                className="overflow-hidden hover:border-[#C7B7F5] hover:shadow-soft-md transition-all cursor-pointer flex flex-col"
              >
                {art.imageUrl ? (
                  <div className="h-44 relative bg-[#1A1626] overflow-hidden">
                    <img src={art.imageUrl} alt={art.name} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/30 p-4 flex flex-col justify-between text-white">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-black/40 backdrop-blur-xs text-[11px] font-medium">
                          {client?.brandName}
                        </span>
                        <Badge tone={statusTone(art.status)} className="bg-white/95 border-none">
                          {thLabel(art.status)}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-[11px] text-white/80">
                          {art.artworkType} · {formatMonthLabel(getArtworkMonthKey(art))}
                        </p>
                        <h2 className="text-[16px] font-bold leading-snug line-clamp-2">{art.name}</h2>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{ background: art.previewGradient }}
                    className="h-44 p-4 flex flex-col justify-between text-white relative"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[11px] font-medium">
                        {client?.brandName}
                      </span>
                      <Badge tone={statusTone(art.status)} className="bg-white/95 border-none">
                        {thLabel(art.status)}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-[11px] text-white/80">
                        {art.artworkType} · {formatMonthLabel(getArtworkMonthKey(art))}
                      </p>
                      <h2 className="text-[16px] font-bold leading-snug line-clamp-2">{art.name}</h2>
                    </div>
                  </div>
                )}

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <p className="text-[12.5px] text-[#5E5A72] line-clamp-2">
                      {art.textDesign?.trim() || art.description || 'คลิกเพื่อเพิ่มข้อความบนภาพ (Text Design) หรืออัปโหลดรูป'}
                    </p>
                    <div className="flex items-center justify-between text-[11.5px] text-[#5E5A72]">
                      <span>{art.dimensions}</span>
                      <span>ส่งงาน {formatDate(art.deadline)}</span>
                    </div>
                  </div>

                  <div className="space-y-1 pt-2 border-t border-[#F1EEF7]">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#5E5A72] flex items-center gap-1">
                        <History className="w-3 h-3" /> ใช้สิทธิ์แก้ไขแล้ว
                      </span>
                      <span className="font-semibold text-[#28243A]">
                        {art.usedRevisions} / {art.revisionQuota} ครั้ง
                      </span>
                    </div>
                    <ProgressBar value={revPct} color={revPct >= 100 ? '#E87586' : '#402D7F'} />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#F1EEF7]">
                    <div className="flex items-center gap-2">
                      {designer && <Avatar name={designer.fullName} color={designer.avatarColor} size="xs" />}
                      <span className="text-[12px] text-[#28243A] font-medium">{designer?.nickname ?? 'ยังไม่ระบุ'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11.5px] text-[#5E5A72]">
                      {checklist.length > 0 && (
                        <span className="flex items-center gap-1 text-[#177A4D]">
                          <CheckSquare className="w-3.5 h-3.5" /> {doneChecks}/{checklist.length}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" /> {art.feedbacks.length}
                      </span>
                      <span className="flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5" /> v{art.revisions.length + 1}
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* WORKFLOW STATUS BOARD VIEW */}
      {view === 'board' && (
        <div className="space-y-2">
          <p className="sm:hidden text-[11.5px] text-[#5E5A72] px-1">
            ← แตะค้างที่การ์ดเพื่อลากย้ายสถานะแบบ Trello · ปัดซ้าย–ขวาเพื่อเลื่อนบอร์ด →
          </p>
          <div
            ref={boardScrollRef}
            style={{ WebkitOverflowScrolling: 'touch' }}
            className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-4 items-start w-full max-w-full overscroll-x-contain"
          >
          {ARTWORK_STATUSES.map((st) => {
            const items = filteredArtworks.filter((a) => a.status === st);
            const isOver = dragOverStage === st || touchOverCol === st;
            return (
              <div
                key={st}
                data-drop-col={st}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverStage !== st) setDragOverStage(st);
                }}
                onDragLeave={() => {
                  if (dragOverStage === st) setDragOverStage(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggingArtId) {
                    const art = db.artworks.find((a) => a.id === draggingArtId);
                    if (art && art.status !== st) {
                      updateArtwork(art.id, { status: st });
                      pushToast(`ย้ายงานไป "${thLabel(st)}" แล้ว`, art.name);
                    }
                  }
                  setDraggingArtId(null);
                  setDragOverStage(null);
                }}
                className={`w-[84vw] sm:w-[280px] shrink-0 snap-start rounded-[14px] p-3 border transition-all flex flex-col gap-2.5 ${
                  isOver
                    ? 'bg-[#F2EDFC] border-[#402D7F] ring-2 ring-[#402D7F]/25'
                    : 'bg-[#F3F0FA]/75 border-[#ECE9F3]'
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-[12.5px] font-bold text-[#28243A]">{thLabel(st)}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#402D7F]">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {items.map((art) => renderTrelloCard(art, true))}
                </div>

                {addingStage === st ? (
                  <div className="p-2.5 rounded-[11px] bg-white border border-[#402D7F] space-y-2">
                    <textarea
                      autoFocus
                      rows={2}
                      value={quickArtTitle}
                      onChange={(e) => setQuickArtTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey && quickArtTitle.trim()) {
                          e.preventDefault();
                          handleQuickAddCard({
                            status: st,
                            targetMonthKey: new Date().toISOString().slice(0, 7),
                          });
                        }
                        if (e.key === 'Escape') {
                          setAddingStage(null);
                          setQuickArtTitle('');
                        }
                      }}
                      placeholder="พิมพ์ชื่องานกราฟิก แล้วกด Enter..."
                      className="w-full text-[12.5px] text-[#28243A] placeholder:text-[#706C84] focus:outline-none resize-none"
                    />
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        onClick={() =>
                          handleQuickAddCard({
                            status: st,
                            targetMonthKey: new Date().toISOString().slice(0, 7),
                          })
                        }
                      >
                        เพิ่มการ์ด
                      </Button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingStage(null);
                          setQuickArtTitle('');
                        }}
                        className="p-1.5 rounded-lg text-[#5E5A72] hover:bg-[#F3F0FA] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingStage(st);
                      setQuickArtTitle('');
                    }}
                    className="w-full py-2 px-2.5 rounded-[10px] text-left text-[12.5px] font-medium text-[#5E5A72] hover:bg-white hover:text-[#312166] transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> เพิ่มการ์ด
                  </button>
                )}
              </div>
            );
          })}
          </div>
        </div>
      )}

      {/* REVISIONS TABLE VIEW */}
      {view === 'revisions' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[11.5px] font-semibold text-[#5E5A72]">
                  <th className="py-3 px-4">ชื่องานกราฟิก</th>
                  <th className="py-3 px-4">ลูกค้า</th>
                  <th className="py-3 px-4">เดือน</th>
                  <th className="py-3 px-4">สถานะ</th>
                  <th className="py-3 px-4">ใช้โควตาแล้ว</th>
                  <th className="py-3 px-4">คงเหลือ</th>
                  <th className="py-3 px-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EEF7] text-[13px]">
                {filteredArtworks.map((art) => {
                  const client = db.clients.find((c) => c.id === art.clientId);
                  const remaining = Math.max(0, art.revisionQuota - art.usedRevisions);
                  return (
                    <tr key={art.id} className="hover:bg-[#F8F6FD]/60">
                      <td className="py-3.5 px-4 font-semibold text-[#28243A]">{art.name}</td>
                      <td className="py-3.5 px-4 text-[#5E5A72]">{client?.brandName}</td>
                      <td className="py-3.5 px-4 text-[#5E5A72]">{formatMonthLabel(getArtworkMonthKey(art))}</td>
                      <td className="py-3.5 px-4">
                        <Badge tone={statusTone(art.status)}>{thLabel(art.status)}</Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        {art.usedRevisions} / {art.revisionQuota} ครั้ง
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone={remaining === 0 ? 'danger' : 'success'}>เหลือ {remaining} ครั้ง</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Button size="sm" variant="secondary" onClick={() => setSelectedArtworkId(art.id)}>
                          ตรวจงานและเปรียบเทียบ
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ARTWORK DETAIL MODAL */}
      <Modal
        open={Boolean(selectedArtwork)}
        onClose={() => setSelectedArtworkId(null)}
        title={selectedArtwork?.name ?? ''}
        subtitle={
          selectedArtwork
            ? `${selectedArtwork.artworkType} · ${selectedArtwork.dimensions} · ${formatMonthLabel(
                getArtworkMonthKey(selectedArtwork),
                true
              )}`
            : ''
        }
        size="xl"
      >
        {selectedArtwork && (
          <div className="space-y-6">
            {/* Hidden file inputs for image uploads */}
            <input
              ref={latestUploadRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleUploadVersionImage(selectedArtwork, 'latest', e)}
            />
            <input
              ref={prevUploadRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleUploadVersionImage(selectedArtwork, 'previous', e)}
            />

            {/* Top control bar (C-04: Stacked cleanly on mobile so Select & Month never crush or overlap) */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 rounded-[12px] bg-[#F8F6FD] border border-[#ECE9F3]">
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 w-full lg:w-auto">
                <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0">
                  <span className="text-[12px] font-medium text-[#5E5A72] shrink-0">สถานะงาน:</span>
                  <Select
                    aria-label="สถานะงานกราฟิก"
                    value={selectedArtwork.status}
                    onChange={(e) => {
                      updateArtwork(selectedArtwork.id, { status: e.target.value as ArtworkStatus });
                      pushToast('อัปเดตสถานะงานแล้ว', thLabel(e.target.value));
                    }}
                    className="w-full sm:w-40 bg-white"
                  >
                    {ARTWORK_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {thLabel(st)}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0">
                  <span className="text-[12px] font-medium text-[#5E5A72] shrink-0">เดือน:</span>
                  <Input
                    aria-label="เดือนของงานกราฟิก"
                    type="month"
                    value={getArtworkMonthKey(selectedArtwork)}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      updateArtwork(selectedArtwork.id, { monthKey: e.target.value });
                      pushToast('เปลี่ยนเดือนของงานแล้ว', formatMonthLabel(e.target.value, true));
                    }}
                    className="w-full sm:w-40 bg-white"
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="purple">
                  โควตาแก้ไข: {selectedArtwork.usedRevisions} / {selectedArtwork.revisionQuota}
                </Badge>
                <Button
                  size="sm"
                  onClick={() => {
                    const url = `${window.location.origin}/portal/${selectedArtwork.clientId}?art=${selectedArtwork.id}`;
                    navigator.clipboard?.writeText(url);
                    if (
                      selectedArtwork.status !== 'Client Review' &&
                      selectedArtwork.status !== 'Approved' &&
                      selectedArtwork.status !== 'Completed'
                    ) {
                      updateArtwork(selectedArtwork.id, { status: 'Client Review' });
                    }
                    pushToast(
                      'คัดลอกลิงก์ส่งงานชิ้นนี้ให้ลูกค้าแล้ว',
                      'วางลิงก์ใน LINE ลูกค้าเพื่อตรวจและปักหมุดเฉพาะงานนี้ได้เลย'
                    );
                  }}
                >
                  <Send className="w-3.5 h-3.5" /> ส่งงานชิ้นนี้ให้ลูกค้า
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    window.open(`/portal/${selectedArtwork.clientId}?art=${selectedArtwork.id}`, '_blank')
                  }
                  title="เปิดดูหน้าตรวจงานที่ลูกค้าจะเห็น"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> ดูหน้าลูกค้า
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleDownloadImage(
                      selectedArtwork.imageUrl,
                      `${selectedArtwork.name}_latest`,
                      'กดอัปโหลดรูปเวอร์ชันล่าสุดก่อนดาวน์โหลด'
                    )
                  }
                >
                  <Download className="w-3.5 h-3.5" /> ดาวน์โหลด
                </Button>
              </div>
            </div>

            {/* Version Comparison with REAL Image Upload — Pixel-aligned headers + Download buttons + Previous Versions Gallery */}
            {(() => {
              const prevVersions = getPreviousVersions(selectedArtwork);
              const activePrev =
                prevVersions.find((v) => v.id === selectedPrevVersionId) ??
                prevVersions[prevVersions.length - 1] ??
                null;
              const latestVerNum = Math.max(selectedArtwork.revisions.length + 1, prevVersions.length + 1);

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                    {/* Previous version */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 min-h-[36px]">
                        <p className="text-[12.5px] font-semibold text-[#5E5A72] flex items-center gap-1.5">
                          <GitCompare className="w-3.5 h-3.5 text-[#402D7F] shrink-0" />
                          <span>
                            เวอร์ชันก่อนหน้า {activePrev ? `(${activePrev.version})` : '(ยังไม่มี)'}
                          </span>
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!activePrev}
                            onClick={() =>
                              handleDownloadImage(
                                activePrev?.imageUrl,
                                `${selectedArtwork.name}_${activePrev?.version ?? 'old'}`,
                                'ยังไม่มีรูปเวอร์ชันก่อนหน้าให้ดาวน์โหลด'
                              )
                            }
                            title="ดาวน์โหลดเวอร์ชันก่อนหน้า"
                          >
                            <Download className="w-3.5 h-3.5" /> โหลดไฟล์เก่า
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={uploadingImage}
                            onClick={() => prevUploadRef.current?.click()}
                          >
                            <Upload className="w-3.5 h-3.5" /> อัปโหลดเก่า
                          </Button>
                        </div>
                      </div>
                      {activePrev ? (
                        <div className="relative h-60 rounded-[12px] overflow-hidden border border-[#ECE9F3] bg-[#181523] group">
                          <img
                            src={activePrev.imageUrl}
                            alt={`เวอร์ชันก่อนหน้า ${activePrev.version}`}
                            className="w-full h-full object-contain"
                          />
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/65 text-white text-[11px] font-semibold">
                            {activePrev.version}
                          </span>
                          <button
                            type="button"
                            onClick={() => setLightboxUrl(activePrev.imageUrl)}
                            className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-black/65 text-white text-[11px] flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <ZoomIn className="w-3.5 h-3.5" /> ดูรูปเต็ม
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => prevUploadRef.current?.click()}
                          style={{ background: selectedArtwork.previewGradient, opacity: 0.72 }}
                          className="h-60 rounded-[12px] p-4 text-white flex flex-col justify-between cursor-pointer hover:opacity-85 transition-opacity border border-transparent"
                        >
                          <span className="text-[11px] bg-black/25 px-2.5 py-1 rounded-full w-fit flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" /> คลิกเพื่ออัปโหลดแบบร่างแรก
                          </span>
                          <div>
                            <span className="text-[11px] bg-black/25 px-2 py-0.5 rounded w-fit">แบบร่างแรก</span>
                            <p className="text-[14px] font-bold mt-1">{selectedArtwork.name}</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Latest version */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 min-h-[36px]">
                        <p className="text-[12.5px] font-semibold text-[#312166] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#402D7F] shrink-0" />
                          <span>เวอร์ชันล่าสุด (v{latestVerNum}.0)</span>
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!selectedArtwork.imageUrl}
                            onClick={() =>
                              handleDownloadImage(
                                selectedArtwork.imageUrl,
                                `${selectedArtwork.name}_v${latestVerNum}`,
                                'ยังไม่มีรูปเวอร์ชันล่าสุดให้ดาวน์โหลด'
                              )
                            }
                            title="ดาวน์โหลดเวอร์ชันล่าสุด"
                          >
                            <Download className="w-3.5 h-3.5" /> โหลดไฟล์ใหม่
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={uploadingImage}
                            onClick={() => latestUploadRef.current?.click()}
                          >
                            <Upload className="w-3.5 h-3.5" />
                            {uploadingImage ? 'กำลังอัปโหลด...' : 'อัปโหลดใหม่'}
                          </Button>
                        </div>
                      </div>
                      {selectedArtwork.imageUrl ? (
                        <ArtworkPinCanvas
                          imageUrl={selectedArtwork.imageUrl}
                          alt={selectedArtwork.name}
                          pins={selectedArtwork.pinComments ?? []}
                          authorName={currentUser.fullName}
                          onChangePins={(nextPins) =>
                            updateArtwork(selectedArtwork.id, { pinComments: nextPins })
                          }
                          onOpenFullscreen={() => setPinFullscreenOpen(true)}
                          boxHeightClass="h-60"
                          topBadge={`ล่าสุด · v${latestVerNum}.0`}
                        />
                      ) : (
                        <div
                          onClick={() => latestUploadRef.current?.click()}
                          style={{ background: selectedArtwork.previewGradient }}
                          className="h-60 rounded-[12px] p-4 text-white flex flex-col justify-between ring-2 ring-[#402D7F] cursor-pointer hover:brightness-105 transition-all"
                        >
                          <span className="text-[11px] bg-white/25 backdrop-blur-xs px-2.5 py-1 rounded-full w-fit flex items-center gap-1">
                            <Upload className="w-3 h-3" /> คลิกเพื่ออัปโหลดรูปงานกราฟิกจริง
                          </span>
                          <div>
                            <span className="text-[11px] bg-white/25 px-2 py-0.5 rounded w-fit">
                              อัปเดตล่าสุด · {selectedArtwork.dimensions}
                            </span>
                            <p className="text-[14px] font-bold mt-1">{selectedArtwork.name}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Previous Versions Gallery Strip */}
                  <div className="p-3.5 rounded-[12px] bg-[#F8F6FD] border border-[#ECE9F3] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12px] font-semibold text-[#28243A] flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5 text-[#402D7F]" />
                        แกลเลอรีเวอร์ชันก่อนหน้า ({prevVersions.length} เวอร์ชัน)
                        <span className="text-[11px] font-normal text-[#5E5A72]">
                          · คลิกเลือกเพื่อเปรียบเทียบกับเวอร์ชันล่าสุด
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => prevUploadRef.current?.click()}
                        className="text-[11.5px] font-semibold text-[#402D7F] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> เพิ่มเวอร์ชันเก่า
                      </button>
                    </div>

                    <div className="flex items-center gap-3 overflow-x-auto pb-1">
                      {prevVersions.map((ver) => {
                        const isSelected = activePrev?.id === ver.id;
                        return (
                          <div
                            key={ver.id}
                            onClick={() => setSelectedPrevVersionId(ver.id)}
                            className={`w-[124px] shrink-0 rounded-[10px] overflow-hidden bg-white border transition-all cursor-pointer group ${
                              isSelected
                                ? 'border-[#402D7F] ring-2 ring-[#402D7F]/30 shadow-soft'
                                : 'border-[#ECE9F3] hover:border-[#C7B7F5]'
                            }`}
                          >
                            <div className="relative h-20 bg-[#181523] overflow-hidden">
                              <img
                                src={ver.imageUrl}
                                alt={ver.version}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[11px] font-semibold">
                                {ver.version}
                              </span>
                            </div>
                            <div className="px-2 py-1.5 flex items-center justify-between gap-1">
                              <span className="text-[11px] text-[#5E5A72] truncate">
                                {formatDate(ver.uploadedAt)}
                              </span>
                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDownloadImage(
                                      ver.imageUrl,
                                      `${selectedArtwork.name}_${ver.version}`,
                                      'ไม่พบไฟล์'
                                    );
                                  }}
                                  aria-label={`ดาวน์โหลด ${ver.version}`}
                                  className="p-1.5 rounded text-[#5E5A72] hover:text-[#402D7F] hover:bg-[#F3F0FA] cursor-pointer"
                                  title={`ดาวน์โหลด ${ver.version}`}
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteVersionTarget({
                                      art: selectedArtwork,
                                      versionId: ver.id,
                                      versionLabel: ver.version,
                                    });
                                  }}
                                  aria-label={`ลบ ${ver.version}`}
                                  className="p-1.5 rounded text-[#706C84] hover:text-[#B83249] hover:bg-[#FEF2F4] cursor-pointer"
                                  title={`ลบ ${ver.version}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => prevUploadRef.current?.click()}
                        className="w-[116px] h-[108px] shrink-0 rounded-[10px] border-2 border-dashed border-[#D8CFF3] bg-white/70 hover:bg-white hover:border-[#402D7F] text-[#312166] flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer transition-colors"
                      >
                        <Upload className="w-4 h-4" />
                        <span>เพิ่มเวอร์ชันเก่า</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* MULTI-REVIEWER SIGN-OFF PANEL (Content + Leads + Auto-Move Board) */}
            {(() => {
              const revs = selectedArtwork.reviewers ?? [];
              const approvedCount = revs.filter((r) => r.status === 'Approved').length;
              const changesCount = revs.filter((r) => r.status === 'Changes Requested').length;
              const pct = revs.length > 0 ? Math.round((approvedCount / revs.length) * 100) : 0;

              return (
                <div className="p-4 rounded-[12px] bg-white border border-[#E7DFFC] shadow-2xs space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-[14px] font-semibold text-[#28243A] flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-[#402D7F]" />
                        การตรวจงานหลายคน (Sign-off · คอนเทนต์ &amp; หัวหน้า)
                      </h4>
                      <p className="text-[11.5px] text-[#5E5A72]">
                        กด &quot;ขอแก้&quot; ระบบจะย้ายไป <strong>แก้ไขงาน</strong> · กด &quot;ผ่าน&quot; ครบทุกคนจะย้ายไป{' '}
                        <strong>รอลูกค้าตรวจ</strong> อัตโนมัติ
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {changesCount > 0 && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleResubmitReview(selectedArtwork)}
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> ส่งตรวจรอบใหม่
                        </Button>
                      )}
                      {revs.length > 0 && (
                        <Badge
                          tone={
                            changesCount > 0
                              ? 'danger'
                              : approvedCount === revs.length
                              ? 'success'
                              : 'purple'
                          }
                        >
                          ผ่านแล้ว {approvedCount} / {revs.length} คน
                        </Badge>
                      )}
                    </div>
                  </div>

                  {revs.length > 0 && (
                    <ProgressBar
                      value={pct}
                      color={changesCount > 0 ? '#E87586' : pct === 100 ? '#22A06B' : '#402D7F'}
                    />
                  )}

                  {revs.length === 0 ? (
                    <div className="p-4 rounded-[10px] bg-[#F8F6FD] border border-dashed border-[#D8CFF3] flex flex-wrap items-center justify-between gap-3">
                      <p className="text-[12.5px] text-[#5E5A72]">
                        ยังไม่ได้กำหนดผู้ตรวจสำหรับงานนี้ กดตั้งชุดมาตรฐาน (คอนเทนต์ + หัวหน้า 2 คน) ได้ในคลิกเดียว
                      </p>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleApplyStandardReviewers(selectedArtwork)}
                      >
                        <Plus className="w-3.5 h-3.5" /> ใช้ชุดผู้ตรวจมาตรฐาน (3 คน)
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {revs.map((r) => {
                        const isMe = r.employeeId === currentUser.id;
                        return (
                          <div
                            key={r.id}
                            className={`p-3 rounded-[10px] border transition-colors space-y-2 ${
                              r.status === 'Approved'
                                ? 'bg-[#F2FBF6] border-[#C6EBD7]'
                                : r.status === 'Changes Requested'
                                ? 'bg-[#FFF5F7] border-[#F6CBD3]'
                                : isMe
                                ? 'bg-[#F8F6FD] border-[#C7B7F5]'
                                : 'bg-[#FAF9FE] border-[#ECE9F3]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Badge tone="purple" className="text-[10.5px]">
                                  {r.roleLabel}
                                </Badge>
                                <span className="text-[13px] font-semibold text-[#28243A] truncate">
                                  {r.name}
                                </span>
                                {isMe && (
                                  <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#402D7F] text-white">
                                    คุณ
                                  </span>
                                )}
                                {r.status === 'Approved' && (
                                  <Badge tone="success" className="text-[10.5px]">
                                    <CheckCircle2 className="w-3 h-3" /> ผ่านแล้ว
                                  </Badge>
                                )}
                                {r.status === 'Changes Requested' && (
                                  <Badge tone="danger" className="text-[10.5px]">
                                    <AlertCircle className="w-3 h-3" /> ขอแก้ไข
                                  </Badge>
                                )}
                                {r.status === 'Pending' && (
                                  <Badge tone="warning" className="text-[10.5px]">
                                    <Clock className="w-3 h-3" /> รอตรวจ
                                  </Badge>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetReviewerStatus(selectedArtwork, r.id, 'Approved')
                                  }
                                  className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold cursor-pointer transition-colors ${
                                    r.status === 'Approved'
                                      ? 'bg-[#22A06B] text-white'
                                      : 'bg-white border border-[#C6EBD7] text-[#177A4D] hover:bg-[#E6F7EF]'
                                  }`}
                                >
                                  ✓ ผ่าน
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetReviewerStatus(
                                      selectedArtwork,
                                      r.id,
                                      'Changes Requested'
                                    )
                                  }
                                  className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold cursor-pointer transition-colors ${
                                    r.status === 'Changes Requested'
                                      ? 'bg-[#E87586] text-white'
                                      : 'bg-white border border-[#F6CBD3] text-[#D44F64] hover:bg-[#FEF2F4]'
                                  }`}
                                >
                                  ✕ ขอแก้
                                </button>
                                {r.status !== 'Pending' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSetReviewerStatus(selectedArtwork, r.id, 'Pending')
                                    }
                                    title="รีเซ็ตเป็นรอตรวจ"
                                    className="p-1.5 rounded-lg text-[#5E5A72] hover:bg-white cursor-pointer"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveReviewer(selectedArtwork, r.id)}
                                  title="ลบผู้ตรวจคนนี้"
                                  className="p-1.5 rounded-lg text-[#706C84] hover:text-[#E87586] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Quick optional comment box for this reviewer */}
                            <div className="flex items-center gap-2">
                              <Input
                                value={reviewerNoteDrafts[r.id] ?? ''}
                                onChange={(e) =>
                                  setReviewerNoteDrafts((prev) => ({
                                    ...prev,
                                    [r.id]: e.target.value,
                                  }))
                                }
                                placeholder="โน้ตเพิ่มเติมก่อนกด ผ่าน / ขอแก้ (ไม่บังคับ)..."
                                className="bg-white h-8 text-[12px]"
                              />
                              {r.reviewedAt && (
                                <span className="text-[10.5px] text-[#706C84] shrink-0">
                                  อัปเดต {r.reviewedAt}
                                </span>
                              )}
                            </div>
                            {r.note && (
                              <p className="text-[11.5px] text-[#312166] bg-white/80 rounded-md px-2.5 py-1 border border-[#ECE9F3]">
                                โน้ตล่าสุด: {r.note}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Add Custom Reviewer Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-[#F1EEF7]">
                    <Select
                      value={newReviewerRole}
                      onChange={(e) => setNewReviewerRole(e.target.value)}
                      className="sm:col-span-4 bg-[#F8F6FD]"
                    >
                      <option value="ทีมคอนเทนต์">ทีมคอนเทนต์</option>
                      <option value="หัวหน้าตรวจ 1">หัวหน้าตรวจ 1</option>
                      <option value="หัวหน้าตรวจ 2">หัวหน้าตรวจ 2</option>
                      <option value="AE / ประสานงาน">AE / ประสานงาน</option>
                      <option value="ผู้ตรวจเพิ่มเติม">ผู้ตรวจเพิ่มเติม</option>
                    </Select>
                    <Select
                      value={newReviewerEmpId}
                      onChange={(e) => setNewReviewerEmpId(e.target.value)}
                      className="sm:col-span-6 bg-[#F8F6FD]"
                    >
                      <option value="">-- เลือกพนักงานที่จะเพิ่มเป็นผู้ตรวจ --</option>
                      {db.employees
                        .filter((e) => e.isActive)
                        .map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.fullName} ({e.position})
                          </option>
                        ))}
                    </Select>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => handleAddReviewer(selectedArtwork)}
                      className="sm:col-span-2"
                    >
                      <Plus className="w-3.5 h-3.5" /> เพิ่มผู้ตรวจ
                    </Button>
                  </div>
                </div>
              );
            })()}

            {/* BRIEF / TEXT DESIGN + CHECKLIST (Trello Card Style) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Text Design & Brief */}
              <div className="p-4 rounded-[12px] bg-[#F8F6FD] border border-[#ECE9F3] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-[13.5px] font-semibold text-[#28243A] flex items-center gap-1.5 min-w-0">
                    <AlignLeft className="w-4 h-4 text-[#402D7F] shrink-0" />
                    <span className="truncate">ข้อความบนภาพ (Text Design)</span>
                  </h4>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCopyTextDesign(editTextDesign)}
                    className="shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" /> คัดลอก
                  </Button>
                </div>

                <FieldLabel label="Text Design (ข้อความที่จะใส่บนภาพ)">
                  <Textarea
                    rows={4}
                    value={editTextDesign}
                    onChange={(e) => setEditTextDesign(e.target.value)}
                    placeholder="พิมพ์ข้อความบนภาพ..."
                    className="bg-white"
                  />
                </FieldLabel>

                <FieldLabel label="รายละเอียดบรีฟเพิ่มเติม / โทนภาพ (Description)">
                  <Textarea
                    rows={2}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="ระบุโทนสี องค์ประกอบ ลิงก์ Ref หรือข้อควรระวัง..."
                    className="bg-white"
                  />
                </FieldLabel>

                <div className="flex justify-end">
                  <Button size="sm" onClick={() => handleSaveBrief(selectedArtwork)}>
                    บันทึกบรีฟและข้อความ
                  </Button>
                </div>
              </div>

              {/* Checklist */}
              <div className="p-4 rounded-[12px] bg-white border border-[#ECE9F3] space-y-3">
                {(() => {
                  const list = selectedArtwork.checklist ?? [];
                  const done = list.filter((i) => i.done).length;
                  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
                  return (
                    <>
                      <div className="flex items-center justify-between">
                        <h4 className="text-[14px] font-semibold text-[#28243A] flex items-center gap-1.5">
                          <CheckSquare className="w-4 h-4 text-[#402D7F]" /> เช็กลิสต์ส่งงาน (Checklist)
                        </h4>
                        <Badge tone={pct === 100 && list.length > 0 ? 'success' : 'purple'}>
                          {done} / {list.length} ({pct}%)
                        </Badge>
                      </div>
                      <ProgressBar value={pct} color={pct === 100 ? '#22A06B' : '#402D7F'} />

                      <div className="space-y-1.5 max-h-44 overflow-y-auto">
                        {list.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-[9px] bg-[#F8F6FD] hover:bg-[#F3F0FA] transition-colors"
                          >
                            <label className="flex items-center gap-2.5 text-[12.5px] cursor-pointer flex-1">
                              <input
                                type="checkbox"
                                checked={item.done}
                                onChange={() => handleToggleChecklistItem(selectedArtwork, item.id)}
                                className="w-4 h-4 rounded accent-[#402D7F] cursor-pointer"
                              />
                              <span
                                className={
                                  item.done ? 'line-through text-[#706C84]' : 'text-[#28243A] font-medium'
                                }
                              >
                                {item.title}
                              </span>
                            </label>
                            <button
                              type="button"
                              onClick={() => handleDeleteChecklistItem(selectedArtwork, item.id)}
                              className="p-1 text-[#706C84] hover:text-[#E87586] cursor-pointer"
                              title="ลบรายการ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        {list.length === 0 && (
                          <p className="text-[12px] text-[#706C84] py-2">ยังไม่มีเช็กลิสต์ เพิ่มรายการด้านล่างได้เลย</p>
                        )}
                      </div>

                      <div className="flex gap-2 pt-1">
                        <Input
                          value={newCheckItem}
                          onChange={(e) => setNewCheckItem(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddChecklistItem(selectedArtwork);
                            }
                          }}
                          placeholder="เพิ่มรายการเช็กลิสต์ เช่น เช็กคำผิด, ส่งไฟล์..."
                        />
                        <Button size="sm" variant="secondary" onClick={() => handleAddChecklistItem(selectedArtwork)}>
                          เพิ่ม
                        </Button>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* SOURCE FILES LINK SECTION (PSD / AI / Canva / Figma / Google Drive) */}
            <div className="p-4 rounded-[12px] bg-[#F8F6FD] border border-[#ECE9F3] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-[14px] font-semibold text-[#28243A] flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-[#402D7F]" />
                  ลิงก์ไฟล์ต้นฉบับสำหรับแก้ไขต่อ (PSD / AI / Canva / Figma / Drive)
                </h4>
                <Badge tone="purple">{(selectedArtwork.sourceLinks ?? []).length} ลิงก์</Badge>
              </div>

              {(selectedArtwork.sourceLinks ?? []).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {(selectedArtwork.sourceLinks ?? []).map((link) => {
                    const typeColors: Record<SourceFileType, string> = {
                      PSD: 'bg-[#E3F2FD] text-[#1565C0]',
                      AI: 'bg-[#FFF3E0] text-[#E65100]',
                      Canva: 'bg-[#E0F7FA] text-[#00838F]',
                      Figma: 'bg-[#F3E5F5] text-[#6A1B9A]',
                      'Google Drive': 'bg-[#E8F5E9] text-[#2E7D32]',
                      PDF: 'bg-[#FFEBEE] text-[#C62828]',
                      ZIP: 'bg-[#ECEFF1] text-[#37474F]',
                      Other: 'bg-[#F3F0FA] text-[#312166]',
                    };
                    return (
                      <div
                        key={link.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-white border border-[#ECE9F3] hover:border-[#C7B7F5] transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`px-2 py-0.5 rounded text-[10.5px] font-bold shrink-0 ${
                              typeColors[link.fileType] ?? typeColors.Other
                            }`}
                          >
                            {link.fileType}
                          </span>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[12.5px] font-medium text-[#28243A] hover:text-[#402D7F] truncate flex items-center gap-1"
                            title={link.url}
                          >
                            <span className="truncate">{link.label}</span>
                            <ExternalLink className="w-3 h-3 shrink-0 text-[#402D7F]" />
                          </a>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyTextDesign(link.url)}
                            className="p-1 rounded text-[#5E5A72] hover:text-[#402D7F] hover:bg-[#F3F0FA] cursor-pointer"
                            title="คัดลอกลิงก์"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSourceLink(selectedArtwork, link.id)}
                            className="p-1 rounded text-[#706C84] hover:text-[#E87586] hover:bg-[#FEF2F4] cursor-pointer"
                            title="ลบลิงก์"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[12px] text-[#706C84]">
                  ยังไม่มีลิงก์ไฟล์ต้นฉบับ — วางลิงก์ Google Drive, Canva, Figma หรือไฟล์ PSD/AI ด้านล่างเพื่อให้ทีมกดเปิดแก้ต่อได้ทันที
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                <Select
                  value={srcLinkType}
                  onChange={(e) => setSrcLinkType(e.target.value as SourceFileType)}
                  className="sm:col-span-2 bg-white"
                >
                  <option value="PSD">PSD</option>
                  <option value="AI">AI</option>
                  <option value="Canva">Canva</option>
                  <option value="Figma">Figma</option>
                  <option value="Google Drive">Google Drive</option>
                  <option value="PDF">PDF</option>
                  <option value="ZIP">ZIP</option>
                  <option value="Other">อื่นๆ</option>
                </Select>
                <Input
                  value={srcLinkLabel}
                  onChange={(e) => setSrcLinkLabel(e.target.value)}
                  placeholder="ชื่อไฟล์ / หมายเหตุ (ไม่บังคับ)"
                  className="sm:col-span-3 bg-white"
                />
                <Input
                  value={srcLinkUrl}
                  onChange={(e) => setSrcLinkUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSourceLink(selectedArtwork);
                    }
                  }}
                  placeholder="วางลิงก์ไฟล์ เช่น https://drive.google.com/..."
                  className="sm:col-span-5 bg-white"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleAddSourceLink(selectedArtwork)}
                  className="sm:col-span-2"
                >
                  <Plus className="w-3.5 h-3.5" /> เพิ่มลิงก์
                </Button>
              </div>
            </div>

            {/* Revision History */}
            <div className="space-y-3">
              <h4 className="text-[14px] font-semibold text-[#28243A]">ประวัติการแก้ไข (Revision History)</h4>
              <div className="space-y-2">
                {selectedArtwork.revisions.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-[10px] bg-[#F8F6FD] border border-[#F1EEF7] text-[12.5px]"
                  >
                    <div className="flex items-center justify-between">
                      <Badge tone="purple">{r.version}</Badge>
                      <span className="text-[11px] text-[#706C84]">
                        {formatDate(r.date)} · {r.designerName}
                      </span>
                    </div>
                    <p className="text-[#28243A] mt-1.5">{r.notes}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={revNote}
                  onChange={(e) => setRevNote(e.target.value)}
                  placeholder="บันทึกรายละเอียดที่แก้ไข..."
                />
                <Button size="sm" onClick={() => handleLogRevision(selectedArtwork)}>
                  บันทึก
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* CREATE ARTWORK MODAL */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="สร้างบรีฟงานกราฟิก"
        subtitle="ผูกกับลูกค้า เดือนที่ลงโพสต์ ข้อความ Text Design และแนบรูปตัวอย่างได้ทันที"
      >
        <form onSubmit={handleCreateArtwork} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="ชื่องานกราฟิก" required>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="พิมพ์ชื่องานกราฟิก..."
              />
            </FieldLabel>
            <FieldLabel label="ลูกค้า" required>
              <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
                {accessibleClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.brandName}
                  </option>
                ))}
              </Select>
            </FieldLabel>
            <FieldLabel label="เดือนของบอร์ดงาน">
              <Input type="month" value={monthKey} onChange={(e) => setMonthKey(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="กำหนดส่งงาน">
              <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="ประเภทงาน">
              <Input value={artworkType} onChange={(e) => setArtworkType(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="ขนาดภาพ">
              <Input value={dimensions} onChange={(e) => setDimensions(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="ดีไซเนอร์ผู้รับผิดชอบ">
              <Select value={designerId} onChange={(e) => setDesignerId(e.target.value)}>
                {db.employees
                  .filter((e) => e.isActive)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.fullName}
                    </option>
                  ))}
              </Select>
            </FieldLabel>
            <FieldLabel label="โควตาการแก้ไข (ครั้ง)">
              <Input
                type="number"
                min={1}
                max={10}
                value={revisionQuota}
                onChange={(e) => setRevisionQuota(Number(e.target.value))}
              />
            </FieldLabel>
          </div>

          <FieldLabel label="ข้อความบนภาพ (Text Design)">
            <Textarea
              rows={3}
              value={textDesign}
              onChange={(e) => setTextDesign(e.target.value)}
              placeholder="พิมพ์ข้อความหลัก / คำโปรยที่จะให้กราฟิกวางบนภาพ..."
            />
          </FieldLabel>

          <FieldLabel label="รายละเอียดบรีฟเพิ่มเติม">
            <Textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="โทนภาพ องค์ประกอบ หรือหมายเหตุสำหรับดีไซเนอร์..."
            />
          </FieldLabel>

          <div>
            <input
              ref={createUploadRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleCreateImageSelect}
            />
            <div className="flex items-center justify-between gap-3 p-3 rounded-[10px] border border-dashed border-[#D8CFF3] bg-[#F8F6FD]">
              <div className="flex items-center gap-3">
                {createImageUrl ? (
                  <img
                    src={createImageUrl}
                    alt="ตัวอย่างรูป"
                    className="w-12 h-12 rounded-lg object-cover border border-[#ECE9F3]"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-white border border-[#ECE9F3] flex items-center justify-center text-[#402D7F]">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <p className="text-[12.5px] font-semibold text-[#28243A]">
                    {createImageUrl ? 'แนบรูปภาพแล้ว' : 'แนบรูปภาพงานหรือภาพตัวอย่าง (ไม่บังคับ)'}
                  </p>
                  <p className="text-[11px] text-[#5E5A72]">รองรับ JPG, PNG, WebP (ย่อขนาดอัตโนมัติ)</p>
                </div>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={() => createUploadRef.current?.click()}>
                <Upload className="w-3.5 h-3.5" /> เลือกรูป
              </Button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              ยกเลิก
            </Button>
            <Button type="submit">สร้างบรีฟงาน</Button>
          </div>
        </form>
      </Modal>

      {/* ADD MONTH MODAL */}
      <Modal
        open={addingMonthOpen}
        onClose={() => setAddingMonthOpen(false)}
        title="เพิ่มคอลัมน์เดือนใหม่"
        subtitle="เลือกเดือนและปีเพื่อสร้างลิสต์แยกงานกราฟิกแบบรายเดือน"
        size="md"
      >
        <div className="space-y-4">
          <FieldLabel label="เลือกเดือน">
            <Input type="month" value={newMonthValue} onChange={(e) => setNewMonthValue(e.target.value)} />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-2 border-t border-[#F1EEF7]">
            <Button variant="outline" onClick={() => setAddingMonthOpen(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleAddMonthColumn}>เพิ่มคอลัมน์เดือน</Button>
          </div>
        </div>
      </Modal>

      {/* MULTI-SELECT ARTWORKS TO SEND TO CLIENT MODAL */}
      <Modal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        title="เลือกงานกราฟิกที่จะส่งให้ลูกค้าตรวจ"
        subtitle="ติ๊กเลือกเฉพาะชิ้นงานที่ต้องการส่ง (เลือกกี่ชิ้นก็ได้) แล้วคัดลอกลิงก์ส่งใน LINE ได้ทันที"
        size="lg"
      >
        {(() => {
          const clientArts = db.artworks.filter((a) => a.clientId === shareClientId);
          const allSelected =
            clientArts.length > 0 && clientArts.every((a) => shareSelectedIds.includes(a.id));
          const shareUrl =
            shareSelectedIds.length > 0
              ? `${window.location.origin}/portal/${shareClientId}?arts=${shareSelectedIds.join(',')}`
              : '';

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="w-full sm:w-60">
                  <FieldLabel label="เลือกแบรนด์ลูกค้า">
                    <Select
                      value={shareClientId}
                      onChange={(e) => {
                        const cid = e.target.value;
                        setShareClientId(cid);
                        setShareSelectedIds([]);
                      }}
                    >
                      {accessibleClients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.brandName}
                        </option>
                      ))}
                    </Select>
                  </FieldLabel>
                </div>
                {clientArts.length > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setShareSelectedIds(allSelected ? [] : clientArts.map((a) => a.id))
                    }
                  >
                    {allSelected ? 'ล้างที่เลือกทั้งหมด' : `เลือกทั้งหมด (${clientArts.length})`}
                  </Button>
                )}
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                {clientArts.length === 0 ? (
                  <p className="py-8 text-center text-[13px] text-[#706C84]">
                    ยังไม่มีงานกราฟิกของแบรนด์นี้
                  </p>
                ) : (
                  clientArts.map((art) => {
                    const checked = shareSelectedIds.includes(art.id);
                    const thumb = art.imageUrl || getPreviousVersions(art).slice(-1)[0]?.imageUrl;
                    return (
                      <label
                        key={art.id}
                        className={`flex items-center justify-between gap-3 p-2.5 rounded-[11px] border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#F2EDFC]/80 border-[#402D7F]'
                            : 'bg-white border-[#ECE9F3] hover:border-[#C7B7F5]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setShareSelectedIds((prev) =>
                                checked ? prev.filter((id) => id !== art.id) : [...prev, art.id]
                              )
                            }
                            className="w-4 h-4 rounded accent-[#402D7F] shrink-0 cursor-pointer"
                          />
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={art.name}
                              className="w-11 h-11 rounded-lg object-cover border border-[#ECE9F3] shrink-0"
                            />
                          ) : (
                            <div
                              style={{ background: art.previewGradient }}
                              className="w-11 h-11 rounded-lg shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[#28243A] truncate">
                              {art.name}
                            </p>
                            <p className="text-[11px] text-[#5E5A72]">
                              {formatMonthLabel(getArtworkMonthKey(art))} · {art.artworkType}
                            </p>
                          </div>
                        </div>
                        <Badge tone={statusTone(art.status)} className="shrink-0">
                          {thLabel(art.status)}
                        </Badge>
                      </label>
                    );
                  })
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F1EEF7]">
                <span className="text-[12px] font-semibold text-[#402D7F]">
                  เลือกแล้ว {shareSelectedIds.length} ชิ้นงาน
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={shareSelectedIds.length === 0}
                    onClick={() => window.open(shareUrl, '_blank')}
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> เปิดดูหน้าลูกค้า
                  </Button>
                  <Button
                    size="sm"
                    disabled={shareSelectedIds.length === 0}
                    onClick={() => {
                      navigator.clipboard?.writeText(shareUrl);
                      shareSelectedIds.forEach((id) => {
                        const a = db.artworks.find((x) => x.id === id);
                        if (a && a.status !== 'Client Review' && a.status !== 'Approved' && a.status !== 'Completed') {
                          updateArtwork(a.id, { status: 'Client Review' });
                        }
                      });
                      pushToast(
                        `คัดลอกลิงก์ส่งงาน ${shareSelectedIds.length} ชิ้นแล้ว`,
                        'ส่งลิงก์ในแชท LINE ให้ลูกค้าตรวจและปักหมุดได้เลย'
                      );
                      setShareModalOpen(false);
                    }}
                  >
                    <Copy className="w-3.5 h-3.5" /> คัดลอกลิงก์ส่งลูกค้า ({shareSelectedIds.length})
                  </Button>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* BOARD BACKGROUND SETTINGS MODAL */}
      <Modal
        open={bgModalOpen && Boolean(activeBrand)}
        onClose={() => setBgModalOpen(false)}
        title={`พื้นหลังบอร์ด · ${activeBrand?.brandName ?? ''}`}
        subtitle="ใส่ภาพพื้นหลังเฉพาะแบรนด์ลูกค้านี้เพื่อให้แยกบอร์ดได้ทันทีเมื่อกดเลือก"
        size="md"
      >
        <div className="space-y-4">
          {activeBoardBg ? (
            <div className="relative h-40 rounded-[12px] overflow-hidden border border-[#ECE9F3]">
              <img src={activeBoardBg} alt="พื้นหลังบอร์ด" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div
              style={{
                background: activeBrand
                  ? `linear-gradient(135deg, ${activeBrand.logoColor}28 0%, #F8F7FC 55%, ${activeBrand.logoColor}18 100%)`
                  : '#F8F7FC',
              }}
              className="h-32 rounded-[12px] border border-dashed border-[#D8CFF3] flex flex-col items-center justify-center gap-1 text-[#5E5A72] text-[12.5px]"
            >
              <ImagePlus className="w-5 h-5 text-[#402D7F]" />
              <span>กำลังใช้ธีมสีประจำแบรนด์อัตโนมัติ</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1EEF7]">
            {activeBoardBg ? (
              <Button variant="outline" onClick={handleClearBoardBg}>
                <Trash2 className="w-3.5 h-3.5 text-[#E87586]" /> ล้างภาพพื้นหลัง
              </Button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => setBgModalOpen(false)}>
                ปิด
              </Button>
              <Button onClick={() => boardBgUploadRef.current?.click()}>
                <Upload className="w-3.5 h-3.5" /> {activeBoardBg ? 'เปลี่ยนรูปภาพ' : 'เลือกรูปพื้นหลัง'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* FLOATING HOVER ZOOM PREVIEW FOR COMPACT THUMBNAILS */}
      {hoverPreview && (
        <div
          style={{
            left: Math.min(window.innerWidth - 290, hoverPreview.x + 12),
            top: Math.max(16, Math.min(window.innerHeight - 300, hoverPreview.y - 20)),
          }}
          className="fixed z-[95] w-[268px] rounded-[14px] bg-white p-2 border border-[#E7DFFC] shadow-2xl pointer-events-none"
        >
          <div className="rounded-[10px] overflow-hidden bg-[#181523] max-h-[240px] flex items-center justify-center">
            <img
              src={hoverPreview.url}
              alt={hoverPreview.title}
              className="w-full max-h-[240px] object-contain"
            />
          </div>
          <p className="text-[11.5px] font-semibold text-[#28243A] mt-1.5 px-1 truncate">
            {hoverPreview.title}
          </p>
        </div>
      )}

      {/* FULLSCREEN INTERACTIVE PIN COMMENT LIGHTBOX (Figma Split-View Studio) */}
      {pinFullscreenOpen && selectedArtwork?.imageUrl && (
        <div
          onClick={() => setPinFullscreenOpen(false)}
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl bg-white rounded-[18px] p-4 sm:p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F1EEF7]">
              <div>
                <h3 className="text-[15px] font-bold text-[#28243A]">{selectedArtwork.name}</h3>
                <p className="text-[11.5px] text-[#5E5A72]">
                  คลิกจิ้มตรงจุดที่อยากแก้บนรูปเพื่อปักหมุดได้ทันที · ลากหมุดเพื่อย้ายตำแหน่งได้
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPinFullscreenOpen(false)}
                className="p-2 rounded-lg text-[#5E5A72] hover:bg-[#F3F0FA] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ArtworkPinCanvas
              imageUrl={selectedArtwork.imageUrl}
              alt={selectedArtwork.name}
              pins={selectedArtwork.pinComments ?? []}
              authorName={currentUser.fullName}
              onChangePins={(nextPins) =>
                updateArtwork(selectedArtwork.id, { pinComments: nextPins })
              }
              studioLayout={true}
            />
          </div>
        </div>
      )}

      {/* CONFIRM DELETE ARTWORK VERSION */}
      <ConfirmDialog
        open={!!deleteVersionTarget}
        onClose={() => setDeleteVersionTarget(null)}
        onConfirm={() => {
          if (deleteVersionTarget) {
            handleDeletePreviousVersion(deleteVersionTarget.art, deleteVersionTarget.versionId);
          }
        }}
        title="ยืนยันการลบเวอร์ชันงานกราฟิก"
        description={
          deleteVersionTarget
            ? `ต้องการลบเวอร์ชันเก่า ${deleteVersionTarget.versionLabel} ออกจากแกลเลอรีใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`
            : ''
        }
        confirmLabel="ลบเวอร์ชันนี้"
        variant="danger"
      />

      {/* FULLSCREEN IMAGE LIGHTBOX */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ดูภาพขนาดเต็ม"
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xs flex items-center justify-center p-6 cursor-zoom-out"
        >
          <button
            type="button"
            aria-label="ปิดภาพขนาดเต็ม"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-5 right-5 h-11 w-11 rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="ดูภาพขนาดเต็ม"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] rounded-xl shadow-2xl object-contain cursor-default"
          />
        </div>
      )}
      <TouchDragGhostCard ghost={touchGhost} />
    </div>
  );
};
