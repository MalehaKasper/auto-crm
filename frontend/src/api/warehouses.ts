import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface Warehouse {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export function useWarehouses() {
  return useQuery({
    queryKey: ["warehouses"],
    queryFn: async () => (await apiClient.get<Warehouse[]>("/warehouses")).data,
  });
}

export function useCreateWarehouse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name: string; description?: string }) =>
      (await apiClient.post<Warehouse>("/warehouses", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["warehouses"] }),
  });
}

export function useUpdateWarehouse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number; name?: string; description?: string; is_active?: boolean }) =>
      (await apiClient.patch<Warehouse>(`/warehouses/${id}`, data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["warehouses"] }),
  });
}

export function useDeactivateWarehouse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => apiClient.delete(`/warehouses/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["warehouses"] }),
  });
}
