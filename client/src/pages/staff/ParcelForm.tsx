import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, ImagePlus, Lock, RotateCcw, Trash2, Upload } from 'lucide-react';
import { api, ApiError, errorMessage } from '../../lib/api.ts';
import { useApi, useDocumentTitle } from '../../lib/hooks.ts';
import { useToast } from '../../components/toast.tsx';
import { Page } from '../../components/page.tsx';
import { Button, Card, CardHeader, ErrorState, Field, Input, LoadingBlock, PageHeader, Select, Textarea, buttonClass, cx } from '../../components/ui.tsx';
import { calcCost, formatKg, formatSom, parseDecimal } from '../../../../shared/money.ts';
import { parcelInputSchema, type ParcelInput } from '../../../../shared/schemas.ts';
import { INITIAL_STATUS, STATUSES, type StatusKey } from '../../../../shared/statuses.ts';
import type { ClientRow, Settings, StaffParcelDetail } from '../../../../shared/types.ts';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function ParcelFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  useDocumentTitle(isEdit ? 'Изменение посылки' : 'Новая посылка');
  const parcel = useApi<StaffParcelDetail>(isEdit ? `/api/parcels/${id}` : null);
  const settings = useApi<Settings>('/api/settings');
  const clients = useApi<ClientRow[]>('/api/clients');

  const err = parcel.error || settings.error || clients.error;
  if (err) {
    return (
      <Page>
        <PageHeader title={isEdit ? 'Изменение посылки' : 'Новая посылка'} back={{ to: '/app/parcels', label: 'Посылки' }} />
        <Card>
          <ErrorState
            message={err.message}
            onRetry={() => {
              parcel.reload();
              settings.reload();
              clients.reload();
            }}
          />
        </Card>
      </Page>
    );
  }
  if ((isEdit && !parcel.data) || !settings.data || !clients.data) return <LoadingBlock />;
  return <ParcelForm parcel={isEdit ? parcel.data! : null} settings={settings.data} clients={clients.data} />;
}

