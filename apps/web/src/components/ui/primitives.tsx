import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { ButtonHTMLAttributes, ReactNode } from 'react';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500 disabled:cursor-not-allowed disabled:opacity-50';
  const variants = {
    primary: 'bg-ocean-600 text-white hover:bg-ocean-500 shadow-xs',
    secondary: 'bg-navy-900 text-white hover:bg-navy-800 shadow-xs',
    outline: 'border border-surface-border bg-white text-navy-900 hover:bg-slate-50',
    danger: 'bg-red-700 text-white hover:bg-red-600',
    ghost: 'text-slate-700 hover:bg-slate-100',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base',
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`rounded-xl border border-surface-border bg-white shadow-xs ${className}`}>
      {children}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();
  let tone = 'bg-slate-100 text-slate-700 border-slate-200';

  if (
    [
      'VERIFIED',
      'PUBLISHED',
      'ACCEPTED',
      'APPROVED',
      'COMPLETED',
      'RESOLVED',
      'ACTIVE',
      'AVAILABLE',
      'SETTLED',
      'ADMITTED',
    ].includes(normalized)
  ) {
    tone = 'bg-emerald-50 text-emerald-800 border-emerald-200';
  } else if (
    [
      'PENDING',
      'PENDING_VERIFICATION',
      'UNDER_REVIEW',
      'SHORTLISTED',
      'INTERVIEW',
      'OFFERED',
      'SUBMITTED_FOR_REVIEW',
      'REVISION_REQUESTED',
      'PENDING_SIGN_OFF',
      'MATCHING',
      'PAUSED',
      'REVIEW_PENDING',
      'LIMITED',
    ].includes(normalized)
  ) {
    tone = 'bg-amber-50 text-amber-800 border-amber-200';
  } else if (
    [
      'REJECTED',
      'SUSPENDED',
      'DISPUTED',
      'CANCELLED',
      'REMOVED',
      'CRITICAL',
      'HIGH',
      'UNAVAILABLE',
    ].includes(normalized)
  ) {
    tone = 'bg-red-50 text-red-800 border-red-200';
  } else if (['IN_PROGRESS', 'ASSIGNED', 'OPEN', 'SUBMITTED', 'SELECTED'].includes(normalized)) {
    tone = 'bg-ocean-50 text-ocean-600 border-blue-200';
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone}`}
    >
      {normalized.replace(/_/g, ' ')}
    </span>
  );
}

export function LoadingState({ label = 'Loading records...' }: { label?: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl border border-surface-border bg-white p-10 text-center"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-6 w-6 animate-spin text-ocean-600" />
      <p className="mt-3 text-sm text-slate-600">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-surface-border bg-white p-10 text-center">
      <Inbox className="h-8 w-8 text-slate-400" />
      <h3 className="mt-3 text-base font-semibold text-navy-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50 p-8 text-center"
      role="alert"
    >
      <AlertTriangle className="h-7 w-7 text-red-700" />
      <p className="mt-2 text-sm font-medium text-red-900">{message}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

