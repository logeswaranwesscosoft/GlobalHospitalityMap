import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import AdminNavbar from "@/components/admin-navbar";
import AdminSidebar, { ADMIN_SIDEBAR_ITEMS } from "@/components/admin-sidebar";

interface AdminLayoutProps {
  breadcrumbs?: string[];
  activeTitle?: string;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  breadcrumbs,
  activeTitle,
}) => {
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, "") || "/";

  const resolvedBreadcrumbs = React.useMemo(() => {
    if (breadcrumbs && breadcrumbs.length > 0) return breadcrumbs;
    if (pathname.includes("audit_report_form")) {
      return ["Application", "Hotel Audit List", "Audit Report Form"];
    }
    const matched = ADMIN_SIDEBAR_ITEMS.find((item) => {
      if (item.id === "all-question") {
        return pathname === "/managementView" || pathname === "/admin";
      }
      const adminPath = item.to ? item.to.replace("/managementView", "/admin") : "";
      return Boolean(item.to && (pathname === item.to || pathname === adminPath));
    });
    return matched ? ["Application", matched.label] : ["Application"];
  }, [breadcrumbs, pathname]);

  return (
    <div className="h-screen overflow-hidden bg-white flex flex-col font-sans">
      {/* Top Admin Navbar */}
      <AdminNavbar breadcrumbs={resolvedBreadcrumbs} activeTitle={activeTitle} />

      {/* Main Body: Fixed Left Sidebar + Independently Scrollable Right Content Area */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Sidebar */}
        <AdminSidebar />

        {/* Right Content Area (Full Width & Height White, Independent Scroll) */}
        <main className="flex-1 min-w-0 h-full overflow-y-auto light-scrollbar bg-white px-2 py-2 flex flex-col">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;

