import { lazy, Suspense, type CSSProperties, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router';
import { homePath, isStaff, useAuth } from './lib/auth.tsx';
import { HeroBand } from './components/hero.tsx';
import { LoadingBlock, buttonClass } from './components/ui.tsx';
import { StaffLayout } from './layouts/StaffLayout.tsx';
import { ClientLayout } from './layouts/ClientLayout.tsx';
import { LoginPage } from './pages/Login.tsx';
import { DashboardPage } from './pages/staff/Dashboard.tsx';
import { ParcelsPage } from './pages/staff/Parcels.tsx';
import { ParcelFormPage } from './pages/staff/ParcelForm.tsx';
import { ParcelDetailPage } from './pages/staff/ParcelDetail.tsx';
import { ClientsPage } from './pages/staff/Clients.tsx';
import { ClientDetailPage } from './pages/staff/ClientDetail.tsx';
import { NotificationsPage } from './pages/staff/Notifications.tsx';
import { ActivityPage } from './pages/staff/Activity.tsx';
import { SettingsPage } from './pages/staff/Settings.tsx';
import { MyParcelsPage } from './pages/client/MyParcels.tsx';
import { MyParcelPage } from './pages/client/MyParcel.tsx';
import { MyNotificationsPage } from './pages/client/MyNotifications.tsx';

// Графики (Recharts) загружаются только при открытии аналитики.
const AnalyticsPage = lazy(() => import('./pages/staff/Analytics.tsx').then((m) => ({ default: m.AnalyticsPage })));

/** Защищённый маршрут: без входа — на страницу входа, с чужой ролью — в свой раздел. */
function RequireRole({ staff, children }: { staff: boolean; children: ReactNode }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <LoadingBlock label="Проверяем вход…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (isStaff(user) !== staff) return <Navigate to={homePath(user)} replace />;
  return <>{children}</>;
}

function Home() {
  const { user, ready } = useAuth();
  if (!ready) return <LoadingBlock label="Проверяем вход…" />;
  return <Navigate to={homePath(user)} replace />;
}

function NotFound() {
  const { user } = useAuth();
  return (
    <HeroBand className="flex min-h-dvh items-center justify-center px-4 text-center">
      <p className="stat-num reveal text-[96px] leading-none text-white/15 sm:text-[160px]" aria-hidden>
        404
      </p>
      <p className="eyebrow reveal mt-2 text-accent">Сигнал потерян</p>
      <h1 className="headline mt-4 text-[34px] sm:text-[52px]">
        <span className="rise">Страница не найдена</span>
      </h1>
      <p className="reveal mt-4 text-white/65" style={{ '--d': '200ms' } as CSSProperties}>
        Возможно, ссылка устарела.
      </p>
      <Link to={homePath(user)} className={buttonClass('secondary', 'lg', 'reveal mt-10')} style={{ '--d': '350ms' } as CSSProperties}>
        На главную
      </Link>
    </HeroBand>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/app"
        element={
          <RequireRole staff>
            <StaffLayout />
          </RequireRole>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="parcels" element={<ParcelsPage />} />
        <Route path="parcels/new" element={<ParcelFormPage />} />
        <Route path="parcels/:id" element={<ParcelDetailPage />} />
        <Route path="parcels/:id/edit" element={<ParcelFormPage />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="clients/:id" element={<ClientDetailPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route
          path="analytics"
          element={
            <Suspense fallback={<LoadingBlock />}>
              <AnalyticsPage />
            </Suspense>
          }
        />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route
        path="/my"
        element={
          <RequireRole staff={false}>
            <ClientLayout />
          </RequireRole>
        }
      >
        <Route index element={<MyParcelsPage />} />
        <Route path="parcels/:id" element={<MyParcelPage />} />
        <Route path="notifications" element={<MyNotificationsPage />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
