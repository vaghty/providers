import { describe, expect, it } from 'vitest';
import {
  completedSteps,
  firstIncompleteStep,
  isBookable,
  isPlaceholderDisplayName,
  isPlaceholderUsername,
  isStepComplete,
  missingRequiredSteps,
  nextStep,
  type OnboardingInput,
} from '@/features/onboarding/onboardingModel';
import type { Provider, Service, WorkingHoursDay } from '@/api/types';

const PHONE = '+989121234567';

function provider(patch: Partial<Provider> = {}): Provider {
  return {
    id: 'p1',
    username: `provider-989121234567`,
    phone: PHONE,
    phoneVerifiedAt: null,
    // What signup actually seeds — both columns are NOT NULL on the
    // server, so a provider who has chosen nothing still has values here.
    displayName: 'User 4567',
    category: 'other',
    bio: null,
    address: null,
    status: 'approved',
    subscriptionStatus: 'active',
    preferredLang: 'fa',
    profileComplete: false,
    photos: [],
    createdAt: '2026-07-18T00:00:00Z',
    ...patch,
  };
}

function service(patch: Partial<Service> = {}): Service {
  return {
    id: 's1',
    name: 'اصلاح مو',
    durationMin: 30,
    priceRial: 2_500_000,
    active: true,
    isFullPrice: true,
    ...patch,
  };
}

const OPEN_WEEK: WorkingHoursDay[] = [
  { dayOfWeek: 6, ranges: [{ id: 'r1', startTime: '09:00', endTime: '18:00' }] },
];

function input(patch: Partial<OnboardingInput> = {}): OnboardingInput {
  return {
    provider: provider(),
    services: [],
    workingHours: [],
    ...patch,
  };
}

describe('isPlaceholderUsername', () => {
  it('recognises the signup placeholder', () => {
    expect(isPlaceholderUsername('provider-989121234567', PHONE)).toBe(true);
  });

  it('does not treat a chosen name as a placeholder', () => {
    expect(isPlaceholderUsername('reza', PHONE)).toBe(false);
  });

  it('strips separators but keeps every digit, including a leading zero', () => {
    // The backend does a bare `replace(/\D/g, '')` — it does not normalise to
    // E.164 first, so whatever digits are stored are the digits used.
    expect(isPlaceholderUsername('provider-09121234567', '0912-123-4567')).toBe(
      true,
    );
    expect(isPlaceholderUsername('provider-9121234567', '0912-123-4567')).toBe(
      false,
    );
  });
});

describe('isStepComplete', () => {
  it('needs both a display name and a category for identity', () => {
    expect(
      isStepComplete('identity', input({ provider: provider({ displayName: 'رضا' }) })),
    ).toBe(false);
    expect(
      isStepComplete(
        'identity',
        input({ provider: provider({ displayName: 'رضا', category: 'barber' }) }),
      ),
    ).toBe(true);
  });

  it('treats a whitespace-only display name as missing', () => {
    expect(
      isStepComplete(
        'identity',
        input({ provider: provider({ displayName: '   ', category: 'barber' }) }),
      ),
    ).toBe(false);
  });

  it('counts the username step done once the placeholder is replaced', () => {
    expect(isStepComplete('username', input())).toBe(false);
    expect(
      isStepComplete('username', input({ provider: provider({ username: 'reza' }) })),
    ).toBe(true);
  });

  it('requires at least one active service', () => {
    expect(
      isStepComplete('services', input({ services: [service({ active: false })] })),
    ).toBe(false);
    expect(isStepComplete('services', input({ services: [service()] }))).toBe(true);
  });

  it('requires at least one working-hours range', () => {
    expect(
      isStepComplete('hours', input({ workingHours: [{ dayOfWeek: 6, ranges: [] }] })),
    ).toBe(false);
    expect(isStepComplete('hours', input({ workingHours: OPEN_WEEK }))).toBe(true);
  });

  it('counts profile done from either a bio or an address', () => {
    expect(
      isStepComplete('profile', input({ provider: provider({ bio: 'سلام' }) })),
    ).toBe(true);
    expect(
      isStepComplete('profile', input({ provider: provider({ address: 'تهران' }) })),
    ).toBe(true);
    expect(isStepComplete('profile', input())).toBe(false);
  });
});

