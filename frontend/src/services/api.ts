const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:5000';

export interface ApiErrorShape {
  error: {
    code: string;
    message: string;
    details?: Array<{ path?: string; message?: string }>;
  };
  meta?: { requestId?: string };
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      (payload as ApiErrorShape | null)?.error?.message ||
      `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return (payload as { data: T }).data;
}
