import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Button, Input, Select } from '../../../components/ui';
import { useProject } from '../../../hooks/queries/useProject';
import { ISSUE_PRIORITIES, ISSUE_TYPES } from '../../../utils/constants';

const SEARCH_DELAY_MS = 400;

function SearchInput({ value, onSearch }) {
  const [text, setText] = useState(value);
  const [urlValue, setUrlValue] = useState(value);
  const timerRef = useRef(null);

  // The URL changed from outside (e.g. back to the board without filters): show it.
  if (value !== urlValue) {
    setUrlValue(value);
    if (value !== text.trim()) {
      setText(value);
    }
  }

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleChange = (event) => {
    const next = event.target.value;
    setText(next);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onSearch(next.trim()), SEARCH_DELAY_MS);
  };

  return (
    <div className="relative w-full sm:w-64">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
        aria-hidden="true"
      />
      <Input
        type="search"
        value={text}
        onChange={handleChange}
        placeholder="Search key, title, description"
        aria-label="Search issues"
        className="pl-9"
        maxLength={100}
      />
    </div>
  );
}

/**
 * Search + priority/type/assignee filters (+ `children` for extra controls).
 * Values live in the URL; the parent passes useUrlFilters' filters/setFilter/resetFilters.
 */
export function IssueFilters({ projectId, filters, setFilter, resetFilters, children }) {
  const { data: project } = useProject(projectId);
  // Remounting the search box on "Clear filters" empties it and drops a pending search.
  const [searchKey, setSearchKey] = useState(0);

  const assigneeOptions = [
    { value: 'unassigned', label: 'Unassigned' },
    ...(project?.members ?? []).map((member) => ({ value: member._id, label: member.name })),
  ];

  const hasFilters = Object.entries(filters).some(
    ([key, value]) => value && !['sortBy', 'order', 'page'].includes(key),
  );

  const clear = () => {
    setSearchKey((k) => k + 1);
    resetFilters();
  };

  const select = (key, label, options) => (
    <Select
      aria-label={label}
      value={filters[key] ?? ''}
      onChange={(event) => setFilter(key, event.target.value)}
      options={options}
      placeholder={label}
      className="w-full sm:w-auto sm:min-w-36"
    />
  );

  return (
    <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <SearchInput
        key={searchKey}
        value={filters.search ?? ''}
        onSearch={(value) => setFilter('search', value)}
      />
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {select('priority', 'All priorities', ISSUE_PRIORITIES)}
        {select('type', 'All types', ISSUE_TYPES)}
        {select('assignee', 'All assignees', assigneeOptions)}
        {children}
      </div>
      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          icon={X}
          onClick={clear}
          className="self-start sm:self-auto"
        >
          Clear filters
        </Button>
      )}
    </div>
  );
}
