import { useState } from "react";
import { useLocation } from "wouter";
import { FiHome, FiUsers, FiGift, FiDatabase, FiCode, FiDownloadCloud, FiLogOut, FiActivity, FiMenu, FiX } from "react-icons/fi";
import { useAdminAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const mainNavItems = [
  { path: "/admin", icon: FiHome, label: "Overview" },
  { path: "/admin/resellers", icon: FiUsers, label: "Resellers" },
  { path: "/admin/tokens", icon: FiGift, label: "Tokens" },
];

const menuNavItems = [
  { path: "/admin/logs", icon: FiActivity, label: "Logs" },
  { path: "/admin/updates", icon: FiDownloadCloud, label: "Updates" },
  { path: "/admin/backup", icon: FiDatabase, label: "Backup" },
  { path: "/admin/docs", icon: FiCode, label: "API Docs" },
];

const allNavItems = [
  { path: "/admin", icon: FiHome, label: "Overview" },
  { path: "/admin/resellers", icon: FiUsers, label: "Resellers" },
  { path: "/admin/tokens", icon: FiGift, label: "Tokens" },
  { path: "/admin/logs", icon: FiActivity, label: "Logs" },
  { path: "/admin/updates", icon: FiDownloadCloud, label: "Updates" },
  { path: "/admin/backup", icon: FiDatabase, label: "Backup" },
  { path: "/admin/docs", icon: FiCode, label: "API Docs" },
];

export function AdminNav() {
  const [location, setLocation] = useLocation();
  const { logout } = useAdminAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setLocation("/");
  };

  const handleNavClick = (path: string) => {
    setLocation(path);
    setMenuOpen(false);
  };

  const isActiveInMenu = menuNavItems.some(item => item.path === location);

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-xl border-t border-border/50 z-50 md:hidden">
        <div className="flex items-center justify-around px-3 py-2.5 max-w-md mx-auto">
          {mainNavItems.map((item) => {
            const isActive = location === item.path;
            return (
              <button
                key={item.path}
                onClick={() => setLocation(item.path)}
                className={cn(
                  "flex flex-col items-center justify-center py-1.5 px-3 rounded-xl min-w-[60px] transition-all duration-200",
                  isActive
                    ? "text-primary bg-primary/15 shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
                data-testid={`nav-${item.label.toLowerCase()}`}
              >
                <item.icon className={cn("h-5 w-5 transition-transform", isActive && "scale-110")} />
                <span className="text-[10px] mt-1 font-medium">{item.label}</span>
              </button>
            );
          })}
          
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <button
                className={cn(
                  "flex flex-col items-center justify-center py-1.5 px-3 rounded-xl min-w-[60px] transition-all duration-200",
                  isActiveInMenu
                    ? "text-primary bg-primary/15 shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
                data-testid="nav-menu"
              >
                <FiMenu className="h-5 w-5" />
                <span className="text-[10px] mt-1 font-medium">Menu</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-auto max-h-[70vh] rounded-t-3xl pb-8">
              <SheetHeader className="pb-4">
                <SheetTitle className="text-left text-lg">Menu</SheetTitle>
              </SheetHeader>
              <div className="grid grid-cols-2 gap-3">
                {menuNavItems.map((item) => {
                  const isActive = location === item.path;
                  return (
                    <button
                      key={item.path}
                      onClick={() => handleNavClick(item.path)}
                      className={cn(
                        "flex items-center gap-3 p-4 rounded-xl border transition-all duration-200",
                        isActive
                          ? "bg-primary/10 border-primary/30 text-primary"
                          : "bg-muted/30 border-border/50 hover:bg-muted/50 hover:border-border"
                      )}
                    >
                      <div className={cn(
                        "p-2.5 rounded-lg",
                        isActive ? "bg-primary/20" : "bg-muted"
                      )}>
                        <item.icon className="h-5 w-5" />
                      </div>
                      <span className="font-medium text-sm">{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-6 pt-4 border-t border-border/50">
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 p-4 rounded-xl w-full text-destructive bg-destructive/5 hover:bg-destructive/10 transition-colors border border-destructive/20"
                  data-testid="nav-logout-mobile"
                >
                  <div className="p-2.5 rounded-lg bg-destructive/10">
                    <FiLogOut className="h-5 w-5" />
                  </div>
                  <span className="font-medium text-sm">Logout</span>
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>

      <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-xl border-t border-border/50 z-50 hidden md:block">
        <div className="flex items-center justify-center gap-1 px-4 py-2.5 max-w-2xl mx-auto">
          {allNavItems.map((item) => {
            const isActive = location === item.path;
            return (
              <button
                key={item.path}
                onClick={() => setLocation(item.path)}
                className={cn(
                  "flex flex-col items-center justify-center py-1.5 px-4 rounded-xl min-w-[64px] transition-all duration-200",
                  isActive
                    ? "text-primary bg-primary/15 shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
                data-testid={`nav-desktop-${item.label.toLowerCase()}`}
              >
                <item.icon className={cn("h-5 w-5 transition-transform", isActive && "scale-110")} />
                <span className="text-[10px] mt-1 font-medium">{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={handleLogout}
            className="flex flex-col items-center justify-center py-1.5 px-4 rounded-xl min-w-[64px] text-destructive hover:bg-destructive/10 transition-all duration-200"
            data-testid="nav-logout"
          >
            <FiLogOut className="h-5 w-5" />
            <span className="text-[10px] mt-1 font-medium">Logout</span>
          </button>
        </div>
      </nav>
    </>
  );
}
