import React, { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  MoreHorizontal,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  Check,
  AlertCircle,
  UserCheck,
  Search,
  MapPin,
  Building2,
  Calendar,
  ClipboardList,
} from "lucide-react";
import {
  AuditListService,
  type AuditItem,
} from "@/services/AuditListService";
import { allHotelAdminService } from "@/services/allHotelAdminService";
import { allEmployeeService } from "@/services/allEmployeeService";
import { qaService } from "@/services/qaService";

function extractApiError(err: any, fallback: string): string {
  const errors = err?.response?.data?.errors;
  if (errors && typeof errors === "object") {
    const firstKey = Object.keys(errors)[0];
    if (firstKey && Array.isArray(errors[firstKey]) && errors[firstKey][0]) {
      return String(errors[firstKey][0]);
    }
  }
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

function parseAuditStatus(status?: number | string | null): number {
  if (status === null || status === undefined) return 1;
  const s = String(status).trim();
  const match = s.match(/^(\d+)/);
  if (match) {
    const val = parseInt(match[1], 10);
    if (!isNaN(val) && val >= 1 && val <= 9) {
      return val;
    }
  }
  return 1;
}

function formatStatusLabel(status?: number | string | null): string {
  const code = parseAuditStatus(status);
  switch (code) {
    case 1:
      return "1. Audit Create done";
    case 2:
      return "2. Report Create by auditer";
    case 3:
      return "3. Waiting For QA user select";
    case 4:
      return "4. approval From QA user";
    case 5:
      return "5. Approval From Admin";
    case 6:
      return "6. Request For Repport Edit";
    case 7:
      return "7. waiting for QA User select";
    case 8:
      return "8. Approval From QA";
    case 9:
      return "9. Approval From Admin";
    default:
      return "1. Audit Create done";
  }
}

function toDateOnly(value: string): string {
  if (!value) return "";
  return value.trim().slice(0, 10);
}

interface SelectOption {
  id: number;
  name: string;
}

export default function HotelAuditListPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const urlSearch =
    searchParams.get("search") || searchParams.get("hotel_name") || "";
  const urlHotelId = searchParams.get("hotel_id") || "";

  const [audits, setAudits] = useState<AuditItem[]>([]);
  const [totalAudits, setTotalAudits] = useState(0);
  const [loading, setLoading] = useState(false);

  // Search & filter state (initialized from URL if present)
  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [sortColumn, setSortColumn] = useState("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  // Dynamic dropdown options for Hotel & Auditor
  const [hotelOptions, setHotelOptions] = useState<SelectOption[]>([]);
  const [auditorOptions, setAuditorOptions] = useState<SelectOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);

  // Card dropdown menu
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  // New Audit Drawer state (Matching Image 2)
  const [newAuditOpen, setNewAuditOpen] = useState(false);
  const [newHotelId, setNewHotelId] = useState<string>("");
  const [newAuditorId, setNewAuditorId] = useState<string>("");
  const [newCheckin, setNewCheckin] = useState("");
  const [newCheckout, setNewCheckout] = useState("");
  const [newSmartType, setNewSmartType] = useState<number>(0);
  const [createSubmitting, setCreateSubmitting] = useState(false);

  // Edit Audit Modal state (Matching Image 3)
  const [editingAudit, setEditingAudit] = useState<AuditItem | null>(null);
  const [editHotelId, setEditHotelId] = useState<string>("");
  const [editAuditorId, setEditAuditorId] = useState<string>("");
  const [editCheckin, setEditCheckin] = useState("");
  const [editCheckout, setEditCheckout] = useState("");
  const [editSmartType, setEditSmartType] = useState<number>(0);
  const [updateSubmitting, setUpdateSubmitting] = useState(false);

  // Delete Audit Confirmation Modal state
  const [deleteTarget, setDeleteTarget] = useState<AuditItem | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  // QA User dropdown options (loaded dynamically from view_admin)
  const [qaUserOptions, setQaUserOptions] = useState<
    Array<{ id: number; name: string; isQa?: boolean }>
  >([]);

  // Persisted QA selection state per audit ID
  const [qaSelectedAuditMap, setQaSelectedAuditMap] = useState<
    Record<number, boolean>
  >(() => {
    try {
      const stored = localStorage.getItem("ghm_qa_selected_audits");
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  // Request For QA Check Modal state
  const [qaModalAudit, setQaModalAudit] = useState<AuditItem | null>(null);
  const [qaModalMode, setQaModalMode] = useState<"standard" | "edit_qa">("standard");
  const [selectedQaId, setSelectedQaId] = useState<string>("");
  const [qaSubmitting, setQaSubmitting] = useState(false);


  // Toast feedback
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  // -------------------------------------------------------------
  // Data Loaders (100% Dynamic via APIs)
  // -------------------------------------------------------------
  const loadAudits = useCallback(async () => {
    setLoading(true);
    try {
      const res = await AuditListService.viewAudit({
        search: searchQuery.trim() || undefined,
        sort_by: sortColumn,
        sort_dir: sortDir,
        per_page: PAGE_SIZE,
        page: currentPage,
      });

      let list: AuditItem[] = [];
      let total = 0;

      if (Array.isArray(res)) {
        list = res;
        total = res.length;
      } else if (Array.isArray(res?.Audits?.data)) {
        list = res.Audits.data;
        total = res.Audits.total ?? list.length;
      } else if (Array.isArray(res?.audits?.data)) {
        list = res.audits.data;
        total = res.audits.total ?? list.length;
      } else if (Array.isArray(res?.data?.data)) {
        list = res.data.data;
        total = res.data.total ?? list.length;
      } else if (Array.isArray(res?.data)) {
        list = res.data;
        total = res?.pagination?.total ?? res?.total ?? list.length;
      }

      setAudits(list);
      setTotalAudits(total);
    } catch (err: any) {
      console.warn("viewAudit error:", err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, sortColumn, sortDir, currentPage]);

  const loadDropdownOptions = useCallback(async () => {
    setOptionsLoading(true);
    try {
      const [usersRes, adminsRes] = await Promise.all([
        allHotelAdminService.getUsers({ per_page: 100 }),
        allEmployeeService.viewAdmin({ per_page: 100 }),
      ]);

      // Extract hotels from get_users response
      const userList = Array.isArray(usersRes)
        ? usersRes
        : usersRes?.data || usersRes?.users?.data || usersRes?.users || [];
      const hotelsMap = new Map<number, string>();
      if (Array.isArray(userList)) {
        userList.forEach((u: any) => {
          if (Array.isArray(u.hotels)) {
            u.hotels.forEach((h: any) => {
              if (h?.id && h?.name && !hotelsMap.has(Number(h.id))) {
                hotelsMap.set(Number(h.id), String(h.name));
              }
            });
          }
        });
      }
      setHotelOptions(
        Array.from(hotelsMap.entries()).map(([id, name]) => ({ id, name }))
      );

      // Extract auditors from view_admin API response
      const extractAdmins = (res: any): any[] => {
        if (Array.isArray(res)) return res;
        if (Array.isArray(res?.data?.data)) return res.data.data;
        if (Array.isArray(res?.admins?.data)) return res.admins.data;
        if (Array.isArray(res?.users?.data)) return res.users.data;
        if (Array.isArray(res?.data)) return res.data;
        if (Array.isArray(res?.admins)) return res.admins;
        return [];
      };

      let adminList = extractAdmins(adminsRes);

      // If view_admin has multiple pages, load remaining pages
      const lastPage = Number(
        adminsRes?.last_page ||
        adminsRes?.admins?.last_page ||
        adminsRes?.data?.last_page ||
        adminsRes?.pagination?.last_page ||
        1
      );

      if (lastPage > 1) {
        try {
          const pagePromises = [];
          for (let p = 2; p <= Math.min(lastPage, 10); p++) {
            pagePromises.push(
              allEmployeeService.viewAdmin({ per_page: 100, page: p })
            );
          }
          const otherPages = await Promise.all(pagePromises);
          otherPages.forEach((pg) => {
            adminList = adminList.concat(extractAdmins(pg));
          });
        } catch (pageErr) {
          console.warn("Failed to load extra admin pages:", pageErr);
        }
      }

      // Deduplicate auditors by ID
      const adminMap = new Map<
        number,
        { id: number; name: string; roleName: string; isQa: boolean }
      >();
      adminList.forEach((a: any) => {
        if (a?.id && a?.name) {
          const id = Number(a.id);
          if (!adminMap.has(id)) {
            const roleName =
              a?.role?.role_name ||
              a?.role?.name ||
              a?.role_name ||
              a?.user_type ||
              "";
            adminMap.set(id, {
              id,
              name: String(a.name),
              roleName: String(roleName),
              isQa: /qa|quality/i.test(roleName || a.name || ""),
            });
          }
        }
      });

      const allAdmins = Array.from(adminMap.values());

      setAuditorOptions(
        allAdmins.map((a) => ({ id: a.id, name: a.name }))
      );

      const qaOpts = allAdmins
        .map((a) => ({
          id: a.id,
          name: a.roleName ? `${a.name} (${a.roleName})` : a.name,
          isQa: a.isQa,
        }))
        .sort((a, b) => (b.isQa ? 1 : 0) - (a.isQa ? 1 : 0));
      setQaUserOptions(qaOpts);
    } catch (err: any) {
      console.warn("Failed to load hotel/auditor options from view_admin:", err);
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAudits();
    loadDropdownOptions();
  }, [loadAudits, loadDropdownOptions]);

  // Sync search param when URL changes
  useEffect(() => {
    const q =
      searchParams.get("search") || searchParams.get("hotel_name") || "";
    if (q && q !== searchQuery) {
      setSearchQuery(q);
      setCurrentPage(1);
    }
  }, [searchParams]);

  // -------------------------------------------------------------
  // Add New Audit Handlers (POST /createAudit)
  // -------------------------------------------------------------
  const openNewAuditDrawer = (presetHotelId?: string | React.MouseEvent) => {
    const hotelIdStr =
      typeof presetHotelId === "string" ? presetHotelId : urlHotelId || "";
    setNewHotelId(hotelIdStr);
    setNewAuditorId("");
    setNewCheckin("");
    setNewCheckout("");
    setNewSmartType(0);
    setNewAuditOpen(true);
    if (hotelOptions.length === 0 || auditorOptions.length === 0) {
      loadDropdownOptions();
    }
  };

  const handleAssignAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHotelId || !newAuditorId) {
      showFeedback("Please select both a Hotel and an Auditor.");
      return;
    }
    if (!newCheckin || !newCheckout) {
      showFeedback("Please select Check-in and Check-out dates.");
      return;
    }

    setCreateSubmitting(true);
    try {
      const res = await AuditListService.createAudit({
        hotel_id: Number(newHotelId),
        agent_id: Number(newAuditorId),
        checkin: toDateOnly(newCheckin),
        checkout: toDateOnly(newCheckout),
        smart_type: newSmartType,
      });
      showFeedback(res?.message || "Audit assigned successfully.");
      setNewAuditOpen(false);
      await loadAudits();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to assign audit on server."));
    } finally {
      setCreateSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Edit Audit Handlers (POST /updateAudit/{id})
  // -------------------------------------------------------------
  const openEditAuditModal = (audit: AuditItem) => {
    setOpenMenuId(null);
    setEditingAudit(audit);
    setEditHotelId(String(audit.hotel_id || audit.hotel?.id || ""));
    setEditAuditorId(String(audit.agent_id || audit.agent?.id || ""));
    setEditCheckin(toDateOnly(audit.check_in_date || ""));
    setEditCheckout(toDateOnly(audit.check_out_date || ""));
    setEditSmartType(Number(audit.smart_type ?? 0));
    loadDropdownOptions();
  };

  const handleUpdateAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAudit) return;
    if (!editHotelId || !editAuditorId) {
      showFeedback("Please select both a Hotel and an Auditor.");
      return;
    }
    if (!editCheckin || !editCheckout) {
      showFeedback("Please provide Check-in and Check-out dates.");
      return;
    }

    setUpdateSubmitting(true);
    try {
      const res = await AuditListService.updateAudit(editingAudit.id, {
        hotel_id: Number(editHotelId),
        agent_id: Number(editAuditorId),
        check_in_date: toDateOnly(editCheckin),
        check_out_date: toDateOnly(editCheckout),
        smart_type: editSmartType,
      });
      showFeedback(res?.message || "Audit updated successfully.");
      setEditingAudit(null);
      await loadAudits();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to update audit on server."));
    } finally {
      setUpdateSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Delete Audit Handler (GET /deleteAudit/{id})
  // -------------------------------------------------------------
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteSubmitting(true);
    try {
      const res = await AuditListService.deleteAudit(deleteTarget.id);
      showFeedback(res?.message || "Audit deleted successfully.");
      setDeleteTarget(null);
      await loadAudits();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to delete audit on server."));
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // QA Check Handlers (POST /select_qa_user & POST /report_approve)
  // -------------------------------------------------------------
  const openQaModal = (audit: AuditItem, mode: "standard" | "edit_qa" = "standard") => {
    setOpenMenuId(null);
    setQaModalAudit(audit);
    setQaModalMode(mode);
    if (qaUserOptions.length === 0) {
      loadDropdownOptions();
    }
    const currentQaId =
      audit.qa_id ??
      (audit as any).qa_user_id ??
      (audit as any).qa?.id;

    if (currentQaId) {
      setSelectedQaId(String(currentQaId));
    } else if (qaUserOptions.length > 0) {
      setSelectedQaId(String(qaUserOptions[0].id));
    } else {
      setSelectedQaId("");
    }
  };

  const handleAssignQaUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaModalAudit) return;
    if (!selectedQaId) {
      showFeedback("Please select a QA User.");
      return;
    }
    setQaSubmitting(true);
    try {
      const auditId =
        qaModalAudit.id ??
        (qaModalAudit as any).audit_id ??
        (qaModalAudit as any).id;

      if (!auditId) {
        showFeedback("Error: Audit ID is missing.");
        return;
      }

      const statusCode = parseAuditStatus(qaModalAudit.status);
      const isEditQa = qaModalMode === "edit_qa" || statusCode === 6;

      let res;
      if (isEditQa) {
        res = await qaService.selectQaUserEditReport({
          audit_id: auditId,
          qa_id: Number(selectedQaId),
        });
      } else {
        res = await qaService.selectQaUser({
          audit_id: auditId,
          qa_id: Number(selectedQaId),
        });
      }

      if (res && res.success === false) {
        throw new Error(res.message || "Failed to assign QA user on server.");
      }

      const nextMap = { ...qaSelectedAuditMap, [auditId]: true };
      setQaSelectedAuditMap(nextMap);
      try {
        localStorage.setItem("ghm_qa_selected_audits", JSON.stringify(nextMap));
      } catch { }

      showFeedback(
        res?.message ||
          (isEditQa
            ? "QA User selected for edit report successfully."
            : "QA User selected successfully.")
      );
      setQaModalAudit(null);
      setSelectedQaId("");
      await loadAudits();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to assign QA user."));
    } finally {
      setQaSubmitting(false);
    }
  };


  // Ensure current edited hotel/auditor always exist in Edit modal dropdowns
  const editHotelSelectOptions: SelectOption[] = React.useMemo(() => {
    const list = [...hotelOptions];
    if (
      editingAudit?.hotel?.id &&
      !list.some((h) => h.id === Number(editingAudit.hotel!.id))
    ) {
      list.unshift({
        id: Number(editingAudit.hotel.id),
        name: editingAudit.hotel.name || `Hotel #${editingAudit.hotel.id}`,
      });
    }
    return list;
  }, [hotelOptions, editingAudit]);

  const editAuditorSelectOptions: SelectOption[] = React.useMemo(() => {
    const list = [...auditorOptions];
    const currentAgentId = Number(
      editingAudit?.agent_id || editingAudit?.agent?.id
    );
    if (
      currentAgentId &&
      !list.some((a) => a.id === currentAgentId)
    ) {
      list.unshift({
        id: currentAgentId,
        name: editingAudit?.agent?.name || `Auditor #${currentAgentId}`,
      });
    }
    return list;
  }, [auditorOptions, editingAudit]);

  // Pagination calculation (fixed per_page = 10)
  const numPageSize = PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(totalAudits / numPageSize));
  const startItem = totalAudits === 0 ? 0 : (currentPage - 1) * numPageSize + 1;
  const endItem = Math.min(currentPage * numPageSize, totalAudits);

  return (
    <div className="relative flex flex-col min-h-full shrink-0">
      {/* Toast Feedback */}
      {feedback && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 bg-[#16367a] text-white text-xs px-4 py-2.5 rounded-lg shadow-lg animate-in fade-in slide-in-from-top-2">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200/90 shadow-2xs flex flex-col flex-1">
        {/* Title & Action Button (Matching AllHotelAdminPage) */}
        <div className="px-3 py-2 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-gray-900">
              Hotel Audit List
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              View and manage hotel audits, assigned auditors, and QA approvals
            </p>
          </div>

          <button
            type="button"
            onClick={openNewAuditDrawer}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#122b60] transition self-start lg:self-auto cursor-pointer"
          >
            <span>Add New Audit</span>
          </button>
        </div>

        {/* Filters Row (Matching AllHotelAdminPage) */}
        <div className="px-3 pb-3.5 flex flex-wrap items-center gap-2 border-b border-gray-100">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search hotel or auditor..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-200 bg-white pl-8.5 pr-3 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 focus:outline-none transition"
            />
          </div>

          <select
            value={sortColumn}
            onChange={(e) => {
              setSortColumn(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:border-[#16367a] focus:outline-none cursor-pointer"
          >
            <option value="created_at">Created At</option>
            <option value="hotel_id">Hotel</option>
            <option value="agent_id">Auditor</option>
            <option value="status">Status</option>
            <option value="check_in_date">Check-in</option>
          </select>

          <select
            value={sortDir}
            onChange={(e) => {
              setSortDir(e.target.value as "asc" | "desc");
              setCurrentPage(1);
            }}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:border-[#16367a] focus:outline-none cursor-pointer"
          >
            <option value="asc">ASC</option>
            <option value="desc">DESC</option>
          </select>
        </div>

        {/* Audit Cards Grid */}
        <div className="p-2 bg-slate-50/40 flex-1">
          {loading ? (
            <div className="py-16 text-center text-gray-400">
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-[#16367a]" />
                <span className="text-xs">Loading audits from server...</span>
              </div>
            </div>
          ) : audits.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {audits.map((audit) => {
                const auditorName =
                  audit.agent?.name || `Agent #${audit.agent_id}`;
                const hotelName =
                  audit.hotel?.name || `Hotel #${audit.hotel_id}`;
                const hotelAddress = audit.hotel?.address || "";
                const locationLine = [
                  audit.hotel?.city,
                  audit.hotel?.state,
                  audit.hotel?.country,
                ]
                  .filter(Boolean)
                  .map((s) => String(s))
                  .join(", ");

                const statusCode = parseAuditStatus(audit.status);
                const displayStatus = formatStatusLabel(audit.status);

                return (
                  <div
                    key={audit.id}
                    className="bg-white rounded-xl border border-gray-200/90 hover:border-[#16367a]/40 shadow-2xs hover:shadow-md transition-all p-3 relative flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Row: Avatar + Auditor & Status + Three Dots */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-10 w-10 rounded-xl bg-white text-[#16367a] border-2 border-[#16367a] flex items-center justify-center text-xs font-bold uppercase shrink-0 shadow-2xs">
                            {auditorName.slice(0, 2) || "AU"}
                          </div>

                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-gray-900 leading-snug truncate">
                              {auditorName}
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full text-[10.5px] font-semibold text-[#16367a] truncate max-w-full">
                              <ClipboardList className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">{displayStatus}</span>
                            </span>
                          </div>
                        </div>

                        {/* Three Dots Menu Button */}
                        <div className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId(
                                openMenuId === audit.id ? null : audit.id
                              )
                            }
                            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer"
                            title="Actions"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>

                          {openMenuId === audit.id && (
                            <div className="absolute right-0 top-8 z-20 w-40 bg-white rounded-xl shadow-lg border border-gray-200 py-1 text-xs animate-in fade-in zoom-in-95 duration-100">
                              <button
                                type="button"
                                onClick={() => openEditAuditModal(audit)}
                                className="w-full px-3 py-1.5 text-left text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                              >
                                <Edit2 className="h-3.5 w-3.5 text-[#16367a]" />
                                <span>Edit Audit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openQaModal(audit)}
                                className="w-full px-3 py-1.5 text-left text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                              >
                                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Edit QA</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setDeleteTarget(audit);
                                }}
                                className="w-full px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Body: Hotel, Location & Dates */}
                      <div className="mt-2.5 pt-2.5 border-t border-gray-100 text-xs text-gray-600 space-y-1.5">
                        <div className="flex items-start gap-2">
                          <Building2 className="h-3.5 w-3.5 text-[#16367a]/75 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-gray-900 font-semibold truncate">
                              {hotelName}
                            </p>
                            {hotelAddress && (
                              <p className="text-[11px] text-gray-500 truncate">
                                {hotelAddress}
                              </p>
                            )}
                          </div>
                        </div>

                        {locationLine && (
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 text-rose-500/80 shrink-0" />
                            <span className="text-gray-800 font-medium capitalize truncate">
                              {locationLine}
                            </span>
                          </div>
                        )}

                        {(audit.check_in_date || audit.check_out_date) && (
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                            <span className="text-gray-700 font-medium truncate">
                              {toDateOnly(audit.check_in_date || "")}
                              {audit.check_out_date
                                ? ` to ${toDateOnly(audit.check_out_date)}`
                                : ""}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom: Dynamic Action Buttons matching Status */}
                    <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-end gap-1.5 flex-wrap">
                    {(() => {
                      const reportFormTarget = location.pathname.startsWith("/admin")
                        ? `/admin/audit_report_form?audit_id=${audit.id}`
                        : `/audit_report_form?audit_id=${audit.id}`;

                      // Status 1: 1. Audit Create done -> ONLY show Start Report button
                      if (statusCode === 1) {
                        return (
                          <button
                            type="button"
                            onClick={() => navigate(reportFormTarget, { state: { audit } })}
                            className="rounded-md bg-[#16367a] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                          >
                            Start Report
                          </button>
                        );
                      }

                      // Status 2: 2. Report Create by auditer -> Auditer report, View report, Select QA
                      if (statusCode === 2) {
                        return (
                          <>
                            <button
                              type="button"
                              onClick={() => navigate(reportFormTarget, { state: { audit } })}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              Auditer report
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/smart/global/${audit.id}`)}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              View report
                            </button>
                            <button
                              type="button"
                              onClick={() => openQaModal(audit)}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              Select QA
                            </button>
                          </>
                        );
                      }

                      // Status 3: 3. Waiting For QA user select -> Auditer report, View report, QA Audit
                      if (statusCode === 3) {
                        return (
                          <>
                            <button
                              type="button"
                              onClick={() => navigate(reportFormTarget, { state: { audit } })}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              Auditer report
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/smart/global/${audit.id}`)}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              View report
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `${reportFormTarget}${reportFormTarget.includes("?") ? "&" : "?"}qa_check=true`,
                                  { state: { audit, isQaCheck: true } }
                                )
                              }
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              QA Audit
                            </button>
                          </>
                        );
                      }

                      // Status 4: 4. approval From QA user -> Auditer report, View report, Admin Report Approve
                      if (statusCode === 4) {
                        return (
                          <>
                            <button
                              type="button"
                              onClick={() => navigate(reportFormTarget, { state: { audit } })}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              Auditer report
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/smart/global/${audit.id}`)}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              View report
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `${reportFormTarget}${reportFormTarget.includes("?") ? "&" : "?"}qa_check=true&admin_approve=true`,
                                  { state: { audit, isQaCheck: true, isAdminApprove: true } }
                                )
                              }
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              Admin Report Approve
                            </button>
                          </>
                        );
                      }

                      // Status 6: 6. Request For Repport Edit -> Auditer report, View report, Edit QA
                      if (statusCode === 6) {
                        return (
                          <>
                            <button
                              type="button"
                              onClick={() => navigate(reportFormTarget, { state: { audit } })}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              Auditer report
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/smart/global/${audit.id}`)}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              View report
                            </button>
                            <button
                              type="button"
                              onClick={() => openQaModal(audit, "edit_qa")}
                              className="rounded-md bg-amber-600 hover:bg-amber-700 px-2.5 py-1 text-[11px] font-medium text-white transition shadow-2xs whitespace-nowrap cursor-pointer"
                              title="Select QA User for Edit Report"
                            >
                              Select QA
                            </button>
                          </>
                        );
                      }

                      // Status 7: 7. Request For QA Check / waiting for QA User select -> Auditer report, View report, QA Audit (QA Edit Approve)
                      if (statusCode === 7) {
                        return (
                          <>
                            <button
                              type="button"
                              onClick={() => navigate(reportFormTarget, { state: { audit } })}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              Auditer report
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/smart/global/${audit.id}`)}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              View report
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `${reportFormTarget}${reportFormTarget.includes("?") ? "&" : "?"}qa_check=true&qa_edit_approve=true`,
                                  { state: { audit, isQaCheck: true, isQaEditCheck: true } }
                                )
                              }
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              QA Audit
                            </button>
                          </>
                        );
                      }

                      // Status 8: 8. Approval From QA -> Auditer report, View report, Final Report
                      if (statusCode === 8) {
                        return (
                          <>
                            <button
                              type="button"
                              onClick={() => navigate(reportFormTarget, { state: { audit } })}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              Auditer report
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/smart/global/${audit.id}`)}
                              className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              View report
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `${reportFormTarget}${reportFormTarget.includes("?") ? "&" : "?"}final_report=true`,
                                  { state: { audit, isFinalReport: true } }
                                )
                              }
                              className="rounded-md bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[11px] font-medium text-white transition shadow-2xs whitespace-nowrap cursor-pointer"
                              title="Open Final Report for Approval"
                            >
                              Final Report
                            </button>
                          </>
                        );
                      }

                      // Status 5 or 9: 5. Approval From Admin (Successfully approved, do NOT show approval button)
                      return (
                        <>
                          <button
                            type="button"
                            onClick={() => navigate(reportFormTarget, { state: { audit } })}
                            className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                          >
                            Auditer report
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/smart/global/${audit.id}`)}
                            className="rounded-md bg-[#16367a] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#122b60] transition shadow-2xs whitespace-nowrap cursor-pointer"
                          >
                            View report
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              );
            })}
          </div>
          ) : (
            <div className="py-12 text-center text-gray-500 bg-white rounded-xl border border-gray-200/90 p-8 shadow-2xs max-w-md mx-auto my-6">
              <div className="h-12 w-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto mb-3 text-amber-600">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 mb-1">
                There is No Audit Found
              </h3>
              <p className="text-xs text-gray-500 mb-4">
                {searchQuery.trim()
                  ? `No audits exist for "${searchQuery.trim()}". You can create a new audit for this hotel.`
                  : "There are no audits created yet. Click below to add a new audit."}
              </p>
              <button
                type="button"
                onClick={() => openNewAuditDrawer(urlHotelId)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#122b60] transition cursor-pointer"
              >
                <span>Add New Audit</span>
              </button>
            </div>
          )}
        </div>

        {/* Table Footer: Results count & Pagination (Matching AllHotelAdminPage) */}
        {totalAudits > 10 && (
          <div className="px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 border-t border-gray-100 bg-white">
            <div>
              Showing {startItem} to {endItem} of {totalAudits} results
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 disabled:opacity-40 cursor-pointer transition"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Previous</span>
              </button>

              {Array.from({ length: Math.min(10, totalPages) }, (_, i) => i + 1).map(
                (num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setCurrentPage(num)}
                    className={`h-7 min-w-[28px] px-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                      currentPage === num
                        ? "bg-[#16367a] text-white font-semibold shadow-2xs"
                        : "text-gray-700 hover:bg-gray-100 border border-transparent"
                    }`}
                  >
                    {num}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 disabled:opacity-40 cursor-pointer transition"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* MODAL: New Audit (Compact Centered Modal)                    */}
      {/* ============================================================ */}
      {newAuditOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setNewAuditOpen(false)}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <ClipboardList className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">New Audit</h2>
                  <p className="text-[11px] text-gray-500">
                    Assign an auditor, hotel, and schedule dates
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNewAuditOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAssignAudit} className="p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Hotel <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newHotelId}
                    onChange={(e) => setNewHotelId(e.target.value)}
                    disabled={optionsLoading && hotelOptions.length === 0}
                    className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:border-[#16367a]"
                  >
                    <option value="">-- Select Hotel --</option>
                    {hotelOptions.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Auditor <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newAuditorId}
                    onChange={(e) => setNewAuditorId(e.target.value)}
                    disabled={optionsLoading && auditorOptions.length === 0}
                    className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:border-[#16367a]"
                  >
                    <option value="">-- Select Auditor --</option>
                    {auditorOptions.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Check-in Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={newCheckin}
                    onChange={(e) => setNewCheckin(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Check-out Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={newCheckout}
                    onChange={(e) => setNewCheckout(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:border-[#16367a]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1.5">
                  Smart Type
                </label>
                <div className="flex items-center gap-4 text-xs text-gray-700">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="new-audit-smart-type"
                      checked={newSmartType === 0}
                      onChange={() => setNewSmartType(0)}
                      className="accent-[#16367a]"
                    />
                    <span>Global</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="new-audit-smart-type"
                      checked={newSmartType === 1}
                      onChange={() => setNewSmartType(1)}
                      className="accent-[#16367a]"
                    />
                    <span>Saudi</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setNewAuditOpen(false)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSubmitting}
                  className="rounded-lg bg-[#16367a] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#122b60] transition disabled:opacity-50 shadow-2xs cursor-pointer"
                >
                  {createSubmitting ? "Assigning..." : "Assign Audit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 1: Edit Audit (Compact Centered Modal)                 */}
      {/* ============================================================ */}
      {editingAudit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setEditingAudit(null)}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <Edit2 className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">Edit Audit</h2>
                  <p className="text-[11px] text-gray-500">
                    Update assigned hotel, auditor, or audit dates
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingAudit(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateAudit} className="p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Hotel
                  </label>
                  <select
                    value={editHotelId}
                    onChange={(e) => setEditHotelId(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-800 focus:outline-none focus:border-[#16367a]"
                  >
                    <option value="">-- Select Hotel --</option>
                    {editHotelSelectOptions.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Auditor
                  </label>
                  <select
                    value={editAuditorId}
                    onChange={(e) => setEditAuditorId(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-800 focus:outline-none focus:border-[#16367a]"
                  >
                    <option value="">-- Select Auditor --</option>
                    {editAuditorSelectOptions.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Check-in Date
                  </label>
                  <input
                    type="date"
                    value={editCheckin}
                    onChange={(e) => setEditCheckin(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Check-out Date
                  </label>
                  <input
                    type="date"
                    value={editCheckout}
                    onChange={(e) => setEditCheckout(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 focus:outline-none focus:border-[#16367a]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1.5">
                  Smart Type
                </label>
                <div className="flex items-center gap-4 text-xs text-gray-700">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="edit-audit-smart-type"
                      checked={editSmartType === 0}
                      onChange={() => setEditSmartType(0)}
                      className="accent-[#16367a]"
                    />
                    <span>Global</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="edit-audit-smart-type"
                      checked={editSmartType === 1}
                      onChange={() => setEditSmartType(1)}
                      className="accent-[#16367a]"
                    />
                    <span>Saudi</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingAudit(null)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateSubmitting}
                  className="rounded-lg bg-[#16367a] hover:bg-[#122b60] px-4 py-1.5 text-xs font-semibold text-white transition disabled:opacity-50 shadow-2xs cursor-pointer"
                >
                  {updateSubmitting ? "Updating..." : "Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: Delete Audit Confirmation                           */}
      {/* ============================================================ */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 transition-opacity"
            onClick={() => setDeleteTarget(null)}
          />
          <div className="relative w-full max-w-sm bg-white rounded-xl shadow-2xl p-6 text-center z-10 animate-in fade-in zoom-in-95 duration-150">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-red-500 mb-4">
              <X className="h-8 w-8 text-red-500 stroke-[2.5]" />
            </div>

            <h3 className="text-base font-bold text-gray-800 mb-1">
              Are you sure?
            </h3>
            <p className="text-xs text-gray-500 mb-6 leading-relaxed">
              Do you really want to delete this audit?
              <br />
              This process cannot be undone.
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-md border border-gray-300 bg-white px-5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteSubmitting}
                onClick={handleConfirmDelete}
                className="rounded-md bg-[#c62828] px-6 py-2 text-xs font-semibold text-white hover:bg-[#b71c1c] transition disabled:opacity-50 shadow-sm"
              >
                {deleteSubmitting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 3: Request For QA Check Modal                          */}
      {/* ============================================================ */}
      {qaModalAudit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-2xs animate-in fade-in duration-150">
          <div
            className="fixed inset-0"
            onClick={() => !qaSubmitting && setQaModalAudit(null)}
          />
          <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl p-6 z-10 animate-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between gap-3 mb-3 border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-[#16367a]" />
                  <span>
                    {qaModalMode === "edit_qa" || parseAuditStatus(qaModalAudit.status) === 6
                      ? "Select QA User for Edit Report"
                      : qaModalAudit.qa_id || (qaModalAudit as any).qa?.id
                      ? "Edit QA User"
                      : "Select QA User"}
                  </span>
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {qaModalMode === "edit_qa" || parseAuditStatus(qaModalAudit.status) === 6
                    ? "Select a Quality Assurance (QA) user to review and verify requested changes on this audit report."
                    : "Select a Quality Assurance (QA) user to approve and review this hotel audit report."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQaModalAudit(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-md transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Audit Quick Details */}
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 mb-4 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Hotel:</span>
                <span className="font-semibold text-slate-900">
                  {qaModalAudit.hotel?.name || `Hotel #${qaModalAudit.hotel_id}`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Auditor:</span>
                <span className="font-semibold text-slate-900">
                  {qaModalAudit.agent?.name || `Agent #${qaModalAudit.agent_id}`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Current Status:</span>
                <span className="font-semibold text-blue-800">
                  {formatStatusLabel(qaModalAudit.status)}
                </span>
              </div>
            </div>

            <form onSubmit={handleAssignQaUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Select QA User <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedQaId}
                  onChange={(e) => setSelectedQaId(e.target.value)}
                  required
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none"
                >
                  <option value="">-- Choose QA User --</option>
                  {qaUserOptions.map((qa) => (
                    <option key={qa.id} value={qa.id}>
                      {qa.name} {qa.isQa ? "⭐ (QA)" : ""}
                    </option>
                  ))}
                </select>
                {qaUserOptions.length === 0 && (
                  <p className="text-[11px] text-amber-600 mt-1">
                    Loading QA users from server...
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setQaModalAudit(null)}
                  disabled={qaSubmitting}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={qaSubmitting || !selectedQaId}
                  className="rounded-md bg-[#16367a] hover:bg-[#122b60] px-5 py-2 text-xs font-semibold text-white shadow-sm transition disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {qaSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {qaModalMode === "edit_qa" || parseAuditStatus(qaModalAudit.status) === 6
                      ? "Assign QA"
                      : qaModalAudit.qa_id || (qaModalAudit as any).qa?.id
                      ? "Update QA User"
                      : "Approve QA"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


    </div>
  );
}
