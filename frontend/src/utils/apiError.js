/**
 * Helpers for the backend error format:
 * { success: false, message, errors?: [{ location, field, message }] }
 */

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Cannot reach the server. Check that the backend is running.';
  }
  if (error?.code === 'ECONNABORTED') {
    return 'The server took too long to respond.';
  }
  return fallback;
};

export const getErrorStatus = (error) => error?.response?.status ?? null;

/** { fieldName: message } from a 400 validation response. */
export const getFieldErrors = (error) => {
  const list = error?.response?.data?.errors ?? [];
  return Object.fromEntries(list.filter((e) => e.field).map((e) => [e.field, e.message]));
};

/**
 * Puts backend validation messages on react-hook-form fields.
 * @returns {boolean} true when at least one field error was applied
 */
export const applyFieldErrors = (error, setError, fieldNames) => {
  const fieldErrors = getFieldErrors(error);
  let applied = false;
  for (const [field, message] of Object.entries(fieldErrors)) {
    if (!fieldNames || fieldNames.includes(field)) {
      setError(field, { type: 'server', message });
      applied = true;
    }
  }
  return applied;
};
