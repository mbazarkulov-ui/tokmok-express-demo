import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { homePath, useAuth } from '../lib/auth.tsx';
import { errorMessage } from '../lib/api.ts';
import { useDocumentTitle } from '../lib/hooks.ts';
import { prefersReducedMotion } from '../lib/motion.tsx';
import { Logo } from '../components/common.tsx';
import { Planet, RouteMap, Stars } from '../components/hero.tsx';
import { Button, DemoBadge, Field, Input, cx } from '../components/ui.tsx';
import { loginSchema, type LoginInput } from '../../../shared/schemas.ts';

const DEMO_ACCOUNTS = [
  { login: 'admin', password: 'admin123', role: 'Администратор', note: 'Все разделы, настройки, удаление' },
  { login: 'operator', password: 'operator123', role: 'Сотрудник', note: 'Посылки, статусы, клиенты' },
  { login: 'KG1001', password: 'client1001', role: 'Клиент KG1001', note: 'Айгерим Т. — посылки в разных статусах' },
  { login: 'KG1002', password: 'client1002', role: 'Клиент KG1002', note: 'Бакыт А. — для проверки, что чужое не видно' },
];

const FEATURES = [
  { n: '01', title: 'Приёмка', text: 'фото, вес и стоимость' },
  { n: '02', title: '7 этапов пути', text: 'статусы с историей' },
  { n: '03', title: 'Кабинет', text: 'клиент видит только своё' },
];

