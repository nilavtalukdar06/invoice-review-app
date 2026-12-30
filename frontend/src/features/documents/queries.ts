import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { queryClient } from "@/lib/query-client";
import type { DocumentReview } from "@/types/api";

const LINK_REFRESH_MS = 4 * 60 * 1000;

export const documentsQuery = queryOptions({
  queryKey: ["documents"],
  queryFn: ({ signal }) => api.listDocuments(signal),
});

export function useDocuments() {
  return useQuery(documentsQuery);
}

/** Links last five minutes, so they are renewed earlier and never reused from the cache. */
export function useDocumentLink(id: string) {
  return useQuery({
    queryKey: ["document-link", id],
    queryFn: ({ signal }) => api.getDocumentLink(id, signal),
    staleTime: LINK_REFRESH_MS,
    refetchInterval: LINK_REFRESH_MS,
    gcTime: 0,
  });
}

export function useDeleteDocument() {
  return useMutation({
    mutationFn: api.deleteDocument,
    onSuccess: (_, id) => {
      queryClient.setQueryData<DocumentReview[]>(
        documentsQuery.queryKey,
        (documents) => documents?.filter((document) => document.id !== id),
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: documentsQuery.queryKey });
    },
  });
}