describe('firstIncompleteStep', () => {
  it('starts a brand-new provider at identity', () => {
    expect(firstIncompleteStep(input())).toBe('identity');
  });

  it('resumes at username once identity is saved', () => {
    expect(
      firstIncompleteStep(
        input({ provider: provider({ displayName: 'رضا', category: 'barber' }) }),
      ),
    ).toBe('username');
  });

  it('skips ahead past everything already stored', () => {
    expect(
      firstIncompleteStep(
        input({
          provider: provider({
            displayName: 'رضا',
            category: 'barber',
            username: 'reza',
          }),
          services: [service()],
        }),
      ),
    ).toBe('hours');
  });

  it('lands on profile when everything else is done', () => {
    expect(
      firstIncompleteStep(
        input({
          provider: provider({
            displayName: 'رضا',
            category: 'barber',
            username: 'reza',
          }),
          services: [service()],
          workingHours: OPEN_WEEK,
        }),
      ),
    ).toBe('profile');
  });
});

describe('bookability', () => {
  it('lists both missing requirements for a new provider', () => {
    expect(missingRequiredSteps(input())).toEqual(['services', 'hours']);
    expect(isBookable(input())).toBe(false);
  });

  it('does not count identity, username or profile as blocking', () => {
    // Matches the backend's profileComplete, which counts services and hours
    // and nothing else.
    const ready = input({ services: [service()], workingHours: OPEN_WEEK });
    expect(missingRequiredSteps(ready)).toEqual([]);
    expect(isBookable(ready)).toBe(true);
  });

  it('reports only what is actually still missing', () => {
    expect(missingRequiredSteps(input({ services: [service()] }))).toEqual([
      'hours',
    ]);
  });
});

describe('completedSteps', () => {
  it('reports nothing done for a fresh provider', () => {
    expect(completedSteps(input()).size).toBe(0);
  });

  it('reports each finished step', () => {
    const done = completedSteps(
      input({ provider: provider({ username: 'reza' }), services: [service()] }),
    );
    expect([...done].sort()).toEqual(['services', 'username']);
  });
});

describe('nextStep', () => {
  it('walks the wizard in order', () => {
    expect(nextStep('identity')).toBe('username');
    expect(nextStep('services')).toBe('hours');
  });

  it('returns null at the end', () => {
    expect(nextStep('profile')).toBeNull();
  });
});

/**
 * The identity step was silently skipped for every new provider: signup seeds
 * `displayName = "User ####"` and `category = 'other'`, and the old check
 * treated any non-empty value as "chosen". Providers went live as «User 4567».
 */
describe('identity step recognises the signup placeholders', () => {
  it('is incomplete for a provider straight out of signup', () => {
    expect(
      isStepComplete('identity', {
        provider: provider(),
        services: [],
        workingHours: [],
      }),
    ).toBe(false);
  });

  it('is still incomplete once only the name is chosen', () => {
    expect(
      isStepComplete('identity', {
        provider: provider({ displayName: 'آرایشگاه رضا' }),
        services: [],
        workingHours: [],
      }),
    ).toBe(false);
  });

  it('is still incomplete once only the category is chosen', () => {
    expect(
      isStepComplete('identity', {
        provider: provider({ category: 'barber' }),
        services: [],
        workingHours: [],
      }),
    ).toBe(false);
  });

  it('is complete once both are genuinely chosen', () => {
    expect(
      isStepComplete('identity', {
        provider: provider({ displayName: 'آرایشگاه رضا', category: 'barber' }),
        services: [],
        workingHours: [],
      }),
    ).toBe(true);
  });

  it('recognises the placeholder for any phone, not just the fixture', () => {
    expect(isPlaceholderDisplayName('User 9999', '+989120009999')).toBe(true);
    expect(isPlaceholderDisplayName('User 9999', '+989120001111')).toBe(false);
    expect(isPlaceholderDisplayName('سالن نُه', '+989120009999')).toBe(false);
  });
});
