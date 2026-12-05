import { fetchBackendHealth, type HealthStatusResponse } from '@/api/client';
import { useQuery } from '@tanstack/react-query';

export function useBackendHealth() {
  return useQuery<HealthStatusResponse>({
    queryKey: ['backend-health'],
    queryFn: fetchBackendHealth,
    retry: 1,
    staleTime: 60_000,
  });
}
