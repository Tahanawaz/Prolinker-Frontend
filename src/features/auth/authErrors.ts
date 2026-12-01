import type { AuthContent } from '@/content';
import { ApiClientError } from '@/lib/api';

/** Turn an API failure into a friendly, translated message. Never shows raw server text. */
export function authErrorMessage(error: unknown, copy: AuthContent['errors']): string {
  if (!(error instanceof ApiClientError)) return copy.generic;
  switch (error.code) {
    case 'INVALID_CREDENTIALS':
      return copy.invalidCredentials;
    case 'EMAIL_NOT_CONFIRMED':
      return copy.emailNotConfirmed;
    case 'ACCOUNT_DISABLED':
      return copy.accountDisabled;
    case 'RATE_LIMITED':
      return copy.rateLimited;
    case 'NETWORK_ERROR':
      return copy.network;
    case 'CONFLICT':
      return /phone/i.test(error.message) ? copy.phoneExists : copy.emailExists;
    default:
      return error.status === 0 || error.status >= 500 ? copy.network : copy.generic;
  }
}
