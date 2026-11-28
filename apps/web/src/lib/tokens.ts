export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

const STORAGE_KEY = 'petfinder.tokens';

/** Se emite cada vez que cambian los tokens (también cuando se eliminan). */
export const TOKENS_EVENT = 'petfinder.tokens.changed';
/** Se emite cuando el refresh falló y la sesión debe considerarse cerrada. */
export const AUTH_EXPIRED_EVENT = 'petfinder.auth.expired';

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function getTokens(): TokenPair | null {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TokenPair>;
    if (!parsed.accessToken || !parsed.refreshToken) return null;
    return { accessToken: parsed.accessToken, refreshToken: parsed.refreshToken };
  } catch {
    return null;
  }
}

export function setTokens(tokens: TokenPair): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
  window.dispatchEvent(new Event(TOKENS_EVENT));
}

export function clearTokens(): void {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(TOKENS_EVENT));
}
