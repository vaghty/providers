import { describe, expect, it } from 'vitest';
import { changedFields } from '@/features/profile/ProfileEditorCard';
import type { Provider } from '@/api/types';

function provider(overrides: Partial<Provider> = {}): Provider {
  return {
    id: 'p-1',
    username: 'sara',
    phone: '+989120000000',
    phoneVerifiedAt: null,
    displayName: 'آرایشگاه سارا',
    category: 'barber',
    bio: 'ده سال تجربه',
    address: 'تهران، ونک',
    status: 'approved',
    subscriptionStatus: 'active',
    preferredLang: 'fa',
    profileComplete: true,
    photos: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function draft(overrides: Partial<Parameters<typeof changedFields>[1]> = {}) {
  return {
    displayName: 'آرایشگاه سارا',
    category: 'barber' as const,
    bio: 'ده سال تجربه',
    address: 'تهران، ونک',
    ...overrides,
  };
}

describe('changedFields', () => {
  it('sends nothing when nothing was touched', () => {
    // The save button is disabled off this: an empty payload is not a PATCH
    // worth making, and one that rewrites unchanged fields can lose an edit
    // made on another device a second earlier.
    expect(changedFields(provider(), draft())).toEqual({});
  });

  it('sends only the field that changed', () => {
    expect(changedFields(provider(), draft({ displayName: 'سالن سارا' }))).toEqual(
      { displayName: 'سالن سارا' },
    );
  });

  it('clears an emptied field with null, not with an empty string', () => {
    // `undefined` would mean «leave it alone» and the deleted bio would come
    // back on the next load, which reads as the panel ignoring the provider.
    expect(changedFields(provider(), draft({ bio: '' }))).toEqual({ bio: null });
    expect(changedFields(provider(), draft({ address: '   ' }))).toEqual({
      address: null,
    });
  });

  it('treats whitespace-only edits as no change', () => {
    expect(changedFields(provider(), draft({ displayName: ' آرایشگاه سارا ' }))).toEqual(
      {},
    );
  });

  it('handles a provider whose optional fields are already null', () => {
    const blank = provider({ bio: null, address: null });

    expect(changedFields(blank, draft({ bio: '', address: '' }))).toEqual({});
    expect(changedFields(blank, draft({ bio: 'تازه', address: '' }))).toEqual({
      bio: 'تازه',
    });
  });

  it('sends a category change on its own', () => {
    expect(changedFields(provider(), draft({ category: 'makeup_artist' }))).toEqual({
      category: 'makeup_artist',
    });
  });
});
