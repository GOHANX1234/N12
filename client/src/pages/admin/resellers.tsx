import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  FiSearch, FiPlus, FiMinus, FiKey, FiUserX, FiUserCheck, FiLoader, 
  FiChevronDown, FiChevronUp, FiUsers, FiRefreshCw, FiPause, FiPlay, 
  FiTrash2, FiCopy, FiCheck, FiSmartphone, FiFilter, FiInfo, FiX, FiUser
} from "react-icons/fi";
import { AdminNav } from "@/components/admin-nav";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Reseller, Key, UserCredential } from "@shared/schema";

interface ResellerWithKeys extends Reseller {
  keys?: Key[];
  keyCount?: number;
  credentialCount?: number;
}

type ActiveTab = "keys" | "credentials";

export default function AdminResellers() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [expandedReseller, setExpandedReseller] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("keys");
  const [creditDialog, setCreditDialog] = useState<{ open: boolean; resellerId: string; username: string; mode: 'add' | 'deduct'; currentCredits: number } | null>(null);
  const [creditAmount, setCreditAmount] = useState("");
  const [keyStatusFilter, setKeyStatusFilter] = useState<string>("all");
  const [keyGameFilter, setKeyGameFilter] = useState<string>("all");
  const [credStatusFilter, setCredStatusFilter] = useState<string>("all");
  const [credGameFilter, setCredGameFilter] = useState<string>("all");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  
  const [deleteKeyDialog, setDeleteKeyDialog] = useState<{ open: boolean; resellerId: string; keyId: string; keyValue: string } | null>(null);
  const [resetKeyDialog, setResetKeyDialog] = useState<{ open: boolean; resellerId: string; keyId: string; keyValue: string; deviceCount: number } | null>(null);
  const [pauseKeyDialog, setPauseKeyDialog] = useState<{ open: boolean; resellerId: string; keyId: string; keyValue: string } | null>(null);
  const [unpauseKeyDialog, setUnpauseKeyDialog] = useState<{ open: boolean; resellerId: string; keyId: string; keyValue: string } | null>(null);
  
  const [deleteCredDialog, setDeleteCredDialog] = useState<{ open: boolean; resellerId: string; credId: string; username: string } | null>(null);
  const [resetCredDialog, setResetCredDialog] = useState<{ open: boolean; resellerId: string; credId: string; username: string; deviceCount: number } | null>(null);
  const [pauseCredDialog, setPauseCredDialog] = useState<{ open: boolean; resellerId: string; credId: string; username: string } | null>(null);
  const [unpauseCredDialog, setUnpauseCredDialog] = useState<{ open: boolean; resellerId: string; credId: string; username: string } | null>(null);
  
  const [bulkActionDialog, setBulkActionDialog] = useState<{ open: boolean; resellerId: string; username: string; action: 'resetAll' | 'pauseAll' | 'unpauseAll' | 'deleteAll'; type: 'keys' | 'credentials' } | null>(null);
  const [keyDetailsDialog, setKeyDetailsDialog] = useState<{ open: boolean; key: Key } | null>(null);
  const [credDetailsDialog, setCredDetailsDialog] = useState<{ open: boolean; credential: UserCredential } | null>(null);
  const [banDialog, setBanDialog] = useState<{ open: boolean; resellerId: string; username: string; isBanned: boolean } | null>(null);

  const { data: resellers, isLoading } = useQuery<ResellerWithKeys[]>({
    queryKey: ["/api/admin/resellers"],
    refetchInterval: 5000,
  });

  const { data: resellerKeys, isLoading: keysLoading } = useQuery<Key[]>({
    queryKey: ["/api/admin/resellers", expandedReseller, "all-keys"],
    enabled: !!expandedReseller,
    refetchInterval: 3000,
  });

  const { data: resellerCredentials, isLoading: credsLoading } = useQuery<UserCredential[]>({
    queryKey: ["/api/admin/resellers", expandedReseller, "all-credentials"],
    enabled: !!expandedReseller,
    refetchInterval: 3000,
  });

  const addCreditsMutation = useMutation({
    mutationFn: async ({ resellerId, amount }: { resellerId: string; amount: number }) => {
      return apiRequest("POST", `/api/admin/resellers/${resellerId}/credits`, { amount });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers"] });
      toast({ title: "Credits Added", description: "Credits have been added successfully" });
      setCreditDialog(null);
      setCreditAmount("");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deductCreditsMutation = useMutation({
    mutationFn: async ({ resellerId, amount }: { resellerId: string; amount: number }) => {
      return apiRequest("POST", `/api/admin/resellers/${resellerId}/deduct-credits`, { amount });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers"] });
      toast({ title: "Credits Deducted", description: "Credits have been deducted successfully" });
      setCreditDialog(null);
      setCreditAmount("");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const toggleBanMutation = useMutation({
    mutationFn: async ({ resellerId, ban }: { resellerId: string; ban: boolean }) => {
      return apiRequest("POST", `/api/admin/resellers/${resellerId}/ban`, { ban });
    },
    onSuccess: (_, { ban }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers"] });
      toast({
        title: ban ? "Reseller Banned" : "Reseller Unbanned",
        description: ban ? "The reseller has been suspended" : "The reseller has been reactivated",
      });
      setBanDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetKeyMutation = useMutation({
    mutationFn: async ({ resellerId, keyId }: { resellerId: string; keyId: string }) => {
      return apiRequest<{ success: boolean; devicesRemoved: number }>("POST", `/api/admin/resellers/${resellerId}/keys/${keyId}/reset`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-keys"] });
      toast({ title: "Key Reset", description: `Cleared ${data?.devicesRemoved ?? 0} device(s)` });
      setResetKeyDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const pauseKeyMutation = useMutation({
    mutationFn: async ({ resellerId, keyId }: { resellerId: string; keyId: string }) => {
      return apiRequest("POST", `/api/admin/resellers/${resellerId}/keys/${keyId}/pause`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-keys"] });
      toast({ title: "Key Paused", description: "Key has been paused successfully" });
      setPauseKeyDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const unpauseKeyMutation = useMutation({
    mutationFn: async ({ resellerId, keyId }: { resellerId: string; keyId: string }) => {
      return apiRequest<{ success: boolean; daysAdded: number }>("POST", `/api/admin/resellers/${resellerId}/keys/${keyId}/unpause`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-keys"] });
      const daysAdded = data?.daysAdded ?? 0;
      toast({ 
        title: "Key Unpaused", 
        description: daysAdded > 0 ? `Key is active. ${daysAdded} day(s) added back to expiry.` : "Key is now active."
      });
      setUnpauseKeyDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteKeyMutation = useMutation({
    mutationFn: async ({ resellerId, keyId }: { resellerId: string; keyId: string }) => {
      return apiRequest("DELETE", `/api/admin/resellers/${resellerId}/keys/${keyId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-keys"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers"] });
      toast({ title: "Key Deleted", description: "Key has been deleted successfully" });
      setDeleteKeyDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetAllKeysMutation = useMutation({
    mutationFn: async ({ resellerId }: { resellerId: string }) => {
      return apiRequest<{ success: boolean; keysReset: number; devicesRemoved: number }>("POST", `/api/admin/resellers/${resellerId}/keys/reset-all`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-keys"] });
      toast({ title: "All Keys Reset", description: `${data?.keysReset ?? 0} key(s) reset, ${data?.devicesRemoved ?? 0} device(s) cleared` });
      setBulkActionDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const pauseAllKeysMutation = useMutation({
    mutationFn: async ({ resellerId }: { resellerId: string }) => {
      return apiRequest<{ success: boolean; keysPaused: number }>("POST", `/api/admin/resellers/${resellerId}/keys/pause-all`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-keys"] });
      toast({ title: "All Keys Paused", description: `${data?.keysPaused ?? 0} key(s) paused` });
      setBulkActionDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const unpauseAllKeysMutation = useMutation({
    mutationFn: async ({ resellerId }: { resellerId: string }) => {
      return apiRequest<{ success: boolean; keysUnpaused: number }>("POST", `/api/admin/resellers/${resellerId}/keys/unpause-all`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-keys"] });
      toast({ title: "All Keys Unpaused", description: `${data?.keysUnpaused ?? 0} key(s) unpaused` });
      setBulkActionDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteAllKeysMutation = useMutation({
    mutationFn: async ({ resellerId }: { resellerId: string }) => {
      return apiRequest<{ success: boolean; keysDeleted: number }>("DELETE", `/api/admin/resellers/${resellerId}/keys`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-keys"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers"] });
      toast({ title: "All Keys Deleted", description: `${data?.keysDeleted ?? 0} key(s) deleted` });
      setBulkActionDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetCredMutation = useMutation({
    mutationFn: async ({ resellerId, credId }: { resellerId: string; credId: string }) => {
      return apiRequest<{ success: boolean; devicesRemoved: number }>("POST", `/api/admin/resellers/${resellerId}/credentials/${credId}/reset`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-credentials"] });
      toast({ title: "Credential Reset", description: `Cleared ${data?.devicesRemoved ?? 0} device(s)` });
      setResetCredDialog(null);
    },
    onError: (error: Error) => { toast({ title: "Error", description: error.message, variant: "destructive" }); },
  });

  const pauseCredMutation = useMutation({
    mutationFn: async ({ resellerId, credId }: { resellerId: string; credId: string }) => {
      return apiRequest("POST", `/api/admin/resellers/${resellerId}/credentials/${credId}/pause`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-credentials"] });
      toast({ title: "Credential Paused", description: "Credential has been paused" });
      setPauseCredDialog(null);
    },
    onError: (error: Error) => { toast({ title: "Error", description: error.message, variant: "destructive" }); },
  });

  const unpauseCredMutation = useMutation({
    mutationFn: async ({ resellerId, credId }: { resellerId: string; credId: string }) => {
      return apiRequest<{ success: boolean; daysAdded: number }>("POST", `/api/admin/resellers/${resellerId}/credentials/${credId}/unpause`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-credentials"] });
      toast({ title: "Credential Unpaused", description: `Credential is active. ${data?.daysAdded ?? 0} day(s) added.` });
      setUnpauseCredDialog(null);
    },
    onError: (error: Error) => { toast({ title: "Error", description: error.message, variant: "destructive" }); },
  });

  const deleteCredMutation = useMutation({
    mutationFn: async ({ resellerId, credId }: { resellerId: string; credId: string }) => {
      return apiRequest("DELETE", `/api/admin/resellers/${resellerId}/credentials/${credId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-credentials"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers"] });
      toast({ title: "Credential Deleted", description: "Credential has been deleted" });
      setDeleteCredDialog(null);
    },
    onError: (error: Error) => { toast({ title: "Error", description: error.message, variant: "destructive" }); },
  });

  const resetAllCredsMutation = useMutation({
    mutationFn: async ({ resellerId }: { resellerId: string }) => {
      return apiRequest<{ success: boolean; credentialsReset: number; devicesRemoved: number }>("POST", `/api/admin/resellers/${resellerId}/credentials/reset-all`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-credentials"] });
      toast({ title: "All Credentials Reset", description: `${data?.credentialsReset ?? 0} credential(s) reset, ${data?.devicesRemoved ?? 0} device(s) cleared` });
      setBulkActionDialog(null);
    },
    onError: (error: Error) => { toast({ title: "Error", description: error.message, variant: "destructive" }); },
  });

  const pauseAllCredsMutation = useMutation({
    mutationFn: async ({ resellerId }: { resellerId: string }) => {
      return apiRequest<{ success: boolean; credentialsPaused: number }>("POST", `/api/admin/resellers/${resellerId}/credentials/pause-all`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-credentials"] });
      toast({ title: "All Credentials Paused", description: `${data?.credentialsPaused ?? 0} credential(s) paused` });
      setBulkActionDialog(null);
    },
    onError: (error: Error) => { toast({ title: "Error", description: error.message, variant: "destructive" }); },
  });

  const unpauseAllCredsMutation = useMutation({
    mutationFn: async ({ resellerId }: { resellerId: string }) => {
      return apiRequest<{ success: boolean; credentialsUnpaused: number }>("POST", `/api/admin/resellers/${resellerId}/credentials/unpause-all`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-credentials"] });
      toast({ title: "All Credentials Unpaused", description: `${data?.credentialsUnpaused ?? 0} credential(s) unpaused` });
      setBulkActionDialog(null);
    },
    onError: (error: Error) => { toast({ title: "Error", description: error.message, variant: "destructive" }); },
  });

  const deleteAllCredsMutation = useMutation({
    mutationFn: async ({ resellerId }: { resellerId: string }) => {
      return apiRequest<{ success: boolean; credentialsDeleted: number }>("DELETE", `/api/admin/resellers/${resellerId}/credentials`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers", expandedReseller, "all-credentials"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/resellers"] });
      toast({ title: "All Credentials Deleted", description: `${data?.credentialsDeleted ?? 0} credential(s) deleted` });
      setBulkActionDialog(null);
    },
    onError: (error: Error) => { toast({ title: "Error", description: error.message, variant: "destructive" }); },
  });

  const filteredResellers = resellers?.filter(
    (r) => r.username.toLowerCase().includes(search.toLowerCase())
  );

  const isKeyExpired = (key: Key) => {
    if (!key.expiresAt) return false;
    return new Date(key.expiresAt) < new Date();
  };

  const getKeyStatus = (key: Key): 'active' | 'unused' | 'paused' | 'expired' => {
    if (key.isPaused) return "paused";
    if (isKeyExpired(key)) return "expired";
    if (!key.activatedAt) return "unused";
    return "active";
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="text-xs bg-green-500/20 text-green-600 border-green-500/30">Active</Badge>;
      case "unused":
        return <Badge variant="secondary" className="text-xs bg-blue-500/20 text-blue-600 border-blue-500/30">Unused</Badge>;
      case "paused":
        return <Badge variant="outline" className="text-xs bg-yellow-500/20 text-yellow-600 border-yellow-500/30">Paused</Badge>;
      case "expired":
        return <Badge variant="destructive" className="text-xs">Expired</Badge>;
      default:
        return <Badge variant="secondary" className="text-xs">Unknown</Badge>;
    }
  };

  const filteredKeys = resellerKeys?.filter((key) => {
    const status = getKeyStatus(key);
    const matchesStatus = keyStatusFilter === "all" || status === keyStatusFilter;
    const matchesGame = keyGameFilter === "all" || key.game === keyGameFilter;
    return matchesStatus && matchesGame;
  });

  const copyKey = async (keyValue: string) => {
    await navigator.clipboard.writeText(keyValue);
    setCopiedKey(keyValue);
    setTimeout(() => setCopiedKey(null), 2000);
    toast({ title: "Copied", description: "Key copied to clipboard" });
  };

  const formatDate = (date: string | Date | null | undefined) => {
    if (!date) return "Not activated";
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDateTime = (date: string | Date | null | undefined) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getRemainingDays = (expiresAt: string | Date | null | undefined) => {
    if (!expiresAt) return null;
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const keysWithDevices = filteredKeys?.filter(k => k.deviceIds && k.deviceIds.length > 0) || [];
  const pausedKeys = filteredKeys?.filter(k => k.isPaused) || [];
  const activeKeys = filteredKeys?.filter(k => !k.isPaused && !isKeyExpired(k)) || [];

  const isCredExpired = (cred: UserCredential) => {
    if (!cred.expiresAt) return false;
    return new Date(cred.expiresAt) < new Date();
  };

  const getCredStatus = (cred: UserCredential): 'active' | 'unused' | 'paused' | 'expired' => {
    if (cred.isPaused) return "paused";
    if (isCredExpired(cred)) return "expired";
    if (!cred.activatedAt) return "unused";
    return "active";
  };

  const filteredCredentials = resellerCredentials?.filter((cred) => {
    const status = getCredStatus(cred);
    const matchesStatus = credStatusFilter === "all" || status === credStatusFilter;
    const matchesGame = credGameFilter === "all" || cred.game === credGameFilter;
    return matchesStatus && matchesGame;
  });

  const credsWithDevices = filteredCredentials?.filter(c => c.deviceIds && c.deviceIds.length > 0) || [];
  const pausedCreds = filteredCredentials?.filter(c => c.isPaused) || [];
  const activeCreds = filteredCredentials?.filter(c => !c.isPaused && !isCredExpired(c)) || [];

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-gradient-to-r from-card via-card/98 to-card backdrop-blur-xl border-b border-border/50 shadow-sm">
        <div className="px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 via-purple-500/80 to-purple-500/60 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <FiUsers className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Manage Resellers</h1>
              <p className="text-[10px] text-muted-foreground font-medium tracking-wide">
                {filteredResellers?.length || 0} reseller(s) • Full control access
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-4">
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resellers..."
            className="pl-10 h-10 bg-muted/50"
            data-testid="input-search-resellers"
          />
        </div>

        <div className="space-y-3">
          {isLoading ? (
            [...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <Skeleton className="h-6 w-32 mb-2" />
                  <Skeleton className="h-4 w-48" />
                </CardContent>
              </Card>
            ))
          ) : filteredResellers?.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">No resellers found</p>
              </CardContent>
            </Card>
          ) : (
            filteredResellers?.map((reseller) => (
              <Card key={reseller._id} className={`overflow-hidden transition-all ${expandedReseller === reseller._id ? 'ring-2 ring-primary/20' : ''}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold truncate">{reseller.username}</h3>
                        {reseller.isBanned ? (
                          <Badge variant="destructive" className="text-xs">Banned</Badge>
                        ) : (
                          <Badge variant="secondary" className="text-xs bg-green-500/10 text-green-500">Active</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1">
                          Credits: <span className="font-medium text-primary">{reseller.credits}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          Keys: <span className="font-medium">{reseller.keyCount || 0}</span>
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setExpandedReseller(expandedReseller === reseller._id ? null : reseller._id)}
                      data-testid={`button-expand-${reseller._id}`}
                    >
                      {expandedReseller === reseller._id ? (
                        <FiChevronUp className="h-4 w-4" />
                      ) : (
                        <FiChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                  </div>

                  <div className="flex gap-2 mt-3 flex-wrap">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-green-600 border-green-600/30"
                      onClick={() => setCreditDialog({ open: true, resellerId: reseller._id, username: reseller.username, mode: 'add', currentCredits: reseller.credits })}
                      data-testid={`button-add-credits-${reseller._id}`}
                    >
                      <FiPlus className="h-3 w-3 mr-1" />
                      Add
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-orange-600 border-orange-600/30"
                      onClick={() => setCreditDialog({ open: true, resellerId: reseller._id, username: reseller.username, mode: 'deduct', currentCredits: reseller.credits })}
                      data-testid={`button-deduct-credits-${reseller._id}`}
                    >
                      <FiMinus className="h-3 w-3 mr-1" />
                      Deduct
                    </Button>
                    <Button
                      size="sm"
                      variant={reseller.isBanned ? "default" : "destructive"}
                      onClick={() => setBanDialog({ open: true, resellerId: reseller._id, username: reseller.username, isBanned: reseller.isBanned })}
                      data-testid={`button-ban-${reseller._id}`}
                    >
                      {reseller.isBanned ? (
                        <>
                          <FiUserCheck className="h-3 w-3 mr-1" />
                          Unban
                        </>
                      ) : (
                        <>
                          <FiUserX className="h-3 w-3 mr-1" />
                          Ban
                        </>
                      )}
                    </Button>
                  </div>

                  {expandedReseller === reseller._id && (
                    <div className="mt-4 pt-4 border-t border-border">
                      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ActiveTab)} className="w-full">
                        <TabsList className="w-full mb-3">
                          <TabsTrigger value="keys" className="flex-1 gap-1" data-testid={`tab-keys-${reseller._id}`}>
                            <FiKey className="h-3.5 w-3.5" />
                            Keys ({resellerKeys?.length || 0})
                          </TabsTrigger>
                          <TabsTrigger value="credentials" className="flex-1 gap-1" data-testid={`tab-credentials-${reseller._id}`}>
                            <FiUser className="h-3.5 w-3.5" />
                            Credentials ({resellerCredentials?.length || 0})
                          </TabsTrigger>
                        </TabsList>
                        
                        <TabsContent value="keys">
                      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                        <h4 className="text-sm font-semibold flex items-center gap-2">
                          <FiKey className="h-4 w-4 text-primary" />
                          Manage Keys ({resellerKeys?.length || 0})
                        </h4>
                        <div className="flex gap-1 flex-wrap">
                          {pausedKeys.length > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs text-green-600 border-green-600/30"
                              onClick={() => setBulkActionDialog({ open: true, resellerId: reseller._id, username: reseller.username, action: 'unpauseAll', type: 'keys' })}
                              data-testid={`button-unpause-all-${reseller._id}`}
                            >
                              <FiPlay className="h-3 w-3 mr-1" />
                              <span className="hidden sm:inline">Unpause All</span>
                              <span className="sm:hidden">Resume</span>
                            </Button>
                          )}
                          {activeKeys.length > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs text-yellow-600 border-yellow-600/30"
                              onClick={() => setBulkActionDialog({ open: true, resellerId: reseller._id, username: reseller.username, action: 'pauseAll', type: 'keys' })}
                              data-testid={`button-pause-all-${reseller._id}`}
                            >
                              <FiPause className="h-3 w-3 mr-1" />
                              <span className="hidden sm:inline">Pause All</span>
                              <span className="sm:hidden">Pause</span>
                            </Button>
                          )}
                          {keysWithDevices.length > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs text-blue-600 border-blue-600/30"
                              onClick={() => setBulkActionDialog({ open: true, resellerId: reseller._id, username: reseller.username, action: 'resetAll', type: 'keys' })}
                              data-testid={`button-reset-all-${reseller._id}`}
                            >
                              <FiRefreshCw className="h-3 w-3 mr-1" />
                              <span className="hidden sm:inline">Reset All</span>
                              <span className="sm:hidden">Reset</span>
                            </Button>
                          )}
                          {(resellerKeys?.length ?? 0) > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs text-red-600 border-red-600/30"
                              onClick={() => setBulkActionDialog({ open: true, resellerId: reseller._id, username: reseller.username, action: 'deleteAll', type: 'keys' })}
                              data-testid={`button-delete-all-${reseller._id}`}
                            >
                              <FiTrash2 className="h-3 w-3 mr-1" />
                              <span className="hidden sm:inline">Delete All</span>
                              <span className="sm:hidden">Delete</span>
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2 mb-3">
                        <Select value={keyStatusFilter} onValueChange={setKeyStatusFilter}>
                          <SelectTrigger className="h-8 flex-1 text-xs" data-testid="filter-key-status">
                            <FiFilter className="h-3 w-3 mr-1" />
                            <SelectValue placeholder="Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="unused">Unused</SelectItem>
                            <SelectItem value="paused">Paused</SelectItem>
                            <SelectItem value="expired">Expired</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={keyGameFilter} onValueChange={setKeyGameFilter}>
                          <SelectTrigger className="h-8 flex-1 text-xs" data-testid="filter-key-game">
                            <SelectValue placeholder="Game" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Games</SelectItem>
                            <SelectItem value="FREE_FIRE">FREE FIRE</SelectItem>
                            <SelectItem value="BGMI">BGMI</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {keysLoading ? (
                        <div className="space-y-2">
                          {[...Array(3)].map((_, i) => (
                            <Skeleton key={i} className="h-16 w-full" />
                          ))}
                        </div>
                      ) : filteredKeys?.length === 0 ? (
                        <div className="p-4 text-center text-muted-foreground text-sm bg-muted/30 rounded-md">
                          {resellerKeys?.length === 0 ? "No keys generated yet" : "No keys match the filters"}
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                          {filteredKeys?.map((key) => {
                            const status = getKeyStatus(key);
                            const hasDevices = key.deviceIds && key.deviceIds.length > 0;
                            const isPaused = key.isPaused;
                            const remainingDays = getRemainingDays(key.expiresAt);
                            
                            return (
                              <Card key={key._id} className={`${status === "expired" ? "opacity-60" : ""} ${isPaused ? "border-yellow-500/30" : ""}`}>
                                <CardContent className="p-3">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2">
                                        <code className={`text-xs font-mono truncate ${isPaused ? "text-yellow-600" : "text-primary"}`}>
                                          {key.keyValue}
                                        </code>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-5 w-5"
                                          onClick={() => copyKey(key.keyValue)}
                                        >
                                          {copiedKey === key.keyValue ? (
                                            <FiCheck className="h-3 w-3 text-green-500" />
                                          ) : (
                                            <FiCopy className="h-3 w-3" />
                                          )}
                                        </Button>
                                      </div>
                                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                        <Badge variant="outline" className={`text-[10px] ${key.game === 'FREE_FIRE' ? 'bg-orange-500/10 text-orange-600 border-orange-500/30' : 'bg-blue-500/10 text-blue-600 border-blue-500/30'}`}>
                                          {key.game}
                                        </Badge>
                                        {getStatusBadge(status)}
                                        <Badge variant="secondary" className="text-[10px]">
                                          {key.expiryDays}d
                                        </Badge>
                                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                          <FiSmartphone className="h-2.5 w-2.5" />
                                          {key.deviceIds?.length || 0}/{key.deviceLimit}
                                        </span>
                                      </div>
                                      {key.expiresAt && status !== 'unused' && (
                                        <p className="text-[10px] text-muted-foreground mt-1">
                                          {status === 'expired' ? 'Expired' : `${remainingDays} day(s) left`} • {formatDate(key.expiresAt)}
                                        </p>
                                      )}
                                    </div>
                                    <div className="flex gap-0.5">
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7"
                                        onClick={() => setKeyDetailsDialog({ open: true, key })}
                                        title="Details"
                                      >
                                        <FiInfo className="h-3.5 w-3.5" />
                                      </Button>
                                      {isPaused ? (
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-7 w-7 text-green-500"
                                          onClick={() => setUnpauseKeyDialog({ open: true, resellerId: reseller._id, keyId: key._id, keyValue: key.keyValue })}
                                          title="Unpause"
                                        >
                                          <FiPlay className="h-3.5 w-3.5" />
                                        </Button>
                                      ) : (
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-7 w-7 text-yellow-500"
                                          onClick={() => setPauseKeyDialog({ open: true, resellerId: reseller._id, keyId: key._id, keyValue: key.keyValue })}
                                          title="Pause"
                                        >
                                          <FiPause className="h-3.5 w-3.5" />
                                        </Button>
                                      )}
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className={`h-7 w-7 ${hasDevices ? "text-blue-500" : "text-muted-foreground"}`}
                                        onClick={() => setResetKeyDialog({ open: true, resellerId: reseller._id, keyId: key._id, keyValue: key.keyValue, deviceCount: key.deviceIds?.length || 0 })}
                                        disabled={!hasDevices}
                                        title="Reset"
                                      >
                                        <FiRefreshCw className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 text-destructive"
                                        onClick={() => setDeleteKeyDialog({ open: true, resellerId: reseller._id, keyId: key._id, keyValue: key.keyValue })}
                                        title="Delete"
                                      >
                                        <FiTrash2 className="h-3.5 w-3.5" />
                                      </Button>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      )}
                        </TabsContent>
                        
                        <TabsContent value="credentials">
                          <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                            <h4 className="text-sm font-semibold flex items-center gap-2">
                              <FiUser className="h-4 w-4 text-primary" />
                              Manage Credentials ({resellerCredentials?.length || 0})
                            </h4>
                            <div className="flex gap-1 flex-wrap">
                              {pausedCreds.length > 0 && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs text-green-600 border-green-600/30"
                                  onClick={() => setBulkActionDialog({ open: true, resellerId: reseller._id, username: reseller.username, action: 'unpauseAll', type: 'credentials' })}
                                  data-testid={`button-cred-unpause-all-${reseller._id}`}
                                >
                                  <FiPlay className="h-3 w-3 mr-1" />
                                  <span className="hidden sm:inline">Unpause All</span>
                                  <span className="sm:hidden">Resume</span>
                                </Button>
                              )}
                              {activeCreds.length > 0 && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs text-yellow-600 border-yellow-600/30"
                                  onClick={() => setBulkActionDialog({ open: true, resellerId: reseller._id, username: reseller.username, action: 'pauseAll', type: 'credentials' })}
                                  data-testid={`button-cred-pause-all-${reseller._id}`}
                                >
                                  <FiPause className="h-3 w-3 mr-1" />
                                  <span className="hidden sm:inline">Pause All</span>
                                  <span className="sm:hidden">Pause</span>
                                </Button>
                              )}
                              {credsWithDevices.length > 0 && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs text-blue-600 border-blue-600/30"
                                  onClick={() => setBulkActionDialog({ open: true, resellerId: reseller._id, username: reseller.username, action: 'resetAll', type: 'credentials' })}
                                  data-testid={`button-cred-reset-all-${reseller._id}`}
                                >
                                  <FiRefreshCw className="h-3 w-3 mr-1" />
                                  <span className="hidden sm:inline">Reset All</span>
                                  <span className="sm:hidden">Reset</span>
                                </Button>
                              )}
                              {(resellerCredentials?.length ?? 0) > 0 && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs text-red-600 border-red-600/30"
                                  onClick={() => setBulkActionDialog({ open: true, resellerId: reseller._id, username: reseller.username, action: 'deleteAll', type: 'credentials' })}
                                  data-testid={`button-cred-delete-all-${reseller._id}`}
                                >
                                  <FiTrash2 className="h-3 w-3 mr-1" />
                                  <span className="hidden sm:inline">Delete All</span>
                                  <span className="sm:hidden">Delete</span>
                                </Button>
                              )}
                            </div>
                          </div>

                          <div className="flex gap-2 mb-3">
                            <Select value={credStatusFilter} onValueChange={setCredStatusFilter}>
                              <SelectTrigger className="h-8 flex-1 text-xs" data-testid="filter-cred-status">
                                <FiFilter className="h-3 w-3 mr-1" />
                                <SelectValue placeholder="Status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="unused">Unused</SelectItem>
                                <SelectItem value="paused">Paused</SelectItem>
                                <SelectItem value="expired">Expired</SelectItem>
                              </SelectContent>
                            </Select>
                            <Select value={credGameFilter} onValueChange={setCredGameFilter}>
                              <SelectTrigger className="h-8 flex-1 text-xs" data-testid="filter-cred-game">
                                <SelectValue placeholder="Game" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Games</SelectItem>
                                <SelectItem value="FREE_FIRE">FREE FIRE</SelectItem>
                                <SelectItem value="BGMI">BGMI</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          {credsLoading ? (
                            <div className="space-y-2">
                              {[...Array(3)].map((_, i) => (
                                <Skeleton key={i} className="h-16 w-full" />
                              ))}
                            </div>
                          ) : filteredCredentials?.length === 0 ? (
                            <div className="p-4 text-center text-muted-foreground text-sm bg-muted/30 rounded-md">
                              {resellerCredentials?.length === 0 ? "No credentials generated yet" : "No credentials match the filters"}
                            </div>
                          ) : (
                            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                              {filteredCredentials?.map((cred) => {
                                const status = getCredStatus(cred);
                                const hasDevices = cred.deviceIds && cred.deviceIds.length > 0;
                                const isPaused = cred.isPaused;
                                const remainingDays = getRemainingDays(cred.expiresAt);
                                
                                return (
                                  <Card key={cred._id} className={`${status === "expired" ? "opacity-60" : ""} ${isPaused ? "border-yellow-500/30" : ""}`}>
                                    <CardContent className="p-3">
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2">
                                            <code className={`text-xs font-mono truncate ${isPaused ? "text-yellow-600" : "text-primary"}`}>
                                              {cred.username}
                                            </code>
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              className="h-5 w-5"
                                              onClick={() => {
                                                navigator.clipboard.writeText(`${cred.username}:${cred.password}`);
                                                setCopiedKey(cred.username);
                                                setTimeout(() => setCopiedKey(null), 2000);
                                              }}
                                            >
                                              {copiedKey === cred.username ? (
                                                <FiCheck className="h-3 w-3 text-green-500" />
                                              ) : (
                                                <FiCopy className="h-3 w-3" />
                                              )}
                                            </Button>
                                          </div>
                                          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                            <Badge variant="outline" className={`text-[10px] ${cred.game === 'FREE_FIRE' ? 'bg-orange-500/10 text-orange-600 border-orange-500/30' : 'bg-blue-500/10 text-blue-600 border-blue-500/30'}`}>
                                              {cred.game}
                                            </Badge>
                                            {getStatusBadge(status)}
                                            <Badge variant="secondary" className="text-[10px]">
                                              {cred.expiryDays}d
                                            </Badge>
                                            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                              <FiSmartphone className="h-2.5 w-2.5" />
                                              {cred.deviceIds?.length || 0}/{cred.deviceLimit}
                                            </span>
                                          </div>
                                          {cred.expiresAt && status !== 'unused' && (
                                            <p className="text-[10px] text-muted-foreground mt-1">
                                              {status === 'expired' ? 'Expired' : `${remainingDays} day(s) left`} • {formatDate(cred.expiresAt)}
                                            </p>
                                          )}
                                        </div>
                                        <div className="flex gap-0.5">
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7"
                                            onClick={() => setCredDetailsDialog({ open: true, credential: cred })}
                                            title="Details"
                                          >
                                            <FiInfo className="h-3.5 w-3.5" />
                                          </Button>
                                          {isPaused ? (
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              className="h-7 w-7 text-green-500"
                                              onClick={() => setUnpauseCredDialog({ open: true, resellerId: reseller._id, credId: cred._id, username: cred.username })}
                                              title="Unpause"
                                            >
                                              <FiPlay className="h-3.5 w-3.5" />
                                            </Button>
                                          ) : (
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              className="h-7 w-7 text-yellow-500"
                                              onClick={() => setPauseCredDialog({ open: true, resellerId: reseller._id, credId: cred._id, username: cred.username })}
                                              title="Pause"
                                            >
                                              <FiPause className="h-3.5 w-3.5" />
                                            </Button>
                                          )}
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className={`h-7 w-7 ${hasDevices ? "text-blue-500" : "text-muted-foreground"}`}
                                            onClick={() => setResetCredDialog({ open: true, resellerId: reseller._id, credId: cred._id, username: cred.username, deviceCount: cred.deviceIds?.length || 0 })}
                                            disabled={!hasDevices}
                                            title="Reset"
                                          >
                                            <FiRefreshCw className="h-3.5 w-3.5" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7 text-destructive"
                                            onClick={() => setDeleteCredDialog({ open: true, resellerId: reseller._id, credId: cred._id, username: cred.username })}
                                            title="Delete"
                                          >
                                            <FiTrash2 className="h-3.5 w-3.5" />
                                          </Button>
                                        </div>
                                      </div>
                                    </CardContent>
                                  </Card>
                                );
                              })}
                            </div>
                          )}
                        </TabsContent>
                      </Tabs>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </main>

      {/* Credit Dialog (Add/Deduct) */}
      <Dialog open={creditDialog?.open} onOpenChange={(open) => !open && setCreditDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {creditDialog?.mode === 'add' ? (
                <>
                  <FiPlus className="h-5 w-5 text-green-500" />
                  Add Credits
                </>
              ) : (
                <>
                  <FiMinus className="h-5 w-5 text-orange-500" />
                  Deduct Credits
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {creditDialog?.mode === 'add' 
                ? `Add credits to ${creditDialog?.username}'s account`
                : `Deduct credits from ${creditDialog?.username}'s account`
              }
              <span className="block mt-1 font-medium">
                Current balance: <span className="text-primary">{creditDialog?.currentCredits}</span> / 1000 credits
              </span>
              {creditDialog?.mode === 'add' && (creditDialog?.currentCredits || 0) >= 1000 && (
                <span className="block mt-1 text-destructive font-medium">
                  Maximum credit limit reached (1000)
                </span>
              )}
              {creditDialog?.mode === 'add' && (creditDialog?.currentCredits || 0) < 1000 && (
                <span className="block mt-1 text-muted-foreground text-xs">
                  Can add up to {1000 - (creditDialog?.currentCredits || 0)} credits
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <Input
              type="number"
              value={creditAmount}
              onChange={(e) => setCreditAmount(e.target.value)}
              placeholder="Enter credit amount"
              className="h-11"
              data-testid="input-credit-amount"
              disabled={creditDialog?.mode === 'add' && (creditDialog?.currentCredits || 0) >= 1000}
            />
            <div className="flex gap-2 flex-wrap">
              {(creditDialog?.mode === 'add' ? [50, 100, 200, 500] : [10, 25, 50, 100]).map((amount) => (
                <Button
                  key={amount}
                  variant="outline"
                  size="sm"
                  onClick={() => setCreditAmount(amount.toString())}
                  disabled={creditDialog?.mode === 'add' && (creditDialog?.currentCredits || 0) >= 1000}
                >
                  {creditDialog?.mode === 'add' ? '+' : '-'}{amount}
                </Button>
              ))}
            </div>
            {creditDialog?.mode === 'deduct' && creditAmount && parseInt(creditAmount) > (creditDialog?.currentCredits || 0) && (
              <p className="text-xs text-destructive">
                Cannot deduct more than current balance ({creditDialog?.currentCredits} credits)
              </p>
            )}
            {creditDialog?.mode === 'add' && creditAmount && (parseInt(creditAmount) + (creditDialog?.currentCredits || 0)) > 1000 && (
              <p className="text-xs text-destructive">
                Cannot exceed 1000 credit limit. You can add up to {1000 - (creditDialog?.currentCredits || 0)} credits.
              </p>
            )}
            <Button
              className={`w-full h-11 ${creditDialog?.mode === 'deduct' ? 'bg-orange-500 hover:bg-orange-600' : ''}`}
              onClick={() => {
                if (creditDialog?.resellerId && creditAmount) {
                  if (creditDialog.mode === 'add') {
                    addCreditsMutation.mutate({
                      resellerId: creditDialog.resellerId,
                      amount: parseInt(creditAmount),
                    });
                  } else {
                    deductCreditsMutation.mutate({
                      resellerId: creditDialog.resellerId,
                      amount: parseInt(creditAmount),
                    });
                  }
                }
              }}
              disabled={
                !creditAmount || 
                (creditDialog?.mode === 'add' ? addCreditsMutation.isPending : deductCreditsMutation.isPending) ||
                (creditDialog?.mode === 'deduct' && parseInt(creditAmount) > (creditDialog?.currentCredits || 0)) ||
                (creditDialog?.mode === 'add' && (creditDialog?.currentCredits || 0) >= 1000) ||
                (creditDialog?.mode === 'add' && (parseInt(creditAmount) + (creditDialog?.currentCredits || 0)) > 1000)
              }
              data-testid="button-confirm-credits"
            >
              {(creditDialog?.mode === 'add' ? addCreditsMutation.isPending : deductCreditsMutation.isPending) ? (
                <FiLoader className="h-4 w-4 animate-spin" />
              ) : (
                creditDialog?.mode === 'add' ? "Add Credits" : "Deduct Credits"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Key Dialog */}
      <Dialog open={deleteKeyDialog?.open} onOpenChange={(open) => !open && setDeleteKeyDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <FiTrash2 className="h-5 w-5" />
              Delete Key
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this key? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <code className="text-sm font-mono p-3 bg-muted rounded-md block text-center">
              {deleteKeyDialog?.keyValue}
            </code>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteKeyDialog(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={() => deleteKeyDialog && deleteKeyMutation.mutate({ resellerId: deleteKeyDialog.resellerId, keyId: deleteKeyDialog.keyId })}
              disabled={deleteKeyMutation.isPending}
            >
              {deleteKeyMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Key Dialog */}
      <Dialog open={resetKeyDialog?.open} onOpenChange={(open) => !open && setResetKeyDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-blue-500">
              <FiRefreshCw className="h-5 w-5" />
              Reset Key
            </DialogTitle>
            <DialogDescription>
              This will remove all device bindings ({resetKeyDialog?.deviceCount} device(s)) from this key.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <code className="text-sm font-mono p-3 bg-muted rounded-md block text-center">
              {resetKeyDialog?.keyValue}
            </code>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setResetKeyDialog(null)}>
              Cancel
            </Button>
            <Button
              className="flex-1 bg-blue-500 hover:bg-blue-600"
              onClick={() => resetKeyDialog && resetKeyMutation.mutate({ resellerId: resetKeyDialog.resellerId, keyId: resetKeyDialog.keyId })}
              disabled={resetKeyMutation.isPending}
            >
              {resetKeyMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Reset"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pause Key Dialog */}
      <Dialog open={pauseKeyDialog?.open} onOpenChange={(open) => !open && setPauseKeyDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-yellow-500">
              <FiPause className="h-5 w-5" />
              Pause Key
            </DialogTitle>
            <DialogDescription>
              This key will stop working until it's unpaused. The expiry time will be frozen.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <code className="text-sm font-mono p-3 bg-muted rounded-md block text-center">
              {pauseKeyDialog?.keyValue}
            </code>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setPauseKeyDialog(null)}>
              Cancel
            </Button>
            <Button
              className="flex-1 bg-yellow-500 hover:bg-yellow-600 text-white"
              onClick={() => pauseKeyDialog && pauseKeyMutation.mutate({ resellerId: pauseKeyDialog.resellerId, keyId: pauseKeyDialog.keyId })}
              disabled={pauseKeyMutation.isPending}
            >
              {pauseKeyMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Pause"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unpause Key Dialog */}
      <Dialog open={unpauseKeyDialog?.open} onOpenChange={(open) => !open && setUnpauseKeyDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-500">
              <FiPlay className="h-5 w-5" />
              Unpause Key
            </DialogTitle>
            <DialogDescription>
              This key will become active again. The paused time will be added back to the expiry date.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <code className="text-sm font-mono p-3 bg-muted rounded-md block text-center">
              {unpauseKeyDialog?.keyValue}
            </code>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setUnpauseKeyDialog(null)}>
              Cancel
            </Button>
            <Button
              className="flex-1 bg-green-500 hover:bg-green-600"
              onClick={() => unpauseKeyDialog && unpauseKeyMutation.mutate({ resellerId: unpauseKeyDialog.resellerId, keyId: unpauseKeyDialog.keyId })}
              disabled={unpauseKeyMutation.isPending}
            >
              {unpauseKeyMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Unpause"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Action Dialog */}
      <Dialog open={bulkActionDialog?.open} onOpenChange={(open) => !open && setBulkActionDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className={`flex items-center gap-2 ${
              bulkActionDialog?.action === 'deleteAll' ? 'text-destructive' :
              bulkActionDialog?.action === 'pauseAll' ? 'text-yellow-500' :
              bulkActionDialog?.action === 'unpauseAll' ? 'text-green-500' :
              'text-blue-500'
            }`}>
              {bulkActionDialog?.action === 'resetAll' && <><FiRefreshCw className="h-5 w-5" /> Reset All {bulkActionDialog?.type === 'keys' ? 'Keys' : 'Credentials'}</>}
              {bulkActionDialog?.action === 'pauseAll' && <><FiPause className="h-5 w-5" /> Pause All {bulkActionDialog?.type === 'keys' ? 'Keys' : 'Credentials'}</>}
              {bulkActionDialog?.action === 'unpauseAll' && <><FiPlay className="h-5 w-5" /> Unpause All {bulkActionDialog?.type === 'keys' ? 'Keys' : 'Credentials'}</>}
              {bulkActionDialog?.action === 'deleteAll' && <><FiTrash2 className="h-5 w-5" /> Delete All {bulkActionDialog?.type === 'keys' ? 'Keys' : 'Credentials'}</>}
            </DialogTitle>
            <DialogDescription>
              {bulkActionDialog?.action === 'resetAll' && `This will remove all device bindings from all ${bulkActionDialog?.type} belonging to ${bulkActionDialog?.username}.`}
              {bulkActionDialog?.action === 'pauseAll' && `This will pause all active ${bulkActionDialog?.type} belonging to ${bulkActionDialog?.username}. ${bulkActionDialog?.type === 'keys' ? 'Keys' : 'Credentials'} will stop working until unpaused.`}
              {bulkActionDialog?.action === 'unpauseAll' && `This will unpause all paused ${bulkActionDialog?.type} belonging to ${bulkActionDialog?.username}. ${bulkActionDialog?.type === 'keys' ? 'Keys' : 'Credentials'} will become active again.`}
              {bulkActionDialog?.action === 'deleteAll' && `This will permanently delete ALL ${bulkActionDialog?.type} belonging to ${bulkActionDialog?.username}. This action cannot be undone!`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2 pt-4">
            <Button variant="outline" className="flex-1" onClick={() => setBulkActionDialog(null)}>
              Cancel
            </Button>
            <Button
              variant={bulkActionDialog?.action === 'deleteAll' ? 'destructive' : 'default'}
              className={`flex-1 ${
                bulkActionDialog?.action === 'pauseAll' ? 'bg-yellow-500 hover:bg-yellow-600 text-white' :
                bulkActionDialog?.action === 'unpauseAll' ? 'bg-green-500 hover:bg-green-600' :
                bulkActionDialog?.action === 'resetAll' ? 'bg-blue-500 hover:bg-blue-600' : ''
              }`}
              onClick={() => {
                if (!bulkActionDialog) return;
                const isKeys = bulkActionDialog.type === 'keys';
                switch (bulkActionDialog.action) {
                  case 'resetAll':
                    isKeys 
                      ? resetAllKeysMutation.mutate({ resellerId: bulkActionDialog.resellerId })
                      : resetAllCredsMutation.mutate({ resellerId: bulkActionDialog.resellerId });
                    break;
                  case 'pauseAll':
                    isKeys
                      ? pauseAllKeysMutation.mutate({ resellerId: bulkActionDialog.resellerId })
                      : pauseAllCredsMutation.mutate({ resellerId: bulkActionDialog.resellerId });
                    break;
                  case 'unpauseAll':
                    isKeys
                      ? unpauseAllKeysMutation.mutate({ resellerId: bulkActionDialog.resellerId })
                      : unpauseAllCredsMutation.mutate({ resellerId: bulkActionDialog.resellerId });
                    break;
                  case 'deleteAll':
                    isKeys
                      ? deleteAllKeysMutation.mutate({ resellerId: bulkActionDialog.resellerId })
                      : deleteAllCredsMutation.mutate({ resellerId: bulkActionDialog.resellerId });
                    break;
                }
              }}
              disabled={
                resetAllKeysMutation.isPending || 
                pauseAllKeysMutation.isPending || 
                unpauseAllKeysMutation.isPending || 
                deleteAllKeysMutation.isPending ||
                resetAllCredsMutation.isPending ||
                pauseAllCredsMutation.isPending ||
                unpauseAllCredsMutation.isPending ||
                deleteAllCredsMutation.isPending
              }
            >
              {(resetAllKeysMutation.isPending || pauseAllKeysMutation.isPending || unpauseAllKeysMutation.isPending || deleteAllKeysMutation.isPending ||
                resetAllCredsMutation.isPending || pauseAllCredsMutation.isPending || unpauseAllCredsMutation.isPending || deleteAllCredsMutation.isPending) ? (
                <FiLoader className="h-4 w-4 animate-spin" />
              ) : (
                "Confirm"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Key Details Dialog */}
      <Dialog open={keyDetailsDialog?.open} onOpenChange={(open) => !open && setKeyDetailsDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FiInfo className="h-5 w-5 text-primary" />
              Key Details
            </DialogTitle>
          </DialogHeader>
          {keyDetailsDialog?.key && (
            <div className="space-y-4 pt-2">
              <div className="p-3 bg-muted/50 rounded-md">
                <p className="text-xs text-muted-foreground mb-1">Key Value</p>
                <div className="flex items-center gap-2">
                  <code className="text-sm font-mono flex-1 truncate">{keyDetailsDialog.key.keyValue}</code>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => copyKey(keyDetailsDialog.key.keyValue)}>
                    {copiedKey === keyDetailsDialog.key.keyValue ? <FiCheck className="h-3.5 w-3.5 text-green-500" /> : <FiCopy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Status</p>
                  {getStatusBadge(getKeyStatus(keyDetailsDialog.key))}
                </div>
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Game</p>
                  <Badge variant="outline" className={`text-xs ${keyDetailsDialog.key.game === 'FREE_FIRE' ? 'bg-orange-500/10 text-orange-600 border-orange-500/30' : 'bg-blue-500/10 text-blue-600 border-blue-500/30'}`}>
                    {keyDetailsDialog.key.game}
                  </Badge>
                </div>
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Devices</p>
                  <p className="text-sm font-medium">{keyDetailsDialog.key.deviceIds?.length || 0} / {keyDetailsDialog.key.deviceLimit}</p>
                </div>
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Duration</p>
                  <p className="text-sm font-medium">{keyDetailsDialog.key.expiryDays} days</p>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Created</span>
                  <span>{formatDateTime(keyDetailsDialog.key.createdAt)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Activated</span>
                  <span>{keyDetailsDialog.key.activatedAt ? formatDateTime(keyDetailsDialog.key.activatedAt) : "Not yet"}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Expires</span>
                  <span>{keyDetailsDialog.key.expiresAt ? formatDateTime(keyDetailsDialog.key.expiresAt) : "N/A"}</span>
                </div>
                {keyDetailsDialog.key.isPaused && keyDetailsDialog.key.pausedAt && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Paused At</span>
                    <span className="text-yellow-600">{formatDateTime(keyDetailsDialog.key.pausedAt)}</span>
                  </div>
                )}
              </div>

              {keyDetailsDialog.key.deviceIds && keyDetailsDialog.key.deviceIds.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs text-muted-foreground mb-2">Device IDs</p>
                    <div className="space-y-1 max-h-24 overflow-y-auto">
                      {keyDetailsDialog.key.deviceIds.map((deviceId, index) => (
                        <div key={index} className="text-xs font-mono p-2 bg-muted/50 rounded truncate">
                          {deviceId}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Ban/Unban Confirmation Dialog */}
      <Dialog open={banDialog?.open} onOpenChange={(open) => !open && setBanDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {banDialog?.isBanned ? (
                <>
                  <FiUserCheck className="h-5 w-5 text-green-500" />
                  Unban Reseller
                </>
              ) : (
                <>
                  <FiUserX className="h-5 w-5 text-red-500" />
                  Ban Reseller
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {banDialog?.isBanned 
                ? `Are you sure you want to unban "${banDialog?.username}"? They will be able to access their account and generate keys again.`
                : `Are you sure you want to ban "${banDialog?.username}"? They will be logged out of their account immediately and won't be able to generate any keys.`
              }
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2 mt-4">
            <Button 
              variant="outline" 
              onClick={() => setBanDialog(null)}
              data-testid="button-cancel-ban"
            >
              Cancel
            </Button>
            <Button
              variant={banDialog?.isBanned ? "default" : "destructive"}
              onClick={() => {
                if (banDialog) {
                  toggleBanMutation.mutate({ resellerId: banDialog.resellerId, ban: !banDialog.isBanned });
                }
              }}
              disabled={toggleBanMutation.isPending}
              data-testid="button-confirm-ban"
            >
              {toggleBanMutation.isPending ? (
                <FiLoader className="h-4 w-4 animate-spin" />
              ) : banDialog?.isBanned ? (
                <>
                  <FiUserCheck className="h-4 w-4 mr-1" />
                  Unban
                </>
              ) : (
                <>
                  <FiUserX className="h-4 w-4 mr-1" />
                  Ban
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credential Delete Dialog */}
      <Dialog open={deleteCredDialog?.open} onOpenChange={(open) => !open && setDeleteCredDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <FiTrash2 className="h-5 w-5" />
              Delete Credential
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete credential "{deleteCredDialog?.username}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2 pt-4">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteCredDialog(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={() => {
                if (deleteCredDialog) {
                  deleteCredMutation.mutate({ resellerId: deleteCredDialog.resellerId, credId: deleteCredDialog.credId });
                }
              }}
              disabled={deleteCredMutation.isPending}
            >
              {deleteCredMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credential Reset Dialog */}
      <Dialog open={resetCredDialog?.open} onOpenChange={(open) => !open && setResetCredDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-blue-500">
              <FiRefreshCw className="h-5 w-5" />
              Reset Credential
            </DialogTitle>
            <DialogDescription>
              This will remove {resetCredDialog?.deviceCount} device(s) from credential "{resetCredDialog?.username}". Users will need to authenticate again.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2 pt-4">
            <Button variant="outline" className="flex-1" onClick={() => setResetCredDialog(null)}>
              Cancel
            </Button>
            <Button
              className="flex-1 bg-blue-500 hover:bg-blue-600"
              onClick={() => {
                if (resetCredDialog) {
                  resetCredMutation.mutate({ resellerId: resetCredDialog.resellerId, credId: resetCredDialog.credId });
                }
              }}
              disabled={resetCredMutation.isPending}
            >
              {resetCredMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Reset"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credential Pause Dialog */}
      <Dialog open={pauseCredDialog?.open} onOpenChange={(open) => !open && setPauseCredDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-yellow-500">
              <FiPause className="h-5 w-5" />
              Pause Credential
            </DialogTitle>
            <DialogDescription>
              Pausing credential "{pauseCredDialog?.username}" will temporarily stop it from working. Users won't be able to authenticate until it's unpaused.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2 pt-4">
            <Button variant="outline" className="flex-1" onClick={() => setPauseCredDialog(null)}>
              Cancel
            </Button>
            <Button
              className="flex-1 bg-yellow-500 hover:bg-yellow-600 text-white"
              onClick={() => {
                if (pauseCredDialog) {
                  pauseCredMutation.mutate({ resellerId: pauseCredDialog.resellerId, credId: pauseCredDialog.credId });
                }
              }}
              disabled={pauseCredMutation.isPending}
            >
              {pauseCredMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Pause"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credential Unpause Dialog */}
      <Dialog open={unpauseCredDialog?.open} onOpenChange={(open) => !open && setUnpauseCredDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-500">
              <FiPlay className="h-5 w-5" />
              Unpause Credential
            </DialogTitle>
            <DialogDescription>
              Unpausing credential "{unpauseCredDialog?.username}" will restore its remaining time and users will be able to authenticate again.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2 pt-4">
            <Button variant="outline" className="flex-1" onClick={() => setUnpauseCredDialog(null)}>
              Cancel
            </Button>
            <Button
              className="flex-1 bg-green-500 hover:bg-green-600"
              onClick={() => {
                if (unpauseCredDialog) {
                  unpauseCredMutation.mutate({ resellerId: unpauseCredDialog.resellerId, credId: unpauseCredDialog.credId });
                }
              }}
              disabled={unpauseCredMutation.isPending}
            >
              {unpauseCredMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Unpause"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credential Details Dialog */}
      <Dialog open={credDetailsDialog?.open} onOpenChange={(open) => !open && setCredDetailsDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FiInfo className="h-5 w-5 text-primary" />
              Credential Details
            </DialogTitle>
          </DialogHeader>
          {credDetailsDialog?.credential && (
            <div className="space-y-4 pt-2">
              <div className="p-3 bg-muted/50 rounded-md">
                <p className="text-xs text-muted-foreground mb-1">Username</p>
                <div className="flex items-center gap-2">
                  <code className="text-sm font-mono flex-1 truncate">{credDetailsDialog.credential.username}</code>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => {
                    navigator.clipboard.writeText(credDetailsDialog.credential.username);
                    setCopiedKey(credDetailsDialog.credential.username);
                    setTimeout(() => setCopiedKey(null), 2000);
                  }}>
                    {copiedKey === credDetailsDialog.credential.username ? <FiCheck className="h-3.5 w-3.5 text-green-500" /> : <FiCopy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>

              <div className="p-3 bg-muted/50 rounded-md">
                <p className="text-xs text-muted-foreground mb-1">Password</p>
                <div className="flex items-center gap-2">
                  <code className="text-sm font-mono flex-1 truncate">{credDetailsDialog.credential.password}</code>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => {
                    navigator.clipboard.writeText(credDetailsDialog.credential.password);
                    setCopiedKey(`pwd-${credDetailsDialog.credential._id}`);
                    setTimeout(() => setCopiedKey(null), 2000);
                  }}>
                    {copiedKey === `pwd-${credDetailsDialog.credential._id}` ? <FiCheck className="h-3.5 w-3.5 text-green-500" /> : <FiCopy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Status</p>
                  {getStatusBadge(getCredStatus(credDetailsDialog.credential))}
                </div>
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Game</p>
                  <Badge variant="outline" className={`text-xs ${credDetailsDialog.credential.game === 'FREE_FIRE' ? 'bg-orange-500/10 text-orange-600 border-orange-500/30' : 'bg-blue-500/10 text-blue-600 border-blue-500/30'}`}>
                    {credDetailsDialog.credential.game}
                  </Badge>
                </div>
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Devices</p>
                  <p className="text-sm font-medium">{credDetailsDialog.credential.deviceIds?.length || 0} / {credDetailsDialog.credential.deviceLimit}</p>
                </div>
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Duration</p>
                  <p className="text-sm font-medium">{credDetailsDialog.credential.expiryDays} days</p>
                </div>
              </div>

              {credDetailsDialog.credential.createdAt && (
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Created</p>
                  <p className="text-sm">{formatDate(credDetailsDialog.credential.createdAt)}</p>
                </div>
              )}

              {credDetailsDialog.credential.activatedAt && (
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Activated</p>
                  <p className="text-sm">{formatDate(credDetailsDialog.credential.activatedAt)}</p>
                </div>
              )}

              {credDetailsDialog.credential.expiresAt && (
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Expires</p>
                  <p className="text-sm">{formatDate(credDetailsDialog.credential.expiresAt)}</p>
                </div>
              )}

              {credDetailsDialog.credential.deviceIds && credDetailsDialog.credential.deviceIds.length > 0 && (
                <div className="p-3 bg-muted/50 rounded-md">
                  <p className="text-xs text-muted-foreground mb-1">Device IDs</p>
                  <div className="space-y-1 mt-1">
                    {credDetailsDialog.credential.deviceIds.map((deviceId, index) => (
                      <code key={index} className="text-[10px] block font-mono text-muted-foreground truncate">{deviceId}</code>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AdminNav />
    </div>
  );
}
