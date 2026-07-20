import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

import { apiClient } from "../api/client";
import type { Token, User } from "../types/user";

export function useAuth() {
  const queryClient = useQueryClient();

  // Get current user query
  const {
    data: user,
    isLoading,
    isError,
    refetch,
  } = useQuery<User, AxiosError>({
    queryKey: ["user", "me"],
    queryFn: async () => {
      const token = localStorage.getItem("access_token");
      if (!token) {
        throw new Error("No access token found");
      }
      const { data } = await apiClient.get<User>("/users/me");
      return data;
    },
    retry: false,
    enabled: Boolean(localStorage.getItem("access_token")),
  });

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: async (credentials: Record<string, string>) => {
      const { data } = await apiClient.post<Token>("/auth/login", credentials);
      return data;
    },
    onSuccess: (data) => {
      localStorage.setItem("access_token", data.access_token);
      void queryClient.invalidateQueries({ queryKey: ["user", "me"] });
      void refetch();
    },
  });

  // Signup mutation
  const signupMutation = useMutation({
    mutationFn: async (credentials: Record<string, string>) => {
      const { data } = await apiClient.post<Token>("/auth/signup", credentials);
      return data;
    },
    onSuccess: (data) => {
      localStorage.setItem("access_token", data.access_token);
      void queryClient.invalidateQueries({ queryKey: ["user", "me"] });
      void refetch();
    },
  });

  // Logout method
  const logout = () => {
    localStorage.removeItem("access_token");
    queryClient.setQueryData(["user", "me"], null);
    queryClient.clear();
  };

  return {
    user,
    isLoading: isLoading && Boolean(localStorage.getItem("access_token")),
    isAuthenticated: Boolean(user && localStorage.getItem("access_token")),
    isError,
    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error,
    signup: signupMutation.mutateAsync,
    isSigningUp: signupMutation.isPending,
    signupError: signupMutation.error,
    logout,
  };
}
