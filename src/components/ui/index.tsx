import React from 'react';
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
  ...props
}) => {
  const variants = {
    primary:
      'bg-gradient-primary text-white shadow-sm hover:opacity-95 active:scale-[0.99] border border-transparent',
    secondary:
      'bg-[#F2EDFC] text-[#312166] hover:bg-[#E7DFFC] border border-[#E7DFFC]',
    outline:
      'bg-white text-[#28243A] border border-[#ECE9F3] hover:bg-[#F8F6FD] hover:border-[#C7B7F5]',
    ghost: 'bg-transparent text-[#77738A] hover:bg-[#F3F0FA] hover:text-[#28243A]',
    danger: 'bg-[#E87586]/12 text-[#D44F64] border border-[#E87586]/25 hover:bg-[#E87586]/20',
  };
  const sizes = {
    sm: 'h-8 px-3 text-xs rounded-[8px] gap-1.5',
    md: 'h-9 px-4 text-[13px] rounded-[9px] gap-2',
    lg: 'h-10 px-5 text-sm rounded-[10px] gap-2',
    icon: 'h-9 w-9 rounded-[9px] justify-center',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center font-medium transition-all duration-150 cursor-pointer active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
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
    success: 'bg-[#39B982]/12 text-[#238E60] border-[#39B982]/25',
    warning: 'bg-[#E9AC50]/15 text-[#B57B1F] border-[#E9AC50]/30',
    danger: 'bg-[#E87586]/14 text-[#C94B5F] border-[#E87586]/25',
    info: 'bg-[#6D9CEB]/14 text-[#3A6EC4] border-[#6D9CEB]/25',
    neutral: 'bg-[#F3F0FA] text-[#77738A] border-[#ECE9F3]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap',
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
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-8 w-8 text-[11px]',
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
    >
      {getInitials(name)}
    </div>
  );
};

