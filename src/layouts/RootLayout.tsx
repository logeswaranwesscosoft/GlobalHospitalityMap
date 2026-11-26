import { Outlet, Link, useLocation } from "react-router-dom";
import { Globe, Map, Search, User, Settings, LogIn, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: Globe },
  { to: "/map", label: "Map", icon: Map },
  { to: "/venues", label: "Venues", icon: Search },
  { to: "/managementView", label: "Management", icon: ShieldCheck },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

export default function RootLayout() {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen">
      {/* Top navigation bar */}
      <nav className="sticky top-0 z-50 flex items-center justify-between border-b bg-white/80 px-6 py-2 backdrop-blur">
        <Link to="/" className="flex items-center gap-2 font-bold text-red-900">
          <Globe className="h-5 w-5" />
          Global Hospitality Map
        </Link>

        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <Button
                key={to}
                variant="ghost"
                size="sm"
                className={cn(
                  pathname === to && "bg-red-50 text-red-900"
                )}
                render={<Link to={to} />}
              >
                <Icon className="mr-1.5 h-4 w-4" />
                {label}
              </Button>
            ))}
          </div>

          <Button
            size="sm"
            variant="outline"
            className="border-red-900 text-red-900 hover:bg-red-50"
            render={<Link to="/login" />}
          >
            <LogIn className="mr-1.5 h-4 w-4" />
            Sign In
          </Button>
        </div>
      </nav>

      {/* Page content */}
      <Outlet />
    </div>
  );
}
