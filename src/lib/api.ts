import {
  ERROR_CODES,
  type ApiFailure,
  type ApiResponse,
  type AuthSession,
  type LoginResult,
} from '@/types/api';
import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

import i18n from '@/i18n';

import { authSession } from './authSession';
import { env } from './env';

/** Normalised error thrown by every API call. */
export class ApiClientError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

const http = axios.create({
  baseURL: env.VITE_API_URL,
  timeout: 15_000,
  headers: { Accept: 'application/json' },
});

/** Separate instance for token refresh, so it never recurses into the interceptors below. */
const refreshHttp = axios.create({ baseURL: env.VITE_API_URL, timeout: 15_000 });

/** Endpoints where a 401 means "wrong credentials", not "token expired". */
const NO_REFRESH_PATHS = [
  '/auth/login',
  '/auth/logout',
  '/auth/register',
  '/auth/verify-email',
  '/auth/resend-code',
  '/auth/refresh',
  '/auth/forgot-password',
  '/auth/reset-password',
];

http.interceptors.request.use((config) => {
  const token = authSession.get()?.accessToken;
  if (token && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  config.headers.set('Accept-Language', i18n.language);
  return config;
});

// ---- Silent token refresh ---------------------------------------------------
const refreshes = new WeakMap<AuthSession, Promise<AuthSession | null>>();

/** Concurrent 401s for the same session share one refresh. */
function refreshSession(): Promise<AuthSession | null> {
  const session = authSession.get();
  if (!session?.refreshToken) return Promise.resolve(null);
  const pending = refreshes.get(session);
  if (pending) return pending;

  const refresh = refreshHttp
    .post<ApiResponse<LoginResult>>('/auth/refresh', { refreshToken: session.refreshToken })
    .then((response) => {
      if (authSession.get() !== session) return null;
      if (!response.data.success) throw new Error('refresh failed');
      authSession.set(response.data.data.session);
      return response.data.data.session;
    })
    .catch(() => {
      if (authSession.get() === session) authSession.clear();
      return null;
    })
    .finally(() => {
      refreshes.delete(session);
    });
  refreshes.set(session, refresh);
  return refresh;
}

const retried = new WeakSet<InternalAxiosRequestConfig>();

http.interceptors.response.use(undefined, async (error: unknown) => {
  if (!(error instanceof AxiosError) || error.response?.status !== 401 || !error.config) {
    throw error;
  }
  const config = error.config;
  const path = config.url ?? '';
  if (retried.has(config) || NO_REFRESH_PATHS.some((p) => path.startsWith(p))) throw error;

  // A wrong current password is not an expired session: don't refresh and resend.
  const body = error.response.data as Partial<ApiFailure> | undefined;
  if (body?.error?.code === 'INVALID_CREDENTIALS') throw error;

  const session = await refreshSession();
  if (!session || authSession.get() !== session) throw error;

  retried.add(config);
  config.headers.set('Authorization', `Bearer ${session.accessToken}`);
  return http.request(config);
});

// ---- Error normalisation ------------------------------------------------------
function isApiFailure(value: unknown): value is ApiFailure {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    value.success === false &&
    'error' in value
  );
}

function toApiClientError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) return error;
  if (error instanceof AxiosError) {
    const body: unknown = error.response?.data;
    if (isApiFailure(body)) {
      return new ApiClientError(
        body.error.message,
        error.response?.status ?? 0,
        body.error.code,
        body.error.details,
      );
    }
    if (!error.response) {
      return new ApiClientError('Network error, please check your connection', 0, 'NETWORK_ERROR');
    }
    return new ApiClientError(error.message, error.response.status, ERROR_CODES.INTERNAL_ERROR);
  }
  return new ApiClientError('Unexpected error', 0, ERROR_CODES.INTERNAL_ERROR);
}

async function request<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    const response = await http.request<ApiResponse<T>>(config);
    const body = response.data;
    if (!body.success) {
      throw new ApiClientError(
        body.error.message,
        response.status,
        body.error.code,
        body.error.details,
      );
    }
    return body.data;
  } catch (error) {
    throw toApiClientError(error);
  }
}

/** Typed API client: resolves with `data`, rejects with `ApiClientError`. */
export const api = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    request<T>({ ...config, method: 'GET', url }),
  post: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    request<T>({ ...config, method: 'POST', url, data }),
  put: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    request<T>({ ...config, method: 'PUT', url, data }),
  patch: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    request<T>({ ...config, method: 'PATCH', url, data }),
  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    request<T>({ ...config, method: 'DELETE', url }),
};
