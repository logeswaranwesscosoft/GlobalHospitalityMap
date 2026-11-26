import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Pencil,
  Check,
  Loader2,
  X,
  Plus,
  FileText,
  CheckCircle2,
  ShieldAlert,
  Video as VideoIcon,
  Volume2,
  Maximize2,
  Play,
  UserCheck,
  Sparkles,
  Trash2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Minus,
  Quote,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Undo,
  Redo,
  Highlighter,
  Baseline,
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  Calendar,
} from "lucide-react";
import { AuditListService, type AuditItem } from "@/services/AuditListService";
import { qaService } from "@/services/qaService";
import { allEmployeeService } from "@/services/allEmployeeService";
import {
  auditReportService,
  type AuditReportQuestionItem,
  type BeforeAfterItem,
  type ScenarioItem,
  type StarEmployeeItem,
  type AuditPaymentItem,
  type ReportQuestionFile,
  type AuditSummaryMediaItem,
  type DepartmentNotApplicableItem,
} from "@/services/auditReportService";
import {
  departmentService,
  type Department,
  type HotelArea,
} from "@/services/departmentService";

type ReportTab =
  | "brand_standard"
  | "before_after"
  | "executive_summary"
  | "scenarios"
  | "star_employee"
  | "expenses";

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

function to24HourTime(str?: string | null): string {
  if (!str) return "";
  const trimmed = str.trim();
  const m12 = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (m12) {
    let hours = parseInt(m12[1], 10);
    const mins = m12[2];
    const ampm = m12[3] ? m12[3].toUpperCase() : null;
    if (ampm === "PM" && hours < 12) hours += 12;
    if (ampm === "AM" && hours === 12) hours = 0;
    return `${String(hours).padStart(2, "0")}:${mins}`;
  }
  if (/^\d{2}:\d{2}/.test(trimmed)) {
    return trimmed.substring(0, 5);
  }
  return "";
}

function to12HourTime(str?: string | null): string {
  if (!str) return "";
  const trimmed = str.trim();
  if (/AM|PM/i.test(trimmed)) return trimmed;
  const m = trimmed.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return str;
  let hours = parseInt(m[1], 10);
  const mins = m[2];
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${String(hours).padStart(2, "0")}:${mins} ${ampm}`;
}

interface AuditReportFormProps {
  audit: AuditItem;
  onBack: () => void;
}

interface QuestionDraft {
  rating: 0 | 1 | 3 | null;
  comment: string;
  newFiles: File[];
  deleteFileIds: number[];
  saving?: boolean;
  saved?: boolean;
  error?: string | null;
}

interface AreaSummaryDraft {
  associate?: string;
  date?: string;
  time?: string;
  summary: string;
  outstandingService: string;
  otherCriticalObservations: string;
  summaryFiles: File[];
  outstandingServiceFiles: File[];
  otherCriticalObservationsFiles: File[];
  existingSummaryFiles?: AuditSummaryMediaItem[];
  existingOutstandingFiles?: AuditSummaryMediaItem[];
  existingCriticalFiles?: AuditSummaryMediaItem[];
  saving?: boolean;
  saved?: boolean;
  loaded?: boolean;
  error?: string | null;
}

interface AreaBeforeAfterDraft {
  beforeFile: File | null;
  afterFile: File | null;
  comment: string;
  submitting?: boolean;
  editingRecord?: BeforeAfterItem | null;
  fileResetKey?: number;
}

interface ExpenseRowDraft {
  localId: string;
  id?: number;
  comments: string;
  total_amount: string;
  newFiles: File[];
  existingFiles: Array<{ id?: number; url: string; name: string }>;
}

const TABS: { key: ReportTab; label: string }[] = [
  { key: "brand_standard", label: "Brand Standard Report" },
  { key: "executive_summary", label: "Executive Summary" },
  { key: "scenarios", label: "Add Audit Scenarios" },
  { key: "star_employee", label: "Hotel Star Employee" },
  { key: "expenses", label: "Add Auditor Expenses" },
];

function extractApiError(err: unknown, fallback: string): string {
  const axiosErr = err as {
    response?: { data?: { message?: string; error?: string; errors?: Record<string, string[]> } };
    message?: string;
  };
  const errorsObj = axiosErr?.response?.data?.errors;
  if (errorsObj && typeof errorsObj === "object") {
    const firstKey = Object.keys(errorsObj)[0];
    if (firstKey && Array.isArray(errorsObj[firstKey]) && errorsObj[firstKey][0]) {
      return errorsObj[firstKey][0];
    }
  }
  return (
    axiosErr?.response?.data?.message ||
    axiosErr?.response?.data?.error ||
    axiosErr?.message ||
    fallback
  );
}

function getMediaType(
  urlOrName?: string,
  mimeType?: string
): "image" | "video" | "audio" | "file" {
  if (mimeType) {
    if (mimeType.startsWith("image/")) return "image";
    if (mimeType.startsWith("video/")) return "video";
    if (mimeType.startsWith("audio/")) return "audio";
  }
  if (!urlOrName) return "file";
  const clean = urlOrName.split("?")[0].toLowerCase();
  if (/\.(jpg|jpeg|png|webp|gif|svg|bmp|ico|avif)$/i.test(clean)) return "image";
  if (/\.(mp4|webm|mov|mkv|avi|wmv|flv|m4v|3gp|ogv)$/i.test(clean)) return "video";
  if (/\.(mp3|wav|ogg|m4a|aac|flac|wma|opus)$/i.test(clean)) return "audio";
  return "file";
}

function resolveMediaUrl(raw?: string | null): string {
  if (!raw) return "";
  if (
    raw.startsWith("http://") ||
    raw.startsWith("https://") ||
    raw.startsWith("data:") ||
    raw.startsWith("blob:")
  ) {
    return raw;
  }
  const clean = raw.replace(/^\/+/, "");
  if (clean.startsWith("backend/")) {
    return `https://globalhospitalitymap.com/${clean}`;
  }
  if (clean.startsWith("storage/app/public/")) {
    return `https://globalhospitalitymap.com/backend/${clean}`;
  }
  if (clean.startsWith("storage/")) {
    return `https://globalhospitalitymap.com/backend/storage/app/public/${clean.slice("storage/".length)}`;
  }
  return `https://globalhospitalitymap.com/backend/storage/app/public/${clean}`;
}

function handleMediaFallbackError(
  e: React.SyntheticEvent<HTMLImageElement>,
  raw?: string | null
) {
  if (!raw || raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("data:")) {
    return;
  }
  const img = e.currentTarget;
  const clean = raw.replace(/^\/+/, "");
  const step = Number(img.dataset.fallbackStep || "0");
  if (step === 0) {
    img.dataset.fallbackStep = "1";
    img.src = clean.startsWith("backend/")
      ? `https://globalhospitalitymap.com/${clean}`
      : `https://globalhospitalitymap.com/backend/${clean}`;
  } else if (step === 1) {
    img.dataset.fallbackStep = "2";
    img.src = `https://globalhospitalitymap.com/${clean}`;
  }
}

function normalizeRating(val: unknown): 0 | 1 | 3 | null {
  if (val === 0 || val === "0" || String(val).toLowerCase() === "no") return 0;
  if (val === 1 || val === "1" || String(val).toLowerCase() === "yes") return 1;
  if (val === 3 || val === "3" || String(val).toLowerCase() === "na") return 3;
  return null;
}

function getSavedAnswerSource(q: AuditReportQuestionItem): Record<string, unknown> | null {
  const anyQ = q as unknown as Record<string, unknown>;
  const candidates = [
    q.report,
    q.answer,
    anyQ.audit_report,
    anyQ.user_report,
    anyQ.question_report,
    anyQ.report_data,
    anyQ.audit_answer,
    Array.isArray(anyQ.reports) ? anyQ.reports[0] : null,
    Array.isArray(anyQ.audit_reports) ? anyQ.audit_reports[0] : null,
    Array.isArray(anyQ.answers) ? anyQ.answers[0] : null,
  ];
  for (const c of candidates) {
    if (c && typeof c === "object") {
      return c as Record<string, unknown>;
    }
  }
  return null;
}

function extractSavedRatingAndComment(q: AuditReportQuestionItem): {
  rating: 0 | 1 | 3 | null;
  comment: string;
} {
  const anyQ = q as unknown as Record<string, unknown>;
  const saved = getSavedAnswerSource(q);
  const rawRating =
    saved?.ratings ??
    saved?.rating ??
    saved?.score ??
    saved?.rate ??
    saved?.answer_rating ??
    anyQ.ratings ??
    q.rating ??
    anyQ.score ??
    anyQ.rate ??
    anyQ.answer_rating;
  const rawComment =
    saved?.reports ??
    saved?.comment ??
    saved?.comments ??
    saved?.remarks ??
    q.comment ??
    anyQ.comments ??
    anyQ.remarks ??
    "";
  return {
    rating: normalizeRating(rawRating),
    comment: rawComment === null || rawComment === undefined ? "" : String(rawComment),
  };
}

function getQuestionsScoreAndProgress(
  items: AuditReportQuestionItem[],
  drafts: Record<number, QuestionDraft>
) {
  const total = items.length;
  let answered = 0;
  let earned = 0;
  let applicable = 0;

  items.forEach((q) => {
    const qId = q.question_id ?? q.id;
    const draft = drafts[qId];
    const saved = extractSavedRatingAndComment(q);
    const rating =
      draft?.rating !== undefined && draft?.rating !== null ? draft.rating : saved.rating;
    if (rating !== null && rating !== undefined) {
      answered += 1;
      if (rating === 1) {
        earned += 1;
        applicable += 1;
      } else if (rating === 0) {
        applicable += 1;
      }
    }
  });

  const scorePct =
    applicable > 0
      ? Math.round((earned / applicable) * 100)
      : answered > 0
        ? 100
        : 0;

  return {
    total,
    answered,
    earned,
    applicable,
    scorePct,
  };
}

function extractQuestionFiles(q: AuditReportQuestionItem): ReportQuestionFile[] {
  const anyQ = q as unknown as Record<string, unknown>;
  const saved = getSavedAnswerSource(q);
  const candidates =
    saved?.media ||
    saved?.files ||
    saved?.report_media ||
    saved?.report_files ||
    saved?.audit_report_media ||
    saved?.images ||
    q.report?.media ||
    q.report?.files ||
    q.report?.report_media ||
    q.answer?.media ||
    q.answer?.files ||
    q.media ||
    q.files ||
    q.report_media ||
    anyQ.report_files ||
    anyQ.audit_report_media ||
    anyQ.images ||
    [];
  return Array.isArray(candidates) ? (candidates as ReportQuestionFile[]) : [];
}

function findExecutiveRecord(input: unknown, depth = 0): Record<string, unknown> | null {
  if (!input || typeof input !== "object" || depth > 4) return null;
  if (Array.isArray(input)) {
    for (const item of input) {
      const found = findExecutiveRecord(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  const obj = input as Record<string, unknown>;
  if (
    "overall_performance" in obj ||
    "strength" in obj ||
    "areas_for_improvement" in obj ||
    "conclusion" in obj
  ) {
    return obj;
  }
  const priorityKeys = [
    "report",
    "report_data",
    "performance_report",
    "audit_report",
    "data",
    "reports",
    "items",
  ];
  for (const key of priorityKeys) {
    if (key in obj && obj[key] && typeof obj[key] === "object") {
      const found = findExecutiveRecord(obj[key], depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function extractArrayData<T>(res: unknown, keys: string[]): T[] {
  if (!res) return [];
  if (Array.isArray(res)) return res as T[];
  const obj = res as Record<string, unknown>;
  for (const k of keys) {
    const val = obj[k];
    if (Array.isArray(val)) return val as T[];
    if (val && typeof val === "object") {
      if (Array.isArray((val as { data?: unknown }).data)) {
        return (val as { data: T[] }).data;
      }
      for (const subKey of keys) {
        const subVal = (val as Record<string, unknown>)[subKey];
        if (Array.isArray(subVal)) return subVal as T[];
      }
    }
  }
  return [];
}

function getDeptLabel(dept?: { id?: number; department_name?: string; name?: string } | null): string {
  if (!dept) return "";
  return dept.department_name || dept.name || (dept.id ? `Department #${dept.id}` : "");
}

function getAreaLabel(area?: { id?: number; hotel_area_name?: string; name?: string } | null): string {
  if (!area) return "";
  return area.hotel_area_name || area.name || (area.id ? `Area #${area.id}` : "");
}

interface MediaPreviewItemProps {
  href: string;
  label: string;
  type: "image" | "video" | "audio" | "file";
  isNew?: boolean;
  sizeStr?: string;
  markedDelete?: boolean;
  onRemove: () => void;
  onEnlarge: () => void;
}

const MediaPreviewItem: React.FC<MediaPreviewItemProps> = ({
  href,
  label,
  type,
  isNew,
  sizeStr,
  markedDelete,
  onRemove,
  onEnlarge,
}) => {
  if (type === "image") {
    return (
      <div
        className={`relative group rounded-lg border overflow-hidden transition-all shadow-2xs shrink-0 ${markedDelete
            ? "border-red-400 ring-2 ring-red-400 opacity-60"
            : isNew
              ? "border-emerald-300 bg-emerald-50/20"
              : "border-slate-200 bg-white hover:border-slate-300"
          }`}
      >
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 bg-slate-100 flex items-center justify-center overflow-hidden">
          <img
            src={href}
            alt={label}
            className="w-full h-full object-cover cursor-pointer transition group-hover:scale-105"
            onClick={onEnlarge}
            onError={(e) => handleMediaFallbackError(e, href)}
          />
          <div
            onClick={onEnlarge}
            className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition flex items-center justify-center cursor-pointer pointer-events-auto"
            title="Enlarge Image"
          >
            <span className="p-1.5 bg-white/90 hover:bg-white text-slate-800 rounded-full shadow-md">
              <Maximize2 className="h-3.5 w-3.5" />
            </span>
          </div>

          {markedDelete ? (
            <span className="absolute bottom-1 left-1 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
              Delete
            </span>
          ) : isNew ? (
            <span className="absolute bottom-1 left-1 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
              New
            </span>
          ) : null}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            className={`absolute top-1 right-1 p-1 rounded-full shadow transition z-10 cursor-pointer ${markedDelete
                ? "bg-red-600 text-white hover:bg-red-700"
                : "bg-black/60 hover:bg-red-600 text-white"
              }`}
            title={isNew ? "Remove file" : markedDelete ? "Undo deletion" : "Mark for deletion"}
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>
    );
  }

  if (type === "video") {
    return (
      <div
        className={`relative group rounded-lg border overflow-hidden transition-all shadow-2xs shrink-0 ${markedDelete
            ? "border-red-400 ring-2 ring-red-400 opacity-60"
            : isNew
              ? "border-emerald-300 bg-emerald-50/20"
              : "border-slate-200 bg-slate-950 hover:border-slate-300"
          }`}
      >
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 bg-slate-950 flex items-center justify-center overflow-hidden">
          <video
            src={href}
            preload="metadata"
            className="w-full h-full object-cover pointer-events-none opacity-85 group-hover:opacity-100 transition"
          />

          {/* Centered Play Button Overlay */}
          <div
            onClick={onEnlarge}
            className="absolute inset-0 bg-black/30 group-hover:bg-black/45 transition flex items-center justify-center cursor-pointer pointer-events-auto"
            title="Play Video"
          >
            <span className="p-2 bg-black/65 group-hover:bg-[#16367a] text-white rounded-full shadow-lg transition-transform group-hover:scale-110 flex items-center justify-center">
              <Play className="h-4 w-4 fill-white text-white ml-0.5" />
            </span>
          </div>

          {/* Badge: Status or Video icon */}
          {markedDelete ? (
            <span className="absolute bottom-1 left-1 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
              Delete
            </span>
          ) : isNew ? (
            <span className="absolute bottom-1 left-1 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
              New
            </span>
          ) : (
            <span className="absolute bottom-1 left-1 bg-black/70 backdrop-blur-xs text-white text-[9px] font-medium px-1.5 py-0.5 rounded flex items-center gap-1 shadow">
              <VideoIcon className="h-2.5 w-2.5 text-blue-400" /> Video
            </span>
          )}

          {/* Remove / Delete Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            className={`absolute top-1 right-1 p-1 rounded-full shadow transition z-10 cursor-pointer ${markedDelete
                ? "bg-red-600 text-white hover:bg-red-700"
                : "bg-black/60 hover:bg-red-600 text-white"
              }`}
            title={isNew ? "Remove video" : markedDelete ? "Undo deletion" : "Mark for deletion"}
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>
    );
  }

  if (type === "audio") {
    const isHashLabel =
      !label ||
      label.startsWith("http") ||
      /^[a-zA-Z0-9_-]{16,}$/.test(label.replace(/\.[a-zA-Z0-9]+$/, ""));
    const displayTitle = isHashLabel ? "Audio Recording" : label;

    return (
      <div
        className={`relative rounded-lg border overflow-hidden transition-all shadow-2xs p-2 bg-slate-50 shrink-0 ${markedDelete
            ? "border-red-400 bg-red-50/50 opacity-60"
            : isNew
              ? "border-emerald-300 bg-emerald-50/30"
              : "border-slate-200 hover:border-slate-300"
          }`}
      >
        <div className="w-56 sm:w-64 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Volume2 className={`h-4 w-4 shrink-0 ${isNew ? "text-emerald-600" : "text-indigo-600"}`} />
              <span className="text-[11px] font-medium text-slate-800 truncate" title={displayTitle}>
                {displayTitle}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {sizeStr && <span className="text-[9px] text-slate-400">{sizeStr}</span>}
              <button
                type="button"
                onClick={onRemove}
                className={`p-0.5 rounded transition cursor-pointer ${markedDelete ? "bg-red-600 text-white" : "text-slate-400 hover:text-red-600"
                  }`}
                title={isNew ? "Remove audio" : markedDelete ? "Undo deletion" : "Mark for deletion"}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <audio src={href} controls preload="metadata" className="w-full h-8" />

          {markedDelete && (
            <span className="text-[9px] font-bold text-red-600 uppercase">
              Marked for deletion
            </span>
          )}
          {isNew && !markedDelete && (
            <span className="text-[9px] font-semibold text-emerald-700">
              Ready to upload
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs shadow-2xs transition ${markedDelete
          ? "border-red-300 bg-red-50 text-red-600 line-through"
          : isNew
            ? "border-emerald-300 bg-emerald-50/40 text-emerald-900"
            : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
        }`}
    >
      <FileText className="h-4 w-4 text-slate-500 shrink-0" />
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="hover:underline max-w-[160px] truncate font-medium"
      >
        {label}
      </a>
      {sizeStr && <span className="text-[9px] text-slate-400">{sizeStr}</span>}
      <button
        type="button"
        onClick={onRemove}
        className="text-slate-400 hover:text-red-600 transition cursor-pointer"
        title={isNew ? "Remove file" : markedDelete ? "Undo deletion" : "Mark for deletion"}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Scenario Helper: Format & Clean HTML String
// ---------------------------------------------------------------------------
function formatScenarioHtml(raw: unknown): string {
  if (!raw) return "";
  let str = String(raw).trim();

  // 1. If wrapped in JSON array or string, parse it
  if ((str.startsWith("[") && str.endsWith("]")) || (str.startsWith('"') && str.endsWith('"'))) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) {
        str = parsed
          .map((item) => (typeof item === "string" ? item : JSON.stringify(item)))
          .join("<br/>");
      } else if (typeof parsed === "string") {
        str = parsed;
      }
    } catch {
      str = str.replace(/^\[\s*["']?|["']?\s*\]$/g, "");
    }
  }

  // Double check if outer quotes/brackets remain after first parse
  if ((str.startsWith("[") && str.endsWith("]")) || (str.startsWith('"') && str.endsWith('"'))) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) {
        str = parsed.join("<br/>");
      } else if (typeof parsed === "string") {
        str = parsed;
      }
    } catch {
      // ignore
    }
  }

  // 2. Unescape escaped slashes like <\/h1>, <\/li>, <\/ol>, <\/b>, <\/u>, <\/span>
  str = str.replace(/<\\\/([a-zA-Z0-9]+)>/g, "</$1>");
  str = str.replace(/<\\\//g, "</");
  str = str.replace(/\\\//g, "/");

  // 3. Unescape quotes
  str = str.replace(/\\"/g, '"').replace(/\\'/g, "'");

  // 4. Unescape newlines / tabs if they are literal backslash sequences
  str = str.replace(/\\r\\n|\\n/g, "<br/>").replace(/\\t/g, "&nbsp;&nbsp;&nbsp;&nbsp;");

  // 5. Clean any residual wrapper brackets/quotes at extremities
  str = str.replace(/^\[\s*["']?|["']?\s*\]$/g, "");
  str = str.replace(/^["']|["']$/g, "");

  // 6. Fix unmatched/orphan closing tags if start is missing
  // E.g. "Questions:</h1>" -> "<h1>Questions:</h1>"
  if (/^[ \t\n\r]*([a-zA-Z0-9\s:_-]+)<\/(h[1-6])>/i.test(str)) {
    str = str.replace(/^[ \t\n\r]*([a-zA-Z0-9\s:_-]+)<\/(h[1-6])>/i, "<$2>$1</$2>");
  }

  // If there's an orphan closing </ol> or </ul> at the end without <ol> or <ul> at the beginning,
  // or if <li> items exist without wrapping <ol> / <ul>
  if (/<li\b[^>]*>/i.test(str) && !/<(ol|ul)\b/i.test(str)) {
    if (/<\/ol>/i.test(str)) {
      str = "<ol>" + str;
    } else if (/<\/ul>/i.test(str)) {
      str = "<ul>" + str;
    } else {
      str = "<ol>" + str + "</ol>";
    }
  }

  return str.trim();
}

const SCENARIO_TEXT_COLORS = [
  { label: "Default (Dark)", color: "#111827" },
  { label: "Navy Blue", color: "#16367a" },
  { label: "Blue", color: "#2563eb" },
  { label: "Red", color: "#dc2626" },
  { label: "Green", color: "#16a34a" },
  { label: "Orange", color: "#ea580c" },
  { label: "Purple", color: "#9333ea" },
  { label: "Gray", color: "#4b5563" },
];

const SCENARIO_HIGHLIGHT_COLORS = [
  { label: "None / Clear", color: "transparent" },
  { label: "Yellow", color: "#fef08a" },
  { label: "Green", color: "#bbf7d0" },
  { label: "Blue", color: "#bfdbfe" },
  { label: "Pink", color: "#fbcfe8" },
  { label: "Orange", color: "#fed7aa" },
  { label: "Purple", color: "#e9d5ff" },
  { label: "Cyan", color: "#a5f3fc" },
];

// ---------------------------------------------------------------------------
// Scenario Rich Text Editor (Bold, Italic, Color, Highlight, Lists, Headings)
// ---------------------------------------------------------------------------
interface ScenarioRichEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}

const ScenarioRichEditor: React.FC<ScenarioRichEditorProps> = ({
  value,
  onChange,
  placeholder = "Describe the audit scenario...",
  minHeight = "140px",
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const isInternalChangeRef = useRef(false);
  const savedRangeRef = useRef<Range | null>(null);

  const [showTextColorMenu, setShowTextColorMenu] = useState(false);
  const [showHighlightMenu, setShowHighlightMenu] = useState(false);
  const [currentTextColor, setCurrentTextColor] = useState("#111827");
  const [currentHighlightColor, setCurrentHighlightColor] = useState("#fef08a");

  const textColorMenuRef = useRef<HTMLDivElement>(null);
  const highlightMenuRef = useRef<HTMLDivElement>(null);

  // Close color popovers on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (textColorMenuRef.current && !textColorMenuRef.current.contains(e.target as Node)) {
        setShowTextColorMenu(false);
      }
      if (highlightMenuRef.current && !highlightMenuRef.current.contains(e.target as Node)) {
        setShowHighlightMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0);
    }
  };

  const restoreSelection = () => {
    if (savedRangeRef.current) {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(savedRangeRef.current);
      }
    }
  };

  useEffect(() => {
    if (editorRef.current && !isInternalChangeRef.current) {
      const formatted = formatScenarioHtml(value || "");
      if (editorRef.current.innerHTML !== formatted) {
        editorRef.current.innerHTML = formatted;
      }
    }
    isInternalChangeRef.current = false;
  }, [value]);

  const handleInput = () => {
    if (!editorRef.current) return;
    isInternalChangeRef.current = true;
    const raw = editorRef.current.innerHTML;
    if (
      raw === "<br>" ||
      raw === "<p><br></p>" ||
      raw === "<p></p>" ||
      raw.trim() === "" ||
      editorRef.current.innerText.trim() === ""
    ) {
      if (editorRef.current.innerText.trim() === "") {
        editorRef.current.innerHTML = "";
      }
      onChange("");
    } else {
      onChange(raw);
    }
  };

  const exec = (command: string, arg?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, arg);
    handleInput();
  };

  const applyTextColor = (color: string) => {
    if (editorRef.current) {
      editorRef.current.focus();
    }
    restoreSelection();
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand("foreColor", false, color);
    setCurrentTextColor(color);
    handleInput();
    setShowTextColorMenu(false);
  };

  const applyHighlightColor = (color: string) => {
    if (editorRef.current) {
      editorRef.current.focus();
    }
    restoreSelection();
    document.execCommand("styleWithCSS", false, "true");
    if (color === "transparent") {
      document.execCommand("hiliteColor", false, "transparent");
      document.execCommand("backColor", false, "transparent");
    } else {
      const ok = document.execCommand("hiliteColor", false, color);
      if (!ok) {
        document.execCommand("backColor", false, color);
      }
    }
    setCurrentHighlightColor(color);
    handleInput();
    setShowHighlightMenu(false);
  };

  return (
    <div className="rounded-md border border-gray-200 bg-white overflow-hidden shadow-2xs">
      {/* Toolbar strip matching rich editor controls */}
      <div className="flex flex-wrap items-center gap-1 border-b border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs text-gray-700 select-none">
        {/* Paragraph & Headings */}
        <select
          onChange={(e) => {
            const tag = e.target.value;
            exec("formatBlock", tag);
          }}
          defaultValue="p"
          className="rounded border border-gray-200 bg-white px-2 py-1 text-[11px] font-medium text-gray-700 shadow-2xs focus:outline-none focus:ring-1 focus:ring-blue-400 cursor-pointer"
        >
          <option value="p">Paragraph</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
        </select>

        <div className="h-4 w-px bg-gray-300 mx-1" />

        {/* Bold */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("bold");
          }}
          className="p-1.5 rounded hover:bg-gray-200 text-gray-700 hover:text-black transition cursor-pointer"
          title="Bold (Ctrl+B)"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>

        {/* Italic */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("italic");
          }}
          className="p-1.5 rounded hover:bg-gray-200 text-gray-700 hover:text-black transition cursor-pointer"
          title="Italic (Ctrl+I)"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>

        {/* Underline */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("underline");
          }}
          className="p-1.5 rounded hover:bg-gray-200 text-gray-700 hover:text-black transition cursor-pointer"
          title="Underline (Ctrl+U)"
        >
          <Underline className="h-3.5 w-3.5" />
        </button>

        {/* Strikethrough */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("strikeThrough");
          }}
          className="p-1.5 rounded hover:bg-gray-200 text-gray-700 hover:text-black transition cursor-pointer"
          title="Strikethrough"
        >
          <Strikethrough className="h-3.5 w-3.5" />
        </button>

        <div className="h-4 w-px bg-gray-300 mx-1" />

        {/* Text Color Dropdown */}
        <div className="relative" ref={textColorMenuRef}>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
              setShowTextColorMenu((prev) => !prev);
              setShowHighlightMenu(false);
            }}
            className="inline-flex items-center gap-1 px-1.5 py-1 rounded hover:bg-gray-200 text-gray-700 hover:text-black transition cursor-pointer"
            title="Text Color"
          >
            <div className="flex flex-col items-center">
              <Baseline className="h-3.5 w-3.5" />
              <span
                className="h-0.5 w-3 rounded-full mt-0.5"
                style={{ backgroundColor: currentTextColor }}
              />
            </div>
            <span className="text-[11px] font-medium hidden sm:inline">Color</span>
          </button>

          {showTextColorMenu && (
            <div className="absolute left-0 top-full mt-1 z-50 w-44 rounded-md border border-gray-200 bg-white p-2 shadow-lg">
              <div className="text-[10px] font-semibold text-gray-500 mb-1.5">Text Color</div>
              <div className="grid grid-cols-4 gap-1.5 mb-2">
                {SCENARIO_TEXT_COLORS.map((c) => (
                  <button
                    key={c.color}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applyTextColor(c.color);
                    }}
                    title={c.label}
                    className="h-6 w-6 rounded border border-gray-200 transition hover:scale-110 flex items-center justify-center cursor-pointer shadow-2xs"
                    style={{ backgroundColor: c.color }}
                  />
                ))}
              </div>
              <label className="flex items-center justify-between gap-2 pt-1.5 border-t border-gray-100 text-[11px] text-gray-600 hover:text-gray-900 cursor-pointer">
                <span>Custom:</span>
                <input
                  type="color"
                  value={currentTextColor}
                  onMouseDown={() => saveSelection()}
                  onChange={(e) => applyTextColor(e.target.value)}
                  className="h-5 w-7 rounded border border-gray-200 cursor-pointer p-0 bg-transparent"
                />
              </label>
            </div>
          )}
        </div>

        {/* Highlight Dropdown */}
        <div className="relative" ref={highlightMenuRef}>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
              setShowHighlightMenu((prev) => !prev);
              setShowTextColorMenu(false);
            }}
            className="inline-flex items-center gap-1 px-1.5 py-1 rounded hover:bg-gray-200 text-gray-700 hover:text-black transition cursor-pointer"
            title="Highlight Text (Background Color)"
          >
            <div className="flex flex-col items-center">
              <Highlighter className="h-3.5 w-3.5 text-amber-500" />
              <span
                className="h-0.5 w-3 rounded-full mt-0.5"
                style={{
                  backgroundColor:
                    currentHighlightColor === "transparent" ? "#cbd5e1" : currentHighlightColor,
                }}
              />
            </div>
            <span className="text-[11px] font-medium hidden sm:inline">Highlight</span>
          </button>

          {showHighlightMenu && (
            <div className="absolute left-0 top-full mt-1 z-50 w-44 rounded-md border border-gray-200 bg-white p-2 shadow-lg">
              <div className="text-[10px] font-semibold text-gray-500 mb-1.5">Highlight Color</div>
              <div className="grid grid-cols-4 gap-1.5 mb-2">
                {SCENARIO_HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c.color}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applyHighlightColor(c.color);
                    }}
                    title={c.label}
                    className={`h-6 w-6 rounded border transition hover:scale-110 flex items-center justify-center cursor-pointer shadow-2xs ${
                      c.color === "transparent"
                        ? "border-dashed border-gray-400 bg-white text-[9px] text-gray-500 font-bold"
                        : "border-gray-200"
                    }`}
                    style={{ backgroundColor: c.color === "transparent" ? "#ffffff" : c.color }}
                  >
                    {c.color === "transparent" ? "✕" : null}
                  </button>
                ))}
              </div>
              <label className="flex items-center justify-between gap-2 pt-1.5 border-t border-gray-100 text-[11px] text-gray-600 hover:text-gray-900 cursor-pointer">
                <span>Custom:</span>
                <input
                  type="color"
                  value={
                    currentHighlightColor === "transparent" ? "#ffff00" : currentHighlightColor
                  }
                  onMouseDown={() => saveSelection()}
                  onChange={(e) => applyHighlightColor(e.target.value)}
                  className="h-5 w-7 rounded border border-gray-200 cursor-pointer p-0 bg-transparent"
                />
              </label>
            </div>
          )}
        </div>

        <div className="h-4 w-px bg-gray-300 mx-1" />

        {/* Dot List (Bullet) */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("insertUnorderedList");
          }}
          className="inline-flex items-center gap-1 px-1.5 py-1 rounded hover:bg-gray-200 text-[11px] font-medium text-gray-700 hover:text-black transition cursor-pointer"
          title="Dot / Bullet List"
        >
          <List className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Dot List</span>
        </button>

        {/* Numbers List (Ordered) */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("insertOrderedList");
          }}
          className="inline-flex items-center gap-1 px-1.5 py-1 rounded hover:bg-gray-200 text-[11px] font-medium text-gray-700 hover:text-black transition cursor-pointer"
          title="Numbers List (1, 2, 3)"
        >
          <ListOrdered className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Numbers</span>
        </button>

        {/* Dot line / Divider */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("insertHorizontalRule");
          }}
          className="inline-flex items-center gap-1 px-1.5 py-1 rounded hover:bg-gray-200 text-[11px] font-medium text-gray-700 hover:text-black transition cursor-pointer"
          title="Dot Line / Divider"
        >
          <Minus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Dot Line</span>
        </button>

        {/* Quote */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("formatBlock", "blockquote");
          }}
          className="p-1.5 rounded hover:bg-gray-200 text-gray-700 hover:text-black transition cursor-pointer"
          title="Quote / Blockquote"
        >
          <Quote className="h-3.5 w-3.5" />
        </button>

        <div className="h-4 w-px bg-gray-300 mx-1" />

        {/* Align Left */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("justifyLeft");
          }}
          className="p-1.5 rounded hover:bg-gray-200 text-gray-700 hover:text-black transition cursor-pointer"
          title="Align Left"
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </button>

        {/* Align Center */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("justifyCenter");
          }}
          className="p-1.5 rounded hover:bg-gray-200 text-gray-700 hover:text-black transition cursor-pointer"
          title="Align Center"
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </button>

        {/* Align Right */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("justifyRight");
          }}
          className="p-1.5 rounded hover:bg-gray-200 text-gray-700 hover:text-black transition cursor-pointer"
          title="Align Right"
        >
          <AlignRight className="h-3.5 w-3.5" />
        </button>

        <div className="h-4 w-px bg-gray-300 mx-1" />

        {/* Undo */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("undo");
          }}
          className="p-1.5 rounded hover:bg-gray-200 text-gray-700 hover:text-black transition cursor-pointer"
          title="Undo"
        >
          <Undo className="h-3.5 w-3.5" />
        </button>

        {/* Redo */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("redo");
          }}
          className="p-1.5 rounded hover:bg-gray-200 text-gray-700 hover:text-black transition cursor-pointer"
          title="Redo"
        >
          <Redo className="h-3.5 w-3.5" />
        </button>

        {/* Clear formatting */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            exec("removeFormat");
          }}
          className="px-1.5 py-1 rounded hover:bg-gray-200 text-[11px] font-medium text-gray-500 hover:text-gray-800 transition cursor-pointer"
          title="Clear formatting"
        >
          Clear
        </button>
      </div>

      {/* Editable Canvas */}
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        data-placeholder={placeholder}
        style={{ minHeight }}
        className="w-full p-3.5 text-xs text-gray-800 focus:outline-none focus:ring-1 focus:ring-inset focus:ring-blue-400 overflow-y-auto [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-2 [&_blockquote]:border-gray-300 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-gray-600 [&_hr]:my-2 [&_hr]:border-gray-300 [&_hr]:border-dashed [&_h1]:text-base [&_h1]:font-bold [&_h2]:text-sm [&_h2]:font-bold [&_h3]:text-xs [&_h3]:font-bold [&_mark]:px-0.5 [&_mark]:rounded-xs empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 empty:before:pointer-events-none"
      />
    </div>
  );
};

