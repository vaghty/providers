import { describe, expect, it } from 'vitest';
import { isActivePath, titleForPath } from '@/components/layout/nav';

describe('isActivePath', () => {
  it('matches an exact route', () => {
    expect(isActivePath('/calendar', '/calendar')).toBe(true);
  });

  it('matches a child route so a detail page keeps its section highlighted', () => {
    expect(isActivePath('/bookings', '/bookings/abc-123')).toBe(true);
  });

  it('does not treat home as a prefix of everything', () => {
    expect(isActivePath('/', '/calendar')).toBe(false);
  });

  it('matches home exactly', () => {
    expect(isActivePath('/', '/')).toBe(true);
  });

  it('does not match a route that merely shares a prefix string', () => {
    expect(isActivePath('/client', '/clients')).toBe(false);
  });
});

describe('titleForPath', () => {
  it('names the current section', () => {
    expect(titleForPath('/services')).toBe('خدمات');
  });

  it('names the section from a detail route', () => {
    expect(titleForPath('/clients/abc')).toBe('مشتری‌ها');
  });

  it('falls back to the panel name for an unknown route', () => {
    expect(titleForPath('/nowhere')).toBe('پنل وقتی');
  });
});
