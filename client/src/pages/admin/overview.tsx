import { useQuery } from "@tanstack/react-query";
import { FiUsers, FiKey, FiDollarSign, FiActivity, FiTrendingUp, FiZap, FiShield, FiUser } from "react-icons/fi";
import { FaHistory } from "react-icons/fa";
import { AdminNav } from "@/components/admin-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminAuth } from "@/lib/auth";
import { format } from "date-fns";
import { Link } from "wouter";

interface OverviewStats {
  totalResellers: number;
  activeResellers: number;
  totalKeys: number;
  activeKeys: number;
  totalCredentials: number;
  activeCredentials: number;
  totalCreditsDistributed: number;
  keysGeneratedToday: number;
}

interface AuditLog {
  _id: string;
  userId: string;
  userType: "admin" | "reseller";
  action: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

function getActionColor(action: string): string {
  switch (action) {
    case "add_credits":
      return "bg-green-500/20 text-green-400 border-green-500/30";
    case "ban_reseller":
      return "bg-red-500/20 text-red-400 border-red-500/30";
    case "unban_reseller":
      return "bg-blue-500/20 text-blue-400 border-blue-500/30";
    case "create_token":
      return "bg-purple-500/20 text-purple-400 border-purple-500/30";
    case "generate_keys":
      return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
    case "delete_key":
    case "delete_token":
      return "bg-orange-500/20 text-orange-400 border-orange-500/30";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function formatAction(action: string): string {
  return action.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

export default function AdminOverview() {
  const { admin } = useAdminAuth();

  const { data: stats, isLoading } = useQuery<OverviewStats>({
    queryKey: ["/api/admin/stats"],
    refetchInterval: 10000,
  });

  const { data: recentLogsData, isLoading: logsLoading } = useQuery<{ success: boolean; logs: AuditLog[] }>({
    queryKey: ["/api/admin/logs/recent"],
    refetchInterval: 10000,
  });

  const recentLogs = recentLogsData?.logs || [];

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-gradient-to-r from-card via-card/98 to-card backdrop-blur-xl border-b border-border/50 shadow-sm">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary via-primary/80 to-primary/60 flex items-center justify-center shadow-lg shadow-primary/20">
                <span className="text-primary-foreground font-bold text-sm">XZ</span>
              </div>
              <div>
                <h1 className="text-lg font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">XZOD MOD</h1>
                <p className="text-[10px] text-muted-foreground font-medium tracking-wide uppercase">Admin Panel</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-semibold">{admin?.username}</p>
                <p className="text-[10px] text-muted-foreground font-medium tracking-wide">Administrator</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center border border-primary/20">
                <span className="text-primary font-semibold text-xs">{admin?.username?.charAt(0).toUpperCase()}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-4">
        <div className="space-y-2">
          <h2 className="text-lg font-semibold">Dashboard Overview</h2>
          <p className="text-sm text-muted-foreground">Real-time system statistics</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {isLoading ? (
            <>
              {[...Array(6)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-8 w-16 mb-2" />
                    <Skeleton className="h-4 w-24" />
                  </CardContent>
                </Card>
              ))}
            </>
          ) : (
            <>
              <Card className="border-primary/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <FiUsers className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.totalResellers || 0}</p>
                      <p className="text-xs text-muted-foreground">Total Resellers</p>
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
                      <p className="text-2xl font-bold">{stats?.activeResellers || 0}</p>
                      <p className="text-xs text-muted-foreground">Active Resellers</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-blue-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-500/10">
                      <FiKey className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.totalKeys || 0}</p>
                      <p className="text-xs text-muted-foreground">Total Keys</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-cyan-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-cyan-500/10">
                      <FiUser className="h-5 w-5 text-cyan-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.totalCredentials || 0}</p>
                      <p className="text-xs text-muted-foreground">Total Credentials</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-yellow-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-yellow-500/10">
                      <FiZap className="h-5 w-5 text-yellow-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{(stats?.activeKeys || 0) + (stats?.activeCredentials || 0)}</p>
                      <p className="text-xs text-muted-foreground">Active Items</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-purple-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-purple-500/10">
                      <FiDollarSign className="h-5 w-5 text-purple-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.totalCreditsDistributed || 0}</p>
                      <p className="text-xs text-muted-foreground">Credits Given</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-orange-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-orange-500/10">
                      <FiTrendingUp className="h-5 w-5 text-orange-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.keysGeneratedToday || 0}</p>
                      <p className="text-xs text-muted-foreground">Keys Today</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FaHistory className="h-4 w-4 text-blue-500" />
              Recent Activity
            </CardTitle>
            <Link href="/admin/logs">
              <Badge variant="outline" className="text-xs cursor-pointer hover-elevate">
                View All
              </Badge>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {logsLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <Skeleton className="h-4 w-1/3 mb-1" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                ))}
              </div>
            ) : recentLogs.length === 0 ? (
              <div className="py-4 text-center">
                <FaHistory className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                <p className="text-sm text-muted-foreground">No recent activity</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentLogs.map((log) => (
                  <div key={log._id} className="flex items-start gap-2" data-testid={`recent-log-${log._id}`}>
                    <div className="mt-0.5">
                      {log.userType === "admin" ? (
                        <FiShield className="h-3.5 w-3.5 text-primary" />
                      ) : (
                        <FiUser className="h-3.5 w-3.5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className={`text-[10px] ${getActionColor(log.action)}`}>
                          {formatAction(log.action)}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">
                          {format(new Date(log.createdAt), "MMM d, h:mm a")}
                        </span>
                      </div>
                      <p className="text-xs text-foreground/80 mt-0.5 truncate">{log.details}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <AdminNav />
    </div>
  );
}
