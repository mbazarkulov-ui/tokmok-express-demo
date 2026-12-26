// Базовые элементы интерфейса. Стиль: строгая аэрокосмическая типографика — прописные подписи
// узким гротеском, тонкие линии, контрастные кнопки. Цвета — только через токены темы.
import {
  forwardRef,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { Link } from 'react-router';
import { AlertCircle, ArrowLeft, ChevronDown, Inbox, Loader2, RotateCw } from 'lucide-react';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost' | 'accent';
type Size = 'sm' | 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-fg text-canvas hover:bg-fg/80',
  secondary: 'border border-line-strong text-fg btn-sweep',
  accent: 'bg-accent text-canvas hover:bg-accent-strong',
  ghost: 'text-muted hover:bg-surface-3/70 hover:text-fg',
  danger: 'bg-danger text-canvas hover:bg-danger/85',
  'danger-ghost': 'text-danger hover:bg-danger-soft',
};
const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 gap-1.5 text-[11px]',
  md: 'h-10 px-5 gap-2 text-xs',
  lg: 'h-12 px-7 gap-2.5 text-[13px]',
};

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra?: string): string {
  return cx(
    'inline-flex items-center justify-center rounded-xs font-display font-semibold uppercase tracking-[0.14em] whitespace-nowrap select-none',
    'transition-[background-color,color,border-color,opacity,scale] duration-300 active:scale-[0.98]',
    'disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0',
    VARIANTS[variant],
    SIZES[size],
    extra,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} {...rest}>
      {loading && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
});

export function IconButton({
  label,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cx(
        'inline-flex size-9 items-center justify-center rounded-xs text-muted transition-colors hover:bg-surface-3/70 hover:text-fg [&_svg]:size-[18px]',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

const fieldBase =
  'block w-full rounded-xs border bg-surface px-3.5 text-base text-fg transition-[border-color,box-shadow] duration-200 sm:text-sm ' +
  'hover:border-fg/35 focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-subtle';
const fieldOk = 'border-line-strong focus:border-accent focus:ring-accent-soft';
const fieldErr = 'border-danger hover:border-danger focus:border-danger focus:ring-danger-soft';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...rest }, ref) {
    return <input ref={ref} aria-invalid={invalid || undefined} className={cx(fieldBase, 'h-11', invalid ? fieldErr : fieldOk, className)} {...rest} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ className, invalid, rows = 3, ...rest }, ref) {
    return (
      <textarea ref={ref} rows={rows} aria-invalid={invalid || undefined} className={cx(fieldBase, 'resize-y py-2.5', invalid ? fieldErr : fieldOk, className)} {...rest} />
    );
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  function Select({ className, invalid, children, ...rest }, ref) {
    return (
      <div className={cx('relative', className)}>
        <select
          ref={ref}
          aria-invalid={invalid || undefined}
          className={cx(fieldBase, 'h-11 cursor-pointer appearance-none pr-10', invalid ? fieldErr : fieldOk)}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" aria-hidden />
      </div>
    );
  },
);

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: {
  label: ReactNode;
  htmlFor?: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="eyebrow mb-2 block text-muted">
        {label}
        {required && (
          <span className="ml-1 text-accent" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="mt-2 flex animate-fade-in items-center gap-1.5 text-sm text-danger" role="alert">
          <AlertCircle className="size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p className="mt-2 text-xs text-subtle">{hint}</p>
      ) : null}
    </div>
  );
}

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode; [data: `data-${string}`]: string | undefined }) {
  return (
    <section className={cx('rounded-sm border border-line bg-surface shadow-card', className)} {...rest}>
      {children}
    </section>
  );
}

