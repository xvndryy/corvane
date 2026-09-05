/**
 * Centralized API client for Corvane application.
 * Uniformly handles authorization headers, 401 token expiration, and standard error handling.
 */

export interface ApiRequestOptions extends RequestInit {
  authToken?: string | null;
  adminKey?: string | null;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export async function apiClient<T = unknown>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { authToken, adminKey, headers: customHeaders, ...restOptions } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(customHeaders as Record<string, string>),
  };

  // Add auth token if available
  const token = authToken || localStorage.getItem('corvane_auth_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Add admin key if available
  const adminSecret = adminKey || sessionStorage.getItem('adminKey');
  if (adminSecret) {
    headers['X-Admin-Secret'] = adminSecret;
  }

  try {
    const response = await fetch(endpoint, {
      credentials: restOptions.credentials || 'include',
      ...restOptions,
      headers,
    });

    if (response.status === 401) {
      // Clear invalid token if 401 Unauthorized
      localStorage.removeItem('corvane_auth_token');
      // Dispatch custom event for app auth state to react
      window.dispatchEvent(new CustomEvent('corvane:unauthorized'));
    }

    if (!response.ok) {
      let errorData: unknown;
      try {
        errorData = await response.json();
      } catch {
        errorData = null;
      }

      const errorMessage =
        (errorData as { error?: string })?.error ||
        `HTTP Error ${response.status}: ${response.statusText}`;

      throw new ApiError(errorMessage, response.status, errorData);
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : 'Network error occurred';
    throw new ApiError(message, 0);
  }
}
