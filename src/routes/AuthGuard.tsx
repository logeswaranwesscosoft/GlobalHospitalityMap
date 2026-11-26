import { Navigate, Outlet, useLocation } from "react-router-dom";
import { authService } from "@/services/authService";

function getDashboardPath(): string {
  const user = authService.getUser();
  const userType = (user?.user_type || "").toString().toLowerCase().trim();
  if (userType === "ho" || userType.includes("hotel")) {
    return "/hotel/dashboard";
  }
  return "/admin/dashboard";
}

interface RequireAuthProps {
  allowedRole?: "admin" | "hotel";
}

/**
 * Protects private routes: redirects unauthenticated users to /login,
 * and keeps authenticated users within their role's portal.
 */
export function RequireAuth({ allowedRole }: RequireAuthProps) {
  const location = useLocation();
  const isAuthenticated = authService.isAuthenticated();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRole) {
    const user = authService.getUser();
    const userType = (user?.user_type || "").toString().toLowerCase().trim();
    const isHotelUser = userType === "ho" || userType.includes("hotel");

    if (allowedRole === "admin" && isHotelUser) {
      return <Navigate to="/hotel/dashboard" replace />;
    }
    if (allowedRole === "hotel" && userType === "ad") {
      return <Navigate to="/admin/dashboard" replace />;
    }
  }

  return <Outlet />;
}

/**
 * Wraps guest-only auth pages (/login, /forgot-password, /reset-password):
 * if already logged in, redirects straight to the user's dashboard.
 */
export function RedirectIfAuthenticated() {
  if (authService.isAuthenticated()) {
    return <Navigate to={getDashboardPath()} replace />;
  }
  return <Outlet />;
}
