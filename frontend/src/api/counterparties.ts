import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface Counterparty {
  id: number;
  name: string;
  type: string;
  edrpou: string | null;
  iban: string | null;
  bank_name: string | null;
  mfo: string | null;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  created_at: string;
}

export function useCounterparties(params?: { q?: string; type?: string }) {
  return useQuery({
    queryKey: ["counterparties", params],
    queryFn: async () => (await apiClient.get<Counterparty[]>("/counterparties", { params })).data,
  });
}

export function useCreateCounterparty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<Counterparty>) => (await apiClient.post<Counterparty>("/counterparties", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["counterparties"] }),
  });
}

export function useUpdateCounterparty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & Partial<Counterparty>) =>
      (await apiClient.patch<Counterparty>(`/counterparties/${id}`, data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["counterparties"] }),
  });
}

export function useDeactivateCounterparty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => apiClient.delete(`/counterparties/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["counterparties"] }),
  });
}
