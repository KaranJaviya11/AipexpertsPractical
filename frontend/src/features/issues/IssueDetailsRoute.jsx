import { useLocation, useNavigate, useParams } from 'react-router';
import { Drawer } from '../../components/ui';
import { SectionErrorBoundary } from '../../components/errors/SectionErrorBoundary';
import { IssueDetailsPanel } from './details/IssueDetailsPanel';
import { IssueHeaderActions } from './details/IssueHeaderActions';
import { useIssue } from './details/useIssueDetails';

/**
 * Issue details in a drawer, rendered as a child route of the board or the list so
 * the page stays behind it. Closing goes back to the parent route; a refresh on the
 * issue URL reopens it.
 */
export default function IssueDetailsRoute() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { projectId, issueId } = useParams();
  const { data: issue } = useIssue(issueId);
  const close = () => navigate('../..', { relative: 'path' });
  const from = pathname.includes('/list/issues/') ? 'list' : 'board';

  return (
    <Drawer
      isOpen
      onClose={close}
      title={issue?.key ?? 'Issue'}
      headerActions={issue && <IssueHeaderActions issue={issue} onDeleted={close} />}
    >
      <SectionErrorBoundary title="Could not show this issue" resetKeys={[issueId]} className="m-4">
        <IssueDetailsPanel
          key={issueId}
          projectId={projectId}
          issueId={issueId}
          from={from}
          onClose={close}
        />
      </SectionErrorBoundary>
    </Drawer>
  );
}
