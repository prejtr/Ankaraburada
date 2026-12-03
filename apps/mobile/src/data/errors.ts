import type { MessageKey } from '@ab/i18n';
import { ConfigError } from '@/lib/query-client';

/** Hata nesnesini kullanıcıya gösterilecek mesaj anahtarına çevirir. */
export function errorMessageKey(error: unknown): MessageKey {
  if (error instanceof ConfigError) return 'errors.notConfigured';
  const message =
    error instanceof Error
      ? error.message
      : String((error as { message?: unknown })?.message ?? '');
  if (/network|fetch|timeout|offline/i.test(message)) return 'errors.network';
  return 'errors.generic';
}