// INPUT / SELECT / TEXTAREA
export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className, ...props }) => (
  <input
    className={cn(
      'w-full h-9 px-3 rounded-[9px] bg-white border border-[#ECE9F3] text-[13px] text-[#28243A] placeholder:text-[#A5A1B2] focus:outline-none focus:border-[#402D7F] focus:ring-2 focus:ring-[#402D7F]/15 transition-all',
      className
    )}
    {...props}
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({ className, children, ...props }) => (
  <select
    className={cn(
      'w-full h-9 px-3 rounded-[9px] bg-white border border-[#ECE9F3] text-[13px] text-[#28243A] focus:outline-none focus:border-[#402D7F] focus:ring-2 focus:ring-[#402D7F]/15 transition-all cursor-pointer',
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
      'w-full p-3 rounded-[9px] bg-white border border-[#ECE9F3] text-[13px] text-[#28243A] placeholder:text-[#A5A1B2] focus:outline-none focus:border-[#402D7F] focus:ring-2 focus:ring-[#402D7F]/15 transition-all',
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
    <span className="text-[12px] font-medium text-[#28243A]">
      {label} {required && <span className="text-[#E87586]">*</span>}
    </span>
    {children}
  </label>
);

// MODAL
export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, size = 'md', children }) => {
  if (!open) return null;
  const widths = { md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-[#28243A]/35 backdrop-blur-[6px] animate-backdrop-fade"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'w-full liquid-glass-popover rounded-[18px] max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden animate-modal-pop',
          widths[size]
        )}
      >
        <div className="flex items-start justify-between gap-2 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-[#ECE9F3] bg-white shrink-0">
          <div className="min-w-0">
            <h3 className="text-[15px] sm:text-[16px] font-semibold text-[#28243A] truncate">{title}</h3>
            {subtitle && <p className="text-[11.5px] sm:text-[12px] text-[#77738A] mt-0.5 line-clamp-2">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#77738A] hover:bg-[#E7DFFC]/60 hover:text-[#28243A] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>,
    document.body
  );
};

// PAGE HEADER
export const PageHeader: React.FC<{
  title: string;
  description?: string;
  actions?: React.ReactNode;
}> = ({ title, description, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 min-w-0">
    <div className="min-w-0">
      <h1 className="text-[20px] sm:text-[24px] font-bold tracking-tight text-[#28243A] leading-tight break-words">{title}</h1>
      {description && <p className="text-[12.5px] sm:text-[13px] text-[#77738A] mt-1 leading-relaxed">{description}</p>}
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
    success: 'bg-[#39B982]/12 text-[#39B982]',
    warning: 'bg-[#E9AC50]/15 text-[#E9AC50]',
    danger: 'bg-[#E87586]/15 text-[#E87586]',
    info: 'bg-[#6D9CEB]/15 text-[#6D9CEB]',
  };
  return (
    <Card
      className={cn(
        'p-4 flex items-start justify-between gap-3 hover:border-[#C7B7F5]/70 hover:-translate-y-0.5 transition-all duration-200',
        highlight && 'bg-gradient-primary text-white border-transparent shadow-purple-glow'
      )}
    >
      <div className="min-w-0">
        <p className={cn('text-[12px] font-medium', highlight ? 'text-white/80' : 'text-[#77738A]')}>{label}</p>
        <p className={cn('text-[24px] font-bold mt-1 leading-none', highlight ? 'text-white' : 'text-[#28243A]')}>
          {value}
        </p>
        {subtext && (
          <p className={cn('text-[11px] mt-2 truncate', highlight ? 'text-white/80' : 'text-[#A5A1B2]')}>
            {subtext}
          </p>
        )}
      </div>
      <div
        className={cn(
          'h-10 w-10 rounded-[11px] flex items-center justify-center shrink-0',
          highlight ? 'bg-white/20 text-white' : iconColors[accent]
        )}
      >
        {icon}
      </div>
    </Card>
  );
};

// TABS
export const Tabs: React.FC<{
  tabs: { id: string; label: string; count?: number }[];
  active: string;
  onChange: (id: string) => void;
  className?: string;
}> = ({ tabs, active, onChange, className }) => (
  <div className={cn('inline-flex items-center gap-1 p-1 rounded-[12px] liquid-glass-pill overflow-x-auto max-w-full', className)}>
    {tabs.map((tab) => (
      <button
        key={tab.id}
        onClick={() => onChange(tab.id)}
        className={cn(
          'px-3.5 py-1.5 rounded-[8px] text-[12.5px] font-medium transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap',
          active === tab.id
            ? 'bg-white text-[#312166] shadow-xs'
            : 'text-[#77738A] hover:text-[#28243A]'
        )}
      >
        {tab.label}
        {tab.count !== undefined && (
          <span
            className={cn(
              'px-1.5 py-0.2 rounded-full text-[10px] font-semibold',
              active === tab.id ? 'bg-[#F2EDFC] text-[#402D7F]' : 'bg-white/70 text-[#77738A]'
            )}
          >
            {tab.count}
          </span>
        )}
      </button>
    ))}
  </div>
);

// PROGRESS BAR
export const ProgressBar: React.FC<{ value: number; color?: string; className?: string }> = ({
  value,
  color = '#402D7F',
  className,
}) => (
  <div className={cn('w-full h-2 rounded-full bg-[#F2EDFC] overflow-hidden', className)}>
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
    <div className="h-12 w-12 rounded-2xl bg-[#F2EDFC] text-[#402D7F] flex items-center justify-center mb-3">
      {icon}
    </div>
    <h3 className="text-[15px] font-semibold text-[#28243A]">{title}</h3>
    <p className="text-[13px] text-[#77738A] mt-1 max-w-sm">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

// TOAST STACK
export const ToastContainer: React.FC<{
  toasts: { id: string; title: string; description?: string; variant?: 'success' | 'info' | 'warning' | 'danger' }[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-[#39B982]" />,
    info: <Info className="w-4 h-4 text-[#402D7F]" />,
    warning: <AlertTriangle className="w-4 h-4 text-[#E9AC50]" />,
    danger: <AlertCircle className="w-4 h-4 text-[#E87586]" />,
  };
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="liquid-glass-popover rounded-[14px] p-3.5 flex items-start gap-3 animate-toast-in"
        >
          <div className="mt-0.5">{icons[t.variant ?? 'success']}</div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-[#28243A]">{t.title}</p>
            {t.description && <p className="text-[12px] text-[#77738A] mt-0.5 truncate">{t.description}</p>}
          </div>
          <button
            onClick={() => onDismiss(t.id)}
            className="text-[#A5A1B2] hover:text-[#28243A] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
