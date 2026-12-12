import { useEffect, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { IconButton } from '../../../components/ui';
import { usePermissions } from '../../../hooks/usePermissions';
import { InlineTextEditor } from './InlineTextEditor';
import { DESCRIPTION_MAX, TITLE_MAX, descriptionSchema, titleSchema } from './issueSchemas';
import { useUpdateIssue } from './useIssueDetails';

/** Title and description, each editable inline for users who may edit the issue. */
export function IssueMainContent({ issue }) {
  const can = usePermissions();
  const canEdit = can.editIssue(issue);
  const updateIssue = useUpdateIssue(issue._id);
  const [editing, setEditing] = useState(null); // 'title' | 'description' | null
  const editButtons = useRef({});
  const returnFocusTo = useRef(null);

  // After saving or cancelling, put focus back on that field's Edit button.
  useEffect(() => {
    if (editing === null && returnFocusTo.current) {
      editButtons.current[returnFocusTo.current]?.focus();
      returnFocusTo.current = null;
    }
  }, [editing]);

  const finish = (field) => {
    returnFocusTo.current = field;
    setEditing(null);
  };

  const save = async (field, value) => {
    if (value === (issue[field] ?? '')) {
      finish(field);
      return;
    }
    await updateIssue.mutateAsync({ [field]: value });
    toast.success(field === 'title' ? 'Title updated' : 'Description updated');
    finish(field);
  };

  return (
    <div className="space-y-5">
      {editing === 'title' ? (
        <InlineTextEditor
          label="Title"
          field="title"
          initialValue={issue.title}
          schema={titleSchema}
          maxLength={TITLE_MAX}
          onSave={(value) => save('title', value)}
          onCancel={() => finish('title')}
        />
      ) : (
        <div className="group flex items-start gap-2">
          <h3 className="min-w-0 flex-1 text-lg font-semibold break-words text-slate-900 sm:text-xl">
            {issue.title}
          </h3>
          {canEdit && (
            <IconButton
              icon={Pencil}
              ref={(node) => {
                editButtons.current.title = node;
              }}
              label="Edit title"
              size="sm"
              onClick={() => setEditing('title')}
            />
          )}
        </div>
      )}

      <section aria-labelledby="issue-description-heading">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <h4 id="issue-description-heading" className="text-sm font-semibold text-slate-700">
            Description
          </h4>
          {canEdit && editing !== 'description' && (
            <IconButton
              icon={Pencil}
              ref={(node) => {
                editButtons.current.description = node;
              }}
              label="Edit description"
              size="sm"
              onClick={() => setEditing('description')}
            />
          )}
        </div>
        {editing === 'description' ? (
          <InlineTextEditor
            label="Description"
            field="description"
            initialValue={issue.description ?? ''}
            schema={descriptionSchema}
            maxLength={DESCRIPTION_MAX}
            multiline
            onSave={(value) => save('description', value)}
            onCancel={() => finish('description')}
          />
        ) : issue.description ? (
          <p className="text-sm leading-6 break-words whitespace-pre-wrap text-slate-700">
            {issue.description}
          </p>
        ) : canEdit ? (
          <button
            type="button"
            onClick={() => setEditing('description')}
            className="w-full rounded-md border border-dashed border-slate-300 px-3 py-4 text-left text-sm text-slate-500 hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            Add a description…
          </button>
        ) : (
          <p className="text-sm text-slate-500 italic">No description.</p>
        )}
      </section>
    </div>
  );
}
