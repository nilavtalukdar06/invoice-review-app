import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { documentsQuery } from "@/features/documents/queries";
import { api, ApiError } from "@/lib/api";
import { queryClient } from "@/lib/query-client";
import type { DocumentReview } from "@/types/api";

interface ReviewActionOptions<Input> {
  action: (input: Input) => Promise<DocumentReview>;
  successMessage: string;
  onClose?: () => void;
}

export function useReviewAction<Input = void>({
  action,
  successMessage,
  onClose,
}: ReviewActionOptions<Input>) {
  const { mutate, isPending, error } = useMutation({
    mutationFn: action,
    onSuccess: async (updated) => {
      await queryClient.cancelQueries({ queryKey: documentsQuery.queryKey });
      queryClient.setQueryData<DocumentReview[]>(
        documentsQuery.queryKey,
        (documents) =>
          documents?.map((document) =>
            document.id === updated.id ? updated : document,
          ),
      );
      toast.success(successMessage);
      onClose?.();
    },
    onError: (error) => {
      if (!isOutdated(error)) return;
      toast.error(error.message);
      onClose?.();
      void queryClient.invalidateQueries({ queryKey: documentsQuery.queryKey });
    },
  });
  return { run: mutate, isPending, error: isOutdated(error) ? null : error };
}

function isOutdated(error: Error | null): error is ApiError {
  return (
    error instanceof ApiError && (error.status === 409 || error.status === 404)
  );
}

export function useCorrectionDraft(id: string) {
  return useQuery({
    queryKey: ["correction-draft", id],
    queryFn: ({ signal }) => api.getCorrectionDraft(id, signal),
    staleTime: Infinity,
    gcTime: 0,
  });
}
