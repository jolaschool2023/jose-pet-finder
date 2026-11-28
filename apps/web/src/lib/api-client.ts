import { AUTH_EXPIRED_EVENT, clearTokens, getTokens, setTokens, type TokenPair } from './tokens';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

interface ErrorPayload {
  statusCode?: number;
  message?: string | string[];
  error?: string;
}

export class ApiError extends Error {
  readonly statusCode: number;
  readonly details: string[];

  constructor(message: string, statusCode: number, details: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export type ApiFetchOptions = Omit<RequestInit, 'body' | 'headers'> & {
  body?: unknown;
  auth?: boolean;
  headers?: Record<string, string>;
};

function isFormData(value: unknown): value is FormData {
  return typeof FormData !== 'undefined' && value instanceof FormData;
}

async function readError(response: Response): Promise<ApiError> {
  let payload: ErrorPayload = {};
  try {
    payload = (await response.json()) as ErrorPayload;
  } catch {
    // El servidor no devolvió un cuerpo JSON; usamos el estado HTTP.
  }
  const details = Array.isArray(payload.message) ? payload.message : [];
  const message =
    details.join(', ') ||
    (typeof payload.message === 'string' ? payload.message : '') ||
    payload.error ||
    `Error ${response.status}: no se pudo completar la solicitud`;
  return new ApiError(message, payload.statusCode ?? response.status, details);
}

let refreshInFlight: Promise<TokenPair | null> | null = null;

/** Renueva el par de tokens una sola vez aunque fallen varias peticiones a la vez. */
export function refreshAccessToken(refreshToken: string): Promise<TokenPair | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!response.ok) {
          if (getTokens()?.refreshToken === refreshToken) clearTokens();
          return null;
        }
        const data = (await response.json()) as Partial<TokenPair>;
        if (!data.accessToken || !data.refreshToken) {
          if (getTokens()?.refreshToken === refreshToken) clearTokens();
          return null;
        }
        const tokens: TokenPair = {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        };
        setTokens(tokens);
        return tokens;
      } catch {
        if (getTokens()?.refreshToken === refreshToken) clearTokens();
        return null;
      }
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

/**
 * Cliente HTTP tipado. Añade el Bearer token, convierte errores a `ApiError`,
 * y en un 401 renueva la sesión una vez y repite la petición.
 */
export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { body, auth = true, headers: customHeaders, ...rest } = options;
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const tokens = auth ? getTokens() : null;

  const send = (accessToken?: string): Promise<Response> => {
    const headers: Record<string, string> = { Accept: 'application/json', ...customHeaders };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    let payload: BodyInit | undefined;
    if (body !== undefined && body !== null) {
      if (isFormData(body)) {
        payload = body;
      } else {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(body);
      }
    }

    return fetch(url, {
      ...rest,
      method: rest.method ?? 'GET',
      headers,
      body: payload,
    });
  };

  let response = await send(tokens?.accessToken);

  if (response.status === 401 && tokens?.refreshToken && !path.includes('/auth/refresh')) {
    const refreshed = await refreshAccessToken(tokens.refreshToken);
    if (refreshed) {
      response = await send(refreshed.accessToken);
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
  }

  if (!response.ok) throw await readError(response);
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

export function toQueryString(params: Record<string, unknown> = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}
