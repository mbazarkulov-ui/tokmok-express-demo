import { useState, type CSSProperties, type ReactNode } from 'react';
import { Info } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts';
import { useApi, useDocumentTitle } from '../../lib/hooks.ts';
import { useTheme } from '../../lib/theme.tsx';
import { CountUp, Reveal } from '../../lib/motion.tsx';
import { Page } from '../../components/page.tsx';
import { StatusDot } from '../../components/status.tsx';
import { Card, CardHeader, EmptyState, ErrorState, LoadingBlock, Notice, PageHeader, Segmented, cx } from '../../components/ui.tsx';
import { formatInt, formatKg, formatSom, formatSomAmount } from '../../../../shared/money.ts';
import { statusLabel } from '../../../../shared/statuses.ts';
import type { AnalyticsData } from '../../../../shared/types.ts';

type Period = '7' | '30' | '90' | 'all';
const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const dayLabel = (d: string) => {
  const [, m, day] = d.split('-').map(Number);
  return `${day} ${MONTHS[m - 1]}`;
};

/** Цвета графика для каждой темы (проверены на контраст с фоном карточки). SVG-атрибуты не понимают CSS-переменные. */
function useChartColors() {
  const { dark } = useTheme();
  return dark
    ? { bar: '#5b8dff', grid: 'rgba(255,255,255,0.08)', axis: '#7b818a', cursor: 'rgba(255,255,255,0.05)' }
    : { bar: '#2459e0', grid: 'rgba(10,11,13,0.08)', axis: '#7a818c', cursor: 'rgba(10,11,13,0.04)' };
}

function ChartTooltip({ active, payload, label }: TooltipContentProps<number, string>) {
  if (!active || !payload?.length) return null;
  const v = Number(payload[0].value);
  return (
    <div className="rounded-xs border border-line bg-surface px-3.5 py-2.5 shadow-pop">
      <p className="eyebrow text-[10px] text-subtle">{dayLabel(String(label))}</p>
      <p className="mt-1 font-display text-lg text-fg tabular-nums">
        {v} <span className="text-sm text-muted">шт</span>
      </p>
    </div>
  );
}

function Stat({ label, children, i }: { label: string; children: ReactNode; i: number }) {
  return (
    <div className="reveal min-w-0 border-l border-line pl-5" style={{ '--i': i } as CSSProperties}>
      <p className="stat-num text-[34px] whitespace-nowrap text-fg sm:text-[40px]">{children}</p>
      <p className="eyebrow mt-2.5 text-[10px] text-muted">{label}</p>
    </div>
  );
}

