/**
 * In-memory access token. Deliberately NOT localStorage/sessionStorage:
 * tokens must not persist across tabs or survive XSS longer than the session.
 * With cookie-based auth this stays null and the header is simply omitted.
 */
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null | undefined): void {
  accessToken = token ?? null;
}
