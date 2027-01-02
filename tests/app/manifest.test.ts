import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from '@/app/manifest';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPngDimensions(filePath: string): { width: number; height: number } {
  const bytes = readFileSync(filePath);
  expect(bytes.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
  };
}

describe('manifest PWA ringan', () => {
  it('memuat identitas, warna desain, dan mode standalone', () => {
    const data = manifest();
    expect(data.name).toBe('Louis, agen tindak lanjut rapat');
    expect(data.short_name).toBe('Louis');
    expect(data.lang).toBe('id');
    expect(data.start_url).toBe('/');
    expect(data.display).toBe('standalone');
    expect(data.theme_color).toBe('#0e3b2e');
    expect(data.background_color).toBe('#f2f3f0');
    expect(data.name).not.toContain('—');
    expect(data.description).not.toContain('—');
  });

  it('menyediakan ikon 192x192 dan 512x512 valid di public/', () => {
    const data = manifest();
    const icons = data.icons ?? [];
    expect(icons).toEqual([
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ]);

    expect(readPngDimensions(join(process.cwd(), 'public', 'icon-192.png'))).toEqual({
      width: 192,
      height: 192,
    });
    expect(readPngDimensions(join(process.cwd(), 'public', 'icon-512.png'))).toEqual({
      width: 512,
      height: 512,
    });
  });
});
