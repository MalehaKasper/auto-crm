import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface CatalogInquiry {
  id: string;
  type: string;
  status: string;
  phone: string;
  name: string;
  message: string | null;
  offered_price: string | null;
  trade_vehicle_make: string | null;
  trade_vehicle_model: string | null;
  trade_vehicle_year: number | null;
  trade_vehicle_mileage: number | null;
  trade_vehicle_plate: string | null;
  listing_id: string | null;
  listing_make: string | null;
  listing_model: string | null;
  listing_year: number | null;
  created_at: string | null;
}

export function useCatalogInquiries(params?: { status?: string; type?: string; listing_id?: string; skip?: number; limit?: number }) {
  return useQuery({
    queryKey: ["catalog-inquiries", params],
    queryFn: async () => (await apiClient.get<CatalogInquiry[]>("/catalog-inquiries", { params })).data,
  });
}

export function useCatalogInquiry(id: string) {
  return useQuery({
    queryKey: ["catalog-inquiries", id],
    queryFn: async () => (await apiClient.get<CatalogInquiry>(`/catalog-inquiries/${id}`)).data,
    enabled: !!id,
  });
}

export function useUpdateInquiryStatus(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (status: string) =>
      (await apiClient.patch<CatalogInquiry>(`/catalog-inquiries/${id}`, { status })).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["catalog-inquiries"] });
      qc.invalidateQueries({ queryKey: ["catalog-inquiries", id] });
    },
  });
}
