import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { LogOut } from 'lucide-react';
import { useAuth } from '../lib/auth.tsx';
import { api } from '../lib/api.ts';
import { Logo, ThemeToggle } from '../components/common.tsx';
import { Footer } from '../components/page.tsx';
import { DemoBadge, cx } from '../components/ui.tsx';

const UnreadContext = createContext<{ unread: number; refresh: () => void }>({ unread: 0, refresh: () => {} });
export const useUnread = () => useContext(UnreadContext);

export function ClientLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(() => {
    api
      .get<{ unread: number }>('/api/my/notifications')
      .then((r) => setUnread(r.unread))
      .catch(() => {});
  }, []);
  useEffect(refresh, [refresh, location.pathname]);
  useEffect(() => {
    // Фигурные скобки обязательны: в новых Chrome scrollTo возвращает Promise, а эффект должен вернуть функцию или ничего.
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const tab = (isActive: boolean) =>
    cx('nav-line eyebrow relative inline-flex h-11 items-center gap-2 text-[11px] transition-colors duration-300', isActive ? 'text-fg' : 'text-muted hover:text-fg');

  return (
    <UnreadContext.Provider value={{ unread, refresh }}>
      <div className="flex min-h-dvh flex-col">
        <header className="dark sticky top-0 z-40 border-b border-line bg-black text-fg">
          <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4 sm:px-6">
            <NavLink to="/my" aria-label="TOKMOK EXPRESS — мои посылки">
              <Logo />
            </NavLink>
            <DemoBadge className="max-sm:hidden" />
            <div className="ml-auto flex items-center gap-1">
              <div className="mr-2 hidden text-right sm:block">
                <p className="text-sm leading-tight font-medium">{user?.name}</p>
                <p className="eyebrow mt-0.5 text-[10px] text-subtle">Код {user?.clientCode}</p>
              </div>
              <ThemeToggle />
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/login', { replace: true });
                }}
                className="inline-flex size-9 items-center justify-center rounded-xs text-muted transition-colors hover:bg-surface-3/70 hover:text-fg"
                title="Выйти"
                aria-label="Выйти"
                data-testid="logout"
              >
                <LogOut className="size-[18px]" />
              </button>
            </div>
          </div>
          <nav className="mx-auto flex max-w-3xl gap-8 px-4 sm:px-6" aria-label="Разделы кабинета">
            <NavLink to="/my" end className={({ isActive }) => tab(isActive || location.pathname.startsWith('/my/parcels'))} aria-current={location.pathname.startsWith('/my/parcels') ? 'page' : undefined}>
              Мои посылки
            </NavLink>
            <NavLink to="/my/notifications" className={({ isActive }) => tab(isActive)}>
              Уведомления
              {unread > 0 && (
                <span
                  className="inline-flex h-[18px] min-w-[18px] animate-scale-in items-center justify-center rounded-full bg-accent px-1.5 font-display text-[10px] font-bold tracking-normal text-canvas"
                  data-testid="unread-badge"
                >
                  {unread}
                </span>
              )}
            </NavLink>
          </nav>
        </header>
        <main key={location.pathname} className="page-in flex-1">
          <Outlet />
        </main>
        <Footer narrow />
      </div>
    </UnreadContext.Provider>
  );
}
