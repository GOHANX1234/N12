import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { isTokenExpired } from "./token-utils";

type ForceLogoutHandler = (reason: string) => void;

class ForceLogoutManager {
  private callback: ForceLogoutHandler | null = null;
  private pendingReasons: string[] = [];
  private isActive = false;

  setCallback(callback: ForceLogoutHandler) {
    this.callback = callback;
    this.isActive = true;
    this.flushPending();
  }

  updateCallback(callback: ForceLogoutHandler) {
    this.callback = callback;
  }

  clearCallback() {
    this.callback = null;
    this.isActive = false;
    this.pendingReasons = [];
  }

  trigger(reason: string) {
    if (this.callback) {
      this.callback(reason);
    } else {
      this.pendingReasons.push(reason);
    }
  }

  private flushPending() {
    if (this.callback && this.pendingReasons.length > 0) {
      const reason = this.pendingReasons[0];
      this.pendingReasons = [];
      this.callback(reason);
    }
  }
}

const forceLogoutManager = new ForceLogoutManager();

export function setForceLogoutCallback(callback: ForceLogoutHandler) {
  forceLogoutManager.setCallback(callback);
}

export function updateForceLogoutCallback(callback: ForceLogoutHandler) {
  forceLogoutManager.updateCallback(callback);
}

export function clearForceLogoutCallback() {
  forceLogoutManager.clearCallback();
}

function triggerForceLogout(reason: string) {
  forceLogoutManager.trigger(reason);
}

function checkTokenBeforeRequest(): boolean {
  const adminStorage = localStorage.getItem("admin-auth-storage");
  const resellerStorage = localStorage.getItem("reseller-auth-storage");
  
  if (adminStorage) {
    try {
      const parsed = JSON.parse(adminStorage);
      if (parsed?.state?.token && isTokenExpired(parsed.state.token)) {
        triggerForceLogout("Your session has expired after 24 hours. Please login again.");
        return false;
      }
    } catch {}
  }
  
  if (resellerStorage) {
    try {
      const parsed = JSON.parse(resellerStorage);
      if (parsed?.state?.token && isTokenExpired(parsed.state.token)) {
        triggerForceLogout("Your session has expired after 24 hours. Please login again.");
        return false;
      }
    } catch {}
  }
  
  return true;
}

function getAuthToken(): string | null {
  // Try admin token first
  try {
    const adminStorage = localStorage.getItem("admin-auth-storage");
    if (adminStorage) {
      const parsed = JSON.parse(adminStorage);
      if (parsed?.state?.token) {
        return parsed.state.token;
      }
    }
  } catch {}

  // Try reseller token
  try {
    const resellerStorage = localStorage.getItem("reseller-auth-storage");
    if (resellerStorage) {
      const parsed = JSON.parse(resellerStorage);
      if (parsed?.state?.token) {
        return parsed.state.token;
      }
    }
  } catch {}

  return null;
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    let errorMessage = res.statusText;
    let forceLogout = false;
    
    try {
      const data = await res.json();
      errorMessage = data.error || data.message || errorMessage;
      forceLogout = data.forceLogout === true;
    } catch {
      const text = await res.text();
      if (text) errorMessage = text;
    }
    
    if (res.status === 401 || forceLogout) {
      triggerForceLogout(errorMessage || "Your session has expired. Please login again.");
    }
    
    throw new Error(errorMessage);
  }
}

export async function apiRequest<T = unknown>(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<T> {
  if (!checkTokenBeforeRequest()) {
    throw new Error("Session expired");
  }
  
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  
  if (data) {
    headers["Content-Type"] = "application/json";
  }
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res.json();
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    if (!checkTokenBeforeRequest()) {
      throw new Error("Session expired");
    }
    
    const token = getAuthToken();
    const headers: Record<string, string> = {};
    
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
      headers,
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      triggerForceLogout("Your session has expired. Please login again.");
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
      staleTime: 30000,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
