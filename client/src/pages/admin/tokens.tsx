import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { FiGift, FiCopy, FiCheck, FiLoader, FiPlus, FiTrash2 } from "react-icons/fi";
import { AdminNav } from "@/components/admin-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ReferralToken } from "@shared/schema";

export default function AdminTokens() {
  const { toast } = useToast();
  const [creditAmount, setCreditAmount] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; tokenId: string; tokenValue: string; creditAmount: number } | null>(null);

  const { data: tokens, isLoading } = useQuery<ReferralToken[]>({
    queryKey: ["/api/admin/tokens"],
  });

  const createTokenMutation = useMutation({
    mutationFn: async (amount: number) => {
      return apiRequest("POST", "/api/admin/tokens", { creditAmount: amount });
    },
    onSuccess: (data: { token: ReferralToken }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tokens"] });
      const credits = data.token.creditAmount;
      toast({
        title: "Token Created",
        description: credits > 0 
          ? `New referral token with ${credits} credits created`
          : "New referral token created (0 credits)",
      });
      setCreditAmount("");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteTokenMutation = useMutation({
    mutationFn: async (tokenId: string) => {
      return apiRequest("DELETE", `/api/admin/tokens/${tokenId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tokens"] });
      toast({
        title: "Token Deleted",
        description: "Unused referral token has been deleted",
      });
      setDeleteDialog(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const copyToClipboard = async (token: string) => {
    await navigator.clipboard.writeText(token);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
    toast({ title: "Copied", description: "Token copied to clipboard" });
  };

  const unusedTokens = tokens?.filter((t) => !t.used) || [];
  const usedTokens = tokens?.filter((t) => t.used) || [];

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-gradient-to-r from-card via-card/98 to-card backdrop-blur-xl border-b border-border/50 shadow-sm">
        <div className="px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 via-amber-500/80 to-amber-500/60 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <FiGift className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Referral Tokens</h1>
              <p className="text-[10px] text-muted-foreground font-medium tracking-wide">Generate and manage codes</p>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-6">
        <Card className="border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FiGift className="h-4 w-4 text-primary" />
              Generate New Token
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm text-muted-foreground mb-2 block">
                Credit Amount <span className="text-xs text-primary/70">(optional, max 1000)</span>
              </label>
              <Input
                type="number"
                value={creditAmount}
                onChange={(e) => setCreditAmount(e.target.value)}
                placeholder="Enter credits (leave empty for 0)"
                className="h-11 bg-muted/50"
                max={1000}
                min={0}
                data-testid="input-token-credits"
              />
              {creditAmount && parseInt(creditAmount) > 1000 && (
                <p className="text-xs text-destructive mt-1">
                  Maximum credit amount is 1000
                </p>
              )}
              {creditAmount && parseInt(creditAmount) < 0 && (
                <p className="text-xs text-destructive mt-1">
                  Credit amount cannot be negative
                </p>
              )}
            </div>
            <div className="flex gap-2 flex-wrap">
              {[0, 50, 100, 200, 500, 1000].map((amount) => (
                <Button
                  key={amount}
                  variant="outline"
                  size="sm"
                  onClick={() => setCreditAmount(amount.toString())}
                  className={amount === 0 ? "border-primary/50" : ""}
                  data-testid={`button-preset-${amount}`}
                >
                  {amount}
                </Button>
              ))}
            </div>
            <Button
              className="w-full h-11"
              onClick={() => {
                const amount = creditAmount ? parseInt(creditAmount) : 0;
                createTokenMutation.mutate(amount);
              }}
              disabled={createTokenMutation.isPending || (creditAmount !== "" && (parseInt(creditAmount) > 1000 || parseInt(creditAmount) < 0))}
              data-testid="button-generate-token"
            >
              {createTokenMutation.isPending ? (
                <>
                  <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FiPlus className="mr-2 h-4 w-4" />
                  Generate Token {creditAmount ? `(${creditAmount} credits)` : "(0 credits)"}
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            Unused Tokens ({unusedTokens.length})
          </h2>
          
          {isLoading ? (
            [...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <Skeleton className="h-6 w-48 mb-2" />
                  <Skeleton className="h-4 w-24" />
                </CardContent>
              </Card>
            ))
          ) : unusedTokens.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <p className="text-sm text-muted-foreground">No unused tokens available</p>
              </CardContent>
            </Card>
          ) : (
            unusedTokens.map((token) => (
              <Card key={token._id} className="border-green-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <code className="text-sm font-mono text-primary truncate block">
                        {token.tokenValue}
                      </code>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-xs">
                          {token.creditAmount} Credits
                        </Badge>
                        <Badge variant="outline" className="text-xs bg-green-500/10 text-green-500">
                          Available
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => copyToClipboard(token.tokenValue)}
                        data-testid={`button-copy-${token._id}`}
                      >
                        {copiedToken === token.tokenValue ? (
                          <FiCheck className="h-4 w-4 text-green-500" />
                        ) : (
                          <FiCopy className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-500 hover:text-red-600"
                        onClick={() => setDeleteDialog({ open: true, tokenId: token._id, tokenValue: token.tokenValue, creditAmount: token.creditAmount })}
                        data-testid={`button-delete-${token._id}`}
                      >
                        <FiTrash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {usedTokens.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-medium text-muted-foreground">
              Used Tokens ({usedTokens.length})
            </h2>
            {usedTokens.map((token) => (
              <Card key={token._id} className="border-zinc-700/50 bg-zinc-900/30">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <code className="text-sm font-mono truncate block text-zinc-500">
                        {token.tokenValue}
                      </code>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-xs bg-zinc-800/80 text-zinc-400 border-zinc-700">
                          {token.creditAmount} Credits
                        </Badge>
                        <Badge variant="outline" className="text-xs bg-zinc-800/50 text-zinc-500 border-zinc-700">
                          Used by: {token.usedBy || "Unknown"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Delete Token Confirmation Dialog */}
      <Dialog open={deleteDialog?.open} onOpenChange={(open) => !open && setDeleteDialog(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FiTrash2 className="h-5 w-5 text-red-500" />
              Delete Referral Token
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this unused referral token? This token has{" "}
              <span className="font-semibold text-foreground">{deleteDialog?.creditAmount} credits</span> and will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <div className="p-3 bg-muted/50 rounded-md mt-2">
            <p className="text-xs text-muted-foreground mb-1">Token Value</p>
            <code className="text-sm font-mono text-foreground break-all">{deleteDialog?.tokenValue}</code>
          </div>
          <DialogFooter className="flex gap-2 mt-4">
            <Button 
              variant="outline" 
              onClick={() => setDeleteDialog(null)}
              data-testid="button-cancel-delete-token"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteDialog) {
                  deleteTokenMutation.mutate(deleteDialog.tokenId);
                }
              }}
              disabled={deleteTokenMutation.isPending}
              data-testid="button-confirm-delete-token"
            >
              {deleteTokenMutation.isPending ? (
                <FiLoader className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <FiTrash2 className="h-4 w-4 mr-1" />
                  Delete Token
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminNav />
    </div>
  );
}
