/** Page title + optional description and actions. Actions wrap under the title on phones. */
export function PageHeader({ title, description, actions, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        {typeof title === 'string' ? (
          <h1 className="truncate text-xl font-semibold text-slate-900 sm:text-2xl">{title}</h1>
        ) : (
          title
        )}
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
