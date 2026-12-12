/** Sort choices for the list; value is "sortBy:order" (backend: sortBy + order). */
export const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'updatedAt:desc', label: 'Recently updated' },
  { value: 'updatedAt:asc', label: 'Least recently updated' },
  { value: 'dueDate:asc', label: 'Due date: soonest' },
  { value: 'dueDate:desc', label: 'Due date: latest' },
  { value: 'priority:desc', label: 'Priority: highest' },
  { value: 'priority:asc', label: 'Priority: lowest' },
];

export const DEFAULT_SORT = { sortBy: 'createdAt', order: 'desc' };

/** Columns whose header sorts the table, and the order used on the first click. */
export const SORTABLE_COLUMNS = { priority: 'desc', dueDate: 'asc', updatedAt: 'desc' };
