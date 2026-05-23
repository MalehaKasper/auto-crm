import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface CatalogListing {
  id: string;
  type: string;
  make: string;
  model: string;
  year: number;
  year_max: number | null;
  mileage: number | null;
  mileage_max: number | null;
  price: string | null;
  bargain_enabled: boolean;
  description: string;
  photos: string[];
  status: string;
  vehicle_id: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface UploadUrlResponse {
  presigned_url: string;
  public_url: string;
  key: string;
}

export function useCatalogListings(params?: { type?: string; status?: string; skip?: number; limit?: number }) {
  return useQuery({
    queryKey: ["catalog-listings", params],
    queryFn: async () => (await apiClient.get<CatalogListing[]>("/catalog-listings", { params })).data,
  });
}

export function useCatalogListing(id: string) {
  return useQuery({
    queryKey: ["catalog-listings", id],
    queryFn: async () => (await apiClient.get<CatalogListing>(`/catalog-listings/${id}`)).data,
    enabled: !!id,
  });
}

export function useCreateListing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<CatalogListing>) =>
      (await apiClient.post<CatalogListing>("/catalog-listings", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["catalog-listings"] }),
  });
}

export function useUpdateListing(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<CatalogListing>) =>
      (await apiClient.patch<CatalogListing>(`/catalog-listings/${id}`, data)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["catalog-listings"] });
      qc.invalidateQueries({ queryKey: ["catalog-listings", id] });
    },
  });
}

export function useDeleteListing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => apiClient.delete(`/catalog-listings/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["catalog-listings"] }),
  });
}

export function useRequestUploadUrl(listingId: string) {
  return useMutation({
    mutationFn: async (data: { filename: string; content_type: string }) =>
      (await apiClient.post<UploadUrlResponse>(`/catalog-listings/${listingId}/upload-url`, data)).data,
  });
}

export function useRegisterPhoto(listingId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { key: string; public_url: string }) =>
      (await apiClient.post<CatalogListing>(`/catalog-listings/${listingId}/photos`, data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["catalog-listings", listingId] }),
  });
}

export function useDeletePhoto(listingId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (key: string) =>
      (await apiClient.delete<CatalogListing>(`/catalog-listings/${listingId}/photos`, { data: { key } })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["catalog-listings", listingId] }),
  });
}
