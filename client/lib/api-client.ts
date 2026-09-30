import { getSession } from "./session";

/**
 * Standardized API Error class for catching and handling NestJS backend errors.
 */
export class ApiError extends Error {
  status: number;
  data: any;

  constructor(status: number, message: string, data?: any) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean>;
  revalidate?: number;
  tags?: string[];
  requiresAuth?: boolean;
}

/**
 * Resolves the API Base URL based on whether execution is server-side or client-side.
 */
const getBaseUrl = (): string => {
  const isServer = typeof window === "undefined";
  if (isServer) {
    return process.env.API_URL || "http://localhost:8000/api/v1";
  }
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
};

/**
 * Global HTTP Fetch wrapper to handle request construction, auth headers, and response parsing.
 */
async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const baseUrl = getBaseUrl();
  // Strip duplicate slashes
  const sanitizedEndpoint = endpoint.replace(/^\//, "");
  const url = new URL(`${baseUrl}/${sanitizedEndpoint}`);

  // Query Params handling
  if (options.params) {
    Object.entries(options.params).forEach(([key, val]) => {
      url.searchParams.append(key, String(val));
    });
  }

  // Header management
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  // Attach session JWT to Server-Side Requests ONLY when needed.
  // Note: Mutations (POST, PUT, PATCH, DELETE) are never cached by Next.js / Edge CDN,
  // so reading cookies for mutations is completely safe and required for authenticated actions.
  // For GET requests, we only access cookies for protected endpoints to allow public ISR / Edge caching.
  const isServer = typeof window === "undefined";
  const method = (options.method || "GET").toUpperCase();
  const isMutation = method !== "GET";

  const needsAuth =
    options.requiresAuth ??
    (isMutation ||
      sanitizedEndpoint.startsWith("admin") ||
      sanitizedEndpoint.startsWith("auth/me") ||
      sanitizedEndpoint.startsWith("auth/profile") ||
      sanitizedEndpoint.startsWith("customer") ||
      sanitizedEndpoint.startsWith("orders"));

  if (isServer && needsAuth) {
    try {
      const { accessToken } = await getSession();
      if (accessToken && !headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${accessToken}`);
      }
    } catch {
      // Cookies/session API might not be available in static compilation context
    }
  }

  // Next.js caching integration
  const fetchOptions: RequestInit = {
    ...options,
    headers,
  };

  // Add Next.js-specific caching parameters if provided
  if (options.revalidate !== undefined || options.tags !== undefined) {
    fetchOptions.next = {
      ...(options.revalidate !== undefined ? { revalidate: options.revalidate } : {}),
      ...(options.tags !== undefined ? { tags: options.tags } : {}),
    };
  }

  const response = await fetch(url.toString(), fetchOptions);

  const text = await response.text();
  let responseData: any = null;

  try {
    responseData = JSON.parse(text);
  } catch {
    responseData = text;
  }

  if (!response.ok) {
    // NestJS sends errors as { message: string | string[], error: string, statusCode: number }
    const errorMessage = responseData?.message
      ? (Array.isArray(responseData.message) ? responseData.message[0] : responseData.message)
      : responseData || `Request failed with status ${response.status}`;

    throw new ApiError(response.status, errorMessage, responseData);
  }

  return responseData as T;
}

export const apiClient = {
  get: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: "GET" }),

  post: <T>(endpoint: string, body?: any, options?: RequestOptions) =>
    request<T>(endpoint, {
      ...options,
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  put: <T>(endpoint: string, body?: any, options?: RequestOptions) =>
    request<T>(endpoint, {
      ...options,
      method: "PUT",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  patch: <T>(endpoint: string, body?: any, options?: RequestOptions) =>
    request<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  delete: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: "DELETE" }),
};
