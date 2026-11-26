import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { profileService, type UserProfile } from "@/services/profileService";
import { authService } from "@/services/authService";
import { ChevronRight, LogOut, User } from "lucide-react";
import hospitalityLogo from "@/assets/hospitality-logo-color.png";

interface AdminNavbarProps {
  breadcrumbs?: string[];
  activeTitle?: string;
  onLogout?: () => void;
}

export const AdminNavbar: React.FC<AdminNavbarProps> = ({
  breadcrumbs = [],
  activeTitle,
  onLogout,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const basePrefix = location.pathname.startsWith("/admin")
    ? "/admin"
    : "/managementView";
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(() => {
    return (profileService.getCachedUser() || authService.getUser()) as UserProfile | null;
  });

  // Call user API: GET 'https://globalhospitalitymap.com/api/user'
  useEffect(() => {
    let isMounted = true;

    profileService
      .getUser()
      .then((data) => {
        if (isMounted && data) {
          setUser(data);
        }
      })
      .catch((err) => {
        // Fall back gracefully to cached/local user data if API returns 401 or network error
        console.warn("User profile fetch:", err?.message || err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // ignore
    }
    profileService.clearProfile();
    if (onLogout) {
      onLogout();
    } else {
      navigate("/login");
    }
  };

  const displayName = user?.name || "Admin User";
  const displayEmail = user?.email || "admin@hospitalitymap.com";
  const firstName = displayName.trim().split(/\s+/)[0] || displayName;
  const firstLetter = firstName.charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-50 w-full bg-white text-gray-900 border-b border-gray-200">
      <div className="flex h-12 items-center justify-between px-4">
        {/* Left Section: Brand Logo & Breadcrumb */}
        <div className="flex items-center gap-5 md:gap-8">
          {/* Logo matching the mystery audit brand */}
          <Link
            to={basePrefix}
            className="flex items-center transition-opacity hover:opacity-95 shrink-0"
          >
            <img
              src={hospitalityLogo}
              alt="Hospitality Mystery Audit Professionals"
              className="h-10 w-auto object-contain"
            />
          </Link>

          {/* Page-wise Breadcrumbs */}
          {(() => {
            const items =
              activeTitle &&
              breadcrumbs[breadcrumbs.length - 1] !== activeTitle
                ? [...breadcrumbs, activeTitle]
                : breadcrumbs;

            if (items.length === 0) return null;

            return (
              <nav
                aria-label="Breadcrumb"
                className="hidden sm:flex items-center gap-1 text-xs"
              >
                {items.map((crumb, idx) => {
                  const isLast = idx === items.length - 1;
                  const targetPath =
                    crumb === "Application"
                      ? `${basePrefix}/dashboard`
                      : crumb === "Hotel Audit List"
                        ? `${basePrefix}/audits`
                        : null;

                  return (
                    <React.Fragment key={`${crumb}-${idx}`}>
                      {idx > 0 && (
                        <ChevronRight className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                      )}
                      {isLast ? (
                        <span className="font-bold text-[#16367a] truncate max-w-[200px]">
                          {crumb}
                        </span>
                      ) : targetPath ? (
                        <Link
                          to={targetPath}
                          className="font-medium text-gray-500 hover:text-[#16367a] transition truncate max-w-[160px]"
                        >
                          {crumb}
                        </Link>
                      ) : (
                        <span className="font-medium text-gray-500 truncate max-w-[160px]">
                          {crumb}
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </nav>
            );
          })()}

        </div>

        {/* Right Section: Profile Avatar and Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1 cursor-pointer text-left"
            title={displayName}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#16367a] text-white shadow-2xs shrink-0">
              {firstLetter ? (
                <span className="text-xs font-bold uppercase text-white">
                  {firstLetter}
                </span>
              ) : (
                <User className="h-4 w-4 text-white" />
              )}
            </span>
            <div className="hidden sm:flex flex-col leading-tight">
              <span className="text-xs font-bold capitalize text-gray-900">
                {firstName}
              </span>
              <span className="text-[10px] font-semibold text-gray-500 capitalize">
                {user?.role || "Admin"}
              </span>
            </div>
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-lg bg-white py-1.5 shadow-xl ring-1 ring-black/5 text-gray-800 z-50">
              <div className="px-4 py-2.5 border-b border-gray-100">
                <p className="text-xs font-semibold text-gray-900 truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-gray-500 truncate">
                  {displayEmail}
                </p>
                {user?.role && (
                  <span className="mt-1 inline-block rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 capitalize">
                    {user.role}
                  </span>
                )}
              </div>

              <Link
                to="/profile"
                onClick={() => setDropdownOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-gray-50 transition"
              >
                <User className="h-3.5 w-3.5 text-gray-500" />
                My Profile
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 text-left transition"
              >
                <LogOut className="h-3.5 w-3.5 text-red-500" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminNavbar;
