import { useQuery } from "@tanstack/react-query";
import apiClient from "./client";

export interface DashboardStats {
  work_orders: { active: number } | null;
  incoming_bookings: { pending: number } | null;
  invoices: { awaiting_payment: number } | null;
  cash: { session_open: boolean } | null;
  inventory: { low_stock_count: number } | null;
  catalog: { available: number } | null;
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => (await apiClient.get<DashboardStats>("/dashboard/stats")).data,
    staleTime: 30_000,
  });
}
