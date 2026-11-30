import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { cn, getInitials } from '@/lib/utils';

// BUTTON
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button: React.FC<ButtonProps> = ({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}) => {
  const variants = {
    primary:
      'bg-gradient-primary text-white shadow-sm hover:opacity-95 active:scale-[0.99] border border-transparent',
    secondary:
      'bg-[#F2EDFC] text-[#312166] hover:bg-[#E7DFFC] border border-[#E7DFFC]',
    outline:
      'bg-white text-[#28243A] border border-[#ECE9F3] hover:bg-[#F8F6FD] hover:border-[#C7B7F5]',
    ghost: 'bg-transparent text-[#5E5A72] hover:bg-[#F3F0FA] hover:text-[#28243A]',
    danger: 'bg-[#E87586]/12 text-[#B83249] border border-[#E87586]/30 hover:bg-[#E87586]/20',
  };
  // Mobile-first touch targets (40–44px on < sm, crisp compact SaaS sizing on sm+)
  const sizes = {
    sm: 'min-h-[38px] sm:min-h-0 h-9 sm:h-8 px-3 text-[12.5px] sm:text-xs rounded-[8px] gap-1.5',
    md: 'min-h-[44px] sm:min-h-0 h-11 sm:h-9 px-4 text-[13.5px] sm:text-[13px] rounded-[9px] gap-2',
    lg: 'min-h-[44px] sm:min-h-0 h-11 sm:h-10 px-5 text-sm rounded-[10px] gap-2',
    icon: 'h-10 w-10 sm:h-9 sm:w-9 rounded-[9px] justify-center p-0 shrink-0',
  };
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center font-medium transition-all duration-150 cursor-pointer active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#402D7F]/40 focus-visible:ring-offset-1',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
};

// CARD (Selective Liquid Glass — 88% opaque for crisp readability)
export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn(
      'liquid-glass-card rounded-[16px] transition-all duration-200',
      className
    )}
    {...props}
  />
);

// BADGE
export type BadgeTone = 'purple' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}> = ({ children, tone = 'neutral', className }) => {
  const tones: Record<BadgeTone, string> = {
    purple: 'bg-[#F2EDFC] text-[#312166] border-[#E7DFFC]',
    success: 'bg-[#39B982]/12 text-[#166D48] border-[#39B982]/25',
    warning: 'bg-[#E9AC50]/15 text-[#8A5A0F] border-[#E9AC50]/30',
    danger: 'bg-[#E87586]/14 text-[#B43449] border-[#E87586]/25',
    info: 'bg-[#6D9CEB]/14 text-[#2856A8] border-[#6D9CEB]/25',
    neutral: 'bg-[#F3F0FA] text-[#5E5A72] border-[#ECE9F3]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11.5px] font-medium border whitespace-nowrap',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
};

export function statusTone(status: string): BadgeTone {
  const s = status.toLowerCase();
  if (['working', 'active', 'completed', 'approved', 'published', 'healthy', 'up to date', 'collected', 'verified', 'resolved'].includes(s))
    return 'success';
  if (['overdue', 'critical', 'offline', 'rejected', 'delayed', 'urgent', 'missing', 'failed', 'cancelled', 'resigned'].includes(s))
    return 'danger';
  if (['pending', 'pending approval', 'in revision', 'revision', 'warning', 'expiring soon', 'needs update', 'review due', 'partial', 'sick leave', 'personal leave', 'vacation', 'on leave', 'high', 'unused'].includes(s))
    return 'warning';
  if (['in progress', 'writing', 'designing', 'scheduled', 'client review', 'internal review', 'briefing', 'reviewing'].includes(s))
    return 'purple';
  return 'info';
}

// AVATAR
export const Avatar: React.FC<{
  name: string;
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ name, color = '#402D7F', size = 'md', className }) => {
  const sizes = {
    xs: 'h-6 w-6 text-[10.5px]',
    sm: 'h-8 w-8 text-[11.5px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm',
  };
  return (
    <div
      style={{ backgroundColor: color }}
      className={cn(
        'rounded-full text-white font-semibold inline-flex items-center justify-center shrink-0 select-none ring-2 ring-white',
        sizes[size],
        className
      )}
      title={name}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
};

// INPUT / SELECT / TEXTAREA (44px touch target on mobile, 36px on sm+)
export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className, ...props }) => (
  <input
    className={cn(
      'w-full h-11 sm:h-9 px-3 rounded-[9px] bg-white border border-[#ECE9F3] text-[14px] sm:text-[13px] text-[#28243A] placeholder:text-[#706C84] focus:outline-none focus:border-[#402D7F] focus:ring-2 focus:ring-[#402D7F]/20 transition-all',
      className
    )}
    {...props}
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({ className, children, ...props }) => (
  <select
    className={cn(
      'w-full h-11 sm:h-9 px-3 rounded-[9px] bg-white border border-[#ECE9F3] text-[14px] sm:text-[13px] text-[#28243A] focus:outline-none focus:border-[#402D7F] focus:ring-2 focus:ring-[#402D7F]/20 transition-all cursor-pointer',
      className
    )}
    {...props}
  >
    {children}
  </select>
);

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ className, ...props }) => (
  <textarea
    className={cn(
      'w-full p-3 rounded-[9px] bg-white border border-[#ECE9F3] text-[14px] sm:text-[13px] text-[#28243A] placeholder:text-[#706C84] focus:outline-none focus:border-[#402D7F] focus:ring-2 focus:ring-[#402D7F]/20 transition-all',
      className
    )}
    {...props}
  />
);

