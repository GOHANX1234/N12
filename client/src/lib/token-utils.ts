interface JWTPayload {
  id: string;
  type: string;
  tokenVersion?: number;
  exp?: number;
  iat?: number;
}

export function decodeJWT(token: string): JWTPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    let payload = parts[1];
    payload = payload.replace(/-/g, '+').replace(/_/g, '/');
    
    const padding = payload.length % 4;
    if (padding) {
      payload += '='.repeat(4 - padding);
    }
    
    const decoded = atob(payload);
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string | null): boolean {
  if (!token) return true;
  
  const payload = decodeJWT(token);
  if (!payload || !payload.exp) return true;
  
  const now = Math.floor(Date.now() / 1000);
  return payload.exp <= now;
}

export function getTokenExpirationTime(token: string | null): number | null {
  if (!token) return null;
  
  const payload = decodeJWT(token);
  if (!payload || !payload.exp) return null;
  
  return payload.exp * 1000;
}

export function getTimeUntilExpiration(token: string | null): number {
  if (!token) return 0;
  
  const expirationTime = getTokenExpirationTime(token);
  if (!expirationTime) return 0;
  
  const remaining = expirationTime - Date.now();
  return Math.max(0, remaining);
}

export function formatTimeRemaining(ms: number): string {
  if (ms <= 0) return "Expired";
  
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m remaining`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s remaining`;
  } else {
    return `${seconds}s remaining`;
  }
}
