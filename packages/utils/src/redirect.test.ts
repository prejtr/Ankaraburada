import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from './redirect';

describe('safeRedirectPath', () => {
  it('aynı sitedeki yollara izin verir', () => {
    expect(safeRedirectPath('/places?q=kale#x')).toBe('/places?q=kale#x');
    expect(safeRedirectPath('/')).toBe('/');
  });
  it.each([
    'https://evil.com',
    '//evil.com',
    '/\\evil.com',
    '\\/evil.com',
    '/\\/evil.com',
    ' //evil.com',
    '/\tevil',
    'javascript:alert(1)',
    'evil.com',
    '',
  ])('başka siteye yönlendirmeyi reddeder: %j', (v) => {
    expect(safeRedirectPath(v)).toBe('/');
  });
  it('dize olmayan değerde varsayılanı döndürür', () => {
    expect(safeRedirectPath(null, '/onboarding')).toBe('/onboarding');
    expect(safeRedirectPath(['/a'])).toBe('/');
  });
});
