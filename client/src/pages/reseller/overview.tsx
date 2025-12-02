import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { FiDollarSign, FiKey, FiActivity, FiCalendar, FiAlertTriangle, FiUser, FiHome, FiClock, FiCopy, FiCheck } from "react-icons/fi";
import { ResellerNav } from "@/components/reseller-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useResellerAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { useResellerWebSocket } from "@/hooks/use-reseller-websocket";

interface ResellerStats {
  credits: number;
  totalKeys: number;
  activeKeys: number;
  expiredKeys: number;
  keysGeneratedToday: number;
  totalCredentials: number;
  activeCredentials: number;
  expiredCredentials: number;
  isBanned: boolean;
}

interface RecentKey {
  _id: string;
  keyValue: string;
  game: 'FREE_FIRE' | 'BGMI';
  deviceLimit: number;
  expiryDays: number;
  createdAt: string;
  isActive: boolean;
  isPaused: boolean;
  activatedAt: string | null;
  expiresAt: string | null;
}

interface RecentCredential {
  _id: string;
  username: string;
  password: string;
  game: 'FREE_FIRE' | 'BGMI';
  deviceLimit: number;
  expiryDays: number;
  createdAt: string;
  isActive: boolean;
  isPaused: boolean;
  activatedAt: string | null;
  expiresAt: string | null;
}

type RecentItem = (RecentKey & { type: 'key' }) | (RecentCredential & { type: 'credential' });

