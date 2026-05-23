import { useQuery } from "@tanstack/react-query";
import apiClient from "./client";

interface DateRangeParams {
  date_from?: string;
  date_to?: string;
}

export interface RevenuePeriod {
  period_label: string;
  total_paid: string;
  cumulative: string;
}

export interface PLPeriod {
  period_label: string;
  revenue: string;
  expenses: string;
  net: string;
}

export interface ExpenseCategoryRow {
  category_name: string;
  total_amount: string;
}

export interface MechanicRow {
  employee_name: string;
  approved_hours: string;
  work_orders_count: number;
}

export interface PopularServiceRow {
  service_name: string;
  count: number;
}

export interface InventoryValueRow {
  part_name: string;
  warehouse_name: string;
  quantity: string;
  cost_price: string;
  total_value: string;
}

export function useRevenueReport(params: DateRangeParams & { group_by?: string }) {
  return useQuery({
    queryKey: ["reports", "revenue", params],
    queryFn: async () =>
      (await apiClient.get<{ periods: RevenuePeriod[] }>("/reports/revenue", { params })).data,
  });
}

export function usePLReport(params: DateRangeParams) {
  return useQuery({
    queryKey: ["reports", "pl", params],
    queryFn: async () =>
      (await apiClient.get<{ periods: PLPeriod[] }>("/reports/pl", { params })).data,
  });
}

export function useExpensesByCategoryReport(params: DateRangeParams) {
  return useQuery({
    queryKey: ["reports", "expenses-by-category", params],
    queryFn: async () =>
      (await apiClient.get<{ rows: ExpenseCategoryRow[] }>("/reports/expenses-by-category", { params })).data,
  });
}

export function useMechanicsReport(params: DateRangeParams) {
  return useQuery({
    queryKey: ["reports", "mechanics", params],
    queryFn: async () =>
      (await apiClient.get<{ rows: MechanicRow[] }>("/reports/mechanics", { params })).data,
  });
}

export function usePopularServicesReport(params: DateRangeParams) {
  return useQuery({
    queryKey: ["reports", "popular-services", params],
    queryFn: async () =>
      (await apiClient.get<{ rows: PopularServiceRow[] }>("/reports/popular-services", { params })).data,
  });
}

export function useInventoryValueReport() {
  return useQuery({
    queryKey: ["reports", "inventory-value"],
    queryFn: async () =>
      (await apiClient.get<{ rows: InventoryValueRow[]; grand_total: string }>("/reports/inventory-value")).data,
  });
}
