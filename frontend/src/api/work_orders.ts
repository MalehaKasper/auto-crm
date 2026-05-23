import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface WorkOrderItem {
  id: number;
  item_type: string;
  name: string;
  quantity: string;
  unit_price: string;
  part_id: number | null;
  warehouse_id: number | null;
}

export interface WorkOrder {
  id: number;
  status: string;
  client_id: number | null;
  client_name_override: string | null;
  client_phone_override: string | null;
  vehicle_make: string | null;
  vehicle_model: string | null;
  vehicle_year: number | null;
  vehicle_plate: string | null;
  assigned_employee_id: number | null;
  notes: string | null;
  source_booking_id: string | null;
  started_at: string | null;
  created_at: string;
  items: WorkOrderItem[];
  invoice_id: number | null;
  warning?: string | null;
}

export function useWorkOrders(status?: string) {
  return useQuery({
    queryKey: ["work-orders", status],
    queryFn: async () => {
      const params = status ? { status } : {};
      const res = await apiClient.get<WorkOrder[]>("/work-orders", { params });
      return res.data;
    },
  });
}

export function useWorkOrder(id: number) {
  return useQuery({
    queryKey: ["work-orders", id],
    queryFn: async () => {
      const res = await apiClient.get<WorkOrder>(`/work-orders/${id}`);
      return res.data;
    },
  });
}

export function useCreateWorkOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<WorkOrder>) => {
      const res = await apiClient.post<WorkOrder>("/work-orders", data);
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["work-orders"] }),
  });
}

export function useUpdateWorkOrder(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<WorkOrder> & { status?: string }) => {
      const res = await apiClient.patch<WorkOrder>(`/work-orders/${id}`, data);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["work-orders"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
    },
  });
}

export function useAddWorkOrderItem(woId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { item_type: string; name: string; quantity: number; unit_price: number; part_id?: number | null; warehouse_id?: number | null }) => {
      const res = await apiClient.post(`/work-orders/${woId}/items`, data);
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["work-orders", woId] }),
  });
}

export function useDeleteWorkOrderItem(woId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (itemId: number) => {
      await apiClient.delete(`/work-orders/${woId}/items/${itemId}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["work-orders", woId] }),
  });
}
