import clsx from 'clsx';

const base =
  'block w-full rounded-md border bg-white text-sm text-slate-900 placeholder:text-slate-400 ' +
  'focus:outline-2 focus:outline-offset-0 focus:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500';

const stateClass = (invalid) => (invalid ? 'border-red-400' : 'border-slate-300');

/*
 * React 19 passes `ref` as a normal prop, so these work with react-hook-form's register().
 * Pass `invalid` to show the error border and set aria-invalid.
 */

export function Input({ invalid, className, ...rest }) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={clsx(base, 'h-10 px-3', stateClass(invalid), className)}
      {...rest}
    />
  );
}

export function Textarea({ invalid, className, rows = 4, ...rest }) {
  return (
    <textarea
      rows={rows}
      aria-invalid={invalid || undefined}
      className={clsx(base, 'px-3 py-2', stateClass(invalid), className)}
      {...rest}
    />
  );
}

/**
 * @param {{ options: Array<{ value: string, label: string }>, placeholder?: string }} props
 */
export function Select({ invalid, className, options = [], placeholder, ...rest }) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={clsx(base, 'h-10 pr-8 pl-3', stateClass(invalid), className)}
      {...rest}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
