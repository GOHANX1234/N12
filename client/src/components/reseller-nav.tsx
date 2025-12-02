import { useLocation } from "wouter";
import { FiHome, FiKey, FiZap, FiLogOut, FiUser } from "react-icons/fi";
import { useResellerAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const navItems = [
  { path: "/reseller", icon: FiHome, label: "Overview" },
  { path: "/reseller/generate", icon: FiZap, label: "Generate" },
  { path: "/reseller/keys", icon: FiKey, label: "Keys" },
  { path: "/reseller/profile", icon: FiUser, label: "Profile" },
];

export function ResellerNav() {
  const [location, setLocation] = useLocation();
  const { logout } = useResellerAuth();

  const handleLogout = () => {
    logout();
    setLocation("/reseller/login");
  };

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-xl border-t border-border/50 z-50 md:hidden">
        <div className="flex items-center justify-around px-3 py-2.5 max-w-md mx-auto">
          {navItems.map((item) => {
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
          <button
            onClick={handleLogout}
            className="flex flex-col items-center justify-center py-1.5 px-3 rounded-xl min-w-[60px] text-destructive hover:bg-destructive/10 transition-all duration-200"
            data-testid="nav-logout"
          >
            <FiLogOut className="h-5 w-5" />
            <span className="text-[10px] mt-1 font-medium">Logout</span>
          </button>
        </div>
      </nav>

      <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-xl border-t border-border/50 z-50 hidden md:block">
        <div className="flex items-center justify-center gap-1 px-4 py-2.5 max-w-2xl mx-auto">
          {navItems.map((item) => {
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