function ParcelForm({ parcel, settings, clients }: { parcel: StaffParcelDetail | null; settings: Settings; clients: ClientRow[] }) {
  const navigate = useNavigate();
  const toast = useToast();
  const isEdit = !!parcel;
  const [initialStatus, setInitialStatus] = useState<StatusKey>(INITIAL_STATUS);
  const [file, setFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(parcelInputSchema),
    defaultValues: {
      track: parcel?.track ?? '',
      clientCode: parcel?.clientCode ?? '',
      weight: parcel ? String(parcel.weight).replace('.', ',') : '',
      tariff: String(parcel?.tariff ?? settings.tariffPerKg).replace('.', ','),
      description: parcel?.description ?? '',
      internalNote: parcel?.internalNote ?? '',
    },
  });

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const weightRaw = parseDecimal(watch('weight'));
  const tariffRaw = parseDecimal(watch('tariff'));
  const weight = typeof weightRaw === 'number' && weightRaw > 0 ? weightRaw : null;
  const tariff = typeof tariffRaw === 'number' && tariffRaw >= 0 ? tariffRaw : null;
  const cost = weight !== null && tariff !== null ? calcCost(weight, tariff) : null;

  const codeValue = String(watch('clientCode') ?? '').trim().toUpperCase();
  const matchedClient = clients.find((c) => c.code.toUpperCase() === codeValue);

  const pickFile = (f: File | undefined | null) => {
    setPhotoError('');
    if (!f) return;
    if (!PHOTO_TYPES.includes(f.type)) {
      setPhotoError('Допустимы только фото JPG, PNG или WebP');
      return;
    }
    if (f.size > settings.maxPhotoMb * 1024 * 1024) {
      setPhotoError(`Фото больше ${settings.maxPhotoMb} МБ. Уменьшите размер или выберите другое.`);
      return;
    }
    setFile(f);
    setRemovePhoto(false);
  };

  const onSubmit = handleSubmit(async (values: ParcelInput) => {
    const fd = new FormData();
    fd.set('track', values.track);
    fd.set('clientCode', values.clientCode);
    fd.set('weight', String(values.weight));
    fd.set('tariff', String(values.tariff));
    fd.set('description', values.description);
    fd.set('internalNote', values.internalNote);
    if (!isEdit) fd.set('status', initialStatus);
    if (file) fd.set('photo', file);
    if (removePhoto) fd.set('removePhoto', '1');
    try {
      const saved = isEdit
        ? await api.put<StaffParcelDetail>(`/api/parcels/${parcel!.id}`, fd)
        : await api.post<StaffParcelDetail>('/api/parcels', fd);
      toast.success(isEdit ? `Изменения посылки ${saved.track} сохранены` : `Посылка ${saved.track} добавлена. Стоимость ${formatSom(saved.cost)}`);
      navigate(`/app/parcels/${saved.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        for (const [k, msg] of Object.entries(err.fields)) {
          if (k === 'photo') setPhotoError(msg);
          else if (['track', 'clientCode', 'weight', 'tariff', 'description', 'internalNote'].includes(k)) {
            setError(k as keyof ParcelInput, { message: msg }, { shouldFocus: true });
          }
        }
      }
      toast.error(errorMessage(err));
    }
  });

  const existingPhoto = parcel?.photoUrl && !removePhoto ? parcel.photoUrl : null;
  const shownPhoto = preview ?? existingPhoto;

  return (
    <Page>
      <PageHeader
        eyebrow={isEdit ? 'Редактирование' : 'Приёмка на склад'}
        title={isEdit ? `Изменение посылки` : 'Новая посылка'}
        subtitle={isEdit ? <span className="font-mono text-fg">{parcel!.track}</span> : 'Заполните данные посылки. Стоимость считается автоматически.'}
        back={isEdit ? { to: `/app/parcels/${parcel!.id}`, label: 'К посылке' } : { to: '/app/parcels', label: 'Посылки' }}
      />

      <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-8">
          <Card className="reveal">
            <CardHeader title="Данные посылки" subtitle="Поля со звёздочкой обязательны" />
            <div className="grid grid-cols-1 gap-x-5 gap-y-6 p-5 sm:grid-cols-2 sm:p-6">
              <Field label="Трек-код" htmlFor="track" required error={errors.track?.message} hint="Латинские буквы, цифры и дефис">
                <Input
                  id="track"
                  autoFocus={!isEdit}
                  autoComplete="off"
                  spellCheck={false}
                  className="font-mono uppercase"
                  invalid={!!errors.track}
                  placeholder="YT2612180044571"
                  {...register('track')}
                />
              </Field>
              <Field
                label="Код клиента"
                htmlFor="clientCode"
                required
                error={errors.clientCode?.message}
                hint={
                  codeValue ? (
                    matchedClient ? (
                      <span className="inline-flex animate-fade-in items-center gap-1.5 text-success" data-testid="client-match">
                        <Check className="size-3.5" /> {matchedClient.name}
                      </span>
                    ) : (
                      <span className="animate-fade-in text-warn">
                        Клиент не найден.{' '}
                        <Link to="/app/clients?new=1" className="underline underline-offset-2">
                          Добавить клиента
                        </Link>
                      </span>
                    )
                  ) : (
                    'Например, KG1001'
                  )
                }
              >
                <Input
                  id="clientCode"
                  list="client-codes"
                  autoComplete="off"
                  spellCheck={false}
                  className="uppercase"
                  invalid={!!errors.clientCode}
                  placeholder="KG1001"
                  {...register('clientCode')}
                />
                <datalist id="client-codes">
                  {clients.map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </datalist>
              </Field>
              <Field label="Вес, кг" htmlFor="weight" required error={errors.weight?.message}>
                <Input id="weight" inputMode="decimal" autoComplete="off" invalid={!!errors.weight} placeholder="3,5" {...register('weight')} />
              </Field>
              <Field
                label="Тариф, сом за 1 кг"
                htmlFor="tariff"
                required
                error={errors.tariff?.message}
                hint={`По умолчанию ${formatSom(settings.tariffPerKg)} — меняется в настройках`}
              >
                <Input id="tariff" inputMode="decimal" autoComplete="off" invalid={!!errors.tariff} {...register('tariff')} />
              </Field>
              {!isEdit && (
                <Field label="Начальный статус" htmlFor="initialStatus" className="sm:col-span-2" hint="Дальше статус меняется кнопкой «Сменить статус» — каждое изменение попадает в историю.">
                  <Select id="initialStatus" value={initialStatus} onChange={(e) => setInitialStatus(e.target.value as StatusKey)}>
                    {STATUSES.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              <Field label="Описание" htmlFor="description" className="sm:col-span-2" error={errors.description?.message} hint="Необязательно. Клиент видит описание в своём кабинете.">
                <Textarea id="description" rows={2} maxLength={500} invalid={!!errors.description} placeholder="Например: кроссовки, 2 пары" {...register('description')} />
              </Field>
              <Field
                label={
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="size-3.5 text-warn" /> Внутреннее примечание
                  </span>
                }
                htmlFor="internalNote"
                className="sm:col-span-2"
                error={errors.internalNote?.message}
                hint="Видно только сотрудникам. Клиенту не показывается."
              >
                <Textarea
                  id="internalNote"
                  rows={2}
                  maxLength={1000}
                  invalid={!!errors.internalNote}
                  className="bg-warn-soft"
                  placeholder="Например: хрупкое, позвонить перед выдачей"
                  {...register('internalNote')}
                />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Card className="reveal">
            <CardHeader title="Фото посылки" subtitle={`JPG, PNG или WebP, до ${settings.maxPhotoMb} МБ`} />
            <div className="p-5 sm:p-6">
              <input
                ref={fileInput}
                type="file"
                accept={PHOTO_TYPES.join(',')}
                className="sr-only"
                id="photo"
                data-testid="photo-input"
                onChange={(e) => {
                  pickFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              {shownPhoto ? (
                <div className="animate-scale-in">
                  <img src={shownPhoto} alt="Фото посылки" className="aspect-[4/3] w-full rounded-xs bg-surface-3 object-cover" data-testid="photo-preview" />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => fileInput.current?.click()}>
                      <Upload /> Заменить
                    </Button>
                    <Button
                      variant="danger-ghost"
                      size="sm"
                      onClick={() => {
                        if (file) setFile(null);
                        else setRemovePhoto(true);
                      }}
                    >
                      <Trash2 /> {file && existingPhoto ? 'Отменить замену' : 'Убрать фото'}
                    </Button>
                  </div>
                  {file && <p className="mt-2 truncate font-mono text-xs text-subtle">{file.name}</p>}
                </div>
              ) : (
                <label
                  htmlFor="photo"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    pickFile(e.dataTransfer.files?.[0]);
                  }}
                  className={cx(
                    'group blueprint relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-3 rounded-xs border border-dashed text-center transition-[border-color,background-color] duration-300',
                    dragOver ? 'border-accent bg-accent-soft' : 'border-line-strong bg-surface-2 hover:border-fg/50',
                    photoError && 'border-danger',
                  )}
                >
                  {/* «Видоискатель»: уголки рамки */}
                  <span className="absolute top-3 left-3 size-4 border-t border-l border-fg/40 transition-all duration-500 ease-out-expo group-hover:top-2 group-hover:left-2" aria-hidden />
                  <span className="absolute top-3 right-3 size-4 border-t border-r border-fg/40 transition-all duration-500 ease-out-expo group-hover:top-2 group-hover:right-2" aria-hidden />
                  <span className="absolute bottom-3 left-3 size-4 border-b border-l border-fg/40 transition-all duration-500 ease-out-expo group-hover:bottom-2 group-hover:left-2" aria-hidden />
                  <span className="absolute right-3 bottom-3 size-4 border-r border-b border-fg/40 transition-all duration-500 ease-out-expo group-hover:right-2 group-hover:bottom-2" aria-hidden />
                  <ImagePlus className="size-8 text-subtle transition-transform duration-500 ease-out-expo group-hover:-translate-y-1" strokeWidth={1.5} />
                  <span className="eyebrow text-[11px] text-fg">Выберите или перетащите фото</span>
                  <span className="max-w-[220px] text-xs text-muted">Сделайте снимок посылки с кодом клиента</span>
                </label>
              )}
              {removePhoto && (
                <button type="button" onClick={() => setRemovePhoto(false)} className="eyebrow mt-3 inline-flex items-center gap-1.5 text-[10.5px] text-accent hover:text-accent-strong">
                  <RotateCcw className="size-3.5" /> Вернуть прежнее фото
                </button>
              )}
              {photoError && (
                <p className="mt-3 animate-fade-in text-sm text-danger" role="alert" data-testid="photo-error">
                  {photoError}
                </p>
              )}
            </div>
          </Card>

          <div className="dark grain reveal relative overflow-hidden rounded-sm border border-line bg-black text-fg">
            <div className="blueprint absolute inset-0 opacity-60" aria-hidden />
            <div className="relative px-6 pt-5 pb-6">
              <p className="eyebrow flex items-center justify-between text-[10.5px] text-subtle">
                Стоимость доставки
                <span className={cx('size-1.5 rounded-full transition-colors duration-500', cost !== null ? 'bg-success' : 'bg-subtle')} aria-hidden />
              </p>
              <p key={cost ?? 'none'} className="stat-num mt-3 animate-[fade-up_0.6s_var(--ease-out-expo)_both] text-[52px] whitespace-nowrap" data-testid="cost-preview">
                {cost !== null ? formatSom(cost) : '—'}
              </p>
              <p className="mt-3 font-display text-sm tracking-wide text-muted tabular-nums">
                {weight !== null && tariff !== null ? `${formatKg(weight)} × ${formatSom(tariff)}/кг` : 'Укажите вес и тариф'}
              </p>
            </div>
            <p className="relative border-t border-line px-6 py-3.5 text-xs leading-relaxed text-subtle">
              Формула: вес × тариф за 1 кг. Минимальный вес, округление и доп. сборы не применяются — правила нужно согласовать.
            </p>
          </div>

          <div className="flex gap-2">
            <Link to={isEdit ? `/app/parcels/${parcel!.id}` : '/app/parcels'} className={buttonClass('secondary', 'md', 'flex-1')}>
              Отмена
            </Link>
            <Button type="submit" loading={isSubmitting} className="flex-1" data-testid="save-parcel">
              {isEdit ? 'Сохранить' : 'Сохранить посылку'}
            </Button>
          </div>
        </div>
      </form>
    </Page>
  );
}
