import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { feedback } from '../lib/feedback';

interface ActionOptions<TVars, TResult> {
  /** Query prefixes to refetch once the action succeeds. */
  invalidate?: readonly QueryKey[];
  /** Toast text, or a builder when it depends on the input or the server result. */
  success?: string | ((result: TResult, vars: TVars) => string);
}

/**
 * Mutation + cache invalidation + success toast in one place.
 * Error toasts are handled globally by the QueryClient.
 */
export function useAction<TVars, TResult>(
  fn: (vars: TVars) => Promise<TResult>,
  options: ActionOptions<TVars, TResult> = {},
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: fn,
    onSuccess: async (result, vars) => {
      const { success, invalidate = [] } = options;
      if (success) feedback.success(typeof success === 'function' ? success(result, vars) : success);
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    },
  });
}