export const FieldLabel: React.FC<{ label: string; required?: boolean; children: React.ReactNode }> = ({
  label,
  required,
  children,
}) => (
  <label className="block space-y-1.5">
    <span className="text-[12.5px] font-medium text-[#28243A]">
      {label} {required && <span className="text-[#C93B52]" aria-hidden="true">*</span>}
    </span>
    {children}
  </label>
);

// ACCESSIBLE MODAL (WCAG 2.2: role="dialog", aria-modal, Escape close, Focus Trap, Focus Restore, Safe Area)
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'md' | 'lg' | 'xl';
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  children: React.ReactNode;
}> = ({
  open,
  onClose,
  title,
  subtitle,
  size = 'md',
  closeOnBackdropClick = true,
  closeOnEscape = true,
  children,
}) => {
  const titleId = useId();
  const subtitleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus first focusable element inside modal (unless an input already has autoFocus)
    const raf = requestAnimationFrame(() => {
      const root = dialogRef.current;
      if (!root) return;
      if (root.contains(document.activeElement)) return;
      const first = root.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      (first ?? root).focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!closeOnEscape) return;
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (prevFocused && typeof prevFocused.focus === 'function') {
        prevFocused.focus();
      }
    };
  }, [open]);

  if (!open) return null;
  const widths = { md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return createPortal(
    <div
      onClick={() => {
        if (closeOnBackdropClick) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-[#28243A]/45 backdrop-blur-[6px] animate-backdrop-fade"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'w-full liquid-glass-popover rounded-[18px] max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden animate-modal-pop outline-none',
          widths[size]
        )}
      >
        <div className="flex items-start justify-between gap-2 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-[#ECE9F3] bg-white shrink-0">
          <div className="min-w-0">
            <h2 id={titleId} className="text-[15.5px] sm:text-[16.5px] font-semibold text-[#28243A] truncate">
              {title}
            </h2>
            {subtitle && (
              <p id={subtitleId} className="text-[12px] text-[#5E5A72] mt-0.5 line-clamp-2">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            title="ปิดหน้าต่าง (Esc)"
            className="h-10 w-10 sm:h-8 sm:w-8 -mr-1.5 -mt-1 sm:mr-0 sm:mt-0 rounded-lg flex items-center justify-center text-[#5E5A72] hover:bg-[#E7DFFC]/60 hover:text-[#28243A] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

// DESTRUCTIVE ACTION CONFIRMATION DIALOG
export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'ยืนยันการดำเนินการ',
  cancelLabel = 'ยกเลิก',
  variant = 'danger',
}) => (
  <Modal open={open} onClose={onClose} title={title} size="md">
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'h-10 w-10 rounded-xl flex items-center justify-center shrink-0',
            variant === 'danger' ? 'bg-[#E87586]/15 text-[#B83249]' : 'bg-[#F2EDFC] text-[#402D7F]'
          )}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-[13.5px] text-[#5E5A72] leading-relaxed pt-1">{description}</p>
      </div>
      <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2 border-t border-[#F1EEF7]">
        <Button variant="outline" onClick={onClose} className="w-full sm:w-auto justify-center">
          {cancelLabel}
        </Button>
        <Button
          variant={variant}
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="w-full sm:w-auto justify-center"
        >
          {confirmLabel}
        </Button>
      </div>
    </div>
  </Modal>
);

// PAGE HEADER
export const PageHeader: React.FC<{
  title: string;
  description?: string;
  actions?: React.ReactNode;
}> = ({ title, description, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 min-w-0">
    <div className="min-w-0">
      <h1 className="text-[20px] sm:text-[24px] font-bold tracking-tight text-[#28243A] leading-tight break-words">{title}</h1>
      {description && <p className="text-[13px] text-[#5E5A72] mt-1 leading-relaxed">{description}</p>}
    </div>
    {actions && <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto">{actions}</div>}
  </div>
);

// KPI STAT CARD
export const StatCard: React.FC<{
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: 'purple' | 'success' | 'warning' | 'danger' | 'info';
  highlight?: boolean;
}> = ({ label, value, subtext, icon, accent = 'purple', highlight = false }) => {
  const iconColors = {
    purple: 'bg-[#F2EDFC] text-[#402D7F]',
    success: 'bg-[#39B982]/12 text-[#166D48]',
    warning: 'bg-[#E9AC50]/15 text-[#9C6615]',
    danger: 'bg-[#E87586]/15 text-[#B83249]',
    info: 'bg-[#6D9CEB]/15 text-[#2856A8]',
  };
  return (
    <Card
      className={cn(
        'p-4 flex items-start justify-between gap-3 hover:border-[#C7B7F5]/70 hover:-translate-y-0.5 transition-all duration-200',
        highlight && 'bg-gradient-primary text-white border-transparent shadow-purple-glow'
      )}
    >
      <div className="min-w-0">
        <p className={cn('text-[12.5px] font-medium', highlight ? 'text-white/90' : 'text-[#5E5A72]')}>{label}</p>
        <p className={cn('text-[24px] font-bold mt-1 leading-none', highlight ? 'text-white' : 'text-[#28243A]')}>
          {value}
        </p>
        {subtext && (
          <p className={cn('text-[12px] mt-2 truncate', highlight ? 'text-white/85' : 'text-[#706C84]')}>
            {subtext}
          </p>
        )}
      </div>
      <div
        className={cn(
          'h-10 w-10 rounded-[11px] flex items-center justify-center shrink-0',
          highlight ? 'bg-white/20 text-white' : iconColors[accent]
        )}
        aria-hidden="true"
      >
        {icon}
      </div>
    </Card>
  );
};

// TABS (with horizontal scroll affordance + accessible touch height on mobile)
export const Tabs: React.FC<{
  tabs: { id: string; label: string; count?: number }[];
  active: string;
  onChange: (id: string) => void;
  className?: string;
}> = ({ tabs, active, onChange, className }) => (
  <div
    role="tablist"
    className={cn(
      'inline-flex items-center gap-1 p-1 rounded-[12px] liquid-glass-pill overflow-x-auto max-w-full scroll-fade-x',
      className
    )}
  >
    {tabs.map((tab) => {
      const isSelected = active === tab.id;
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={isSelected}
          onClick={() => onChange(tab.id)}
          className={cn(
            'min-h-[38px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 rounded-[8px] text-[12.5px] font-medium transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0',
            isSelected
              ? 'bg-white text-[#312166] shadow-xs'
              : 'text-[#5E5A72] hover:text-[#28243A]'
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span
              className={cn(
                'px-1.5 py-0.5 rounded-full text-[11px] font-semibold leading-none',
                isSelected ? 'bg-[#F2EDFC] text-[#402D7F]' : 'bg-white/80 text-[#5E5A72]'
              )}
            >
              {tab.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

// PROGRESS BAR
export const ProgressBar: React.FC<{ value: number; color?: string; className?: string }> = ({
  value,
  color = '#402D7F',
  className,
}) => (
  <div
    role="progressbar"
    aria-valuenow={Math.round(Math.min(100, Math.max(0, value)))}
    aria-valuemin={0}
    aria-valuemax={100}
    className={cn('w-full h-2 rounded-full bg-[#F2EDFC] overflow-hidden', className)}
  >
    <div
      className="h-full rounded-full transition-all duration-300"
      style={{ width: `${Math.min(100, Math.max(0, value))}%`, backgroundColor: color }}
    />
  </div>
);

// EMPTY STATE
export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-white rounded-[14px] border border-dashed border-[#C7B7F5]">
    <div className="h-12 w-12 rounded-2xl bg-[#F2EDFC] text-[#402D7F] flex items-center justify-center mb-3" aria-hidden="true">
      {icon}
    </div>
    <h2 className="text-[15.5px] font-semibold text-[#28243A]">{title}</h2>
    <p className="text-[13px] text-[#5E5A72] mt-1 max-w-sm">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

// TOAST STACK (Positioned safely above Mobile Bottom Navigation + Safe Area)
export const ToastContainer: React.FC<{
  toasts: { id: string; title: string; description?: string; variant?: 'success' | 'info' | 'warning' | 'danger' }[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-[#166D48]" />,
    info: <Info className="w-4 h-4 text-[#402D7F]" />,
    warning: <AlertTriangle className="w-4 h-4 text-[#9C6615]" />,
    danger: <AlertCircle className="w-4 h-4 text-[#B83249]" />,
  };
  return (
    <div
      role="region"
      aria-label="การแจ้งเตือนระบบ"
      aria-live="polite"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-5 right-3 sm:right-5 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-1.5rem)]"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="liquid-glass-popover rounded-[14px] p-3.5 flex items-start gap-3 animate-toast-in"
        >
          <div className="mt-0.5 shrink-0" aria-hidden="true">{icons[t.variant ?? 'success']}</div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-[#28243A]">{t.title}</p>
            {t.description && <p className="text-[12px] text-[#5E5A72] mt-0.5 truncate">{t.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="ปิดการแจ้งเตือน"
            className="h-7 w-7 -mr-1 -mt-1 rounded-md flex items-center justify-center text-[#706C84] hover:text-[#28243A] hover:bg-[#F3F0FA] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
