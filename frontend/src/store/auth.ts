export function getAccessToken(): string | null {
  return localStorage.getItem("crm_access_token");
}

export function setAccessToken(token: string): void {
  localStorage.setItem("crm_access_token", token);
}

export function clearAccessToken(): void {
  localStorage.removeItem("crm_access_token");
}

export function isAuthenticated(): boolean {
  return !!getAccessToken();
}
