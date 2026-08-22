import { useState } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/States';
import { Skeleton } from '@/components/Skeleton';
import { StatusChip } from '@/components/StatusChip';
import { useToast } from '@/components/Toast';
import { PlusIcon, ScissorsIcon, TrashIcon, EditIcon } from '@/components/icons';
import { ServiceForm } from '@/features/services/ServiceForm';
import {
  createService,
  deactivateService,
  listServices,
  updateService,
} from '@/api/providers';
import { useFetch } from '@/lib/useFetch';
import { usePlatformConfig } from '@/lib/usePlatformConfig';
import { PaymentsDisabledNotice } from '@/components/PaymentsDisabledNotice';
import { describeError, strings } from '@/lib/strings';
import { formatDuration, formatToman } from '@/domain/money';
import { useSession } from '@/auth/session';
import type { CreateServicePayload, Service } from '@/api/types';
import { Button } from '@/ui';

export function ServicesPage() {
  const toast = useToast();
  const { reloadProvider } = useSession();
  const state = useFetch<Service[]>('providers/me/services', (signal) =>
    listServices(signal),
  );
  const { paymentsEnabled } = usePlatformConfig();
  const [editing, setEditing] = useState<Service | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Service | null>(null);

  async function save(payload: CreateServicePayload) {
    setSaving(true);
    try {
      if (editing) {
        await updateService(editing.id, payload);
      } else {
        await createService(payload);
      }
      toast.show('خدمت ذخیره شد.');
      setEditing(null);
      setCreating(false);
      state.refetch();
      // A first service flips profileComplete — refresh the session or the
      // onboarding guard would keep redirecting.
      await reloadProvider();
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setSaving(true);
    try {
      await deactivateService(pendingDelete.id);
      toast.show('خدمت غیرفعال شد.');
      setPendingDelete(null);
      state.refetch();
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setSaving(false);
    }
  }

  const services = state.data ?? [];
  const active = services.filter((s) => s.active);
  const inactive = services.filter((s) => !s.active);

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1>خدمات</h1>
          <p className="mt-1 text-sm text-(--color-text-soft)">
            آنچه مشتری می‌تواند رزرو کند، با مدت و قیمت.
          </p>
        </div>
        <Button icon={<PlusIcon />} onClick={() => setCreating(true)}>
          افزودن
        </Button>
      </header>

      {!paymentsEnabled && services.some((s) => s.active && s.priceRial > 0) && (
        <PaymentsDisabledNotice />
      )}

      {state.loading && services.length === 0 && (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="vg-panel p-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="mt-2 h-4 w-24" />
            </div>
          ))}
        </div>
      )}

      {state.error && (
        <div className="vg-panel">
          <ErrorState
            title="خدمات بارگذاری نشد"
            description={state.error}
            onRetry={state.refetch}
          />
        </div>
      )}

      {!state.loading && !state.error && services.length === 0 && (
        <div className="vg-panel">
          <EmptyState
            icon={<ScissorsIcon />}
            title="هنوز خدمتی ثبت نشده"
            description="تا وقتی حداقل یک خدمت نداشته باشید، مشتری نمی‌تواند نوبت بگیرد."
            action={
              <Button icon={<PlusIcon />} onClick={() => setCreating(true)}>
                افزودن اولین خدمت
              </Button>
            }
          />
        </div>
      )}

      {active.length > 0 && (
        <ul className="flex flex-col gap-2">
          {active.map((service) => (
            <ServiceRow
              key={service.id}
              service={service}
              bookable={paymentsEnabled || service.priceRial === 0}
              onEdit={() => setEditing(service)}
              onDelete={() => setPendingDelete(service)}
            />
          ))}
        </ul>
      )}

      {inactive.length > 0 && (
        <section className="mt-2">
          <h2 className="vg-card__eyebrow">غیرفعال</h2>
          <ul className="flex flex-col gap-2">
            {inactive.map((service) => (
              <ServiceRow
                key={service.id}
                service={service}
                onEdit={() => setEditing(service)}
              />
            ))}
          </ul>
          <p className="mt-2 text-xs text-(--color-text-soft)">
            خدمات غیرفعال از پروفایل عمومی حذف شده‌اند اما در سوابق نوبت‌های
            گذشته باقی می‌مانند.
          </p>
        </section>
      )}

      {(creating || editing) && (
        <ServiceForm
          // Remount per service so the form resets without prop-syncing.
          key={editing?.id ?? 'new'}
          open
          service={editing}
          saving={saving}
          onSubmit={(payload) => void save(payload)}
          onClose={() => {
            setEditing(null);
            setCreating(false);
          }}
        />
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="غیرفعال کردن خدمت"
        description={
          <>
            «{pendingDelete?.name}» از پروفایل عمومی شما حذف می‌شود و مشتری‌های
            جدید نمی‌توانند آن را رزرو کنند. نوبت‌های ثبت‌شده و سوابق مالی
            دست‌نخورده باقی می‌مانند.
          </>
        }
        confirmLabel="غیرفعال کن"
        destructive
        busy={saving}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

function ServiceRow({
  service,
  bookable = true,
  onEdit,
  onDelete,
}: {
  service: Service;
  /** False while online payment is off and this service costs money — the
   *  backend refuses the booking, so saying so here avoids a provider
   *  concluding their page is broken. */
  bookable?: boolean;
  onEdit: () => void;
  onDelete?: () => void;
}) {
  return (
    <li className="vg-panel flex items-center gap-3 p-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold">{service.name}</span>
          {service.priceRial === 0 && (
            <StatusChip tone="success" bare>
              {strings.payments.free}
            </StatusChip>
          )}
          {!bookable && (
            <StatusChip tone="held">{strings.payments.notBookable}</StatusChip>
          )}
          {service.priceRial > 0 && !service.isFullPrice && (
            <StatusChip tone="held" bare>
              بیعانه
            </StatusChip>
          )}
          {!service.active && <StatusChip tone="neutral">غیرفعال</StatusChip>}
        </div>
        <p className="vg-num mt-1 text-sm text-(--color-text-soft)">
          {formatDuration(service.durationMin)} ·{' '}
          {service.priceRial === 0
            ? strings.payments.free
            : formatToman(service.priceRial)}
        </p>
      </div>
      <Button
        size="sm"
        variant="ghost"
        icon={<EditIcon />}
        aria-label={`ویرایش ${service.name}`}
        onClick={onEdit}
      >
        ویرایش
      </Button>
      {onDelete && (
        <button
          type="button"
          aria-label={`غیرفعال کردن ${service.name}`}
          onClick={onDelete}
          className="grid size-8 shrink-0 place-items-center rounded-(--radius-sm) text-(--color-text-faint) transition-colors duration-(--duration-fast) hover:bg-(--color-danger-bg) hover:text-(--color-danger)"
        >
          <TrashIcon />
        </button>
      )}
    </li>
  );
}
