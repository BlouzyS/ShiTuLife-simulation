import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { SeriesPoint } from '@/domain/analytics';

export type Tone = 'teal' | 'gold' | 'red' | 'muted' | 'blue' | 'green';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

export function Badge({ children, tone = 'teal', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return <span className={cx('badge', `badge-${tone}`, className)}>{children}</span>;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="section-action">{action}</div>}
    </div>
  );
}

export function StatBar({
  label,
  value,
  max = 100,
  tone = 'teal',
  hint,
  valueText,
  compact = false,
  hiddenValue = false,
}: {
  label: string;
  value: number;
  max?: number;
  tone?: Tone;
  hint?: string;
  valueText?: string;
  compact?: boolean;
  hiddenValue?: boolean;
}) {
  const safe = Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : 0;
  const percent = max > 0 ? (safe / max) * 100 : 0;
  return (
    <div className={cx('stat-bar', compact && 'stat-bar-compact')}>
      <div className="stat-bar-head">
        <span className="stat-bar-label" title={hint}>
          {label}
        </span>
        {!hiddenValue && (
          <span className="stat-bar-value">
            {valueText ?? `${Math.round(value)}${max === 100 ? '' : `/${max}`}`}
          </span>
        )}
      </div>
      <div
        className="stat-bar-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.round(safe)}
        aria-valuetext={valueText ?? `${Math.round(safe)}`}
      >
        <div className={cx('stat-bar-fill', `tone-${tone}`)} style={{ width: `${percent}%` }} />
      </div>
      {hint && !compact && <div className="stat-bar-hint">{hint}</div>}
    </div>
  );
}

export function Modal({
  open,
  title,
  eyebrow,
  onClose,
  children,
  size = 'md',
  footer,
}: {
  open: boolean;
  title: string;
  eyebrow?: string;
  onClose: () => void;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  footer?: ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => dialogRef.current?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={cx('modal-card', `modal-${size}`)}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <div className="modal-head">
          <div>
            {eyebrow && <div className="eyebrow">{eyebrow}</div>}
            <h2>{title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="关闭弹窗">
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = '确认',
  cancelLabel = '取消',
  onConfirm,
  onCancel,
  danger = false,
}: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      size="sm"
      footer={
        <>
          <button type="button" className="button button-ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className={cx('button', danger ? 'button-danger' : 'button-primary')} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="confirm-message">{message}</div>
    </Modal>
  );
}

export interface ChartLine {
  name: string;
  color: string;
  data: SeriesPoint[];
}

export function LineChart({
  series,
  title,
  min,
  max,
  yTicks,
  height = 190,
  unit = '',
}: {
  series: ChartLine[];
  title: string;
  min?: number;
  max?: number;
  yTicks?: number[];
  height?: number;
  unit?: string;
}) {
  const gradientId = useId().replace(/:/g, '');
  const allValues = series.flatMap((line) => line.data.map((point) => point.value));
  if (allValues.length === 0) {
    return (
      <div className="chart-empty" role="img" aria-label={`${title}：暂无数据`}>
        暂无足够数据绘制图表
      </div>
    );
  }
  const dataMin = Math.min(...allValues);
  const dataMax = Math.max(...allValues);
  const lower = min ?? (dataMin >= 0 && dataMax <= 10 ? 0 : Math.max(0, Math.floor(dataMin - 2)));
  const upper = max ?? (dataMax <= 10 ? 8 : 100);
  const ticks = yTicks ?? [lower, Math.round((lower + upper) / 2), upper];
  const width = 360;
  const padding = { left: 38, right: 14, top: 16, bottom: 28 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const maxPoints = Math.max(...series.map((line) => line.data.length));
  const labels = series.find((line) => line.data.length === maxPoints)?.data.map((p) => p.label) ?? [];
  const x = (index: number) => padding.left + (maxPoints <= 1 ? innerWidth / 2 : (index / (maxPoints - 1)) * innerWidth);
  const y = (value: number) => padding.top + (1 - (Math.max(lower, Math.min(upper, value)) - lower) / Math.max(1, upper - lower)) * innerHeight;
  const firstLabel = labels[0] ?? '';
  const lastLabel = labels[labels.length - 1] ?? '';
  const midLabel = labels[Math.floor((labels.length - 1) / 2)] ?? '';

  return (
    <div className="chart-wrap">
      <div className="chart-legend" aria-hidden="true">
        {series.map((line) => (
          <span key={line.name} className="chart-legend-item">
            <i style={{ background: line.color }} />
            {line.name}
          </span>
        ))}
      </div>
      <svg
        className="line-chart"
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        role="img"
        aria-label={`${title}折线图`}
        style={{ maxHeight: height }}
      >
        <defs>
          <linearGradient id={`${gradientId}-fill`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={series[0]?.color ?? 'var(--teal)'} stopOpacity="0.18" />
            <stop offset="100%" stopColor={series[0]?.color ?? 'var(--teal)'} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={y(tick)}
              y2={y(tick)}
              stroke="var(--line-soft)"
              strokeDasharray="3 5"
            />
            <text x={padding.left - 8} y={y(tick) + 4} textAnchor="end" className="chart-axis-text">
              {tick}
            </text>
          </g>
        ))}
        {series.map((line, lineIndex) => {
          const points = line.data.map((point, index) => ({ x: x(index), y: y(point.value), value: point.value, label: point.label }));
          const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
          const area = points.length > 1 ? `${path} L ${points[points.length - 1].x} ${padding.top + innerHeight} L ${points[0].x} ${padding.top + innerHeight} Z` : '';
          return (
            <g key={line.name}>
              {lineIndex === 0 && area && <path d={area} fill={`url(#${gradientId}-fill)`} />}
              <path d={path} fill="none" stroke={line.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              {points.map((p) => (
                <circle key={`${line.name}-${p.label}`} cx={p.x} cy={p.y} r={maxPoints > 22 ? 1.8 : 2.8} fill="var(--paper)" stroke={line.color} strokeWidth="1.8">
                  <title>{`${p.label} 年：${p.value}${unit}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
        <text x={padding.left} y={height - 8} textAnchor="start" className="chart-axis-text">
          {firstLabel ? `第${firstLabel}年` : ''}
        </text>
        {maxPoints > 2 && (
          <text x={x(Math.floor((maxPoints - 1) / 2))} y={height - 8} textAnchor="middle" className="chart-axis-text">
            {midLabel ? `第${midLabel}年` : ''}
          </text>
        )}
        {maxPoints > 1 && (
          <text x={width - padding.right} y={height - 8} textAnchor="end" className="chart-axis-text">
            {lastLabel ? `第${lastLabel}年` : ''}
          </text>
        )}
      </svg>
    </div>
  );
}

export interface ToastItem {
  id: number;
  message: string;
  tone?: 'info' | 'success' | 'error';
}

export function ToastStack({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: number) => void }) {
  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className={cx('toast', `toast-${toast.tone ?? 'info'}`)} role="status">
          <span>{toast.message}</span>
          <button type="button" onClick={() => onDismiss(toast.id)} aria-label="关闭提示">
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-mark" aria-hidden="true">◇</div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}

export function ProgressDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="progress-dots" aria-label={`进度：第 ${current} 项，共 ${total} 项`}>
      {Array.from({ length: total }, (_, index) => (
        <span key={index} className={cx('progress-dot', index < current && 'done')} />
      ))}
    </div>
  );
}
