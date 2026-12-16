import { API_ORIGIN } from './config';

type Method = 'GET' | 'POST' | 'PUT';
type ExpiryHandler = (token: string) => void;

let handleExpiry: ExpiryHandler | undefined;

export function onSessionExpired(handler: ExpiryHandler) {
  handleExpiry = handler;
  return () => {
    if (handleExpiry === handler) handleExpiry = undefined;
  };
}

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

async function request<T>(
  method: Method,
  path: string,
  body?: unknown,
  token?: string,
  signal?: AbortSignal,
): Promise<T> {
  if (!API_ORIGIN) {
    throw new ApiError('Set the backend address in src/config.ts.');
  }
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  signal?.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, 25000);
  try {
    const response = await fetch(API_ORIGIN + path, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      if (
        response.status === 401 &&
        token &&
        /token/i.test(result?.message ?? '')
      ) {
        handleExpiry?.(token);
        throw new ApiError('Please sign in again.', 401);
      }
      throw new ApiError(
        response.status < 500 && typeof result?.message === 'string'
          ? result.message
          : 'AgriTech could not complete your request. Please try again.',
        response.status,
      );
    }
    if (!result || typeof result !== 'object') {
      throw new ApiError(
        'Unexpected response. Check the AgriTech server address.',
      );
    }
    return result as T;
  } catch (error) {
    if (error instanceof ApiError || signal?.aborted) throw error;
    throw new ApiError(
      controller.signal.aborted
        ? 'The request timed out. Please check your connection.'
        : __DEV__
        ? `Cannot reach ${API_ORIGIN}${path}. Check the server address and network connection.`
        : 'Cannot reach AgriTech. Check your connection and try again.',
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

export const api = {
  list: async <T>(path: string, token?: string, signal?: AbortSignal) => {
    const result = await request<T[]>('GET', path, undefined, token, signal);
    if (!Array.isArray(result)) {
      throw new ApiError(
        'Unable to load the list. Please refresh and try again.',
      );
    }
    return result;
  },
  post: <T>(path: string, body: unknown, token?: string) =>
    request<T>('POST', path, body, token),
  put: <T>(path: string, body: unknown, token?: string) =>
    request<T>('PUT', path, body, token),
};
