import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../../api/dashboard.api';
import { queryKeys } from '../../api/queryKeys';

/** Dashboard numbers for the projects the user can see (all projects for ADMIN). */
export function useDashboardStats() {
  return useQuery({
    queryKey: queryKeys.dashboard(),
    queryFn: dashboardApi.stats,
  });
}
