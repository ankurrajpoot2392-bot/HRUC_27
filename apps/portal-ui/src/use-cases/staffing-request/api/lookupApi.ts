import type { LookupData } from '../../../shared/types';
import { apiClient } from '../../../api/api-client';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export async function getLookups(entraDepartment?: string): Promise<LookupData> {
  const url = entraDepartment
    ? `/lookups?dept=${encodeURIComponent(entraDepartment)}`
    : '/lookups';
  const res = await apiClient.get<ApiResponse<LookupData>>(url);
  if (!res.success || !res.data) throw new Error(res.message ?? 'Failed to load lookup data.');
  return res.data;
}
