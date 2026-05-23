import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface Part {
  id: number;
  part_number: string;
  name: string;
  unit: string;
  sale_price: string;
  cost_price: string;
  min_quantity: string;
  is_active: boolean;
  low_stock: boolean;
  created_at: string;
}

export interface PartAnalog {
  id: number;
  part_id: number;
  analog_part_id: number;
  part_name: string | null;
  analog_part_name: string | null;
}

export interface StockByWarehouse {
  warehouse_id: number;
  warehouse_name: string;
  quantity: string;
  reserved_quantity: string;
  available_quantity: string;
}

export function useParts(q?: string) {
  return useQuery({
    queryKey: ["parts", q],
    queryFn: async () => (await apiClient.get<Part[]>("/parts", { params: q ? { q } : {} })).data,
  });
}

export function usePart(id: number) {
  return useQuery({
    queryKey: ["parts", id],
    queryFn: async () => (await apiClient.get<Part>(`/parts/${id}`)).data,
  });
}

export function usePartStock(id: number) {
  return useQuery({
    queryKey: ["parts", id, "stock"],
    queryFn: async () => (await apiClient.get<StockByWarehouse[]>(`/parts/${id}/stock`)).data,
  });
}

export function usePartAnalogs(id: number) {
  return useQuery({
    queryKey: ["parts", id, "analogs"],
    queryFn: async () => (await apiClient.get<PartAnalog[]>(`/parts/${id}/analogs`)).data,
  });
}

export function useCreatePart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<Part>) => (await apiClient.post<Part>("/parts", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["parts"] }),
  });
}

export function useUpdatePart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & Partial<Part>) =>
      (await apiClient.patch<Part>(`/parts/${id}`, data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["parts"] }),
  });
}

export function useAddAnalog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ partId, analogPartId }: { partId: number; analogPartId: number }) =>
      (await apiClient.post<PartAnalog>(`/parts/${partId}/analogs`, { analog_part_id: analogPartId })).data,
    onSuccess: (_d, { partId }) => qc.invalidateQueries({ queryKey: ["parts", partId, "analogs"] }),
  });
}

export function useRemoveAnalog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ partId, analogId }: { partId: number; analogId: number }) =>
      apiClient.delete(`/parts/${partId}/analogs/${analogId}`),
    onSuccess: (_d, { partId }) => qc.invalidateQueries({ queryKey: ["parts", partId, "analogs"] }),
  });
}
