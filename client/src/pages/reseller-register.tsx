import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { FiUser, FiLock, FiGift, FiLoader, FiAlertCircle, FiCheckCircle, FiUserPlus, FiEye, FiEyeOff } from "react-icons/fi";
import { insertResellerSchema, type InsertReseller } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";

export default function ResellerRegister() {
  const [, setLocation] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();

  const form = useForm<InsertReseller>({
    resolver: zodResolver(insertResellerSchema),
    defaultValues: {
      username: "",
      password: "",
      referralToken: "",
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: InsertReseller) => {
      const response = await apiRequest("POST", "/api/reseller/register", data);
      return response;
    },
    onSuccess: (data: { credits: number }) => {
      toast({
        title: "Registration Successful",
        description: `Account created with ${data.credits} credits!`,
      });
      setLocation("/reseller/login");
    },
    onError: (error: Error) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Could not create account",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertReseller) => {
    registerMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="border-primary/20">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-2xl text-center font-bold tracking-tight text-shine-effect">XZOD MOD</CardTitle>
            <CardDescription className="text-center">
              Create your reseller account with a referral code
            </CardDescription>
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
                            placeholder="Choose a username"
                            className="pl-10 h-11 bg-muted/50 border-input focus:border-primary"
                            data-testid="input-register-username"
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
                            placeholder="Create a password"
                            className="pl-10 pr-10 h-11 bg-muted/50 border-input focus:border-primary"
                            data-testid="input-register-password"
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

                <FormField
                  control={form.control}
                  name="referralToken"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">Referral Code</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <FiGift className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <Input
                            {...field}
                            placeholder="Enter referral code from admin"
                            className="pl-10 h-11 bg-muted/50 border-input focus:border-primary font-mono"
                            data-testid="input-register-referral"
                          />
                        </div>
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                {registerMutation.isError && (
                  <div className="flex items-center gap-2 p-3 rounded-md bg-destructive/10 border border-destructive/20">
                    <FiAlertCircle className="h-4 w-4 text-destructive" />
                    <p className="text-sm text-destructive">
                      {registerMutation.error?.message || "Registration failed"}
                    </p>
                  </div>
                )}

                {registerMutation.isSuccess && (
                  <div className="flex items-center gap-2 p-3 rounded-md bg-green-500/10 border border-green-500/20">
                    <FiCheckCircle className="h-4 w-4 text-green-500" />
                    <p className="text-sm text-green-500">
                      Account created successfully!
                    </p>
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full h-11 button-shine-effect"
                  disabled={registerMutation.isPending}
                  data-testid="button-register"
                >
                  {registerMutation.isPending ? (
                    <>
                      <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      <FiUserPlus className="mr-2 h-4 w-4" />
                      Create Account
                    </>
                  )}
                </Button>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setLocation("/reseller/login")}
                    className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                    data-testid="link-back-to-login"
                  >
                    Back to Login
                  </button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