export function CardHeader({ title, action, subtitle }: { title: ReactNode; action?: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <h2 className="headline text-[15px] tracking-[0.07em] text-fg">{title}</h2>
        {subtitle && <p className="mt-1 text-xs text-subtle">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** Ссылка-«стрелка» в духе «Learn more →». */
export function ArrowLink({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={cx('group eyebrow inline-flex items-center gap-2 text-muted transition-colors hover:text-fg', className)}>
      {children}
      <span className="inline-block transition-transform duration-500 ease-out-expo group-hover:translate-x-1" aria-hidden>
        →
      </span>
    </Link>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
  eyebrow,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  back?: { to: string; label: string };
  eyebrow?: ReactNode;
}) {
  return (
    <div className="mb-8">
      {back && (
        <Link to={back.to} className="group eyebrow mb-5 inline-flex items-center gap-2 text-muted transition-colors hover:text-fg">
          <ArrowLeft className="size-3.5 transition-transform duration-500 ease-out-expo group-hover:-translate-x-1" aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow reveal mb-3 text-accent">{eyebrow}</p>}
          <h1 className="headline text-[34px] text-fg sm:text-[44px]">
            <span className="rise">{title}</span>
          </h1>
          {subtitle && (
            <div className="reveal mt-3 text-sm text-muted" style={{ '--d': '150ms' } as CSSProperties}>
              {subtitle}
            </div>
          )}
        </div>
        {actions && (
          <div className="reveal flex flex-wrap items-center gap-2" style={{ '--d': '200ms' } as CSSProperties}>
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cx('size-5 animate-spin text-subtle', className)} aria-label="Загрузка" />;
}

export function LoadingBlock({ label = 'Загружаем…' }: { label?: string }) {
  return (
    <div className="flex animate-fade-in flex-col items-center justify-center gap-4 py-20 text-sm text-muted" role="status">
      <span className="relative flex size-10 items-center justify-center">
        <span className="absolute inset-0 rounded-full border border-line" />
        <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-fg" />
      </span>
      <span className="eyebrow">{label}</span>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('shimmer rounded-xs', className)} />;
}

export function EmptyState({
  title,
  text,
  action,
  icon,
}: {
  title: string;
  text?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex animate-fade-in flex-col items-center px-6 py-16 text-center">
      <div className="relative mb-5 flex size-14 items-center justify-center rounded-full border border-line text-subtle [&_svg]:size-6">
        <span className="absolute inset-[-7px] rounded-full border border-dashed border-line" aria-hidden />
        {icon ?? <Inbox />}
      </div>
      <p className="text-base font-medium text-fg">{title}</p>
      {text && <p className="mt-1.5 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex animate-fade-in flex-col items-center px-6 py-16 text-center" role="alert">
      <div className="mb-5 flex size-14 items-center justify-center rounded-full border border-danger/30 bg-danger-soft text-danger">
        <AlertCircle className="size-6" />
      </div>
      <p className="text-base font-medium text-fg">Не удалось загрузить данные</p>
      <p className="mt-1.5 max-w-sm text-sm text-muted">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-5" onClick={onRetry}>
          <RotateCw /> Повторить
        </Button>
      )}
    </div>
  );
}

export function Notice({ tone = 'info', children, icon }: { tone?: 'info' | 'warn'; children: ReactNode; icon?: ReactNode }) {
  return (
    <div
      className={cx(
        'flex gap-3 rounded-xs border-l-2 px-4 py-3 text-sm text-fg [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0',
        tone === 'info' ? 'border-accent bg-accent-soft [&>svg]:text-accent' : 'border-warn bg-warn-soft [&>svg]:text-warn',
      )}
    >
      {icon}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Переключатель с «ездящей» подложкой под активным вариантом. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  label: string;
  className?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = wrap.current?.querySelector<HTMLElement>('[aria-selected="true"]');
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (wrap.current) ro?.observe(wrap.current);
    return () => ro?.disconnect();
  }, [value, options.length]);

  return (
    <div
      ref={wrap}
      role="tablist"
      aria-label={label}
      className={cx('relative inline-flex max-w-full overflow-x-auto rounded-xs border border-line bg-surface p-0.5 [scrollbar-width:none]', className)}
    >
      {pill && (
        <span
          className="absolute top-0.5 bottom-0.5 left-0 rounded-[1px] bg-fg transition-[translate,width] duration-500 ease-out-expo"
          style={{ translate: `${pill.x}px 0`, width: pill.w }}
          aria-hidden
        />
      )}
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'eyebrow relative z-10 h-8 shrink-0 px-3.5 text-[10.5px] whitespace-nowrap transition-colors duration-300',
            value === o.value ? 'text-canvas' : 'text-muted hover:text-fg',
            !pill && value === o.value && 'bg-fg',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cx(
        'eyebrow inline-flex items-center gap-1.5 rounded-xs border border-warn/40 px-1.5 py-[3px] text-[9.5px] tracking-[0.22em] text-warn',
        className,
      )}
    >
      <span className="size-1 rounded-full bg-warn" aria-hidden />
      Demo
    </span>
  );
}

export function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="eyebrow text-[10px] text-subtle">{label}</dt>
      <dd className="mt-1.5 text-[15px] font-medium text-fg">{children}</dd>
    </div>
  );
}

/** Строка «характеристик» как в спецификациях техники: подпись слева, значение справа. */
export function SpecRow({ label, children, strong, ...rest }: { label: ReactNode; children: ReactNode; strong?: boolean; [data: `data-${string}`]: string | undefined }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-3.5 last:border-b-0">
      <dt className="eyebrow shrink-0 text-muted">{label}</dt>
      <dd className={cx('min-w-0 text-right font-display tabular-nums', strong ? 'text-2xl font-medium text-fg' : 'text-lg text-fg')} {...rest}>
        {children}
      </dd>
    </div>
  );
}

/** Заголовок раздела внутри страницы. */
export function SectionTitle({ eyebrow, title, action, className }: { eyebrow?: ReactNode; title: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx('mb-5 flex items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2 text-subtle">{eyebrow}</p>}
        <h2 className="headline text-xl tracking-[0.05em] text-fg sm:text-2xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}
