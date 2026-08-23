import { query, request } from '@/api/http';
import type {
  AgendaResponse,
  CreateExceptionPayload,
  CreateExceptionResponse,
  CreateReservationResponse,
  CreateServicePayload,
  CreateWalkInPayload,
  MarkReadResponse,
  ListReservationsQuery,
  CalendarFeed,
  Paginated,
  PlatformConfig,
  Provider,
  ProviderNotification,
  ProviderPhoto,
  ProviderReservation,
  PutWorkingHoursPayload,
  PutWorkingHoursResponse,
  ReservationDetail,
  ReservationOutcome,
  ScheduleException,
  Service,
  UnreadCountResponse,
  UpdateProviderPayload,
  UpdateServicePayload,
  WorkingHoursDay,
} from '@/api/types';

/* ------------------------------ platform ----------------------------- */

/** Unauthenticated — the same endpoint the public booking page reads, so both
 *  surfaces agree on what is currently bookable. */
export function getPlatformConfig(signal?: AbortSignal): Promise<PlatformConfig> {
  return request<PlatformConfig>('/public/config', { signal });
}

/* ------------------------------ calendar ----------------------------- */

export function getCalendarFeed(signal?: AbortSignal): Promise<CalendarFeed> {
  return request<CalendarFeed>('/providers/me/calendar-feed', {
    auth: true,
    signal,
  });
}

/** Creates the feed, or rotates it. Rotating invalidates every device already
 *  subscribed to the previous URL — the UI confirms before calling. */
export function regenerateCalendarFeed(): Promise<CalendarFeed> {
  return request<CalendarFeed>('/providers/me/calendar-feed', {
    method: 'POST',
    auth: true,
  });
}

export function revokeCalendarFeed(): Promise<void> {
  return request<void>('/providers/me/calendar-feed', {
    method: 'DELETE',
    auth: true,
  });
}

/* ------------------------------ profile ------------------------------ */

export function getMe(signal?: AbortSignal): Promise<Provider> {
  return request<Provider>('/providers/me', { auth: true, signal });
}

export function updateMe(payload: UpdateProviderPayload): Promise<Provider> {
  return request<Provider>('/providers/me', {
    method: 'PATCH',
    auth: true,
    body: payload,
  });
}

/** Changeable as often as the provider likes. Renaming breaks every link
 *  already shared, so the UI confirms the consequence first — see
 *  providers/docs/roadmap.md §0.3. */
export function setUsername(username: string): Promise<Provider> {
  return request<Provider>('/providers/me/username', {
    method: 'POST',
    auth: true,
    body: { username },
  });
}

/** (B10) Pre-flight check so the picker can validate without burning the
 *  one irreversible POST. */
export function checkUsername(
  username: string,
  signal?: AbortSignal,
): Promise<{ available: boolean; reason?: string }> {
  return request(
    `/providers/me/username/available${query({ u: username })}`,
    { auth: true, signal },
  );
}

export function uploadPhoto(file: File): Promise<ProviderPhoto> {
  const formData = new FormData();
  formData.append('file', file);
  return request<ProviderPhoto>('/providers/me/photos', {
    method: 'POST',
    auth: true,
    formData,
  });
}

export function deletePhoto(photoId: string): Promise<void> {
  return request<void>(`/providers/me/photos/${photoId}`, {
    method: 'DELETE',
    auth: true,
  });
}

/** (B11) */
export function reorderPhotos(photoIds: string[]): Promise<ProviderPhoto[]> {
  return request<ProviderPhoto[]>('/providers/me/photos/order', {
    method: 'PATCH',
    auth: true,
    body: { photoIds },
  });
}

/* ------------------------------ services ----------------------------- */

export function listServices(signal?: AbortSignal): Promise<Service[]> {
  return request<Service[]>('/providers/me/services', { auth: true, signal });
}

export function createService(payload: CreateServicePayload): Promise<Service> {
  return request<Service>('/providers/me/services', {
    method: 'POST',
    auth: true,
    body: payload,
  });
}

export function updateService(
  id: string,
  payload: UpdateServicePayload,
): Promise<Service> {
  return request<Service>(`/providers/me/services/${id}`, {
    method: 'PATCH',
    auth: true,
    body: payload,
  });
}

/** Soft deactivate — the row survives so past reservations keep their
 *  snapshotted service names and prices. */
export function deactivateService(id: string): Promise<void> {
  return request<void>(`/providers/me/services/${id}`, {
    method: 'DELETE',
    auth: true,
  });
}

