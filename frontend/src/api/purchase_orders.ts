import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface PurchaseOrderItem {
  id: number;
  part_id: number;
  warehouse_id: number;
  quantity: string;
  unit_cost: string;
}

export interface PurchaseOrderItemInput {
  part_id: number;
  warehouse_id: number;
  quantity: number;
  unit_cost: number;
}

export interface PurchaseOrder {
  id: number;
  counterparty_id: number;
  status: string;
  notes: string | null;
  created_by: number;
  created_at: string;
  items: PurchaseOrderItem[];
}

export function usePurchaseOrders(params?: { status?: string; counterparty_id?: number }) {
  return useQuery({
    queryKey: ["purchase-orders", params],
    queryFn: async () => (await apiClient.get<PurchaseOrder[]>("/purchase-orders", { params })).data,
  });
}

export function usePurchaseOrder(id: number) {
  return useQuery({
    queryKey: ["purchase-orders", id],
    queryFn: async () => (await apiClient.get<PurchaseOrder>(`/purchase-orders/${id}`)).data,
  });
}

export function useCreatePurchaseOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { counterparty_id: number; notes?: string; items: PurchaseOrderItemInput[] }) =>
      (await apiClient.post<PurchaseOrder>("/purchase-orders", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["purchase-orders"] }),
  });
}

export function useUpdatePurchaseOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number; notes?: string; items?: PurchaseOrderItemInput[] }) =>
      (await apiClient.patch<PurchaseOrder>(`/purchase-orders/${id}`, data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["purchase-orders"] }),
  });
}

export function useReceivePurchaseOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await apiClient.post<PurchaseOrder>(`/purchase-orders/${id}/receive`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"] });
      qc.invalidateQueries({ queryKey: ["inventory"] });
    },
  });
}

export function usePayPurchaseOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await apiClient.post<PurchaseOrder>(`/purchase-orders/${id}/pay`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["purchase-orders"] }),
  });
}

export function useDeletePurchaseOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => apiClient.delete(`/purchase-orders/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["purchase-orders"] }),
  });
}
