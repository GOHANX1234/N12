import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminNav } from "@/components/admin-nav";
import { FaHistory, FaUserShield, FaUserAlt, FaSync } from "react-icons/fa";
import { queryClient } from "@/lib/queryClient";
import { format } from "date-fns";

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
    case "deduct_credits":
      return "bg-orange-500/20 text-orange-400 border-orange-500/30";
    case "ban_reseller":
      return "bg-red-500/20 text-red-400 border-red-500/30";
    case "unban_reseller":
      return "bg-blue-500/20 text-blue-400 border-blue-500/30";
    case "create_token":
      return "bg-purple-500/20 text-purple-400 border-purple-500/30";
    case "delete_token":
      return "bg-red-500/20 text-red-400 border-red-500/30";
    case "generate_keys":
      return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
    case "delete_key":
      return "bg-orange-500/20 text-orange-400 border-orange-500/30";
    case "database_backup":
      return "bg-cyan-500/20 text-cyan-400 border-cyan-500/30";
    case "reset_key":
    case "reset_all_keys":
    case "admin_reset_key":
    case "admin_reset_all_keys":
      return "bg-indigo-500/20 text-indigo-400 border-indigo-500/30";
    case "pause_key":
    case "pause_all_keys":
    case "admin_pause_key":
    case "admin_pause_all_keys":
      return "bg-amber-500/20 text-amber-400 border-amber-500/30";
    case "unpause_key":
    case "unpause_all_keys":
    case "admin_unpause_key":
    case "admin_unpause_all_keys":
      return "bg-teal-500/20 text-teal-400 border-teal-500/30";
    case "admin_delete_key":
    case "admin_delete_all_keys":
      return "bg-rose-500/20 text-rose-400 border-rose-500/30";
    case "create_update":
      return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
    case "edit_update":
      return "bg-sky-500/20 text-sky-400 border-sky-500/30";
    case "delete_update":
      return "bg-pink-500/20 text-pink-400 border-pink-500/30";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function formatAction(action: string): string {
  return action.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

export default function AdminLogs() {
  const { data, isLoading, refetch } = useQuery<{ success: boolean; logs: AuditLog[] }>({
    queryKey: ["/api/admin/logs"],
  });

  const logs = data?.logs || [];

  return (
    <div className="flex flex-col min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-gradient-to-r from-card via-card/98 to-card backdrop-blur-xl border-b border-border/50 shadow-sm">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 via-blue-500/80 to-blue-500/60 flex items-center justify-center shadow-lg shadow-blue-500/20">
                <FaHistory className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold">Audit Logs</h1>
                <p className="text-[10px] text-muted-foreground font-medium tracking-wide">Track all system activities</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="icon"
              className="rounded-xl h-10 w-10 border-border/50 hover:bg-muted/50"
              onClick={() => {
                queryClient.invalidateQueries({ queryKey: ["/api/admin/logs"] });
                refetch();
              }}
              data-testid="button-refresh-logs"
            >
              <FaSync className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>
      <div className="flex-1 p-4 space-y-4">

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="h-4 bg-muted rounded w-1/3 mb-2" />
                  <div className="h-3 bg-muted rounded w-2/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : logs.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <FaHistory className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No audit logs found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {logs.map((log) => (
              <Card key={log._id} data-testid={`log-entry-${log._id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      {log.userType === "admin" ? (
                        <FaUserShield className="h-4 w-4 text-primary" />
                      ) : (
                        <FaUserAlt className="h-4 w-4 text-muted-foreground" />
                      )}
                      <Badge
                        variant="outline"
                        className={`text-xs ${getActionColor(log.action)}`}
                      >
                        {formatAction(log.action)}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {format(new Date(log.createdAt), "MMM d, h:mm a")}
                    </span>
                  </div>
                  <p className="text-sm text-foreground">{log.details}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="secondary" className="text-xs">
                      {log.userType.toUpperCase()}
                    </Badge>
                    {log.ipAddress && (
                      <span className="text-xs text-muted-foreground">
                        IP: {log.ipAddress}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      
      <AdminNav />
    </div>
  );
}
