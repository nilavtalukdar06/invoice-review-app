import { Navigate, Outlet, useLocation, useSearchParams } from "react-router";

import { getSafeNext, getToken, withNext } from "@/lib/session";

export function RequireAuth() {
  const { pathname, search } = useLocation();
  if (getToken() === null)
    return <Navigate to={withNext("/login", pathname + search)} replace />;
  return <Outlet />;
}

export function RequireGuest() {
  const [params] = useSearchParams();
  if (getToken() !== null)
    return <Navigate to={getSafeNext(params.get("next"))} replace />;
  return <Outlet />;
}
