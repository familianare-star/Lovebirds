import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    let errorMessage = res.statusText;
    try {
      const text = await res.text();
      if (text) {
        const json = JSON.parse(text);
        errorMessage = json.error || json.message || text;
      }
    } catch {
      errorMessage = res.statusText;
    }
    throw new Error(errorMessage);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    // Build URL from query key
    // First element is the base path, remaining elements are either path params or query params
    let url = queryKey[0] as string;
    
    // If there are additional elements in the query key
    if (queryKey.length > 1) {
      // Check if the second element looks like an ID (for detail routes)
      const secondElement = queryKey[1];
      if (secondElement && typeof secondElement === 'string' && 
          (secondElement.length > 20 || /^[a-f0-9-]{36}$/i.test(secondElement))) {
        // This is likely a detail route, append as path segment
        url = `${url}/${secondElement}`;
      } else if (secondElement && typeof secondElement === 'object') {
        // Handle object-based query parameters (e.g., filters)
        const params = new URLSearchParams();
        Object.entries(secondElement).forEach(([key, value]) => {
          if (value !== null && value !== undefined) {
            params.append(key, String(value));
          }
        });
        const paramString = params.toString();
        if (paramString) {
          url = `${url}?${paramString}`;
        }
      } else {
        // These are query parameters
        const params = new URLSearchParams();
        for (let i = 1; i < queryKey.length; i++) {
          const key = i === 1 ? 'categoryId' : i === 2 ? 'search' : `param${i}`;
          const value = queryKey[i];
          if (value) {
            params.append(key, String(value));
          }
        }
        const paramString = params.toString();
        if (paramString) {
          url = `${url}?${paramString}`;
        }
      }
    }
    
    const res = await fetch(url, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes instead of Infinity
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
