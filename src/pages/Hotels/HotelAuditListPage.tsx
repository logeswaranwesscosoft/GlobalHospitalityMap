import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardList,
  Search,
  Eye,
  Calendar,
  Building,
  MapPin,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  X,
  MessageSquareDiff,
  Send,
  Check,
  Loader2,
  ListChecks,
} from "lucide-react";
import { hotelService, type AuditReportItem } from "@/services/hotelService";
import { allEmployeeService } from "@/services/allEmployeeService";

function formatStatusBadge(status?: number | string | null) {
  const s = Number(status) || 1;
  switch (s) {
    case 1:
      return { text: "1. Audit Create done", bg: "bg-blue-50 text-blue-700 border-blue-200" };
    case 2:
      return { text: "2. Report Create by auditer", bg: "bg-amber-50 text-amber-700 border-amber-200" };
    case 3:
      return { text: "3. Waiting For QA user select", bg: "bg-purple-50 text-purple-700 border-purple-200" };
    case 4:
      return { text: "4. Waiting for Admin Approval", bg: "bg-orange-50 text-orange-700 border-orange-200" };
    case 5:
      return { text: "5. Approval From Admin", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    case 7:
      return { text: "7. Request For QA Check", bg: "bg-indigo-50 text-indigo-700 border-indigo-200" };
    case 8:
      return { text: "8. Approval From QA", bg: "bg-teal-50 text-teal-700 border-teal-200" };
    case 9:
      return { text: "9. Completed", bg: "bg-green-50 text-green-700 border-green-200" };
    default:
      return { text: `Status: ${s}`, bg: "bg-gray-50 text-gray-700 border-gray-200" };
  }
}

export const HotelAuditListPage: React.FC = () => {
  // Dynamic audits data from API
  const [audits, setAudits] = useState<AuditReportItem[]>([]);
  const [agentNameMap, setAgentNameMap] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Query & pagination parameters matching API:
  // GET /list_all_report?search=...&sort_by=created_at&sort_dir=desc&per_page=10&page=1
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [sortBy] = useState<string>("created_at");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState<number>(1);
  const perPage = 10;
  const [total, setTotal] = useState<number>(0);
  const [lastPage, setLastPage] = useState<number>(1);

  // Change Request Modal State
  const [changeModalAudit, setChangeModalAudit] = useState<AuditReportItem | null>(null);
  const [changeRequestText, setChangeRequestText] = useState<string>("");
  const [changeSubmitting, setChangeSubmitting] = useState<boolean>(false);
  const [changeError, setChangeError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleOpenChangeModal = (item: AuditReportItem) => {
    setChangeModalAudit(item);
    setChangeRequestText("");
    setChangeError(null);
  };

  const handleCloseChangeModal = () => {
    if (changeSubmitting) return;
    setChangeModalAudit(null);
    setChangeRequestText("");
    setChangeError(null);
  };

  const handleSubmitChangeRequest = async () => {
    if (!changeModalAudit) return;
    const trimmed = changeRequestText.trim();
    if (!trimmed) {
      setChangeError("Please enter your change request details.");
      return;
    }
    if (trimmed.length < 5) {
      setChangeError("Change request details must be at least 5 characters.");
      return;
    }

    setChangeSubmitting(true);
    setChangeError(null);
    try {
      const auditId = changeModalAudit.audit_id || changeModalAudit.id;
      const res = await hotelService.changeRequest({
        audit_id: auditId,
        change_request: trimmed,
      });

      showFeedback("success", res?.message || "Change request submitted successfully.");
      setChangeModalAudit(null);
      setChangeRequestText("");
      fetchAudits();
    } catch (err: any) {
      console.error("change_request error:", err);
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to submit change request. Please try again.";
      setChangeError(errMsg);
      showFeedback("error", errMsg);
    } finally {
      setChangeSubmitting(false);
    }
  };

  // Debounce search input by 400ms to avoid unnecessary API requests
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch dynamic audits from hotelService.listAllReport
  const fetchAudits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await hotelService.listAllReport({
        search: debouncedSearch.trim() || undefined,
        sort_by: sortBy,
        sort_dir: sortDir,
        per_page: perPage,
        page: page,
      });

      let items: AuditReportItem[] = [];
      let totalCount = 0;
      let totalPages = 1;

      // Extract dynamic list from API response
      // Primary format: { success: true, report: { current_page: 1, data: [...], total: 1, last_page: 1 } }
      if (Array.isArray(res?.report?.data)) {
        items = res.report.data;
        totalCount = Number(res.report.total ?? items.length);
        totalPages = Number(res.report.last_page ?? Math.max(1, Math.ceil(totalCount / perPage)));
      } else if (Array.isArray(res?.reports?.data)) {
        items = res.reports.data;
        totalCount = Number(res.reports.total ?? items.length);
        totalPages = Number(res.reports.last_page ?? Math.max(1, Math.ceil(totalCount / perPage)));
      } else if (Array.isArray(res?.data?.data)) {
        items = res.data.data;
        totalCount = Number(res.data.total ?? items.length);
        totalPages = Number(res.data.last_page ?? Math.max(1, Math.ceil(totalCount / perPage)));
      } else if (Array.isArray(res?.audits?.data)) {
        items = res.audits.data;
        totalCount = Number(res.audits.total ?? items.length);
        totalPages = Number(res.audits.last_page ?? Math.max(1, Math.ceil(totalCount / perPage)));
      } else if (Array.isArray(res?.data)) {
        items = res.data;
        totalCount = Number(res.total ?? res.pagination?.total ?? items.length);
        totalPages = Number(res.last_page ?? Math.max(1, Math.ceil(totalCount / perPage)));
      } else if (Array.isArray(res?.reports)) {
        items = res.reports;
        totalCount = Number(res.total ?? items.length);
        totalPages = Number(res.last_page ?? Math.max(1, Math.ceil(totalCount / perPage)));
      } else if (Array.isArray(res?.audits)) {
        items = res.audits;
        totalCount = Number(res.total ?? items.length);
        totalPages = Number(res.last_page ?? Math.max(1, Math.ceil(totalCount / perPage)));
      } else if (Array.isArray(res)) {
        items = res;
        totalCount = items.length;
        totalPages = Math.max(1, Math.ceil(totalCount / perPage));
      }

      setAudits(items);
      setTotal(totalCount);
      setLastPage(totalPages);
    } catch (err: any) {
      console.error("list_all_report error:", err);
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to load hotel audit reports. Please check your connection.";
      setError(errMsg);
      setAudits([]);
      setTotal(0);
      setLastPage(1);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, sortBy, sortDir, perPage, page]);

  useEffect(() => {
    fetchAudits();
  }, [fetchAudits]);

  useEffect(() => {
    let active = true;
    allEmployeeService
      .viewAdmin({ per_page: 100 })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res)
          ? res
          : res?.admins?.data || res?.users?.data || res?.data?.data || res?.data || res?.admins || [];
        if (Array.isArray(list)) {
          const map: Record<number, string> = {};
          list.forEach((a: any) => {
            if (a?.id && a?.name) {
              map[Number(a.id)] = String(a.name);
            }
          });
          setAgentNameMap(map);
        }
      })
      .catch(() => {
        // Ignore if hotel user doesn't have view_admin permission
      });
    return () => {
      active = false;
    };
  }, []);

  // Pagination calculation
  const startIdx = total === 0 ? 0 : (page - 1) * perPage + 1;
  const endIdx = Math.min(page * perPage, total);

  return (
    <div className="relative flex flex-col min-h-full shrink-0">
      {/* Toast Feedback Notification */}
      {feedback && (
        <div
          className={`fixed top-20 right-6 z-50 flex items-center gap-2 text-white text-xs px-4 py-2.5 rounded-lg shadow-lg animate-in fade-in slide-in-from-top-2 duration-200 ${
            feedback.type === "success" ? "bg-[#16367a]" : "bg-rose-600"
          }`}
        >
          {feedback.type === "success" ? (
            <Check className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200/90 shadow-2xs flex flex-col flex-1">
        {/* Header (Matching Admin/HotelAuditListPage) */}
        <div className="px-3 py-2 flex gap-3">
          <div className="flex-1">
            <h1 className="text-base font-bold text-gray-900">
              Hotel Audit List
            </h1>
            <p className="text-xs text-gray-500">
              View mystery audits, reports, and audit status history
            </p>
          </div>
        </div>

        {/* Filters Row (Matching Admin/HotelAuditListPage) */}
        <div className="px-3 pb-3.5 flex flex-wrap items-center gap-2 border-b border-gray-100">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by hotel or auditor name, city..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white pl-8.5 pr-8 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 focus:outline-none transition"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 cursor-pointer"
                title="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <select
            value={sortDir}
            onChange={(e) => {
              setSortDir(e.target.value as "asc" | "desc");
              setPage(1);
            }}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:border-[#16367a] focus:outline-none cursor-pointer"
          >
            <option value="asc">ASC</option>
            <option value="desc">DESC</option>
          </select>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mx-5 mt-3 flex items-center justify-between p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchAudits()}
              className="px-2.5 py-1 text-[11px] font-semibold bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-lg transition cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Audit Cards Grid (Matching Admin/HotelAuditListPage) */}
        <div className="p-2 bg-slate-50/40 flex-1">
          {loading ? (
            <div className="py-16 text-center text-gray-400">
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-[#16367a]" />
                <span className="text-xs">Loading audits from server...</span>
              </div>
            </div>
          ) : audits.length === 0 ? (
            <div className="py-12 text-center text-gray-500 bg-white rounded-xl border border-gray-200/90 p-8 shadow-2xs max-w-md mx-auto my-6">
              <div className="h-12 w-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto mb-3 text-amber-600">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 mb-1">
                No Audit Reports Found
              </h3>
              <p className="text-xs text-gray-500 mb-4">
                {debouncedSearch
                  ? `No results matching "${debouncedSearch}". Try clearing your search.`
                  : "No audit reports are currently available in the system."}
              </p>
              {debouncedSearch && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#122b60] transition cursor-pointer"
                >
                  <span>Clear Search</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {audits.map((item) => {
                const statusBadge = formatStatusBadge(item.status);
                const hotel = item.hotel;
                const auditor = item.agent || item.user;
                const auditorName =
                  auditor?.name ||
                  (item as any).auditor?.name ||
                  (item as any).auditer?.name ||
                  item.agent_name ||
                  item.auditor_name ||
                  (item as any).auditer_name ||
                  (item.agent_id ? agentNameMap[Number(item.agent_id)] : undefined) ||
                  "Auditor";

                const avatarText = auditorName.slice(0, 2).toUpperCase() || "AU";

                const hotelName =
                  hotel?.name ||
                  item.hotel_name ||
                  (item.hotel_id ? `Hotel #${item.hotel_id}` : "Hotel");

                const hotelAddress = hotel?.address || item.address || "";
                const locationLine = [
                  hotel?.city || item.city,
                  hotel?.state || item.state,
                  hotel?.country || item.country,
                ]
                  .filter(Boolean)
                  .join(", ");

                const checkIn = item.check_in_date || item.checkin || "";
                const checkOut = item.check_out_date || item.checkout || "";

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-xl border border-gray-200/90 hover:border-[#16367a]/40 shadow-2xs hover:shadow-md transition-all p-3 relative flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Row: Avatar + Auditor & Status */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-10 w-10 rounded-xl bg-white text-[#16367a] border-2 border-[#16367a] flex items-center justify-center text-xs font-bold uppercase shrink-0 shadow-2xs">
                            {avatarText}
                          </div>

                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-gray-900 leading-snug truncate">
                              {auditorName}
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full text-[10.5px] font-semibold text-[#16367a] truncate max-w-full">
                              <ClipboardList className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">{statusBadge.text}</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Body: Hotel, Location & Dates */}
                      <div className="mt-2.5 pt-2.5 border-t border-gray-100 text-xs text-gray-600 space-y-1.5">
                        <div className="flex items-start gap-2">
                          <Building className="h-3.5 w-3.5 text-[#16367a]/75 shrink-0 mt-0.5" />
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

                        {(checkIn || checkOut) && (
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                            <span className="text-gray-700 font-medium truncate">
                              {checkIn ? checkIn.slice(0, 10) : "—"}
                              {checkOut ? ` to ${checkOut.slice(0, 10)}` : ""}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom: Action Buttons */}
                    <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-end gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleOpenChangeModal(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#16367a] hover:bg-[#122b60] px-2.5 py-1 text-[11px] font-medium text-white transition shadow-2xs whitespace-nowrap cursor-pointer"
                        title="Submit a Waiver Request for this audit report"
                      >
                        <MessageSquareDiff className="h-3 w-3" />
                        <span>Waiver Request</span>
                      </button>

                      <Link
                        to={`/hotel/action-plan-questions-form?audit_id=${item.audit_id || item.id}`}
                        state={{ audit: item, audit_id: item.audit_id || item.id }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#16367a] hover:bg-[#122b60] px-2.5 py-1 text-[11px] font-medium text-white transition shadow-2xs whitespace-nowrap"
                        title="Open Action Plan Questions Form"
                      >
                        <ListChecks className="h-3 w-3" />
                        <span>Action Plan</span>
                      </Link>

                      <Link
                        to={`/smart/global/${item.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#16367a] hover:bg-[#122b60] px-2.5 py-1 text-[11px] font-medium text-white transition shadow-2xs whitespace-nowrap"
                      >
                        <Eye className="h-3 w-3" />
                        <span>View report</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Table Footer: Results count & Pagination */}
        {!loading && total > 10 && (
          <div className="px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 border-t border-gray-100 bg-white">
            <div>
              Showing {startIdx} to {endIdx} of {total} results
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 disabled:opacity-40 cursor-pointer transition"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Previous</span>
              </button>

              {Array.from({ length: Math.min(10, lastPage) }, (_, i) => i + 1).map(
                (pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`h-7 min-w-[28px] px-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                      pNum === page
                        ? "bg-[#16367a] text-white font-semibold shadow-2xs"
                        : "text-gray-700 hover:bg-gray-100 border border-transparent"
                    }`}
                  >
                    {pNum}
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                disabled={page >= lastPage}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 disabled:opacity-40 cursor-pointer transition"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Change Request Modal (Compact Style matching Admin/HotelAuditListPage) */}
      {changeModalAudit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={handleCloseChangeModal}
        >
          <div
            className="relative bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-[#16367a] text-white flex items-center justify-center shrink-0">
                  <MessageSquareDiff className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    Submit Waiver Request
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Request review for{" "}
                    {changeModalAudit.hotel?.name ||
                      changeModalAudit.hotel_name ||
                      `Hotel #${changeModalAudit.hotel_id}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseChangeModal}
                disabled={changeSubmitting}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer disabled:opacity-50"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 space-y-3">
              {changeError && (
                <div className="flex items-start gap-2 p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span className="flex-1">{changeError}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Change Request Details <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={changeRequestText}
                  onChange={(e) => {
                    setChangeRequestText(e.target.value);
                    if (changeError) setChangeError(null);
                  }}
                  disabled={changeSubmitting}
                  placeholder="Please describe the changes or corrections requested for this audit report..."
                  className="w-full rounded-lg border border-gray-200 bg-white p-2.5 text-xs text-gray-800 placeholder:text-gray-400 focus:border-[#16367a] focus:outline-none transition resize-none disabled:opacity-60"
                />
                <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1">
                  <span>Be specific about departments or observations.</span>
                  <span>{changeRequestText.length} characters</span>
                </div>
              </div>

              <div>
                <span className="text-[11px] text-gray-500 font-semibold">
                  Example template:
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setChangeRequestText(
                      "Please review the housekeeping department rating. The submitted report contains incorrect information."
                    )
                  }
                  className="mt-1 block w-full text-left text-[11px] text-[#16367a] bg-blue-50/70 hover:bg-blue-50 p-2 rounded-lg border border-blue-100 transition cursor-pointer"
                >
                  &ldquo;Please review the housekeeping department rating. The submitted report contains incorrect information.&rdquo;
                </button>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleCloseChangeModal}
                  disabled={changeSubmitting}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmitChangeRequest}
                  disabled={changeSubmitting || !changeRequestText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] hover:bg-[#122b60] px-4 py-1.5 text-xs font-semibold text-white shadow-2xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {changeSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      <span>Send Request</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HotelAuditListPage;
