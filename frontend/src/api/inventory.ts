import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface InventoryItem {
  id: number;
  part_id: number;
  warehouse_id: number;
  quantity: string;
  reserved_quantity: string;
  available_quantity: string;
}

export interface InventoryTransaction {
  id: number;
  part_id: number;
  warehouse_id: number;
  type: string;
  quantity_delta: string;
  reference_id: number | null;
  created_by: number;
  created_at: string;
  notes: string | null;
}

export function useInventory(params?: { part_id?: number; warehouse_id?: number }) {
  return useQuery({
    queryKey: ["inventory", params],
    queryFn: async () => (await apiClient.get<InventoryItem[]>("/inventory", { params })).data,
  });
}

export function useLowStock() {
  return useQuery({
    queryKey: ["inventory", "low-stock"],
    queryFn: async () => (await apiClient.get<InventoryItem[]>("/inventory/low-stock")).data,
  });
}

export function useInventoryTransactions(params?: { part_id?: number; warehouse_id?: number; type?: string }) {
  return useQuery({
    queryKey: ["inventory", "transactions", params],
    queryFn: async () => (await apiClient.get<InventoryTransaction[]>("/inventory/transactions", { params })).data,
  });
}

export function useCreateAdjustment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { part_id: number; warehouse_id: number; quantity_delta: number; notes: string }) =>
      (await apiClient.post<InventoryTransaction>("/inventory/adjustments", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["inventory"] }),
  });
}

export function useCreateManualWriteOff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { part_id: number; warehouse_id: number; quantity: number; type: string; notes?: string }) =>
      (await apiClient.post<InventoryTransaction>("/inventory/write-offs", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["inventory"] }),
  });
}
