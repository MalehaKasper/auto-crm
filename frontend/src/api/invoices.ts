import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface InvoiceItem {
  id: number;
  name: string;
  item_type: string;
  quantity: string;
  unit_price: string;
  discount_percent: string;
  total: string;
}

export interface Invoice {
  id: number;
  work_order_id: number;
  status: string;
  subtotal: string;
  discount_percent: string;
  vat_rate: string | null;
  vat_amount: string;
  total_amount: string;
  created_at: string;
  items: InvoiceItem[];
}

export function useInvoices(status?: string) {
  return useQuery({
    queryKey: ["invoices", status],
    queryFn: async () => {
      const params = status ? { status } : {};
      const res = await apiClient.get<Invoice[]>("/invoices", { params });
      return res.data;
    },
  });
}

export function useInvoice(id: number) {
  return useQuery({
    queryKey: ["invoices", id],
    queryFn: async () => {
      const res = await apiClient.get<Invoice>(`/invoices/${id}`);
      return res.data;
    },
  });
}

export function useUpdateInvoiceDiscount(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (discount_percent: number) => {
      const res = await apiClient.patch<Invoice>(`/invoices/${id}`, { discount_percent });
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices", id] }),
  });
}

export function useCancelInvoice(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<Invoice>(`/invoices/${id}/cancel`);
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices"] }),
  });
}

export function useAddPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { invoice_id: number; amount: number; method: string }) => {
      const res = await apiClient.post("/payments", data);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["work-orders"] });
    },
  });
}
