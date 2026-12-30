import { queryOptions } from "@tanstack/react-query";

import { api } from "@/lib/api";

export const accountsQuery = queryOptions({
  queryKey: ["accounts"],
  queryFn: ({ signal }) => api.listAccounts(signal),
  staleTime: Infinity,
});
