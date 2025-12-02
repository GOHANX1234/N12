import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FiDownloadCloud, FiPlus, FiTrash2, FiLoader, FiSmartphone, FiEdit2, FiUploadCloud, FiCheck, FiX } from "react-icons/fi";
import { AdminNav } from "@/components/admin-nav";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertAppUpdateSchema, type InsertAppUpdate, type AppUpdate } from "@shared/schema";

export default function AdminUpdates() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUpdate, setEditingUpdate] = useState<AppUpdate | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [updateToDelete, setUpdateToDelete] = useState<AppUpdate | null>(null);

  const form = useForm<InsertAppUpdate>({
    resolver: zodResolver(insertAppUpdateSchema),
    defaultValues: {
      game: "FREE_FIRE",
      version: "",
      updateUrl: "",
      buttonName: "Update",
      isActive: true,
      changelog: "",
    },
  });

  const { data: updates, isLoading } = useQuery<AppUpdate[]>({
    queryKey: ["/api/admin/updates"],
    refetchInterval: 10000,
  });

  const createUpdateMutation = useMutation({
    mutationFn: async (data: InsertAppUpdate) => {
      return apiRequest("POST", "/api/admin/updates", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/updates"] });
      toast({ title: "Update Created", description: "App update has been published" });
      closeDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const editUpdateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: InsertAppUpdate }) => {
      return apiRequest("PUT", `/api/admin/updates/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/updates"] });
      toast({ title: "Update Saved", description: "App update has been modified" });
      closeDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteUpdateMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/admin/updates/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/updates"] });
      toast({ title: "Update Deleted", description: "App update has been removed" });
      setDeleteConfirmOpen(false);
      setUpdateToDelete(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingUpdate(null);
    form.reset({
      game: "FREE_FIRE",
      version: "",
      updateUrl: "",
      buttonName: "Update",
      isActive: true,
      changelog: "",
    });
  };

  const openCreateDialog = () => {
    setEditingUpdate(null);
    form.reset({
      game: "FREE_FIRE",
      version: "",
      updateUrl: "",
      buttonName: "Update",
      isActive: true,
      changelog: "",
    });
    setDialogOpen(true);
  };

  const openEditDialog = (update: AppUpdate) => {
    setEditingUpdate(update);
    form.reset({
      game: update.game,
      version: update.version,
      updateUrl: update.updateUrl,
      buttonName: update.buttonName || "Update",
      isActive: update.isActive !== undefined ? update.isActive : true,
      changelog: update.changelog || "",
    });
    setDialogOpen(true);
  };

  const openDeleteConfirm = (update: AppUpdate) => {
    setUpdateToDelete(update);
    setDeleteConfirmOpen(true);
  };

  const onSubmit = (data: InsertAppUpdate) => {
    if (editingUpdate) {
      editUpdateMutation.mutate({ id: editingUpdate._id, data });
    } else {
      createUpdateMutation.mutate(data);
    }
  };

  const freefireUpdates = updates?.filter((u) => u.game === "FREE_FIRE") || [];
  const bgmiUpdates = updates?.filter((u) => u.game === "BGMI") || [];

  const UpdateCard = ({ update }: { update: AppUpdate }) => (
    <Card key={update._id}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold">v{update.version}</span>
              {update.isActive ? (
                <Badge variant="default" className="text-xs bg-green-600">
                  <FiCheck className="h-3 w-3 mr-1" />
                  Active
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-xs">
                  <FiX className="h-3 w-3 mr-1" />
                  Inactive
                </Badge>
              )}
              {update.buttonName && (
                <Badge variant="outline" className="text-xs">
                  Button: {update.buttonName}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1 truncate">{update.updateUrl}</p>
            {update.changelog && (
              <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{update.changelog}</p>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="text-blue-500"
              onClick={() => openEditDialog(update)}
              data-testid={`button-edit-${update._id}`}
            >
              <FiEdit2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive"
              onClick={() => openDeleteConfirm(update)}
              disabled={deleteUpdateMutation.isPending}
              data-testid={`button-delete-${update._id}`}
            >
              <FiTrash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-gradient-to-r from-card via-card/98 to-card backdrop-blur-xl border-b border-border/50 shadow-sm">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 via-cyan-500/80 to-blue-500/60 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                <FiDownloadCloud className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold">App Updates</h1>
                <p className="text-[10px] text-muted-foreground font-medium tracking-wide">Manage version updates</p>
              </div>
            </div>
            <Button size="sm" className="rounded-xl shadow-sm" onClick={openCreateDialog} data-testid="button-new-update">
              <FiPlus className="h-4 w-4 mr-1" />
              New
            </Button>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-6">
        <div className="space-y-3">
          <h2 className="text-sm font-medium flex items-center gap-2">
            <FiSmartphone className="h-4 w-4" />
            FREE FIRE Updates ({freefireUpdates.length})
          </h2>
          {isLoading ? (
            <Card><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
          ) : freefireUpdates.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <p className="text-sm text-muted-foreground">No updates for FREE FIRE</p>
              </CardContent>
            </Card>
          ) : (
            freefireUpdates.map((update) => <UpdateCard key={update._id} update={update} />)
          )}
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-medium flex items-center gap-2">
            <FiSmartphone className="h-4 w-4" />
            BGMI Updates ({bgmiUpdates.length})
          </h2>
          {isLoading ? (
            <Card><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
          ) : bgmiUpdates.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <p className="text-sm text-muted-foreground">No updates for BGMI</p>
              </CardContent>
            </Card>
          ) : (
            bgmiUpdates.map((update) => <UpdateCard key={update._id} update={update} />)
          )}
        </div>
      </main>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="max-w-[90vw] rounded-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingUpdate ? "Edit App Update" : "Create App Update"}</DialogTitle>
            <DialogDescription>
              {editingUpdate ? "Modify the existing version update" : "Publish a new version update for apps"}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
              <FormField
                control={form.control}
                name="game"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Game</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-11" data-testid="select-game">
                          <SelectValue placeholder="Select game" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="FREE_FIRE">FREE FIRE</SelectItem>
                        <SelectItem value="BGMI">BGMI</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="version"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Version</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., 1.0.0" className="h-11" data-testid="input-version" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="updateUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Update URL</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="https://..." className="h-11" data-testid="input-url" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="buttonName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Button Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., Download, Update" className="h-11" data-testid="input-button-name" />
                    </FormControl>
                    <p className="text-xs text-muted-foreground mt-1">Text shown on the update button in app</p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="changelog"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Changelog (Optional)</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="What's new..." className="min-h-[80px]" data-testid="input-changelog" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <FormLabel className="text-sm font-medium">Status</FormLabel>
                      <p className="text-xs text-muted-foreground">
                        {field.value ? "Update is visible to app users" : "Update is hidden from app users"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium ${field.value ? 'text-green-500' : 'text-muted-foreground'}`}>
                        {field.value ? "Active" : "Inactive"}
                      </span>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-active" />
                      </FormControl>
                    </div>
                  </FormItem>
                )}
              />

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeDialog}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="min-w-[120px]"
                  disabled={createUpdateMutation.isPending || editUpdateMutation.isPending}
                  data-testid="button-submit-update"
                >
                  {createUpdateMutation.isPending || editUpdateMutation.isPending ? (
                    <>
                      <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                      {editingUpdate ? "Saving..." : "Publishing..."}
                    </>
                  ) : (
                    <>
                      <FiUploadCloud className="mr-2 h-4 w-4" />
                      {editingUpdate ? "Save Changes" : "Publish Update"}
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete App Update</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this update?
              {updateToDelete && (
                <span className="block mt-2 font-medium text-foreground">
                  {updateToDelete.game} v{updateToDelete.version}
                </span>
              )}
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => updateToDelete && deleteUpdateMutation.mutate(updateToDelete._id)}
              disabled={deleteUpdateMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteUpdateMutation.isPending ? (
                <>
                  <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <FiTrash2 className="mr-2 h-4 w-4" />
                  Delete
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AdminNav />
    </div>
  );
}
