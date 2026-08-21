// Centralized token storage utilities
// Supports both localStorage (persist) and sessionStorage (session-only)

const KEYS = {
  ACCESS_TOKEN: 'minichat_access_token',
  REFRESH_TOKEN: 'minichat_refresh_token',
  USER: 'minichat_user',
  PERSIST_MODE: 'minichat_persist',
} as const;

/** Check if persistence mode is enabled (default: true for backward compat) */
function isPersistMode(): boolean {
  // If the flag exists in localStorage, user chose "stay logged in"
  // If flag doesn't exist but tokens are in localStorage (legacy), treat as persist
  if (localStorage.getItem(KEYS.PERSIST_MODE) === 'true') return true;
  if (localStorage.getItem(KEYS.PERSIST_MODE) === 'false') return false;
  // Legacy: if tokens exist in localStorage without the flag, assume persist
  if (localStorage.getItem(KEYS.ACCESS_TOKEN)) return true;
  return false;
}

function getActiveStorage(): Storage {
  return isPersistMode() ? localStorage : sessionStorage;
}

export function getAccessToken(): string | null {
  // Check sessionStorage first (current session), then localStorage (persistent)
  const sessionToken = sessionStorage.getItem(KEYS.ACCESS_TOKEN);
  if (sessionToken && sessionToken !== 'undefined' && sessionToken !== 'null') return sessionToken;
  const localToken = localStorage.getItem(KEYS.ACCESS_TOKEN);
  if (localToken && localToken !== 'undefined' && localToken !== 'null') return localToken;
  return null;
}

export function getRefreshToken(): string | null {
  const sessionToken = sessionStorage.getItem(KEYS.REFRESH_TOKEN);
  if (sessionToken && sessionToken !== 'undefined' && sessionToken !== 'null') return sessionToken;
  const localToken = localStorage.getItem(KEYS.REFRESH_TOKEN);
  if (localToken && localToken !== 'undefined' && localToken !== 'null') return localToken;
  return null;
}

export function getSavedUser(): any | null {
  try {
    const sessionUser = sessionStorage.getItem(KEYS.USER);
    if (sessionUser && sessionUser !== 'undefined' && sessionUser !== 'null') {
      return JSON.parse(sessionUser);
    }
    const localUser = localStorage.getItem(KEYS.USER);
    if (localUser && localUser !== 'undefined' && localUser !== 'null') {
      return JSON.parse(localUser);
    }
  } catch {
    // corrupt data, clear it
    clearAllTokens();
  }
  return null;
}

/**
 * Save authentication tokens and user data.
 * @param persist - If true, save to localStorage (survives browser close).
 *                  If false, save to sessionStorage (cleared on browser close).
 */
export function saveTokens(
  accessToken: string,
  refreshToken: string,
  user: any,
  persist: boolean
) {
  // Always clear both storages first to avoid stale data
  clearAllTokens();

  const storage = persist ? localStorage : sessionStorage;
  storage.setItem(KEYS.ACCESS_TOKEN, accessToken);
  storage.setItem(KEYS.REFRESH_TOKEN, refreshToken);
  storage.setItem(KEYS.USER, JSON.stringify(user));

  // Save the persist mode flag in localStorage so we know where to look on reload
  localStorage.setItem(KEYS.PERSIST_MODE, String(persist));
}

/** Update tokens after a refresh (use the same storage mode as the original login) */
export function updateTokensAfterRefresh(accessToken: string, refreshToken: string) {
  const storage = getActiveStorage();
  storage.setItem(KEYS.ACCESS_TOKEN, accessToken);
  storage.setItem(KEYS.REFRESH_TOKEN, refreshToken);
}

/** Update user data in the active storage */
export function updateSavedUser(user: any) {
  const storage = getActiveStorage();
  storage.setItem(KEYS.USER, JSON.stringify(user));
}

/** Clear all auth data from both storages */
export function clearAllTokens() {
  for (const key of [KEYS.ACCESS_TOKEN, KEYS.REFRESH_TOKEN, KEYS.USER]) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
  localStorage.removeItem(KEYS.PERSIST_MODE);
}
