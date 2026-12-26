import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { LogOut, X } from 'lucide-react';
import { roleLabel, useAuth } from '../lib/auth.tsx';
import { Logo, ThemeChooser, ThemeToggle } from '../components/common.tsx';
import { Footer } from '../components/page.tsx';
import { DemoBadge, cx } from '../components/ui.tsx';

const NAV = [
  { to: '/app', label: 'Сводка', end: true },
  { to: '/app/parcels', label: 'Посылки' },
  { to: '/app/clients', label: 'Клиенты' },
  { to: '/app/notifications', label: 'Уведомления' },
  { to: '/app/activity', label: 'Журнал' },
  { to: '/app/analytics', label: 'Аналитика' },
  { to: '/app/settings', label: 'Настройки' },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('');

function useLogout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return async () => {
    await logout();
    navigate('/login', { replace: true });
  };
}

/** Полноэкранное меню справа, как на сайтах аэрокосмических компаний: крупные пункты, выезжают по очереди. */
function MenuDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const doLogout = useLogout();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="dark fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Меню">
      <div className="absolute inset-0 animate-fade-in bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-y-0 right-0 flex w-full max-w-md animate-drawer-in flex-col border-l border-line bg-black text-fg">
        <div className="flex h-16 shrink-0 items-center justify-between px-6">
          <span className="eyebrow text-subtle">Меню</span>
          <button type="button" onClick={onClose} className="group -mr-2 rounded-xs p-2 text-muted hover:text-fg" aria-label="Закрыть меню">
            <X className="size-6 transition-transform duration-500 ease-out-expo group-hover:rotate-90" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-6 pt-2" aria-label="Разделы">
          {NAV.map(({ to, label, end }, i) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                cx(
                  'group flex items-center justify-between border-b border-line py-4 font-display text-[22px] font-semibold tracking-[0.08em] uppercase transition-colors',
                  isActive ? 'text-fg' : 'text-muted hover:text-fg',
                )
              }
              style={{ animation: `menu-item 0.7s var(--ease-out-expo) ${120 + i * 45}ms both` } as CSSProperties}
            >
              {label}
              <span className="text-base opacity-0 transition-[opacity,translate] duration-500 ease-out-expo group-hover:translate-x-1 group-hover:opacity-100" aria-hidden>
                →
              </span>
            </NavLink>
          ))}
        </nav>
        <div className="space-y-5 border-t border-line px-6 py-6" style={{ animation: 'fade-in 0.6s ease-out 0.45s both' }}>
          <div>
            <p className="eyebrow mb-2.5 text-[10px] text-subtle">Тема оформления</p>
            <ThemeChooser />
          </div>
          {user && (
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line-strong font-display text-sm font-semibold">
                {initials(user.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="eyebrow mt-0.5 text-[10px] text-subtle">{roleLabel(user.role)}</p>
              </div>
              <button
                type="button"
                onClick={doLogout}
                className="eyebrow inline-flex h-9 items-center gap-2 rounded-xs border border-line-strong px-3 text-[10.5px] transition-colors hover:border-fg hover:bg-fg hover:text-canvas"
              >
                <LogOut className="size-3.5" /> Выйти
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function StaffLayout() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const location = useLocation();
  const { user } = useAuth();
  const doLogout = useLogout();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <header
        className={cx(
          'dark sticky top-0 z-40 border-b bg-black text-fg transition-colors duration-500',
          scrolled ? 'border-line' : 'border-transparent',
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:gap-6 sm:px-6 lg:px-10">
          <NavLink to="/app" className="shrink-0" aria-label="TOKMOK EXPRESS — на сводку">
            <Logo />
          </NavLink>
          <DemoBadge className="max-sm:hidden" />

          <nav className="ml-4 hidden items-center gap-7 xl:flex" aria-label="Разделы">
            {NAV.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => cx('nav-line eyebrow py-2 text-[11px] transition-colors duration-300', isActive ? 'text-fg' : 'text-muted hover:text-fg')}
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            {user && (
              <span
                className="ml-2 hidden size-9 items-center justify-center rounded-full border border-line-strong font-display text-[13px] font-semibold 2xl:flex"
                title={`${user.name} · ${roleLabel(user.role)}`}
              >
                {initials(user.name)}
              </span>
            )}
            <button
              type="button"
              onClick={doLogout}
              className="inline-flex size-9 items-center justify-center rounded-xs text-muted transition-colors hover:bg-surface-3/70 hover:text-fg"
              title="Выйти"
              aria-label="Выйти"
              data-testid="logout"
            >
              <LogOut className="size-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="group ml-1 inline-flex h-9 items-center gap-3 rounded-xs pr-1 pl-2 text-fg xl:hidden"
              aria-label="Открыть меню"
              data-testid="menu-open"
            >
              <span className="eyebrow hidden text-[10.5px] sm:inline">Меню</span>
              <span className="flex w-6 flex-col items-end gap-[5px]" aria-hidden>
                <span className="h-px w-6 bg-current transition-[width] duration-500 ease-out-expo" />
                <span className="h-px w-4 bg-current transition-[width] duration-500 ease-out-expo group-hover:w-6" />
                <span className="h-px w-6 bg-current transition-[width] duration-500 ease-out-expo" />
              </span>
            </button>
          </div>
        </div>
      </header>

      <MenuDrawer open={open} onClose={close} />

      <main key={location.pathname} className="page-in flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
