import { SectionErrorBoundary } from '../../components/errors/SectionErrorBoundary';
import { PageHeader } from '../../components/layout/PageHeader';
import { Badge, ErrorState } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { ISSUE_PRIORITIES, ISSUE_STATUSES, ROLES } from '../../utils/constants';
import { BreakdownBars, BreakdownSkeleton } from './components/BreakdownBars';
import { DashboardCard } from './components/DashboardCard';
import { DueTodayList, DueTodaySkeleton } from './components/DueTodayList';
import { StatCards, StatCardsSkeleton } from './components/StatCards';
import { useDashboardStats } from './hooks';

/** Bar colours that match the priority icon colours in ISSUE_PRIORITIES. */
const PRIORITY_BAR = {
  LOW: 'bg-slate-400',
  MEDIUM: 'bg-sky-500',
  HIGH: 'bg-orange-500',
  CRITICAL: 'bg-red-600',
};

const statusItems = (byStatus = {}) =>
  ISSUE_STATUSES.map((s) => ({
    value: s.value,
    label: s.label,
    count: byStatus[s.value] ?? 0,
    barClass: s.dot,
  }));

const priorityItems = (openByPriority = {}) =>
  [...ISSUE_PRIORITIES].reverse().map((p) => ({
    value: p.value,
    label: p.label,
    count: openByPriority[p.value] ?? 0,
    barClass: PRIORITY_BAR[p.value],
  }));

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: stats, isPending, isError, error, refetch } = useDashboardStats();

  const scope =
    user?.role === ROLES.ADMIN
      ? 'Across all projects.'
      : 'Across the projects you are a member of.';

  return (
    <>
      <PageHeader title="Dashboard" description={`Project and issue overview. ${scope}`} />

      {isError ? (
        <ErrorState error={error} onRetry={refetch} title="Could not load the dashboard" />
      ) : (
        <div className="space-y-4 sm:space-y-6">
          <SectionErrorBoundary title="Statistics failed to load">
            {isPending ? <StatCardsSkeleton /> : <StatCards stats={stats} />}
          </SectionErrorBoundary>

          <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
            <SectionErrorBoundary title="Issues by status failed to load">
              <DashboardCard title="Issues by status">
                {isPending ? (
                  <BreakdownSkeleton label="Loading issues by status" />
                ) : (
                  <BreakdownBars items={statusItems(stats.byStatus)} emptyText="No issues yet." />
                )}
              </DashboardCard>
            </SectionErrorBoundary>

            <SectionErrorBoundary title="Open issues by priority failed to load">
              <DashboardCard title="Open issues by priority">
                {isPending ? (
                  <BreakdownSkeleton label="Loading open issues by priority" />
                ) : (
                  <BreakdownBars
                    items={priorityItems(stats.openByPriority)}
                    emptyText="No open issues."
                  />
                )}
              </DashboardCard>
            </SectionErrorBoundary>
          </div>

          <SectionErrorBoundary title="Issues due today failed to load">
            <DashboardCard
              title="Due today"
              action={
                !isPending && (
                  <Badge className="bg-slate-100 text-slate-700">
                    {stats.dueToday?.total ?? 0}
                  </Badge>
                )
              }
            >
              {isPending ? <DueTodaySkeleton /> : <DueTodayList dueToday={stats.dueToday} />}
            </DashboardCard>
          </SectionErrorBoundary>
        </div>
      )}
    </>
  );
}
