import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface ClientNote {
  id: number;
  client_profile_id: number;
  work_order_id: number | null;
  content: string;
  created_by: number | null;
  created_by_name: string | null;
  created_at: string | null;
  updated_by: number | null;
  updated_by_name: string | null;
  updated_at: string | null;
  deleted_at: string | null;
}

export interface NoteHistoryEntry {
  id: number;
  note_id: number;
  content: string;
  changed_by: number;
  changed_by_name: string | null;
  changed_at: string | null;
}

export function useClientNotes(clientId: number, includeDeleted = false) {
  return useQuery({
    queryKey: ["client-notes", clientId, includeDeleted],
    queryFn: async () =>
      (await apiClient.get<ClientNote[]>(`/clients/${clientId}/notes`, {
        params: includeDeleted ? { include_deleted: true } : undefined,
      })).data,
    enabled: !!clientId,
  });
}

export function useCreateNote(clientId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { content: string; work_order_id?: number }) =>
      (await apiClient.post<ClientNote>(`/clients/${clientId}/notes`, data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["client-notes", clientId] }),
  });
}

export function useUpdateNote(clientId: number, noteId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (content: string) =>
      (await apiClient.patch<ClientNote>(`/clients/${clientId}/notes/${noteId}`, { content })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["client-notes", clientId] }),
  });
}

export function useDeleteNote(clientId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (noteId: number) =>
      apiClient.delete(`/clients/${clientId}/notes/${noteId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["client-notes", clientId] }),
  });
}

export function useNoteHistory(clientId: number, noteId: number) {
  return useQuery({
    queryKey: ["client-notes", clientId, noteId, "history"],
    queryFn: async () =>
      (await apiClient.get<NoteHistoryEntry[]>(`/clients/${clientId}/notes/${noteId}/history`)).data,
    enabled: !!noteId,
  });
}
