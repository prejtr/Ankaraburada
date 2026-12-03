import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const { sniffType } = await import('./upload');

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)].slice(0, 16));

describe('sniffType', () => {
  it('dosya türünü içerikten tanır', () => {
    expect(sniffType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg');
    expect(sniffType(bytes(0x89, 0x50, 0x4e, 0x47))).toBe('image/png');
    expect(sniffType(new TextEncoder().encode('RIFF\0\0\0\0WEBPVP8 '))).toBe('image/webp');
    expect(sniffType(new TextEncoder().encode('%PDF-1.7\n'))).toBe('application/pdf');
  });
  it('uzantısı değiştirilmiş zararlı içeriği reddeder', () => {
    expect(sniffType(new TextEncoder().encode('<html><script>'))).toBeNull();
    expect(sniffType(new TextEncoder().encode('MZ\x90\0'))).toBeNull();
  });
});
