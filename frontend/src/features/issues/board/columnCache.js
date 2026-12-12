/*
 * Pure helpers that edit one board column's useInfiniteQuery data
 * ({ pages: [{ status, total, data, hasMore, nextCursor }], pageParams }).
 * Columns are sorted newest first by (createdAt, _id), like the backend cursor.
 */

const isNewer = (a, b) => {
  const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  return diff !== 0 ? diff > 0 : String(a._id) > String(b._id);
};

const withTotal = (pages, delta) =>
  pages.map((page) => ({ ...page, total: Math.max(0, page.total + delta) }));

/** Removes the card (if loaded) and lowers the column total by one. */
export const removeCard = (data, issueId) => {
  if (!data) {
    return data;
  }
  const pages = data.pages.map((page) => ({
    ...page,
    data: page.data.filter((issue) => issue._id !== issueId),
  }));
  return { ...data, pages: withTotal(pages, -1) };
};

/**
 * Adds the card at its sorted place and raises the total by one. If it sorts after
 * the last loaded card while more pages exist, it is not added: scrolling loads it
 * later (the cursor is based on createdAt), so it never shows twice.
 */
export const insertCard = (data, issue) => {
  if (!data) {
    return data;
  }
  const lastPage = data.pages[data.pages.length - 1];
  let inserted = false;

  const pages = data.pages.map((page) => {
    if (inserted) {
      return page;
    }
    const index = page.data.findIndex((other) => isNewer(issue, other));
    if (index !== -1) {
      inserted = true;
      return { ...page, data: [...page.data.slice(0, index), issue, ...page.data.slice(index)] };
    }
    if (page === lastPage && !page.hasMore) {
      inserted = true;
      return { ...page, data: [...page.data, issue] };
    }
    return page;
  });

  return { ...data, pages: withTotal(pages, 1) };
};

/** Every loaded card of the column, in order. */
export const columnCards = (data) => data?.pages.flatMap((page) => page.data) ?? [];

/** Latest total reported for the column. */
export const columnTotal = (data) => data?.pages[data.pages.length - 1]?.total ?? 0;
