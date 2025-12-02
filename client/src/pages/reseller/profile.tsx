import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { FiUser, FiCalendar, FiDollarSign, FiTag, FiEdit2, FiKey, FiLock, FiAlertCircle, FiCheck, FiEye, FiEyeOff } from "react-icons/fi";
import { ResellerNav } from "@/components/reseller-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useResellerAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { useResellerWebSocket } from "@/hooks/use-reseller-websocket";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface ProfileData {
  id: string;
  username: string;
  credits: number;
  referralTokenUsed: string;
  createdAt: string;
  isActive: boolean;
  isBanned: boolean;
}

export default function ResellerProfile() {
  const { reseller, logout, checkBanStatus } = useResellerAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  useResellerWebSocket();

  const [changePasswordDialog, setChangePasswordDialog] = useState(false);
  const [changeUsernameDialog, setChangeUsernameDialog] = useState(false);
  const [confirmLogoutDialog, setConfirmLogoutDialog] = useState(false);
  const [pendingAction, setPendingAction] = useState<"username" | "password" | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const { data: profileData, isLoading } = useQuery<{ success: boolean; profile: ProfileData }>({
    queryKey: ["/api/reseller/profile"],
    refetchInterval: 30000,
  });

  const profile = profileData?.profile;

  const changePasswordMutation = useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      return await apiRequest("POST", "/api/reseller/profile/change-password", data);
    },
    onSuccess: (data: any) => {
      setChangePasswordDialog(false);
      resetPasswordFields();
      queryClient.clear();
      logout();
      toast({
        title: "Password Changed",
        description: "Your password has been changed. Logging out...",
      });
      setLocation("/reseller/login");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to change password",
        variant: "destructive",
      });
    },
  });

  const changeUsernameMutation = useMutation({
    mutationFn: async (data: { currentPassword: string; newUsername: string }) => {
      return await apiRequest("POST", "/api/reseller/profile/change-username", data);
    },
    onSuccess: (data: any) => {
      setChangeUsernameDialog(false);
      resetUsernameFields();
      queryClient.clear();
      logout();
      toast({
        title: "Username Changed",
        description: "Your username has been changed. Logging out...",
      });
      setLocation("/reseller/login");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to change username",
        variant: "destructive",
      });
    },
  });

  const resetPasswordFields = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const resetUsernameFields = () => {
    setCurrentPassword("");
    setNewUsername("");
    setShowCurrentPassword(false);
  };

  useEffect(() => {
    if (checkBanStatus()) {
      setLocation("/reseller/login");
    }
  }, [checkBanStatus, setLocation]);

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "New passwords do not match",
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: "Error",
        description: "New password must be at least 6 characters",
        variant: "destructive",
      });
      return;
    }

    setPendingAction("password");
    setConfirmLogoutDialog(true);
  };

  const handleChangeUsername = () => {
    if (!currentPassword || !newUsername) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    if (newUsername.length < 3) {
      toast({
        title: "Error",
        description: "Username must be at least 3 characters",
        variant: "destructive",
      });
      return;
    }

    setPendingAction("username");
    setConfirmLogoutDialog(true);
  };

  const handleConfirmAction = () => {
    setConfirmLogoutDialog(false);
    
    if (pendingAction === "password") {
      changePasswordMutation.mutate({ currentPassword, newPassword });
    } else if (pendingAction === "username") {
      changeUsernameMutation.mutate({ currentPassword, newUsername });
    }
    
    setPendingAction(null);
  };

  const resetPasswordForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const resetUsernameForm = () => {
    setCurrentPassword("");
    setNewUsername("");
    setShowCurrentPassword(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffInDays === 0) return "Today";
    if (diffInDays === 1) return "Yesterday";
    if (diffInDays < 7) return `${diffInDays} days ago`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
    if (diffInDays < 365) return `${Math.floor(diffInDays / 30)} months ago`;
    return `${Math.floor(diffInDays / 365)} years ago`;
  };

  const getInitials = (username: string) => {
    return username
      .split(/[\s_-]/)
      .map(part => part.charAt(0).toUpperCase())
      .slice(0, 2)
      .join("");
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-gradient-to-r from-purple-500/10 via-purple-500/5 to-background border-b border-purple-500/20 backdrop-blur-sm">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-purple-500 to-purple-500/80 shadow-lg shadow-purple-500/25">
                <FiUser className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold bg-gradient-to-r from-purple-500 to-purple-500/70 bg-clip-text text-transparent">
                  Profile
                </h1>
                <p className="text-xs text-muted-foreground">Account Settings</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-4">
        {isLoading ? (
          <div className="space-y-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-20 w-20 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <div className="grid gap-3">
              {[...Array(4)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-12 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ) : profile ? (
          <>
            <Card className="border-purple-500/20 bg-gradient-to-br from-purple-500/5 to-purple-500/10">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20 border-4 border-purple-500/30 shadow-xl">
                    <AvatarFallback className="bg-gradient-to-br from-purple-500 to-purple-600 text-white text-2xl font-bold">
                      {getInitials(profile.username)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h2 className="text-2xl font-bold text-foreground" data-testid="text-profile-username">
                      {profile.username}
                    </h2>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge 
                        variant={profile.isBanned ? "destructive" : profile.isActive ? "default" : "secondary"}
                        className={profile.isBanned ? "" : profile.isActive ? "bg-green-500/20 text-green-600 border-green-500/30" : ""}
                      >
                        {profile.isBanned ? "Suspended" : profile.isActive ? "Active" : "Inactive"}
                      </Badge>
                      <span className="text-sm text-muted-foreground">Reseller Account</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-3">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-blue-500/10">
                      <FiCalendar className="h-5 w-5 text-blue-500" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-muted-foreground">Account Created</p>
                      <p className="font-semibold" data-testid="text-profile-created">
                        {formatDate(profile.createdAt)}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatTimeAgo(profile.createdAt)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-green-500/10">
                      <FiDollarSign className="h-5 w-5 text-green-500" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-muted-foreground">Available Credits</p>
                      <p className="text-2xl font-bold text-green-500" data-testid="text-profile-credits">
                        {profile.credits}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-orange-500/10">
                      <FiTag className="h-5 w-5 text-orange-500" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-muted-foreground">Referral Token Used</p>
                      <p className="font-mono text-sm font-semibold" data-testid="text-profile-referral">
                        {profile.referralTokenUsed}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <FiLock className="h-4 w-4 text-primary" />
                  Account Security
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start gap-3"
                  onClick={() => {
                    resetUsernameForm();
                    setChangeUsernameDialog(true);
                  }}
                  data-testid="button-change-username"
                >
                  <FiEdit2 className="h-4 w-4" />
                  Change Username
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start gap-3"
                  onClick={() => {
                    resetPasswordForm();
                    setChangePasswordDialog(true);
                  }}
                  data-testid="button-change-password"
                >
                  <FiKey className="h-4 w-4" />
                  Change Password
                </Button>
              </CardContent>
            </Card>

            <Card className="border-yellow-500/20 bg-yellow-500/5">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-yellow-500/10">
                    <FiAlertCircle className="h-5 w-5 text-yellow-500" />
                  </div>
                  <div>
                    <p className="font-medium text-yellow-600">Security Notice</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Changing your username or password will log you out from all devices immediately. 
                      You will need to login again with your new credentials.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground">Failed to load profile data</p>
            </CardContent>
          </Card>
        )}
      </main>

      <Dialog open={changeUsernameDialog} onOpenChange={setChangeUsernameDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FiEdit2 className="h-5 w-5 text-primary" />
              Change Username
            </DialogTitle>
            <DialogDescription>
              Enter your current password and new username. You will be logged out after changing.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="current-password-username">Current Password</Label>
              <div className="relative w-full">
                <Input
                  id="current-password-username"
                  type={showCurrentPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password"
                  className="pr-10"
                  data-testid="input-current-password-username"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 appearance-none border-0 bg-transparent p-1 text-muted-foreground hover:text-foreground z-50 cursor-pointer w-auto"
                  tabIndex={-1}
                  data-testid="button-toggle-password-username"
                >
                  {showCurrentPassword ? <FiEyeOff className="h-5 w-5" /> : <FiEye className="h-5 w-5" />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-username">New Username</Label>
              <Input
                id="new-username"
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="Enter new username (min 3 characters)"
                data-testid="input-new-username"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setChangeUsernameDialog(false)}
              data-testid="button-cancel-username"
            >
              Cancel
            </Button>
            <Button
              onClick={handleChangeUsername}
              disabled={changeUsernameMutation.isPending}
              data-testid="button-confirm-username"
            >
              {changeUsernameMutation.isPending ? "Changing..." : "Change Username"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={changePasswordDialog} onOpenChange={setChangePasswordDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FiKey className="h-5 w-5 text-primary" />
              Change Password
            </DialogTitle>
            <DialogDescription>
              Enter your current password and choose a new password. You will be logged out after changing.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="current-password">Current Password</Label>
              <div className="relative w-full">
                <Input
                  id="current-password"
                  type={showCurrentPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password"
                  className="pr-10"
                  data-testid="input-current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 appearance-none border-0 bg-transparent p-1 text-muted-foreground hover:text-foreground z-50 cursor-pointer w-auto"
                  tabIndex={-1}
                  data-testid="button-toggle-password-username"
                >
                  {showCurrentPassword ? <FiEyeOff className="h-5 w-5" /> : <FiEye className="h-5 w-5" />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <div className="relative w-full">
                <Input
                  id="new-password"
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password (min 6 characters)"
                  className="pr-10"
                  data-testid="input-new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 appearance-none border-0 bg-transparent p-1 text-muted-foreground hover:text-foreground z-50 cursor-pointer w-auto"
                  tabIndex={-1}
                  data-testid="button-toggle-password-new"
                >
                  {showNewPassword ? <FiEyeOff className="h-5 w-5" /> : <FiEye className="h-5 w-5" />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <div className="relative w-full">
                <Input
                  id="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="pr-10"
                  data-testid="input-confirm-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 appearance-none border-0 bg-transparent p-1 text-muted-foreground hover:text-foreground z-50 cursor-pointer w-auto"
                  tabIndex={-1}
                  data-testid="button-toggle-password-confirm"
                >
                  {showConfirmPassword ? <FiEyeOff className="h-5 w-5" /> : <FiEye className="h-5 w-5" />}
                </button>
              </div>
            </div>
            {newPassword && confirmPassword && newPassword !== confirmPassword && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <FiAlertCircle className="h-4 w-4" />
                Passwords do not match
              </p>
            )}
            {newPassword && newPassword === confirmPassword && (
              <p className="text-sm text-green-500 flex items-center gap-1">
                <FiCheck className="h-4 w-4" />
                Passwords match
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setChangePasswordDialog(false)}
              data-testid="button-cancel-password"
            >
              Cancel
            </Button>
            <Button
              onClick={handleChangePassword}
              disabled={changePasswordMutation.isPending || newPassword !== confirmPassword}
              data-testid="button-confirm-password"
            >
              {changePasswordMutation.isPending ? "Changing..." : "Change Password"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmLogoutDialog} onOpenChange={setConfirmLogoutDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Changes</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction === "username" 
                ? "Changing your username will log you out from all devices. You will need to login again with your new username."
                : "Changing your password will log you out from all devices. You will need to login again with your new password."
              }
              <br /><br />
              <strong>This action cannot be undone.</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPendingAction(null)} data-testid="button-cancel-confirm">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmAction} data-testid="button-confirm-logout">
              Confirm & Logout
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ResellerNav />
    </div>
  );
}
