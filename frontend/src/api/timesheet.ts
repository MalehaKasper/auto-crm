import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface TimesheetEntry {
  id: number;
  employee_id: number;
  work_order_id: number | null;
  date: string;
  hours: string;
  original_hours: string | null;
  status: string;
  approved_by: number | null;
  approved_at: string | null;
  created_at: string;
}

export function useTimesheetEntries(params?: { employee_id?: number; date_from?: string; date_to?: string; status?: string }) {
  return useQuery({
    queryKey: ["timesheet", params],
    queryFn: async () => (await apiClient.get<TimesheetEntry[]>("/timesheet", { params })).data,
  });
}

export function useCreateTimesheetEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { employee_id: number; date: string; hours: number; work_order_id?: number }) =>
      (await apiClient.post<TimesheetEntry>("/timesheet", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["timesheet"] }),
  });
}

export function useUpdateTimesheetEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number; hours?: number; work_order_id?: number }) =>
      (await apiClient.patch<TimesheetEntry>(`/timesheet/${id}`, data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["timesheet"] }),
  });
}

export function useDeleteTimesheetEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => apiClient.delete(`/timesheet/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["timesheet"] }),
  });
}

export function useApproveTimesheetEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, hours }: { id: number; hours?: number }) =>
      (await apiClient.post<TimesheetEntry>(`/timesheet/${id}/approve`, hours !== undefined ? { hours } : {})).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["timesheet"] }),
  });
}

export function useBulkApproveTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (entry_ids: number[]) =>
      (await apiClient.post<TimesheetEntry[]>("/timesheet/bulk-approve", { entry_ids })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["timesheet"] }),
  });
}
