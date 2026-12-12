/** Filter keys shared by the board and the list (the list adds status and sorting). */
export const BOARD_FILTER_KEYS = ['search', 'priority', 'type', 'assignee'];

/** Picks the non-empty filters, e.g. { priority: 'HIGH' }, for API params and cache keys. */
export const pickFilters = (filters, keys) =>
  Object.fromEntries(keys.filter((key) => filters[key]).map((key) => [key, filters[key]]));
