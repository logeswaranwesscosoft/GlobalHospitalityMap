import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Users,
  ClipboardList,
  ListChecks,
} from "lucide-react";

export interface HotelSidebarItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  to: string;
}

export const HOTEL_SIDEBAR_ITEMS: HotelSidebarItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, to: "/hotel/dashboard" },
  { id: "hotel-list", label: "Hotel List", icon: Building2, to: "/hotel/hotels" },
  { id: "hotel-employe", label: "Hotel Employe", icon: Users, to: "/hotel/employees" },
  { id: "hotel-audit-list", label: "Hotel Audit List", icon: ClipboardList, to: "/hotel/audits" },
  { id: "hotel-action-plan", label: "Hotel Action Plan", icon: ListChecks, to: "/hotel/action-plan" },
];

interface HotelSidebarProps {
  activeId?: string;
  onItemClick?: (id: string) => void;
}

export const HotelSidebar: React.FC<HotelSidebarProps> = ({
  activeId,
  onItemClick,
}) => {
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, "") || "/";

  return (
    <aside className="h-full overflow-y-auto w-48 lg:w-52 shrink-0 bg-white border-r border-gray-200 text-gray-900 pt-1.5 pb-6 px-2 flex flex-col space-y-0.5">
      {HOTEL_SIDEBAR_ITEMS.map((item) => {
        const Icon = item.icon;
        const shortPath = item.to.replace("/hotel", "");
        const isActive = activeId
          ? activeId === item.id
          : Boolean(
              pathname === item.to ||
              pathname === shortPath ||
              (item.id === "dashboard" && (pathname === "/hotel" || pathname === "/dashboard")) ||
              (item.id === "hotel-list" && (pathname.includes("/hotel/hotels") || pathname.includes("/hotels"))) ||
              (item.id === "hotel-employe" && (pathname.includes("/hotel/employees") || pathname.includes("/employees"))) ||
              (item.id === "hotel-audit-list" && (pathname.includes("/hotel/audits") || pathname.includes("/audits") || pathname.includes("action-plan-questions-form"))) ||
              (item.id === "hotel-action-plan" && !pathname.includes("action-plan-questions-form") && (pathname.includes("/hotel/action-plan") || pathname.includes("/action-plan")))
            );

        const content = (
          <>
            <Icon className={`h-4 w-4 shrink-0 transition-colors ${isActive ? "text-[#16367a]" : "text-gray-700 group-hover:text-[#16367a]"}`} />
            <span className="truncate">{item.label}</span>
          </>
        );

        const className = `group flex items-center gap-2 w-full px-2.5 py-1.5 rounded-md text-[13px] font-medium transition-colors text-left cursor-pointer ${
          isActive
            ? "bg-blue-200/80 text-[#16367a] font-semibold"
            : "text-gray-900 hover:text-[#16367a] hover:bg-blue-50/60"
        }`;

        if (item.to) {
          return (
            <Link
              key={item.id}
              to={item.to}
              onClick={() => onItemClick && onItemClick(item.id)}
              className={className}
            >
              {content}
            </Link>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onItemClick && onItemClick(item.id)}
            className={className}
          >
            {content}
          </button>
        );
      })}
    </aside>
  );
};

export default HotelSidebar;

