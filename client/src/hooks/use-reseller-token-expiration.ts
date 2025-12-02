import { useEffect, useRef, useCallback } from "react";
import { useResellerAuth } from "@/lib/auth";
import { useToast } from "./use-toast";
import { useLocation } from "wouter";
import { queryClient } from "@/lib/queryClient";
import { isTokenExpired, getTimeUntilExpiration } from "@/lib/token-utils";

const CHECK_INTERVAL = 60000;
const WARNING_THRESHOLD = 5 * 60 * 1000;
const EXPIRY_THRESHOLD = 30 * 1000;

export function useResellerTokenExpiration() {
  const { token, logout, isAuthenticated } = useResellerAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const checkIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const warningShownRef = useRef(false);
  const loggedOutRef = useRef(false);

  const handleSessionExpired = useCallback(() => {
    if (loggedOutRef.current) return;
    loggedOutRef.current = true;

    if (checkIntervalRef.current) {
      clearInterval(checkIntervalRef.current);
      checkIntervalRef.current = null;
    }

    queryClient.cancelQueries();
    queryClient.clear();
    logout();

    toast({
      title: "Session Expired",
      description: "Your session has expired after 24 hours. Please login again for security.",
      variant: "destructive",
    });

    setLocation("/reseller/login");
  }, [logout, toast, setLocation]);

  const checkTokenExpiration = useCallback(() => {
    if (!token || !isAuthenticated) return;

    if (isTokenExpired(token)) {
      handleSessionExpired();
      return;
    }

    const timeRemaining = getTimeUntilExpiration(token);

    if (timeRemaining <= EXPIRY_THRESHOLD) {
      handleSessionExpired();
      return;
    }

    if (timeRemaining <= WARNING_THRESHOLD && !warningShownRef.current) {
      warningShownRef.current = true;
      const minutesLeft = Math.ceil(timeRemaining / 60000);
      toast({
        title: "Session Expiring Soon",
        description: `Your session will expire in ${minutesLeft} minute${minutesLeft > 1 ? 's' : ''}. Please save your work.`,
        variant: "destructive",
      });
    }
  }, [token, isAuthenticated, handleSessionExpired, toast]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
        checkIntervalRef.current = null;
      }
      return;
    }

    loggedOutRef.current = false;
    warningShownRef.current = false;

    checkTokenExpiration();

    checkIntervalRef.current = setInterval(checkTokenExpiration, CHECK_INTERVAL);

    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
        checkIntervalRef.current = null;
      }
    };
  }, [isAuthenticated, token, checkTokenExpiration]);

  return {
    checkTokenExpiration,
    handleSessionExpired,
  };
}
