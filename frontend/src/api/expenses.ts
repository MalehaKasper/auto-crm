import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface ExpenseCategory {
  id: number;
  name: string;
  created_at: string;
}

export interface Expense {
  id: number;
  amount: string;
  date: string;
  category_id: number;
  description: string | null;
  counterparty_id: number | null;
  employee_id: number | null;
  inventory_transaction_id: number | null;
  voided_at: string | null;
  created_by: number;
  created_at: string;
}

export interface ExpenseCreateResponse {
  expense: Expense;
  budget_exceeded: boolean | null;
  overage_amount: string | null;
}

export function useExpenseCategories() {
  return useQuery({
    queryKey: ["expense-categories"],
    queryFn: async () => (await apiClient.get<ExpenseCategory[]>("/expenses/categories")).data,
  });
}

export function useExpenses(params?: { category_id?: number; date_from?: string; date_to?: string; counterparty_id?: number }) {
  return useQuery({
    queryKey: ["expenses", params],
    queryFn: async () => (await apiClient.get<Expense[]>("/expenses", { params })).data,
  });
}

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { amount: number; date: string; category_id: number; description?: string; counterparty_id?: number; employee_id?: number }) =>
      (await apiClient.post<ExpenseCreateResponse>("/expenses", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useCreateExpenseCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name: string }) => (await apiClient.post<ExpenseCategory>("/expenses/categories", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expense-categories"] }),
  });
}

export function useUpdateExpenseCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: number; name: string }) =>
      (await apiClient.patch<ExpenseCategory>(`/expenses/categories/${id}`, { name })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expense-categories"] }),
  });
}
