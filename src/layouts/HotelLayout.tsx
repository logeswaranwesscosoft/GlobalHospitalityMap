import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import HotelNavbar from "@/components/hotel-navbar";
import HotelSidebar, { HOTEL_SIDEBAR_ITEMS } from "@/components/hotel-sidebar";

interface HotelLayoutProps {
  breadcrumbs?: string[];
  activeTitle?: string;
}

export const HotelLayout: React.FC<HotelLayoutProps> = ({
  breadcrumbs,
  activeTitle,
}) => {
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, "") || "/";

  const resolvedBreadcrumbs = React.useMemo(() => {
    if (breadcrumbs && breadcrumbs.length > 0) return breadcrumbs;
    const matched = HOTEL_SIDEBAR_ITEMS.find((item) => {
      const shortPath = item.to.replace("/hotel", "");
      return Boolean(pathname === item.to || pathname === shortPath);
    });
    if (matched) {
      return ["Application", matched.label];
    }
    if (pathname.includes("action-plan-questions-form")) {
      return ["Application", "Hotel Audit List", "Action Plan Questions Form"];
    }
    if (pathname.includes("dashboard")) return ["Application", "Dashboard"];
    if (pathname.includes("hotels")) return ["Application", "Hotel List"];
    if (pathname.includes("employee")) return ["Application", "Hotel Employe"];
    if (pathname.includes("audit")) return ["Application", "Hotel Audit List"];
    if (pathname.includes("action")) return ["Application", "Hotel Action Plan"];
    return ["Application", "Dashboard"];
  }, [breadcrumbs, pathname]);

  return (
    <div className="h-screen overflow-hidden bg-white flex flex-col font-sans">
      {/* Top Navbar without network calls */}
      <HotelNavbar breadcrumbs={resolvedBreadcrumbs} activeTitle={activeTitle} />

      {/* Main Body: Fixed Left Sidebar + Independently Scrollable Right Content Area */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Sidebar */}
        <HotelSidebar />

        {/* Right Content Area (Full Width & Height White, Independent Scroll) */}
        <main className="flex-1 min-w-0 h-full overflow-y-auto light-scrollbar bg-white px-2 py-2 flex flex-col">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default HotelLayout;


