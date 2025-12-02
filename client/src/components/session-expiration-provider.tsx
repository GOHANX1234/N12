import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { queryClient, setForceLogoutCallback, clearForceLogoutCallback, updateForceLogoutCallback } from "@/lib/queryClient";
import { useAdminAuth, useResellerAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { useAdminTokenExpiration } from "@/hooks/use-admin-token-expiration";
import { useResellerTokenExpiration } from "@/hooks/use-reseller-token-expiration";

export function SessionExpirationProvider({ children }: { children: React.ReactNode }) {
  const adminAuth = useAdminAuth();
  const resellerAuth = useResellerAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  const adminAuthRef = useRef(adminAuth);
  const resellerAuthRef = useRef(resellerAuth);
  const toastRef = useRef(toast);
  const setLocationRef = useRef(setLocation);
  
  adminAuthRef.current = adminAuth;
  resellerAuthRef.current = resellerAuth;
  toastRef.current = toast;
  setLocationRef.current = setLocation;
  
  useAdminTokenExpiration();
  useResellerTokenExpiration();
  
  useEffect(() => {
    const handleForceLogout = (reason: string) => {
      queryClient.cancelQueries();
      queryClient.clear();
      
      if (adminAuthRef.current.isAuthenticated) {
        adminAuthRef.current.logout();
        toastRef.current({
          title: "Session Expired",
          description: reason,
          variant: "destructive",
        });
        setLocationRef.current("/");
      } else if (resellerAuthRef.current.isAuthenticated) {
        resellerAuthRef.current.logout();
        toastRef.current({
          title: "Session Expired",
          description: reason,
          variant: "destructive",
        });
        setLocationRef.current("/reseller/login");
      }
    };
    
    setForceLogoutCallback(handleForceLogout);
    
    return () => {
      clearForceLogoutCallback();
    };
  }, []);
  
  useEffect(() => {
    const handleForceLogout = (reason: string) => {
      queryClient.cancelQueries();
      queryClient.clear();
      
      if (adminAuthRef.current.isAuthenticated) {
        adminAuthRef.current.logout();
        toastRef.current({
          title: "Session Expired",
          description: reason,
          variant: "destructive",
        });
        setLocationRef.current("/");
      } else if (resellerAuthRef.current.isAuthenticated) {
        resellerAuthRef.current.logout();
        toastRef.current({
          title: "Session Expired",
          description: reason,
          variant: "destructive",
        });
        setLocationRef.current("/reseller/login");
      }
    };
    
    updateForceLogoutCallback(handleForceLogout);
  }, [adminAuth.isAuthenticated, resellerAuth.isAuthenticated]);
  
  return <>{children}</>;
}
