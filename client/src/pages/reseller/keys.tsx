import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { FiSearch, FiCopy, FiCheck, FiTrash2, FiLoader, FiFilter, FiSmartphone, FiKey, FiRefreshCw, FiInfo, FiPause, FiPlay, FiUser } from "react-icons/fi";
import { ResellerNav } from "@/components/reseller-nav";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useResellerWebSocket } from "@/hooks/use-reseller-websocket";
import type { Key, UserCredential } from "@shared/schema";

type ViewType = "keys" | "credentials";

export default function ResellerKeys() {
  const { toast } = useToast();
  const [viewType, setViewType] = useState<ViewType>("keys");
  const [search, setSearch] = useState("");
  const [gameFilter, setGameFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [copiedItem, setCopiedItem] = useState<string | null>(null);
  
  const [deleteKeyDialog, setDeleteKeyDialog] = useState<{ open: boolean; keyId: string; keyValue: string } | null>(null);
  const [resetKeyDialog, setResetKeyDialog] = useState<{ open: boolean; keyId: string; keyValue: string; deviceCount: number } | null>(null);
  const [resetAllKeysDialog, setResetAllKeysDialog] = useState(false);
  const [keyDetailsDialog, setKeyDetailsDialog] = useState<{ open: boolean; key: Key } | null>(null);
  const [pauseKeyDialog, setPauseKeyDialog] = useState<{ open: boolean; keyId: string; keyValue: string } | null>(null);
  const [unpauseKeyDialog, setUnpauseKeyDialog] = useState<{ open: boolean; keyId: string; keyValue: string } | null>(null);
  const [pauseAllKeysDialog, setPauseAllKeysDialog] = useState(false);
  const [unpauseAllKeysDialog, setUnpauseAllKeysDialog] = useState(false);
  
  const [deleteCredDialog, setDeleteCredDialog] = useState<{ open: boolean; credId: string; username: string } | null>(null);
  const [resetCredDialog, setResetCredDialog] = useState<{ open: boolean; credId: string; username: string; deviceCount: number } | null>(null);
  const [resetAllCredsDialog, setResetAllCredsDialog] = useState(false);
  const [credDetailsDialog, setCredDetailsDialog] = useState<{ open: boolean; credential: UserCredential } | null>(null);
  const [pauseCredDialog, setPauseCredDialog] = useState<{ open: boolean; credId: string; username: string } | null>(null);
  const [unpauseCredDialog, setUnpauseCredDialog] = useState<{ open: boolean; credId: string; username: string } | null>(null);
  const [pauseAllCredsDialog, setPauseAllCredsDialog] = useState(false);
  const [unpauseAllCredsDialog, setUnpauseAllCredsDialog] = useState(false);
  
  useResellerWebSocket();

  const { data: keys, isLoading: keysLoading } = useQuery<Key[]>({
    queryKey: ["/api/reseller/keys"],
  });

  const { data: credentials, isLoading: credentialsLoading } = useQuery<UserCredential[]>({
    queryKey: ["/api/reseller/credentials"],
  });

  const deleteKeyMutation = useMutation({
    mutationFn: async (keyId: string) => {
      return apiRequest("DELETE", `/api/reseller/keys/${keyId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/keys"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/stats"] });
      toast({ title: "Key Deleted", description: "Key has been removed successfully" });
      setDeleteKeyDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetKeyMutation = useMutation({
    mutationFn: async (keyId: string) => {
      return apiRequest<{ success: boolean; devicesRemoved: number }>("POST", `/api/reseller/keys/${keyId}/reset`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/keys"] });
      const deviceCount = data?.devicesRemoved ?? 0;
      toast({ title: "Key Reset", description: `Device bindings removed. ${deviceCount} device(s) cleared.` });
      setResetKeyDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetAllKeysMutation = useMutation({
    mutationFn: async () => {
      return apiRequest<{ success: boolean; keysReset: number; devicesRemoved: number }>("POST", `/api/reseller/keys/reset-all`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/keys"] });
      const keysCount = data?.keysReset ?? 0;
      const deviceCount = data?.devicesRemoved ?? 0;
      toast({ title: "All Keys Reset", description: `${keysCount} key(s) reset. ${deviceCount} device(s) cleared.` });
      setResetAllKeysDialog(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const pauseKeyMutation = useMutation({
    mutationFn: async (keyId: string) => {
      return apiRequest<{ success: boolean }>("POST", `/api/reseller/keys/${keyId}/pause`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/keys"] });
      toast({ title: "Key Paused", description: "Key has been paused." });
      setPauseKeyDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const unpauseKeyMutation = useMutation({
    mutationFn: async (keyId: string) => {
      return apiRequest<{ success: boolean; daysAdded: number }>("POST", `/api/reseller/keys/${keyId}/unpause`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/keys"] });
      const daysAdded = data?.daysAdded ?? 0;
      toast({ 
        title: "Key Unpaused", 
        description: daysAdded > 0 ? `Key is active. ${daysAdded} day(s) added back.` : "Key is now active."
      });
      setUnpauseKeyDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const pauseAllKeysMutation = useMutation({
    mutationFn: async () => {
      return apiRequest<{ success: boolean; keysPaused: number }>("POST", `/api/reseller/keys/pause-all`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/keys"] });
      const keysPaused = data?.keysPaused ?? 0;
      toast({ title: "All Keys Paused", description: `${keysPaused} key(s) have been paused.` });
      setPauseAllKeysDialog(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const unpauseAllKeysMutation = useMutation({
    mutationFn: async () => {
      return apiRequest<{ success: boolean; keysUnpaused: number }>("POST", `/api/reseller/keys/unpause-all`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/keys"] });
      const keysUnpaused = data?.keysUnpaused ?? 0;
      toast({ title: "All Keys Unpaused", description: `${keysUnpaused} key(s) are now active.` });
      setUnpauseAllKeysDialog(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteCredMutation = useMutation({
    mutationFn: async (credId: string) => {
      return apiRequest("DELETE", `/api/reseller/credentials/${credId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/credentials"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/stats"] });
      toast({ title: "Credential Deleted", description: "Credential has been removed successfully" });
      setDeleteCredDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetCredMutation = useMutation({
    mutationFn: async (credId: string) => {
      return apiRequest<{ success: boolean; devicesRemoved: number }>("POST", `/api/reseller/credentials/${credId}/reset`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/credentials"] });
      const deviceCount = data?.devicesRemoved ?? 0;
      toast({ title: "Credential Reset", description: `Device bindings removed. ${deviceCount} device(s) cleared.` });
      setResetCredDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetAllCredsMutation = useMutation({
    mutationFn: async () => {
      return apiRequest<{ success: boolean; credentialsReset: number; devicesRemoved: number }>("POST", `/api/reseller/credentials/reset-all`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/credentials"] });
      const credsCount = data?.credentialsReset ?? 0;
      const deviceCount = data?.devicesRemoved ?? 0;
      toast({ title: "All Credentials Reset", description: `${credsCount} credential(s) reset. ${deviceCount} device(s) cleared.` });
      setResetAllCredsDialog(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const pauseCredMutation = useMutation({
    mutationFn: async (credId: string) => {
      return apiRequest<{ success: boolean }>("POST", `/api/reseller/credentials/${credId}/pause`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/credentials"] });
      toast({ title: "Credential Paused", description: "Credential has been paused." });
      setPauseCredDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const unpauseCredMutation = useMutation({
    mutationFn: async (credId: string) => {
      return apiRequest<{ success: boolean; daysAdded: number }>("POST", `/api/reseller/credentials/${credId}/unpause`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/credentials"] });
      const daysAdded = data?.daysAdded ?? 0;
      toast({ 
        title: "Credential Unpaused", 
        description: daysAdded > 0 ? `Credential is active. ${daysAdded} day(s) added back.` : "Credential is now active."
      });
      setUnpauseCredDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const pauseAllCredsMutation = useMutation({
    mutationFn: async () => {
      return apiRequest<{ success: boolean; credentialsPaused: number }>("POST", `/api/reseller/credentials/pause-all`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/credentials"] });
      const credsPaused = data?.credentialsPaused ?? 0;
      toast({ title: "All Credentials Paused", description: `${credsPaused} credential(s) have been paused.` });
      setPauseAllCredsDialog(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const unpauseAllCredsMutation = useMutation({
    mutationFn: async () => {
      return apiRequest<{ success: boolean; credentialsUnpaused: number }>("POST", `/api/reseller/credentials/unpause-all`, {});
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/credentials"] });
      const credsUnpaused = data?.credentialsUnpaused ?? 0;
      toast({ title: "All Credentials Unpaused", description: `${credsUnpaused} credential(s) are now active.` });
      setUnpauseAllCredsDialog(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const copyItem = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedItem(text);
    setTimeout(() => setCopiedItem(null), 2000);
    toast({ title: "Copied", description: "Copied to clipboard" });
  };

  const isExpired = (item: Key | UserCredential) => {
    if (!item.expiresAt) return false;
    return new Date(item.expiresAt) < new Date();
  };

  const getStatus = (item: Key | UserCredential) => {
    if (item.isPaused) return "paused";
    if (!item.isActive) return "inactive";
    if (isExpired(item)) return "expired";
    if (!item.activatedAt) return "unused";
    return "active";
  };

  const filteredKeys = keys?.filter((key) => {
    const matchesSearch = key.keyValue.toLowerCase().includes(search.toLowerCase());
    const matchesGame = gameFilter === "all" || key.game === gameFilter;
    const status = getStatus(key);
    const matchesStatus = statusFilter === "all" || status === statusFilter;
    return matchesSearch && matchesGame && matchesStatus;
  });

  const filteredCredentials = credentials?.filter((cred) => {
    const matchesSearch = cred.username.toLowerCase().includes(search.toLowerCase()) || 
                          cred.password.toLowerCase().includes(search.toLowerCase());
    const matchesGame = gameFilter === "all" || cred.game === gameFilter;
    const status = getStatus(cred);
    const matchesStatus = statusFilter === "all" || status === statusFilter;
    return matchesSearch && matchesGame && matchesStatus;
  });

  const keysWithDevices = keys?.filter(k => k.deviceIds && k.deviceIds.length > 0) || [];
  const pausedKeys = keys?.filter(k => k.isPaused) || [];
  const activeKeys = keys?.filter(k => !k.isPaused) || [];

  const credsWithDevices = credentials?.filter(c => c.deviceIds && c.deviceIds.length > 0) || [];
  const pausedCreds = credentials?.filter(c => c.isPaused) || [];
  const activeCreds = credentials?.filter(c => !c.isPaused) || [];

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

  const isLoading = viewType === "keys" ? keysLoading : credentialsLoading;
  const currentList = viewType === "keys" ? filteredKeys : filteredCredentials;
  const totalCount = viewType === "keys" ? keys?.length : credentials?.length;

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-gradient-to-r from-primary/10 via-primary/5 to-background border-b border-primary/20 backdrop-blur-sm">
        <div className="px-4 py-3 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg shadow-blue-500/25">
                {viewType === "keys" ? <FiKey className="h-5 w-5 text-white" /> : <FiUser className="h-5 w-5 text-white" />}
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground">Manage {viewType === "keys" ? "Keys" : "Credentials"}</h1>
                <p className="text-xs text-muted-foreground">
                  {currentList?.length || 0} of {totalCount || 0} items
                </p>
              </div>
            </div>
            <div className="flex gap-1">
              {viewType === "keys" ? (
                <>
                  {pausedKeys.length > 0 && (
                    <Button variant="outline" size="sm" className="gap-1 text-green-600 border-green-600/30" onClick={() => setUnpauseAllKeysDialog(true)} data-testid="button-unpause-all-keys">
                      <FiPlay className="h-3 w-3" /><span className="hidden sm:inline">Resume</span>
                    </Button>
                  )}
                  {activeKeys.length > 0 && (
                    <Button variant="outline" size="sm" className="gap-1 text-yellow-600 border-yellow-600/30" onClick={() => setPauseAllKeysDialog(true)} data-testid="button-pause-all-keys">
                      <FiPause className="h-3 w-3" /><span className="hidden sm:inline">Pause</span>
                    </Button>
                  )}
                  {keysWithDevices.length > 0 && (
                    <Button variant="outline" size="sm" className="gap-1 text-orange-600 border-orange-600/30" onClick={() => setResetAllKeysDialog(true)} data-testid="button-reset-all-keys">
                      <FiRefreshCw className="h-3 w-3" /><span className="hidden sm:inline">Reset</span>
                    </Button>
                  )}
                </>
              ) : (
                <>
                  {pausedCreds.length > 0 && (
                    <Button variant="outline" size="sm" className="gap-1 text-green-600 border-green-600/30" onClick={() => setUnpauseAllCredsDialog(true)} data-testid="button-unpause-all-creds">
                      <FiPlay className="h-3 w-3" /><span className="hidden sm:inline">Resume</span>
                    </Button>
                  )}
                  {activeCreds.length > 0 && (
                    <Button variant="outline" size="sm" className="gap-1 text-yellow-600 border-yellow-600/30" onClick={() => setPauseAllCredsDialog(true)} data-testid="button-pause-all-creds">
                      <FiPause className="h-3 w-3" /><span className="hidden sm:inline">Pause</span>
                    </Button>
                  )}
                  {credsWithDevices.length > 0 && (
                    <Button variant="outline" size="sm" className="gap-1 text-orange-600 border-orange-600/30" onClick={() => setResetAllCredsDialog(true)} data-testid="button-reset-all-creds">
                      <FiRefreshCw className="h-3 w-3" /><span className="hidden sm:inline">Reset</span>
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="flex gap-2 p-1 bg-muted/50 rounded-lg">
            <Button
              variant={viewType === "keys" ? "default" : "ghost"}
              className="flex-1 h-9"
              onClick={() => setViewType("keys")}
              data-testid="toggle-view-keys"
            >
              <FiKey className="h-4 w-4 mr-2" />
              Keys
            </Button>
            <Button
              variant={viewType === "credentials" ? "default" : "ghost"}
              className="flex-1 h-9"
              onClick={() => setViewType("credentials")}
              data-testid="toggle-view-credentials"
            >
              <FiUser className="h-4 w-4 mr-2" />
              User-Pass
            </Button>
          </div>

          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={viewType === "keys" ? "Search keys..." : "Search credentials..."}
              className="pl-10 h-10 bg-muted/50"
              data-testid="input-search"
            />
          </div>

          <div className="flex gap-2">
            <Select value={gameFilter} onValueChange={setGameFilter}>
              <SelectTrigger className="h-9 flex-1" data-testid="filter-game">
                <FiFilter className="h-3 w-3 mr-1" />
                <SelectValue placeholder="Game" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Games</SelectItem>
                <SelectItem value="FREE_FIRE">FREE FIRE</SelectItem>
                <SelectItem value="BGMI">BGMI</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 flex-1" data-testid="filter-status">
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
          </div>
        </div>
      </header>

      <main className="p-4 space-y-3">
        {isLoading ? (
          [...Array(5)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-6 w-48 mb-2" />
                <Skeleton className="h-4 w-32" />
              </CardContent>
            </Card>
          ))
        ) : currentList?.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground">No {viewType === "keys" ? "keys" : "credentials"} found</p>
              <p className="text-xs text-muted-foreground mt-1">
                {search || gameFilter !== "all" || statusFilter !== "all"
                  ? "Try adjusting your filters"
                  : `Generate your first ${viewType === "keys" ? "key" : "credential"} to get started`}
              </p>
            </CardContent>
          </Card>
        ) : viewType === "keys" ? (
          filteredKeys?.map((key) => {
            const status = getStatus(key);
            const hasDevices = key.deviceIds && key.deviceIds.length > 0;
            const isPaused = key.isPaused;
            return (
              <Card key={key._id} className={`${status === "expired" ? "opacity-60" : ""} ${isPaused ? "border-yellow-500/50" : ""}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <code className={`text-sm font-mono truncate block ${isPaused ? "text-yellow-600" : "text-primary"}`}>
                        {key.keyValue}
                      </code>
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        <Badge variant="outline" className="text-xs">{key.game}</Badge>
                        <Badge
                          variant={status === "active" ? "default" : status === "unused" ? "secondary" : status === "paused" ? "outline" : "destructive"}
                          className={`text-xs ${status === "paused" ? "bg-yellow-500/20 text-yellow-600 border-yellow-500/30" : ""}`}
                        >
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">{key.expiryDays}d</Badge>
                      </div>
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <FiSmartphone className="h-3 w-3" />
                          <span>Devices: {key.deviceIds?.length || 0} / {key.deviceLimit}</span>
                        </div>
                        {key.expiresAt && <p className="text-xs text-muted-foreground">Expires: {formatDate(key.expiresAt)}</p>}
                        {!key.activatedAt && <p className="text-xs text-muted-foreground">Not yet activated</p>}
                      </div>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setKeyDetailsDialog({ open: true, key })} title="View Details">
                        <FiInfo className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copyItem(key.keyValue)} title="Copy Key">
                        {copiedItem === key.keyValue ? <FiCheck className="h-4 w-4 text-green-500" /> : <FiCopy className="h-4 w-4" />}
                      </Button>
                      {isPaused ? (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-green-500 hover:text-green-600" onClick={() => setUnpauseKeyDialog({ open: true, keyId: key._id, keyValue: key.keyValue })} title="Unpause">
                          <FiPlay className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-yellow-500 hover:text-yellow-600" onClick={() => setPauseKeyDialog({ open: true, keyId: key._id, keyValue: key.keyValue })} title="Pause">
                          <FiPause className="h-4 w-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" className={`h-8 w-8 ${hasDevices ? "text-orange-500 hover:text-orange-600" : "text-muted-foreground"}`} onClick={() => setResetKeyDialog({ open: true, keyId: key._id, keyValue: key.keyValue, deviceCount: key.deviceIds?.length || 0 })} disabled={!hasDevices} title="Reset">
                        <FiRefreshCw className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteKeyDialog({ open: true, keyId: key._id, keyValue: key.keyValue })} title="Delete">
                        <FiTrash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        ) : (
          filteredCredentials?.map((cred) => {
            const status = getStatus(cred);
            const hasDevices = cred.deviceIds && cred.deviceIds.length > 0;
            const isPaused = cred.isPaused;
            return (
              <Card key={cred._id} className={`${status === "expired" ? "opacity-60" : ""} ${isPaused ? "border-yellow-500/50" : ""}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-muted-foreground">User:</span>
                          <code className={`text-sm font-mono truncate ${isPaused ? "text-yellow-600" : "text-primary"}`}>
                            {cred.username}
                          </code>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-muted-foreground">Pass:</span>
                          <code className={`text-sm font-mono truncate ${isPaused ? "text-yellow-600" : "text-primary"}`}>
                            {cred.password}
                          </code>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        <Badge variant="outline" className="text-xs">{cred.game}</Badge>
                        <Badge
                          variant={status === "active" ? "default" : status === "unused" ? "secondary" : status === "paused" ? "outline" : "destructive"}
                          className={`text-xs ${status === "paused" ? "bg-yellow-500/20 text-yellow-600 border-yellow-500/30" : ""}`}
                        >
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">{cred.expiryDays}d</Badge>
                      </div>
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <FiSmartphone className="h-3 w-3" />
                          <span>Devices: {cred.deviceIds?.length || 0} / {cred.deviceLimit}</span>
                        </div>
                        {cred.expiresAt && <p className="text-xs text-muted-foreground">Expires: {formatDate(cred.expiresAt)}</p>}
                        {!cred.activatedAt && <p className="text-xs text-muted-foreground">Not yet activated</p>}
                      </div>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCredDetailsDialog({ open: true, credential: cred })} title="View Details">
                        <FiInfo className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copyItem(`${cred.username}:${cred.password}`)} title="Copy">
                        {copiedItem === `${cred.username}:${cred.password}` ? <FiCheck className="h-4 w-4 text-green-500" /> : <FiCopy className="h-4 w-4" />}
                      </Button>
                      {isPaused ? (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-green-500 hover:text-green-600" onClick={() => setUnpauseCredDialog({ open: true, credId: cred._id, username: cred.username })} title="Unpause">
                          <FiPlay className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-yellow-500 hover:text-yellow-600" onClick={() => setPauseCredDialog({ open: true, credId: cred._id, username: cred.username })} title="Pause">
                          <FiPause className="h-4 w-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" className={`h-8 w-8 ${hasDevices ? "text-orange-500 hover:text-orange-600" : "text-muted-foreground"}`} onClick={() => setResetCredDialog({ open: true, credId: cred._id, username: cred.username, deviceCount: cred.deviceIds?.length || 0 })} disabled={!hasDevices} title="Reset">
                        <FiRefreshCw className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteCredDialog({ open: true, credId: cred._id, username: cred.username })} title="Delete">
                        <FiTrash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </main>

      {/* Key Dialogs */}
      <Dialog open={deleteKeyDialog?.open} onOpenChange={(open) => !open && setDeleteKeyDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Delete Key</DialogTitle>
            <DialogDescription>Are you sure you want to delete this key? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <code className="text-sm font-mono p-2 bg-muted rounded block text-center">{deleteKeyDialog?.keyValue}</code>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteKeyDialog(null)}>Cancel</Button>
            <Button variant="destructive" className="flex-1" onClick={() => deleteKeyDialog && deleteKeyMutation.mutate(deleteKeyDialog.keyId)} disabled={deleteKeyMutation.isPending}>
              {deleteKeyMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resetKeyDialog?.open} onOpenChange={(open) => !open && setResetKeyDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Reset Key</DialogTitle>
            <DialogDescription>This will remove all {resetKeyDialog?.deviceCount || 0} device binding(s) from this key.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <code className="text-sm font-mono p-2 bg-muted rounded block text-center">{resetKeyDialog?.keyValue}</code>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setResetKeyDialog(null)}>Cancel</Button>
            <Button variant="default" className="flex-1" onClick={() => resetKeyDialog && resetKeyMutation.mutate(resetKeyDialog.keyId)} disabled={resetKeyMutation.isPending}>
              {resetKeyMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Reset"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resetAllKeysDialog} onOpenChange={setResetAllKeysDialog}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Reset All Keys</DialogTitle>
            <DialogDescription>This will remove device bindings from all your keys. This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setResetAllKeysDialog(false)}>Cancel</Button>
            <Button variant="default" className="flex-1" onClick={() => resetAllKeysMutation.mutate()} disabled={resetAllKeysMutation.isPending}>
              {resetAllKeysMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Reset All"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={pauseKeyDialog?.open} onOpenChange={(open) => !open && setPauseKeyDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Pause Key</DialogTitle>
            <DialogDescription>Pausing will stop the key from working until unpaused. Expiry time will be extended when unpaused.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <code className="text-sm font-mono p-2 bg-muted rounded block text-center">{pauseKeyDialog?.keyValue}</code>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setPauseKeyDialog(null)}>Cancel</Button>
            <Button variant="default" className="flex-1" onClick={() => pauseKeyDialog && pauseKeyMutation.mutate(pauseKeyDialog.keyId)} disabled={pauseKeyMutation.isPending}>
              {pauseKeyMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Pause"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={unpauseKeyDialog?.open} onOpenChange={(open) => !open && setUnpauseKeyDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Unpause Key</DialogTitle>
            <DialogDescription>This will make the key active again. Time paused will be added back to the expiry.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <code className="text-sm font-mono p-2 bg-muted rounded block text-center">{unpauseKeyDialog?.keyValue}</code>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setUnpauseKeyDialog(null)}>Cancel</Button>
            <Button variant="default" className="flex-1" onClick={() => unpauseKeyDialog && unpauseKeyMutation.mutate(unpauseKeyDialog.keyId)} disabled={unpauseKeyMutation.isPending}>
              {unpauseKeyMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Unpause"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={pauseAllKeysDialog} onOpenChange={setPauseAllKeysDialog}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Pause All Keys</DialogTitle>
            <DialogDescription>This will pause all your active keys. They will not work until unpaused.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setPauseAllKeysDialog(false)}>Cancel</Button>
            <Button variant="default" className="flex-1" onClick={() => pauseAllKeysMutation.mutate()} disabled={pauseAllKeysMutation.isPending}>
              {pauseAllKeysMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Pause All"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={unpauseAllKeysDialog} onOpenChange={setUnpauseAllKeysDialog}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Unpause All Keys</DialogTitle>
            <DialogDescription>This will unpause all your paused keys. Time paused will be added back to expiry.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setUnpauseAllKeysDialog(false)}>Cancel</Button>
            <Button variant="default" className="flex-1" onClick={() => unpauseAllKeysMutation.mutate()} disabled={unpauseAllKeysMutation.isPending}>
              {unpauseAllKeysMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Unpause All"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={keyDetailsDialog?.open} onOpenChange={(open) => !open && setKeyDetailsDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Key Details</DialogTitle>
          </DialogHeader>
          {keyDetailsDialog?.key && (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">Key Value</p>
                <code className="text-sm font-mono text-primary break-all">{keyDetailsDialog.key.keyValue}</code>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-xs text-muted-foreground">Game</p><p className="text-sm font-medium">{keyDetailsDialog.key.game}</p></div>
                <div><p className="text-xs text-muted-foreground">Expiry Days</p><p className="text-sm font-medium">{keyDetailsDialog.key.expiryDays}</p></div>
                <div><p className="text-xs text-muted-foreground">Device Limit</p><p className="text-sm font-medium">{keyDetailsDialog.key.deviceLimit}</p></div>
                <div><p className="text-xs text-muted-foreground">Devices Used</p><p className="text-sm font-medium">{keyDetailsDialog.key.deviceIds?.length || 0}</p></div>
                <div><p className="text-xs text-muted-foreground">Status</p><p className="text-sm font-medium">{getStatus(keyDetailsDialog.key)}</p></div>
                <div><p className="text-xs text-muted-foreground">Created</p><p className="text-sm font-medium">{formatDateTime(keyDetailsDialog.key.createdAt)}</p></div>
                <div><p className="text-xs text-muted-foreground">Activated</p><p className="text-sm font-medium">{formatDateTime(keyDetailsDialog.key.activatedAt)}</p></div>
                <div><p className="text-xs text-muted-foreground">Expires</p><p className="text-sm font-medium">{formatDateTime(keyDetailsDialog.key.expiresAt)}</p></div>
              </div>
              {keyDetailsDialog.key.deviceIds && keyDetailsDialog.key.deviceIds.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs text-muted-foreground mb-2">Registered Devices</p>
                    <div className="space-y-1">
                      {keyDetailsDialog.key.deviceIds.map((deviceId, idx) => (
                        <code key={idx} className="text-xs font-mono p-1 bg-muted rounded block truncate">{deviceId}</code>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Credential Dialogs */}
      <Dialog open={deleteCredDialog?.open} onOpenChange={(open) => !open && setDeleteCredDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Delete Credential</DialogTitle>
            <DialogDescription>Are you sure you want to delete this credential? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <code className="text-sm font-mono p-2 bg-muted rounded block text-center">{deleteCredDialog?.username}</code>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteCredDialog(null)}>Cancel</Button>
            <Button variant="destructive" className="flex-1" onClick={() => deleteCredDialog && deleteCredMutation.mutate(deleteCredDialog.credId)} disabled={deleteCredMutation.isPending}>
              {deleteCredMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resetCredDialog?.open} onOpenChange={(open) => !open && setResetCredDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Reset Credential</DialogTitle>
            <DialogDescription>This will remove all {resetCredDialog?.deviceCount || 0} device binding(s) from this credential.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <code className="text-sm font-mono p-2 bg-muted rounded block text-center">{resetCredDialog?.username}</code>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setResetCredDialog(null)}>Cancel</Button>
            <Button variant="default" className="flex-1" onClick={() => resetCredDialog && resetCredMutation.mutate(resetCredDialog.credId)} disabled={resetCredMutation.isPending}>
              {resetCredMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Reset"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resetAllCredsDialog} onOpenChange={setResetAllCredsDialog}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Reset All Credentials</DialogTitle>
            <DialogDescription>This will remove device bindings from all your credentials. This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setResetAllCredsDialog(false)}>Cancel</Button>
            <Button variant="default" className="flex-1" onClick={() => resetAllCredsMutation.mutate()} disabled={resetAllCredsMutation.isPending}>
              {resetAllCredsMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Reset All"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={pauseCredDialog?.open} onOpenChange={(open) => !open && setPauseCredDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Pause Credential</DialogTitle>
            <DialogDescription>Pausing will stop the credential from working until unpaused. Expiry time will be extended when unpaused.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <code className="text-sm font-mono p-2 bg-muted rounded block text-center">{pauseCredDialog?.username}</code>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setPauseCredDialog(null)}>Cancel</Button>
            <Button variant="default" className="flex-1" onClick={() => pauseCredDialog && pauseCredMutation.mutate(pauseCredDialog.credId)} disabled={pauseCredMutation.isPending}>
              {pauseCredMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Pause"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={unpauseCredDialog?.open} onOpenChange={(open) => !open && setUnpauseCredDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Unpause Credential</DialogTitle>
            <DialogDescription>This will make the credential active again. Time paused will be added back to the expiry.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <code className="text-sm font-mono p-2 bg-muted rounded block text-center">{unpauseCredDialog?.username}</code>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setUnpauseCredDialog(null)}>Cancel</Button>
            <Button variant="default" className="flex-1" onClick={() => unpauseCredDialog && unpauseCredMutation.mutate(unpauseCredDialog.credId)} disabled={unpauseCredMutation.isPending}>
              {unpauseCredMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Unpause"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={pauseAllCredsDialog} onOpenChange={setPauseAllCredsDialog}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Pause All Credentials</DialogTitle>
            <DialogDescription>This will pause all your active credentials. They will not work until unpaused.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setPauseAllCredsDialog(false)}>Cancel</Button>
            <Button variant="default" className="flex-1" onClick={() => pauseAllCredsMutation.mutate()} disabled={pauseAllCredsMutation.isPending}>
              {pauseAllCredsMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Pause All"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={unpauseAllCredsDialog} onOpenChange={setUnpauseAllCredsDialog}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Unpause All Credentials</DialogTitle>
            <DialogDescription>This will unpause all your paused credentials. Time paused will be added back to expiry.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setUnpauseAllCredsDialog(false)}>Cancel</Button>
            <Button variant="default" className="flex-1" onClick={() => unpauseAllCredsMutation.mutate()} disabled={unpauseAllCredsMutation.isPending}>
              {unpauseAllCredsMutation.isPending ? <FiLoader className="h-4 w-4 animate-spin" /> : "Unpause All"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={credDetailsDialog?.open} onOpenChange={(open) => !open && setCredDetailsDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>Credential Details</DialogTitle>
          </DialogHeader>
          {credDetailsDialog?.credential && (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">Username</p>
                <code className="text-sm font-mono text-primary break-all">{credDetailsDialog.credential.username}</code>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Password</p>
                <code className="text-sm font-mono text-primary break-all">{credDetailsDialog.credential.password}</code>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-xs text-muted-foreground">Game</p><p className="text-sm font-medium">{credDetailsDialog.credential.game}</p></div>
                <div><p className="text-xs text-muted-foreground">Expiry Days</p><p className="text-sm font-medium">{credDetailsDialog.credential.expiryDays}</p></div>
                <div><p className="text-xs text-muted-foreground">Device Limit</p><p className="text-sm font-medium">{credDetailsDialog.credential.deviceLimit}</p></div>
                <div><p className="text-xs text-muted-foreground">Devices Used</p><p className="text-sm font-medium">{credDetailsDialog.credential.deviceIds?.length || 0}</p></div>
                <div><p className="text-xs text-muted-foreground">Status</p><p className="text-sm font-medium">{getStatus(credDetailsDialog.credential)}</p></div>
                <div><p className="text-xs text-muted-foreground">Created</p><p className="text-sm font-medium">{formatDateTime(credDetailsDialog.credential.createdAt)}</p></div>
                <div><p className="text-xs text-muted-foreground">Activated</p><p className="text-sm font-medium">{formatDateTime(credDetailsDialog.credential.activatedAt)}</p></div>
                <div><p className="text-xs text-muted-foreground">Expires</p><p className="text-sm font-medium">{formatDateTime(credDetailsDialog.credential.expiresAt)}</p></div>
              </div>
              {credDetailsDialog.credential.deviceIds && credDetailsDialog.credential.deviceIds.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs text-muted-foreground mb-2">Registered Devices</p>
                    <div className="space-y-1">
                      {credDetailsDialog.credential.deviceIds.map((deviceId, idx) => (
                        <code key={idx} className="text-xs font-mono p-1 bg-muted rounded block truncate">{deviceId}</code>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ResellerNav />
    </div>
  );
}
