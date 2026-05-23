import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface Budget {
  id: number;
  category_id: number;
  amount: string;
  period_start: string;
  period_end: string;
  label: string | null;
  created_at: string;
}

export interface BudgetSummaryItem {
  category_id: number;
  category_name: string;
  budgeted: string | null;
  actual: string;
  remaining: string | null;
  over_budget: boolean;
}

export function useBudgetSummary(date_from: string, date_to: string) {
  return useQuery({
    queryKey: ["budget", "summary", date_from, date_to],
    queryFn: async () =>
      (await apiClient.get<BudgetSummaryItem[]>("/budget", { params: { date_from, date_to } })).data,
    enabled: !!date_from && !!date_to,
  });
}

export function useBudgetPeriods(category_id?: number) {
  return useQuery({
    queryKey: ["budget", "periods", category_id],
    queryFn: async () =>
      (await apiClient.get<Budget[]>("/budget/periods", { params: category_id ? { category_id } : {} })).data,
  });
}

export function useCreateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { category_id: number; amount: number; period_start: string; period_end: string; label?: string }) =>
      (await apiClient.post<Budget>("/budget", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["budget"] }),
  });
}

export function useUpdateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number; amount?: number; period_start?: string; period_end?: string; label?: string }) =>
      (await apiClient.patch<Budget>(`/budget/${id}`, data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["budget"] }),
  });
}

export function useDeleteBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => apiClient.delete(`/budget/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["budget"] }),
  });
}
