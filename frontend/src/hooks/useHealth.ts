import { useQuery } from "@tanstack/react-query";

import { apiClient } from "../api/client";
import type { DependencyCheck, HealthResponse } from "../types/health";

export function useHealthCheck() {
  return useQuery({
    queryKey: ["health"],
    queryFn: async () => {
      const { data } = await apiClient.get<HealthResponse>("/health");
      return data;
    },
  });
}

export function useDatabaseCheck() {
  return useQuery({
    queryKey: ["health", "db"],
    queryFn: async () => {
      const { data } = await apiClient.get<DependencyCheck>("/health/db");
      return data;
    },
    retry: false,
  });
}

export function useOpenAICheck() {
  return useQuery({
    queryKey: ["health", "openai"],
    queryFn: async () => {
      const { data } = await apiClient.get<DependencyCheck>("/health/openai");
      return data;
    },
    retry: false,
  });
}
