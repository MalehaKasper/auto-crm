import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "./client";

export interface CompanySettings {
  id: number;
  company_name: string;
  currency: string;
  vat_rate: string | null;
  vat_included_in_price: boolean;
}

export interface Role {
  id: number;
  name: string;
  permissions: string[];
  created_at: string;
}

export interface StaffUser {
  id: number;
  email: string;
  name: string;
  role_id: number;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
}

export interface Employee {
  id: number;
  name: string;
  position: string;
  rate_type: string;
  rate_amount: string;
  phone: string | null;
  notes: string | null;
  is_active: boolean;
}

export function useCompanySettings() {
  return useQuery({ queryKey: ["settings"], queryFn: async () => (await apiClient.get<CompanySettings>("/settings")).data });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<CompanySettings>) => (await apiClient.patch<CompanySettings>("/settings", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings"] }),
  });
}

export function useRoles() {
  return useQuery({ queryKey: ["roles"], queryFn: async () => (await apiClient.get<Role[]>("/roles")).data });
}

export function useCreateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name: string; permissions: string[] }) => (await apiClient.post<Role>("/roles", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["roles"] }),
  });
}

export function useUpdateRolePermissions(roleId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (permissions: string[]) => (await apiClient.put(`/roles/${roleId}/permissions`, { permissions })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["roles"] }),
  });
}

export function useDeleteRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (roleId: number) => { await apiClient.delete(`/roles/${roleId}`); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["roles"] }),
  });
}

export function useStaffUsers() {
  return useQuery({ queryKey: ["staff-users"], queryFn: async () => (await apiClient.get<StaffUser[]>("/staff-users")).data });
}

export function useCreateStaffUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { email: string; name: string; role_id: number; password: string }) =>
      (await apiClient.post<StaffUser>("/staff-users", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["staff-users"] }),
  });
}

export function useUpdateStaffUser(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<StaffUser>) => (await apiClient.patch<StaffUser>(`/staff-users/${id}`, data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["staff-users"] }),
  });
}

export function useEmployees(includeInactive = false) {
  return useQuery({
    queryKey: ["employees", includeInactive],
    queryFn: async () => (await apiClient.get<Employee[]>("/employees", { params: { include_inactive: includeInactive } })).data,
  });
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<Employee>) => (await apiClient.post<Employee>("/employees", data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useUpdateEmployee(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<Employee>) => (await apiClient.patch<Employee>(`/employees/${id}`, data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employees"] }),
  });
}
