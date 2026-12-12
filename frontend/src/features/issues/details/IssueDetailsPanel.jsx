import { FileQuestion, Lock } from 'lucide-react';
import { Navigate } from 'react-router';
import { Button, EmptyState, ErrorState } from '../../../components/ui';
import { getErrorStatus } from '../../../utils/apiError';
import { paths } from '../../../utils/paths';
import { IssueDetailsSkeleton } from './IssueDetailsSkeleton';
import { IssueFieldsPanel } from './IssueFieldsPanel';
import { IssueMainContent } from './IssueMainContent';
import { IssueTabs } from './IssueTabs';
import { useIssue } from './useIssueDetails';

/**
 * Body of the issue drawer. Phones/tablets: one column (title, fields, description,
 * comments/activity). From lg: main column + fields sidebar.
 */
export function IssueDetailsPanel({ projectId, issueId, from, onClose }) {
  const { data: issue, isPending, isError, error, refetch } = useIssue(issueId);

  if (isPending) {
    return <IssueDetailsSkeleton />;
  }

  if (isError) {
    const status = getErrorStatus(error);
    if (status === 404 || status === 400) {
      return (
        <EmptyState
          icon={FileQuestion}
          title="This issue does not exist or was deleted"
          description="Check the link, or go back to the project."
          action={<Button onClick={onClose}>Close</Button>}
          className="m-4 sm:m-6"
        />
      );
    }
    if (status === 403) {
      return (
        <EmptyState
          icon={Lock}
          title="You are not a member of this project"
          description="Ask an admin to add you to the project to see this issue."
          action={<Button onClick={onClose}>Close</Button>}
          className="m-4 sm:m-6"
        />
      );
    }
    return (
      <ErrorState
        error={error}
        onRetry={refetch}
        title="Could not load this issue"
        className="m-4 sm:m-6"
      />
    );
  }

  // Opened under the wrong project (edited URL): show it under its own project.
  if (String(issue.project) !== String(projectId)) {
    return <Navigate replace to={paths.issue(issue.project, issue._id, from)} />;
  }

  return (
    <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_13rem] lg:gap-x-6">
      <div className="min-w-0">
        <IssueMainContent issue={issue} />
      </div>

      <aside
        aria-label="Issue fields"
        className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1"
      >
        <IssueFieldsPanel issue={issue} />
      </aside>

      <div className="min-w-0">
        <IssueTabs issueId={issueId} />
      </div>
    </div>
  );
}