/* ------------------------------ schedule ----------------------------- */

export function getWorkingHours(
  signal?: AbortSignal,
): Promise<WorkingHoursDay[]> {
  return request<WorkingHoursDay[]>('/providers/me/working-hours', {
    auth: true,
    signal,
  });
}

/** Full bulk replace — the caller must send the complete week, not a delta.
 *  An empty `ranges` array is valid and means "closed every day". */
export function putWorkingHours(
  payload: PutWorkingHoursPayload,
): Promise<PutWorkingHoursResponse> {
  return request<PutWorkingHoursResponse>('/providers/me/working-hours', {
    method: 'PUT',
    auth: true,
    body: payload,
  });
}

export function listExceptions(
  signal?: AbortSignal,
): Promise<ScheduleException[]> {
  return request<ScheduleException[]>('/providers/me/exceptions', {
    auth: true,
    signal,
  });
}

export function createException(
  payload: CreateExceptionPayload,
): Promise<CreateExceptionResponse> {
  return request<CreateExceptionResponse>('/providers/me/exceptions', {
    method: 'POST',
    auth: true,
    body: payload,
  });
}

export function deleteException(id: string): Promise<void> {
  return request<void>(`/providers/me/exceptions/${id}`, {
    method: 'DELETE',
    auth: true,
  });
}

/* ---------------------------- reservations --------------------------- */

export function listReservations(
  params: ListReservationsQuery = {},
  signal?: AbortSignal,
): Promise<Paginated<ProviderReservation>> {
  return request<Paginated<ProviderReservation>>(
    `/providers/me/reservations${query({ ...params })}`,
    { auth: true, signal },
  );
}

/** (B6) Bounded range, unpaginated — the calendar cannot page through a month. */
export function getAgenda(
  from: string,
  to: string,
  signal?: AbortSignal,
): Promise<AgendaResponse> {
  return request<AgendaResponse>(
    `/providers/me/agenda${query({ from, to })}`,
    { auth: true, signal },
  );
}

export function getReservation(
  id: string,
  signal?: AbortSignal,
): Promise<ReservationDetail> {
  return request<ReservationDetail>(`/reservations/${id}`, {
    auth: true,
    signal,
  });
}

export function recordOutcome(
  id: string,
  outcome: ReservationOutcome,
): Promise<ReservationDetail> {
  return request<ReservationDetail>(`/reservations/${id}/outcome`, {
    method: 'PATCH',
    auth: true,
    body: { outcome },
  });
}

export function cancelReservation(id: string, reason?: string): Promise<void> {
  return request<void>(`/reservations/${id}/cancel`, {
    method: 'POST',
    auth: true,
    body: reason ? { reason } : undefined,
  });
}

/* --------------------------- notifications --------------------------- */

/**
 * (B8) The provider's own notification history, newest first.
 *
 * These are records of SMS the platform SENT, not an in-app inbox: `status`
 * is what the gateway did, and `readAt` is whether the provider has looked
 * at the row here. The two are independent and both matter — a `failed`
 * notification is the reason a provider says nobody told them about a
 * booking.
 */
export function listNotifications(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<Paginated<ProviderNotification>> {
  return request<Paginated<ProviderNotification>>(
    `/providers/me/notifications${query({ ...params })}`,
    { auth: true, signal },
  );
}

export function getUnreadNotificationCount(
  signal?: AbortSignal,
): Promise<UnreadCountResponse> {
  return request<UnreadCountResponse>(
    '/providers/me/notifications/unread-count',
    { auth: true, signal },
  );
}

/** Omit `ids` to mark everything read — the server's own contract. */
export function markNotificationsRead(
  ids?: string[],
): Promise<MarkReadResponse> {
  return request<MarkReadResponse>('/providers/me/notifications', {
    method: 'PATCH',
    auth: true,
    body: ids ? { ids } : {},
  });
}

/* ------------------------------ walk-ins ----------------------------- */

/**
 * (B9) Record a booking taken at the door.
 *
 * Created already confirmed — there is no checkout to wait for — and it
 * carries no deposit, no guarantee fee and no commission, because Vaghty did
 * not find this client. It still cannot overlap an existing booking, and the
 * phone is required: it is the only identity a client has here, and it is
 * what joins this visit to their history.
 */
export function createWalkIn(
  payload: CreateWalkInPayload,
): Promise<CreateReservationResponse> {
  return request<CreateReservationResponse>('/providers/me/reservations', {
    method: 'POST',
    auth: true,
    body: payload,
  });
}
