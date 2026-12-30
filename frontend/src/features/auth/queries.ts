import { queryOptions } from "@tanstack/react-query";

import { api } from "@/lib/api";

export const currentUserQuery = queryOptions({
  queryKey: ["current-user"],
  queryFn: ({ signal }) => api.getCurrentUser(signal),
  staleTime: Infinity,
});
