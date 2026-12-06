import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { LEGAL_DOC_KEYS } from '@ab/legal';
import { describe, expect, it } from 'vitest';
import { PATHS, UI } from './site';

const APP = join(__dirname, '..', 'app');

/** app/ altındaki sayfa dosyalarından gerçek adresleri çıkarır (route grupları atlanır). */
function routes(dir = APP, base = ''): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      const seg = name.startsWith('(') ? '' : `${name}/`;
      out.push(...routes(full, base + seg));
    } else if (name === 'page.tsx') {
      out.push(`/${base}`);
    }
  }
  return out;
}

describe('site adresleri', () => {
  it('her tanımlı adres için bir sayfa var', () => {
    const existing = new Set(routes());
    for (const locale of ['tr', 'en'] as const) {
      for (const path of Object.values(PATHS[locale])) {
        expect(existing, `${locale}: ${path}`).toContain(path);
      }
    }
  });

  it('mağazaların istediği sayfalar iki dilde de var', () => {
    for (const key of [...LEGAL_DOC_KEYS, 'support'] as const) {
      expect(PATHS.tr[key]).toBeTruthy();
      expect(PATHS.en[key]).toBeTruthy();
    }
  });

  it('destek SSS iki dilde aynı sayıda', () => {
    expect(UI.en.supportItems).toHaveLength(UI.tr.supportItems.length);
  });
});
