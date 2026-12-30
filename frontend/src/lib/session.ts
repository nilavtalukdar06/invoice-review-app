const TOKEN_KEY = "invoice-review.access-token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function signOut() {
  localStorage.removeItem(TOKEN_KEY);
  window.location.assign("/login");
}

export function expireSession() {
  localStorage.removeItem(TOKEN_KEY);
  const { pathname, search } = window.location;
  window.location.assign(withNext("/login", pathname + search));
}

export function withNext(path: string, next: string): string {
  return next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
}

export function getSafeNext(next: string | null): string {
  if (!next?.startsWith("/")) return "/";
  const url = new URL(next, window.location.origin);
  return url.origin === window.location.origin
    ? url.pathname + url.search + url.hash
    : "/";
}

export function reloadOnSessionChange() {
  window.addEventListener("storage", ({ key, oldValue, newValue }) => {
    if ((key === TOKEN_KEY && oldValue !== newValue) || key === null)
      window.location.reload();
  });
}
