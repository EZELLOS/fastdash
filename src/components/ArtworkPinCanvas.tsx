import React, { useEffect, useRef, useState } from 'react';
import {
  MapPin,
  Eye,
  EyeOff,
  CheckCircle2,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
  Send,
  RotateCcw,
} from 'lucide-react';
import type { ArtworkPinComment } from '@/types/agency';
import { generateId } from '@/lib/utils';

interface ArtworkPinCanvasProps {
  imageUrl: string;
  alt: string;
  pins: ArtworkPinComment[];
  authorName: string;
  onChangePins: (nextPins: ArtworkPinComment[]) => void;
  onOpenFullscreen?: () => void;
  /** Fixed container height class in comparison mode (e.g. 'h-60') so left/right boxes align pixel-perfect */
  boxHeightClass?: string;
  /** Enable Figma Split Studio layout (Left zoomed image + Right comments sidebar) for fullscreen mode */
  studioLayout?: boolean;
  /** Optional badge text in top-left of image (e.g. 'ล่าสุด · v2.0') */
  topBadge?: string;
}

export const ArtworkPinCanvas: React.FC<ArtworkPinCanvasProps> = ({
  imageUrl,
  alt,
  pins,
  authorName,
  onChangePins,
  onOpenFullscreen,
  boxHeightClass = 'h-60',
  studioLayout = false,
  topBadge,
}) => {
  const [showPins, setShowPins] = useState(true);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null);
  const [draftCoords, setDraftCoords] = useState<{ x: number; y: number } | null>(null);
  const [draftText, setDraftText] = useState('');
  const [pinFilter, setPinFilter] = useState<'all' | 'open' | 'resolved'>('all');

  // Zoom & Pan state (Mouse wheel + 2-finger pinch zoom 1x..4x + touch/mouse drag pan)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ mx: number; my: number; px: number; py: number } | null>(null);
  const didPanRef = useRef(false);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);

  // Unified Pointer-event drag-to-reposition pin state (works on both Mouse & Touch!)
  const [draggingPinId, setDraggingPinId] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const didDragRef = useRef(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const openCount = pins.filter((p) => !p.resolved).length;

  /** Measure exact <img> bounding box (automatically accounts for zoom & pan!) */
  const getRelativePercent = (clientX: number, clientY: number) => {
    const img = imgRef.current;
    if (!img) return null;
    const rect = img.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.max(0, Math.min(100, Number((((clientX - rect.left) / rect.width) * 100).toFixed(3))));
    const y = Math.max(0, Math.min(100, Number((((clientY - rect.top) / rect.height) * 100).toFixed(3))));
    return { x, y };
  };

  // Non-passive wheel listener for smooth desktop mouse-wheel zoom
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      setZoom((prev) => {
        const next = Math.max(1, Math.min(4, Number((prev + delta).toFixed(2))));
        if (next === 1) setPan({ x: 0, y: 0 });
        return next;
      });
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [studioLayout]);

  // Unified Pointer Pan when zoomed > 1 (works with mouse AND single finger touch!)
  useEffect(() => {
    if (!isPanning) return;
    const onMove = (e: PointerEvent) => {
      const start = panStartRef.current;
      if (!start) return;
      const dx = e.clientX - start.mx;
      const dy = e.clientY - start.my;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        didPanRef.current = true;
      }
      setPan({ x: start.px + dx, y: start.py + dy });
    };
    const onUp = () => {
      setIsPanning(false);
      panStartRef.current = null;
      setTimeout(() => {
        didPanRef.current = false;
      }, 60);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isPanning]);

  // Unified Pointer Drag for pins (works with mouse AND touch!)
  useEffect(() => {
    if (!draggingPinId) return;
    const handleMove = (e: PointerEvent) => {
      const pos = getRelativePercent(e.clientX, e.clientY);
      if (pos) {
        didDragRef.current = true;
        setDragPos(pos);
      }
    };
    const handleUp = () => {
      if (didDragRef.current && dragPos) {
        onChangePins(
          pins.map((p) => (p.id === draggingPinId ? { ...p, x: dragPos.x, y: dragPos.y } : p))
        );
      }
      setDraggingPinId(null);
      setDragPos(null);
      setTimeout(() => {
        didDragRef.current = false;
      }, 60);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [draggingPinId, dragPos, pins, onChangePins]);

  // 2-Finger Pinch-to-Zoom for mobile touch screens
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartZoomRef.current = zoom;
      didPanRef.current = true;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const scaleFactor = dist / pinchStartDistRef.current;
      const next = Math.max(1, Math.min(4, Number((pinchStartZoomRef.current * scaleFactor).toFixed(2))));
      setZoom(next);
      if (next === 1) setPan({ x: 0, y: 0 });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2 && pinchStartDistRef.current !== null) {
      pinchStartDistRef.current = null;
      setTimeout(() => {
        didPanRef.current = false;
      }, 120);
    }
  };

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didDragRef.current || didPanRef.current) return;
    if (selectedPinId) {
      setSelectedPinId(null);
      return;
    }
    const pos = getRelativePercent(e.clientX, e.clientY);
    if (!pos) return;
    setDraftCoords(pos);
    setDraftText('');
  };

  const handleSaveDraftPin = () => {
    if (!draftCoords || !draftText.trim()) return;
    const newPin: ArtworkPinComment = {
      id: generateId('pin'),
      x: draftCoords.x,
      y: draftCoords.y,
      author: authorName,
      comment: draftText.trim(),
      resolved: false,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    onChangePins([...pins, newPin]);
    setDraftCoords(null);
    setDraftText('');
    setSelectedPinId(newPin.id);
    setShowPins(true);
  };

  const handleToggleResolve = (pinId: string) => {
    onChangePins(pins.map((p) => (p.id === pinId ? { ...p, resolved: !p.resolved } : p)));
  };

  const handleDeletePin = (pinId: string) => {
    onChangePins(pins.filter((p) => p.id !== pinId));
    if (selectedPinId === pinId) setSelectedPinId(null);
  };

  const handleAdjustZoom = (delta: number) => {
    setZoom((prev) => {
      const next = Math.max(1, Math.min(4, Number((prev + delta).toFixed(2))));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const selectedPin = pins.find((p) => p.id === selectedPinId) ?? null;
  const selectedPinIndex = selectedPin ? pins.findIndex((p) => p.id === selectedPin.id) + 1 : 0;

  const filteredPins = pins.filter((p) => {
    if (pinFilter === 'open') return !p.resolved;
    if (pinFilter === 'resolved') return p.resolved;
    return true;
  });

  const invScale = 1 / zoom;

  const renderCanvasBox = (heightCls: string) => (
    <div className="space-y-2">
      <div
        ref={viewportRef}
        onPointerDown={(e) => {
          if (zoom > 1 && e.button === 0) {
            didPanRef.current = false;
            setIsPanning(true);
            panStartRef.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y };
          }
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ touchAction: zoom > 1 || draggingPinId ? 'none' : 'pan-y' }}
        className={`relative ${heightCls} rounded-[12px] bg-[#181523] ring-2 ring-[#402D7F] flex items-center justify-center overflow-hidden group`}
      >
        {/* Top-left version badge */}
        {topBadge && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#402D7F]/95 text-white text-[10.5px] font-semibold z-20 pointer-events-none">
            {topBadge}
          </span>
        )}

        {/* Top-right subtle hint pill (desktop hover / subtle mobile hint) */}
        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-black/65 text-white/95 text-[10px] font-medium z-20 pointer-events-none sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center gap-1">
          <MapPin className="w-3 h-3 text-[#C7B7F5]" /> แตะบนรูปเพื่อปักหมุด
        </span>

        {/* Zoomable & Pannable exact-fit image wrapper */}
        <div
          onClick={handleImageClick}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
          className={`relative inline-block leading-none select-none transition-transform duration-75 ${
            isPanning ? 'cursor-grabbing' : 'cursor-crosshair'
          }`}
        >
          <img
            ref={imgRef}
            src={imageUrl}
            alt={alt}
            draggable={false}
            className={`${studioLayout ? 'max-h-[56vh] lg:max-h-[70vh]' : heightCls} max-w-full w-auto object-contain rounded-[8px] block`}
          />

          {/* Rendered Figma-style Pin Markers — bottom-left sharp tip sits EXACTLY on (x%, y%)! */}
          {showPins &&
            pins.map((pin, idx) => {
              const isSelected = selectedPinId === pin.id;
              const isHovered = hoveredPinId === pin.id;
              const isDraggingThis = draggingPinId === pin.id && dragPos;
              const px = isDraggingThis ? dragPos.x : pin.x;
              const py = isDraggingThis ? dragPos.y : pin.y;

              return (
                <div
                  key={pin.id}
                  style={{
                    left: `${px}%`,
                    top: `${py}%`,
                    transform: `scale(${invScale})`,
                    transformOrigin: '0 0',
                  }}
                  className="absolute z-20"
                >
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      didDragRef.current = false;
                      setDraggingPinId(pin.id);
                      setDragPos({ x: pin.x, y: pin.y });
                    }}
                    onMouseEnter={() => setHoveredPinId(pin.id)}
                    onMouseLeave={() => setHoveredPinId(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (didDragRef.current) return;
                      setDraftCoords(null);
                      setSelectedPinId(isSelected ? null : pin.id);
                    }}
                    style={{ transform: 'translate(0, -100%)', touchAction: 'none' }}
                    className={`w-8 h-8 sm:w-7 sm:h-7 rounded-full rounded-bl-[2px] text-[11px] font-bold text-white flex items-center justify-center shadow-lg border-2 border-white transition-colors cursor-grab active:cursor-grabbing ${
                      pin.resolved
                        ? 'bg-[#22A06B]'
                        : isSelected || isHovered
                        ? 'bg-[#402D7F] ring-2 ring-[#C7B7F5]'
                        : 'bg-[#E87586] hover:bg-[#402D7F]'
                    }`}
                  >
                    {idx + 1}
                  </button>

                  {/* Desktop-only Hover Preview Tooltip */}
                  {isHovered && !isSelected && !draggingPinId && (
                    <div
                      style={{ transform: 'translate(-20%, calc(-100% - 34px))' }}
                      className="hidden sm:block absolute left-0 top-0 w-max max-w-[200px] px-2.5 py-1.5 rounded-lg bg-[#1E1A2D]/95 text-white text-[11px] shadow-xl pointer-events-none z-30"
                    >
                      <p className="font-semibold text-[#C7B7F5] text-[10px]">{pin.author}</p>
                      <p className="line-clamp-2 leading-snug">{pin.comment}</p>
                    </div>
                  )}
                </div>
              );
            })}

          {/* Draft Pin Marker — exact tip at (draftCoords.x%, draftCoords.y%) */}
          {draftCoords && (
            <div
              style={{
                left: `${draftCoords.x}%`,
                top: `${draftCoords.y}%`,
                transform: `scale(${invScale})`,
                transformOrigin: '0 0',
              }}
              className="absolute z-30 pointer-events-none"
            >
              <div
                style={{ transform: 'translate(0, -100%)' }}
                className="w-8 h-8 sm:w-7 sm:h-7 rounded-full rounded-bl-[2px] bg-[#402D7F] text-white text-[11px] font-bold flex items-center justify-center shadow-lg border-2 border-white"
              >
                {pins.length + 1}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Floating Controls (Pin visibility + Zoom + Fullscreen) */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-2 inset-x-2 flex items-center justify-between gap-1.5 pointer-events-none z-20"
        >
          <div className="flex items-center gap-1 pointer-events-auto">
            {pins.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowPins((v) => !v);
                }}
                className="px-2 py-1 rounded-lg bg-black/75 hover:bg-black/90 text-white text-[10.5px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                {showPins ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>{pins.length}</span>
              </button>
            )}
            {openCount > 0 && (
              <span className="px-2 py-1 rounded-lg bg-[#E87586] text-white text-[10.5px] font-semibold">
                รอแก้ {openCount}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 pointer-events-auto">
            {/* Zoom Pill (- 100% +) */}
            <div className="inline-flex items-center rounded-lg bg-black/75 text-white text-[10.5px] overflow-hidden">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAdjustZoom(-0.25);
                }}
                className="px-2 py-1 hover:bg-white/20 cursor-pointer"
                title="ย่อภาพ"
              >
                <ZoomOut className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="px-1.5 py-1 font-semibold hover:bg-white/20 cursor-pointer"
                title="รีเซ็ตซูม 100%"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAdjustZoom(0.25);
                }}
                className="px-2 py-1 hover:bg-white/20 cursor-pointer"
                title="ขยายภาพ"
              >
                <ZoomIn className="w-3 h-3" />
              </button>
            </div>

            {onOpenFullscreen && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenFullscreen();
                }}
                className="px-2.5 py-1 rounded-lg bg-black/75 hover:bg-[#402D7F] text-white text-[10.5px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ZoomIn className="w-3 h-3" /> เต็มจอ
              </button>
            )}
          </div>
        </div>
      </div>

      {/* DOCKED DRAFT PIN INPUT (Never clipped on Mobile or Desktop!) */}
      {draftCoords && (
        <div className="p-3 rounded-[12px] bg-[#F8F6FD] border-2 border-[#402D7F] shadow-soft space-y-2 animate-popover-in">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-bold text-[#402D7F] flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-[#402D7F] text-white text-[10px] flex items-center justify-center">
                {pins.length + 1}
              </span>
              ปักหมุดจุดแก้ #{pins.length + 1}
            </span>
            <button
              type="button"
              onClick={() => setDraftCoords(null)}
              className="p-1 text-[#77738A] hover:text-[#28243A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex gap-2">
            <input
              autoFocus
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveDraftPin();
                }
                if (e.key === 'Escape') {
                  setDraftCoords(null);
                }
              }}
              placeholder="พิมพ์จุดที่ต้องแก้ แล้วกดปักหมุด..."
              className="flex-1 min-w-0 h-9 px-3 rounded-[9px] bg-white border border-[#ECE9F3] text-[13px] text-[#28243A] focus:outline-none focus:border-[#402D7F]"
            />
            <button
              type="button"
              onClick={handleSaveDraftPin}
              disabled={!draftText.trim()}
              className="px-3.5 h-9 rounded-[9px] bg-[#402D7F] text-white text-[12.5px] font-semibold hover:bg-[#312166] disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> ปักหมุด
            </button>
          </div>
        </div>
      )}

      {/* DOCKED SELECTED PIN DETAIL CARD (Never clipped on Mobile or Desktop!) */}
      {!studioLayout && selectedPin && !draftCoords && (
        <div className="p-3 rounded-[12px] bg-white border border-[#402D7F] shadow-soft space-y-2 animate-popover-in">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-6 h-6 rounded-full text-[11px] font-bold text-white flex items-center justify-center shrink-0 ${
                  selectedPin.resolved ? 'bg-[#22A06B]' : 'bg-[#E87586]'
                }`}
              >
                {selectedPinIndex}
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-[#28243A] truncate">{selectedPin.author}</p>
                <p className="text-[10.5px] text-[#A5A1B2]">{selectedPin.createdAt}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPinId(null)}
              className="p-1 text-[#A5A1B2] hover:text-[#28243A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-[13px] text-[#28243A] leading-relaxed whitespace-pre-wrap">
            {selectedPin.comment}
          </p>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EEF7]">
            <button
              type="button"
              onClick={() => handleToggleResolve(selectedPin.id)}
              className={`px-3 py-1.5 rounded-lg text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                selectedPin.resolved
                  ? 'bg-[#F3F0FA] text-[#402D7F]'
                  : 'bg-[#E6F7EF] text-[#177A4D] hover:bg-[#D1F2E2]'
              }`}
            >
              {selectedPin.resolved ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" /> เปิดใหม่
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> แก้เสร็จแล้ว
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleDeletePin(selectedPin.id)}
              className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-[#D44F64] bg-[#FEF2F4] hover:bg-[#FDE2E7] inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> ลบ
            </button>
          </div>
        </div>
      )}
    </div>
  );

  // =========================================================================
  // FIGMA SPLIT-VIEW STUDIO LAYOUT (Fullscreen Lightbox — Responsive Mobile + Desktop)
  // =========================================================================
  if (studioLayout) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8">{renderCanvasBox('h-[48vh] sm:h-[58vh] lg:h-[72vh]')}</div>
        <div className="lg:col-span-4 rounded-[12px] bg-[#F8F6FD] border border-[#ECE9F3] p-3.5 flex flex-col max-h-[38vh] lg:max-h-none lg:h-[72vh]">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#ECE9F3]">
            <h4 className="text-[13.5px] font-bold text-[#28243A] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#402D7F]" /> จุดแก้ไข ({pins.length})
            </h4>
            <div className="flex items-center gap-1 text-[10.5px]">
              {(['all', 'open', 'resolved'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPinFilter(f)}
                  className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                    pinFilter === f
                      ? 'bg-[#402D7F] text-white'
                      : 'bg-white text-[#77738A] hover:text-[#402D7F]'
                  }`}
                >
                  {f === 'all' ? 'ทั้งหมด' : f === 'open' ? `รอแก้ (${openCount})` : 'แก้แล้ว'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 py-3">
            {filteredPins.length === 0 ? (
              <div className="py-6 flex flex-col items-center justify-center text-center px-4 text-[#A5A1B2] space-y-1.5">
                <MapPin className="w-6 h-6 text-[#C7B7F5]" />
                <p className="text-[12.5px] font-medium text-[#77738A]">
                  แตะจุดไหนก็ได้บนรูปเพื่อปักหมุด · ถ่าง 2 นิ้วหรือหมุนลูกกลิ้งเพื่อซูม
                </p>
              </div>
            ) : (
              filteredPins.map((pin) => {
                const num = pins.findIndex((p) => p.id === pin.id) + 1;
                const isSelected = selectedPinId === pin.id;
                return (
                  <div
                    key={pin.id}
                    onMouseEnter={() => setHoveredPinId(pin.id)}
                    onMouseLeave={() => setHoveredPinId(null)}
                    onClick={() => {
                      setShowPins(true);
                      setSelectedPinId(pin.id);
                    }}
                    className={`p-3 rounded-[10px] border transition-all cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-white border-[#402D7F] ring-1 ring-[#402D7F]/30 shadow-soft'
                        : pin.resolved
                        ? 'bg-[#F4FBF7] border-[#D1F2E2] opacity-85'
                        : 'bg-white border-[#ECE9F3] hover:border-[#C7B7F5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0 ${
                            pin.resolved ? 'bg-[#22A06B]' : 'bg-[#E87586]'
                          }`}
                        >
                          {num}
                        </span>
                        <span className="text-[12px] font-bold text-[#28243A] truncate">
                          {pin.author}
                        </span>
                      </div>
                      <span className="text-[10px] text-[#A5A1B2] shrink-0">{pin.createdAt}</span>
                    </div>
                    <p
                      className={`text-[12.5px] leading-relaxed ${
                        pin.resolved ? 'line-through text-[#77738A]' : 'text-[#28243A]'
                      }`}
                    >
                      {pin.comment}
                    </p>
                    <div className="flex items-center justify-end gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleResolve(pin.id);
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          pin.resolved
                            ? 'bg-[#F3F0FA] text-[#402D7F]'
                            : 'bg-[#E6F7EF] text-[#177A4D] hover:bg-[#D1F2E2]'
                        }`}
                      >
                        {pin.resolved ? (
                          <>
                            <RotateCcw className="w-3 h-3" /> เปิดใหม่
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> แก้แล้ว
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeletePin(pin.id);
                        }}
                        className="p-1.5 rounded-md text-[#A5A1B2] hover:text-[#E87586] hover:bg-[#FEF2F4] cursor-pointer"
                        title="ลบหมุด"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  }

  return renderCanvasBox(boxHeightClass);
};
