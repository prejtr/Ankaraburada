import type { MessageKey } from '@ab/i18n';
import { errorMessageKey } from '@/data/errors';

/** Supabase Auth hata kodlarını kullanıcı mesajına çevirir. */
export function authErrorKey(error: unknown): MessageKey {
  const code = (error as { code?: string })?.code ?? '';
  const message = (error as { message?: string })?.message ?? '';
  switch (code) {
    case 'invalid_credentials':
      return 'auth.invalidCredentials';
    case 'user_already_exists':
    case 'email_exists':
      return 'auth.userExists';
    case 'weak_password':
      return 'auth.weakPassword';
    case 'email_not_confirmed':
      return 'auth.emailNotConfirmed';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'auth.rateLimited';
    case 'email_address_invalid':
    case 'validation_failed':
      return 'auth.invalidEmail';
  }
  if (/invalid login credentials/i.test(message)) return 'auth.invalidCredentials';
  if (/already registered/i.test(message)) return 'auth.userExists';
  return errorMessageKey(error);
}
