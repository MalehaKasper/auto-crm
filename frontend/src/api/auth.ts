import { useMutation, useQuery } from "@tanstack/react-query";
import apiClient from "./client";
import { setAccessToken, clearAccessToken } from "../store/auth";

interface LoginRequest {
  login: string;
  password: string;
  key?: string;
}

interface TokenResponse {
  access_token: string;
  password_change_required: boolean;
}

export function useLogin() {
  return useMutation({
    mutationFn: async (data: LoginRequest) => {
      const res = await apiClient.post<TokenResponse>("/auth/login", data);
      setAccessToken(res.data.access_token);
      return res.data;
    },
  });
}

export function useLogout() {
  return useMutation({
    mutationFn: async () => {
      await apiClient.post("/auth/logout");
      clearAccessToken();
    },
  });
}

interface MeResponse {
  id: number;
  name: string;
  login: string;
  role_name: string | null;
  permissions: string[];
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => (await apiClient.get<MeResponse>("/auth/me")).data,
    staleTime: 60_000,
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (data: { current_password: string; new_password: string }) => {
      await apiClient.post("/auth/change-password", data);
    },
  });
}