export const AuditReportForm: React.FC<AuditReportFormProps> = ({ audit, onBack }) => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<ReportTab>("brand_standard");

  // Media Lightbox Modal state
  const [previewMediaModal, setPreviewMediaModal] = useState<{
    isOpen: boolean;
    type: "image" | "video" | "audio" | "file";
    url: string;
    title?: string;
  } | null>(null);

  useEffect(() => {
    if (!previewMediaModal?.isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPreviewMediaModal(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewMediaModal?.isOpen]);

  // Toast / status feedback banner
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((type: "success" | "error", text: string, customDurationMs?: number) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = null;
    }
    setToast({ type, text });

    // Error messages stay visible for 2 minutes (120,000 ms = 120 seconds) as requested
    // Success messages stay visible for 5,000 ms
    const duration = customDurationMs ?? (type === "error" ? 120000 : 5000);

    toastTimeoutRef.current = setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
      toastTimeoutRef.current = null;
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  // Shared metadata (departments & lazy-loaded hotel areas)
  const [departments, setDepartments] = useState<Department[]>([]);
  const [deptsLoading, setDeptsLoading] = useState(false);
  const [hotelAreas, setHotelAreas] = useState<HotelArea[]>([]);
  const [areasLoading, setAreasLoading] = useState(false);
  const loadedDeptIdsRef = useRef<Record<number, boolean>>({});
  const [loadingDeptIds, setLoadingDeptIds] = useState<Record<number, boolean>>({});

  // Department Not Applicable state
  const [deptNotApplicableMap, setDeptNotApplicableMap] = useState<Record<number, DepartmentNotApplicableItem>>({});
  const [naModal, setNaModal] = useState<{
    isOpen: boolean;
    dept: Department | null;
    existingItem?: DepartmentNotApplicableItem | null;
    comments: string;
    submitting?: boolean;
  }>({
    isOpen: false,
    dept: null,
    existingItem: null,
    comments: "",
    submitting: false,
  });
  const [deleteNaModal, setDeleteNaModal] = useState<{
    isOpen: boolean;
    dept: Department | null;
    item: DepartmentNotApplicableItem | null;
    submitting?: boolean;
  }>({
    isOpen: false,
    dept: null,
    item: null,
    submitting: false,
  });

  // Executive Summary & Overall Save Audit state
  const [execLoading, setExecLoading] = useState(false);
  const [savingExecutive, setSavingExecutive] = useState(false);
  const [savingAudit, setSavingAudit] = useState(false);
  const [overallPerformance, setOverallPerformance] = useState("");
  const [strength, setStrength] = useState("");
  const [areasForImprovement, setAreasForImprovement] = useState("");
  const [conclusion, setConclusion] = useState("");
  const [criticalIssue, setCriticalIssue] = useState("");

  // QA Check State & Modals
  const [currentAuditStatus, setCurrentAuditStatus] = useState<number | string | undefined>(
    audit.status
  );

  useEffect(() => {
    if (audit.status !== undefined && audit.status !== null) {
      setCurrentAuditStatus(audit.status);
    }
  }, [audit.status]);

  const isAdminApproveMode = Boolean(
    searchParams.get("admin_approve") === "true" ||
    (location.state as any)?.isAdminApprove
  );
  const isQaEditApproveMode = Boolean(
    searchParams.get("qa_edit_approve") === "true" ||
    (location.state as any)?.isQaEditCheck ||
    parseAuditStatus(currentAuditStatus) === 7
  );
  const isFinalReportMode = Boolean(
    searchParams.get("final_report") === "true" ||
    (location.state as any)?.isFinalReport ||
    parseAuditStatus(currentAuditStatus) === 8
  );
  const isQaCheck = Boolean(
    searchParams.get("qa_check") === "true" ||
    (location.state as any)?.isQaCheck ||
    isAdminApproveMode ||
    isQaEditApproveMode ||
    isFinalReportMode
  );
  const [qaUserOptions, setQaUserOptions] = useState<
    Array<{ id: number; name: string; isQa?: boolean }>
  >([]);
  const [qaModalOpen, setQaModalOpen] = useState(false);
  const [selectedQaId, setSelectedQaId] = useState<string>("");
  const [qaSubmitting, setQaSubmitting] = useState(false);
  const [confirmModalType, setConfirmModalType] = useState<
    "save_audit" | "qa_approval" | "report_approve" | "qa_edit_approve" | "final_report_approve" | null
  >(null);
  const [qaApprovingLoading, setQaApprovingLoading] = useState(false);
  const [reportApproveLoading, setReportApproveLoading] = useState(false);
  const [qaEditApproveLoading, setQaEditApproveLoading] = useState(false);
  const [finalReportApproveLoading, setFinalReportApproveLoading] = useState(false);

  // Unanswered Questions Validation Modal State
  const [unansweredModalData, setUnansweredModalData] = useState<{
    source: "client" | "api";
    title?: string;
    message?: string;
    questions: Array<{
      questionId: number;
      qNumber: number;
      globalNumber: number;
      departmentId: number;
      departmentName: string;
      hotelAreaId: number;
      hotelAreaName: string;
      questionText: string;
    }>;
  } | null>(null);

  // Before & After Validation Modal State
  const [beforeAfterModalData, setBeforeAfterModalData] = useState<{
    title?: string;
    message?: string;
    totalActive: number;
    requiredMin: number;
    areas: Array<{
      departmentId: number;
      departmentName: string;
      hotelAreaId: number;
      hotelAreaName: string;
      uploadedCount: number;
    }>;
  } | null>(null);

  // Missing Hotel Area Summaries Modal State
  const [missingSummaryModalData, setMissingSummaryModalData] = useState<{
    title?: string;
    message?: string;
    areas: Array<{
      departmentId: number;
      departmentName: string;
      hotelAreaId: number;
      hotelAreaName: string;
    }>;
  } | null>(null);

  // ---------------------------------------------------------------------------
  // Tab 1: Brand Standard Report State
  // ---------------------------------------------------------------------------
  const [questions, setQuestions] = useState<AuditReportQuestionItem[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [totalQuestionsCount, setTotalQuestionsCount] = useState<number>(0);
  const [completedQuestionsCount, setCompletedQuestionsCount] = useState<number>(0);
  const [collapsedQuestions, setCollapsedQuestions] = useState<Record<number, boolean>>({});
  const [expandedDepartments, setExpandedDepartments] = useState<Record<string, boolean>>({});
  const [expandedAreas, setExpandedAreas] = useState<Record<string, boolean>>({});
  const [questionDrafts, setQuestionDrafts] = useState<Record<number, QuestionDraft>>({});
  const [selectedDepartmentFilter, setSelectedDepartmentFilter] = useState<string>("");
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string>("");
  const [areaSummaryDrafts, setAreaSummaryDrafts] = useState<Record<string, AreaSummaryDraft>>({});
  const [summaryFileResetKeys, setSummaryFileResetKeys] = useState<Record<string, number>>({});
  const loadedAreaSummariesRef = React.useRef<Record<string, boolean>>({});
  const questionDebounceTimers = useRef<Record<number | string, any>>({});

  useEffect(() => {
    return () => {
      Object.values(questionDebounceTimers.current).forEach((t) => clearTimeout(t));
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Hotel Area: Before & After State (inside Brand Standard Report)
  // ---------------------------------------------------------------------------
  const [beforeAfterList, setBeforeAfterList] = useState<BeforeAfterItem[]>([]);
  const [areaBeforeAfterDrafts, setAreaBeforeAfterDrafts] = useState<
    Record<number | string, AreaBeforeAfterDraft>
  >({});
  const [deleteBeforeAfterTarget, setDeleteBeforeAfterTarget] = useState<BeforeAfterItem | null>(null);
  const [deleteBaSubmitting, setDeleteBaSubmitting] = useState(false);

  const fetchBeforeAfter = useCallback(async () => {
    try {
      const res = await auditReportService.getBeforeAfter(audit.id, { per_page: 100 });
      setBeforeAfterList(extractArrayData<BeforeAfterItem>(res, ["data", "before_after", "records"]));
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to load Before/After images."));
    }
  }, [audit.id, showToast]);

  // ---------------------------------------------------------------------------
  // Tab 4: Scenarios State
  // ---------------------------------------------------------------------------
  const [scenariosList, setScenariosList] = useState<ScenarioItem[]>([]);
  const [scenariosLoading, setScenariosLoading] = useState(false);
  const [scenarioDrafts, setScenarioDrafts] = useState<string[]>([""]);
  const [scenariosSubmitting, setScenariosSubmitting] = useState(false);
  const [editingScenarioId, setEditingScenarioId] = useState<number | null>(null);
  const [editingScenarioText, setEditingScenarioText] = useState("");

  // ---------------------------------------------------------------------------
  // Tab 5: Star Employee State
  // ---------------------------------------------------------------------------
  const [starEmployees, setStarEmployees] = useState<StarEmployeeItem[]>([]);
  const [starLoading, setStarLoading] = useState(false);
  const [starModalOpen, setStarModalOpen] = useState(false);
  const [editingStarEmployee, setEditingStarEmployee] = useState<StarEmployeeItem | null>(null);
  const [starName, setStarName] = useState("");
  const [starDepartment, setStarDepartment] = useState("");
  const [starReason, setStarReason] = useState("");
  const [starSubmitting, setStarSubmitting] = useState(false);

  // ---------------------------------------------------------------------------
  // Tab 6: Auditor Expenses / Payments State
  // ---------------------------------------------------------------------------
  const [expenseRows, setExpenseRows] = useState<ExpenseRowDraft[]>([
    { localId: `new-${Date.now()}`, comments: "", total_amount: "", newFiles: [], existingFiles: [] },
  ]);
  const [expensesLoading, setExpensesLoading] = useState(false);
  const [expensesSubmitting, setExpensesSubmitting] = useState(false);
  const [savingRowId, setSavingRowId] = useState<number | null>(null);

  // ---------------------------------------------------------------------------
  // Hotel Areas & Questions Pre-loader
  // ---------------------------------------------------------------------------
  const areasLoadingRef = useRef(false);
  const effectiveAuditId = Number(
    audit.id ||
    (audit as any).audit_id ||
    (typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("audit_id")
      : 0) ||
    0
  );

  const areasLoadedRef = useRef(false);

  const ensureHotelAreasLoaded = useCallback(async () => {
    if (areasLoadedRef.current || areasLoadingRef.current) return;
    areasLoadingRef.current = true;
    setAreasLoading(true);
    try {
      const areasRes = await departmentService.getHotelAreasQuestion(effectiveAuditId);
      const rawAreas = extractArrayData<HotelArea>(areasRes, [
        "data",
        "hotel_areas",
        "areas",
        "hotel_areas_question",
        "hotel_area_questions",
        "items",
      ]);
      const normalizedAreas: HotelArea[] = rawAreas.map((a: any) => ({
        ...a,
        department_id: a.department_id ?? a.department?.id ?? a.dept_id,
        hotel_area_name: a.hotel_area_name ?? a.name ?? a.area_name ?? "",
        before_after:
          a.before_after !== undefined && a.before_after !== null
            ? Number(a.before_after)
            : 0,
      }));
      setHotelAreas([...normalizedAreas].sort((a, b) => Number(a.id) - Number(b.id)));
      areasLoadedRef.current = true;
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to load hotel areas."));
    } finally {
      areasLoadingRef.current = false;
      setAreasLoading(false);
    }
  }, [effectiveAuditId, showToast]);

  const fetchAllDepartmentsQuestion = useCallback(async (): Promise<Department[]> => {
    // curl -X 'GET' 'https://globalhospitalitymap.com/get_departments_question'
    let firstPageRes: unknown;
    try {
      // First try standard call with no query params (same as get_hotel_areas_question)
      firstPageRes = await departmentService.getDepartmentsQuestion(undefined, effectiveAuditId);
    } catch (err: any) {
      if (err?.response?.status === 422) {
        console.warn("get_departments_question 422 with empty params, trying fallback query params:", err?.response?.data);
        firstPageRes = await departmentService.getDepartmentsQuestion(
          {
            sort_by: "department_name",
            sort_dir: "asc",
            per_page: 10,
            page: 1,
          },
          effectiveAuditId
        );
      } else {
        throw err;
      }
    }

    let allDepts = extractArrayData<Department>(firstPageRes, [
      "data",
      "departments",
      "departments_question",
      "department_questions",
      "items",
    ]);

    const pagObj =
      firstPageRes && typeof firstPageRes === "object"
        ? (firstPageRes as Record<string, unknown>).data &&
          typeof (firstPageRes as Record<string, unknown>).data === "object" &&
          !Array.isArray((firstPageRes as Record<string, unknown>).data)
          ? ((firstPageRes as Record<string, unknown>).data as Record<string, unknown>)
          : (firstPageRes as Record<string, unknown>)
        : null;

    const lastPage = Number(pagObj?.last_page || 1);
    if (lastPage > 1) {
      const remainingPages = Array.from({ length: lastPage - 1 }, (_, i) => i + 2);
      const pagesResults = await Promise.all(
        remainingPages.map((p) =>
          departmentService
            .getDepartmentsQuestion({ page: p }, effectiveAuditId)
            .catch(() => null)
        )
      );
      for (const pRes of pagesResults) {
        if (pRes) {
          const pDepts = extractArrayData<Department>(pRes, [
            "data",
            "departments",
            "departments_question",
            "department_questions",
            "items",
          ]);
          allDepts = [...allDepts, ...pDepts];
        }
      }
    }

    const seenIds = new Set<number | string>();
    const uniqueDepts: Department[] = [];
    for (const d of allDepts) {
      const dId = d.id;
      if (dId !== undefined && dId !== null && !seenIds.has(dId)) {
        seenIds.add(dId);
        uniqueDepts.push({
          ...d,
          department_name: d.department_name || (d as any).name || "",
        });
      }
    }

    return uniqueDepts.length > 0 ? uniqueDepts : allDepts;
  }, []);

  // ---------------------------------------------------------------------------
  // Brand Standard Questions Loader (Loads questions for all departments openly)
  // ---------------------------------------------------------------------------
  const loadAllDepartmentsQuestions = useCallback(
    async (depts: Department[]) => {
      if (!depts || depts.length === 0) return;

      const effectiveHotelId = audit.hotel_id || audit.hotel?.id || 0;
      const toLoad = depts.filter((d) => !loadedDeptIdsRef.current[d.id]);
      if (toLoad.length === 0) return;

      setQuestionsLoading(true);
      setLoadingDeptIds((prev) => {
        const next = { ...prev };
        toLoad.forEach((d) => {
          next[d.id] = true;
        });
        return next;
      });

      try {
        const results = await Promise.all(
          toLoad.map(async (dept) => {
            try {
              const data = await auditReportService.viewQuestionsByDepartment(
                effectiveHotelId,
                audit.id,
                dept.id
              );
              const items = extractArrayData<AuditReportQuestionItem>(data, ["questions", "data"]);
              const topReports = extractArrayData<Record<string, unknown>>(data, [
                "reports",
                "answers",
                "audit_reports",
              ]);
              const reportByQId = new Map<number, Record<string, unknown>>();
              topReports.forEach((rep) => {
                const rqId = Number(rep.question_id ?? rep.id);
                if (!Number.isNaN(rqId) && rqId > 0) reportByQId.set(rqId, rep);
              });

              const incoming: AuditReportQuestionItem[] = items.map((item) => {
                const qId = item.question_id ?? item.id;
                const matchedTopReport = reportByQId.get(Number(qId));
                return {
                  ...item,
                  ...(matchedTopReport && !item.report ? { report: matchedTopReport } : {}),
                  department_id: item.department_id ?? dept.id,
                  department_name: item.department_name || getDeptLabel(dept),
                };
              });

              return { deptId: dept.id, incoming };
            } catch (err) {
              console.warn(`Failed to load questions for department ${dept.id}:`, err);
              return { deptId: dept.id, incoming: [] };
            }
          })
        );

        const allIncoming: AuditReportQuestionItem[] = [];
        const loadedMap: Record<number, boolean> = {};

        results.forEach(({ deptId, incoming }) => {
          loadedMap[deptId] = true;
          loadedDeptIdsRef.current[deptId] = true;
          incoming.forEach((item) => {
            allIncoming.push(item);
          });
        });

        setQuestions((prev) => {
          const existingIds = new Set(prev.map((q) => q.question_id ?? q.id));
          const merged = [...prev];
          allIncoming.forEach((item) => {
            const qId = item.question_id ?? item.id;
            if (!existingIds.has(qId)) {
              existingIds.add(qId);
              merged.push(item);
            }
          });
          setTotalQuestionsCount(merged.length);
          let answered = 0;
          merged.forEach((q) => {
            if (extractSavedRatingAndComment(q).rating !== null) answered += 1;
          });
          setCompletedQuestionsCount(answered);
          return merged;
        });

        setQuestionDrafts((prev) => {
          const next = { ...prev };
          allIncoming.forEach((q) => {
            const qId = q.question_id ?? q.id;
            if (!next[qId]) {
              const { rating, comment } = extractSavedRatingAndComment(q);
              next[qId] = {
                rating,
                comment,
                newFiles: [],
                deleteFileIds: [],
              };
            }
          });
          return next;
        });
      } catch (err) {
        showToast("error", extractApiError(err, "Failed to load audit questions."));
      } finally {
        setLoadingDeptIds((prev) => {
          const next = { ...prev };
          toLoad.forEach((d) => {
            next[d.id] = false;
          });
          return next;
        });
        setQuestionsLoading(false);
      }
    },
    [audit.hotel_id, audit.hotel?.id, audit.id, showToast]
  );

  const loadQuestionsForDepartment = useCallback(
    async (dept: Department) => {
      await loadAllDepartmentsQuestions([dept]);
    },
    [loadAllDepartmentsQuestions]
  );

  // ---------------------------------------------------------------------------
  // Department Not Applicable Handlers
  // ---------------------------------------------------------------------------
  const fetchNotApplicableDepartments = useCallback(async () => {
    try {
      const res = await auditReportService.viewDepartmentNotApplicable(audit.id);
      let list: any[] = [];
      if (Array.isArray(res)) {
        list = res;
      } else if (res && typeof res === "object") {
        const obj = res as Record<string, any>;
        const keysToCheck = [
          "data",
          "department_notapplicable",
          "departments_notapplicable",
          "department_not_applicable",
          "department_notapplicables",
          "not_applicable",
          "not_applicables",
          "notapplicable",
          "departments",
          "items",
          "records",
        ];
        for (const k of keysToCheck) {
          if (Array.isArray(obj[k])) {
            list = obj[k];
            break;
          } else if (obj[k] && typeof obj[k] === "object") {
            if (Array.isArray(obj[k].data)) {
              list = obj[k].data;
              break;
            }
            const innerVals = Object.values(obj[k]);
            if (innerVals.length > 0 && typeof innerVals[0] === "object" && innerVals[0] !== null) {
              list = innerVals;
              break;
            }
          }
        }
        if (list.length === 0) {
          const directVals = Object.values(obj);
          if (
            directVals.length > 0 &&
            typeof directVals[0] === "object" &&
            directVals[0] !== null &&
            ("department_id" in directVals[0] || "id" in directVals[0])
          ) {
            list = directVals;
          }
        }
      }

      const map: Record<number, DepartmentNotApplicableItem> = {};
      list.forEach((item: any) => {
        if (!item || typeof item !== "object") return;
        const dId = Number(item.department_id ?? item.department?.id ?? item.dept_id);
        const realId = Number(
          item.id ??
          item.notapplicable_id ??
          item.dept_not_applicable_id ??
          item.department_notapplicable_id ??
          item.not_applicable_id
        );
        if (dId > 0) {
          map[dId] = {
            ...item,
            id: realId > 0 && realId <= 1000000000 ? realId : (item.id || 0),
            department_id: dId,
            comments: item.comments || item.reason || "",
          };
        }
      });
      setDeptNotApplicableMap(map);
      return map;
    } catch (err) {
      console.warn("Could not load not applicable departments:", err);
      return {};
    }
  }, [audit.id]);

  const handleCheckboxClick = (dept: Department, existing?: DepartmentNotApplicableItem) => {
    if (existing) {
      const currentItem = deptNotApplicableMap[dept.id] || existing;
      setDeleteNaModal({
        isOpen: true,
        dept,
        item: currentItem,
        submitting: false,
      });
    } else {
      setNaModal({
        isOpen: true,
        dept,
        existingItem: null,
        comments: "This department is not applicable for this audit.",
        submitting: false,
      });
    }
  };

  const handleEditNaClick = (dept: Department, existing: DepartmentNotApplicableItem) => {
    const currentItem = deptNotApplicableMap[dept.id] || existing;
    setNaModal({
      isOpen: true,
      dept,
      existingItem: currentItem,
      comments: currentItem.comments || "This department is not applicable for this audit.",
      submitting: false,
    });
  };

  const handleSubmitNaModal = async () => {
    if (!naModal.dept) return;
    const comments = naModal.comments.trim();
    if (!comments) {
      showToast("error", "Please provide a reason / comment.");
      return;
    }
    setNaModal((prev) => ({ ...prev, submitting: true }));
    const effectiveHotelId = audit.hotel_id || audit.hotel?.id || 0;
    const deptId = Number(naModal.dept.id);
    const deptKey = String(deptId);
    const deptName = getDeptLabel(naModal.dept);

    try {
      let createdOrUpdatedId: number | null = null;
      if (naModal.existingItem?.id && Number(naModal.existingItem.id) <= 1000000000) {
        const res = await auditReportService.updateDepartmentNotApplicable({
          id: Number(naModal.existingItem.id),
          audit_id: Number(audit.id),
          department_id: deptId,
          hotel_id: Number(effectiveHotelId),
          comments,
        });
        createdOrUpdatedId = Number(naModal.existingItem.id);
        showToast("success", res?.message || "Not applicable reason updated.");
      } else {
        const res = await auditReportService.createDepartmentNotApplicable({
          audit_id: Number(audit.id),
          department_id: deptId,
          hotel_id: Number(effectiveHotelId),
          comments,
        });

        const candidateId = Number(
          res?.id ??
          res?.data?.id ??
          res?.data?.department_notapplicable?.id ??
          res?.department_notapplicable?.id ??
          (typeof res?.data === "number" ? res.data : 0)
        );
        if (candidateId > 0 && candidateId <= 1000000000) {
          createdOrUpdatedId = candidateId;
        }

        // Block and collapse department immediately if it was open
        setExpandedDepartments((prev) => ({
          ...prev,
          [deptKey]: false,
          [deptName]: false,
        }));
        showToast("success", res?.message || "Department marked as Not Applicable.");
      }

      // Immediately synchronize with server to guarantee we have the genuine database ID
      const freshMap = await fetchNotApplicableDepartments();

      // If freshMap didn't have it yet, store in local state using real or candidate ID
      if (!freshMap[deptId]) {
        const fallbackId =
          createdOrUpdatedId ||
          (naModal.existingItem?.id && Number(naModal.existingItem.id) <= 1000000000
            ? Number(naModal.existingItem.id)
            : 0);
        setDeptNotApplicableMap((prev) => ({
          ...prev,
          [deptId]: {
            id: fallbackId,
            audit_id: Number(audit.id),
            department_id: deptId,
            hotel_id: Number(effectiveHotelId),
            comments,
          },
        }));
      }

      setNaModal({ isOpen: false, dept: null, existingItem: null, comments: "", submitting: false });
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to submit reason."));
      setNaModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const handleDeleteNaConfirm = async () => {
    if (!deleteNaModal.dept || !deleteNaModal.item) return;
    setDeleteNaModal((prev) => ({ ...prev, submitting: true }));
    const deptId = Number(deleteNaModal.dept.id);
    const effectiveHotelId = audit.hotel_id || audit.hotel?.id || 0;

    let targetId = Number(deleteNaModal.item.id);

    // If targetId is not a real database ID (e.g. timestamp > 1000000000, 0, or NaN),
    // fetch the real record from server first!
    if (!targetId || targetId > 1000000000 || isNaN(targetId)) {
      try {
        const freshMap = await fetchNotApplicableDepartments();
        const serverItem = freshMap[deptId];
        if (serverItem?.id && Number(serverItem.id) > 0 && Number(serverItem.id) <= 1000000000) {
          targetId = Number(serverItem.id);
        }
      } catch (e) {
        console.warn("Failed to resolve real database ID before delete:", e);
      }
    }

    try {
      const res = await auditReportService.deleteDepartmentNotApplicable({
        id: targetId,
        audit_id: Number(audit.id),
        department_id: deptId,
        hotel_id: Number(effectiveHotelId),
      });
      setDeptNotApplicableMap((prev) => {
        const next = { ...prev };
        delete next[deptId];
        return next;
      });
      showToast("success", res?.message || "Department marked as applicable.");
      setDeleteNaModal({ isOpen: false, dept: null, item: null, submitting: false });
      // Re-fetch to keep state synchronized with server
      await fetchNotApplicableDepartments();
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to remove not applicable status."));
      setDeleteNaModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  // ---------------------------------------------------------------------------
  // Initial Metadata (Loads departments, hotel areas & questions automatically - ONCE)
  // ---------------------------------------------------------------------------
  const didInitDepartmentsRef = useRef(false);

  useEffect(() => {
    if (didInitDepartmentsRef.current) return;
    didInitDepartmentsRef.current = true;

    let mounted = true;
    const initDepartments = async () => {
      setDeptsLoading(true);
      try {
        const [depts] = await Promise.all([
          fetchAllDepartmentsQuestion(),
          ensureHotelAreasLoaded(),
          fetchBeforeAfter(),
          fetchNotApplicableDepartments(),
        ]);
        if (!mounted) return;
        const sorted = [...depts].sort((a, b) => Number(a.id) - Number(b.id));
        setDepartments(sorted);
        if (sorted.length > 0) {
          loadAllDepartmentsQuestions(sorted);
        }
      } catch (err) {
        if (mounted) showToast("error", extractApiError(err, "Failed to load departments."));
      } finally {
        if (mounted) setDeptsLoading(false);
      }
    };
    initDepartments();
    return () => {
      mounted = false;
    };
  }, [fetchAllDepartmentsQuestion, ensureHotelAreasLoaded, fetchBeforeAfter, fetchNotApplicableDepartments, loadAllDepartmentsQuestions, showToast]);

  const fetchExecutiveReportData = useCallback(async () => {
    setExecLoading(true);
    try {
      const res = await auditReportService.getReportData(audit.id);
      const record = findExecutiveRecord(res);
      if (record) {
        setOverallPerformance(String(record.overall_performance ?? ""));
        setStrength(String(record.strength ?? ""));
        setAreasForImprovement(String(record.areas_for_improvement ?? ""));
        setConclusion(String(record.conclusion ?? ""));
        setCriticalIssue(String(record.critical_issue ?? ""));
      }
    } catch {
      // Newly started audit may not have report data yet; leave blank cleanly
    } finally {
      setExecLoading(false);
    }
  }, [audit.id]);

  useEffect(() => {
    fetchExecutiveReportData();
  }, [fetchExecutiveReportData]);


  const handleToggleDepartment = useCallback(
    async (dept: Department) => {
      if (deptNotApplicableMap[dept.id]) {
        showToast("error", `${getDeptLabel(dept)} is marked as Not Applicable and cannot be opened.`);
        return;
      }
      const deptKey = String(dept.id);
      const deptName = getDeptLabel(dept);
      const currentlyExpanded =
        expandedDepartments[deptKey] !== undefined
          ? expandedDepartments[deptKey]
          : expandedDepartments[deptName] !== undefined
          ? expandedDepartments[deptName]
          : Boolean(selectedDepartmentFilter || selectedAreaFilter);
      const willExpand = !currentlyExpanded;

      setExpandedDepartments((prev) => ({
        ...prev,
        [deptKey]: willExpand,
        [deptName]: willExpand,
      }));

      if (willExpand) {
        await Promise.all([ensureHotelAreasLoaded(), loadQuestionsForDepartment(dept)]);
      }
    },
    [
      deptNotApplicableMap,
      expandedDepartments,
      selectedDepartmentFilter,
      selectedAreaFilter,
      ensureHotelAreasLoaded,
      loadQuestionsForDepartment,
      showToast,
    ]
  );

  // ---------------------------------------------------------------------------
  // Area Summary (Summary, Outstanding Service, Other Critical Observations)
  // ---------------------------------------------------------------------------
  const loadAreaSummary = useCallback(
    async (deptId: number, areaId: number) => {
      const key = `${deptId}::${areaId}`;
      if (loadedAreaSummariesRef.current[key]) return;
      loadedAreaSummariesRef.current[key] = true;
      const effectiveHotelId = audit.hotel_id || audit.hotel?.id || 0;
      try {
        const res = await auditReportService.getSummary(audit.id, deptId, areaId, effectiveHotelId);
        const rawObj = res as Record<string, unknown> | null;

        // Backend response format: { success: true, report: { summary, outstanding_service, other_critical_observations, ... }, media: [] }
        const rep = (
          (rawObj?.report && typeof rawObj.report === "object" ? (rawObj.report as Record<string, unknown>) : null) ||
          (rawObj?.data && typeof rawObj.data === "object" && !Array.isArray(rawObj.data) ? (rawObj.data as Record<string, unknown>) : null) ||
          (Array.isArray(rawObj?.data) && rawObj.data.length > 0 && typeof rawObj.data[0] === "object" ? (rawObj.data[0] as Record<string, unknown>) : null) ||
          (Array.isArray(rawObj?.summaries) && rawObj.summaries.length > 0 && typeof rawObj.summaries[0] === "object" ? (rawObj.summaries[0] as Record<string, unknown>) : null) ||
          (rawObj?.summary && typeof rawObj.summary === "object" ? (rawObj.summary as Record<string, unknown>) : null) ||
          rawObj
        ) as Record<string, unknown> | null;

        const associateText = typeof rep?.associate === "string"
          ? rep.associate
          : rep?.associate != null
            ? String(rep.associate)
            : "";
        const rawDate = typeof rep?.date === "string"
          ? rep.date
          : rep?.date != null
            ? String(rep.date)
            : "";
        const dateText = /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.substring(0, 10) : rawDate;
        const timeText = typeof rep?.time === "string"
          ? rep.time
          : rep?.time != null
            ? String(rep.time)
            : "";

        const summaryText = typeof rep?.summary === "string"
          ? rep.summary
          : rep?.summary != null
            ? String(rep.summary)
            : "";
        const outstandingText = typeof rep?.outstanding_service === "string"
          ? rep.outstanding_service
          : rep?.outstanding_service != null
            ? String(rep.outstanding_service)
            : "";
        const criticalText = typeof rep?.other_critical_observations === "string"
          ? rep.other_critical_observations
          : rep?.other_critical_observations != null
            ? String(rep.other_critical_observations)
            : "";

        const allFiles: AuditSummaryMediaItem[] = Array.isArray(rawObj?.media)
          ? (rawObj.media as AuditSummaryMediaItem[])
          : Array.isArray(rawObj?.files)
            ? (rawObj.files as AuditSummaryMediaItem[])
            : Array.isArray(rep?.files)
              ? (rep.files as AuditSummaryMediaItem[])
              : Array.isArray(rep?.media)
                ? (rep.media as AuditSummaryMediaItem[])
                : [];

        const sumFiles = allFiles.filter(
          (f) => !f.file_to || f.file_to === "summary" || f.file_to === "1" || f.type === "summary" || f.file_type === "summary"
        );
        const outFiles = allFiles.filter(
          (f) => f.file_to === "outstanding_service" || f.file_to === "2" || f.type === "outstanding_service" || f.file_type === "outstanding_service"
        );
        const critFiles = allFiles.filter(
          (f) => f.file_to === "other_critical_observations" || f.file_to === "3" || f.type === "other_critical_observations" || f.file_type === "other_critical_observations"
        );

        setAreaSummaryDrafts((prev) => ({
          ...prev,
          [key]: {
            associate: associateText,
            date: dateText,
            time: timeText,
            summary: summaryText,
            outstandingService: outstandingText,
            otherCriticalObservations: criticalText,
            summaryFiles: prev[key]?.summaryFiles || [],
            outstandingServiceFiles: prev[key]?.outstandingServiceFiles || [],
            otherCriticalObservationsFiles: prev[key]?.otherCriticalObservationsFiles || [],
            existingSummaryFiles: sumFiles,
            existingOutstandingFiles: outFiles,
            existingCriticalFiles: critFiles,
            loaded: true,
          },
        }));
      } catch (err) {
        console.warn(`Could not load summary for ${key}:`, err);
        delete loadedAreaSummariesRef.current[key];
        setAreaSummaryDrafts((prev) => ({
          ...prev,
          [key]: {
            associate: "",
            date: "",
            time: "",
            summary: "",
            outstandingService: "",
            otherCriticalObservations: "",
            summaryFiles: [],
            outstandingServiceFiles: [],
            otherCriticalObservationsFiles: [],
            loaded: true,
          },
        }));
      }
    },
    [audit.id, audit.hotel_id, audit.hotel?.id]
  );

  useEffect(() => {
    Object.entries(expandedAreas).forEach(([areaKey, isExp]) => {
      if (isExp) {
        const [dIdStr, aIdStr] = areaKey.split("::");
        const deptId = Number(dIdStr);
        const areaId = Number(aIdStr);
        if (deptId && areaId && !loadedAreaSummariesRef.current[areaKey]) {
          loadAreaSummary(deptId, areaId);
        }
      }
    });
  }, [expandedAreas, loadAreaSummary]);

  const handleDeleteSummaryFile = async (
    fileId: number,
    deptId: number,
    areaId: number,
    fileType: "summary" | "outstanding" | "critical"
  ) => {
    const key = `${deptId}::${areaId}`;
    try {
      await auditReportService.deleteSummaryFile(fileId);
      setAreaSummaryDrafts((prev) => {
        const current = prev[key];
        if (!current) return prev;
        return {
          ...prev,
          [key]: {
            ...current,
            existingSummaryFiles:
              fileType === "summary"
                ? current.existingSummaryFiles?.filter((f) => f.id !== fileId)
                : current.existingSummaryFiles,
            existingOutstandingFiles:
              fileType === "outstanding"
                ? current.existingOutstandingFiles?.filter((f) => f.id !== fileId)
                : current.existingOutstandingFiles,
            existingCriticalFiles:
              fileType === "critical"
                ? current.existingCriticalFiles?.filter((f) => f.id !== fileId)
                : current.existingCriticalFiles,
          },
        };
      });
      showToast("success", "File deleted successfully.");
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to delete file."));
    }
  };

  const handleSaveAreaSummary = async (
    deptId: number,
    areaId: number,
    overrideDraft?: Partial<AreaSummaryDraft>
  ) => {
    const key = `${deptId}::${areaId}`;
    const base = areaSummaryDrafts[key] || {
      associate: "",
      date: "",
      time: "",
      summary: "",
      outstandingService: "",
      otherCriticalObservations: "",
      summaryFiles: [],
      outstandingServiceFiles: [],
      otherCriticalObservationsFiles: [],
    };
    const draft: AreaSummaryDraft = { ...base, ...overrideDraft };

    setAreaSummaryDrafts((prev) => ({
      ...prev,
      [key]: { ...draft, saving: true, error: null },
    }));

    const effectiveHotelId = audit.hotel_id || audit.hotel?.id || 0;
    try {
      const res = await auditReportService.addSummary({
        audit_id: audit.id,
        department_id: deptId,
        hotel_area_id: areaId,
        hotel_id: effectiveHotelId,
        associate: draft.associate || "",
        date: draft.date || "",
        time: draft.time || "",
        summary: draft.summary || "",
        outstanding_service: draft.outstandingService || "",
        other_critical_observations: draft.otherCriticalObservations || "",
        summary_files: draft.summaryFiles && draft.summaryFiles.length > 0 ? draft.summaryFiles : undefined,
        outstanding_service_files: draft.outstandingServiceFiles && draft.outstandingServiceFiles.length > 0 ? draft.outstandingServiceFiles : undefined,
        other_critical_observations_files: draft.otherCriticalObservationsFiles && draft.otherCriticalObservationsFiles.length > 0 ? draft.otherCriticalObservationsFiles : undefined,
      });

      // Update existing files if returned from server
      const returnedFiles: AuditSummaryMediaItem[] = Array.isArray(res?.files)
        ? res.files
        : Array.isArray(res?.media)
          ? res.media
          : [];

      const sumFiles = returnedFiles.length > 0
        ? returnedFiles.filter((f) => !f.file_to || f.file_to === "summary" || f.file_to === "1")
        : draft.existingSummaryFiles;
      const outFiles = returnedFiles.length > 0
        ? returnedFiles.filter((f) => f.file_to === "outstanding_service" || f.file_to === "2")
        : draft.existingOutstandingFiles;
      const critFiles = returnedFiles.length > 0
        ? returnedFiles.filter((f) => f.file_to === "other_critical_observations" || f.file_to === "3")
        : draft.existingCriticalFiles;

      setAreaSummaryDrafts((prev) => ({
        ...prev,
        [key]: {
          ...draft,
          saving: false,
          saved: true,
          error: null,
          summaryFiles: [],
          outstandingServiceFiles: [],
          otherCriticalObservationsFiles: [],
          existingSummaryFiles: sumFiles,
          existingOutstandingFiles: outFiles,
          existingCriticalFiles: critFiles,
        },
      }));

      // Reset file inputs
      setSummaryFileResetKeys((prev) => ({
        ...prev,
        [`${key}-summary`]: (prev[`${key}-summary`] || 0) + 1,
        [`${key}-outstanding`]: (prev[`${key}-outstanding`] || 0) + 1,
        [`${key}-critical`]: (prev[`${key}-critical`] || 0) + 1,
      }));

      showToast("success", res?.message || "Summary saved successfully.");
    } catch (err) {
      const msg = extractApiError(err, "Failed to save summary.");
      setAreaSummaryDrafts((prev) => ({
        ...prev,
        [key]: { ...draft, saving: false, error: msg },
      }));
      showToast("error", msg);
    }
  };

  const handleAreaSummaryFilesChange = async (
    deptId: number,
    areaId: number,
    field: "summaryFiles" | "outstandingServiceFiles" | "otherCriticalObservationsFiles",
    files: File[]
  ) => {
    if (!files || files.length === 0) return;
    const key = `${deptId}::${areaId}`;
    const base = areaSummaryDrafts[key] || {
      associate: "",
      date: "",
      time: "",
      summary: "",
      outstandingService: "",
      otherCriticalObservations: "",
      summaryFiles: [],
      outstandingServiceFiles: [],
      otherCriticalObservationsFiles: [],
    };
    const combined = [...(base[field] || []), ...files];
    const updated = {
      ...base,
      [field]: combined,
    };
    setAreaSummaryDrafts((prev) => ({
      ...prev,
      [key]: updated,
    }));
    await handleSaveAreaSummary(deptId, areaId, updated);
  };

  const handleToggleArea = useCallback(
    async (dept: Department, areaKey: string) => {
      const currentlyExpanded =
        expandedAreas[areaKey] !== undefined
          ? expandedAreas[areaKey]
          : Boolean(selectedAreaFilter);
      const willExpand = !currentlyExpanded;

      setExpandedAreas((prev) => ({
        ...prev,
        [areaKey]: willExpand,
      }));

      if (willExpand) {
        await loadQuestionsForDepartment(dept);
        // Load existing summary for this area
        const areaId = Number(areaKey.split("::")[1]);
        if (areaId) loadAreaSummary(Number(dept.id), areaId);
      }
    },
    [expandedAreas, selectedAreaFilter, loadQuestionsForDepartment, loadAreaSummary]
  );

  const sortedDepartments = useMemo(
    () => [...departments].sort((a, b) => Number(a.id) - Number(b.id)),
    [departments]
  );

  const filteredAreaOptions = useMemo(() => {
    if (!selectedDepartmentFilter) return hotelAreas;
    return hotelAreas.filter(
      (a) => String(a.department_id) === String(selectedDepartmentFilter)
    );
  }, [hotelAreas, selectedDepartmentFilter]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const areaObj = q.hotel_area as
        | { id?: number; department_id?: number; department?: { id?: number } }
        | null
        | undefined;
      const deptObj = q.department as { id?: number } | null | undefined;
      const qDeptId =
        q.department_id ?? deptObj?.id ?? areaObj?.department_id ?? areaObj?.department?.id;
      const qAreaId = q.hotel_area_id ?? areaObj?.id;

      if (
        selectedDepartmentFilter &&
        String(qDeptId ?? "") !== String(selectedDepartmentFilter)
      ) {
        return false;
      }
      if (selectedAreaFilter && String(qAreaId ?? "") !== String(selectedAreaFilter)) {
        return false;
      }
      return true;
    });
  }, [questions, selectedDepartmentFilter, selectedAreaFilter]);

  const visibleDepartments = useMemo(() => {
    if (!selectedDepartmentFilter) return sortedDepartments;
    return sortedDepartments.filter(
      (d) => String(d.id) === String(selectedDepartmentFilter)
    );
  }, [sortedDepartments, selectedDepartmentFilter]);

  const handleSaveQuestionAnswer = async (
    q: AuditReportQuestionItem,
    overrideDraft?: Partial<QuestionDraft>,
    isManualClick: boolean = false
  ) => {
    const qId = q.question_id ?? q.id;
    const current = questionDrafts[qId] || {
      rating: null,
      comment: "",
      newFiles: [],
      deleteFileIds: [],
    };
    const merged: QuestionDraft = { ...current, ...overrideDraft };

    if (merged.rating === null) {
      const savedInfo = extractSavedRatingAndComment(q);
      if (savedInfo.rating !== null) {
        merged.rating = savedInfo.rating;
      } else if (
        (merged.newFiles && merged.newFiles.length > 0) ||
        (merged.deleteFileIds && merged.deleteFileIds.length > 0)
      ) {
        merged.rating = 1;
      } else {
        setQuestionDrafts((prev) => ({
          ...prev,
          [qId]: { ...merged, error: "Please select a rating (Yes, No, or NA)." },
        }));
        return;
      }
    }

    const isReportRequired = merged.rating === 0 || merged.rating === 3;
    const isCommentValid = merged.comment.trim().length >= 10;

    // For No and NA, backend requires minimum 10 characters. Do not make API call if invalid.
    if (isReportRequired && !isCommentValid && (!merged.newFiles || merged.newFiles.length === 0)) {
      setQuestionDrafts((prev) => ({
        ...prev,
        [qId]: {
          ...merged,
          saving: false,
          error: "Minimum 10 characters required when Rating is No or NA.",
        },
      }));
      return;
    }

    setQuestionDrafts((prev) => ({
      ...prev,
      [qId]: {
        ...merged,
        saving: true,
        error: null,
      },
    }));

    try {
      const res = await auditReportService.answerQuestion(audit.hotel_id, audit.id, qId, {
        rating: merged.rating,
        comment: merged.comment,
        files: merged.newFiles,
        deletefile: merged.deleteFileIds,
      });

      const wasAnswered = extractSavedRatingAndComment(q).rating !== null;
      if (!wasAnswered) {
        setCompletedQuestionsCount((c) => c + 1);
      }

      // Sync returned media and report state back onto question
      const updatedMedia: ReportQuestionFile[] = Array.isArray(res?.media)
        ? res.media
        : extractQuestionFiles(q).filter((f) => !merged.deleteFileIds.includes(f.id));

      setQuestions((prev) =>
        prev.map((item) => {
          const itemId = item.question_id ?? item.id;
          if (itemId !== qId) return item;
          return {
            ...item,
            rating: merged.rating,
            comment: merged.comment,
            media: updatedMedia,
            report: res?.report || {
              rating: merged.rating,
              comment: merged.comment,
              media: updatedMedia,
            },
          };
        })
      );

      setQuestionDrafts((prev) => ({
        ...prev,
        [qId]: {
          rating: merged.rating,
          comment: merged.comment,
          newFiles: [],
          deleteFileIds: [],
          saving: false,
          saved: true,
          error: null,
        },
      }));

      if (isManualClick) {
        showToast("success", res?.message || "Answer saved.");
      }
    } catch (err) {
      const msg = extractApiError(err, "Failed to save question answer.");
      setQuestionDrafts((prev) => ({
        ...prev,
        [qId]: { ...merged, saving: false, error: msg },
      }));
      showToast("error", msg);
    }
  };

  const handleRatingChange = (q: AuditReportQuestionItem, newRating: 0 | 1 | 3) => {
    const qId = q.question_id ?? q.id;
    const current = questionDrafts[qId] || {
      rating: null,
      comment: "",
      newFiles: [],
      deleteFileIds: [],
    };

    if (questionDebounceTimers.current[qId]) {
      clearTimeout(questionDebounceTimers.current[qId]);
      delete questionDebounceTimers.current[qId];
    }

    const isReportRequired = newRating === 0 || newRating === 3;
    const isCommentValid = current.comment.trim().length >= 10;

    setQuestionDrafts((prev) => ({
      ...prev,
      [qId]: {
        ...current,
        rating: newRating,
        error: isReportRequired && !isCommentValid ? "Minimum 10 characters required when Rating is No or NA." : null,
      },
    }));

    // Auto-save rating to server immediately if rating is Yes or if report has at least 10 characters
    if (newRating === 1 || isCommentValid) {
      handleSaveQuestionAnswer(q, { rating: newRating, comment: current.comment });
    }
  };

  const handleCommentChange = (q: AuditReportQuestionItem, newComment: string) => {
    const qId = q.question_id ?? q.id;
    const current = questionDrafts[qId] || {
      rating: null,
      comment: "",
      newFiles: [],
      deleteFileIds: [],
    };

    const isReportRequired = current.rating === 0 || current.rating === 3;
    const isCommentValid = newComment.trim().length >= 10;

    setQuestionDrafts((prev) => ({
      ...prev,
      [qId]: {
        ...current,
        comment: newComment,
        error: isReportRequired && !isCommentValid ? "Minimum 10 characters required when Rating is No or NA." : null,
        saved: false,
      },
    }));

    if (questionDebounceTimers.current[qId]) {
      clearTimeout(questionDebounceTimers.current[qId]);
    }

    // Auto-save when 10 characters typing completed (or if rating is Yes)
    if (current.rating === 1 || (isReportRequired && isCommentValid)) {
      questionDebounceTimers.current[qId] = setTimeout(() => {
        delete questionDebounceTimers.current[qId];
        handleSaveQuestionAnswer(q, { comment: newComment });
      }, 600);
    }
  };

  const handleCommentBlur = (q: AuditReportQuestionItem) => {
    const qId = q.question_id ?? q.id;
    if (questionDebounceTimers.current[qId]) {
      clearTimeout(questionDebounceTimers.current[qId]);
      delete questionDebounceTimers.current[qId];
    }
    const current = questionDrafts[qId];
    if (!current) return;
    const isReportRequired = current.rating === 0 || current.rating === 3;
    const isCommentValid = current.comment.trim().length >= 10;
    if (current.rating === 1 || (isReportRequired && isCommentValid)) {
      handleSaveQuestionAnswer(q, { comment: current.comment });
    }
  };

  const handleQuestionFilesChange = async (
    q: AuditReportQuestionItem,
    files: File[]
  ) => {
    if (!files || files.length === 0) return;
    const qId = q.question_id ?? q.id;
    const current = questionDrafts[qId] || {
      rating: null,
      comment: "",
      newFiles: [],
      deleteFileIds: [],
    };

    const combinedFiles = [...(current.newFiles || []), ...files];

    setQuestionDrafts((prev) => ({
      ...prev,
      [qId]: {
        ...current,
        newFiles: combinedFiles,
        saving: true,
        saved: false,
        error: null,
      },
    }));

    // Auto-save media immediately to the server
    await handleSaveQuestionAnswer(q, { newFiles: combinedFiles });
  };

  const handleQuestionFileRemove = (
    q: AuditReportQuestionItem,
    fileIndex: number
  ) => {
    const qId = q.question_id ?? q.id;
    const current = questionDrafts[qId];
    if (!current) return;
    const updated = (current.newFiles || []).filter((_, i) => i !== fileIndex);
    setQuestionDrafts((prev) => ({
      ...prev,
      [qId]: { ...current, newFiles: updated },
    }));
  };

  const handleQuestionDeleteExistingFile = async (
    q: AuditReportQuestionItem,
    fileId: number
  ) => {
    const qId = q.question_id ?? q.id;
    const current = questionDrafts[qId] || {
      rating: null,
      comment: "",
      newFiles: [],
      deleteFileIds: [],
    };
    const nextIds = current.deleteFileIds.includes(fileId)
      ? current.deleteFileIds.filter((id) => id !== fileId)
      : [...current.deleteFileIds, fileId];

    await handleSaveQuestionAnswer(q, { deleteFileIds: nextIds });
  };

  // ---------------------------------------------------------------------------
  // Before & After Handlers
  // ---------------------------------------------------------------------------
  const getAreaBaDraft = useCallback(
    (areaId: number | string): AreaBeforeAfterDraft => {
      return (
        areaBeforeAfterDrafts[areaId] || {
          beforeFile: null,
          afterFile: null,
          comment: "",
          submitting: false,
          editingRecord: null,
          fileResetKey: 0,
        }
      );
    },
    [areaBeforeAfterDrafts]
  );

  const updateAreaBaDraft = useCallback(
    (areaId: number | string, partial: Partial<AreaBeforeAfterDraft>) => {
      setAreaBeforeAfterDrafts((prev) => ({
        ...prev,
        [areaId]: {
          ...(prev[areaId] || {
            beforeFile: null,
            afterFile: null,
            comment: "",
            submitting: false,
            editingRecord: null,
            fileResetKey: 0,
          }),
          ...partial,
        },
      }));
    },
    []
  );

  const handleSaveAreaBeforeAfter = useCallback(
    async (areaId: number | string) => {
      const draft = getAreaBaDraft(areaId);
      if (!draft.editingRecord && (!draft.beforeFile || !draft.afterFile)) {
        showToast("error", "Both Before Image and After Image are required.");
        return;
      }

      updateAreaBaDraft(areaId, { submitting: true });
      try {
        if (draft.editingRecord) {
          const res = await auditReportService.editBeforeAfter({
            id: draft.editingRecord.id,
            hotel_area_id: areaId,
            before_image: draft.beforeFile,
            after_image: draft.afterFile,
            comment: draft.comment,
          });
          showToast("success", res?.message || "Before & After record updated successfully.");
        } else {
          const res = await auditReportService.createBeforeAfter({
            audit_id: audit.id,
            hotel_area_id: areaId,
            before_image: draft.beforeFile!,
            after_image: draft.afterFile!,
            comment: draft.comment,
          });
          showToast("success", res?.message || "Before & After images added successfully.");
        }

        setAreaBeforeAfterDrafts((prev) => ({
          ...prev,
          [areaId]: {
            beforeFile: null,
            afterFile: null,
            comment: "",
            submitting: false,
            editingRecord: null,
            fileResetKey: (prev[areaId]?.fileResetKey || 0) + 1,
          },
        }));

        await fetchBeforeAfter();
      } catch (err) {
        showToast("error", extractApiError(err, "Failed to save Before/After images."));
      } finally {
        updateAreaBaDraft(areaId, { submitting: false });
      }
    },
    [audit.id, getAreaBaDraft, updateAreaBaDraft, showToast, fetchBeforeAfter]
  );

  const startEditAreaBeforeAfter = useCallback(
    (areaId: number | string, item: BeforeAfterItem) => {
      updateAreaBaDraft(areaId, {
        editingRecord: item,
        comment: item.comment || "",
        beforeFile: null,
        afterFile: null,
        fileResetKey: (getAreaBaDraft(areaId).fileResetKey || 0) + 1,
      });
    },
    [getAreaBaDraft, updateAreaBaDraft]
  );

  const cancelEditAreaBeforeAfter = useCallback(
    (areaId: number | string) => {
      updateAreaBaDraft(areaId, {
        editingRecord: null,
        comment: "",
        beforeFile: null,
        afterFile: null,
        fileResetKey: (getAreaBaDraft(areaId).fileResetKey || 0) + 1,
      });
    },
    [getAreaBaDraft, updateAreaBaDraft]
  );

  const handleConfirmDeleteBeforeAfter = useCallback(async () => {
    if (!deleteBeforeAfterTarget) return;
    setDeleteBaSubmitting(true);
    try {
      const res = await auditReportService.deleteBeforeAfter(deleteBeforeAfterTarget.id);
      showToast("success", res?.message || "Before & After record deleted successfully.");
      setBeforeAfterList((prev) => prev.filter((item) => item.id !== deleteBeforeAfterTarget.id));
      const targetAreaId =
        deleteBeforeAfterTarget.hotel_area_id ??
        deleteBeforeAfterTarget.hotel_area?.id ??
        (deleteBeforeAfterTarget as any).area?.id;
      if (
        targetAreaId &&
        areaBeforeAfterDrafts[targetAreaId]?.editingRecord?.id === deleteBeforeAfterTarget.id
      ) {
        cancelEditAreaBeforeAfter(targetAreaId);
      }
      setDeleteBeforeAfterTarget(null);
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to delete Before/After record."));
    } finally {
      setDeleteBaSubmitting(false);
    }
  }, [deleteBeforeAfterTarget, areaBeforeAfterDrafts, cancelEditAreaBeforeAfter, showToast]);

  // ---------------------------------------------------------------------------
  // Executive Summary & Overall Audit Completion Handlers
  // ---------------------------------------------------------------------------
  const handleSaveExecutiveSummary = async () => {
    if (
      overallPerformance.trim().length < 10 ||
      strength.trim().length < 10 ||
      areasForImprovement.trim().length < 10 ||
      conclusion.trim().length < 10
    ) {
      setActiveTab("executive_summary");
      showToast(
        "error",
        "Executive Summary fields (Overall Performance, Strength, Areas for Improvement, Conclusion) must each be at least 10 characters."
      );
      return;
    }

    if (criticalIssue.trim().length > 0 && criticalIssue.trim().length < 10) {
      setActiveTab("executive_summary");
      showToast("error", "Critical Issue must be at least 10 characters if provided.");
      return;
    }

    setSavingExecutive(true);
    try {
      const res = await auditReportService.storeReportData({
        hotel_id: audit.hotel_id,
        audit_id: audit.id,
        overall_performance: overallPerformance.trim(),
        strength: strength.trim(),
        areas_for_improvement: areasForImprovement.trim(),
        conclusion: conclusion.trim(),
        critical_issue: criticalIssue.trim() || null,
      });
      showToast("success", res?.message || "Executive summary saved successfully.");
      setActiveTab("scenarios");
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to save executive summary."));
    } finally {
      setSavingExecutive(false);
    }
  };

  // Helper: Extract all applicable unanswered questions with Department, Hotel Area, and Question Number
  const getUnansweredQuestionsList = useCallback(() => {
    const result: Array<{
      questionId: number;
      qNumber: number;
      globalNumber: number;
      departmentId: number;
      departmentName: string;
      hotelAreaId: number;
      hotelAreaName: string;
      questionText: string;
    }> = [];
    let globalCount = 0;

    questions.forEach((q) => {
      const areaObj = q.hotel_area as
        | { id?: number; department_id?: number; department?: { id?: number }; hotel_area_name?: string; name?: string }
        | null
        | undefined;
      const deptObj = q.department as
        | { id?: number; department_name?: string; name?: string }
        | null
        | undefined;
      const qDeptId =
        q.department_id ?? deptObj?.id ?? areaObj?.department_id ?? areaObj?.department?.id;

      // Skip questions belonging to Not Applicable departments
      if (deptNotApplicableMap[Number(qDeptId)]) return;

      globalCount += 1;
      const qId = q.question_id ?? q.id;
      const d = questionDrafts[qId];
      const rating =
        d?.rating !== undefined && d?.rating !== null
          ? d.rating
          : extractSavedRatingAndComment(q).rating;

      const isAnswered = rating !== null && rating !== undefined;

      if (!isAnswered) {
        // Department Name
        const dept = departments.find((item) => Number(item.id) === Number(qDeptId));
        const deptName = dept ? getDeptLabel(dept) : (deptObj?.department_name || deptObj?.name || "Department");

        // Hotel Area Name
        const qAreaId = q.hotel_area_id ?? areaObj?.id;
        const area = hotelAreas.find((item) => Number(item.id) === Number(qAreaId));
        const areaName = area ? getAreaLabel(area) : (getAreaLabel(areaObj) || "Hotel Area");

        // Question Number within this Hotel Area (matching what's displayed on screen: Q {itemIdx + 1})
        const areaQuestions = questions.filter((item) => {
          const itemAreaObj = item.hotel_area as { id?: number } | null | undefined;
          const itemAreaId = item.hotel_area_id ?? itemAreaObj?.id;
          return Number(itemAreaId) === Number(qAreaId);
        });
        const areaIdx = areaQuestions.findIndex(
          (item) => (item.question_id ?? item.id) === qId
        );
        const qNumber = areaIdx >= 0 ? areaIdx + 1 : globalCount;

        result.push({
          questionId: Number(qId),
          qNumber,
          globalNumber: globalCount,
          departmentId: Number(qDeptId),
          departmentName: deptName,
          hotelAreaId: Number(qAreaId),
          hotelAreaName: areaName,
          questionText: q.title || q.question || `Question : ${qNumber}`,
        });
      }
    });

    return result;
  }, [questions, questionDrafts, deptNotApplicableMap, departments, hotelAreas]);

  // Navigate directly to an unanswered question and highlight it
  const handleGoToQuestion = useCallback((item: {
    questionId: number;
    qNumber: number;
    globalNumber: number;
    departmentId: number;
    departmentName: string;
    hotelAreaId: number;
    hotelAreaName: string;
    questionText: string;
  }) => {
    setUnansweredModalData(null);
    setActiveTab("brand_standard");

    // 1. Expand Department
    setExpandedDepartments((prev) => ({
      ...prev,
      [String(item.departmentId)]: true,
      [item.departmentName]: true,
    }));

    // 2. Expand Hotel Area
    const areaKey = `${item.departmentId}::${item.hotelAreaId}`;
    setExpandedAreas((prev) => ({
      ...prev,
      [areaKey]: true,
      [String(item.hotelAreaId)]: true,
    }));

    // 3. Expand Question (ensure it is not collapsed)
    setCollapsedQuestions((prev) => ({
      ...prev,
      [item.questionId]: false,
    }));

    // 4. Smooth scroll and focus/highlight the question card
    setTimeout(() => {
      const el = document.getElementById(`question-card-${item.questionId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("ring-2", "ring-red-500", "ring-offset-2", "transition-all", "duration-300");
        setTimeout(() => {
          el.classList.remove("ring-2", "ring-red-500", "ring-offset-2");
        }, 3500);
      }
    }, 300);
  }, []);

  // Helper: Extract all Before & After Hotel Areas with Department, Hotel Area, and Upload Count
  const getBeforeAfterAreasList = useCallback((activeRecords: BeforeAfterItem[] = []) => {
    const list: Array<{
      departmentId: number;
      departmentName: string;
      hotelAreaId: number;
      hotelAreaName: string;
      uploadedCount: number;
    }> = [];

    hotelAreas.forEach((area) => {
      const isBa = Number(area.before_after) === 1;
      const deptId = Number(area.department_id);
      if (deptNotApplicableMap[deptId]) return;

      if (isBa) {
        const dept = departments.find((d) => Number(d.id) === deptId);
        const deptName = dept ? getDeptLabel(dept) : "Department";
        const areaName = getAreaLabel(area);

        const count = activeRecords.filter(
          (item) =>
            item.active !== 0 &&
            item.active !== false &&
            Number(item.hotel_area_id ?? item.hotel_area?.id ?? (item as any).area?.id) === Number(area.id)
        ).length;

        list.push({
          departmentId: deptId,
          departmentName: deptName,
          hotelAreaId: Number(area.id),
          hotelAreaName: areaName,
          uploadedCount: count,
        });
      }
    });

    questions.forEach((q) => {
      const areaObj = q.hotel_area as { id?: number; department_id?: number; before_after?: number | string; hotel_area_name?: string } | null | undefined;
      if (areaObj && Number(areaObj.before_after) === 1 && areaObj.id) {
        const areaId = Number(areaObj.id);
        const deptId = Number(q.department_id ?? areaObj.department_id);
        if (deptNotApplicableMap[deptId]) return;

        if (!list.some((item) => item.hotelAreaId === areaId)) {
          const dept = departments.find((d) => Number(d.id) === deptId);
          const deptName = dept ? getDeptLabel(dept) : "Department";
          const areaName = getAreaLabel(areaObj as any) || "Hotel Area";
          const count = activeRecords.filter(
            (item) =>
              item.active !== 0 &&
              item.active !== false &&
              Number(item.hotel_area_id ?? item.hotel_area?.id ?? (item as any).area?.id) === areaId
          ).length;

          list.push({
            departmentId: deptId,
            departmentName: deptName,
            hotelAreaId: areaId,
            hotelAreaName: areaName,
            uploadedCount: count,
          });
        }
      }
    });

    list.sort((a, b) => a.uploadedCount - b.uploadedCount);
    return list;
  }, [hotelAreas, departments, deptNotApplicableMap, questions]);

  // Navigate directly to a Before & After Hotel Area section and highlight it
  const handleGoToBeforeAfterArea = useCallback((item: {
    departmentId: number;
    departmentName: string;
    hotelAreaId: number;
    hotelAreaName: string;
  }) => {
    setBeforeAfterModalData(null);
    setActiveTab("brand_standard");

    // 1. Expand Department
    setExpandedDepartments((prev) => ({
      ...prev,
      [String(item.departmentId)]: true,
      [item.departmentName]: true,
    }));

    // 2. Expand Hotel Area
    const areaKey = `${item.departmentId}::${item.hotelAreaId}`;
    setExpandedAreas((prev) => ({
      ...prev,
      [areaKey]: true,
      [String(item.hotelAreaId)]: true,
    }));

    // 3. Smooth scroll directly to the Before & After section
    setTimeout(() => {
      const el = document.getElementById(`before-after-section-${item.hotelAreaId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("ring-2", "ring-purple-500", "ring-offset-2", "transition-all", "duration-300");
        setTimeout(() => {
          el.classList.remove("ring-2", "ring-purple-500", "ring-offset-2");
        }, 3500);
      }
    }, 300);
  }, []);

  // Navigate directly to an Area Summary section and highlight it
  const handleGoToSummaryArea = useCallback((item: {
    departmentId: number;
    departmentName: string;
    hotelAreaId: number;
    hotelAreaName: string;
  }) => {
    setMissingSummaryModalData(null);
    setActiveTab("brand_standard");

    // 1. Expand Department
    setExpandedDepartments((prev) => ({
      ...prev,
      [String(item.departmentId)]: true,
      [item.departmentName]: true,
    }));

    // 2. Expand Hotel Area
    const areaKey = `${item.departmentId}::${item.hotelAreaId}`;
    setExpandedAreas((prev) => ({
      ...prev,
      [areaKey]: true,
      [String(item.hotelAreaId)]: true,
    }));

    // 3. Smooth scroll directly to the Area Summary section
    setTimeout(() => {
      const el = document.getElementById(`area-summary-section-${item.hotelAreaId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("ring-2", "ring-amber-500", "ring-offset-2", "transition-all", "duration-300");
        setTimeout(() => {
          el.classList.remove("ring-2", "ring-amber-500", "ring-offset-2");
        }, 3500);
      }
    }, 300);
  }, []);

  // When clicking Submit Audit: Directly call /report_done/{audit_id} API
  const handleSaveAudit = useCallback(async () => {
    setSavingAudit(true);
    try {
      // If in QA Check mode (or status 8/7), use appropriate approval API
      if (isQaCheck) {
        if (isFinalReportMode) {
          const res = await qaService.editReportApprove(audit.id);
          showToast("success", res?.message || "Final report approved successfully.");
          setCurrentAuditStatus(9);
          setTimeout(() => {
            onBack();
          }, 1000);
          return;
        }
        if (isQaEditApproveMode) {
          const res = await qaService.qaUserApprovingEditReport({ audit_id: audit.id });
          showToast("success", res?.message || "QA Edit approved successfully.");
          setCurrentAuditStatus(8);
          setTimeout(() => {
            onBack();
          }, 1000);
          return;
        }
        const res = await qaService.reportApprove(audit.id);
        showToast(
          "success",
          res?.message || "Audit report approved and saved successfully."
        );
        setCurrentAuditStatus(3);
        setTimeout(() => {
          onBack();
        }, 1000);
        return;
      }

      // Directly call /report_done/{audit_id} API
      let res;
      try {
        res = await auditReportService.reportDone(audit.id);
      } catch (err) {
        const errMessage = extractApiError(err, "Failed to submit audit report.");
        const errorData = (err as any)?.response?.data;
        const missingAreaIds: number[] = Array.isArray(errorData?.missing_hotel_area_ids)
          ? errorData.missing_hotel_area_ids
          : [];

        // 1. Check if error is related to missing Hotel Area Summary
        const isAreaSummaryError =
          missingAreaIds.length > 0 ||
          errMessage.toLowerCase().includes("area summary") ||
          (errMessage.toLowerCase().includes("hotel area") &&
            errMessage.toLowerCase().includes("summary"));

        if (isAreaSummaryError) {
          let areasList: Array<{
            departmentId: number;
            departmentName: string;
            hotelAreaId: number;
            hotelAreaName: string;
          }> = [];

          if (missingAreaIds.length > 0) {
            areasList = missingAreaIds.map((id) => {
              const matchedArea = hotelAreas.find((a) => Number(a.id) === Number(id));
              const deptId = Number(matchedArea?.department_id || 0);
              const matchedDept = departments.find((d) => Number(d.id) === deptId);
              return {
                departmentId: deptId,
                departmentName: getDeptLabel(matchedDept) || `Department #${deptId || id}`,
                hotelAreaId: Number(id),
                hotelAreaName: matchedArea ? getAreaLabel(matchedArea) : `Hotel Area #${id}`,
              };
            });
          } else {
            hotelAreas.forEach((area) => {
              const deptId = Number(area.department_id);
              if (deptNotApplicableMap[deptId]) return;
              const dept = departments.find((d) => Number(d.id) === deptId);
              const sumKey = `${deptId}::${area.id}`;
              const draft = areaSummaryDrafts[sumKey];
              const isFilled = Boolean(draft?.associate?.trim() && draft?.summary?.trim());
              if (!isFilled) {
                areasList.push({
                  departmentId: deptId,
                  departmentName: getDeptLabel(dept) || `Department #${deptId}`,
                  hotelAreaId: Number(area.id),
                  hotelAreaName: getAreaLabel(area),
                });
              }
            });
          }

          setActiveTab("brand_standard");
          setMissingSummaryModalData({
            title: "Audit Submission Blocked: Area Summary Required",
            message:
              errMessage ||
              "Please complete an area summary for every applicable hotel area before marking the audit as done.",
            areas: areasList,
          });
          showToast("error", errMessage);
          return;
        }

        // 2. Check if error is related to unanswered questions
        const remainingUnanswered = getUnansweredQuestionsList();
        if (
          remainingUnanswered.length > 0 &&
          (errMessage.toLowerCase().includes("question") ||
            errMessage.toLowerCase().includes("unanswered") ||
            errMessage.toLowerCase().includes("requirement") ||
            errMessage.toLowerCase().includes("not met") ||
            errMessage.toLowerCase().includes("applicable"))
        ) {
          setActiveTab("brand_standard");
          setUnansweredModalData({
            source: "api",
            title: "Submit Audit",
            message: errMessage,
            questions: remainingUnanswered,
          });
          showToast("error", errMessage);
          return;
        }

        // 3. Check if error is related to Before & After images
        if (
          errMessage.toLowerCase().includes("before and after") ||
          errMessage.toLowerCase().includes("before & after") ||
          errMessage.toLowerCase().includes("before-and-after") ||
          errMessage.toLowerCase().includes("before/after")
        ) {
          const activeBa = beforeAfterList.filter(
            (item) => item.active !== 0 && item.active !== false
          );
          setActiveTab("brand_standard");
          const baAreas = getBeforeAfterAreasList(activeBa);
          setBeforeAfterModalData({
            title: "Audit Submission Blocked: Before & After Images Required",
            message: errMessage,
            totalActive: activeBa.length,
            requiredMin: 2,
            areas: baAreas,
          });
          showToast("error", errMessage);
          return;
        }

        // 4. Check if error is related to Executive Summary
        if (
          errMessage.toLowerCase().includes("executive summary") ||
          errMessage.toLowerCase().includes("executive")
        ) {
          setActiveTab("executive_summary");
          showToast("error", errMessage);
          return;
        }

        // 5. Check if error is related to Scenarios
        if (errMessage.toLowerCase().includes("scenario")) {
          setActiveTab("scenarios");
          showToast("error", errMessage);
          return;
        }

        // 6. Check if error is related to Auditor Expenses / Payments
        if (
          errMessage.toLowerCase().includes("expense") ||
          errMessage.toLowerCase().includes("payment") ||
          errMessage.toLowerCase().includes("auditor expense")
        ) {
          setActiveTab("expenses");
          showToast("error", errMessage);
          return;
        }

        // 7. Check if error is related to Hotel Star Employee
        if (
          errMessage.toLowerCase().includes("star employee") ||
          errMessage.toLowerCase().includes("star_employee")
        ) {
          setActiveTab("star_employee");
          showToast("error", errMessage);
          return;
        }

        showToast("error", errMessage);
        return;
      }

      if (res?.redirected) {
        showToast("success", "Audit report completed and saved successfully.");
        setCurrentAuditStatus(2);
        setTimeout(() => {
          onBack();
        }, 1000);
        return;
      }

      if (res?.success === false) {
        const errMessage =
          res?.message || "Please complete all required audit steps before saving.";
        const missingAreaIds: number[] = Array.isArray(res?.missing_hotel_area_ids)
          ? res.missing_hotel_area_ids
          : [];

        if (
          missingAreaIds.length > 0 ||
          errMessage.toLowerCase().includes("area summary") ||
          (errMessage.toLowerCase().includes("hotel area") &&
            errMessage.toLowerCase().includes("summary"))
        ) {
          let areasList: Array<{
            departmentId: number;
            departmentName: string;
            hotelAreaId: number;
            hotelAreaName: string;
          }> = [];

          if (missingAreaIds.length > 0) {
            areasList = missingAreaIds.map((id) => {
              const matchedArea = hotelAreas.find((a) => Number(a.id) === Number(id));
              const deptId = Number(matchedArea?.department_id || 0);
              const matchedDept = departments.find((d) => Number(d.id) === deptId);
              return {
                departmentId: deptId,
                departmentName: getDeptLabel(matchedDept) || `Department #${deptId || id}`,
                hotelAreaId: Number(id),
                hotelAreaName: matchedArea ? getAreaLabel(matchedArea) : `Hotel Area #${id}`,
              };
            });
          }

          setActiveTab("brand_standard");
          setMissingSummaryModalData({
            title: "Audit Submission Blocked: Area Summary Required",
            message: errMessage,
            areas: areasList,
          });
          showToast("error", errMessage);
          return;
        }

        const remainingUnanswered = getUnansweredQuestionsList();
        if (
          remainingUnanswered.length > 0 &&
          (errMessage.toLowerCase().includes("question") ||
            errMessage.toLowerCase().includes("unanswered") ||
            errMessage.toLowerCase().includes("requirement") ||
            errMessage.toLowerCase().includes("not met"))
        ) {
          setActiveTab("brand_standard");
          setUnansweredModalData({
            source: "api",
            title: "Submit Audit Failed: Unanswered Questions",
            message: errMessage,
            questions: remainingUnanswered,
          });
          return;
        }

        // Check if error is related to Before & After images
        if (
          errMessage.toLowerCase().includes("before and after") ||
          errMessage.toLowerCase().includes("before & after") ||
          errMessage.toLowerCase().includes("before-and-after") ||
          errMessage.toLowerCase().includes("before/after")
        ) {
          const activeBa = beforeAfterList.filter(
            (item) => item.active !== 0 && item.active !== false
          );
          setActiveTab("brand_standard");
          const baAreas = getBeforeAfterAreasList(activeBa);
          setBeforeAfterModalData({
            title: "Audit Submission Blocked: Before & After Images Required",
            message: errMessage,
            totalActive: activeBa.length,
            requiredMin: 2,
            areas: baAreas,
          });
          showToast("error", errMessage);
          return;
        }

        // Check if error is related to Executive Summary
        if (
          errMessage.toLowerCase().includes("executive summary") ||
          errMessage.toLowerCase().includes("executive")
        ) {
          setActiveTab("executive_summary");
          showToast("error", errMessage);
          return;
        }

        // Check if error is related to Scenarios
        if (errMessage.toLowerCase().includes("scenario")) {
          setActiveTab("scenarios");
          showToast("error", errMessage);
          return;
        }

        // Check if error is related to Auditor Expenses / Payments
        if (
          errMessage.toLowerCase().includes("expense") ||
          errMessage.toLowerCase().includes("payment") ||
          errMessage.toLowerCase().includes("auditor expense")
        ) {
          setActiveTab("expenses");
          showToast("error", errMessage);
          return;
        }

        // Check if error is related to Hotel Star Employee
        if (
          errMessage.toLowerCase().includes("star employee") ||
          errMessage.toLowerCase().includes("star_employee")
        ) {
          setActiveTab("star_employee");
          showToast("error", errMessage);
          return;
        }
        showToast("error", errMessage);
        return;
      }

      showToast("success", res?.message || "Audit report completed and saved successfully.");
      setCurrentAuditStatus(2);
      setTimeout(() => {
        onBack();
      }, 1000);
    } catch (err) {
      showToast(
        "error",
        extractApiError(err, "Failed to submit the audit report.")
      );
    } finally {
      setSavingAudit(false);
    }
  }, [
    isQaCheck,
    isFinalReportMode,
    isQaEditApproveMode,
    audit.id,
    showToast,
    onBack,
    hotelAreas,
    departments,
    deptNotApplicableMap,
    areaSummaryDrafts,
    getUnansweredQuestionsList,
    beforeAfterList,
    getBeforeAfterAreasList,
  ]);

  const handleClickSubmitAudit = useCallback(async () => {
    await handleSaveAudit();
  }, [handleSaveAudit]);

  // ---------------------------------------------------------------------------
  // QA Check Handlers & Dynamic QA Users
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!qaModalOpen) return;
    (async () => {
      try {
        const adminsRes = await allEmployeeService.viewAdmin({ per_page: 100 });
        const adminList = Array.isArray(adminsRes)
          ? adminsRes
          : adminsRes?.admins?.data ||
          adminsRes?.users?.data ||
          adminsRes?.data?.data ||
          adminsRes?.data ||
          adminsRes?.admins ||
          [];
        if (Array.isArray(adminList)) {
          const qaOpts = adminList
            .filter((a: any) => a?.id && a?.name)
            .map((a: any) => {
              const roleName =
                a?.role?.role_name ||
                a?.role?.name ||
                a?.role_name ||
                a?.user_type ||
                "";
              return {
                id: Number(a.id),
                name: roleName ? `${a.name} (${roleName})` : String(a.name),
                isQa: /qa|quality/i.test(roleName || a.name || ""),
              };
            })
            .sort((a, b) => (b.isQa ? 1 : 0) - (a.isQa ? 1 : 0));
          setQaUserOptions(qaOpts);
          if (qaOpts.length > 0 && !selectedQaId) {
            setSelectedQaId(String(qaOpts[0].id));
          }
        }
      } catch (err) {
        console.warn("Failed to load QA users in form:", err);
      }
    })();
  }, [qaModalOpen, selectedQaId]);

  const handleAssignQaUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQaId) {
      showToast("error", "Please select a QA User.");
      return;
    }
    setQaSubmitting(true);
    try {
      const auditId = audit.id ?? (audit as any).audit_id;
      const res = await qaService.selectQaUser({
        audit_id: auditId,
        qa_id: Number(selectedQaId),
      });

      if (res && res.success === false) {
        throw new Error(res.message || "Failed to assign QA user on server.");
      }

      showToast("success", res?.message || "QA User selected successfully.");
      setCurrentAuditStatus(3);
      setQaModalOpen(false);
    } catch (err: any) {
      showToast("error", extractApiError(err, "Failed to assign QA user."));
    } finally {
      setQaSubmitting(false);
    }
  };


  const handleQaUserApproving = async () => {
    if (qaApprovingLoading) return;
    setQaApprovingLoading(true);
    try {
      const auditId = audit.id ?? (audit as any).audit_id;
      const res = await qaService.qaUserApproving({ audit_id: auditId });
      if (res && res.success === false) {
        throw new Error(res.message || "Failed to approve QA user on server.");
      }
      showToast("success", res?.message || "qa_user_approving completed successfully.");
      setCurrentAuditStatus(4);
      setTimeout(() => {
        onBack();
      }, 1000);
    } catch (err: any) {
      showToast("error", extractApiError(err, "Failed to approve QA user."));
    } finally {
      setQaApprovingLoading(false);
    }
  };

  /**
   * Step 5: Approval From Admin - Report Approve
   * POST /report_approve/{audit_id}
   */
  const handleReportApprove = async () => {
    if (reportApproveLoading) return;
    setReportApproveLoading(true);
    try {
      const auditId = audit.id ?? (audit as any).audit_id;
      const res = await qaService.reportApprove(auditId);
      if (res && res.success === false) {
        throw new Error(res.message || "Failed to approve report.");
      }
      showToast(
        "success",
        res?.message || "Report approved successfully by Admin."
      );
      setCurrentAuditStatus(5);
      setTimeout(() => {
        onBack();
      }, 1000);
    } catch (err: any) {
      showToast("error", extractApiError(err, "Failed to approve report."));
    } finally {
      setReportApproveLoading(false);
    }
  };

  /**
   * Status 7: QA Edit Approve
   * POST /qa_user_approving_edit_repor
   */
  const handleQaUserApprovingEditReport = async () => {
    if (qaEditApproveLoading) return;
    setQaEditApproveLoading(true);
    try {
      const auditId = audit.id ?? (audit as any).audit_id;
      const res = await qaService.qaUserApprovingEditReport({ audit_id: auditId });
      if (res && res.success === false) {
        throw new Error(res.message || "Failed to approve QA edit report.");
      }
      showToast(
        "success",
        res?.message || "QA Edit approved successfully."
      );
      setCurrentAuditStatus(8);
      setTimeout(() => {
        onBack();
      }, 1000);
    } catch (err: any) {
      showToast("error", extractApiError(err, "Failed to approve QA edit report."));
    } finally {
      setQaEditApproveLoading(false);
    }
  };

  /**
   * Status 8: Final Report Approve
   * POST /edit_report_approve/{audit_id}
   */
  const handleFinalReportApprove = async () => {
    if (finalReportApproveLoading) return;
    setFinalReportApproveLoading(true);
    try {
      const auditId = audit.id ?? (audit as any).audit_id;
      const res = await qaService.editReportApprove(auditId);
      if (res && res.success === false) {
        throw new Error(res.message || "Failed to approve final report.");
      }
      showToast(
        "success",
        res?.message || "Final report approved successfully."
      );
      setCurrentAuditStatus(9);
      setTimeout(() => {
        onBack();
      }, 1000);
    } catch (err: any) {
      showToast("error", extractApiError(err, "Failed to approve final report."));
    } finally {
      setFinalReportApproveLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    if (confirmModalType === "save_audit") {
      try {
        await handleSaveAudit();
      } finally {
        setConfirmModalType(null);
      }
    } else if (confirmModalType === "qa_approval") {
      try {
        await handleQaUserApproving();
      } finally {
        setConfirmModalType(null);
      }
    } else if (confirmModalType === "report_approve") {
      try {
        await handleReportApprove();
      } finally {
        setConfirmModalType(null);
      }
    } else if (confirmModalType === "qa_edit_approve") {
      try {
        await handleQaUserApprovingEditReport();
      } finally {
        setConfirmModalType(null);
      }
    } else if (confirmModalType === "final_report_approve") {
      try {
        await handleFinalReportApprove();
      } finally {
        setConfirmModalType(null);
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Scenarios Handlers
  // ---------------------------------------------------------------------------
  const fetchScenarios = useCallback(async () => {
    setScenariosLoading(true);
    try {
      const res = await auditReportService.getScenarios(audit.id, { active: 1 });
      setScenariosList(extractArrayData<ScenarioItem>(res, ["data", "scenarios"]));
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to load scenarios."));
    } finally {
      setScenariosLoading(false);
    }
  }, [audit.id, showToast]);

  useEffect(() => {
    if (activeTab === "scenarios") {
      fetchScenarios();
    }
  }, [activeTab, fetchScenarios]);

  const handleSubmitAllScenarios = async () => {
    const valid = scenarioDrafts.map((s) => s.trim()).filter(Boolean);
    if (valid.length === 0) {
      showToast("error", "Please enter at least one scenario description.");
      return;
    }
    setScenariosSubmitting(true);
    try {
      const res = await auditReportService.addScenario({
        audit_id: audit.id,
        scenario: valid,
      });
      showToast("success", res?.message || "Scenarios added successfully.");
      setScenarioDrafts([""]);
      await fetchScenarios();
      setActiveTab("expenses");
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to submit scenarios."));
    } finally {
      setScenariosSubmitting(false);
    }
  };

  const handleSaveEditedScenario = async (id: number) => {
    if (!editingScenarioText.trim()) {
      showToast("error", "Scenario text cannot be empty.");
      return;
    }
    try {
      const res = await auditReportService.editScenario(id, {
        id,
        audit_id: audit.id,
        scenario: [editingScenarioText.trim()],
      });
      showToast("success", res?.message || "Scenario updated successfully.");
      setEditingScenarioId(null);
      setEditingScenarioText("");
      await fetchScenarios();
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to update scenario."));
    }
  };

  const handleDeleteScenario = async (id: number) => {
    try {
      const res = await auditReportService.deleteScenario(id);
      showToast("success", res?.message || "Scenario deleted successfully.");
      setScenariosList((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to delete scenario."));
    }
  };

  // ---------------------------------------------------------------------------
  // Star Employees Handlers
  // ---------------------------------------------------------------------------
  const fetchStarEmployees = useCallback(async () => {
    setStarLoading(true);
    try {
      const res = await auditReportService.getStarEmployees(audit.id);
      setStarEmployees(extractArrayData<StarEmployeeItem>(res, ["data", "starEmployees", "star_employees"]));
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to load star employees."));
    } finally {
      setStarLoading(false);
    }
  }, [audit.id, showToast]);

  useEffect(() => {
    if (activeTab === "star_employee") {
      fetchStarEmployees();
    }
  }, [activeTab, fetchStarEmployees]);

  const openAddStarModal = () => {
    setEditingStarEmployee(null);
    setStarName("");
    setStarDepartment("");
    setStarReason("");
    setStarModalOpen(true);
  };

  const openEditStarModal = async (item: StarEmployeeItem) => {
    setEditingStarEmployee(item);
    setStarName(item.name || "");
    setStarDepartment(item.department || "");
    setStarReason(item.reason || "");
    setStarModalOpen(true);

    try {
      const detail = await auditReportService.getStarEmployeeById(item.id);
      const fresh = detail?.starEmployee || detail?.data;
      if (fresh) {
        setStarName(fresh.name || item.name || "");
        setStarDepartment(fresh.department || item.department || "");
        setStarReason(fresh.reason || item.reason || "");
      }
    } catch {
      // Fallback already set from row
    }
  };

  const handleSubmitStarEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!starName.trim() || !starReason.trim()) {
      showToast("error", "Employee Name and Reason are required.");
      return;
    }
    setStarSubmitting(true);
    try {
      if (editingStarEmployee) {
        const res = await auditReportService.editStarEmployee({
          id: editingStarEmployee.id,
          audit_id: audit.id,
          name: starName.trim(),
          department: starDepartment.trim(),
          reason: starReason.trim(),
        });
        showToast("success", res?.message || "Star employee updated successfully.");
      } else {
        const res = await auditReportService.addStarEmployee({
          audit_id: audit.id,
          name: starName.trim(),
          department: starDepartment.trim(),
          reason: starReason.trim(),
        });
        showToast("success", res?.message || "Star employee added successfully.");
      }
      setStarModalOpen(false);
      await fetchStarEmployees();
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to save star employee."));
    } finally {
      setStarSubmitting(false);
    }
  };

  const handleDeleteStarEmployee = async (id: number) => {
    try {
      const res = await auditReportService.deleteStarEmployee(id);
      showToast("success", res?.message || "Star employee deleted successfully.");
      setStarEmployees((prev) => prev.filter((emp) => emp.id !== id));
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to delete star employee."));
    }
  };

  // ---------------------------------------------------------------------------
  // Expenses / Payments Handlers
  // ---------------------------------------------------------------------------
  const fetchPayments = useCallback(async () => {
    setExpensesLoading(true);
    try {
      const res = await auditReportService.getPayments(audit.id, { active: 1 });
      const items = extractArrayData<AuditPaymentItem>(res, ["data", "payments"]);
      if (items.length > 0) {
        setExpenseRows(
          items.map((p) => {
            const anyP = p as any;
            const imagesArr = Array.isArray(anyP.images)
              ? anyP.images
              : anyP.images && typeof anyP.images === "object"
              ? Object.values(anyP.images)
              : [];
            const filesArr = Array.isArray(p.files)
              ? p.files
              : p.files && typeof p.files === "object"
              ? Object.values(p.files)
              : [];
            const paymentFilesArr = Array.isArray(anyP.payment_files)
              ? anyP.payment_files
              : [];
            const mediaArr = Array.isArray(anyP.media) ? anyP.media : [];

            const rawFiles = [...imagesArr, ...filesArr, ...paymentFilesArr, ...mediaArr];

            const existingFiles = rawFiles
              .map((f: any) => {
                const filePath = f.url || f.file_path || f.file || f.path || (typeof f === "string" ? f : "");
                if (!filePath) return null;
                return {
                  id: f.id,
                  url: resolveMediaUrl(filePath),
                  name: f.name || filePath.split("/").pop() || "Invoice",
                };
              })
              .filter(Boolean) as Array<{ id?: number; url: string; name: string }>;

            return {
              localId: `existing-${p.id}`,
              id: p.id,
              comments: p.comments || "",
              total_amount: String(p.total_amount ?? ""),
              newFiles: [],
              existingFiles,
            };
          })
        );
      } else {
        setExpenseRows([
          {
            localId: `new-${Date.now()}`,
            comments: "",
            total_amount: "",
            newFiles: [],
            existingFiles: [],
          },
        ]);
      }
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to load auditor expenses."));
    } finally {
      setExpensesLoading(false);
    }
  }, [audit.id, showToast]);

  useEffect(() => {
    if (activeTab === "expenses") {
      fetchPayments();
    }
  }, [activeTab, fetchPayments]);

  const handleRemoveExpenseRow = async (row: ExpenseRowDraft) => {
    if (row.id) {
      try {
        const res = await auditReportService.deletePayment(row.id);
        showToast("success", res?.message || "Expense deleted.");
      } catch (err) {
        showToast("error", extractApiError(err, "Failed to delete expense."));
        return;
      }
    }
    setExpenseRows((prev) => {
      const remaining = prev.filter((r) => r.localId !== row.localId);
      return remaining.length > 0
        ? remaining
        : [
          {
            localId: `new-${Date.now()}`,
            comments: "",
            total_amount: "",
            newFiles: [],
            existingFiles: [],
          },
        ];
    });
  };

  const handleQuickPatchPayment = async (row: ExpenseRowDraft) => {
    if (!row.id) return;
    setSavingRowId(row.id);
    setExpensesSubmitting(true);
    try {
      const res = await auditReportService.updatePayment(row.id, {
        comments: row.comments,
        total_amount: row.total_amount,
        files: row.newFiles,
        audit_id: audit.id,
      });
      showToast("success", res?.message || "Payment updated successfully.");
      await fetchPayments();
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to update payment."));
    } finally {
      setExpensesSubmitting(false);
      setSavingRowId(null);
    }
  };

  const handleSubmitExpenses = async () => {
    const newRows = expenseRows
      .filter((r) => !r.id && (r.total_amount.trim() !== "" || r.comments.trim() !== ""))
      .map((r) => ({
        comments: r.comments,
        total_amount: r.total_amount,
        files: r.newFiles,
      }));
    const existingRows = expenseRows
      .filter((r) => r.id !== undefined)
      .map((r) => ({
        id: r.id!,
        comments: r.comments,
        total_amount: r.total_amount,
        files: r.newFiles,
      }));

    if (newRows.length === 0 && existingRows.length === 0) {
      showToast("error", "Please enter at least one expense row.");
      return;
    }

    setExpensesSubmitting(true);
    try {
      const res = await auditReportService.addPayment({
        audit_id: audit.id,
        newRows,
        existingRows,
      });
      showToast("success", res?.message || "Payments updated successfully.");
      await fetchPayments();
    } catch (err) {
      showToast("error", extractApiError(err, "Failed to submit auditor expenses."));
    } finally {
      setExpensesSubmitting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Render Helpers
  // ---------------------------------------------------------------------------
  const hotelTitle = audit.hotel?.name || `Hotel #${audit.hotel_id}`;
  const checkIn = audit.check_in_date ? audit.check_in_date.slice(0, 10) : "-";
  const checkOut = audit.check_out_date ? audit.check_out_date.slice(0, 10) : "-";

  return (
    <div className="space-y-2.5">
      {/* Feedback Toast (Top-Right Toastr UI) */}
      {toast && (
        <div
          role="alert"
          onClick={() => {
            if (toastTimeoutRef.current) {
              clearTimeout(toastTimeoutRef.current);
              toastTimeoutRef.current = null;
            }
            setToast(null);
          }}
          className={`fixed top-20 right-4 z-50 flex w-[300px] sm:w-[340px] cursor-pointer items-center gap-3.5 rounded px-4 py-3.5 text-[13px] leading-snug text-white shadow-[0_0_12px_rgba(0,0,0,0.35)] transition-opacity ${toast.type === "success"
            ? "bg-[#51a351] hover:bg-[#499249]"
            : "bg-[#bd362f] hover:bg-[#a92f29]"
            }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="h-6 w-6 text-white shrink-0" />
          ) : (
            <ShieldAlert className="h-6 w-6 text-white shrink-0" />
          )}
          <span className="flex-1">{toast.text}</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (toastTimeoutRef.current) {
                clearTimeout(toastTimeoutRef.current);
                toastTimeoutRef.current = null;
              }
              setToast(null);
            }}
            aria-label="Close notification"
            className="text-white/80 hover:text-white shrink-0 p-1"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Top Header: Back + Title + Check in/out + Save Audit */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            title="Back to Hotel Audit List"
            className="inline-flex items-center gap-1 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:text-[#16367a] transition cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              className="h-3 w-3"
              fill="currentColor"
            >
              <path d="M10,22L0,12L10,2l1.78,1.77L3.55,12l8.23,8.23L10,22Z" />
            </svg>
            <span>Back</span>
          </button>

          <div className="hidden sm:block h-5 w-px bg-gray-200" />

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-sm sm:text-base font-bold text-gray-900">
              Audit Form <span className="text-[#16367a]">({hotelTitle})</span>
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(() => {
            const code = parseAuditStatus(currentAuditStatus);

            // Status 5 or 9: Approval From Admin already completed -> hide Submit Audit button
            if (code === 5 || code === 9) {
              return null;
            }

            // Status 8 or isFinalReportMode: Final Report Approve
            if (code === 8 || isFinalReportMode) {
              return (
                <button
                  type="button"
                  onClick={() => setConfirmModalType("final_report_approve")}
                  disabled={finalReportApproveLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition shadow-sm cursor-pointer"
                >
                  {finalReportApproveLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <Check className="h-3.5 w-3.5" />
                  <span>Final Report Approve</span>
                </button>
              );
            }

            // Status 7 or isQaEditApproveMode: QA Edit Approve
            if (code === 7 || isQaEditApproveMode) {
              return (
                <button
                  type="button"
                  onClick={() => setConfirmModalType("qa_edit_approve")}
                  disabled={qaEditApproveLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#122b60] disabled:opacity-60 transition shadow-sm cursor-pointer"
                >
                  {qaEditApproveLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <Check className="h-3.5 w-3.5" />
                  <span>QA Edit Approve</span>
                </button>
              );
            }

            // Status 4: approval From QA user done -> Admin Report Approve
            if (code === 4) {
              return (
                <button
                  type="button"
                  onClick={() => setConfirmModalType("report_approve")}
                  disabled={reportApproveLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#122b60] disabled:opacity-60 transition shadow-sm cursor-pointer"
                >
                  {reportApproveLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <Check className="h-3.5 w-3.5" />
                  <span>Report Approve</span>
                </button>
              );
            }

            // Status 3: Waiting For QA user select -> QA Approval
            if (code === 3) {
              return (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmModalType("qa_approval")}
                    disabled={qaApprovingLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#122b60] disabled:opacity-60 transition shadow-sm cursor-pointer"
                  >
                    {qaApprovingLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>QA Approval</span>
                  </button>

                  {!isQaCheck && (
                    <button
                      type="button"
                      onClick={handleClickSubmitAudit}
                      disabled={savingAudit}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition shadow-2xs cursor-pointer"
                    >
                      {savingAudit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>Submit Audit</span>
                    </button>
                  )}
                </>
              );
            }

            // Status 2: Report Create by auditer -> Select QA User & Save Audit
            if (code === 2) {
              return (
                <>
                  <button
                    type="button"
                    onClick={() => setQaModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#122b60] transition shadow-sm cursor-pointer"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Select QA User</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClickSubmitAudit}
                    disabled={savingAudit}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#122b60] disabled:opacity-60 transition shadow-sm cursor-pointer"
                  >
                    {savingAudit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Submit Audit</span>
                  </button>
                </>
              );
            }

            // Status 1, 6 or default: Audit Create done -> Save Audit
            return (
              <button
                type="button"
                onClick={handleClickSubmitAudit}
                disabled={savingAudit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#122b60] disabled:opacity-60 transition shadow-sm cursor-pointer"
              >
                {savingAudit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Submit Audit</span>
              </button>
            );
          })()}
        </div>
      </div>

      {/* 6-Tab Navigation Pill Bar + Check in/out Dates on Right */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100/90 p-1 border border-gray-200/80 shadow-2xs">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? "bg-[#16367a] text-white shadow-2xs"
                    : "text-gray-600 hover:text-gray-900 hover:bg-white/80"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-medium text-gray-600 shadow-2xs">
            <Calendar className="h-3.5 w-3.5 text-[#16367a]/75 shrink-0" />
            <span>Check in:</span>
            <span className="font-semibold text-gray-900">{checkIn}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-medium text-gray-600 shadow-2xs">
            <Calendar className="h-3.5 w-3.5 text-[#16367a]/75 shrink-0" />
            <span>Check out:</span>
            <span className="font-semibold text-gray-900">{checkOut}</span>
          </span>
        </div>
      </div>

      {/* TAB 1: Brand Standard Report */}
      {activeTab === "brand_standard" && (
        <div className="rounded-lg bg-white shadow-sm border border-gray-100 overflow-hidden">
          {/* Completed / Total Questions Header + Department & Hotel Area Filters */}
          <div className="border-b border-gray-100 px-5 py-3 bg-gray-50/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
              <span>
                Completed: {completedQuestionsCount} / Total Questions: {totalQuestionsCount}
              </span>
              {questionsLoading && totalQuestionsCount === 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-normal text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#16367a]" />
                  <span>Loading questions...</span>
                </span>
              )}
              {(selectedDepartmentFilter || selectedAreaFilter) && (
                <span className="rounded-full bg-[#16367a]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#16367a]">
                  Showing {filteredQuestions.length}
                </span>
              )}
              {Object.keys(deptNotApplicableMap).length > 0 && (
                <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                  {Object.keys(deptNotApplicableMap).length} Dept(s) N/A
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by Department"
                value={selectedDepartmentFilter}
                onChange={async (e) => {
                  const nextDept = e.target.value;
                  setSelectedDepartmentFilter(nextDept);
                  if (
                    nextDept &&
                    selectedAreaFilter &&
                    !hotelAreas.some(
                      (a) =>
                        String(a.id) === String(selectedAreaFilter) &&
                        String(a.department_id) === String(nextDept)
                    )
                  ) {
                    setSelectedAreaFilter("");
                  }
                  if (nextDept) {
                    setExpandedDepartments((prev) => ({
                      ...prev,
                      [nextDept]: true,
                    }));
                    const deptObj = sortedDepartments.find(
                      (d) => String(d.id) === String(nextDept)
                    );
                    await Promise.all([
                      ensureHotelAreasLoaded(),
                      deptObj ? loadQuestionsForDepartment(deptObj) : Promise.resolve(),
                    ]);
                  }
                }}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-700 focus:border-[#16367a] focus:outline-none"
              >
                <option value="">All Departments</option>
                {sortedDepartments.map((dept) => (
                  <option key={dept.id} value={String(dept.id)}>
                    {getDeptLabel(dept)}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Hotel Area"
                value={selectedAreaFilter}
                onFocus={() => {
                  ensureHotelAreasLoaded();
                }}
                onChange={async (e) => {
                  const nextArea = e.target.value;
                  setSelectedAreaFilter(nextArea);
                  if (nextArea) {
                    const areaObj = hotelAreas.find((a) => String(a.id) === String(nextArea));
                    if (areaObj?.department_id) {
                      const deptKey = String(areaObj.department_id);
                      const aKey = `${deptKey}::${nextArea}`;
                      setExpandedDepartments((prev) => ({ ...prev, [deptKey]: true }));
                      setExpandedAreas((prev) => ({ ...prev, [aKey]: true }));
                    }
                    const deptObj = sortedDepartments.find(
                      (d) => String(d.id) === String(areaObj?.department_id)
                    );
                    if (deptObj) {
                      await loadQuestionsForDepartment(deptObj);
                    }
                  }
                }}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-700 focus:border-[#16367a] focus:outline-none"
              >
                <option value="">All Hotel Areas</option>
                {filteredAreaOptions.map((area) => (
                  <option key={area.id} value={String(area.id)}>
                    {getAreaLabel(area)}
                  </option>
                ))}
              </select>

              {(selectedDepartmentFilter || selectedAreaFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDepartmentFilter("");
                    setSelectedAreaFilter("");
                  }}
                  className="rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 transition"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="p-5 max-h-[72vh] overflow-y-auto space-y-4">
            {deptsLoading ? (
              <div className="flex items-center justify-center py-12 text-sm text-gray-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#16367a]" />
                Loading departments...
              </div>
            ) : visibleDepartments.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-500 space-y-2">
                <p>No departments found for this audit.</p>
                {(selectedDepartmentFilter || selectedAreaFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDepartmentFilter("");
                      setSelectedAreaFilter("");
                    }}
                    className="inline-flex items-center rounded-md border border-gray-300 bg-white px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Show All Departments
                  </button>
                )}
              </div>
            ) : (
              visibleDepartments.map((dept) => {
                const deptName = getDeptLabel(dept);
                const deptKey = String(dept.id);
                const isFiltered = Boolean(selectedDepartmentFilter || selectedAreaFilter);
                const isDeptExpanded =
                  expandedDepartments[deptKey] !== undefined
                    ? expandedDepartments[deptKey]
                    : expandedDepartments[deptName] !== undefined
                    ? expandedDepartments[deptName]
                    : isFiltered;

                const deptAreas = hotelAreas.filter((area) => {
                  if (Number(area.department_id) !== Number(dept.id)) return false;
                  if (selectedAreaFilter && String(area.id) !== String(selectedAreaFilter)) {
                    return false;
                  }
                  return true;
                });
                const isDeptLoadingQuestions = Boolean(loadingDeptIds[dept.id]);
                const naItem = deptNotApplicableMap[dept.id];
                const isNotApplicable = Boolean(naItem);
                const deptAllQuestions = questions.filter((q) => {
                  const areaObj = q.hotel_area as
                    | { id?: number; department_id?: number; department?: { id?: number } }
                    | null
                    | undefined;
                  const deptObj = q.department as { id?: number } | null | undefined;
                  const qDeptId =
                    q.department_id ?? deptObj?.id ?? areaObj?.department_id ?? areaObj?.department?.id;
                  return Number(qDeptId) === Number(dept.id);
                });
                const deptStats = getQuestionsScoreAndProgress(deptAllQuestions, questionDrafts);

                return (
                  <div key={dept.id} className="space-y-3">
                    <button
                      type="button"
                      onClick={() => handleToggleDepartment(dept)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold tracking-wide transition border ${
                        isNotApplicable
                          ? "bg-slate-100/90 text-gray-500 border-slate-200/90 cursor-not-allowed opacity-90"
                          : isDeptExpanded
                            ? "bg-[#16367a]/5 text-[#16367a] border-[#16367a]/20 cursor-pointer"
                            : "bg-slate-50 hover:bg-slate-100 text-gray-800 border-slate-200/80 cursor-pointer"
                      }`}
                    >
                      <div className="flex items-center gap-2 shrink-0">
                        {isNotApplicable ? (
                          <span
                            className="h-4 w-4 shrink-0 flex items-center justify-center text-gray-400 font-bold"
                            title="Blocked - Not Applicable"
                          >
                            —
                          </span>
                        ) : isDeptExpanded ? (
                          <ChevronDown className="h-4 w-4 shrink-0 text-[#16367a] transition-transform duration-200" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-gray-500 transition-transform duration-200" />
                        )}
                        <span className={isNotApplicable ? "line-through text-gray-500" : ""}>
                          Department: {deptName}
                        </span>
                        {isNotApplicable && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                            Not Applicable (Blocked)
                          </span>
                        )}
                        {isDeptLoadingQuestions && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#16367a]" />
                        )}
                      </div>

                      {/* Center: Reason badge for Not Applicable */}
                      {isNotApplicable && (
                        <div
                          className="flex-1 flex items-center justify-center px-4 min-w-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5 max-w-full bg-white px-2.5 py-0.5 rounded border border-gray-200 shadow-2xs">
                            <span
                              className="text-[11px] text-gray-700 font-normal max-w-[220px] sm:max-w-[400px] md:max-w-[500px] truncate"
                              title={naItem.comments}
                            >
                              <span className="font-semibold text-gray-500 mr-1">Reason:</span>
                              {naItem.comments || "Not applicable"}
                            </span>
                          </div>
                        </div>
                      )}

                      <div
                        className="flex items-center justify-between gap-2 shrink-0 w-[220px] sm:w-[250px]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-2">
                          {/* NA Checkbox on left of Score */}
                          <label
                            className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-gray-700 hover:text-gray-900 select-none mr-1"
                            title={isNotApplicable ? "Click to remove Not Applicable" : "Mark Department as Not Applicable"}
                          >
                            <input
                              type="checkbox"
                              checked={isNotApplicable}
                              onChange={(e) => {
                                e.stopPropagation();
                                handleCheckboxClick(dept, naItem);
                              }}
                              className="h-3.5 w-3.5 rounded border-gray-300 text-[#16367a] focus:ring-[#16367a] cursor-pointer"
                            />
                            <span className={`text-[11px] font-bold ${isNotApplicable ? "text-amber-800 font-extrabold" : "text-gray-700"}`}>
                              NA
                            </span>
                          </label>

                          {isNotApplicable ? (
                            <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold border bg-gray-200 text-gray-700 border-gray-300">
                              N/A
                            </span>
                          ) : isDeptLoadingQuestions ? (
                            <div className="flex items-center gap-1 text-[11px] text-gray-400">
                              <Loader2 className="h-3 w-3 animate-spin text-[#16367a]" />
                              <span>Loading...</span>
                            </div>
                          ) : (
                            <span
                              className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold border ${
                                deptStats.total > 0 && deptStats.answered >= deptStats.total
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200/60"
                                  : deptStats.answered > 0
                                    ? "bg-amber-50 text-amber-700 border-amber-200/60"
                                    : "bg-rose-50 text-rose-700 border-rose-200/60"
                              }`}
                            >
                              Score: {deptStats.scorePct}%
                            </span>
                          )}
                        </div>

                        {/* Far right: Edit button for N/A, or Answered count for normal */}
                        {isNotApplicable ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditNaClick(dept, naItem);
                            }}
                            className="rounded border border-gray-300 bg-white px-2 py-0.5 text-[11px] font-medium text-gray-700 hover:bg-gray-50 hover:text-[#16367a] hover:border-gray-400 transition cursor-pointer"
                            title="Edit reason"
                          >
                            Edit
                          </button>
                        ) : !isDeptLoadingQuestions ? (
                          <span
                            className={`text-[11px] font-medium whitespace-nowrap ${
                              deptStats.total > 0 && deptStats.answered >= deptStats.total
                                ? "text-emerald-700 font-semibold"
                                : deptStats.answered > 0
                                  ? "text-amber-700 font-medium"
                                  : "text-gray-500"
                            }`}
                          >
                            {deptStats.answered}/{deptStats.total} Answered
                          </span>
                        ) : null}
                      </div>
                    </button>

                    {isDeptExpanded && !isNotApplicable && (
                      <div className="space-y-3 pl-4">
                        {areasLoading ? (
                          <div className="flex items-center py-2 text-xs text-gray-500">
                            <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin text-[#16367a]" />
                            Loading hotel areas...
                          </div>
                        ) : deptAreas.length === 0 ? (
                          <div className="py-2 text-xs text-gray-400">
                            No hotel areas found in this department.
                          </div>
                        ) : (
                          deptAreas.map((area) => {
                            const areaName = getAreaLabel(area);
                            const areaKey = `${dept.id}::${area.id}`;
                            const isAreaExpanded =
                              expandedAreas[areaKey] !== undefined
                                ? expandedAreas[areaKey]
                                : Boolean(selectedAreaFilter);
                            const areaQuestions = filteredQuestions.filter((q) => {
                              const areaObj = q.hotel_area as { id?: number } | null | undefined;
                              const qAreaId = q.hotel_area_id ?? areaObj?.id;
                              return Number(qAreaId) === Number(area.id);
                            });

                            return (
                              <div key={areaKey} className="space-y-3">
                                <button
                                  type="button"
                                  onClick={() => handleToggleArea(dept, areaKey)}
                                  className={`flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left text-xs font-semibold tracking-wide transition cursor-pointer border ${
                                    isAreaExpanded
                                      ? "bg-blue-50/60 text-[#16367a] border-blue-200"
                                      : "bg-white hover:bg-gray-50 text-gray-700 border-gray-200"
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    {isAreaExpanded ? (
                                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#16367a] transition-transform duration-200" />
                                    ) : (
                                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform duration-200" />
                                    )}
                                    <span>Hotel Area: {areaName}</span>
                                  </div>
                                  {(() => {
                                    const areaStats = getQuestionsScoreAndProgress(areaQuestions, questionDrafts);
                                    return (
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold border ${
                                            areaStats.total > 0 && areaStats.answered >= areaStats.total
                                              ? "bg-emerald-50 text-emerald-700 border-emerald-200/60"
                                              : areaStats.answered > 0
                                                ? "bg-amber-50 text-amber-700 border-amber-200/60"
                                                : "bg-rose-50 text-rose-700 border-rose-200/60"
                                          }`}
                                        >
                                          Score: {areaStats.scorePct}%
                                        </span>
                                        <span
                                          className={`text-[11px] ${
                                            areaStats.total > 0 && areaStats.answered >= areaStats.total
                                              ? "text-emerald-700 font-semibold"
                                              : areaStats.answered > 0
                                                ? "text-amber-700 font-medium"
                                                : "text-gray-500 font-normal"
                                          }`}
                                        >
                                          {areaStats.answered}/{areaStats.total} Answered
                                        </span>
                                      </div>
                                    );
                                  })()}
                                </button>

                                {isAreaExpanded && (
                                  <div className="space-y-4">
                                    {isDeptLoadingQuestions ? (
                                      <div className="flex items-center py-4 text-xs text-gray-500">
                                        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin text-[#16367a]" />
                                        Loading questions...
                                      </div>
                                    ) : areaQuestions.length === 0 ? (
                                      <div className="py-2 text-xs text-gray-400">
                                        No questions found for this hotel area.
                                      </div>
                                    ) : (
                                      areaQuestions.map((q, itemIdx) => {
                                        const qNumber = itemIdx + 1;
                                        const qId = q.question_id ?? q.id;
                                        const draft = questionDrafts[qId] || {
                                          rating: null,
                                          comment: "",
                                          newFiles: [],
                                          deleteFileIds: [],
                                        };
                                        const isCollapsed = Boolean(collapsedQuestions[qId]);
                                        const existingFiles = extractQuestionFiles(q);
                                        const commentLen = draft.comment.length;

                                        return (
                                          <div
                                            key={qId}
                                            id={`question-card-${qId}`}
                                            className="rounded-md border border-gray-200 bg-white shadow-2xs overflow-hidden scroll-mt-28 transition-all"
                                          >
                                            {/* Question Title Bar */}
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setCollapsedQuestions((prev) => ({
                                                  ...prev,
                                                  [qId]: !prev[qId],
                                                }))
                                              }
                                              className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-gray-50/60 transition"
                                            >
                                              <div className="flex items-start gap-2 text-sm font-medium text-gray-800">
                                                {isCollapsed ? (
                                                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
                                                ) : (
                                                  <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
                                                )}
                                                <span>
                                                  Q {qNumber} :{q.title || q.question}
                                                </span>
                                              </div>
                                              {draft.saving && (
                                                <span className="inline-flex items-center gap-1 text-xs text-[#16367a] shrink-0">
                                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                  Saving...
                                                </span>
                                              )}
                                              {!draft.saving && (draft.saved || draft.rating !== null) && (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 shrink-0">
                                                  <Check className="h-3 w-3" />
                                                  Saved
                                                </span>
                                              )}
                                            </button>

                                            {!isCollapsed && (
                                              <div className="border-t border-gray-100 px-5 py-4 space-y-3">
                                                {/* Rating row with Professional Highlighted Buttons */}
                                                <div className="flex flex-wrap items-center gap-3">
                                                  <span className="text-xs font-semibold text-gray-700 mr-1">
                                                    Rating:
                                                  </span>

                                                  <div className="inline-flex items-center gap-2">
                                                    {/* Yes Button */}
                                                    <button
                                                      type="button"
                                                      onClick={() => handleRatingChange(q, 1)}
                                                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all shadow-xs cursor-pointer ${draft.rating === 1
                                                          ? "bg-emerald-600 text-white border border-emerald-600 shadow-emerald-600/20 ring-2 ring-emerald-500/25 scale-[1.02]"
                                                          : "bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50/60 hover:border-emerald-300 hover:text-emerald-700"
                                                        }`}
                                                    >
                                                      <Check className={`h-3.5 w-3.5 ${draft.rating === 1 ? "text-white" : "text-emerald-600"}`} />
                                                      <span>Yes</span>
                                                    </button>

                                                    {/* No Button */}
                                                    <button
                                                      type="button"
                                                      onClick={() => handleRatingChange(q, 0)}
                                                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all shadow-xs cursor-pointer ${draft.rating === 0
                                                          ? "bg-rose-600 text-white border border-rose-600 shadow-rose-600/20 ring-2 ring-rose-500/25 scale-[1.02]"
                                                          : "bg-white text-slate-700 border border-slate-200 hover:bg-rose-50/60 hover:border-rose-300 hover:text-rose-700"
                                                        }`}
                                                    >
                                                      <X className={`h-3.5 w-3.5 ${draft.rating === 0 ? "text-white" : "text-rose-600"}`} />
                                                      <span>No</span>
                                                    </button>

                                                    {/* NA Button */}
                                                    <button
                                                      type="button"
                                                      onClick={() => handleRatingChange(q, 3)}
                                                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all shadow-xs cursor-pointer ${draft.rating === 3
                                                          ? "bg-amber-600 text-white border border-amber-600 shadow-amber-600/20 ring-2 ring-amber-500/25 scale-[1.02]"
                                                          : "bg-white text-slate-700 border border-slate-200 hover:bg-amber-50/60 hover:border-amber-300 hover:text-amber-700"
                                                        }`}
                                                    >
                                                      <span className={`text-[10px] font-bold px-1 rounded ${draft.rating === 3 ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>
                                                        N/A
                                                      </span>
                                                      <span>NA</span>
                                                    </button>
                                                  </div>
                                                </div>

                                                {/* Report Label + Characters Counter on Same Row */}
                                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-0.5">
                                                  <div className="flex items-center gap-1.5 font-semibold text-gray-700">
                                                    <span>Report:</span>
                                                    {draft.rating === 0 || draft.rating === 3 ? (
                                                      commentLen < 10 ? (
                                                        <span className="rounded bg-red-100 text-red-700 px-1.5 py-0.5 text-[10px] font-semibold">
                                                          Required (min 10 chars)
                                                        </span>
                                                      ) : null
                                                    ) : (
                                                      <span className="rounded bg-gray-100 text-gray-600 px-1.5 py-0.5 text-[10px] font-normal">
                                                        Optional
                                                      </span>
                                                    )}
                                                  </div>

                                                  <div className="flex items-center gap-3">
                                                    {draft.saving ? (
                                                      <span className="inline-flex items-center gap-1 text-[11px] text-[#16367a] font-medium">
                                                        <Loader2 className="h-3 w-3 animate-spin" />
                                                        Auto-saving report...
                                                      </span>
                                                    ) : null}

                                                    <div className="text-[11px] text-gray-500">
                                                      Characters:{" "}
                                                      <span
                                                        className={
                                                          (draft.rating === 0 || draft.rating === 3) && commentLen < 10
                                                            ? "text-red-600 font-semibold"
                                                            : "text-slate-700"
                                                        }
                                                      >
                                                        {commentLen}
                                                      </span>{" "}
                                                      / 100
                                                      {(draft.rating === 0 || draft.rating === 3) && commentLen < 10 && (
                                                        <span className="text-[10px] text-red-500 ml-1 font-medium">(min 10)</span>
                                                      )}
                                                    </div>
                                                  </div>
                                                </div>

                                                {/* Report / Comment Box with Debounced Auto-Save */}
                                                <textarea
                                                  rows={2}
                                                  value={draft.comment}
                                                  onChange={(e) => handleCommentChange(q, e.target.value)}
                                                  onBlur={() => handleCommentBlur(q)}
                                                  placeholder={
                                                    draft.rating === 0 || draft.rating === 3
                                                      ? "Minimum 10 characters required when Rating is No or NA. Type here to auto-save..."
                                                      : "Enter report / comment (optional). Type here to auto-save..."
                                                  }
                                                  className={`w-full rounded-md border px-3 py-2 text-xs text-gray-800 focus:outline-none transition ${(draft.rating === 0 || draft.rating === 3) && draft.comment.trim().length < 10
                                                      ? "border-red-400 focus:border-red-500 bg-red-50/20"
                                                      : "border-gray-300 focus:border-[#16367a] bg-white"
                                                    }`}
                                                />

                                                {draft.error && (
                                                  <p className="text-xs font-medium text-red-600">{draft.error}</p>
                                                )}

                                                {/* Upload Files + Save Answer */}
                                                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                                  <div className="flex flex-wrap items-center gap-3">
                                                    <div className="flex items-center gap-1.5">
                                                      <span className="text-xs font-semibold text-gray-700">
                                                        Upload Files:
                                                      </span>
                                                      <span className="rounded bg-gray-200 px-1.5 py-0.5 text-[10px] font-medium text-gray-700">
                                                        Required
                                                      </span>
                                                    </div>
                                                    <input
                                                      type="file"
                                                      multiple
                                                      accept="image/*,video/*,audio/*"
                                                      disabled={draft.saving}
                                                      onChange={(e) => {
                                                        const files = Array.from(e.target.files || []);
                                                        if (files.length > 0) {
                                                          handleQuestionFilesChange(q, files);
                                                        }
                                                        e.target.value = "";
                                                      }}
                                                      className="text-xs text-gray-600 file:mr-2 file:rounded file:border file:border-gray-300 file:bg-gray-50 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-gray-700 hover:file:bg-gray-100 cursor-pointer disabled:opacity-50"
                                                    />
                                                    {draft.saving ? (
                                                      <span className="inline-flex items-center gap-1 text-[11px] text-[#16367a] font-semibold bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                                                        <Loader2 className="h-3 w-3 animate-spin text-[#16367a]" />
                                                        <span>Auto-saving media...</span>
                                                      </span>
                                                    ) : draft.newFiles.length > 0 ? (
                                                      <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                                        {draft.newFiles.length} new file(s) ready
                                                      </span>
                                                    ) : null}
                                                  </div>
                                                </div>

                                                {/* Newly Selected Files Preview (While Auto-saving) */}
                                                {draft.newFiles.length > 0 && (
                                                  <div className="pt-2 border-t border-emerald-100">
                                                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 mb-1.5">
                                                      {draft.saving ? (
                                                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#16367a]" />
                                                      ) : (
                                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                                      )}
                                                      <span>
                                                        {draft.saving
                                                          ? `Uploading & Auto-saving (${draft.newFiles.length})...`
                                                          : `Files Ready to Upload (${draft.newFiles.length}):`}
                                                      </span>
                                                    </div>
                                                    <div className="flex flex-wrap items-start gap-2.5">
                                                      {draft.newFiles.map((file, fIdx) => {
                                                        const previewUrl = URL.createObjectURL(file);
                                                        const type = getMediaType(file.name, file.type);
                                                        const sizeStr = (file.size / 1024 / 1024).toFixed(1) + " MB";
                                                        return (
                                                          <MediaPreviewItem
                                                            key={`${file.name}-${fIdx}`}
                                                            href={previewUrl}
                                                            label={file.name}
                                                            type={type}
                                                            isNew={true}
                                                            sizeStr={sizeStr}
                                                            onRemove={() => handleQuestionFileRemove(q, fIdx)}
                                                            onEnlarge={() =>
                                                              setPreviewMediaModal({
                                                                isOpen: true,
                                                                type,
                                                                url: previewUrl,
                                                                title: file.name,
                                                              })
                                                            }
                                                          />
                                                        );
                                                      })}
                                                    </div>
                                                  </div>
                                                )}

                                                {/* Existing Uploaded Files (Showing Images, Videos, Audio, Files) */}
                                                {existingFiles.length > 0 && (
                                                  <div className="pt-2 border-t border-slate-100">
                                                    <div className="flex items-center justify-between gap-2 mb-2">
                                                      <span className="text-xs font-semibold text-slate-700">
                                                        Uploaded Media ({existingFiles.length}):
                                                      </span>
                                                      {draft.deleteFileIds.length > 0 && (
                                                        <span className="text-[11px] font-medium text-red-600 bg-red-50 border border-red-200 rounded px-2 py-0.5">
                                                          {draft.deleteFileIds.length} marked for deletion
                                                        </span>
                                                      )}
                                                    </div>

                                                    <div className="flex flex-wrap items-start gap-2.5">
                                                      {existingFiles.map((fileObj) => {
                                                        const markedDelete = draft.deleteFileIds.includes(fileObj.id);
                                                        const href = resolveMediaUrl(
                                                          fileObj.url ||
                                                          fileObj.file_path ||
                                                          fileObj.file ||
                                                          fileObj.path
                                                        );
                                                        const label =
                                                          fileObj.original_name ||
                                                          fileObj.name ||
                                                          (href ? href.split("/").pop() : `File #${fileObj.id}`);
                                                        const type = getMediaType(label || href);

                                                        return (
                                                          <MediaPreviewItem
                                                            key={fileObj.id}
                                                            href={href}
                                                            label={label || `File #${fileObj.id}`}
                                                            type={type}
                                                            markedDelete={markedDelete}
                                                            onRemove={() => {
                                                              handleQuestionDeleteExistingFile(q, fileObj.id);
                                                            }}
                                                            onEnlarge={() =>
                                                              setPreviewMediaModal({
                                                                isOpen: true,
                                                                type,
                                                                url: href,
                                                                title: label,
                                                              })
                                                            }
                                                          />
                                                        );
                                                      })}
                                                    </div>
                                                  </div>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })
                                    )}

                                    {/* Compact Before & After Hotel Area Section (shown dynamically when before_after === 1) */}
                                    {(() => {
                                      const matchedArea = hotelAreas.find((a) => Number(a.id) === Number(area.id));
                                      const isBeforeAfterArea =
                                        Number(area.before_after) === 1 ||
                                        Number(matchedArea?.before_after) === 1;

                                      if (!isBeforeAfterArea) return null;

                                      const areaBeforeAfterItems = beforeAfterList.filter(
                                        (item) =>
                                          Number(item.hotel_area_id ?? item.hotel_area?.id ?? (item as any).area?.id) === Number(area.id)
                                      );
                                      const areaDraft = getAreaBaDraft(area.id);

                                      return (
                                        <div
                                          id={`before-after-section-${area.id}`}
                                          className="mt-4 rounded-md border border-purple-200 bg-purple-50/30 p-4 space-y-3 scroll-mt-28 transition-all"
                                        >
                                          <div className="flex items-center justify-between gap-2 border-b border-purple-100 pb-2">
                                            <h4 className="flex items-center gap-1.5 text-xs font-bold text-purple-900">
                                              <Sparkles className="h-3.5 w-3.5 text-purple-600" />
                                              Before &amp; After Images ({areaName})
                                            </h4>
                                            {areaBeforeAfterItems.length > 0 && (
                                              <span className="text-[11px] font-semibold text-purple-700 bg-purple-100/70 px-2 py-0.5 rounded">
                                                {areaBeforeAfterItems.length} {areaBeforeAfterItems.length === 1 ? "Record" : "Records"}
                                              </span>
                                            )}
                                          </div>

                                          {/* Compact Form */}
                                          <div className="space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                              {/* Before Image */}
                                              <div className="space-y-1">
                                                <label className="block text-[11px] font-semibold text-gray-700">
                                                  Before Image {areaDraft.editingRecord ? "(optional to replace)" : "*"}
                                                </label>
                                                <input
                                                  key={`ba-before-${area.id}-${areaDraft.fileResetKey || 0}`}
                                                  type="file"
                                                  accept="image/*"
                                                  onChange={(e) =>
                                                    updateAreaBaDraft(area.id, { beforeFile: e.target.files?.[0] || null })
                                                  }
                                                  className="w-full text-xs text-gray-600 file:mr-2.5 file:rounded file:border file:border-gray-300 file:bg-white file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-gray-700 hover:file:bg-gray-50 cursor-pointer"
                                                />
                                                {areaDraft.editingRecord && !areaDraft.beforeFile && (
                                                  <div className="mt-1 flex items-center gap-2">
                                                    <img
                                                      src={resolveMediaUrl(
                                                        areaDraft.editingRecord.before_image_url ||
                                                          areaDraft.editingRecord.before_file ||
                                                          areaDraft.editingRecord.before_image
                                                      )}
                                                      alt="Current Before"
                                                      className="h-10 w-14 rounded border border-gray-200 object-cover"
                                                    />
                                                    <span className="text-[10px] text-gray-500">Current Before</span>
                                                  </div>
                                                )}
                                              </div>

                                              {/* After Image */}
                                              <div className="space-y-1">
                                                <label className="block text-[11px] font-semibold text-gray-700">
                                                  After Image {areaDraft.editingRecord ? "(optional to replace)" : "*"}
                                                </label>
                                                <input
                                                  key={`ba-after-${area.id}-${areaDraft.fileResetKey || 0}`}
                                                  type="file"
                                                  accept="image/*"
                                                  onChange={(e) =>
                                                    updateAreaBaDraft(area.id, { afterFile: e.target.files?.[0] || null })
                                                  }
                                                  className="w-full text-xs text-gray-600 file:mr-2.5 file:rounded file:border file:border-gray-300 file:bg-white file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-gray-700 hover:file:bg-gray-50 cursor-pointer"
                                                />
                                                {areaDraft.editingRecord && !areaDraft.afterFile && (
                                                  <div className="mt-1 flex items-center gap-2">
                                                    <img
                                                      src={resolveMediaUrl(
                                                        areaDraft.editingRecord.after_image_url ||
                                                          areaDraft.editingRecord.after_file ||
                                                          areaDraft.editingRecord.after_image
                                                      )}
                                                      alt="Current After"
                                                      className="h-10 w-14 rounded border border-gray-200 object-cover"
                                                    />
                                                    <span className="text-[10px] text-gray-500">Current After</span>
                                                  </div>
                                                )}
                                              </div>
                                            </div>

                                            {/* Comment */}
                                            <div className="space-y-1">
                                              <label className="block text-[11px] font-semibold text-gray-700">
                                                Comment (optional)
                                              </label>
                                              <textarea
                                                rows={3}
                                                value={areaDraft.comment || ""}
                                                onChange={(e) =>
                                                  updateAreaBaDraft(area.id, { comment: e.target.value })
                                                }
                                                placeholder="Write a comment..."
                                                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-gray-700 focus:border-[#16367a] focus:outline-none resize-y"
                                              />
                                            </div>

                                            {/* Actions */}
                                            <div className="flex items-center gap-2 pt-0.5">
                                              <button
                                                type="button"
                                                onClick={() => handleSaveAreaBeforeAfter(area.id)}
                                                disabled={areaDraft.submitting}
                                                className="inline-flex items-center gap-1.5 rounded-md bg-[#16367a] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#122b60] disabled:opacity-60 transition cursor-pointer"
                                              >
                                                {areaDraft.submitting && <Loader2 className="h-3 w-3 animate-spin" />}
                                                {areaDraft.editingRecord ? "Update Before & After" : "Add Before & After"}
                                              </button>

                                              {areaDraft.editingRecord && (
                                                <button
                                                  type="button"
                                                  onClick={() => cancelEditAreaBeforeAfter(area.id)}
                                                  className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                                                >
                                                  Cancel Edit
                                                </button>
                                              )}
                                            </div>
                                          </div>

                                          {/* Existing Before/After Images for this Area */}
                                          {areaBeforeAfterItems.length > 0 && (
                                            <div className="pt-2 border-t border-purple-100 space-y-2">
                                              <div className="text-[11px] font-semibold text-gray-700">
                                                Saved Before/After Images ({areaBeforeAfterItems.length}):
                                              </div>
                                              <div className="flex flex-wrap items-start gap-2.5">
                                                {areaBeforeAfterItems.map((item, idx) => {
                                                  const beforeRaw = item.before_image_url || item.before_file || item.before_image;
                                                  const afterRaw = item.after_image_url || item.after_file || item.after_image;
                                                  const beforeSrc = resolveMediaUrl(beforeRaw);
                                                  const afterSrc = resolveMediaUrl(afterRaw);

                                                  return (
                                                    <div
                                                      key={item.id}
                                                      className="rounded-md border border-gray-200 bg-white p-2 shadow-2xs w-[240px] max-w-full h-[152px] flex flex-col justify-between shrink-0"
                                                    >
                                                      <div className="flex items-center justify-between gap-1 border-b border-gray-100 pb-1">
                                                        <span className="text-[10px] font-bold text-gray-700">
                                                          Record:{idx + 1}
                                                        </span>
                                                        <div className="flex items-center gap-1 shrink-0">
                                                          <button
                                                            type="button"
                                                            onClick={() => startEditAreaBeforeAfter(area.id, item)}
                                                            className="inline-flex items-center gap-0.5 rounded bg-gray-100 px-1.5 py-0.5 text-[9px] font-medium text-gray-600 hover:bg-gray-200 transition cursor-pointer"
                                                            title="Edit"
                                                          >
                                                            <Pencil className="h-2.5 w-2.5" />
                                                            Edit
                                                          </button>
                                                          <button
                                                            type="button"
                                                            onClick={() => setDeleteBeforeAfterTarget(item)}
                                                            className="inline-flex items-center gap-0.5 rounded bg-red-50 text-red-600 px-1.5 py-0.5 text-[9px] font-medium hover:bg-red-100 transition cursor-pointer"
                                                            title="Delete"
                                                          >
                                                            <X className="h-2.5 w-2.5" />
                                                            Delete
                                                          </button>
                                                        </div>
                                                      </div>

                                                      {/* Compact Images Side by Side */}
                                                      <div className="grid grid-cols-2 gap-1.5 text-center my-auto">
                                                        <div className="space-y-0.5">
                                                          <span className="block text-[9px] font-bold text-gray-500 uppercase">Before</span>
                                                          {beforeSrc ? (
                                                            <img
                                                              src={beforeSrc}
                                                              alt="Before"
                                                              onClick={() =>
                                                                setPreviewMediaModal({
                                                                  isOpen: true,
                                                                  type: "image",
                                                                  url: beforeSrc,
                                                                  title: `Before - ${areaName}`,
                                                                })
                                                              }
                                                              className="h-16 w-full rounded border border-gray-200 object-cover cursor-pointer hover:opacity-90"
                                                            />
                                                          ) : (
                                                            <div className="h-16 w-full rounded border border-gray-200 bg-gray-50 flex items-center justify-center text-[9px] text-gray-400">
                                                              No image
                                                            </div>
                                                          )}
                                                        </div>

                                                        <div className="space-y-0.5">
                                                          <span className="block text-[9px] font-bold text-gray-500 uppercase">After</span>
                                                          {afterSrc ? (
                                                            <img
                                                              src={afterSrc}
                                                              alt="After"
                                                              onClick={() =>
                                                                setPreviewMediaModal({
                                                                  isOpen: true,
                                                                  type: "image",
                                                                  url: afterSrc,
                                                                  title: `After - ${areaName}`,
                                                                })
                                                              }
                                                              className="h-16 w-full rounded border border-gray-200 object-cover cursor-pointer hover:opacity-90"
                                                            />
                                                          ) : (
                                                            <div className="h-16 w-full rounded border border-gray-200 bg-gray-50 flex items-center justify-center text-[9px] text-gray-400">
                                                              No image
                                                            </div>
                                                          )}
                                                        </div>
                                                      </div>

                                                      {/* Comment at bottom side of images - one line with ellipsis */}
                                                      <div className="pt-1 border-t border-gray-100">
                                                        <p
                                                          className="text-[10px] text-gray-700 bg-gray-50 rounded px-1.5 py-1 border border-gray-100 truncate"
                                                          title={item.comment || "No comment"}
                                                        >
                                                          <span className="font-semibold text-gray-800">Comment: </span>
                                                          <span>{item.comment || "-"}</span>
                                                        </p>
                                                      </div>
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })()}

                                    {/* Summary, Outstanding Service & Other Critical Observations */}
                                    {(() => {
                                      const sumKey = `${dept.id}::${area.id}`;
                                      const sumDraft = areaSummaryDrafts[sumKey] || {
                                        associate: "",
                                        date: "",
                                        time: "",
                                        summary: "",
                                        outstandingService: "",
                                        otherCriticalObservations: "",
                                        summaryFiles: [],
                                        outstandingServiceFiles: [],
                                        otherCriticalObservationsFiles: [],
                                      };
                                      const associateVal = typeof sumDraft.associate === "string" ? sumDraft.associate : "";
                                      const dateVal = typeof sumDraft.date === "string" ? sumDraft.date : "";
                                      const timeVal = typeof sumDraft.time === "string" ? sumDraft.time : "";
                                      const summaryVal = typeof sumDraft.summary === "string" ? sumDraft.summary : "";
                                      const outstandingVal = typeof sumDraft.outstandingService === "string" ? sumDraft.outstandingService : "";
                                      const criticalVal = typeof sumDraft.otherCriticalObservations === "string" ? sumDraft.otherCriticalObservations : "";
                                      const summaryFilesList = Array.isArray(sumDraft.summaryFiles) ? sumDraft.summaryFiles : [];
                                      const outstandingFilesList = Array.isArray(sumDraft.outstandingServiceFiles) ? sumDraft.outstandingServiceFiles : [];
                                      const criticalFilesList = Array.isArray(sumDraft.otherCriticalObservationsFiles) ? sumDraft.otherCriticalObservationsFiles : [];
                                      const existingSummaryFiles = Array.isArray(sumDraft.existingSummaryFiles) ? sumDraft.existingSummaryFiles : [];
                                      const existingOutstandingFiles = Array.isArray(sumDraft.existingOutstandingFiles) ? sumDraft.existingOutstandingFiles : [];
                                      const existingCriticalFiles = Array.isArray(sumDraft.existingCriticalFiles) ? sumDraft.existingCriticalFiles : [];
                                      const summaryLen = summaryVal.length;
                                      const outstandingLen = outstandingVal.length;
                                      const criticalLen = criticalVal.length;

                                      const updateSumDraft = (partial: Partial<AreaSummaryDraft>) => {
                                        setAreaSummaryDrafts((prev) => ({
                                          ...prev,
                                          [sumKey]: {
                                            ...sumDraft,
                                            associate: associateVal,
                                            date: dateVal,
                                            time: timeVal,
                                            summary: summaryVal,
                                            outstandingService: outstandingVal,
                                            otherCriticalObservations: criticalVal,
                                            summaryFiles: summaryFilesList,
                                            outstandingServiceFiles: outstandingFilesList,
                                            otherCriticalObservationsFiles: criticalFilesList,
                                            existingSummaryFiles,
                                            existingOutstandingFiles,
                                            existingCriticalFiles,
                                            ...partial,
                                            saved: false,
                                          },
                                        }));
                                      };

                                      return (
                                        <div
                                          id={`area-summary-section-${area.id}`}
                                          className="mt-4 space-y-4 scroll-mt-28 transition-all"
                                        >
                                          {/* Name Of Associate, Date & Time Row */}
                                          <div className="rounded-md border border-gray-200 bg-white p-3.5 shadow-xs">
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                              <div>
                                                <label className="block text-xs font-semibold text-gray-700 mb-1">
                                                  Name Of Associate <span className="text-red-500">*</span>
                                                </label>
                                                <div className="relative">
                                                  <input
                                                    type="text"
                                                    value={associateVal}
                                                    onChange={(e) => updateSumDraft({ associate: e.target.value })}
                                                    placeholder="Enter Name of Associate"
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:border-[#16367a] focus:ring-1 focus:ring-[#16367a] focus:outline-none"
                                                  />
                                                  {associateVal && (
                                                    <button
                                                      type="button"
                                                      onClick={() => updateSumDraft({ associate: "" })}
                                                      className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                                      title="Clear"
                                                    >
                                                      <X className="h-3 w-3" />
                                                    </button>
                                                  )}
                                                </div>
                                              </div>
                                              <div>
                                                <div className="flex items-center justify-between mb-1">
                                                  <label className="block text-xs font-semibold text-gray-700">
                                                    Date <span className="text-red-500">*</span>
                                                  </label>
                                                  {dateVal && (
                                                    <button
                                                      type="button"
                                                      onClick={() => updateSumDraft({ date: "" })}
                                                      className="text-[10px] text-gray-400 hover:text-red-600 transition"
                                                      title="Clear date"
                                                    >
                                                      Clear
                                                    </button>
                                                  )}
                                                </div>
                                                <input
                                                  type="date"
                                                  value={dateVal}
                                                  onChange={(e) => updateSumDraft({ date: e.target.value })}
                                                  onClick={(e) => {
                                                    try {
                                                      (e.target as HTMLInputElement).showPicker?.();
                                                    } catch {
                                                      // ignore
                                                    }
                                                  }}
                                                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-800 focus:border-[#16367a] focus:ring-1 focus:ring-[#16367a] focus:outline-none cursor-pointer"
                                                />
                                              </div>
                                              <div>
                                                <div className="flex items-center justify-between mb-1">
                                                  <label className="block text-xs font-semibold text-gray-700">
                                                    Time <span className="text-red-500">*</span>
                                                  </label>
                                                  {timeVal && (
                                                    <button
                                                      type="button"
                                                      onClick={() => updateSumDraft({ time: "" })}
                                                      className="text-[10px] text-gray-400 hover:text-red-600 transition"
                                                      title="Clear time"
                                                    >
                                                      Clear
                                                    </button>
                                                  )}
                                                </div>
                                                <input
                                                  type="time"
                                                  value={to24HourTime(timeVal)}
                                                  onChange={(e) => {
                                                    const val = e.target.value;
                                                    updateSumDraft({ time: val ? to12HourTime(val) : "" });
                                                  }}
                                                  onClick={(e) => {
                                                    try {
                                                      (e.target as HTMLInputElement).showPicker?.();
                                                    } catch {
                                                      // ignore
                                                    }
                                                  }}
                                                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-800 focus:border-[#16367a] focus:ring-1 focus:ring-[#16367a] focus:outline-none cursor-pointer"
                                                />
                                              </div>
                                            </div>
                                          </div>

                                          {/* Summary */}
                                          <div className="rounded-md border border-blue-200 bg-blue-50/40 p-4 space-y-2">
                                            <h4 className="flex items-center gap-2 text-xs font-bold text-blue-800">
                                              <FileText className="h-3.5 w-3.5" />
                                              Summary
                                            </h4>
                                            <textarea
                                              value={summaryVal}
                                              onChange={(e) => updateSumDraft({ summary: e.target.value })}
                                              placeholder="Write your summary here..."
                                              rows={3}
                                              className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none resize-y"
                                            />
                                            <div className="flex items-center justify-between gap-3">
                                              <span className={`text-[10px] ${summaryLen > 0 ? "text-green-600" : "text-gray-400"}`}>
                                                Characters: {summaryLen} / 100
                                              </span>
                                              <div className="flex items-center gap-2">
                                                <span className="text-[10px] text-gray-500">Choose Files</span>
                                                <input
                                                  key={summaryFileResetKeys[`${sumKey}-summary`] || 0}
                                                  type="file"
                                                  multiple
                                                  accept="image/*,video/*,audio/*"
                                                  onChange={(e) => {
                                                    const files = Array.from(e.target.files || []);
                                                    if (files.length > 0) {
                                                      handleAreaSummaryFilesChange(Number(dept.id), Number(area.id), "summaryFiles", files);
                                                    }
                                                  }}
                                                  className="text-[11px] text-gray-600 file:mr-1 file:rounded file:border file:border-gray-300 file:bg-gray-50 file:px-2 file:py-0.5 file:text-[10px] file:font-medium file:text-gray-700 cursor-pointer"
                                                />
                                                {summaryFilesList.length > 0 && (
                                                  <span className="text-[10px] text-blue-700 font-medium">
                                                    {summaryFilesList.length} file(s) ready
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                            {/* Existing Uploaded Summary Files */}
                                            {existingSummaryFiles.length > 0 && (
                                              <div className="pt-2 border-t border-blue-100">
                                                <span className="text-[10px] text-gray-500 font-medium block mb-1.5">Uploaded Media &amp; Files:</span>
                                                <div className="flex flex-wrap items-start gap-2.5">
                                                  {existingSummaryFiles.map((fileObj) => {
                                                    const href = resolveMediaUrl(fileObj.url || fileObj.file_path || fileObj.file || fileObj.path);
                                                    const label = href ? href.split("/").pop() : `File #${fileObj.id}`;
                                                    const type = getMediaType(label || href);
                                                    return (
                                                      <MediaPreviewItem
                                                        key={fileObj.id}
                                                        href={href}
                                                        label={label || `File #${fileObj.id}`}
                                                        type={type}
                                                        onRemove={() => handleDeleteSummaryFile(fileObj.id, Number(dept.id), Number(area.id), "summary")}
                                                        onEnlarge={() => setPreviewMediaModal({ isOpen: true, type, url: href, title: label })}
                                                      />
                                                    );
                                                  })}
                                                </div>
                                              </div>
                                            )}
                                          </div>

                                          {/* Outstanding Service */}
                                          <div className="rounded-md border border-amber-200 bg-amber-50/40 p-4 space-y-2">
                                            <h4 className="flex items-center gap-2 text-xs font-bold text-amber-800">
                                              ✨ Outstanding Service
                                            </h4>
                                            <textarea
                                              value={outstandingVal}
                                              onChange={(e) => updateSumDraft({ outstandingService: e.target.value })}
                                              placeholder="Describe outstanding service instances..."
                                              rows={3}
                                              className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none resize-y"
                                            />
                                            <div className="flex items-center justify-between gap-3">
                                              <span className={`text-[10px] ${outstandingLen > 0 ? "text-green-600" : "text-gray-400"}`}>
                                                Characters: {outstandingLen} / 100
                                              </span>
                                              <div className="flex items-center gap-2">
                                                <span className="text-[10px] text-gray-500">Choose Files</span>
                                                <input
                                                  key={summaryFileResetKeys[`${sumKey}-outstanding`] || 0}
                                                  type="file"
                                                  multiple
                                                  accept="image/*,video/*,audio/*"
                                                  onChange={(e) => {
                                                    const files = Array.from(e.target.files || []);
                                                    if (files.length > 0) {
                                                      handleAreaSummaryFilesChange(Number(dept.id), Number(area.id), "outstandingServiceFiles", files);
                                                    }
                                                  }}
                                                  className="text-[11px] text-gray-600 file:mr-1 file:rounded file:border file:border-gray-300 file:bg-gray-50 file:px-2 file:py-0.5 file:text-[10px] file:font-medium file:text-gray-700 cursor-pointer"
                                                />
                                                {outstandingFilesList.length > 0 && (
                                                  <span className="text-[10px] text-amber-700 font-medium">
                                                    {outstandingFilesList.length} file(s) ready
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                            {/* Existing Uploaded Outstanding Service Files */}
                                            {existingOutstandingFiles.length > 0 && (
                                              <div className="pt-2 border-t border-amber-100">
                                                <span className="text-[10px] text-gray-500 font-medium block mb-1.5">Uploaded Media &amp; Files:</span>
                                                <div className="flex flex-wrap items-start gap-2.5">
                                                  {existingOutstandingFiles.map((fileObj) => {
                                                    const href = resolveMediaUrl(fileObj.url || fileObj.file_path || fileObj.file || fileObj.path);
                                                    const label = href ? href.split("/").pop() : `File #${fileObj.id}`;
                                                    const type = getMediaType(label || href);
                                                    return (
                                                      <MediaPreviewItem
                                                        key={fileObj.id}
                                                        href={href}
                                                        label={label || `File #${fileObj.id}`}
                                                        type={type}
                                                        onRemove={() => handleDeleteSummaryFile(fileObj.id, Number(dept.id), Number(area.id), "outstanding")}
                                                        onEnlarge={() => setPreviewMediaModal({ isOpen: true, type, url: href, title: label })}
                                                      />
                                                    );
                                                  })}
                                                </div>
                                              </div>
                                            )}
                                          </div>

                                          {/* Other Critical Observations */}
                                          <div className="rounded-md border border-red-200 bg-red-50/40 p-4 space-y-2">
                                            <h4 className="flex items-center gap-2 text-xs font-bold text-red-800">
                                              <ShieldAlert className="h-3.5 w-3.5" />
                                              Other Critical Observations
                                            </h4>
                                            <textarea
                                              value={criticalVal}
                                              onChange={(e) => updateSumDraft({ otherCriticalObservations: e.target.value })}
                                              placeholder="Mention other important issues or observations..."
                                              rows={3}
                                              className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none resize-y"
                                            />
                                            <div className="flex items-center justify-between gap-3">
                                              <span className={`text-[10px] ${criticalLen > 0 ? "text-green-600" : "text-gray-400"}`}>
                                                Characters: {criticalLen} / 100
                                              </span>
                                              <div className="flex items-center gap-2">
                                                <span className="text-[10px] text-gray-500">Choose Files</span>
                                                <input
                                                  key={summaryFileResetKeys[`${sumKey}-critical`] || 0}
                                                  type="file"
                                                  multiple
                                                  accept="image/*,video/*,audio/*"
                                                  onChange={(e) => {
                                                    const files = Array.from(e.target.files || []);
                                                    if (files.length > 0) {
                                                      handleAreaSummaryFilesChange(Number(dept.id), Number(area.id), "otherCriticalObservationsFiles", files);
                                                    }
                                                  }}
                                                  className="text-[11px] text-gray-600 file:mr-1 file:rounded file:border file:border-gray-300 file:bg-gray-50 file:px-2 file:py-0.5 file:text-[10px] file:font-medium file:text-gray-700 cursor-pointer"
                                                />
                                                {criticalFilesList.length > 0 && (
                                                  <span className="text-[10px] text-red-700 font-medium">
                                                    {criticalFilesList.length} file(s) ready
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                            {/* Existing Uploaded Critical Observations Files */}
                                            {existingCriticalFiles.length > 0 && (
                                              <div className="pt-2 border-t border-red-100">
                                                <span className="text-[10px] text-gray-500 font-medium block mb-1.5">Uploaded Media &amp; Files:</span>
                                                <div className="flex flex-wrap items-start gap-2.5">
                                                  {existingCriticalFiles.map((fileObj) => {
                                                    const href = resolveMediaUrl(fileObj.url || fileObj.file_path || fileObj.file || fileObj.path);
                                                    const label = href ? href.split("/").pop() : `File #${fileObj.id}`;
                                                    const type = getMediaType(label || href);
                                                    return (
                                                      <MediaPreviewItem
                                                        key={fileObj.id}
                                                        href={href}
                                                        label={label || `File #${fileObj.id}`}
                                                        type={type}
                                                        onRemove={() => handleDeleteSummaryFile(fileObj.id, Number(dept.id), Number(area.id), "critical")}
                                                        onEnlarge={() => setPreviewMediaModal({ isOpen: true, type, url: href, title: label })}
                                                      />
                                                    );
                                                  })}
                                                </div>
                                              </div>
                                            )}
                                          </div>

                                          {/* Save Summary Button */}
                                          {sumDraft.error && (
                                            <p className="text-xs font-medium text-red-600">{sumDraft.error}</p>
                                          )}
                                          <div className="flex items-center justify-end gap-3">
                                            {sumDraft.saved && (
                                              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                                                <CheckCircle2 className="h-3.5 w-3.5" /> Saved
                                              </span>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => handleSaveAreaSummary(Number(dept.id), Number(area.id))}
                                              disabled={sumDraft.saving}
                                              className="inline-flex items-center gap-1.5 rounded-md bg-[#16367a] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#122b60] disabled:opacity-60 transition"
                                            >
                                              {sumDraft.saving && <Loader2 className="h-3 w-3 animate-spin" />}
                                              Save Summary
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })()}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Executive Summary */}
      {activeTab === "executive_summary" && (
        <div className="rounded-lg bg-white p-5 shadow-sm border border-gray-100 space-y-5">
          {execLoading ? (
            <div className="flex items-center justify-center py-10 text-xs text-gray-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#16367a]" />
              Loading report summary...
            </div>
          ) : (
            <>
              {[
                {
                  label: "Overall Performance",
                  value: overallPerformance,
                  onChange: setOverallPerformance,
                },
                { label: "Strength", value: strength, onChange: setStrength },
                {
                  label: "Areas for Improvement",
                  value: areasForImprovement,
                  onChange: setAreasForImprovement,
                },
                { label: "Conclusion", value: conclusion, onChange: setConclusion },
                {
                  label: "Critical Issue (Optional)",
                  value: criticalIssue,
                  onChange: setCriticalIssue,
                },
              ].map((field) => (
                <div
                  key={field.label}
                  className="space-y-1.5 border-b border-gray-100 pb-4 last:border-b-0 last:pb-0"
                >
                  <label className="block text-xs font-semibold text-gray-800">
                    {field.label}
                  </label>
                  <textarea
                    rows={2}
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    placeholder="Post a comment..."
                    className="w-full rounded-md border border-gray-200 bg-gray-100/80 px-3 py-2.5 text-xs text-gray-800 placeholder:text-gray-400 focus:border-[#16367a] focus:bg-white focus:outline-none"
                  />
                  <div className="text-right text-[11px] text-gray-500">
                    Characters: {field.value.length} / 100
                  </div>
                </div>
              ))}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleSaveExecutiveSummary}
                  disabled={savingExecutive}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#16367a] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#122b60] disabled:opacity-60 transition cursor-pointer"
                >
                  {savingExecutive && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Executive Summary
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("scenarios")}
                  className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer shadow-2xs"
                >
                  Next: Add Audit Scenarios →
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: Add Audit Scenarios (Matching Screenshot 4) */}
      {activeTab === "scenarios" && (
        <div className="rounded-lg bg-white shadow-sm border border-gray-100 overflow-hidden">
          <div className="border-b border-gray-100 px-5 py-4 space-y-3">
            <h2 className="text-sm font-medium text-gray-800">Scenario</h2>

            {scenariosLoading ? (
              <div className="flex items-center py-4 text-xs text-gray-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#16367a]" />
                Loading scenarios...
              </div>
            ) : scenariosList.length === 0 ? (
              <p className="text-xs text-gray-600">No scenarios found.</p>
            ) : (
              <div className="space-y-2.5">
                {scenariosList.map((sc, idx) => (
                  <div
                    key={sc.id}
                    className="rounded-md border border-gray-200 bg-gray-50/50 p-3 text-xs space-y-2"
                  >
                    {editingScenarioId === sc.id ? (
                      <div className="space-y-3">
                        <ScenarioRichEditor
                          value={editingScenarioText}
                          onChange={setEditingScenarioText}
                          placeholder="Edit audit scenario..."
                          minHeight="120px"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveEditedScenario(sc.id)}
                            className="rounded bg-[#16367a] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#122b60] transition cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingScenarioId(null);
                              setEditingScenarioText("");
                            }}
                            className="rounded border border-gray-300 bg-white px-3.5 py-1.5 text-xs text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-gray-800 flex-1 min-w-0">
                          <div className="font-semibold text-gray-800 text-xs mb-1.5">Scenario {idx + 1}:</div>
                          <div
                            className="prose prose-sm max-w-none text-xs text-gray-800 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:font-bold [&_em]:italic [&_hr]:my-2 [&_hr]:border-gray-300 [&_hr]:border-dashed [&_blockquote]:border-l-2 [&_blockquote]:border-gray-300 [&_blockquote]:pl-2 [&_blockquote]:italic [&_h1]:text-sm [&_h1]:font-bold [&_h2]:text-xs [&_h2]:font-bold [&_mark]:px-0.5 [&_mark]:rounded-xs"
                            dangerouslySetInnerHTML={{ __html: formatScenarioHtml(sc.scenario) }}
                          />
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingScenarioId(sc.id);
                              setEditingScenarioText(formatScenarioHtml(sc.scenario || ""));
                            }}
                            className="rounded border border-gray-200 bg-white px-2 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteScenario(sc.id)}
                            className="rounded bg-[#b91c1c] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#991b1b] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Scenario Editor Cards */}
          <div className="p-5 space-y-4">
            {scenarioDrafts.map((text, index) => (
              <div
                key={index}
                className="rounded-md border border-gray-200 bg-white overflow-hidden shadow-2xs"
              >
                <div className="flex items-center justify-between border-b border-gray-100 px-3.5 py-2.5 bg-gray-50/40">
                  <span className="text-xs font-semibold text-gray-700">
                    Scenario {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setScenarioDrafts((prev) =>
                        prev.length > 1 ? prev.filter((_, i) => i !== index) : [""]
                      )
                    }
                    className="rounded bg-[#b91c1c] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#991b1b] transition cursor-pointer"
                  >
                    Remove
                  </button>
                </div>

                <div className="p-3">
                  <ScenarioRichEditor
                    value={text}
                    onChange={(newVal) =>
                      setScenarioDrafts((prev) =>
                        prev.map((v, i) => (i === index ? newVal : v))
                      )
                    }
                    placeholder="Describe the audit scenario..."
                    minHeight="140px"
                  />
                </div>
              </div>
            ))}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setScenarioDrafts((prev) => [...prev, ""])}
                className="rounded-md bg-gray-200 px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-300 transition"
              >
                + Add Scenario
              </button>
              <button
                type="button"
                onClick={handleSubmitAllScenarios}
                disabled={scenariosSubmitting}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#16367a] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#122b60] disabled:opacity-60 transition"
              >
                {scenariosSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Submit All Scenarios
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("expenses")}
                className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition shadow-2xs"
              >
                Next: Add Auditor Expenses →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Hotel Star Employee (Matching Screenshots 5 & 6) */}
      {activeTab === "star_employee" && (
        <div className="rounded-lg bg-white p-5 shadow-sm border border-gray-100 space-y-4">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={openAddStarModal}
              className="rounded-md bg-[#16367a] px-4 py-2 text-xs font-medium text-white hover:bg-[#122b60] transition shadow-2xs"
            >
              Add New Employee
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-[11px] font-semibold uppercase tracking-wider text-gray-700">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                {starLoading ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-500">
                      <Loader2 className="inline mr-2 h-4 w-4 animate-spin text-[#16367a]" />
                      Loading star employees...
                    </td>
                  </tr>
                ) : starEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-gray-400">
                      No star employees recorded yet.
                    </td>
                  </tr>
                ) : (
                  starEmployees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-gray-50/50">
                      <td className="py-3 px-4 font-medium text-gray-900">{emp.name}</td>
                      <td className="py-3 px-4">{emp.reason}</td>
                      <td className="py-3 px-4">{emp.department || "-"}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditStarModal(emp)}
                            className="rounded bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-200 transition"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStarEmployee(emp.id)}
                            className="rounded bg-[#b91c1c] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#991b1b] transition"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Add / Edit Star Employee Modal */}
          {starModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
              <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-900">
                    {editingStarEmployee ? "Edit Star Employee" : "Add Star Employee"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStarModalOpen(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleSubmitStarEmployee} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1 text-center">
                      <label className="block text-xs font-medium text-gray-700">Name</label>
                      <input
                        type="text"
                        required
                        value={starName}
                        onChange={(e) => setStarName(e.target.value)}
                        placeholder="Name"
                        className="w-full rounded-md border border-gray-200 px-3 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1 text-center">
                      <label className="block text-xs font-medium text-gray-700">Department</label>
                      <input
                        type="text"
                        value={starDepartment}
                        onChange={(e) => setStarDepartment(e.target.value)}
                        placeholder="Department"
                        className="w-full rounded-md border border-gray-200 px-3 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1 text-center">
                    <label className="block text-xs font-medium text-gray-700">Reason</label>
                    <textarea
                      rows={3}
                      required
                      value={starReason}
                      onChange={(e) => setStarReason(e.target.value)}
                      placeholder="Post a comment..."
                      className="w-full rounded-md border border-gray-200 bg-gray-100/80 px-3 py-2 text-xs text-gray-800 placeholder:text-gray-400 focus:border-[#16367a] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setStarModalOpen(false)}
                      className="rounded-md border border-gray-200 bg-white px-4 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={starSubmitting}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#16367a] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#122b60] disabled:opacity-60"
                    >
                      {starSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      {editingStarEmployee ? "Update" : "Add"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: Add Auditor Expenses (Matching Screenshot 7) */}
      {activeTab === "expenses" && (
        <div className="rounded-lg bg-white p-5 shadow-sm border border-gray-100 space-y-4">
          <div className="border-b border-gray-100 pb-3 text-xs font-medium text-gray-700">
            Please attach the required invoices / bills corresponding to each listed expense for
            validation purposes.
          </div>

          {expensesLoading ? (
            <div className="flex items-center justify-center py-8 text-xs text-gray-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#16367a]" />
              Loading auditor expenses...
            </div>
          ) : (
            <div className="space-y-3">
              {expenseRows.map((row) => (
                <div
                  key={row.localId}
                  className="rounded-md border border-gray-200 p-3 space-y-2 bg-white"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      value={row.comments}
                      onChange={(e) =>
                        setExpenseRows((prev) =>
                          prev.map((r) =>
                            r.localId === row.localId ? { ...r, comments: e.target.value } : r
                          )
                        )
                      }
                      placeholder="Comments"
                      className="min-w-[160px] flex-1 rounded border border-gray-200 px-3 py-1.5 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none"
                    />

                    <div className="flex items-center rounded border border-gray-200 overflow-hidden min-w-[140px]">
                      <span className="bg-gray-100 px-2.5 py-1.5 text-xs text-gray-600 border-r border-gray-200">
                        $
                      </span>
                      <input
                        type="number"
                        min="0"
                        value={row.total_amount}
                        onChange={(e) =>
                          setExpenseRows((prev) =>
                            prev.map((r) =>
                              r.localId === row.localId
                                ? { ...r, total_amount: e.target.value }
                                : r
                            )
                          )
                        }
                        placeholder="Price"
                        className="w-28 px-2.5 py-1.5 text-xs text-gray-800 focus:outline-none"
                      />
                    </div>

                    <input
                      type="file"
                      multiple={Boolean(row.id)}
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        setExpenseRows((prev) =>
                          prev.map((r) =>
                            r.localId === row.localId ? { ...r, newFiles: files } : r
                          )
                        );
                      }}
                      className="text-xs text-gray-600 file:mr-2 file:rounded file:border file:border-gray-300 file:bg-gray-50 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-gray-700 hover:file:bg-gray-100"
                    />

                    {row.id && (
                      <button
                        type="button"
                        onClick={() => handleQuickPatchPayment(row)}
                        disabled={expensesSubmitting}
                        className="rounded border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 transition disabled:opacity-50"
                      >
                        {savingRowId === row.id ? "Saving..." : "Save Row"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRemoveExpenseRow(row)}
                      className="rounded bg-[#b91c1c] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#991b1b] transition"
                    >
                      Remove
                    </button>
                  </div>

                  {/* Uploaded Images & Attachments Gallery */}
                  {(row.existingFiles.length > 0 || row.newFiles.length > 0) && (
                    <div className="pt-2 border-t border-gray-100 space-y-2">
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-gray-700">
                        <span>Invoice Images &amp; Attachments:</span>
                        <span className="text-[10px] text-gray-400 font-normal">
                          (Click any image to view in full screen)
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {/* Existing Uploaded Files from API */}
                        {row.existingFiles.map((f, fIdx) => {
                          const mediaType = getMediaType(f.url || f.name);
                          const isImg = mediaType === "image";

                          return (
                            <div
                              key={`${row.localId}-file-${fIdx}`}
                              className="group relative flex flex-col items-center rounded-lg border border-slate-200 bg-white p-1.5 shadow-2xs hover:border-[#16367a]/40 transition"
                            >
                              {isImg ? (
                                <div
                                  className="relative h-16 w-16 sm:h-20 sm:w-20 overflow-hidden rounded-md bg-slate-50 border border-slate-100 cursor-pointer"
                                  onClick={() =>
                                    setPreviewMediaModal({
                                      isOpen: true,
                                      type: "image",
                                      url: f.url,
                                      title: f.name || "Expense Invoice",
                                    })
                                  }
                                >
                                  <img
                                    src={f.url}
                                    alt={f.name}
                                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                    onError={(e) => handleMediaFallbackError(e, f.url)}
                                  />
                                  <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                    <Maximize2 className="h-4 w-4 text-white drop-shadow" />
                                  </div>
                                </div>
                              ) : (
                                <a
                                  href={f.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex h-16 w-16 sm:h-20 sm:w-20 flex-col items-center justify-center rounded-md bg-slate-50 border border-slate-200 p-1 text-center hover:bg-slate-100 transition cursor-pointer"
                                  title="Open Document"
                                >
                                  <FileText className="h-6 w-6 text-[#16367a] mb-1" />
                                  <span className="text-[9px] text-gray-500 font-medium truncate max-w-full">
                                    Document
                                  </span>
                                </a>
                              )}
                              <span
                                className="mt-1 text-[10px] text-gray-600 font-medium truncate max-w-[70px] sm:max-w-[85px] text-center"
                                title={f.name}
                              >
                                {f.name}
                              </span>
                            </div>
                          );
                        })}

                        {/* Newly Selected Local Files */}
                        {row.newFiles.map((file, fIdx) => {
                          const isImg = file.type.startsWith("image/") || getMediaType(file.name) === "image";
                          const localUrl = isImg ? URL.createObjectURL(file) : "";

                          return (
                            <div
                              key={`${row.localId}-new-${fIdx}`}
                              className="group relative flex flex-col items-center rounded-lg border border-emerald-300 bg-emerald-50/20 p-1.5 shadow-2xs"
                            >
                              {isImg ? (
                                <div
                                  className="relative h-16 w-16 sm:h-20 sm:w-20 overflow-hidden rounded-md bg-white border border-emerald-200 cursor-pointer"
                                  onClick={() =>
                                    setPreviewMediaModal({
                                      isOpen: true,
                                      type: "image",
                                      url: localUrl,
                                      title: file.name,
                                    })
                                  }
                                >
                                  <img
                                    src={localUrl}
                                    alt={file.name}
                                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                  />
                                  <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                    <Maximize2 className="h-4 w-4 text-white drop-shadow" />
                                  </div>
                                  <span className="absolute bottom-0.5 right-0.5 rounded bg-emerald-600 px-1 py-0.2 text-[8px] font-bold text-white shadow">
                                    New
                                  </span>
                                </div>
                              ) : (
                                <div className="flex h-16 w-16 sm:h-20 sm:w-20 flex-col items-center justify-center rounded-md bg-white border border-emerald-200 p-1 text-center">
                                  <FileText className="h-6 w-6 text-emerald-600 mb-1" />
                                  <span className="text-[9px] text-emerald-700 font-semibold truncate max-w-full">
                                    New File
                                  </span>
                                </div>
                              )}
                              <span
                                className="mt-1 text-[10px] text-gray-600 font-medium truncate max-w-[70px] sm:max-w-[85px] text-center"
                                title={file.name}
                              >
                                {file.name}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpenseRows((prev) =>
                                    prev.map((r) =>
                                      r.localId === row.localId
                                        ? { ...r, newFiles: r.newFiles.filter((_, i) => i !== fIdx) }
                                        : r
                                    )
                                  )
                                }
                                className="absolute -top-1.5 -right-1.5 rounded-full bg-red-500 p-0.5 text-white hover:bg-red-600 transition shadow-xs cursor-pointer"
                                title="Remove File"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ))}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setExpenseRows((prev) => [
                      ...prev,
                      {
                        localId: `new-${Date.now()}-${prev.length}`,
                        comments: "",
                        total_amount: "",
                        newFiles: [],
                        existingFiles: [],
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-md bg-[#16367a] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#122b60] transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add More
                </button>

                <button
                  type="button"
                  onClick={handleSubmitExpenses}
                  disabled={expensesSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0d9488] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#0f766e] disabled:opacity-60 transition"
                >
                  {expensesSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Submit
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Media Lightbox Full-screen Modal */}
      {previewMediaModal && previewMediaModal.isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm p-2 sm:p-4 select-none animate-in fade-in duration-150"
          onClick={() => setPreviewMediaModal(null)}
        >
          {/* Top-Right Screen Close Button */}
          <button
            type="button"
            onClick={() => setPreviewMediaModal(null)}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 text-white hover:text-gray-300 p-2.5 rounded-full bg-white/10 hover:bg-white/20 transition z-50 cursor-pointer shadow-lg backdrop-blur-sm"
            title="Close (Esc)"
          >
            <X className="h-6 w-6 sm:h-7 sm:w-7" />
          </button>

          {/* Full Screen Content Container */}
          <div
            className="relative w-full h-full flex flex-col items-center justify-center p-2"
            onClick={(e) => e.stopPropagation()}
          >
            {previewMediaModal.type === "image" && (
              <img
                src={previewMediaModal.url}
                alt={previewMediaModal.title || "Full Preview"}
                className="max-h-[100vh] max-w-[100vw] w-auto h-auto object-contain rounded-md shadow-2xl cursor-default"
                onError={(e) => handleMediaFallbackError(e, previewMediaModal.url)}
              />
            )}

            {previewMediaModal.type === "video" && (
              <video
                src={previewMediaModal.url}
                controls
                autoPlay
                className="max-h-[92vh] max-w-[96vw] w-auto h-auto rounded-md shadow-2xl bg-black"
              />
            )}

            {previewMediaModal.type === "audio" && (
              <div className="bg-white rounded-xl p-6 shadow-2xl border border-slate-200 w-full max-w-md flex flex-col items-center gap-4">
                <Volume2 className="h-12 w-12 text-[#16367a]" />
                <p className="text-sm font-semibold text-slate-800 text-center truncate max-w-full">
                  {previewMediaModal.title || "Audio Recording"}
                </p>
                <audio src={previewMediaModal.url} controls autoPlay className="w-full" />
              </div>
            )}

            {/* Optional Title / Caption at bottom floating pill */}
            {previewMediaModal.title &&
              !/^[a-zA-Z0-9_-]{16,}$/.test(previewMediaModal.title.replace(/\.[a-zA-Z0-9]+$/, "")) &&
              !previewMediaModal.title.includes("http") && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-black/70 text-white/95 text-xs sm:text-sm font-medium max-w-xl truncate backdrop-blur-md shadow-lg border border-white/10 text-center pointer-events-auto">
                  {previewMediaModal.title}
                </div>
              )}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* QA MODAL 1: Request For QA Check Modal                       */}
      {/* ============================================================ */}
      {qaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-2xs animate-in fade-in duration-150">
          <div
            className="fixed inset-0"
            onClick={() => !qaSubmitting && setQaModalOpen(false)}
          />
          <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl p-6 z-10 animate-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between gap-3 mb-3 border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-[#16367a]" />
                  <span>Select QA User</span>
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Select a Quality Assurance (QA) user to approve and review this hotel audit report.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQaModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-md transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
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
                  onClick={() => setQaModalOpen(false)}
                  disabled={qaSubmitting}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={qaSubmitting || !selectedQaId}
                  className="rounded-md bg-[#16367a] hover:bg-[#122b60] px-5 py-2 text-xs font-semibold text-white shadow-sm transition disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {qaSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Approve QA</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* Confirmation Modal (Matching Screenshot) */}
      {/* ============================================================ */}
      {confirmModalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-2xs animate-in fade-in duration-150">
          <div
            className="fixed inset-0"
            onClick={() => {
              if (
                !savingAudit &&
                !qaApprovingLoading &&
                !reportApproveLoading &&
                !qaEditApproveLoading &&
                !finalReportApproveLoading
              ) {
                setConfirmModalType(null);
              }
            }}
          />
          <div className="relative w-full max-w-sm bg-white rounded-xl shadow-2xl p-6 sm:p-7 z-10 animate-in zoom-in-95 duration-150 flex flex-col items-center text-center">
            {/* Green Circular Icon with Checkmark (Exact Match to Screenshot) */}
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#00a67e] bg-emerald-50/40">
              <Check className="h-8 w-8 text-[#00a67e] stroke-[2.5]" />
            </div>

            <h3 className="text-xl font-bold text-gray-900 mb-1">
              Are you sure?
            </h3>
            <p className="text-xs text-gray-500 mb-6 leading-relaxed">
              {confirmModalType === "save_audit"
                ? "Do you really want to save this audit?"
                : confirmModalType === "qa_edit_approve"
                ? "Do you really want to Approve this QA Edit Report?"
                : confirmModalType === "final_report_approve"
                ? "Do you really want to Approve this Final Report?"
                : "Do you really want to Approve this records?."}
            </p>

            <div className="flex w-full items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmModalType(null)}
                disabled={
                  savingAudit ||
                  qaApprovingLoading ||
                  reportApproveLoading ||
                  qaEditApproveLoading ||
                  finalReportApproveLoading
                }
                className="flex-1 rounded-md border border-gray-300 bg-white py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                disabled={
                  savingAudit ||
                  qaApprovingLoading ||
                  reportApproveLoading ||
                  qaEditApproveLoading ||
                  finalReportApproveLoading
                }
                className="flex-1 rounded-md bg-[#00a67e] hover:bg-[#008f6c] py-2 text-xs font-semibold text-white shadow-sm transition disabled:opacity-60 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {(savingAudit ||
                  qaApprovingLoading ||
                  reportApproveLoading ||
                  qaEditApproveLoading ||
                  finalReportApproveLoading) && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>
                  {confirmModalType === "save_audit"
                    ? "Submit Audit"
                    : confirmModalType === "qa_edit_approve"
                    ? "QA Edit Approve"
                    : confirmModalType === "final_report_approve"
                    ? "Final Report Approve"
                    : "Approve"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* Unanswered Questions Error Modal (Compact UI)                 */}
      {/* ============================================================ */}
      {unansweredModalData && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-2xs animate-in fade-in duration-150"
        >
          <div
            className="fixed inset-0"
            onClick={() => setUnansweredModalData(null)}
          />
          <div
            className="relative w-full max-w-2xl rounded-xl bg-white shadow-2xl border border-red-200 overflow-hidden flex flex-col max-h-[85vh] z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-red-100 bg-red-50/80 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-red-100 text-red-600 shrink-0">
                  <AlertCircle className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-red-900 leading-tight">
                    {unansweredModalData.title || "Audit Submission Blocked: Unanswered Questions"}
                  </h3>
                  <p className="text-[11px] text-red-700 font-medium leading-tight">
                    {unansweredModalData.questions.length} question{unansweredModalData.questions.length === 1 ? "" : "s"} must be answered before audit submission
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUnansweredModalData(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-white hover:text-gray-700 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Notice Message */}
            <div className="px-4 py-2 bg-amber-50/70 border-b border-amber-200/60 text-xs text-amber-900 flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <p className="flex-1 text-[11.5px]">
                Please answer all remaining questions in the Brand Standard Report before submitting. Click <span className="font-semibold underline">Go to Question</span> to navigate directly.
              </p>
            </div>

            {/* Unanswered Questions Compact Single-Row List */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2 max-h-[60vh]">
              {unansweredModalData.questions.map((item, idx) => (
                <div
                  key={`${item.questionId}-${idx}`}
                  className="rounded-lg border border-red-100 bg-white hover:border-red-300 px-3 py-2 transition shadow-2xs flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 group hover:bg-red-50/20"
                >
                  {/* Badges: Question Number, Department, Hotel Area */}
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-800 border border-red-200 shrink-0">
                      Question :{item.qNumber}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#16367a]/10 text-[#16367a] border border-[#16367a]/20 shrink-0">
                      Department: {item.departmentName}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                      Hotel Area: {item.hotelAreaName}
                    </span>
                  </div>

                  {/* Go to Question Button */}
                  <button
                    type="button"
                    onClick={() => handleGoToQuestion(item)}
                    className="inline-flex items-center justify-center gap-1 rounded-md bg-[#16367a] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#122b60] transition shadow-2xs shrink-0 cursor-pointer ml-auto"
                  >
                    <span>Go to Question</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-4 py-2.5">
              <span className="text-xs font-medium text-gray-500">
                Total Unanswered: <span className="font-bold text-red-600">{unansweredModalData.questions.length}</span>
              </span>
              <button
                type="button"
                onClick={() => setUnansweredModalData(null)}
                className="rounded-md border border-gray-300 bg-white px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition shadow-2xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* Before & After Required Error Modal (Compact UI)              */}
      {/* ============================================================ */}
      {beforeAfterModalData && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-2xs animate-in fade-in duration-150"
        >
          <div
            className="fixed inset-0"
            onClick={() => setBeforeAfterModalData(null)}
          />
          <div
            className="relative w-full max-w-2xl rounded-xl bg-white shadow-2xl border border-purple-200 overflow-hidden flex flex-col max-h-[85vh] z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-purple-100 bg-purple-50/80 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-100 text-purple-700 shrink-0">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-purple-900 leading-tight">
                    {beforeAfterModalData.title || "Audit Submission Blocked: Before & After Images Required"}
                  </h3>
                  <p className="text-[11px] text-purple-700 font-medium leading-tight">
                    At least {beforeAfterModalData.requiredMin} records required ({beforeAfterModalData.totalActive}/{beforeAfterModalData.requiredMin} added)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBeforeAfterModalData(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-white hover:text-gray-700 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Notice Message */}
            <div className="px-4 py-2 bg-amber-50/70 border-b border-amber-200/60 text-xs text-amber-900 flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <p className="flex-1 text-[11.5px]">
                {beforeAfterModalData.message || "Please upload Before and After photos for the Hotel Area(s) below before saving the audit."} Click <span className="font-semibold underline">Go to Hotel Area</span> to add photos directly.
              </p>
            </div>

            {/* Before & After Hotel Areas Compact List */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2 max-h-[60vh]">
              {beforeAfterModalData.areas.map((item, idx) => (
                <div
                  key={`${item.hotelAreaId}-${idx}`}
                  className="rounded-lg border border-purple-100 bg-white hover:border-purple-300 px-3 py-2 transition shadow-2xs flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 group hover:bg-purple-50/20"
                >
                  {/* Badges: Department, Hotel Area, Record Count */}
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#16367a]/10 text-[#16367a] border border-[#16367a]/20 shrink-0">
                      Department: {item.departmentName}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-purple-100 text-purple-900 border border-purple-200 shrink-0">
                      Hotel Area: {item.hotelAreaName}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border shrink-0 ${
                        item.uploadedCount === 0
                          ? "bg-red-50 text-red-700 border-red-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {item.uploadedCount === 0 ? "0 Images Added (Upload Required)" : `${item.uploadedCount} Record(s) Added`}
                    </span>
                  </div>

                  {/* Go to Hotel Area Button */}
                  <button
                    type="button"
                    onClick={() => handleGoToBeforeAfterArea(item)}
                    className="inline-flex items-center justify-center gap-1 rounded-md bg-[#16367a] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#122b60] transition shadow-2xs shrink-0 cursor-pointer ml-auto"
                  >
                    <span>Go to Hotel Area</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-4 py-2.5">
              <span className="text-xs font-medium text-gray-500">
                Total Records Added: <span className="font-bold text-purple-700">{beforeAfterModalData.totalActive}</span> / {beforeAfterModalData.requiredMin}
              </span>
              <button
                type="button"
                onClick={() => setBeforeAfterModalData(null)}
                className="rounded-md border border-gray-300 bg-white px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition shadow-2xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* Missing Hotel Area Summaries Modal                           */}
      {/* ============================================================ */}
      {missingSummaryModalData && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-2xs animate-in fade-in duration-150"
        >
          <div
            className="fixed inset-0"
            onClick={() => setMissingSummaryModalData(null)}
          />
          <div
            className="relative w-full max-w-2xl rounded-xl bg-white shadow-2xl border border-amber-200 overflow-hidden flex flex-col max-h-[85vh] z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50/80 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-amber-700 shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-amber-950 leading-tight">
                    {missingSummaryModalData.title || "Audit Submission Blocked: Area Summary Required"}
                  </h3>
                  <p className="text-[11px] text-amber-800 font-medium leading-tight">
                    {missingSummaryModalData.areas.length} Hotel Area summary record(s) required before saving
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMissingSummaryModalData(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-white hover:text-gray-700 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Notice Message */}
            <div className="px-4 py-2 bg-amber-50/70 border-b border-amber-200/60 text-xs text-amber-900 flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <p className="flex-1 text-[11.5px]">
                {missingSummaryModalData.message ||
                  "Please complete an area summary for every applicable hotel area before marking the audit as done."}{" "}
                Click <span className="font-semibold underline">Go to Summary</span> to fill the summary details directly.
              </p>
            </div>

            {/* Missing Hotel Areas List */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2 max-h-[60vh]">
              {missingSummaryModalData.areas.map((item, idx) => (
                <div
                  key={`${item.hotelAreaId}-${idx}`}
                  className="rounded-lg border border-amber-200 bg-white hover:border-amber-400 px-3 py-2 transition shadow-2xs flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 group hover:bg-amber-50/30"
                >
                  {/* Badges: Department, Hotel Area, Summary Status */}
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#16367a]/10 text-[#16367a] border border-[#16367a]/20 shrink-0">
                      Department: {item.departmentName}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 shrink-0">
                      Hotel Area: {item.hotelAreaName}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border shrink-0 bg-red-50 text-red-700 border-red-200">
                      Summary Not Filled
                    </span>
                  </div>

                  {/* Go to Summary Button */}
                  <button
                    type="button"
                    onClick={() => handleGoToSummaryArea(item)}
                    className="inline-flex items-center justify-center gap-1 rounded-md bg-[#16367a] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#122b60] transition shadow-2xs shrink-0 cursor-pointer ml-auto"
                  >
                    <span>Go to Summary</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-4 py-2.5">
              <span className="text-xs font-medium text-gray-500">
                Missing Area Summaries: <span className="font-bold text-red-600">{missingSummaryModalData.areas.length}</span>
              </span>
              <button
                type="button"
                onClick={() => setMissingSummaryModalData(null)}
                className="rounded-md border border-gray-300 bg-white px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition shadow-2xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* Delete Before & After Confirmation Modal                      */}
      {/* ============================================================ */}
      {deleteBeforeAfterTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-2xs animate-in fade-in duration-150">
          <div
            className="fixed inset-0"
            onClick={() => {
              if (!deleteBaSubmitting) {
                setDeleteBeforeAfterTarget(null);
              }
            }}
          />
          <div className="relative w-full max-w-sm bg-white rounded-xl shadow-2xl p-6 sm:p-7 z-10 animate-in zoom-in-95 duration-150 flex flex-col items-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-red-500 bg-red-50/50">
              <Trash2 className="h-8 w-8 text-red-500 stroke-[2]" />
            </div>

            <h3 className="text-xl font-bold text-gray-900 mb-1">
              Delete Record?
            </h3>
            <p className="text-xs text-gray-500 mb-6 leading-relaxed">
              Are you sure you want to delete this Before and After record? This action cannot be undone.
            </p>

            <div className="flex w-full items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteBeforeAfterTarget(null)}
                disabled={deleteBaSubmitting}
                className="flex-1 rounded-md border border-gray-300 bg-white py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteBeforeAfter}
                disabled={deleteBaSubmitting}
                className="flex-1 rounded-md bg-[#c62828] hover:bg-[#b71c1c] py-2 text-xs font-semibold text-white shadow-sm transition disabled:opacity-60 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {deleteBaSubmitting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Department Not Applicable Modal */}
      {naModal.isOpen && naModal.dept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-sm font-bold text-gray-900">
                {naModal.existingItem ? "Edit Not Applicable Reason" : "Mark Department as Not Applicable"}
              </h3>
              <button
                type="button"
                onClick={() => setNaModal({ isOpen: false, dept: null, existingItem: null, comments: "", submitting: false })}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-md bg-amber-50/80 border border-amber-200/70 p-2.5 text-xs text-amber-900">
                <span className="font-semibold">Department: </span>
                <span>{getDeptLabel(naModal.dept)}</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Reason / Comments <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={naModal.comments}
                  onChange={(e) => setNaModal((prev) => ({ ...prev, comments: e.target.value }))}
                  placeholder="This department is not applicable for this audit."
                  rows={4}
                  className="w-full rounded-md border border-gray-300 p-2.5 text-xs text-gray-800 focus:border-[#16367a] focus:ring-1 focus:ring-[#16367a] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setNaModal({ isOpen: false, dept: null, existingItem: null, comments: "", submitting: false })}
                disabled={naModal.submitting}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitNaModal}
                disabled={naModal.submitting}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#16367a] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#122b60] disabled:opacity-60 transition cursor-pointer"
              >
                {naModal.submitting && <Loader2 className="h-3 w-3 animate-spin" />}
                {naModal.existingItem ? "Update Reason" : "Submit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete / Unmark Not Applicable Confirmation Modal */}
      {deleteNaModal.isOpen && deleteNaModal.dept && deleteNaModal.item && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Remove Not Applicable Status?</h3>
                <p className="mt-0.5 text-xs text-gray-500">
                  {getDeptLabel(deleteNaModal.dept)} will be marked as applicable again.
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setDeleteNaModal({ isOpen: false, dept: null, item: null, submitting: false })}
                disabled={deleteNaModal.submitting}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteNaConfirm}
                disabled={deleteNaModal.submitting}
                className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60 transition cursor-pointer"
              >
                {deleteNaModal.submitting && <Loader2 className="h-3 w-3 animate-spin" />}
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

class AuditFormErrorBoundary extends React.Component<
  { children: React.ReactNode; onBack: () => void },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode; onBack: () => void }) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("AuditReportForm error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="space-y-4 py-12 text-center bg-white rounded-lg p-6 border border-red-200 shadow-sm">
          <p className="text-sm font-semibold text-red-600">Something went wrong loading the audit form.</p>
          <p className="text-xs text-gray-500 max-w-md mx-auto">{this.state.error?.message || "Unknown error"}</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, error: null })}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#16367a] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#122b60]"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={this.props.onBack}
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function AuditReportFormPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const auditIdParam = searchParams.get("audit_id");
  const stateAudit = (location.state as { audit?: AuditItem } | null)?.audit ?? null;

  const [audit, setAudit] = useState<AuditItem | null>(stateAudit);
  const [loadingAudit, setLoadingAudit] = useState(!stateAudit && Boolean(auditIdParam));
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const rawState = stateAudit as any;
    if (
      rawState &&
      (!auditIdParam ||
        String(rawState.id) === String(auditIdParam) ||
        String(rawState.audit_id) === String(auditIdParam))
    ) {
      setAudit({
        ...rawState,
        id: Number(auditIdParam || rawState.audit_id || rawState.id),
        hotel_id: Number(rawState.hotel_id || rawState.hotel?.id || 0),
      });
      setLoadingAudit(false);
      return;
    }

    if (!auditIdParam) {
      setLoadError("Missing audit ID in URL.");
      setLoadingAudit(false);
      return;
    }

    let active = true;
    const loadById = async () => {
      setLoadingAudit(true);
      setLoadError(null);
      try {
        const res = await AuditListService.viewAudit({ per_page: 100, page: 1 });
        if (!active) return;
        let list: AuditItem[] = [];
        if (Array.isArray(res)) {
          list = res;
        } else if (Array.isArray(res?.Audits?.data)) {
          list = res.Audits.data;
        } else if (Array.isArray(res?.audits?.data)) {
          list = res.audits.data;
        } else if (Array.isArray(res?.data?.data)) {
          list = res.data.data;
        } else if (Array.isArray(res?.data)) {
          list = res.data;
        } else {
          list = extractArrayData<AuditItem>(res, ["data", "audits", "Audits"]);
        }

        const matched = list.find(
          (a) =>
            String(a.id) === String(auditIdParam) ||
            String((a as any).audit_id) === String(auditIdParam)
        );
        if (matched) {
          setAudit({
            ...matched,
            id: Number(auditIdParam || (matched as any).audit_id || matched.id),
            hotel_id: Number(matched.hotel_id || matched.hotel?.id || 0),
          });
        } else {
          // If not in first page of viewAudit, instantiate with the audit ID from URL so form opens immediately
          setAudit({
            id: Number(auditIdParam),
            hotel_id: 0,
            status: 1,
            check_in_date: "",
            check_out_date: "",
          } as any);
        }
      } catch (err) {
        if (active) {
          // Even if viewAudit API call has issues, let the page load with auditIdParam
          setAudit({
            id: Number(auditIdParam),
            hotel_id: 0,
            status: 1,
            check_in_date: "",
            check_out_date: "",
          } as any);
        }
      } finally {
        if (active) setLoadingAudit(false);
      }
    };
    loadById();
    return () => {
      active = false;
    };
  }, [auditIdParam, stateAudit]);

  const handleBack = () => {
    if (location.pathname.startsWith("/admin")) {
      navigate("/admin/audits");
    } else {
      navigate("/managementView/audits");
    }
  };

  if (loadingAudit) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-gray-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#16367a]" />
        Loading audit form...
      </div>
    );
  }

  if (!audit) {
    return (
      <div className="space-y-4 py-10 text-center">
        <p className="text-sm text-red-600">{loadError || "Unable to open audit form."}</p>
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#16367a] px-4 py-2 text-xs font-medium text-white hover:bg-[#122b60]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Hotel Audit List
        </button>
      </div>
    );
  }

  return (
    <AuditFormErrorBoundary onBack={handleBack}>
      <AuditReportForm audit={audit} onBack={handleBack} />
    </AuditFormErrorBoundary>
  );
}


