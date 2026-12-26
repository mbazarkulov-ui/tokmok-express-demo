import { useEffect, type CSSProperties } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Info } from 'lucide-react';
import { api, ApiError, errorMessage } from '../../lib/api.ts';
import { useApi, useDocumentTitle } from '../../lib/hooks.ts';
import { useAuth } from '../../lib/auth.tsx';
import { useToast } from '../../components/toast.tsx';
import { ThemeChooser } from '../../components/common.tsx';
import { Page } from '../../components/page.tsx';
import { StatusDot } from '../../components/status.tsx';
import { Button, Card, CardHeader, ErrorState, Field, Input, LoadingBlock, Notice, PageHeader } from '../../components/ui.tsx';
import { calcCost, formatSom, parseDecimal } from '../../../../shared/money.ts';
import { settingsSchema } from '../../../../shared/schemas.ts';
import { STATUSES } from '../../../../shared/statuses.ts';
import type { Settings } from '../../../../shared/types.ts';

export function SettingsPage() {
  useDocumentTitle('Настройки');
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';
  const { data, error, reload, setData } = useApi<Settings>('/api/settings');
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({ resolver: zodResolver(settingsSchema), defaultValues: { tariffPerKg: '' } });

  useEffect(() => {
    if (data) reset({ tariffPerKg: String(data.tariffPerKg).replace('.', ',') });
  }, [data, reset]);

  const onSubmit = handleSubmit(async (v) => {
    try {
      const s = await api.put<Settings>('/api/settings', v);
      setData(s);
      toast.success(`Тариф по умолчанию: ${formatSom(s.tariffPerKg)} за кг`);
    } catch (err) {
      if (err instanceof ApiError && err.fields?.tariffPerKg) setError('tariffPerKg', { message: err.fields.tariffPerKg });
      toast.error(errorMessage(err));
    }
  });

  const t = parseDecimal(watch('tariffPerKg'));
  const example = typeof t === 'number' && t >= 0 ? calcCost(3.5, t) : null;

  return (
    <Page>
      <PageHeader eyebrow="Система" title="Настройки" subtitle="Параметры расчёта стоимости доставки и оформление" />
      {error ? (
        <Card>
          <ErrorState message={error.message} onRetry={reload} />
        </Card>
      ) : !data ? (
        <LoadingBlock />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="space-y-8">
            <Card className="reveal">
              <CardHeader title="Тариф" subtitle="Подставляется в новые посылки. В каждой посылке тариф можно изменить." />
              <form onSubmit={onSubmit} noValidate className="space-y-5 p-5 sm:p-6">
                <Field label="Тариф по умолчанию, сом за 1 кг" htmlFor="tariffPerKg" error={errors.tariffPerKg?.message}>
                  <Input id="tariffPerKg" inputMode="decimal" disabled={!isAdmin} invalid={!!errors.tariffPerKg} className="max-w-48 font-display text-lg" {...register('tariffPerKg')} />
                </Field>
                <div className="dark relative overflow-hidden rounded-xs border border-line bg-black px-5 py-4 text-fg">
                  <div className="blueprint absolute inset-0 opacity-50" aria-hidden />
                  <p className="eyebrow relative text-[10px] text-subtle">Пример расчёта</p>
                  <p key={example ?? 'x'} className="relative mt-2 animate-[fade-up_0.5s_var(--ease-out-expo)_both] font-display text-xl tabular-nums">
                    {example !== null ? (
                      <>
                        <span className="text-muted">3,5 кг × {formatSom(t as number)} =</span> {formatSom(example)}
                      </>
                    ) : (
                      <span className="text-muted">Укажите тариф</span>
                    )}
                  </p>
                </div>
                {isAdmin ? (
                  <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
                    Сохранить
                  </Button>
                ) : (
                  <p className="text-sm text-muted">Изменить тариф может только администратор.</p>
                )}
                <p className="text-xs text-subtle">Изменение тарифа не пересчитывает уже сохранённые посылки.</p>
              </form>
            </Card>

            <Card className="reveal" data-section="appearance">
              <CardHeader title="Оформление" subtitle="Хранится в этом браузере у каждого пользователя" />
              <div className="p-5 sm:p-6">
                <ThemeChooser />
              </div>
            </Card>
          </div>

          <Card className="reveal h-fit">
            <CardHeader title="Правила расчёта" />
            <div className="space-y-6 p-5 text-sm text-fg sm:p-6">
              <div>
                <p className="eyebrow text-[10px] text-subtle">Формула</p>
                <p className="headline mt-2 text-2xl tracking-[0.04em]">Вес × тариф за 1 кг</p>
                <p className="mt-2 text-muted">Результат округляется до тыйына.</p>
              </div>
              <Notice tone="warn" icon={<Info />}>
                Минимальный вес, округление веса, доплаты за объём и другие сборы не применяются. Эти правила нужно согласовать с компанией.
              </Notice>
              <div>
                <p className="eyebrow mb-3 text-[10px] text-subtle">Этапы пути посылки</p>
                <ol className="divide-y divide-line border-y border-line">
                  {STATUSES.map((s, i) => (
                    <li key={s.key} className="reveal-fade flex items-center gap-3 py-2.5" style={{ '--i': i } as CSSProperties}>
                      <span className="w-6 font-display text-xs tracking-[0.12em] text-subtle tabular-nums">0{i + 1}</span>
                      <StatusDot status={s.key} />
                      <span>{s.label}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </Card>
        </div>
      )}
    </Page>
  );
}
