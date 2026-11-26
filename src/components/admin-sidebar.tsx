import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  HelpCircle,
  Users,
  UserCheck,
  ClipboardList,
  CreditCard,
  FileCheck,
  Archive,
  BookOpen,
  Globe,
} from "lucide-react";

export interface SidebarItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  to?: string;
}

export const ADMIN_SIDEBAR_ITEMS: SidebarItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, to: "/managementView/dashboard" },
  { id: "all-question", label: "All Question", icon: HelpCircle, to: "/managementView" },
  { id: "all-employee", label: "Hotel Auditors", icon: Users, to: "/managementView/employees" },
  { id: "all-hotel-admin", label: "All Hotel Admin", icon: UserCheck, to: "/managementView/hotel-admins" },
  { id: "hotel-audit-list", label: "Hotel Audit List", icon: ClipboardList, to: "/managementView/audits" },
  { id: "all-payment-list", label: "All Payment List", icon: CreditCard, to: "/managementView/payments" },
  { id: "all-applications", label: "All Applications", icon: FileCheck, to: "/managementView/applications" },
  { id: "my-audit", label: "My Audit", icon: Archive, to: "/managementView/my-audits" },
  { id: "blog-management", label: "Blog Management", icon: BookOpen, to: "/managementView/blogs" },
  { id: "global-team", label: "Global Team", icon: Globe, to: "/managementView/team" },
];

interface AdminSidebarProps {
  activeId?: string;
  onItemClick?: (id: string) => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeId,
  onItemClick,
}) => {
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, "") || "/";

  return (
    <aside className="h-full overflow-y-auto w-48 lg:w-54 shrink-0 bg-white border-r border-gray-200 text-gray-900 pt-1.5 pb-6 px-2 flex flex-col space-y-0.5">
      {ADMIN_SIDEBAR_ITEMS.map((item) => {
        const Icon = item.icon;
        const adminPath = item.to ? item.to.replace("/managementView", "/admin") : "";
        const isActive = activeId
          ? activeId === item.id
          : item.id === "all-question"
            ? pathname === "/managementView" || pathname === "/admin"
            : Boolean(
              (item.to && (pathname === item.to || pathname === adminPath)) ||
              (item.id === "hotel-audit-list" && pathname.includes("audit_report_form"))
            );

        const content = (
          <>
            <Icon className={`h-4 w-4 shrink-0 transition-colors ${isActive ? "text-[#16367a]" : "text-gray-700 group-hover:text-[#16367a]"}`} />
            <span className="truncate">{item.label}</span>
          </>
        );

        const className = `group flex items-center gap-3 w-full px-2.5 py-1.5 rounded-md text-[13px] font-medium transition-colors text-left cursor-pointer ${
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

export default AdminSidebar;

