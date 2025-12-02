import { useEffect, useRef, useCallback } from "react";
import { useResellerAuth } from "@/lib/auth";
import { useToast } from "./use-toast";
import { useLocation } from "wouter";
import { queryClient } from "@/lib/queryClient";

export function useResellerWebSocket() {
  const { token, logout, isAuthenticated } = useResellerAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isConnectingRef = useRef(false);
  const forceLogoutRef = useRef(false);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;

  const handleForceLogout = useCallback((reason?: string) => {
    forceLogoutRef.current = true;
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    queryClient.clear();
    logout();
    toast({
      title: "Session Ended",
      description: reason || "Your credentials have been changed. Please login again.",
      variant: "destructive",
    });
    setLocation("/reseller/login");
  }, [logout, toast, setLocation]);

  const connect = useCallback(() => {
    if (!token || !isAuthenticated || isConnectingRef.current || forceLogoutRef.current) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;
    if (reconnectAttemptsRef.current >= maxReconnectAttempts) return;

    isConnectingRef.current = true;

    try {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/ws/reseller`;
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        isConnectingRef.current = false;
        reconnectAttemptsRef.current = 0;
        ws.send(JSON.stringify({ type: "AUTH", token }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === "FORCE_LOGOUT") {
            handleForceLogout(data.reason);
          } else if (data.type === "AUTH_FAILED") {
            handleForceLogout("Your session has expired. Please login again.");
          } else if (data.type === "AUTH_SUCCESS") {
            reconnectAttemptsRef.current = 0;
          }
        } catch (err) {
        }
      };

      ws.onclose = () => {
        isConnectingRef.current = false;
        wsRef.current = null;
        
        if (isAuthenticated && token && !forceLogoutRef.current) {
          reconnectAttemptsRef.current++;
          if (reconnectAttemptsRef.current < maxReconnectAttempts) {
            const delay = Math.min(5000 * reconnectAttemptsRef.current, 30000);
            reconnectTimeoutRef.current = setTimeout(() => {
              connect();
            }, delay);
          }
        }
      };

      ws.onerror = () => {
        isConnectingRef.current = false;
      };
    } catch (err) {
      isConnectingRef.current = false;
    }
  }, [token, isAuthenticated, handleForceLogout]);

  useEffect(() => {
    forceLogoutRef.current = false;
    reconnectAttemptsRef.current = 0;
    
    if (isAuthenticated && token) {
      connect();
    }

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [isAuthenticated, token, connect]);

  return {
    isConnected: wsRef.current?.readyState === WebSocket.OPEN,
  };
}
