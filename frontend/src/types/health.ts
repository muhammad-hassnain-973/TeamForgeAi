export interface HealthResponse {
  status: string;
  service: string;
}

export interface DependencyCheck {
  ok: boolean;
  message: string;
  details?: Record<string, string>;
}

export interface ErrorResponse {
  error: string;
  retryable: boolean;
}
