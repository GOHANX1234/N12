import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FiKey, FiLoader, FiCopy, FiCheck, FiMinus, FiPlus, FiAlertCircle, FiZap, FiDollarSign, FiUser } from "react-icons/fi";
import { ResellerNav } from "@/components/reseller-nav";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useResellerAuth } from "@/lib/auth";
import { useResellerWebSocket } from "@/hooks/use-reseller-websocket";
import { insertKeySchema, insertUserCredentialSchema, type InsertKey, type InsertUserCredential } from "@shared/schema";
import { z } from "zod";

interface GeneratedKey {
  keyValue: string;
  game: string;
  deviceLimit: number;
  expiryDays: number;
}

interface GeneratedCredential {
  username: string;
  password: string;
  game: string;
  deviceLimit: number;
  expiryDays: number;
}

type AuthType = "key" | "userpass";

export default function ResellerGenerate() {
  const { toast } = useToast();
  const { reseller, updateCredits } = useResellerAuth();
  const [authType, setAuthType] = useState<AuthType>("key");
  const [generatedKeys, setGeneratedKeys] = useState<GeneratedKey[]>([]);
  const [generatedCredentials, setGeneratedCredentials] = useState<GeneratedCredential[]>([]);
  const [copiedItem, setCopiedItem] = useState<string | null>(null);
  
  useResellerWebSocket();

  const { data: currentCredits } = useQuery<{ credits: number }>({
    queryKey: ["/api/reseller/credits"],
  });

  const keyForm = useForm<InsertKey>({
    resolver: zodResolver(insertKeySchema),
    defaultValues: {
      game: "FREE_FIRE",
      deviceLimit: 1,
      expiryDays: 3,
      numberOfKeys: 1,
      customKey: "",
    },
  });

  const credentialForm = useForm<InsertUserCredential>({
    resolver: zodResolver(insertUserCredentialSchema),
    defaultValues: {
      game: "FREE_FIRE",
      deviceLimit: 1,
      expiryDays: 3,
      numberOfCredentials: 1,
      customUsername: "",
      customPassword: "",
    },
  });

  const numberOfKeys = keyForm.watch("numberOfKeys");
  const numberOfCredentials = credentialForm.watch("numberOfCredentials");
  const credits = currentCredits?.credits || reseller?.credits || 0;

  const generateKeyMutation = useMutation({
    mutationFn: async (data: InsertKey) => {
      return apiRequest<{ keys: GeneratedKey[]; remainingCredits: number }>("POST", "/api/reseller/keys/generate", data);
    },
    onSuccess: (data) => {
      setGeneratedKeys(data.keys);
      setGeneratedCredentials([]);
      updateCredits(data.remainingCredits);
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/credits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/keys"] });
      toast({
        title: "Keys Generated",
        description: `Successfully generated ${data.keys.length} key(s)`,
      });
      keyForm.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Generation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const generateCredentialMutation = useMutation({
    mutationFn: async (data: InsertUserCredential) => {
      return apiRequest<{ credentials: GeneratedCredential[]; remainingCredits: number }>("POST", "/api/reseller/credentials/generate", data);
    },
    onSuccess: (data) => {
      setGeneratedCredentials(data.credentials);
      setGeneratedKeys([]);
      updateCredits(data.remainingCredits);
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/credits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reseller/credentials"] });
      toast({
        title: "Credentials Generated",
        description: `Successfully generated ${data.credentials.length} credential(s)`,
      });
      credentialForm.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Generation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const copyItem = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedItem(text);
    setTimeout(() => setCopiedItem(null), 2000);
    toast({ title: "Copied", description: "Copied to clipboard" });
  };

  const copyAllKeys = async () => {
    const allKeys = generatedKeys.map((k) => k.keyValue).join("\n");
    await navigator.clipboard.writeText(allKeys);
    toast({ title: "Copied", description: "All keys copied to clipboard" });
  };

  const copyAllCredentials = async () => {
    const allCreds = generatedCredentials.map((c) => `${c.username}:${c.password}`).join("\n");
    await navigator.clipboard.writeText(allCreds);
    toast({ title: "Copied", description: "All credentials copied to clipboard" });
  };

  const onKeySubmit = (data: InsertKey) => {
    if ((data.numberOfKeys || 1) > credits) {
      toast({
        title: "Insufficient Credits",
        description: `You need ${data.numberOfKeys} credits but only have ${credits}`,
        variant: "destructive",
      });
      return;
    }
    generateKeyMutation.mutate(data);
  };

  const onCredentialSubmit = (data: InsertUserCredential) => {
    if ((data.numberOfCredentials || 1) > credits) {
      toast({
        title: "Insufficient Credits",
        description: `You need ${data.numberOfCredentials} credits but only have ${credits}`,
        variant: "destructive",
      });
      return;
    }
    generateCredentialMutation.mutate(data);
  };

  const handleAuthTypeChange = (type: AuthType) => {
    setAuthType(type);
    setGeneratedKeys([]);
    setGeneratedCredentials([]);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-gradient-to-r from-primary/10 via-primary/5 to-background border-b border-primary/20 backdrop-blur-sm">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 shadow-lg shadow-green-500/25">
                <FiZap className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground">Generate</h1>
                <p className="text-xs text-muted-foreground">Create keys or credentials</p>
              </div>
            </div>
            <div className="relative">
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/30 shine-effect">
                <FiDollarSign className="h-4 w-4" />
                <span className="font-bold text-sm">{credits}</span>
                <span className="text-xs opacity-90">Credits</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-4">
        {credits === 0 && (
          <Card className="border-yellow-500/30 bg-yellow-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <FiAlertCircle className="h-5 w-5 text-yellow-500" />
                <div>
                  <p className="text-sm font-medium">No Credits Available</p>
                  <p className="text-xs text-muted-foreground">Contact admin to add credits</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-2 p-1 bg-muted/50 rounded-lg">
          <Button
            variant={authType === "key" ? "default" : "ghost"}
            className="flex-1 h-10"
            onClick={() => handleAuthTypeChange("key")}
            data-testid="toggle-key-auth"
          >
            <FiKey className="h-4 w-4 mr-2" />
            License Keys
          </Button>
          <Button
            variant={authType === "userpass" ? "default" : "ghost"}
            className="flex-1 h-10"
            onClick={() => handleAuthTypeChange("userpass")}
            data-testid="toggle-userpass-auth"
          >
            <FiUser className="h-4 w-4 mr-2" />
            User-Pass
          </Button>
        </div>

        {authType === "key" ? (
          <Card className="border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <FiKey className="h-4 w-4 text-primary" />
                Key Configuration
              </CardTitle>
              <CardDescription>Configure and generate new license keys</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...keyForm}>
                <form onSubmit={keyForm.handleSubmit(onKeySubmit)} className="space-y-4">
                  <FormField
                    control={keyForm.control}
                    name="game"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Game</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                    control={keyForm.control}
                    name="deviceLimit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Device Limit</FormLabel>
                        <Select 
                          onValueChange={(val) => field.onChange(parseInt(val))} 
                          defaultValue={field.value?.toString()}
                        >
                          <FormControl>
                            <SelectTrigger className="h-11" data-testid="select-device-limit">
                              <SelectValue placeholder="Select device limit" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="1">1 Device</SelectItem>
                            <SelectItem value="2">2 Devices</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription className="text-xs">
                          Number of devices that can use this key
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={keyForm.control}
                    name="expiryDays"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Expiry Duration</FormLabel>
                        <Select 
                          onValueChange={(val) => field.onChange(parseInt(val))} 
                          defaultValue={field.value?.toString()}
                        >
                          <FormControl>
                            <SelectTrigger className="h-11" data-testid="select-expiry">
                              <SelectValue placeholder="Select expiry" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="3">3 Days</SelectItem>
                            <SelectItem value="7">7 Days</SelectItem>
                            <SelectItem value="30">1 Month</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription className="text-xs">
                          Key expires after first use
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={keyForm.control}
                    name="numberOfKeys"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Keys</FormLabel>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-11 w-11"
                            onClick={() => field.onChange(Math.max(1, (field.value || 1) - 1))}
                            disabled={(field.value || 1) <= 1}
                          >
                            <FiMinus className="h-4 w-4" />
                          </Button>
                          <Input
                            type="number"
                            {...field}
                            onChange={(e) => field.onChange(Math.min(100, Math.max(1, parseInt(e.target.value) || 1)))}
                            className="h-11 text-center"
                            min={1}
                            max={100}
                            data-testid="input-key-count"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-11 w-11"
                            onClick={() => field.onChange(Math.min(100, (field.value || 1) + 1))}
                            disabled={(field.value || 1) >= 100}
                          >
                            <FiPlus className="h-4 w-4" />
                          </Button>
                        </div>
                        <FormDescription className="text-xs">
                          Generate 1-100 keys at once (costs {numberOfKeys} credits)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={keyForm.control}
                    name="customKey"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Custom Key (Optional)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="Enter custom key value"
                            className="h-11 font-mono"
                            data-testid="input-custom-key"
                          />
                        </FormControl>
                        <FormDescription className="text-xs">
                          Leave empty for auto-generated keys. Only works for single key generation.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full h-11"
                    disabled={generateKeyMutation.isPending || credits === 0}
                    data-testid="button-generate"
                  >
                    {generateKeyMutation.isPending ? (
                      <>
                        <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <FiKey className="mr-2 h-4 w-4" />
                        Generate {numberOfKeys} Key{(numberOfKeys || 1) > 1 ? "s" : ""}
                      </>
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <FiUser className="h-4 w-4 text-primary" />
                Credential Configuration
              </CardTitle>
              <CardDescription>Configure and generate username/password pairs</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...credentialForm}>
                <form onSubmit={credentialForm.handleSubmit(onCredentialSubmit)} className="space-y-4">
                  <FormField
                    control={credentialForm.control}
                    name="game"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Game</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-11" data-testid="select-cred-game">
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
                    control={credentialForm.control}
                    name="deviceLimit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Device Limit</FormLabel>
                        <Select 
                          onValueChange={(val) => field.onChange(parseInt(val))} 
                          defaultValue={field.value?.toString()}
                        >
                          <FormControl>
                            <SelectTrigger className="h-11" data-testid="select-cred-device-limit">
                              <SelectValue placeholder="Select device limit" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="1">1 Device</SelectItem>
                            <SelectItem value="2">2 Devices</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription className="text-xs">
                          Number of devices that can use this credential
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={credentialForm.control}
                    name="expiryDays"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Expiry Duration</FormLabel>
                        <Select 
                          onValueChange={(val) => field.onChange(parseInt(val))} 
                          defaultValue={field.value?.toString()}
                        >
                          <FormControl>
                            <SelectTrigger className="h-11" data-testid="select-cred-expiry">
                              <SelectValue placeholder="Select expiry" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="3">3 Days</SelectItem>
                            <SelectItem value="7">7 Days</SelectItem>
                            <SelectItem value="30">1 Month</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription className="text-xs">
                          Credential expires after first use
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={credentialForm.control}
                    name="numberOfCredentials"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Credentials</FormLabel>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-11 w-11"
                            onClick={() => field.onChange(Math.max(1, (field.value || 1) - 1))}
                            disabled={(field.value || 1) <= 1}
                          >
                            <FiMinus className="h-4 w-4" />
                          </Button>
                          <Input
                            type="number"
                            {...field}
                            onChange={(e) => field.onChange(Math.min(100, Math.max(1, parseInt(e.target.value) || 1)))}
                            className="h-11 text-center"
                            min={1}
                            max={100}
                            data-testid="input-cred-count"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-11 w-11"
                            onClick={() => field.onChange(Math.min(100, (field.value || 1) + 1))}
                            disabled={(field.value || 1) >= 100}
                          >
                            <FiPlus className="h-4 w-4" />
                          </Button>
                        </div>
                        <FormDescription className="text-xs">
                          Generate 1-100 credentials at once (costs {numberOfCredentials} credits)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={credentialForm.control}
                      name="customUsername"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Custom Username (Optional)</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Custom username"
                              className="h-11 font-mono"
                              data-testid="input-custom-username"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={credentialForm.control}
                      name="customPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Custom Password (Optional)</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Custom password"
                              className="h-11 font-mono"
                              data-testid="input-custom-password"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Leave empty for auto-generated values. Only works for single credential generation.
                  </p>

                  <Button
                    type="submit"
                    className="w-full h-11"
                    disabled={generateCredentialMutation.isPending || credits === 0}
                    data-testid="button-generate-cred"
                  >
                    {generateCredentialMutation.isPending ? (
                      <>
                        <FiLoader className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <FiUser className="mr-2 h-4 w-4" />
                        Generate {numberOfCredentials} Credential{(numberOfCredentials || 1) > 1 ? "s" : ""}
                      </>
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}

        {generatedKeys.length > 0 && (
          <Card className="border-green-500/20">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <CardTitle className="text-base">Generated Keys</CardTitle>
                {generatedKeys.length > 1 && (
                  <Button size="sm" variant="outline" onClick={copyAllKeys}>
                    <FiCopy className="h-3 w-3 mr-1" />
                    Copy All
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {generatedKeys.map((key, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-muted/50 rounded-lg gap-2"
                >
                  <div className="flex-1 min-w-0">
                    <code className="text-sm font-mono text-primary truncate block">
                      {key.keyValue}
                    </code>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="outline" className="text-xs">{key.game}</Badge>
                      <Badge variant="secondary" className="text-xs">{key.expiryDays}d</Badge>
                      <Badge variant="secondary" className="text-xs">{key.deviceLimit} dev</Badge>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => copyItem(key.keyValue)}
                  >
                    {copiedItem === key.keyValue ? (
                      <FiCheck className="h-4 w-4 text-green-500" />
                    ) : (
                      <FiCopy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {generatedCredentials.length > 0 && (
          <Card className="border-green-500/20">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <CardTitle className="text-base">Generated Credentials</CardTitle>
                {generatedCredentials.length > 1 && (
                  <Button size="sm" variant="outline" onClick={copyAllCredentials}>
                    <FiCopy className="h-3 w-3 mr-1" />
                    Copy All
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {generatedCredentials.map((cred, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-muted/50 rounded-lg gap-2"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">User:</span>
                        <code className="text-sm font-mono text-primary truncate">
                          {cred.username}
                        </code>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">Pass:</span>
                        <code className="text-sm font-mono text-primary truncate">
                          {cred.password}
                        </code>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="outline" className="text-xs">{cred.game}</Badge>
                      <Badge variant="secondary" className="text-xs">{cred.expiryDays}d</Badge>
                      <Badge variant="secondary" className="text-xs">{cred.deviceLimit} dev</Badge>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => copyItem(`${cred.username}:${cred.password}`)}
                  >
                    {copiedItem === `${cred.username}:${cred.password}` ? (
                      <FiCheck className="h-4 w-4 text-green-500" />
                    ) : (
                      <FiCopy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </main>

      <ResellerNav />
    </div>
  );
}
