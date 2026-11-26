import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import {
  Loader2,
  FileText,
  AlertCircle,
  CheckCircle2,
  Check,
  Edit3,
  X,
  Upload,
  ExternalLink,
  ChevronDown,
} from "lucide-react";
import {
  actionPlanService,
  type ActionPlanQuestionItem,
} from "@/services/actionPlanService";
import { AuditListService } from "@/services/AuditListService";
import { hotelService } from "@/services/hotelService";
import jsPDF from "jspdf";
import hospitalityLogo from "@/assets/hospitality-logo-color.png";

function resolveMediaUrl(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
  const clean = trimmed.replace(/^\/+/, "");
  if (clean.startsWith("backend/")) {
    return `https://globalhospitalitymap.com/${clean}`;
  }
  if (clean.startsWith("storage/")) {
    return `https://globalhospitalitymap.com/${clean}`;
  }
  return `https://globalhospitalitymap.com/storage/${clean}`;
}

function handleImageError(e: React.SyntheticEvent<HTMLImageElement>, raw?: string | null) {
  if (!raw) return;
  const img = e.currentTarget;
  const clean = raw.trim().replace(/^\/+/, "");
  const step = Number(img.dataset.fallbackStep || "0");
  if (step === 0) {
    img.dataset.fallbackStep = "1";
    // Try with /storage/
    img.src = `https://globalhospitalitymap.com/storage/${clean.replace(/^storage\//, "")}`;
  } else if (step === 1) {
    img.dataset.fallbackStep = "2";
    // Try root on domain
    img.src = `https://globalhospitalitymap.com/${clean}`;
  } else if (step === 2) {
    img.dataset.fallbackStep = "3";
    // Try backend path
    img.src = `https://globalhospitalitymap.com/backend/${clean}`;
  } else if (step === 3) {
    img.dataset.fallbackStep = "4";
    img.src = `https://globalhospitalitymap.com/backend/storage/app/public/${clean.replace(/^storage\//, "")}`;
  }
}

function isPdfOrDoc(url?: string | null): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return (
    lower.endsWith(".pdf") ||
    lower.endsWith(".doc") ||
    lower.endsWith(".docx") ||
    lower.endsWith(".xls") ||
    lower.endsWith(".xlsx") ||
    lower.includes(".pdf?")
  );
}

interface TableRowData {
  index: number;
  id?: number; // action_plan_id
  report_id: number;
  department_question: string;
  action_step: string;
  responsible_person: string;
  department: string;
  by_when: string;
  priority: string;
  status: string;
  comments: string;
  evidence_url?: string | null;
  raw?: any;
}

interface AuditOption {
  audit_id: number;
  hotel_id?: number;
  hotel_name: string;
  city?: string;
  raw?: any;
}

