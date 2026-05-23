import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface ClientProfile {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  user_id: number | null;
  created_at: string;
}

export function useClients(q?: string) {
  return useQuery({
    queryKey: ["clients", q],
    queryFn: async () => {
      const res = await apiClient.get<ClientProfile[]>("/clients", { params: q ? { q } : {} });
      return res.data;
    },
  });
}

export function useClient(id: number) {
  return useQuery({
    queryKey: ["clients", id],
    queryFn: async () => {
      const res = await apiClient.get<ClientProfile>(`/clients/${id}`);
      return res.data;
    },
  });
}

export function useClientWorkOrders(id: number) {
  return useQuery({
    queryKey: ["clients", id, "work-orders"],
    queryFn: async () => {
      const res = await apiClient.get(`/clients/${id}/work-orders`);
      return res.data;
    },
  });
}

export function useCreateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name: string; phone?: string; email?: string; notes?: string }) => {
      const res = await apiClient.post<ClientProfile>("/clients", data);
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clients"] }),
  });
}

export function useUpdateClient(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<ClientProfile>) => {
      const res = await apiClient.patch<ClientProfile>(`/clients/${id}`, data);
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clients"] }),
  });
}