export default function ResellerOverview() {
  const { reseller, logout, checkBanStatus } = useResellerAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  useResellerWebSocket();

  const { data: stats, isLoading } = useQuery<ResellerStats>({
    queryKey: ["/api/reseller/stats"],
    refetchInterval: 10000,
  });

  const { data: recentKeys, isLoading: isLoadingKeys } = useQuery<RecentKey[]>({
    queryKey: ["/api/reseller/keys/recent"],
    refetchInterval: 30000,
  });

  const { data: recentCredentials, isLoading: isLoadingCreds } = useQuery<RecentCredential[]>({
    queryKey: ["/api/reseller/credentials/recent"],
    refetchInterval: 30000,
  });

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast({
        title: "Copied!",
        description: "Copied to clipboard",
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      toast({
        title: "Failed to copy",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  const isExpired = (item: RecentKey | RecentCredential) => {
    if (!item.expiresAt) return false;
    return new Date(item.expiresAt) < new Date();
  };

  const getItemStatus = (item: RecentKey | RecentCredential) => {
    if (item.isPaused) {
      return { label: "Paused", variant: "outline" as const, className: "bg-yellow-500/20 text-yellow-600 border-yellow-500/30" };
    }
    if (!item.isActive) {
      return { label: "Inactive", variant: "secondary" as const, className: "" };
    }
    if (isExpired(item)) {
      return { label: "Expired", variant: "destructive" as const, className: "" };
    }
    if (!item.activatedAt) {
      return { label: "Unused", variant: "outline" as const, className: "bg-blue-500/20 text-blue-600 border-blue-500/30" };
    }
    return { label: "Active", variant: "default" as const, className: "bg-green-500/20 text-green-600 border-green-500/30" };
  };

  useEffect(() => {
    if (stats?.isBanned) {
      toast({
        title: "Account Suspended",
        description: "Your account has been banned by admin",
        variant: "destructive",
      });
      logout();
      setLocation("/reseller/login");
    }
  }, [stats?.isBanned, logout, setLocation, toast]);

  useEffect(() => {
    if (checkBanStatus()) {
      setLocation("/reseller/login");
    }
  }, [checkBanStatus, setLocation]);

  const creditPercentage = stats?.credits ? Math.min((stats.credits / 1000) * 100, 100) : 0;

  const recentItems: RecentItem[] = [
    ...(recentKeys?.map(k => ({ ...k, type: 'key' as const })) || []),
    ...(recentCredentials?.map(c => ({ ...c, type: 'credential' as const })) || [])
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);

  const isLoadingRecent = isLoadingKeys || isLoadingCreds;
  const totalItems = (stats?.totalKeys || 0) + (stats?.totalCredentials || 0);
  const activeItems = (stats?.activeKeys || 0) + (stats?.activeCredentials || 0);
  const expiredItems = (stats?.expiredKeys || 0) + (stats?.expiredCredentials || 0);

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-gradient-to-r from-primary/10 via-primary/5 to-background border-b border-primary/20 backdrop-blur-sm">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-primary to-primary/80 shadow-lg shadow-primary/25">
                <FiHome className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                  XZOD MOD
                </h1>
                <p className="text-xs text-muted-foreground">Reseller Panel</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-semibold text-foreground">{reseller?.username}</p>
                <p className="text-xs text-primary/70">Reseller</p>
              </div>
              <Avatar className="h-10 w-10 border-2 border-primary/30 shadow-md">
                <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/10 text-primary font-bold">
                  {reseller?.username?.charAt(0).toUpperCase() || <FiUser className="h-4 w-4" />}
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-4">
        {isLoading ? (
          <>
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-12 w-32 mb-2" />
                <Skeleton className="h-4 w-48" />
              </CardContent>
            </Card>
            <div className="grid grid-cols-2 gap-3">
              {[...Array(4)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-8 w-16 mb-2" />
                    <Skeleton className="h-4 w-24" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        ) : (
          <>
            <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2 text-muted-foreground">
                  <FiDollarSign className="h-4 w-4" />
                  Available Credits
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-bold text-primary">{stats?.credits || 0}</p>
                <div className="mt-3 space-y-1">
                  <Progress value={creditPercentage} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    {stats?.credits || 0} / 1000 credits
                  </p>
                </div>
              </CardContent>
            </Card>

            {stats?.credits === 0 && (
              <Card className="border-yellow-500/30 bg-yellow-500/5">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-yellow-500/10">
                      <FiAlertTriangle className="h-5 w-5 text-yellow-500" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">No Credits Available</p>
                      <p className="text-xs text-muted-foreground">Contact admin to add credits</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Card className="border-blue-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-500/10">
                      <FiKey className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{totalItems}</p>
                      <p className="text-xs text-muted-foreground">Total Items</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-green-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-green-500/10">
                      <FiActivity className="h-5 w-5 text-green-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{activeItems}</p>
                      <p className="text-xs text-muted-foreground">Active Items</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-red-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-red-500/10">
                      <FiCalendar className="h-5 w-5 text-red-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{expiredItems}</p>
                      <p className="text-xs text-muted-foreground">Expired Items</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-purple-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-purple-500/10">
                      <FiKey className="h-5 w-5 text-purple-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.keysGeneratedToday || 0}</p>
                      <p className="text-xs text-muted-foreground">Generated Today</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <FiClock className="h-4 w-4 text-primary" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {isLoadingRecent ? (
                  <div className="space-y-2">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-lg" />
                        <div className="flex-1 space-y-1">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-20" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : recentItems.length > 0 ? (
                  <div className="space-y-2">
                    {recentItems.map((item) => {
                      const status = getItemStatus(item);
                      const isKey = item.type === 'key';
                      const displayText = isKey ? (item as RecentKey).keyValue : `${(item as RecentCredential).username}:${(item as RecentCredential).password}`;
                      const copyId = isKey ? `key-${item._id}` : `cred-${item._id}`;
                      
                      return (
                        <div 
                          key={`${item.type}-${item._id}`} 
                          data-testid={`recent-${item.type}-${item._id}`}
                          className="flex items-center gap-3 p-2 rounded-lg bg-muted/30 hover-elevate transition-colors"
                        >
                          <div className={`p-2 rounded-lg ${
                            isKey 
                              ? (item.game === 'FREE_FIRE' ? 'bg-orange-500/10' : 'bg-blue-500/10')
                              : 'bg-purple-500/10'
                          }`}>
                            {isKey ? (
                              <FiKey className={`h-4 w-4 ${
                                item.game === 'FREE_FIRE' ? 'text-orange-500' : 'text-blue-500'
                              }`} />
                            ) : (
                              <FiUser className="h-4 w-4 text-purple-500" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-mono font-medium truncate">
                                {displayText}
                              </p>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6 shrink-0"
                                onClick={() => copyToClipboard(displayText, copyId)}
                                data-testid={`copy-${item.type}-${item._id}`}
                              >
                                {copiedId === copyId ? (
                                  <FiCheck className="h-3 w-3 text-green-500" />
                                ) : (
                                  <FiCopy className="h-3 w-3" />
                                )}
                              </Button>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <Badge 
                                variant={status.variant}
                                className={`text-[10px] px-1.5 py-0 ${status.className}`}
                              >
                                {status.label}
                              </Badge>
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                {isKey ? 'Key' : 'Cred'}
                              </Badge>
                              <span className="text-[10px] text-muted-foreground">
                                {item.game === 'FREE_FIRE' ? 'FF' : 'BGMI'} 
                              </span>
                              <span className="text-[10px] text-muted-foreground">
                                {item.expiryDays}d
                              </span>
                              <span className="text-[10px] text-muted-foreground ml-auto">
                                {formatTimeAgo(item.createdAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <div className="p-3 rounded-full bg-muted/50 w-fit mx-auto mb-2">
                      <FiKey className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      No items generated yet
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Use the Generate tab to create keys or credentials
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>

      <ResellerNav />
    </div>
  );
}
