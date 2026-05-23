import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface IncomingBooking {
  id: string;
  service_type: string;
  status: string;
  scheduled_at: string | null;
  notes: string | null;
  created_at: string | null;
  phone: string | null;
  client_name: string | null;
  vehicle_plate: string | null;
  vehicle_make: string | null;
  vehicle_model: string | null;
  vehicle_year: number | null;
  vehicle_id: string | null;
  work_order_id: number | null;
}

export function useIncomingBookings(status?: string) {
  return useQuery({
    queryKey: ["incoming-bookings", status],
    queryFn: async () =>
      (await apiClient.get<IncomingBooking[]>("/incoming-bookings", { params: status ? { status } : undefined })).data,
  });
}

export function useConfirmBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await apiClient.patch(`/incoming-bookings/${id}/confirm`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["incoming-bookings"] }),
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes?: string }) =>
      (await apiClient.patch(`/incoming-bookings/${id}/cancel`, null, { params: notes ? { notes } : undefined })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["incoming-bookings"] }),
  });
}

export function useConvertToWorkOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await apiClient.post<{ work_order_id: number }>(`/incoming-bookings/${id}/convert`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["incoming-bookings"] });
      qc.invalidateQueries({ queryKey: ["work-orders"] });
    },
  });
}
