import { useState } from "react";
import { FiCode, FiCopy, FiCheck, FiChevronDown, FiChevronUp } from "react-icons/fi";
import { AdminNav } from "@/components/admin-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface Endpoint {
  method: "GET" | "POST";
  path: string;
  description: string;
  request?: string;
  response: string;
}

const endpoints: Endpoint[] = [
  {
    method: "POST",
    path: "/api/key/validate",
    description: "Validate a license key and register device. Returns key status and expiry info.",
    request: `{
  "key": "YOUR-KEY-HERE",
  "deviceId": "UNIQUE-DEVICE-ID",
  "game": "FREE_FIRE" | "BGMI"
}`,
    response: `{
  "success": true,
  "data": {
    "valid": true,
    "expiresAt": "2024-12-31T23:59:59Z",
    "remainingDays": 7,
    "game": "FREE_FIRE",
    "deviceLimit": 1,
    "devicesUsed": 1
  }
}`,
  },
  {
    method: "POST",
    path: "/api/credential/validate",
    description: "Validate user credentials (username/password) and register device. Returns status and expiry info.",
    request: `{
  "username": "YOUR-USERNAME",
  "password": "YOUR-PASSWORD",
  "deviceId": "UNIQUE-DEVICE-ID",
  "game": "FREE_FIRE" | "BGMI"
}`,
    response: `{
  "success": true,
  "data": {
    "valid": true,
    "expiresAt": "2024-12-31T23:59:59Z",
    "remainingDays": 7,
    "game": "FREE_FIRE",
    "deviceLimit": 1,
    "devicesUsed": 1
  }
}`,
  },
  {
    method: "GET",
    path: "/api/key/check/:key",
    description: "Quick check if a key exists and is valid (no device registration)",
    response: `{
  "success": true,
  "data": {
    "exists": true,
    "isActive": true,
    "isExpired": false,
    "game": "FREE_FIRE"
  }
}`,
  },
  {
    method: "GET",
    path: "/api/credential/check/:username",
    description: "Quick check if a credential exists and is valid (no device registration)",
    response: `{
  "success": true,
  "data": {
    "exists": true,
    "isActive": true,
    "isExpired": false,
    "game": "FREE_FIRE"
  }
}`,
  },
  {
    method: "GET",
    path: "/api/update/check/:game",
    description: "Check for available app updates for a specific game (only returns active updates)",
    response: `{
  "success": true,
  "data": {
    "hasUpdate": true,
    "version": "1.2.0",
    "updateUrl": "https://...",
    "buttonName": "Download",
    "changelog": "Bug fixes and improvements"
  }
}`,
  },
  {
    method: "POST",
    path: "/api/key/deactivate",
    description: "Deactivate a key (admin/reseller only)",
    request: `{
  "key": "YOUR-KEY-HERE"
}`,
    response: `{
  "success": true,
  "message": "Key deactivated successfully"
}`,
  },
];

