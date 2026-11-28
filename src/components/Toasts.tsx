import { useMemo } from 'react';
import { toast } from 'sonner';
import { ApiError } from '@/api/client';

export function errorMessage(err: unknown) {
  if (err instanceof ApiError) {
    if (err.status === 403) return 'You do not have access';
    return err.message || `Request failed (${err.status})`;
  }
  if (err instanceof TypeError) return 'Cannot reach the server. Check your connection.';
  return err instanceof Error ? err.message : String(err);
}

/** Success / error toasts. error() shows the API's error.message (403 → "You do not have access"). */
export function useToast() {
  return useMemo(
    () => ({
      success: (message: string) => toast.success(message),
      info: (message: string) => toast.info(message),
      error: (err: unknown) => {
        // 401 is handled by the API client (back to /login).
        if (err instanceof ApiError && err.status === 401) return;
        toast.error(errorMessage(err), { duration: 7000 });
      },
    }),
    [],
  );
}
