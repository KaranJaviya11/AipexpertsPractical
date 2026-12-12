import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

/** Builds [1, '…', 4, 5, 6, '…', 10] around the current page. */
const pageItems = (page, totalPages) => {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const items = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) {
      items.push(`gap-${p}`);
    }
    items.push(p);
  });
  return items;
};

/**
 * Page-based pagination. Phones get "Prev · Page x of y · Next"; wider screens
 * also get numbered pages.
 */
export function Pagination({ page, totalPages, total, onPageChange, disabled }) {
  if (!totalPages || totalPages <= 1) {
    return total !== undefined ? (
      <p className="text-sm text-slate-500">
        {total} {total === 1 ? 'result' : 'results'}
      </p>
    ) : null;
  }

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600"
    >
      {total !== undefined && <p>{total} results</p>}
      <div className="flex items-center gap-1">
        <Button
          variant="secondary"
          size="sm"
          icon={ChevronLeft}
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <span className="hidden sm:inline">Prev</span>
        </Button>
        <span className="px-2 sm:hidden">
          Page {page} of {totalPages}
        </span>
        <div className="hidden items-center gap-1 sm:flex">
          {pageItems(page, totalPages).map((item) =>
            typeof item === 'string' ? (
              <span key={item} className="px-1 text-slate-400">
                …
              </span>
            ) : (
              <Button
                key={item}
                size="sm"
                variant={item === page ? 'primary' : 'ghost'}
                aria-current={item === page ? 'page' : undefined}
                disabled={disabled}
                onClick={() => onPageChange(item)}
                className="min-w-8 px-2"
              >
                {item}
              </Button>
            ),
          )}
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
