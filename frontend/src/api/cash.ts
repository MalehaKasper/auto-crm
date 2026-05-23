import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface CashSession {
  id: number;
  cashier_id: number;
  opening_balance: string;
  closing_balance: string | null;
  expected_balance: string | null;
  discrepancy: string | null;
  opened_at: string;
  closed_at: string | null;
}

export function useOpenSessions() {
  return useQuery({
    queryKey: ["cash-sessions", "open"],
    queryFn: async () => {
      const res = await apiClient.get<CashSession[]>("/cash-sessions", { params: { open_only: true } });
      return res.data;
    },
    refetchInterval: 30000,
  });
}

export function useOpenSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (opening_balance: number) => {
      const res = await apiClient.post<CashSession>("/cash-sessions", { opening_balance });
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cash-sessions"] }),
  });
}

export function useCloseSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ sessionId, closing_balance }: { sessionId: number; closing_balance: number }) => {
      const res = await apiClient.post<CashSession>(`/cash-sessions/${sessionId}/close`, { closing_balance });
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cash-sessions"] }),
  });
}

export function useAddCashTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ sessionId, amount, description }: { sessionId: number; amount: number; description?: string }) => {
      const res = await apiClient.post(`/cash-sessions/${sessionId}/transactions`, {
        transaction_type: "CASH_OUT",
        amount,
        description,
      });
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cash-sessions"] }),
  });
}
