import { z } from 'zod';
import { supabase } from '@/api/supabase';

export interface HealthStatusResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  subsystems: {
    api: string;
    database: string;
    quantitative_engine: string;
    ai_engine: string;
  };
  supabase: {
    configured: boolean;
    reachable: boolean;
    project_id: string | null;
    url: string | null;
  };
}

export class ApiClientError extends Error {
  status: number;
  code: string;
  retryable: boolean;
  details?: unknown;

  constructor(
    message: string,
    status: number,
    code = 'api_error',
    details?: unknown,
    retryable = false
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.retryable = retryable;
    this.details = details;
  }
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  if (supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Ignore session lookup errors; unauthenticated callers still hit public endpoints
    }
  }
  return headers;
}

const DEFAULT_TIMEOUT_MS = 30000;
const AI_REQUEST_TIMEOUT_MS = 120000;

function resolveTimeoutMs(path: string, explicitTimeoutMs?: number): number {
  if (typeof explicitTimeoutMs === 'number' && explicitTimeoutMs > 0) {
    return explicitTimeoutMs;
  }
  if (path.startsWith('/ai/') || path === '/reports/generate') {
    return AI_REQUEST_TIMEOUT_MS;
  }
  return DEFAULT_TIMEOUT_MS;
}

async function request<T>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {},
  schema?: z.ZodType<T>
): Promise<T> {
  const { timeoutMs: explicitTimeoutMs, ...fetchOptions } = options;
  const headers = await getAuthHeaders();
  const controller = new AbortController();
  const timeoutMs = resolveTimeoutMs(path, explicitTimeoutMs);
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...fetchOptions,
      signal: fetchOptions.signal ?? controller.signal,
      headers: {
        ...headers,
        ...(fetchOptions.headers as Record<string, string> | undefined),
      },
    });
  } catch (err) {
    window.clearTimeout(timer);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiClientError('Request timed out while contacting API.', 504, 'REQUEST_TIMEOUT', undefined, true);
    }
    throw new ApiClientError('Network error while contacting RiskVision API.', 503, 'NETWORK_ERROR', undefined, true);
  } finally {
    window.clearTimeout(timer);
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errObj = payload?.error;
    throw new ApiClientError(
      errObj?.message || payload?.detail || `API request failed (${response.status})`,
      response.status,
      errObj?.code || 'http_error',
      errObj?.details,
      Boolean(errObj?.retryable ?? response.status >= 500)
    );
  }

  if (schema) {
    return schema.parse(payload);
  }
  return payload as T;
}

export function apiGet<T>(path: string, schema?: z.ZodType<T>): Promise<T> {
  return request<T>(path, { method: 'GET' }, schema);
}

export function apiPost<T>(path: string, body: unknown, schema?: z.ZodType<T>): Promise<T> {
  return request<T>(path, { method: 'POST', body: JSON.stringify(body) }, schema);
}

export function apiPatch<T>(path: string, body: unknown, schema?: z.ZodType<T>): Promise<T> {
  return request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }, schema);
}

export function apiDelete<T>(path: string, schema?: z.ZodType<T>): Promise<T> {
  return request<T>(path, { method: 'DELETE' }, schema);
}

const healthSchema = z.object({
  status: z.string(),
  service: z.string(),
  version: z.string(),
  environment: z.string(),
  timestamp: z.string(),
  subsystems: z.object({
    api: z.string(),
    database: z.string(),
    quantitative_engine: z.string(),
    ai_engine: z.string(),
  }),
  supabase: z.object({
    configured: z.boolean(),
    reachable: z.boolean(),
    project_id: z.string().nullable(),
    url: z.string().nullable(),
  }),
});

export function fetchBackendHealth(): Promise<HealthStatusResponse> {
  return apiGet<HealthStatusResponse>('/health', healthSchema);
}