export function LoginPage() {
  useDocumentTitle('Вход');
  const { user, ready, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { login: '', password: '' } });

  // Лёгкий параллакс: звёзды и планета чуть смещаются за курсором.
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion() || !window.matchMedia('(pointer: fine)').matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--mx', String(e.clientX / window.innerWidth - 0.5));
        el.style.setProperty('--my', String(e.clientY / window.innerHeight - 0.5));
      });
    };
    window.addEventListener('pointermove', onMove);
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  if (ready && user) return <Navigate to={homePath(user)} replace />;

  const onSubmit = handleSubmit(async (v) => {
    setServerError('');
    try {
      const u = await login(v.login, v.password);
      const from = (location.state as { from?: string } | null)?.from;
      const home = homePath(u);
      navigate(from && from.startsWith(home) ? from : home, { replace: true });
    } catch (err) {
      setServerError(errorMessage(err));
    }
  });

  return (
    <div ref={root} className="dark grain relative isolate min-h-dvh overflow-hidden bg-black text-fg" style={{ '--mx': 0, '--my': 0 } as CSSProperties}>
      {/* Сцена */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(110%_70%_at_75%_105%,#0c2350_0%,#040a18_45%,#000_78%)]" />
        <div
          className="absolute -inset-6 transition-[translate] duration-[1.6s] ease-out-expo"
          style={{ translate: 'calc(var(--mx) * -26px) calc(var(--my) * -18px)' }}
        >
          <Stars className="animate-fade-in" />
        </div>
        <div
          className="absolute -inset-x-8 inset-y-0 transition-[translate] duration-[2s] ease-out-expo"
          style={{ translate: 'calc(var(--mx) * -10px) calc(var(--my) * -6px)' }}
        >
          <Planet className="animate-[fade-in_2s_ease-out_both]" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/35 to-black/10 lg:via-black/20" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/70 to-transparent" />
      </div>

      <header className="relative z-10 mx-auto flex max-w-[1400px] items-center justify-between px-5 py-5 sm:px-8 lg:px-12" style={{ animation: 'fade-in 0.8s ease-out both' }}>
        <Logo />
        <DemoBadge />
      </header>

      <div className="relative z-10 mx-auto grid max-w-[1400px] grid-cols-1 gap-12 px-5 pt-6 pb-28 sm:px-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-16 lg:px-12 lg:pt-14">
        {/* Герой */}
        <section className="min-w-0 lg:pt-6">
          <p className="eyebrow reveal text-accent">Карго · Китай → Кыргызстан</p>
          <h1 className="headline mt-4 text-[44px] leading-[0.95] sm:mt-5 sm:text-[68px] xl:text-[88px]">
            <span className="rise" style={{ '--i': 0 } as CSSProperties}>
              Посылки
            </span>
            <br />
            <span className="rise" style={{ '--i': 1 } as CSSProperties}>
              из Китая —
            </span>
            <br />
            <span className="rise text-white/55" style={{ '--i': 2 } as CSSProperties}>
              под контролем
            </span>
          </h1>
          <p className="reveal mt-5 max-w-md text-[15px] leading-relaxed text-white/70 sm:mt-7 sm:text-base" style={{ '--d': '450ms' } as CSSProperties}>
            Приёмка с фото и весом, семь этапов пути с историей и личный кабинет, где клиент видит только свои посылки.
          </p>

          <ul className="mt-10 hidden max-w-xl grid-cols-3 gap-4 border-t border-white/15 pt-6 sm:grid">
            {FEATURES.map((f, i) => (
              <li key={f.n} className="reveal min-w-0" style={{ '--i': i, '--d': '600ms' } as CSSProperties}>
                <p className="font-display text-xs font-semibold tracking-[0.2em] text-accent">{f.n}</p>
                <p className="eyebrow mt-2 text-[11px] text-white">{f.title}</p>
                <p className="mt-1 text-xs leading-snug text-white/55">{f.text}</p>
              </li>
            ))}
          </ul>

          <RouteMap className="mt-14 hidden h-28 max-w-xl sm:block" />
        </section>

        {/* Вход */}
        <section className="reveal min-w-0" style={{ '--d': '250ms' } as CSSProperties}>
          <div className="rounded-sm border border-white/12 bg-black/55 p-6 shadow-pop backdrop-blur-xl sm:p-8">
            <p className="eyebrow text-subtle">Вход в систему</p>
            <h2 className="headline mt-3 text-[28px] tracking-[0.05em]">Добро пожаловать</h2>

            <form onSubmit={onSubmit} className="mt-7 space-y-5" noValidate>
              <Field label="Логин" htmlFor="login" error={errors.login?.message}>
                <Input id="login" autoComplete="username" autoFocus invalid={!!errors.login} {...register('login')} placeholder="Логин или код клиента" />
              </Field>
              <Field label="Пароль" htmlFor="password" error={errors.password?.message}>
                <div className="relative">
                  <Input id="password" type={showPw ? 'text' : 'password'} autoComplete="current-password" invalid={!!errors.password} className="pr-11" {...register('password')} />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-xs p-1.5 text-subtle transition-colors hover:text-fg"
                    aria-label={showPw ? 'Скрыть пароль' : 'Показать пароль'}
                  >
                    {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </Field>
              {serverError && (
                <div className="animate-fade-in border-l-2 border-danger bg-danger-soft px-3.5 py-2.5 text-sm text-fg" role="alert" data-testid="login-error">
                  {serverError}
                </div>
              )}
              <Button type="submit" size="lg" className="group w-full" loading={isSubmitting}>
                Войти
                {!isSubmitting && <ArrowRight className="transition-transform duration-500 ease-out-expo group-hover:translate-x-1" />}
              </Button>
            </form>

            <div className="mt-8 border-t border-line pt-6">
              <div className="flex items-baseline justify-between gap-3">
                <p className="eyebrow text-[10.5px] text-fg">Демо-доступ</p>
                <p className="text-[11px] text-subtle">нажмите, чтобы подставить</p>
              </div>
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {DEMO_ACCOUNTS.map((a) => (
                  <li key={a.login}>
                    <button
                      type="button"
                      onClick={() => {
                        setValue('login', a.login, { shouldValidate: true });
                        setValue('password', a.password, { shouldValidate: true });
                        setServerError('');
                        setPicked(a.login);
                      }}
                      className={cx(
                        'group flex w-full items-center gap-3 px-1 py-3 text-left transition-colors duration-300 hover:bg-white/[0.04]',
                        picked === a.login && 'bg-white/[0.06]',
                      )}
                      data-demo-login={a.login}
                    >
                      <span className={cx('h-8 w-px shrink-0 transition-colors', picked === a.login ? 'bg-accent' : 'bg-line-strong')} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="eyebrow truncate text-[10.5px] text-fg">{a.role}</span>
                          <span className="shrink-0 font-mono text-[11px] text-subtle">
                            {a.login} / {a.password}
                          </span>
                        </span>
                        <span className="mt-1 block truncate text-xs text-muted">{a.note}</span>
                      </span>
                      <ArrowRight className="size-3.5 shrink-0 text-subtle opacity-0 transition-[opacity,translate] duration-500 ease-out-expo group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-subtle">Все данные вымышлены.</p>
            </div>
          </div>
        </section>
      </div>

      <footer className="absolute inset-x-0 bottom-0 z-10">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-1.5 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <p className="eyebrow text-[10px] text-white/45">TOKMOK EXPRESS © {new Date().getFullYear()} · демонстрационная версия</p>
          <p className="text-[11px] text-white/45">Внешние уведомления (WhatsApp, SMS, Telegram) и интеграции со складом и перевозчиком не подключены.</p>
        </div>
      </footer>
    </div>
  );
}
