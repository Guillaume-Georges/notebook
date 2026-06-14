// Parent auth token (JWT) persistence. The parent app is a mobile/web client
// that holds a bearer token in localStorage and sends it on every tRPC call.

const TOKEN_KEY = 'liaison_parent_token';

export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string): void => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = (): void => localStorage.removeItem(TOKEN_KEY);
