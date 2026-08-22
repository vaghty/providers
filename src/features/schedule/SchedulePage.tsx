import { useState } from 'react';
import { Input, Select } from '@/components/Field';
import { Sheet } from '@/components/Sheet';
import { Skeleton } from '@/components/Skeleton';
import { ErrorState } from '@/components/States';
import { useToast } from '@/components/Toast';
import { AlertIcon, PlusIcon, TrashIcon } from '@/components/icons';
import { WeeklyHoursEditor } from '@/features/schedule/WeeklyHoursEditor';
import {
  fromApi,
  toPayload,
  weekHasErrors,
  type WeekDraft,
} from '@/domain/week';
import {
  createException,
  deleteException,
  getWorkingHours,
  listExceptions,
  putWorkingHours,
} from '@/api/providers';
import { useFetch } from '@/lib/useFetch';
import { describeError } from '@/lib/strings';
import { jalaliFullDate, tehranTimeLabel, todayInTehran } from '@/domain/time';
import { useSession } from '@/auth/session';
import { Button, Card, CardTitle } from '@/ui';
import type {
  PutWorkingHoursResponse,
  ScheduleException,
  ScheduleWarning,
  WorkingHoursDay,
} from '@/api/types';

export function SchedulePage() {
  const toast = useToast();
  const { reloadProvider } = useSession();
  const hours = useFetch('providers/me/working-hours', (signal) =>
    getWorkingHours(signal),
  );
  const exceptions = useFetch('providers/me/exceptions', (signal) =>
    listExceptions(signal),
  );

  const [warnings, setWarnings] = useState<ScheduleWarning[]>([]);
  const [addingException, setAddingException] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1>ساعات کاری</h1>
        <p className="mt-1 text-sm text-(--color-text-soft)">
          مشتری فقط در این بازه‌ها می‌تواند نوبت بگیرد.
        </p>
      </header>

      {warnings.length > 0 && (
        <div className="vg-panel border-(--color-held) p-4">
          <div className="flex items-start gap-2">
            <span className="mt-0.5 text-(--color-held)">
              <AlertIcon />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-(--color-held)">
                این نوبت‌های تأییدشده دیگر در ساعات کاری شما نمی‌گنجند
              </p>
              <ul className="vg-num mt-2 flex flex-col gap-1 text-sm text-(--color-text-soft)">
                {warnings.map((warning) => (
                  <li key={warning.reservationId}>
                    {jalaliFullDate(warning.startTime.slice(0, 10))} ·{' '}
                    {tehranTimeLabel(new Date(warning.startTime))}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-(--color-text-soft)">
                این نوبت‌ها لغو نشده‌اند. اگر نمی‌توانید آن‌ها را انجام دهید،
                از صفحه نوبت‌ها لغوشان کنید.
              </p>
            </div>
          </div>
        </div>
      )}

      {hours.loading && !hours.data && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      )}

      {hours.error && (
        <div className="vg-panel">
          <ErrorState
            title="ساعات کاری بارگذاری نشد"
            description={hours.error}
            onRetry={hours.refetch}
          />
        </div>
      )}

      {hours.data && (
        <WeeklyHoursForm
          // Remounting on new server data resets the draft — the idiomatic
          // React reset, and cheaper than syncing props into state with an
          // effect that fights the user's in-progress edits.
          key={JSON.stringify(hours.data)}
          initial={hours.data}
          onSaved={(result) => {
            setWarnings(result.warnings);
            toast.show(
              result.warnings.length > 0
                ? 'ساعات کاری ذخیره شد — چند نوبت نیاز به بررسی دارد.'
                : 'ساعات کاری ذخیره شد.',
              result.warnings.length > 0 ? 'info' : 'success',
            );
            void reloadProvider();
          }}
          onError={(message) => toast.show(message, 'error')}
        />
      )}

      <Card>
        <CardTitle
          action={
            <Button
              size="sm"
              variant="secondary"
              icon={<PlusIcon />}
              onClick={() => setAddingException(true)}
            >
              افزودن
            </Button>
          }
        >
          مرخصی و تعطیلی
        </CardTitle>

        {exceptions.loading && <Skeleton className="h-12 w-full" />}
        {exceptions.data?.length === 0 && (
          <p className="py-3 text-sm text-(--color-text-soft)">
            روز تعطیلی ثبت نشده است.
          </p>
        )}
        <ul className="flex flex-col gap-2">
          {exceptions.data?.map((exception) => (
            <ExceptionRow
              key={exception.id}
              exception={exception}
              onDeleted={() => {
                exceptions.refetch();
                toast.show('حذف شد.');
              }}
              onError={(message) => toast.show(message, 'error')}
            />
          ))}
        </ul>
      </Card>

      {addingException && (
        <ExceptionForm
          onClose={() => setAddingException(false)}
          onCreated={(created) => {
            setAddingException(false);
            setWarnings(created);
            exceptions.refetch();
            toast.show('ثبت شد.');
          }}
          onError={(message) => toast.show(message, 'error')}
        />
      )}
    </div>
  );
}

function ExceptionRow({
  exception,
  onDeleted,
  onError,
}: {
  exception: ScheduleException;
  onDeleted: () => void;
  onError: (message: string) => void;
}) {
  const [removing, setRemoving] = useState(false);

  async function remove() {
    setRemoving(true);
    try {
      await deleteException(exception.id);
      onDeleted();
    } catch (cause) {
      onError(describeError(cause));
      setRemoving(false);
    }
  }

  const partial = exception.type === 'custom_block';

  return (
    <li className="flex items-center gap-3 rounded-(--radius-md) bg-(--color-surface-sunken) px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{jalaliFullDate(exception.date)}</p>
        <p className="vg-num text-xs text-(--color-text-soft)">
          {partial && exception.startTime && exception.endTime
            ? `بسته از ${exception.startTime} تا ${exception.endTime}`
            : 'تعطیل تمام روز'}
          {exception.note ? ` · ${exception.note}` : ''}
        </p>
      </div>
      <button
        type="button"
        aria-label="حذف"
        disabled={removing}
        onClick={() => void remove()}
        className="grid size-8 shrink-0 place-items-center rounded-(--radius-sm) text-(--color-text-faint) transition-colors duration-(--duration-fast) hover:bg-(--color-danger-bg) hover:text-(--color-danger) disabled:opacity-50"
      >
        <TrashIcon />
      </button>
    </li>
  );
}

function ExceptionForm({
  onClose,
  onCreated,
  onError,
}: {
  onClose: () => void;
  onCreated: (warnings: ScheduleWarning[]) => void;
  onError: (message: string) => void;
}) {
  const [date, setDate] = useState(todayInTehran());
  const [type, setType] = useState<'day_off' | 'custom_block'>('day_off');
  const [startTime, setStartTime] = useState('12:00');
  const [endTime, setEndTime] = useState('16:00');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit() {
    setSaving(true);
    try {
      const result = await createException({
        date,
        type,
        note: note.trim() || undefined,
        ...(type === 'custom_block' ? { startTime, endTime } : {}),
      });
      onCreated(result.warnings);
    } catch (cause) {
      onError(describeError(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title="افزودن مرخصی"
      footer={
        <div className="flex gap-2">
          <Button block busy={saving} onClick={() => void submit()}>
            ثبت
          </Button>
          <Button block variant="secondary" onClick={onClose} disabled={saving}>
            انصراف
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Native date input: the value is Gregorian YYYY-MM-DD, which is
            exactly the API shape. The Jalali equivalent is shown beneath so
            the provider still reads a familiar date. */}
        <Input
          label="تاریخ"
          type="date"
          value={date}
          min={todayInTehran()}
          onChange={(event) => setDate(event.target.value)}
          hint={date ? jalaliFullDate(date) : undefined}
          dir="ltr"
          required
        />

        <Select
          label="نوع"
          value={type}
          onChange={(event) =>
            setType(event.target.value as 'day_off' | 'custom_block')
          }
          options={[
            { value: 'day_off', label: 'تعطیل تمام روز' },
            { value: 'custom_block', label: 'بستن بازه‌ای از روز' },
          ]}
        />

        {type === 'custom_block' && (
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="از ساعت"
              type="time"
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              dir="ltr"
            />
            <Input
              label="تا ساعت"
              type="time"
              value={endTime}
              onChange={(event) => setEndTime(event.target.value)}
              dir="ltr"
            />
          </div>
        )}

        <Input
          label="یادداشت"
          placeholder="سفر، مرخصی…"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={255}
          hint="اختیاری — فقط برای خودتان."
        />
      </div>
    </Sheet>
  );
}

function WeeklyHoursForm({
  initial,
  onSaved,
  onError,
}: {
  initial: WorkingHoursDay[];
  onSaved: (result: PutWorkingHoursResponse) => void;
  onError: (message: string) => void;
}) {
  const [draft, setDraft] = useState<WeekDraft>(() => fromApi(initial));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const hasErrors = weekHasErrors(draft);

  async function save() {
    setSaving(true);
    try {
      const result = await putWorkingHours(toPayload(draft));
      setDraft(fromApi(result.workingHours));
      setDirty(false);
      // The save always succeeds; bookings orphaned by the new schedule come
      // back as advisory warnings and must be surfaced, not swallowed.
      onSaved(result);
    } catch (cause) {
      onError(describeError(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <WeeklyHoursEditor
        draft={draft}
        onChange={(next) => {
          setDraft(next);
          setDirty(true);
        }}
      />

      {/* Sticky so the save button is never scrolled out of reach on a
          seven-day editor. */}
      <div className="vg-glass sticky bottom-20 z-10 flex items-center justify-between gap-3 rounded-(--radius-lg) px-4 py-3 lg:bottom-4">
        <span className="text-xs text-(--color-text-soft)">
          {hasErrors
            ? 'ابتدا تداخل بازه‌ها را برطرف کنید.'
            : dirty
              ? 'تغییرات ذخیره نشده است.'
              : 'همه تغییرات ذخیره شده است.'}
        </span>
        <Button
          busy={saving}
          disabled={hasErrors || !dirty}
          onClick={() => void save()}
        >
          ذخیره
        </Button>
      </div>
    </>
  );
}
