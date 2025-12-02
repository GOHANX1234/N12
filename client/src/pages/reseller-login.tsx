import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { FiUser, FiLock, FiLoader, FiAlertCircle, FiLogIn, FiEye, FiEyeOff } from "react-icons/fi";
import { resellerLoginSchema, type ResellerLogin } from "@shared/schema";
import { useResellerAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";

export default function ResellerLogin() {
  const [, setLocation] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useResellerAuth();
  const { toast } = useToast();

  const form = useForm<ResellerLogin>({
    resolver: zodResolver(resellerLoginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: ResellerLogin) => {
      const response = await apiRequest("POST", "/api/reseller/login", data);
      return response;
    },
    onSuccess: (data: { reseller: { id: string; username: string; credits: number; isActive: boolean; isBanned: boolean }; token: string }) => {
      if (data.reseller.isBanned) {
        toast({
          title: "Account Banned",
          description: "Your account has been suspended. Contact admin.",
          variant: "destructive",
        });
        return;
      }
      login(data.reseller, data.token);
      toast({
        title: "Login Successful",
        description: `Welcome back, ${data.reseller.username}!`,
      });
      setLocation("/reseller");
    },
    onError: (error: Error) => {
      toast({
        title: "Login Failed",
        description: error.message || "Invalid username or password",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ResellerLogin) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="border-primary/20">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-2xl text-center font-bold tracking-tight text-shine-effect">XZOD MOD</CardTitle>
            <CardDescription className="text-center">
              Sign in to access the reseller panel
            </CardDescription>
            <div className="flex justify-center mt-4">
              <div className="flex bg-muted/50 rounded-lg p-1 w-48">
                <button
                  type="button"
                  onClick={() => setLocation("/")}
                  className="flex-1 py-1.5 px-3 text-sm font-medium rounded-md text-muted-foreground hover:text-foreground transition-all"
                  data-testid="toggle-admin"
                >
                  Admin
                </button>
                <button
                  type="button"
                  className="flex-1 py-1.5 px-3 text-sm font-medium rounded-md bg-primary text-primary-foreground transition-all"
                  data-testid="toggle-reseller"
                >
                  Reseller
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">Username</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <Input
                            {...field}
                            placeholder="Enter username"
                            className="pl-10 h-11 bg-muted/50 border-input focus:border-primary"
                            data-testid="input-reseller-username"
                          />
                        </div>
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <Input
                            {...field}
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter password"
                            className="pl-10 pr-10 h-11 bg-muted/50 border-input focus:border-primary"
                            data-testid="input-reseller-password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                            data-testid="toggle-password-visibility"
                          >
                            {showPassword ? (
                              <FiEyeOff className="h-4 w-4" />
                            ) : (
                              <FiEye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                {loginMutation.isError && (
                  <div className="flex items-center gap-2 p-3 rounded-md bg-destructive/10 border border-destructive/20">
                    <FiAlertCircle className="h-4 w-4 text-destructive" />
                    <p className="text-sm text-destructive">
                      {loginMutation.error?.message || "Invalid credentials"}
                    </p>
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full h-11 button-shine-effect"
                  disabled={loginMutation.isPending}
                  data-testid="button-reseller-login"
                >
                  {loginMutation.isPending ? (
                    <>
                      <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <FiLogIn className="mr-2 h-4 w-4" />
                      Sign In
                    </>
                  )}
                </Button>

                <div className="pt-4 space-y-4">
                  <div className="w-full border-t border-muted" />
                  <p className="text-center text-sm text-muted-foreground">
                    Don't have an account?
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-11"
                    onClick={() => setLocation("/reseller/register")}
                    data-testid="link-reseller-register"
                  >
                    Register with Referral Code
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
