import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FiDatabase, FiDownload, FiLoader, FiCheckCircle, FiClock, FiUsers, FiKey, FiGift, FiHardDrive, FiCalendar, FiFile, FiRefreshCw } from "react-icons/fi";
import { AdminNav } from "@/components/admin-nav";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { format } from "date-fns";

interface BackupData {
  admins: unknown[];
  resellers: unknown[];
  keys: unknown[];
  referralTokens: unknown[];
  appUpdates: unknown[];
  deviceRegistrations: unknown[];
  exportedAt: string;
}

interface BackupHistoryItem {
  _id: string;
  filename: string;
  resellersCount: number;
  keysCount: number;
  tokensCount: number;
  devicesCount: number;
  appUpdatesCount: number;
  fileSize: number;
  createdAt: string;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export default function AdminBackup() {
  const { toast } = useToast();
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [backupStats, setBackupStats] = useState<BackupData | null>(null);

  const { data: historyData, isLoading: isHistoryLoading } = useQuery<{ success: boolean; backups: BackupHistoryItem[] }>({
    queryKey: ["/api/admin/backup/history"],
    refetchInterval: 10000,
  });

  const backupHistory = historyData?.backups || [];

  const backupMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/admin/backup", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("admin-auth-storage") ? JSON.parse(localStorage.getItem("admin-auth-storage") || "{}").state?.token : ""}`,
        },
      });
      if (!response.ok) {
        throw new Error("Backup failed");
      }
      return response.json();
    },
    onSuccess: (data: BackupData) => {
      setBackupStats(data);
      setLastBackup(new Date().toLocaleString());

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `xzodmod-backup-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      queryClient.invalidateQueries({ queryKey: ["/api/admin/backup/history"] });

      toast({
        title: "Backup Complete",
        description: "Database backup has been downloaded",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Backup Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-gradient-to-r from-card via-card/98 to-card backdrop-blur-xl border-b border-border/50 shadow-sm">
        <div className="px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 via-cyan-500/80 to-cyan-500/60 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <FiDatabase className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Database Backup</h1>
              <p className="text-[10px] text-muted-foreground font-medium tracking-wide">Export all MongoDB data</p>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-4">
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <FiDatabase className="h-5 w-5 text-primary" />
              Export Database
            </CardTitle>
            <CardDescription>
              Download a complete backup of all your data including resellers, keys, tokens, and app updates.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              className="w-full h-12"
              onClick={() => backupMutation.mutate()}
              disabled={backupMutation.isPending}
              data-testid="button-backup"
            >
              {backupMutation.isPending ? (
                <>
                  <FiLoader className="mr-2 h-5 w-5 animate-spin" />
                  Creating Backup...
                </>
              ) : (
                <>
                  <FiDownload className="mr-2 h-5 w-5" />
                  Download Backup (JSON)
                </>
              )}
            </Button>

            {lastBackup && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <FiClock className="h-4 w-4" />
                Last backup: {lastBackup}
              </div>
            )}
          </CardContent>
        </Card>

        {backupStats && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <FiCheckCircle className="h-4 w-4 text-green-500" />
                Backup Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                  <FiUsers className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-lg font-bold">{backupStats.resellers?.length || 0}</p>
                    <p className="text-xs text-muted-foreground">Resellers</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                  <FiKey className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-lg font-bold">{backupStats.keys?.length || 0}</p>
                    <p className="text-xs text-muted-foreground">Keys</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                  <FiGift className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-lg font-bold">{backupStats.referralTokens?.length || 0}</p>
                    <p className="text-xs text-muted-foreground">Tokens</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                  <FiDatabase className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-lg font-bold">{backupStats.deviceRegistrations?.length || 0}</p>
                    <p className="text-xs text-muted-foreground">Devices</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base flex items-center gap-2">
                <FiClock className="h-4 w-4 text-muted-foreground" />
                Backup History
              </CardTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/admin/backup/history"] })}
                data-testid="button-refresh-history"
              >
                <FiRefreshCw className="h-4 w-4" />
              </Button>
            </div>
            <CardDescription>
              View all previous database backups
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isHistoryLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="p-3 rounded-lg border border-border/50 space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-3/4" />
                    <div className="flex gap-2">
                      <Skeleton className="h-5 w-16" />
                      <Skeleton className="h-5 w-16" />
                      <Skeleton className="h-5 w-16" />
                    </div>
                  </div>
                ))}
              </div>
            ) : backupHistory.length === 0 ? (
              <div className="text-center py-8">
                <FiDatabase className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No backup history found</p>
                <p className="text-xs text-muted-foreground mt-1">Create your first backup above</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                {backupHistory.map((backup) => (
                  <div 
                    key={backup._id} 
                    className="p-3 rounded-lg border border-border/50 hover-elevate space-y-2"
                    data-testid={`backup-history-${backup._id}`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <FiFile className="h-4 w-4 text-primary shrink-0" />
                        <span className="text-sm font-medium truncate">{backup.filename}</span>
                      </div>
                      <Badge variant="secondary" className="text-xs shrink-0 whitespace-nowrap">
                        {formatFileSize(backup.fileSize)}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <FiCalendar className="h-3 w-3 shrink-0" />
                      <span className="truncate">{format(new Date(backup.createdAt), "MMM d, yyyy 'at' h:mm a")}</span>
                    </div>
                    
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="outline" className="text-xs whitespace-nowrap">
                        <FiUsers className="h-3 w-3 mr-1 shrink-0" />
                        {backup.resellersCount}
                      </Badge>
                      <Badge variant="outline" className="text-xs whitespace-nowrap">
                        <FiKey className="h-3 w-3 mr-1 shrink-0" />
                        {backup.keysCount}
                      </Badge>
                      <Badge variant="outline" className="text-xs whitespace-nowrap">
                        <FiGift className="h-3 w-3 mr-1 shrink-0" />
                        {backup.tokensCount}
                      </Badge>
                      <Badge variant="outline" className="text-xs whitespace-nowrap">
                        <FiHardDrive className="h-3 w-3 mr-1 shrink-0" />
                        {backup.devicesCount}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Backup Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2 text-sm">
              <p className="text-muted-foreground">
                The backup includes all collections from your MongoDB Atlas database:
              </p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Admin accounts</li>
                <li>Reseller accounts and credits</li>
                <li>Generated keys and their status</li>
                <li>Referral tokens</li>
                <li>Device registrations</li>
                <li>App update configurations</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </main>

      <AdminNav />
    </div>
  );
}
