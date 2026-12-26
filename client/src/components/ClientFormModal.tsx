import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from './modal.tsx';
import { Button, Field, Input } from './ui.tsx';
import { useToast } from './toast.tsx';
import { api, ApiError, errorMessage } from '../lib/api.ts';
import { clientCreateSchema, clientUpdateSchema } from '../../../shared/schemas.ts';

interface Existing {
  id: number;
  code: string;
  name: string;
  phone: string | null;
  hasAccount: boolean;
}

/** Создание клиента (existing = null) или изменение имени, телефона и пароля кабинета. */
export function ClientFormModal({
  open,
  existing,
  onClose,
  onSaved,
}: {
  open: boolean;
  existing: Existing | null;
  onClose: () => void;
  onSaved: (id: number) => void;
}) {
  const toast = useToast();
  const isEdit = !!existing;
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    // При изменении код клиента не редактируется, но остаётся в форме, поэтому схема одна.
    resolver: zodResolver(clientCreateSchema),
    defaultValues: { code: '', name: '', phone: '', password: '' },
  });

  useEffect(() => {
    if (open) reset({ code: existing?.code ?? '', name: existing?.name ?? '', phone: existing?.phone ?? '', password: '' });
  }, [open, existing, reset]);

  const onSubmit = handleSubmit(async (v) => {
    try {
      if (isEdit) {
        const body = clientUpdateSchema.parse({ name: v.name, phone: v.phone, password: v.password });
        await api.put(`/api/clients/${existing!.id}`, body);
        toast.success(`Данные клиента ${existing!.code} сохранены`);
        onSaved(existing!.id);
      } else {
        const r = await api.post<{ id: number }>('/api/clients', v);
        toast.success(`Клиент ${String(v.code)} добавлен`);
        onSaved(r.id);
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        for (const [k, msg] of Object.entries(err.fields)) {
          if (k === 'code' || k === 'name' || k === 'phone' || k === 'password') setError(k, { message: msg });
        }
      }
      toast.error(errorMessage(err));
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Клиент ${existing!.code}` : 'Новый клиент'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Отмена
          </Button>
          <Button onClick={onSubmit} loading={isSubmitting}>
            Сохранить
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {!isEdit && (
          <Field label="Код клиента" htmlFor="c-code" required error={errors.code?.message} hint="Код, который пишут на посылке, например KG1007">
            <Input id="c-code" className="uppercase" autoComplete="off" invalid={!!errors.code} {...register('code')} />
          </Field>
        )}
        <Field label="Имя или название" htmlFor="c-name" required error={errors.name?.message}>
          <Input id="c-name" autoComplete="off" invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field label="Телефон" htmlFor="c-phone" error={errors.phone?.message} hint="Только тестовые данные">
          <Input id="c-phone" type="tel" autoComplete="off" placeholder="+996 700 000 000" invalid={!!errors.phone} {...register('phone')} />
        </Field>
        <Field
          label={isEdit && existing!.hasAccount ? 'Новый пароль кабинета' : 'Пароль для личного кабинета'}
          htmlFor="c-password"
          error={errors.password?.message}
          hint={
            isEdit && existing!.hasAccount
              ? 'Оставьте пустым, чтобы не менять. Логин — код клиента.'
              : 'Необязательно. Если указать, клиент сможет входить по коду клиента и этому паролю.'
          }
        >
          <Input id="c-password" type="text" autoComplete="new-password" invalid={!!errors.password} {...register('password')} />
        </Field>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}
