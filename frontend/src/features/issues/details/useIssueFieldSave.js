import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../../utils/apiError';
import { useUpdateIssue } from './useIssueDetails';

/**
 * Saves one field of the issue. While the request runs, `pendingValue` holds the new
 * value so the control shows it; if the request fails a toast is shown and the
 * control goes back to the saved value.
 *
 * @param {object} issue
 * @param {(value: any) => object} toPayload builds the PATCH body from the new value
 * @returns {{ pendingValue: any, saving: boolean, save: (value: any) => void }}
 */
export function useIssueFieldSave(issue, toPayload) {
  const updateIssue = useUpdateIssue(issue._id);
  const [pendingValue, setPendingValue] = useState(undefined);

  const save = (value) => {
    setPendingValue(value);
    updateIssue.mutate(toPayload(value), {
      onError: (error) => toast.error(getErrorMessage(error)),
      onSettled: () => setPendingValue(undefined),
    });
  };

  return { pendingValue, saving: updateIssue.isPending, save };
}
