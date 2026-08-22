import type { Provider, Service, WorkingHoursDay } from '@/api/types';

/**
 * What onboarding still needs, derived from what the server already has.
 *
 * Pure and React-free so the resume rules can be tested directly. The wizard
 * never asks for something already stored — it reads the provider's own
 * profile and jumps to the first genuinely missing piece.
 */

export type StepId = 'identity' | 'username' | 'services' | 'hours' | 'profile';

export const STEP_ORDER: StepId[] = [
  'identity',
  'username',
  'services',
  'hours',
  'profile',
];

export const STEP_LABEL: Record<StepId, string> = {
  identity: 'شما',
  username: 'نشانی',
  services: 'خدمات',
  hours: 'ساعات',
  profile: 'تکمیل',
};

/** Steps without which a provider is not bookable. `profile` is presentation
 *  only and is never required — matching the backend's `profileComplete`,
 *  which counts services and working hours and nothing else. */
export const REQUIRED_STEPS: StepId[] = ['services', 'hours'];

/**
 * Signup seeds a placeholder username derived from the phone, because the
 * column is NOT NULL. Mirrors `derivePlaceholderUsername` on the backend —
 * duplicated rather than imported because the apps are separate repos, and
 * pinned by a test so drift is caught rather than discovered.
 */
export function isPlaceholderUsername(
  username: string,
  phone: string,
): boolean {
  return username === `provider-${phone.replace(/\D/g, '')}`;
}

/**
 * Signup also seeds a placeholder DISPLAY NAME — `User 1234`, the last four
 * digits of the phone — because that column is NOT NULL too.
 *
 * ── THE BUG THIS FIXES ────────────────────────────────────────────────────
 *
 * The identity step used to test `Boolean(provider.displayName?.trim())`,
 * which is written as though the server sends `null` for a name that has not
 * been chosen. It never does: the column cannot hold null, so the placeholder
 * is always a non-empty string and the check was always true. Every
 * freshly-registered provider was therefore treated as having finished the
 * identity step, and the wizard skipped straight past "what is your salon
 * called" — leaving them live on the platform as «User 4567».
 *
 * The hand-written API types said `displayName: string | null`, which is what
 * hid it. Generating the types from the server's own document made it a
 * compile error.
 *
 * Mirrors `ProviderRepository.createVerified` on the backend — duplicated
 * rather than imported because the apps are separate repos, and pinned by a
 * test so drift is caught rather than discovered.
 */
export function isPlaceholderDisplayName(
  displayName: string,
  phone: string,
): boolean {
  return displayName === `User ${phone.slice(-4)}`;
}

export interface OnboardingInput {
  provider: Provider;
  services: Service[];
  workingHours: WorkingHoursDay[];
}

export function isStepComplete(step: StepId, input: OnboardingInput): boolean {
  const { provider, services, workingHours } = input;
  switch (step) {
    case 'identity':
      // `category` is NOT NULL with a default of 'other' on the server, so its
      // presence proves nothing either — 'other' is exactly what a provider
      // who has not chosen gets. Both fields have to be checked against what
      // signup seeds, not against emptiness.
      return (
        provider.displayName.trim().length > 0 &&
        !isPlaceholderDisplayName(provider.displayName, provider.phone) &&
        provider.category !== 'other'
      );
    case 'username':
      return !isPlaceholderUsername(provider.username, provider.phone);
    case 'services':
      return services.some((service) => service.active);
    case 'hours':
      return workingHours.some((day) => day.ranges.length > 0);
    case 'profile':
      // Optional by definition — "complete" only in the sense that nothing
      // is blocked on it.
      return Boolean(provider.bio?.trim() ?? provider.address?.trim());
  }
}

export function completedSteps(input: OnboardingInput): Set<StepId> {
  return new Set(STEP_ORDER.filter((step) => isStepComplete(step, input)));
}

/**
 * Where to drop the provider in. The first step they have not finished — so
 * returning after a skip resumes exactly where they left off rather than
 * replaying questions they already answered.
 */
export function firstIncompleteStep(input: OnboardingInput): StepId {
  return STEP_ORDER.find((step) => !isStepComplete(step, input)) ?? 'profile';
}

/** Required steps still outstanding — drives the "finish setup" banner. */
export function missingRequiredSteps(input: OnboardingInput): StepId[] {
  return REQUIRED_STEPS.filter((step) => !isStepComplete(step, input));
}

export function isBookable(input: OnboardingInput): boolean {
  return missingRequiredSteps(input).length === 0;
}

/** The next step after `step`, or null at the end of the wizard. */
export function nextStep(step: StepId): StepId | null {
  const index = STEP_ORDER.indexOf(step);
  return STEP_ORDER[index + 1] ?? null;
}