export const HotelActionPlanPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  // Audit selection from query param, location state, localStorage or fetched list
  const urlAuditId =
    searchParams.get("audit_id") ||
    searchParams.get("id") ||
    (location.state as any)?.audit_id ||
    (location.state as any)?.id ||
    localStorage.getItem("ghm_last_audit_id");

  const [selectedAuditId, setSelectedAuditId] = useState<number | null>(
    urlAuditId ? Number(urlAuditId) : null
  );
  const [expandedComments, setExpandedComments] = useState<Record<string | number, boolean>>({});
  const [availableAudits, setAvailableAudits] = useState<AuditOption[]>([]);
  const [currentAudit, setCurrentAudit] = useState<AuditOption | null>(null);

  // Table rows & loading state
  const [reportRows, setReportRows] = useState<TableRowData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // PDF download state
  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);
  const reportContainerRef = useRef<HTMLDivElement>(null);

  // Attachments Lightbox Modal (matching Global-Report.tsx)
  const [attachmentModal, setAttachmentModal] = useState<{
    isOpen: boolean;
    url: string;
    title?: string;
  } | null>(null);

  // Keyboard shortcut (Escape to close) matching Global-Report.tsx
  useEffect(() => {
    if (!attachmentModal?.isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAttachmentModal(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [attachmentModal]);

  // Feedback Toast
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // ---------------------------------------------------------------------------
  // Evidence & Status Notes Modal State
  // ---------------------------------------------------------------------------
  const [reportingModalRow, setReportingModalRow] = useState<TableRowData | null>(null);
  const [reportingStatus, setReportingStatus] = useState<string>("Completed");
  const [reportingComments, setReportingComments] = useState<string>("");
  const [reportingFile, setReportingFile] = useState<File | null>(null);
  const [reportingSubmitting, setReportingSubmitting] = useState<boolean>(false);
  const [reportingError, setReportingError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ---------------------------------------------------------------------------
  // Load Action Plan Report Data
  // ---------------------------------------------------------------------------
  const fetchReportData = useCallback(
    async (targetAuditId?: number | null) => {
      setLoading(true);
      setError(null);

      try {
        // Resolve audit ID from target param, state, URL, or localStorage
        let resolvedAuditId: number | null =
          targetAuditId ??
          selectedAuditId ??
          (urlAuditId ? Number(urlAuditId) : null) ??
          ((location.state as any)?.audit_id ? Number((location.state as any).audit_id) : null) ??
          ((location.state as any)?.id ? Number((location.state as any).id) : null) ??
          (localStorage.getItem("ghm_last_audit_id")
            ? Number(localStorage.getItem("ghm_last_audit_id"))
            : null);

        // Populate available audits list for selector if empty or if audit ID is missing
        let auditList = availableAudits;
        if (auditList.length === 0 || !resolvedAuditId) {
          try {
            let rawAudits: any[] = [];
            // 1. Primary: hotelService.listAllReport
            try {
              const hotelReportRes = await hotelService.listAllReport({ per_page: 50 });
              if (Array.isArray(hotelReportRes?.report?.data)) rawAudits = hotelReportRes.report.data;
              else if (Array.isArray(hotelReportRes?.reports?.data)) rawAudits = hotelReportRes.reports.data;
              else if (Array.isArray(hotelReportRes?.data?.data)) rawAudits = hotelReportRes.data.data;
              else if (Array.isArray(hotelReportRes?.audits?.data)) rawAudits = hotelReportRes.audits.data;
              else if (Array.isArray(hotelReportRes?.data)) rawAudits = hotelReportRes.data;
              else if (Array.isArray(hotelReportRes?.reports)) rawAudits = hotelReportRes.reports;
            } catch (hrErr) {
              console.warn("hotelService.listAllReport failed, trying AuditListService:", hrErr);
            }

            // 2. Fallback: AuditListService.viewAudit
            if (rawAudits.length === 0) {
              try {
                const auditRes = await AuditListService.viewAudit({ per_page: 50 });
                if (Array.isArray(auditRes?.data?.data)) rawAudits = auditRes.data.data;
                else if (Array.isArray(auditRes?.data)) rawAudits = auditRes.data;
                else if (Array.isArray(auditRes?.audits?.data)) rawAudits = auditRes.audits.data;
                else if (Array.isArray(auditRes?.audits)) rawAudits = auditRes.audits;
                else if (Array.isArray(auditRes)) rawAudits = auditRes;
              } catch (auditErr) {
                console.warn("AuditListService.viewAudit failed:", auditErr);
              }
            }

            if (rawAudits.length > 0) {
              auditList = rawAudits
                .map((item: any) => {
                  const aId = Number(item.audit_id || item.id || 0);
                  const hotelObj = item.hotel || {};
                  return {
                    audit_id: aId,
                    hotel_id: Number(item.hotel_id || hotelObj.id || 0),
                    hotel_name: hotelObj.name || item.hotel_name || item.name || `Hotel #${item.hotel_id || aId}`,
                    city: hotelObj.city || item.city || "",
                    raw: item,
                  };
                })
                .filter((a) => a.audit_id > 0);

              setAvailableAudits(auditList);

              if (!resolvedAuditId && auditList.length > 0) {
                resolvedAuditId = auditList[0].audit_id;
              }
            }
          } catch (e) {
            console.warn("Could not fetch available audits:", e);
          }
        }

        // If still no audit ID and auditList has items, pick the first
        if (!resolvedAuditId && auditList.length > 0) {
          resolvedAuditId = auditList[0].audit_id;
        }

        if (!resolvedAuditId) {
          setError("No audit selected. Please choose an audit from the Hotel Audit List.");
          setLoading(false);
          return;
        }

        setSelectedAuditId(resolvedAuditId);
        localStorage.setItem("ghm_last_audit_id", String(resolvedAuditId));

        // 1. Fetch action plan records strictly using view_action_plan_by_id/{audit_id} API
        const apRes = await actionPlanService.viewActionPlanById(resolvedAuditId, {
          per_page: 50,
        });

        let allPlans: any[] = [];
        if (Array.isArray(apRes?.action_plan?.data)) {
          allPlans = apRes.action_plan.data;
        } else if (Array.isArray(apRes?.data?.data)) {
          allPlans = apRes.data.data;
        } else if (Array.isArray(apRes?.data)) {
          allPlans = apRes.data;
        } else if (Array.isArray(apRes?.action_plans?.data)) {
          allPlans = apRes.action_plans.data;
        } else if (Array.isArray(apRes?.action_plan)) {
          allPlans = apRes.action_plan;
        } else if (Array.isArray(apRes?.action_plans)) {
          allPlans = apRes.action_plans;
        } else if (Array.isArray(apRes)) {
          allPlans = apRes;
        } else if (apRes?.action_plan && typeof apRes.action_plan === "object") {
          allPlans = [apRes.action_plan];
        } else if (apRes?.data && typeof apRes.data === "object" && (apRes.data.id || apRes.data.action_plan)) {
          allPlans = [apRes.data];
        }

        // Filter plans for this audit if audit_id is present on the items
        const matchingPlans = resolvedAuditId
          ? allPlans.filter((p: any) => !p.audit_id || Number(p.audit_id) === resolvedAuditId)
          : allPlans;

        const currentAuditInfo =
          auditList.find((a) => a.audit_id === resolvedAuditId) ||
          (allPlans[0]
            ? {
              audit_id: resolvedAuditId,
              hotel_id: Number(allPlans[0].hotel_id || apRes?.hotel_id || 0),
              hotel_name:
                allPlans[0].hotel?.name ||
                allPlans[0].hotel_name ||
                apRes?.hotel?.name ||
                apRes?.hotel_name ||
                `Hotel #${resolvedAuditId}`,
              city: allPlans[0].hotel?.city || allPlans[0].city || apRes?.city || "",
              raw: allPlans[0] || apRes,
            }
            : null);

        setCurrentAudit(currentAuditInfo);

        // 2. Fetch question titles from action_plan_question/{audit_id} if available
        let questionMap: Record<number, string> = {};
        if (resolvedAuditId && resolvedAuditId > 0) {
          try {
            const qRes = await actionPlanService.getActionPlanQuestions(resolvedAuditId);
            let rawQuestions: ActionPlanQuestionItem[] = [];
            if (Array.isArray(qRes)) rawQuestions = qRes;
            else if (Array.isArray(qRes?.data)) rawQuestions = qRes.data;
            else if (Array.isArray(qRes?.reports)) rawQuestions = qRes.reports;
            else if (Array.isArray(qRes?.questions)) rawQuestions = qRes.questions;

            rawQuestions.forEach((q) => {
              const qId = Number(q.id);
              let title = "-";
              if (typeof q.question === "string" && q.question.trim()) {
                title = q.question.trim();
              } else if (q.question && typeof q.question === "object") {
                title =
                  (q.question as any).title ||
                  (q.question as any).question ||
                  (q.question as any).name ||
                  "-";
              } else if (q.title) {
                title = q.title;
              }
              if (qId > 0) questionMap[qId] = title;
            });
          } catch (e) {
            console.warn("Could not load question titles:", e);
          }
        }

        // 3. Build Table rows
        const rows: TableRowData[] = matchingPlans.map((p: any, idx: number) => {
          const reportId = Number(p.report_id || 0);
          const qTitle =
            reportId && questionMap[reportId]
              ? questionMap[reportId]
              : p.department || p.hotel_area || p.question_title || "—";

          const dept = p.department || "-";
          const byWhen = p.due_date ? String(p.due_date).slice(0, 10) : "-";
          const priority = p.priority || "Not Started";
          const status = p.status || "pending";
          const actionStep = p.action_plan || "-";
          const responsible = p.responsible_person ? String(p.responsible_person) : "-";
          const comments =
            p.comments && String(p.comments).trim()
              ? String(p.comments).trim()
              : "No comments added.";

          let resolvedEvidence: string | null = null;
          if (typeof p.evidence === "string" && p.evidence.trim()) {
            resolvedEvidence = p.evidence.trim();
          } else if (p.evidence && typeof p.evidence === "object") {
            resolvedEvidence = p.evidence.file_path || p.evidence.file || p.evidence.url || null;
          } else if (typeof p.evidence_url === "string" && p.evidence_url.trim()) {
            resolvedEvidence = p.evidence_url.trim();
          } else if (typeof p.file === "string" && p.file.trim()) {
            resolvedEvidence = p.file.trim();
          }

          return {
            index: idx + 1,
            id: p.id ? Number(p.id) : undefined,
            report_id: reportId,
            department_question: qTitle,
            action_step: actionStep,
            responsible_person: responsible,
            department: dept,
            by_when: byWhen,
            priority,
            status,
            comments,
            evidence_url: resolvedEvidence,
            raw: p,
          };
        });

        setReportRows(rows);
      } catch (err: any) {
        console.error("fetchReportData error:", err);
        setError(
          err?.response?.data?.message ||
          err?.message ||
          "Failed to load action plan report. Please try again."
        );
      } finally {
        setLoading(false);
      }
    },
    [selectedAuditId]
  );

  // Initial fetch on mount
  useEffect(() => {
    fetchReportData(urlAuditId ? Number(urlAuditId) : undefined);
  }, []);

  // Handle audit switcher change
  const handleAuditChange = (newAuditId: number) => {
    setSelectedAuditId(newAuditId);
    setSearchParams({ audit_id: String(newAuditId) });
    fetchReportData(newAuditId);
  };

  // ---------------------------------------------------------------------------
  // Edit Action Plan: Navigate to ActionPlanQuestionsFormPage
  // ---------------------------------------------------------------------------
  const handleEditActionPlan = () => {
    const auditId = selectedAuditId || currentAudit?.audit_id;
    if (!auditId) {
      showFeedback("error", "No audit selected to edit.");
      return;
    }

    navigate(`/hotel/action-plan-questions-form?audit_id=${auditId}`, {
      state: {
        audit_id: auditId,
        hotel_id: currentAudit?.hotel_id,
        audit: currentAudit?.raw,
      },
    });
  };

  // ---------------------------------------------------------------------------
  // Evidence & Status Notes Modal Handlers
  // ---------------------------------------------------------------------------
  const handleOpenReportingModal = (row: TableRowData) => {
    setReportingModalRow(row);
    // Prepopulate status: if current status is "pending" or empty, default to "done"
    const currentStatus = String(row.status || "").trim().toLowerCase();
    if (currentStatus === "completed" || currentStatus === "done") {
      setReportingStatus("Completed");
    } else if (currentStatus === "in progress" || currentStatus === "in_progress") {
      setReportingStatus("In Progress");
    } else if (currentStatus === "on hold" || currentStatus === "on_hold") {
      setReportingStatus("On Hold");
    } else if (currentStatus === "overdue") {
      setReportingStatus("Overdue");
    } else {
      setReportingStatus("Not Started");
    }

    setReportingComments(
      row.comments && row.comments !== "No comments added." ? row.comments : ""
    );
    setReportingFile(null);
    setReportingError(null);
  };

  const handleCloseReportingModal = () => {
    setReportingModalRow(null);
    setReportingFile(null);
    setReportingComments("");
    setReportingError(null);
  };

  /**
   * Submit Reporting Action Plan API:
   * curl -X 'POST' 'https://globalhospitalitymap.com/reporting_action_plan/{id}'
   * -H 'Content-Type: multipart/form-data'
   * -F 'status=done'
   * -F 'comments=Maintenance work completed successfully.'
   * -F 'evidence='
   */
  const handleSubmitReporting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingModalRow || !reportingModalRow.id) {
      setReportingError("Invalid action plan ID.");
      return;
    }

    setReportingSubmitting(true);
    setReportingError(null);

    try {
      const formData = new FormData();
      formData.append("status", reportingStatus);
      formData.append("comments", reportingComments.trim());
      if (reportingFile) {
        formData.append("evidence", reportingFile);
      }

      const res = await actionPlanService.reportingActionPlan(reportingModalRow.id, formData);
      showFeedback("success", res?.message || "Evidence & status notes updated successfully.");
      handleCloseReportingModal();

      // Refresh data so table reflects updated status, comments and evidence
      await fetchReportData(selectedAuditId);
    } catch (err: any) {
      console.error("reporting_action_plan error:", err);
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to update evidence & status notes.";
      setReportingError(msg);
    } finally {
      setReportingSubmitting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Download as PDF (Direct compact jsPDF vector table download)
  // ---------------------------------------------------------------------------
  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const pdf = new jsPDF("landscape", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const marginX = 10;
      const bottomMargin = 22;

      const columns = [
        { header: "NO", width: 10, align: "center" as const },
        { header: "DEPARTMENT / QUESTION", width: 48, align: "left" as const },
        { header: "ACTION STEP", width: 48, align: "left" as const },
        { header: "RESPONSIBLE", width: 26, align: "left" as const },
        { header: "DEPARTMENT", width: 24, align: "left" as const },
        { header: "BY WHEN", width: 22, align: "left" as const },
        { header: "PRIORITY", width: 22, align: "center" as const },
        { header: "STATUS", width: 22, align: "center" as const },
        { header: "COMMENTS", width: 55, align: "left" as const },
      ];
      const tableWidth = columns.reduce((sum, c) => sum + c.width, 0);

      const sanitizePdfText = (val: string) =>
        val
          .replace(/₹\s*/g, "Rs. ")
          .replace(/\r?\n+/g, " ")
          .replace(/\s+/g, " ")
          .trim();

      // Load brand logo for top-right PDF header
      let logoImg: HTMLImageElement | null = null;
      try {
        logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = hospitalityLogo;
        });
      } catch {
        logoImg = null;
      }

      // Pre-load evidence images as data URLs for PDF embedding (using same-origin proxy + fallbacks)
      const loadImageAsJpegDataUrl = async (
        rawPath: string
      ): Promise<{ dataUrl: string; w: number; h: number } | null> => {
        const clean = rawPath.trim().replace(/^\/+/, "");
        const resolved = resolveMediaUrl(rawPath);
        const candidates = Array.from(
          new Set(
            [
              resolved.startsWith("https://globalhospitalitymap.com/")
                ? resolved.replace("https://globalhospitalitymap.com", "")
                : resolved,
              `/storage/${clean.replace(/^storage\//, "")}`,
              `/${clean}`,
              `/backend/${clean}`,
              `/backend/storage/app/public/${clean.replace(/^storage\//, "")}`,
              resolved,
            ].filter(Boolean)
          )
        );

        for (const candidate of candidates) {
          try {
            const resp = await fetch(candidate);
            if (!resp.ok) continue;
            const blob = await resp.blob();
            if (!blob.type.startsWith("image/")) continue;
            const objUrl = URL.createObjectURL(blob);
            try {
              const loaded = await new Promise<{ dataUrl: string; w: number; h: number }>(
                (resolve, reject) => {
                  const img = new Image();
                  img.onload = () => {
                    try {
                      const canvas = document.createElement("canvas");
                      canvas.width = img.naturalWidth || 120;
                      canvas.height = img.naturalHeight || 90;
                      const ctx = canvas.getContext("2d");
                      if (!ctx) {
                        reject(new Error("No 2d context"));
                        return;
                      }
                      ctx.fillStyle = "#ffffff";
                      ctx.fillRect(0, 0, canvas.width, canvas.height);
                      ctx.drawImage(img, 0, 0);
                      resolve({
                        dataUrl: canvas.toDataURL("image/jpeg", 0.88),
                        w: canvas.width,
                        h: canvas.height,
                      });
                    } catch (err) {
                      reject(err);
                    }
                  };
                  img.onerror = reject;
                  img.src = objUrl;
                }
              );
              return loaded;
            } finally {
              URL.revokeObjectURL(objUrl);
            }
          } catch {
            // Try next candidate
          }
        }
        return null;
      };

      const evidenceImgMap: Record<number, { dataUrl: string; w: number; h: number }> = {};
      await Promise.all(
        reportRows.map(async (row, idx) => {
          if (!row.evidence_url || isPdfOrDoc(row.evidence_url)) return;
          const loaded = await loadImageAsJpegDataUrl(row.evidence_url);
          if (loaded) {
            evidenceImgMap[idx] = loaded;
          }
        })
      );

      const drawHeader = () => {
        // Hotel Title
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(12);
        pdf.setTextColor(17, 24, 39);
        pdf.text(sanitizePdfText(hotelDisplayName), marginX, 9.5);

        // Subtitle
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(107, 114, 128);
        pdf.text("Action Plan Report", marginX, 13.5);

        // Top-right Brand Logo
        if (logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0) {
          const logoH = 9.5;
          const logoW = (logoImg.naturalWidth / logoImg.naturalHeight) * logoH;
          const logoX = pageWidth - marginX - logoW;
          pdf.addImage(logoImg, "PNG", logoX, 5, logoW, logoH);
        }

        // Table Header Row
        const headerY = 16.5;
        const headerH = 8;
        pdf.setFillColor(243, 244, 246);
        pdf.setDrawColor(229, 231, 235);
        pdf.rect(marginX, headerY, tableWidth, headerH, "FD");

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7);
        pdf.setTextColor(75, 85, 99);

        let cx = marginX;
        columns.forEach((col) => {
          const textX =
            col.align === "center" ? cx + col.width / 2 : cx + 2;
          pdf.text(col.header, textX, headerY + 5.2, { align: col.align });
          cx += col.width;
        });

        return headerY + headerH;
      };

      let cursorY = drawHeader();

      if (reportRows.length === 0) {
        pdf.setFont("helvetica", "italic");
        pdf.setFontSize(9);
        pdf.setTextColor(156, 163, 175);
        pdf.text("No action plan items recorded for this audit.", pageWidth / 2, cursorY + 12, {
          align: "center",
        });
      } else {
        pdf.setFontSize(7.5);
        const lineHeight = 3.6;

        reportRows.forEach((row, idx) => {
          const cellValues = [
            String(row.index),
            sanitizePdfText(row.department_question || "-"),
            sanitizePdfText(row.action_step || "-"),
            sanitizePdfText(row.responsible_person || "-"),
            sanitizePdfText(row.department || "-"),
            sanitizePdfText(row.by_when || "-"),
            sanitizePdfText(row.priority || "-"),
            sanitizePdfText(row.status || "-"),
            row.comments === "No comments added."
              ? "-"
              : sanitizePdfText(row.comments || "-"),
          ];

          pdf.setFont("helvetica", "normal");
          const wrappedCells = cellValues.map((val, cIdx) => {
            const maxW = columns[cIdx].width - 4;
            return pdf.splitTextToSize(val, maxW) as string[];
          });

          const maxLines = Math.max(...wrappedCells.map((lines) => lines.length), 1);
          const commentLines = wrappedCells[8]?.length || 1;
          const thumbData = evidenceImgMap[idx];
          const thumbH = 9;
          const commentsTotalH =
            commentLines * lineHeight + (thumbData ? thumbH + 2.5 : 0);
          const rowHeight = Math.max(
            7,
            maxLines * lineHeight + 4,
            commentsTotalH + 4
          );

          if (cursorY + rowHeight > pageHeight - bottomMargin) {
            pdf.addPage();
            cursorY = drawHeader();
          }

          // Alternating subtle row background
          if (idx % 2 === 1) {
            pdf.setFillColor(249, 250, 251);
            pdf.rect(marginX, cursorY, tableWidth, rowHeight, "F");
          }

          // Row bottom border & outer borders
          pdf.setDrawColor(229, 231, 235);
          pdf.line(marginX, cursorY + rowHeight, marginX + tableWidth, cursorY + rowHeight);

          let cx = marginX;
          wrappedCells.forEach((lines, cIdx) => {
            const col = columns[cIdx];
            if (cIdx === 1) {
              pdf.setFont("helvetica", "bold");
              pdf.setTextColor(17, 24, 39);
            } else if (cIdx === 6 || cIdx === 7) {
              pdf.setFont("helvetica", "bold");
              const lower = cellValues[cIdx].toLowerCase();
              if (lower.includes("compl") || lower === "done") {
                pdf.setTextColor(5, 150, 105);
              } else if (lower.includes("over") || lower.includes("high")) {
                pdf.setTextColor(225, 29, 72);
              } else if (lower.includes("prog") || lower.includes("med")) {
                pdf.setTextColor(29, 78, 216);
              } else if (lower.includes("hold")) {
                pdf.setTextColor(217, 119, 6);
              } else {
                pdf.setTextColor(71, 85, 105);
              }
            } else {
              pdf.setFont("helvetica", "normal");
              pdf.setTextColor(55, 65, 81);
            }

            const textX =
              col.align === "center" ? cx + col.width / 2 : cx + 2;
            lines.forEach((line, lIdx) => {
              pdf.text(line, textX, cursorY + 4.5 + lIdx * lineHeight, {
                align: col.align,
              });
            });

            if (cIdx === 8 && thumbData) {
              const thumbW = Math.min(14, (thumbData.w / thumbData.h) * thumbH);
              const thumbY = cursorY + 4.5 + lines.length * lineHeight - 1.5;
              pdf.addImage(
                thumbData.dataUrl,
                "JPEG",
                cx + 2,
                thumbY,
                thumbW,
                thumbH
              );
            }

            cx += col.width;
          });

          cursorY += rowHeight;
        });
      }

      // Draw bottom footer banner on every page
      const totalPages = pdf.getNumberOfPages();
      const footerH = 13;
      const footerY = pageHeight - footerH - 5;
      for (let p = 1; p <= totalPages; p++) {
        pdf.setPage(p);
        pdf.setFillColor(22, 54, 122); // #16367a
        pdf.rect(marginX, footerY, tableWidth, footerH, "F");

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8);
        pdf.setTextColor(255, 255, 255);
        pdf.text(
          "Confidential property of Hospitality Mystery Audit Professional",
          pageWidth / 2,
          footerY + 5.2,
          { align: "center" }
        );

        pdf.setFont("helvetica", "italic");
        pdf.setFontSize(7);
        pdf.setTextColor(219, 234, 254);
        pdf.text(
          "Thank you for choosing Hospitality Mystery Audit Professional on your Journey towards Excellence!",
          pageWidth / 2,
          footerY + 9.8,
          { align: "center" }
        );
      }

      const safeHotel = (currentAudit?.hotel_name || "Hotel").replace(/[^a-z0-9-_]+/gi, "-");
      const filename = `${safeHotel}-Action-Plan-Audit-${selectedAuditId || "Report"}.pdf`;
      pdf.save(filename);
      showFeedback("success", "PDF report downloaded successfully.");
    } catch (err) {
      console.error("PDF generation error:", err);
      showFeedback("error", "Failed to generate PDF report.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const hotelDisplayName = currentAudit?.hotel_name || "Hotel";

  return (
    <div className="relative flex flex-col min-h-full shrink-0">
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={`fixed top-20 right-6 z-50 flex items-center gap-2 text-white text-xs px-4 py-2.5 rounded-lg shadow-lg animate-in fade-in slide-in-from-top-2 duration-200 ${
            feedback.type === "success" ? "bg-[#16367a]" : "bg-rose-600"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="mb-3 flex items-center gap-2 p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Spinner */}
      {loading ? (
        <div className="p-16 flex-1 flex flex-col items-center justify-center bg-white rounded-xl border border-gray-200/90 shadow-2xs">
          <Loader2 className="h-7 w-7 animate-spin text-[#16367a] mb-2" />
          <p className="text-xs text-gray-500 font-medium">Loading Action Plan Report...</p>
        </div>
      ) : (
        /* Report Container - Professional Enterprise Design */
        <div
          id="action-plan-report-container"
          ref={reportContainerRef}
          className="bg-white rounded-xl border border-gray-200/90 shadow-2xs flex flex-col flex-1"
        >
          {/* Header Bar */}
          <div className="px-3 py-2 border-b border-gray-100 bg-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="h-9 w-9 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-base font-bold text-gray-900 tracking-tight">
                  {hotelDisplayName}
                </h1>
                <p className="text-xs text-gray-500 mt-0.5">
                  Action Plan Report · {reportRows.length}{" "}
                  {reportRows.length === 1 ? "item" : "items"}
                </p>
              </div>
            </div>

            {/* Action Buttons: Audit Selector + Edit Button + Download PDF Button */}
            <div className="flex items-center gap-2 flex-wrap">
              {availableAudits.length > 1 && (
                <div className="relative">
                  <select
                    value={selectedAuditId || ""}
                    onChange={(e) => handleAuditChange(Number(e.target.value))}
                    className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:border-gray-300 focus:outline-none focus:border-[#16367a] transition cursor-pointer"
                  >
                    {availableAudits.map((a) => (
                      <option key={a.audit_id} value={a.audit_id}>
                        Audit #{a.audit_id} - {a.hotel_name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="h-3.5 w-3.5 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              )}

              {/* Edit Action Plan Button */}
              <button
                type="button"
                onClick={handleEditActionPlan}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold shadow-2xs transition cursor-pointer"
                title="Edit action plan questions and details"
              >
                <Edit3 className="h-3.5 w-3.5 text-[#16367a]" />
                <span>Edit Action Plan</span>
              </button>

              {/* Download as PDF Button */}
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16367a] hover:bg-[#122b60] text-white text-xs font-semibold shadow-2xs transition cursor-pointer disabled:opacity-50"
              >
                {downloadingPdf ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <FileText className="h-3.5 w-3.5 text-white" />
                    <span>Download as PDF</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Action Plan Table */}
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/70 text-gray-800 border-b border-gray-200 text-[11px] font-semibold tracking-wider uppercase">
                  <th className="py-2.5 px-3 text-center w-12">
                    No
                  </th>
                  <th className="py-2.5 px-3 min-w-[200px]">
                    Department / Question
                  </th>
                  <th className="py-2.5 px-3 min-w-[220px]">
                    Action Step
                  </th>
                  <th className="py-2.5 px-3 min-w-[130px]">
                    Responsible Person
                  </th>
                  <th className="py-2.5 px-3 min-w-[110px]">
                    Department
                  </th>
                  <th className="py-2.5 px-3 min-w-[100px] whitespace-nowrap">
                    By When
                  </th>
                  <th className="py-2.5 px-3 text-center min-w-[100px] whitespace-nowrap">
                    Priority
                  </th>
                  <th className="py-2.5 px-3 text-center min-w-[110px] whitespace-nowrap">
                    Status
                  </th>
                  <th className="py-2.5 px-3 min-w-[180px]">
                    Comments / Attachments
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white align-top">
                {reportRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-16 text-center text-gray-400 text-xs">
                      No action plan items recorded for this audit.
                    </td>
                  </tr>
                ) : (
                  reportRows.map((row) => {
                    const pLower = row.priority.toLowerCase();
                    const isCompletedPriority = pLower.includes("compl");
                    const isOverdue = pLower.includes("over") || pLower.includes("high");
                    const isInProgress = pLower.includes("prog") || pLower.includes("med");
                    const isOnHold = pLower.includes("hold");

                    let priorityBadgeClass = "bg-blue-50 text-blue-700 border-blue-200";
                    if (isCompletedPriority) {
                      priorityBadgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
                    } else if (isOverdue) {
                      priorityBadgeClass = "bg-rose-50 text-rose-700 border-rose-200";
                    } else if (isInProgress) {
                      priorityBadgeClass = "bg-blue-50 text-blue-700 border-blue-200";
                    } else if (isOnHold) {
                      priorityBadgeClass = "bg-amber-50 text-amber-700 border-amber-200";
                    }

                    // Status styling
                    const sLower = row.status.toLowerCase();
                    const isDone = sLower === "completed" || sLower === "done";
                    const isStatusOverdue = sLower.includes("overdue");
                    const isStatusInProg = sLower.includes("prog");
                    const isStatusOnHold = sLower.includes("hold");

                    let statusBadgeClass = "bg-slate-50 text-slate-700 border-slate-200";
                    let statusDotClass = "bg-slate-400";
                    if (isDone) {
                      statusBadgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
                      statusDotClass = "bg-emerald-500";
                    } else if (isStatusInProg) {
                      statusBadgeClass = "bg-blue-50 text-blue-700 border-blue-200";
                      statusDotClass = "bg-blue-500";
                    } else if (isStatusOnHold) {
                      statusBadgeClass = "bg-amber-50 text-amber-700 border-amber-200";
                      statusDotClass = "bg-amber-500";
                    } else if (isStatusOverdue) {
                      statusBadgeClass = "bg-rose-50 text-rose-700 border-rose-200";
                      statusDotClass = "bg-rose-500";
                    }

                    return (
                      <tr key={row.report_id || row.index} className="hover:bg-slate-50/80 transition">
                        {/* No */}
                        <td className="py-3 px-3 text-center text-xs text-gray-400 font-semibold">
                          {row.index}
                        </td>

                        {/* Department / Question */}
                        <td className="py-3 px-3 text-gray-900 text-xs font-semibold leading-snug">
                          {row.department_question}
                        </td>

                        {/* Action Step */}
                        <td className="py-3 px-3 text-gray-700 text-xs leading-relaxed">
                          {row.action_step}
                        </td>

                        {/* Responsible Person */}
                        <td className="py-3 px-3 text-gray-800 text-xs font-medium whitespace-nowrap">
                          {row.responsible_person}
                        </td>

                        {/* Department */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                            {row.department}
                          </span>
                        </td>

                        {/* By When */}
                        <td className="py-3 px-3 text-gray-600 text-xs font-medium whitespace-nowrap">
                          {row.by_when}
                        </td>

                        {/* Priority Pill */}
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border ${priorityBadgeClass}`}
                          >
                            <Check className="h-2.5 w-2.5" />
                            <span>{row.priority}</span>
                          </span>
                        </td>

                        {/* Status Pill */}
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border capitalize ${statusBadgeClass}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass}`} />
                            <span>{row.status}</span>
                          </span>
                        </td>

                        {/* Comments / Attachments with Evidence Photo & Status */}
                        <td className="py-3 px-3">
                          <div className="space-y-1.5">
                            {/* Existing comment (3 lines max with More/Less toggle) */}
                            {(() => {
                              const rowKey = row.report_id || row.index;
                              const isExpanded = Boolean(expandedComments[rowKey]);
                              const hasLongComment =
                                row.comments !== "No comments added." &&
                                row.comments.length > 90;

                              return (
                                <div>
                                  <p
                                    className={`text-[11.5px] leading-relaxed ${
                                      row.comments === "No comments added."
                                        ? "text-gray-400 italic"
                                        : "text-gray-700"
                                    } ${!isExpanded ? "line-clamp-3" : ""}`}
                                  >
                                    {row.comments}
                                  </p>
                                  {hasLongComment && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedComments((prev) => ({
                                          ...prev,
                                          [rowKey]: !prev[rowKey],
                                        }))
                                      }
                                      className="mt-0.5 text-[11px] font-semibold text-[#16367a] hover:underline cursor-pointer"
                                    >
                                      {isExpanded ? "Less" : "More"}
                                    </button>
                                  )}
                                </div>
                              );
                            })()}

                            {/* Evidence Attachment & Evidence & Notes Button on Same Row */}
                            <div className="pt-0.5 flex items-center gap-2 flex-wrap">
                              {row.evidence_url && (
                                <>
                                  {isPdfOrDoc(row.evidence_url) ? (
                                    <a
                                      href={resolveMediaUrl(row.evidence_url)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-[#16367a] bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition"
                                    >
                                      <FileText className="h-3 w-3" />
                                      <span>Document</span>
                                      <ExternalLink className="h-2.5 w-2.5" />
                                    </a>
                                  ) : (
                                    <img
                                      src={resolveMediaUrl(row.evidence_url)}
                                      alt="Evidence"
                                      onError={(e) => handleImageError(e, row.evidence_url)}
                                      onClick={(e) => {
                                        const imgEl = e.currentTarget;
                                        const loadedSrc = imgEl.currentSrc || imgEl.src;
                                        setAttachmentModal({
                                          isOpen: true,
                                          url: loadedSrc || resolveMediaUrl(row.evidence_url),
                                          title: `${row.department_question} • Evidence Attachment`,
                                        });
                                      }}
                                      className="h-11 w-14 rounded-lg object-cover border border-gray-200 shadow-2xs cursor-pointer hover:opacity-90 hover:scale-105 transition shrink-0"
                                      title="Click to view full image"
                                    />
                                  )}
                                </>
                              )}

                              <button
                                type="button"
                                onClick={() => handleOpenReportingModal(row)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[10.5px] font-semibold text-[#16367a] bg-blue-50/70 hover:bg-blue-100/80 border border-blue-200/80 rounded-lg transition cursor-pointer whitespace-nowrap"
                                title="Upload evidence and add status notes"
                              >
                                <Edit3 className="h-2.5 w-2.5 shrink-0" />
                                <span>
                                  {row.evidence_url ? "Edit Evidence & Notes" : "Evidence & Notes"}
                                </span>
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* Evidence & Status Notes Modal (Compact Centered Modal)                */}
      {/* --------------------------------------------------------------------- */}
      {reportingModalRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={handleCloseReportingModal}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <Edit3 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-gray-900">
                    Evidence &amp; Status Notes
                  </h3>
                  <p className="text-[11px] text-gray-500 truncate">
                    {reportingModalRow.department_question}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseReportingModal}
                disabled={reportingSubmitting}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer shrink-0"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form
              onSubmit={handleSubmitReporting}
              className="p-4 overflow-y-auto light-scrollbar flex-1 space-y-3"
            >
              {reportingError && (
                <div className="p-2.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{reportingError}</span>
                </div>
              )}

              {/* Status Select */}
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Status <span className="text-rose-500">*</span>
                </label>
                <select
                  value={reportingStatus}
                  onChange={(e) => setReportingStatus(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 bg-white text-gray-800 focus:outline-none focus:border-[#16367a] transition cursor-pointer font-medium"
                >
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>

              {/* Comments Textarea */}
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Comments / Resolution Notes <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={reportingComments}
                  onChange={(e) => setReportingComments(e.target.value)}
                  placeholder="Maintenance work completed successfully..."
                  required
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-gray-200 bg-white text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#16367a] transition resize-y"
                />
              </div>

              {/* Evidence File Upload */}
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Evidence / Attachment
                </label>
                {reportingModalRow.evidence_url && (
                  <div className="mb-2 text-xs text-gray-600 bg-slate-50/70 p-2.5 rounded-lg border border-gray-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {!isPdfOrDoc(reportingModalRow.evidence_url) && (
                        <img
                          src={resolveMediaUrl(reportingModalRow.evidence_url)}
                          alt="Current Evidence"
                          onError={(e) => handleImageError(e, reportingModalRow.evidence_url)}
                          className="h-10 w-10 object-cover rounded-lg border border-gray-200 shrink-0"
                        />
                      )}
                      <span className="text-[11px] font-semibold text-gray-700 truncate">
                        Current attachment uploaded
                      </span>
                    </div>
                    <a
                      href={resolveMediaUrl(reportingModalRow.evidence_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-[#16367a] hover:underline font-semibold inline-flex items-center gap-1 shrink-0"
                    >
                      <span>View</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border border-dashed border-gray-300 hover:border-[#16367a] rounded-xl p-3.5 text-center cursor-pointer transition bg-slate-50/40 hover:bg-blue-50/30"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setReportingFile(e.target.files[0]);
                      }
                    }}
                    className="hidden"
                    accept="image/*,.pdf,.doc,.docx"
                  />
                  <Upload className="h-4 w-4 text-gray-400 mx-auto mb-1" />
                  <p className="text-xs font-medium text-gray-700">
                    {reportingFile ? (
                      <span className="text-[#16367a] font-semibold">
                        Selected: {reportingFile.name} ({(reportingFile.size / 1024).toFixed(1)} KB)
                      </span>
                    ) : (
                      "Click to upload evidence file (Images, PDF, Documents)"
                    )}
                  </p>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    Maximum size: 10MB
                  </p>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleCloseReportingModal}
                  disabled={reportingSubmitting}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reportingSubmitting || !reportingComments.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] hover:bg-[#122b60] px-4 py-1.5 text-xs font-semibold text-white shadow-2xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {reportingSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{reportingSubmitting ? "Updating..." : "Update"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* Attachments Lightbox Modal (matching Global-Report.tsx)               */}
      {/* --------------------------------------------------------------------- */}
      {attachmentModal && attachmentModal.isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm p-2 sm:p-4 select-none animate-in fade-in duration-150"
          onClick={() => setAttachmentModal(null)}
        >
          {/* Close Button Top-Right (matching Global-Report.tsx) */}
          <button
            type="button"
            onClick={() => setAttachmentModal(null)}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 text-white hover:text-gray-300 p-2.5 rounded-full bg-white/10 hover:bg-white/20 transition z-50 cursor-pointer shadow-lg backdrop-blur-sm"
            title="Close (Esc)"
          >
            <X className="h-7 w-7 sm:h-8 sm:w-8" />
          </button>

          {/* Main Media Container */}
          <div
            className="relative w-full h-full flex flex-col items-center justify-center p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={attachmentModal.url}
              alt={attachmentModal.title || "Evidence Attachment"}
              className="max-h-[92vh] max-w-[96vw] w-auto h-auto object-contain rounded-md shadow-2xl border border-white/10"
              onError={(e) => handleImageError(e, attachmentModal.url)}
            />

            {/* Caption floating pill */}
            {attachmentModal.title && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-1.5 rounded-full bg-black/70 backdrop-blur-md text-white/95 text-xs sm:text-sm font-medium border border-white/10 shadow-lg pointer-events-auto max-w-[90vw] z-50">
                <p className="truncate font-medium text-left">{attachmentModal.title}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HotelActionPlanPage;