export default function AdminDocs() {
  const { toast } = useToast();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [expandedEndpoint, setExpandedEndpoint] = useState<number | null>(null);

  const copyCode = async (code: string, id: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
    toast({ title: "Copied", description: "Code copied to clipboard" });
  };

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://your-domain.com";

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 bg-gradient-to-r from-card via-card/98 to-card backdrop-blur-xl border-b border-border/50 shadow-sm">
        <div className="px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 via-pink-500/80 to-pink-500/60 flex items-center justify-center shadow-lg shadow-pink-500/20">
              <FiCode className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">API Documentation</h1>
              <p className="text-[10px] text-muted-foreground font-medium tracking-wide">Integration guide for apps</p>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-4">
        <Card className="border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FiCode className="h-4 w-4 text-primary" />
              Base URL
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between gap-2 p-3 bg-muted/50 rounded-lg">
              <code className="text-sm font-mono text-primary truncate">{baseUrl}</code>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => copyCode(baseUrl, "base-url")}
              >
                {copiedCode === "base-url" ? (
                  <FiCheck className="h-4 w-4 text-green-500" />
                ) : (
                  <FiCopy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">API Endpoints</h2>

          {endpoints.map((endpoint, index) => (
            <Card key={index}>
              <CardContent className="p-4">
                <button
                  className="w-full text-left"
                  onClick={() => setExpandedEndpoint(expandedEndpoint === index ? null : index)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant={endpoint.method === "GET" ? "secondary" : "default"}
                          className="text-xs"
                        >
                          {endpoint.method}
                        </Badge>
                        <code className="text-xs font-mono truncate">{endpoint.path}</code>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{endpoint.description}</p>
                    </div>
                    {expandedEndpoint === index ? (
                      <FiChevronUp className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    ) : (
                      <FiChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    )}
                  </div>
                </button>

                {expandedEndpoint === index && (
                  <div className="mt-4 space-y-3 border-t border-border pt-4">
                    {endpoint.request && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium">Request Body</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 text-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyCode(endpoint.request!, `req-${index}`);
                            }}
                          >
                            {copiedCode === `req-${index}` ? (
                              <FiCheck className="h-3 w-3 mr-1 text-green-500" />
                            ) : (
                              <FiCopy className="h-3 w-3 mr-1" />
                            )}
                            Copy
                          </Button>
                        </div>
                        <pre className="text-xs font-mono p-3 bg-muted/50 rounded-lg overflow-x-auto">
                          {endpoint.request}
                        </pre>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium">Response</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyCode(endpoint.response, `res-${index}`);
                          }}
                        >
                          {copiedCode === `res-${index}` ? (
                            <FiCheck className="h-3 w-3 mr-1 text-green-500" />
                          ) : (
                            <FiCopy className="h-3 w-3 mr-1" />
                          )}
                          Copy
                        </Button>
                      </div>
                      <pre className="text-xs font-mono p-3 bg-muted/50 rounded-lg overflow-x-auto">
                        {endpoint.response}
                      </pre>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Integration Examples</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Android/Java Example */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium">Android / Java</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => copyCode(`// Validate key in your app
String url = "${baseUrl}/api/key/validate";
JSONObject body = new JSONObject();
body.put("key", userKey);
body.put("deviceId", getDeviceId());
body.put("game", "FREE_FIRE");

// Make POST request and handle response`, "android-example")}
                  >
                    {copiedCode === "android-example" ? (
                      <FiCheck className="h-3 w-3 mr-1 text-green-500" />
                    ) : (
                      <FiCopy className="h-3 w-3 mr-1" />
                    )}
                    Copy
                  </Button>
                </div>
                <pre className="text-xs font-mono p-3 bg-muted/50 rounded-lg overflow-x-auto whitespace-pre-wrap">
{`// Validate key in your app
String url = "${baseUrl}/api/key/validate";
JSONObject body = new JSONObject();
body.put("key", userKey);
body.put("deviceId", getDeviceId());
body.put("game", "FREE_FIRE");

// Make POST request and handle response`}
                </pre>
              </div>

              {/* C Example */}
              <div className="space-y-2 border-t border-border/50 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium">C / libcurl</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => copyCode(`#include <curl/curl.h>
#include <string.h>

// Validate key using libcurl
CURL *curl = curl_easy_init();
if (curl) {
  const char *url = "${baseUrl}/api/key/validate";
  const char *json_data = "{\\"key\\":\\"YOUR-KEY\\",\\"deviceId\\":\\"DEVICE-ID\\",\\"game\\":\\"FREE_FIRE\\"}";
  
  curl_easy_setopt(curl, CURLOPT_URL, url);
  curl_easy_setopt(curl, CURLOPT_POSTFIELDS, json_data);
  curl_easy_setopt(curl, CURLOPT_HTTPHEADER, 
    "Content-Type: application/json");
  
  // Perform request and handle response
  curl_easy_perform(curl);
  curl_easy_cleanup(curl);
}`, "c-example")}
                  >
                    {copiedCode === "c-example" ? (
                      <FiCheck className="h-3 w-3 mr-1 text-green-500" />
                    ) : (
                      <FiCopy className="h-3 w-3 mr-1" />
                    )}
                    Copy
                  </Button>
                </div>
                <pre className="text-xs font-mono p-3 bg-muted/50 rounded-lg overflow-x-auto whitespace-pre-wrap">
{`#include <curl/curl.h>
#include <string.h>

// Validate key using libcurl
CURL *curl = curl_easy_init();
if (curl) {
  const char *url = "${baseUrl}/api/key/validate";
  const char *json_data = "{\\"key\\":\\"YOUR-KEY\\",\\"deviceId\\":\\"DEVICE-ID\\",\\"game\\":\\"FREE_FIRE\\"}";
  
  curl_easy_setopt(curl, CURLOPT_URL, url);
  curl_easy_setopt(curl, CURLOPT_POSTFIELDS, json_data);
  curl_easy_setopt(curl, CURLOPT_HTTPHEADER, 
    "Content-Type: application/json");
  
  // Perform request and handle response
  curl_easy_perform(curl);
  curl_easy_cleanup(curl);
}`}
                </pre>
              </div>

              {/* C++ Example */}
              <div className="space-y-2 border-t border-border/50 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium">C++ / CURL</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => copyCode(`#include <iostream>
#include <curl/curl.h>
#include <nlohmann/json.hpp>

using json = nlohmann::json;

size_t WriteCallback(void* contents, size_t size, 
                     size_t nmemb, std::string* s) {
  s->append((char*)contents, size * nmemb);
  return size * nmemb;
}

void validateKey(const std::string& apiKey, 
                 const std::string& deviceId) {
  CURL* curl = curl_easy_init();
  if (!curl) return;
  
  json request = {
    {"key", apiKey},
    {"deviceId", deviceId},
    {"game", "FREE_FIRE"}
  };
  
  std::string jsonStr = request.dump();
  std::string response;
  
  curl_easy_setopt(curl, CURLOPT_URL, 
    "${baseUrl}/api/key/validate");
  curl_easy_setopt(curl, CURLOPT_POSTFIELDS, 
    jsonStr.c_str());
  curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, 
    WriteCallback);
  curl_easy_setopt(curl, CURLOPT_WRITEDATA, &response);
  
  curl_easy_perform(curl);
  
  auto result = json::parse(response);
  std::cout << "Valid: " << result["data"]["valid"] 
    << std::endl;
  
  curl_easy_cleanup(curl);
}`, "cpp-example")}
                  >
                    {copiedCode === "cpp-example" ? (
                      <FiCheck className="h-3 w-3 mr-1 text-green-500" />
                    ) : (
                      <FiCopy className="h-3 w-3 mr-1" />
                    )}
                    Copy
                  </Button>
                </div>
                <pre className="text-xs font-mono p-3 bg-muted/50 rounded-lg overflow-x-auto whitespace-pre-wrap">
{`#include <iostream>
#include <curl/curl.h>
#include <nlohmann/json.hpp>

using json = nlohmann::json;

size_t WriteCallback(void* contents, size_t size, 
                     size_t nmemb, std::string* s) {
  s->append((char*)contents, size * nmemb);
  return size * nmemb;
}

void validateKey(const std::string& apiKey, 
                 const std::string& deviceId) {
  CURL* curl = curl_easy_init();
  if (!curl) return;
  
  json request = {
    {"key", apiKey},
    {"deviceId", deviceId},
    {"game", "FREE_FIRE"}
  };
  
  std::string jsonStr = request.dump();
  std::string response;
  
  curl_easy_setopt(curl, CURLOPT_URL, 
    "${baseUrl}/api/key/validate");
  curl_easy_setopt(curl, CURLOPT_POSTFIELDS, 
    jsonStr.c_str());
  curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, 
    WriteCallback);
  curl_easy_setopt(curl, CURLOPT_WRITEDATA, &response);
  
  curl_easy_perform(curl);
  
  auto result = json::parse(response);
  std::cout << "Valid: " << result["data"]["valid"] 
    << std::endl;
  
  curl_easy_cleanup(curl);
}`}
                </pre>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      <AdminNav />
    </div>
  );
}