export function AnalyticsPage() {
  useDocumentTitle('Аналитика');
  const [period, setPeriod] = useState<Period>('30');
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const { data, error, loading, reload } = useApi<AnalyticsData>(`/api/analytics?period=${period}`);
  const colors = useChartColors();
  const maxCost = data ? Math.max(1, ...data.byStatus.map((s) => s.cost)) : 1;
  const som = (n: number) => (
    <>
      <CountUp value={n} format={(x) => (x === n ? formatSomAmount(x) : formatInt(x))} />
      <span className="ml-1.5 font-display text-sm font-medium tracking-[0.12em] text-muted uppercase">сом</span>
    </>
  );

  return (
    <Page>
      <PageHeader
        eyebrow="Показатели"
        title="Аналитика"
        subtitle="По дате добавления посылки в систему"
        actions={
          <Segmented
            label="Период"
            value={period}
            onChange={setPeriod}
            options={[
              { value: '7', label: '7 дней' },
              { value: '30', label: '30 дней' },
              { value: '90', label: '90 дней' },
              { value: 'all', label: 'Всё время' },
            ]}
          />
        }
      />
      <div className="reveal mb-8">
        <Notice icon={<Info />}>Суммы — расчётная стоимость доставки (вес × тариф), а не полученные оплаты. Учёт оплат в DEMO не ведётся.</Notice>
      </div>

      {error ? (
        <Card>
          <ErrorState message={error.message} onRetry={reload} />
        </Card>
      ) : !data ? (
        <LoadingBlock />
      ) : (
        <div className={cx('space-y-8 transition-opacity duration-300', loading && 'opacity-50')}>
          <Card className="grid grid-cols-2 gap-x-4 gap-y-8 p-6 md:grid-cols-3 xl:grid-cols-5">
            <Stat i={0} label="Посылок">
              <CountUp value={data.totals.count} format={formatInt} />
            </Stat>
            <Stat i={1} label="Общий вес">
              <CountUp value={data.totals.weight} format={(x) => formatKg(Math.round(x * 100) / 100)} />
            </Stat>
            <Stat i={2} label="Стоимость доставки">
              {som(data.totals.cost)}
            </Stat>
            <Stat i={3} label="Средняя стоимость">
              {som(data.totals.avgCost)}
            </Stat>
            <Stat i={4} label="Клиентов с посылками">
              <CountUp value={data.totals.clients} format={formatInt} />
            </Stat>
          </Card>

          <Reveal>
            <Card>
              <CardHeader
                title="Посылки по дням"
                subtitle="Сколько посылок добавлено в систему"
                action={
                  <Segmented
                    label="Вид"
                    value={view}
                    onChange={setView}
                    options={[
                      { value: 'chart', label: 'График' },
                      { value: 'table', label: 'Таблица' },
                    ]}
                  />
                }
              />
              {data.totals.count === 0 ? (
                <EmptyState title="За период посылок нет" />
              ) : view === 'chart' ? (
                <div className="h-72 px-2 py-5 sm:px-4 [&_.recharts-text]:font-display">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.byDay} margin={{ top: 6, right: 8, left: -18, bottom: 0 }} barCategoryGap="22%">
                      <CartesianGrid vertical={false} stroke={colors.grid} />
                      <XAxis dataKey="date" tickFormatter={dayLabel} tick={{ fontSize: 11, fill: colors.axis }} tickLine={false} axisLine={false} minTickGap={18} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: colors.axis }} tickLine={false} axisLine={false} width={40} />
                      <Tooltip cursor={{ fill: colors.cursor }} content={(p) => <ChartTooltip {...(p as TooltipContentProps<number, string>)} />} />
                      <Bar dataKey="count" fill={colors.bar} radius={[4, 4, 0, 0]} maxBarSize={26} animationDuration={900} animationEasing="ease-out" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-surface">
                      <tr className="border-b border-line">
                        <th className="eyebrow h-10 pr-3 pl-5 text-left text-[10px] text-subtle">Дата</th>
                        <th className="eyebrow h-10 px-3 text-right text-[10px] text-subtle">Посылок</th>
                        <th className="eyebrow h-10 pr-5 pl-3 text-right text-[10px] text-subtle">Стоимость</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.byDay
                        .filter((d) => d.count > 0)
                        .map((d) => (
                          <tr key={d.date} className="border-b border-line last:border-b-0">
                            <td className="py-2.5 pr-3 pl-5 font-display text-fg">{dayLabel(d.date)}</td>
                            <td className="px-3 py-2.5 text-right font-display text-fg tabular-nums">{d.count}</td>
                            <td className="py-2.5 pr-5 pl-3 text-right font-display text-fg tabular-nums">{formatSom(d.cost)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </Reveal>

          <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Reveal>
              <Card className="h-full">
                <CardHeader title="Суммы по статусам" />
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-line">
                        <th className="eyebrow h-10 pr-3 pl-5 text-left text-[10px] text-subtle">Статус</th>
                        <th className="eyebrow h-10 px-3 text-right text-[10px] text-subtle">Шт</th>
                        <th className="eyebrow h-10 px-3 text-right text-[10px] text-subtle">Вес</th>
                        <th className="eyebrow h-10 pr-5 pl-3 text-right text-[10px] text-subtle">Стоимость</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.byStatus.map((s, i) => (
                        <tr key={s.status} className="border-b border-line">
                          <td className="py-3 pr-3 pl-5">
                            <div className="flex items-center gap-2.5">
                              <StatusDot status={s.status} />
                              <span className="text-fg">{statusLabel(s.status)}</span>
                            </div>
                            <div className="mt-2 ml-4 h-[3px] rounded-[1px] bg-line" aria-hidden>
                              <div
                                className="h-full origin-left rounded-[1px] bg-fg/75"
                                style={{ width: `${(s.cost / maxCost) * 100}%`, animation: `grow-x 0.9s var(--ease-out-expo) ${200 + i * 70}ms both` }}
                              />
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-display text-[15px] text-fg tabular-nums">{s.count}</td>
                          <td className="px-3 py-3 text-right font-display text-[15px] whitespace-nowrap text-muted tabular-nums">{formatKg(s.weight)}</td>
                          <td className="py-3 pr-5 pl-3 text-right font-display text-[15px] font-semibold whitespace-nowrap text-fg tabular-nums">{formatSom(s.cost)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td className="eyebrow py-3.5 pr-3 pl-5 text-[10.5px] text-fg">Итого</td>
                        <td className="px-3 py-3.5 text-right font-display text-[15px] font-semibold text-fg tabular-nums">{data.totals.count}</td>
                        <td className="px-3 py-3.5 text-right font-display text-[15px] font-semibold whitespace-nowrap text-fg tabular-nums">{formatKg(data.totals.weight)}</td>
                        <td className="py-3.5 pr-5 pl-3 text-right font-display text-[15px] font-semibold whitespace-nowrap text-fg tabular-nums">{formatSom(data.totals.cost)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </Card>
            </Reveal>
            <Reveal delay={100}>
              <Card className="h-full">
                <CardHeader title="Крупные клиенты" subtitle="По сумме доставки за период" />
                {data.topClients.length === 0 ? (
                  <EmptyState title="Нет данных" />
                ) : (
                  <ul className="divide-y divide-line">
                    {data.topClients.map((c, i) => (
                      <li key={c.code} className="flex items-center gap-4 px-5 py-3.5">
                        <span className="w-6 font-display text-sm text-subtle tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-[15px] font-semibold tracking-[0.06em] text-fg">{c.code}</p>
                          <p className="truncate text-xs text-muted">
                            {c.name} · {c.count} шт
                          </p>
                        </div>
                        <span className="font-display text-[15px] font-semibold whitespace-nowrap text-fg tabular-nums">{formatSom(c.cost)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </Reveal>
          </div>
        </div>
      )}
    </Page>
  );
}
