import React, { useState, useEffect } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import { HospitalityBrandLogo } from "@/components/HospitalityBrandLogo";
import { auditReportService } from "@/services/auditReportService";
import { departmentService } from "@/services/departmentService";
import {
  Building2,
  Calendar,
  CalendarCheck,
  ClipboardList,
  User,
  Settings,
  Heart,
  TrendingUp,
  Trophy,
  MapPin,
  ShieldCheck,
  Lock,
  Star,
  ArrowUp,
  ArrowDown,
  Lightbulb,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Play,
  Volume2,
  Maximize2,
} from "lucide-react";

export interface SaudiDimension {
  key: string;
  title: string;
  score: number;
  statusLabel: string;
  description: string;
  color: string;
  icon: "operational" | "shi" | "ces" | "eei";
}

export interface SaudiAreaScoreItem {
  name: string;
  score: string;
}

export interface SaudiRankingItem {
  label: string;
  rank: number;
  total: string;
  color: string;
  icon: "country" | "brand" | "city";
}

/* --- Section 1: Executive Summary Interfaces --- */
export interface ExecutiveSummarySectionData {
  hotel: string;
  date: string;
  score: string;
  overallPerformance: string;
  strength: string;
  areasForImprovement: string;
  conclusion: string;
  ranking: number;
  consideredHotels: number;
  yourHotelScore: number;
  benchmarkAverageScore: number;
}

/* --- Section 2: Star Employee Interfaces --- */
export interface StarEmployeeData {
  name: string;
  department: string;
  description: string;
}

/* --- Section 3: Department Non-Compliance Interfaces --- */
export interface NonComplianceRow {
  department: string;
  isNotApplicable?: boolean;
  areas: {
    areaName: string;
    previousAudit: string;
    currentAudit: number | string;
    change: string;
  }[];
  departmentTotal: {
    previousAudit: string;
    currentAudit: number | string;
    change: string;
  };
}

/* --- Section 4: Department Score Breakdown Interfaces --- */
export interface ScoreBreakdownRow {
  department: string;
  isNotApplicable?: boolean;
  departmentScore: {
    previousAudit: string;
    currentAudit: string; // e.g. "100% (39/39)" or "N/A"
    change: string;
  };
  areas: {
    areaName: string;
    previousAudit: string;
    currentAudit: string; // e.g. "100% (9/9)" or "N/A"
    change: string;
  }[];
}

/* --- Section 5: Brand Standards Report Interfaces --- */
export interface QuestionMediaAttachment {
  id?: number | string;
  url: string;
  type: "image" | "video" | "audio" | "file";
  name?: string;
}

export function getMediaType(
  filename?: string | null,
  mime?: string | null
): "image" | "video" | "audio" | "file" {
  const f = (filename || "").toLowerCase();
  const m = (mime || "").toLowerCase();
  if (m.startsWith("video/") || /\.(mp4|mov|webm|mkv|avi|m4v)(\?.*)?$/i.test(f)) return "video";
  if (m.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|aac|weba|flac)(\?.*)?$/i.test(f)) return "audio";
  if (m.startsWith("image/") || /\.(jpe?g|png|gif|webp|svg|bmp|tiff?)(\?.*)?$/i.test(f)) return "image";
  return "file";
}

export interface BrandStandardQuestionItem {
  sNo: number;
  department: string;
  areaOfAudit: string;
  standard: string;
  answer: string;
  comment?: string;
  score: string;
  attachments?: string[];
  media?: QuestionMediaAttachment[];
}

export interface BrandStandardAreaGroup {
  areaName: string;
  areaScoreText: string;
  beforeImages?: string[];
  afterImages?: string[];
  beforeAfterDescription?: string;
  questions: BrandStandardQuestionItem[];
  summaries?: {
    label: string;
    text: string;
  }[];
}

export interface BrandStandardDepartmentGroup {
  departmentId?: number;
  departmentName: string;
  departmentScoreText: string;
  areas: BrandStandardAreaGroup[];
  isNotApplicable?: boolean;
  naReason?: string;
}

/* --- Section 6: Scenarios Interfaces --- */
export interface ScenarioItem {
  id: number;
  title: string;
  content: string;
}

/* --- Combined Saudi Report Data --- */
export interface SaudiReportData {
  propertyName: string;
  checkInDate: string;
  checkOutDate: string;
  auditId: string;
  auditRound: string;
  hotelAddress: string;
  gmName: string;
  overallScore: number;
  overallLabel: string;
  starRating: number;
  benchmarkScore: number;
  vsPreviousDelta: string;
  dimensions: SaudiDimension[];
  keyStrengths: string[];
  opportunities: string[];
  topPerformingAreas: SaudiAreaScoreItem[];
  improvementPriorities: SaudiAreaScoreItem[];
  rankings: SaudiRankingItem[];
  executiveInsightParagraphs: string[];

  // Dynamic detailed sections below Top SMART Card
  executiveSummary?: ExecutiveSummarySectionData;
  starEmployees?: StarEmployeeData[];
  nonComplianceCounts?: NonComplianceRow[];
  scoreBreakdowns?: ScoreBreakdownRow[];
  brandStandards?: BrandStandardDepartmentGroup[];
  scenarios?: ScenarioItem[];
}

export const DEFAULT_SAUDI_REPORT_DATA: SaudiReportData = {
  propertyName: "ABC Boutique Hotel",
  checkInDate: "10 May 2026",
  checkOutDate: "12 May 2026",
  auditId: "SMART-260510-01",
  auditRound: "Round 1",
  hotelAddress: "Olaya Street, Riyadh, Saudi Arabia",
  gmName: "Ali Alqarni",
  overallScore: 85,
  overallLabel: "STRONG PERFORMANCE",
  starRating: 4,
  benchmarkScore: 80,
  vsPreviousDelta: "5%",
  dimensions: [
    {
      key: "operational",
      title: "OPERATIONAL EXCELLENCE",
      score: 88,
      statusLabel: "STRONG PERFORMANCE",
      description:
        "Measures service delivery, operational standards, quality assurance, and performance consistency.",
      color: "#122b66",
      icon: "operational",
    },
    {
      key: "shi",
      title: "SAUDI HOSPITALITY INDEX™",
      score: 91,
      statusLabel: "EXCEPTIONAL HOSPITALITY",
      description:
        "Measures the authenticity, warmth, generosity, and cultural expression of Saudi hospitality.",
      color: "#f58220",
      icon: "shi",
    },
    {
      key: "ces",
      title: "CULTURAL ENRICHMENT SCORE™",
      score: 71,
      statusLabel: "MODERATE CULTURAL EXPOSURE",
      description:
        "Measures how effectively local culture, heritage, destination storytelling, and authentic experiences are integrated into the guest journey.",
      color: "#166534",
      icon: "ces",
    },
    {
      key: "eei",
      title: "EMOTIONAL EXPERIENCE INDEX™",
      score: 90,
      statusLabel: "MEMORABLE & EMOTIONALLY ENGAGING",
      description:
        "Measures the emotional impact, recognition, memorable moments, and guest connection throughout the entire experience.",
      color: "#d31e24",
      icon: "eei",
    },
  ],
  keyStrengths: [
    "Authentic Hospitality",
    "Strong Guest Recognition",
    "Personalized Service",
    "Emotional Connection",
    "Consistent Service Delivery",
  ],
  opportunities: [
    "Cultural Storytelling",
    "Destination Awareness",
    "Local Experience Promotion",
    "Heritage Engagement",
    "Guest Destination Advocacy",
  ],
  topPerformingAreas: [
    { name: "FRONT OFFICE - CHECK OUT", score: "100%" },
    { name: "HOUSEKEEPING - TURNDOWN", score: "100%" },
    { name: "FRONT OFFICE - CHECK IN", score: "100%" },
    { name: "FOOD & BEVERAGE - BREAKFAST", score: "98%" },
    { name: "FOOD & BEVERAGE - LIGHT MEALS", score: "97.4%" },
  ],
  improvementPriorities: [
    { name: "GUEST SERVICES - GUEST SERVICES/CONCIERGE", score: "50%" },
    { name: "RESERVATIONS - RESERVATIONS", score: "43.6%" },
    { name: "TRANSPORT - TRANSPORT", score: "68%" },
    { name: "HOUSEKEEPING - LAUNDRY", score: "82.4%" },
    { name: "PRODUCT & FACILITIES - FITNESS FACILITIES", score: "88.1%" },
  ],
  rankings: [
    { label: "Country Ranking", rank: 2, total: "out of 78 properties", color: "#122b66", icon: "country" },
    { label: "Brand Ranking", rank: 3, total: "out of 28 properties", color: "#ea580c", icon: "brand" },
    { label: "City Ranking", rank: 2, total: "out of 18 properties", color: "#dc2626", icon: "city" },
  ],
  executiveInsightParagraphs: [
    "The property's strongest differentiator is its ability to combine operational reliability with authentic Saudi hospitality and emotionally engaging guest experiences. Guests are consistently made to feel welcomed, valued, and cared for throughout their journey, contributing to strong performance across Saudi Hospitality Index and Emotional Experience.",
    "While the overall guest experience is strong, the greatest opportunity lies in enriching the destination experience through cultural storytelling, local engagement, and meaningful connections to the Kingdom's heritage and attractions. Strengthening these areas would further differentiate the property, increase guest advocacy, and support a more memorable and immersive hospitality experience.",
  ],

  executiveSummary: {
    hotel: "ABC Boutique Hotel",
    date: "12th May 2026",
    score: "85%",
    overallPerformance: "Strong performance across signature touchpoints with authentic Saudi hospitality.",
    strength: "Staff exhibited exceptional warmth, cultural greeting, and proactive guest care.",
    areasForImprovement: "Enrich cultural storytelling and enhance destination concierge guidance.",
    conclusion: "The hotel demonstrates commendable alignment with Vision 2030 hospitality standards.",
    ranking: 2,
    consideredHotels: 78,
    yourHotelScore: 85,
    benchmarkAverageScore: 80,
  },

  starEmployees: [
    {
      name: "Ali Alqarni",
      department: "Front Office",
      description: "Demonstrated exceptional warmth, authentic hospitality, and cultural pride during guest check-in.",
    },
  ],

  nonComplianceCounts: [
    {
      department: "RESERVATIONS",
      departmentTotal: { previousAudit: "-", currentAudit: 0, change: "-" },
      areas: [{ areaName: "RESERVATIONS", previousAudit: "-", currentAudit: 0, change: "-" }],
    },
    {
      department: "FRONT OFFICE",
      departmentTotal: { previousAudit: "-", currentAudit: 0, change: "-" },
      areas: [
        { areaName: "CHECK IN", previousAudit: "-", currentAudit: 0, change: "-" },
        { areaName: "CHECK OUT", previousAudit: "-", currentAudit: 0, change: "-" },
        { areaName: "CONCIERGE & ARRIVAL", previousAudit: "-", currentAudit: 0, change: "-" },
      ],
    },
  ],

  scoreBreakdowns: [
    {
      department: "RESERVATIONS",
      departmentScore: { previousAudit: "-", currentAudit: "100% (1/1)", change: "-" },
      areas: [{ areaName: "RESERVATIONS", previousAudit: "-", currentAudit: "100% (1/1)", change: "-" }],
    },
    {
      department: "FRONT OFFICE",
      departmentScore: { previousAudit: "-", currentAudit: "100% (3/3)", change: "-" },
      areas: [
        { areaName: "CHECK IN", previousAudit: "-", currentAudit: "100% (2/2)", change: "-" },
        { areaName: "CHECK OUT", previousAudit: "-", currentAudit: "-", change: "-" },
        { areaName: "CONCIERGE & ARRIVAL", previousAudit: "-", currentAudit: "100% (1/1)", change: "-" },
      ],
    },
  ],

  brandStandards: [
    {
      departmentName: "RESERVATIONS",
      departmentScoreText: "Total Score: 1 / 1 (100%)",
      areas: [
        {
          areaName: "RESERVATIONS",
          areaScoreText: "Total Score: 1 / 1 (100%)",
          beforeImages: [
            "/backend/storage/app/public/before_after_images/1/rGSME4rMPellemysJymCFrGUAsjQ2COtgPde9sk8.jpg",
          ],
          afterImages: [
            "/backend/storage/app/public/before_after_images/1/UC1mN6g9bvHoIPCVkJ31ltcQr0fpVt0G8qr2mLf9.jpg",
          ],
          questions: [
            {
              sNo: 1,
              department: "RESERVATIONS",
              areaOfAudit: "RESERVATIONS",
              standard: "Are phone inquiries answered warmly in Arabic and English within 3 rings?",
              answer: "Yes",
              score: "1/1",
              comment: "Excellent telephone greeting and polite tone.",
            },
          ],
          summaries: [
            {
              label: "Auditor observations:",
              text: "Reservations department handled inquiries with great attentiveness and clear communication.",
            },
          ],
        },
      ],
    },
    {
      departmentName: "FRONT OFFICE",
      departmentScoreText: "Total Score: 2 / 2 (100%)",
      areas: [
        {
          areaName: "CHECK IN",
          areaScoreText: "Total Score: 2 / 2 (100%)",
          questions: [
            {
              sNo: 2,
              department: "FRONT OFFICE",
              areaOfAudit: "CHECK IN",
              standard: "Were traditional Saudi coffee (Gahwa) and dates offered upon arrival?",
              answer: "Yes",
              score: "1/1",
              comment: "Offered warmly with authentic presentation.",
            },
            {
              sNo: 3,
              department: "FRONT OFFICE",
              areaOfAudit: "CHECK IN",
              standard: "Was the check-in process swift and completed within brand benchmark time?",
              answer: "Yes",
              score: "1/1",
              comment: "Completed smoothly in under 3 minutes.",
            },
          ],
          summaries: [
            {
              label: "Auditor observations:",
              text: "Front desk team delivered a warm, authentic arrival experience aligned with luxury hospitality standards.",
            },
          ],
        },
      ],
    },
  ],

  scenarios: [
    {
      id: 1,
      title: "Scenario 1 : Cultural Destination Storytelling",
      content: "The auditor requested recommendations for authentic local cultural landmarks and traditional dining in the area. The concierge provided thoughtful suggestions with personal insights.",
    },
    {
      id: 2,
      title: "Scenario 2 : Signature Saudi Hospitality & Warmth",
      content: "During late check-in, the front desk team proactively assisted with luggage and offered a refreshing cold towel and fragrant local welcome drink.",
    },
  ],
};

export { HospitalityBrandLogo } from "@/components/HospitalityBrandLogo";

// Helper to format an image URL returned by the backend
function resolveFileUrl(filePath?: string | null): string {
  if (!filePath) return "";
  if (filePath.startsWith("data:")) return filePath;

  // Convert absolute globalhospitalitymap.com backend URLs to proxied relative paths to avoid CORS in fetch()
  if (filePath.includes("globalhospitalitymap.com/backend/")) {
    return filePath.substring(filePath.indexOf("/backend/"));
  }
  if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
    return filePath;
  }
  const clean = filePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (clean.startsWith("backend/")) {
    return `/${clean}`;
  }
  if (clean.startsWith("storage/app/public/")) {
    return `/backend/${clean}`;
  }
  if (clean.startsWith("storage/")) {
    return `/backend/storage/app/public/${clean.slice("storage/".length)}`;
  }
  return `/backend/storage/app/public/${clean}`;
}

function handleMediaFallbackError(
  e: React.SyntheticEvent<HTMLImageElement>,
  rawUrl?: string | null
) {
  if (!rawUrl || rawUrl.startsWith("data:")) return;
  const img = e.currentTarget;
  const step = Number(img.dataset.fallbackStep || "0");

  const clean = rawUrl
    .replace(/\\/g, "/")
    .replace(/^https?:\/\/[^\/]+\//, "")
    .replace(/^\/+/, "");
  const stripped = clean
    .replace(/^backend\//, "")
    .replace(/^storage\/app\/public\//, "")
    .replace(/^storage\//, "");

  if (step === 0) {
    img.dataset.fallbackStep = "1";
    img.src = `https://globalhospitalitymap.com/backend/storage/app/public/${stripped}`;
  } else if (step === 1) {
    img.dataset.fallbackStep = "2";
    img.src = `/backend/storage/app/public/${stripped}`;
  } else if (step === 2) {
    img.dataset.fallbackStep = "3";
    img.src = `https://globalhospitalitymap.com/backend/storage/${stripped}`;
  } else if (step === 3) {
    img.dataset.fallbackStep = "4";
    img.src = `https://globalhospitalitymap.com/storage/${stripped}`;
  }
}

// Helper: Format & Clean Scenario HTML (unescape JSON strings, escaped tags, and slashes)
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

// Transform raw backend /show_report/{audit_id} JSON into SaudiReportData
export function mapShowReportToSaudiReportData(
  apiData: any,
  fallback: SaudiReportData = DEFAULT_SAUDI_REPORT_DATA,
  areaLookupMap?: Map<number, { areaName: string; departmentName: string }>,
  deptIdToNameMap?: Map<number, string>
): SaudiReportData {
  if (!apiData || typeof apiData !== "object") return fallback;

  const audit = apiData.audit || {};
  const hotel = apiData.hotel || {};
  const perf = apiData.hotel_performance || {};
  const stats = apiData.statistics || {};
  const starEmpList = Array.isArray(apiData.star_employee) ? apiData.star_employee : [];
  const beforeAfterList = Array.isArray(apiData.before_after) ? apiData.before_after : [];
  const scenarioList = Array.isArray(apiData.scenario) ? apiData.scenario : [];
  const rawReportsList = Array.isArray(apiData.report) ? apiData.report : [];
  const questionList = Array.isArray(apiData.questions) ? apiData.questions : [];
  const top5 = Array.isArray(apiData.top5Departments) ? apiData.top5Departments : [];
  const low5 = Array.isArray(apiData.low5Departments) ? apiData.low5Departments : [];

  // Extract notApplicableDepartment list
  const rawNaDepts = Array.isArray(apiData.notApplicableDepartment)
    ? apiData.notApplicableDepartment
    : Array.isArray(apiData.not_applicable_department)
      ? apiData.not_applicable_department
      : [];

  const KNOWN_DEPT_ID_MAP: Record<number, string> = {
    1: "RESERVATIONS",
    2: "FRONT OFFICE",
    3: "GUEST SERVICES",
    4: "HOUSEKEEPING",
    5: "FOOD & BEVERAGE",
    6: "SPA & WELLNESS",
    7: "MAINTENANCE",
  };

  const naDeptMapById = new Map<number, string>();
  const naDeptMapByName = new Map<string, string>();

  rawNaDepts.forEach((item: any) => {
    if (!item) return;
    const dId = Number(item.department_id ?? item.department?.id ?? item.dept_id ?? item.id);
    const comment =
      item.comments || item.comment || item.reason || "This department is not applicable for this audit.";
    if (dId > 0) {
      naDeptMapById.set(dId, comment);
    }
    const dName = String(
      item.department?.department_name ||
      item.department_name ||
      item.name ||
      (dId > 0 && deptIdToNameMap?.get(dId)) ||
      (dId > 0 && KNOWN_DEPT_ID_MAP[dId]) ||
      ""
    ).trim().toUpperCase();
    if (dName) {
      naDeptMapByName.set(dName, comment);
    }
  });

  const KNOWN_AREA_MAP: Record<number, { areaName: string; departmentName: string }> = {
    1: { areaName: "RESERVATIONS", departmentName: "RESERVATIONS" },
    2: { areaName: "CHECK IN", departmentName: "FRONT OFFICE" },
    3: { areaName: "CHECK OUT", departmentName: "FRONT OFFICE" },
    4: { areaName: "PORTER DOORMAN ARRIVAL", departmentName: "FRONT OFFICE" },
    5: { areaName: "PORTER DOORMAN DEPARTURE", departmentName: "FRONT OFFICE" },
  };

  const getAreaAndDept = (areaId?: number | null) => {
    const numId = Number(areaId);
    if (numId && KNOWN_AREA_MAP[numId]) {
      return KNOWN_AREA_MAP[numId];
    }
    if (numId && areaLookupMap?.has(numId)) {
      return areaLookupMap.get(numId)!;
    }
    return { areaName: "", departmentName: "" };
  };

  // 1. Dimensions from statistics
  const oeqAvg = Number(stats?.OEQ?.avg ?? 0);
  const shiAvg = Number(stats?.SHI?.avg ?? 0);
  const cesAvg = Number(stats?.CES?.avg ?? 0);
  const eeiAvg = Number(stats?.EEI?.avg ?? 0);

  const getDimensionStatus = (score: number) => {
    if (score >= 90) return "EXCEPTIONAL HOSPITALITY";
    if (score >= 80) return "STRONG PERFORMANCE";
    if (score >= 70) return "MODERATE CULTURAL EXPOSURE";
    if (score > 0) return "NEEDS IMPROVEMENT";
    return "PENDING AUDIT";
  };

  const dimensions: SaudiDimension[] = [
    {
      key: "operational",
      title: "OPERATIONAL EXCELLENCE",
      score: Math.round(oeqAvg * 10) / 10,
      statusLabel: getDimensionStatus(oeqAvg),
      description:
        "Measures service delivery, operational standards, quality assurance, and performance consistency.",
      color: "#122b66",
      icon: "operational",
    },
    {
      key: "shi",
      title: "SAUDI HOSPITALITY INDEX™",
      score: Math.round(shiAvg * 10) / 10,
      statusLabel: getDimensionStatus(shiAvg),
      description:
        "Measures the authenticity, warmth, generosity, and cultural expression of Saudi hospitality.",
      color: "#f58220",
      icon: "shi",
    },
    {
      key: "ces",
      title: "CULTURAL ENRICHMENT SCORE™",
      score: Math.round(cesAvg * 10) / 10,
      statusLabel: getDimensionStatus(cesAvg),
      description:
        "Measures how effectively local culture, heritage, destination storytelling, and authentic experiences are integrated into the guest journey.",
      color: "#166534",
      icon: "ces",
    },
    {
      key: "eei",
      title: "EMOTIONAL EXPERIENCE INDEX™",
      score: Math.round(eeiAvg * 10) / 10,
      statusLabel: getDimensionStatus(eeiAvg),
      description:
        "Measures the emotional impact, recognition, memorable moments, and guest connection throughout the entire experience.",
      color: "#d31e24",
      icon: "eei",
    },
  ];

  // Overall Score = average of valid active dimensions, or from top5/low5 performance, or fallback
  const validAvgs = [oeqAvg, shiAvg, cesAvg, eeiAvg].filter((v) => !isNaN(v) && v > 0);
  const calculatedAvg =
    validAvgs.length > 0
      ? Math.round((validAvgs.reduce((a, b) => a + b, 0) / validAvgs.length) * 10) / 10
      : top5.length > 0 && !isNaN(Number(top5[0]?.performance))
        ? Math.round(Number(top5[0].performance) * 10) / 10
        : fallback.overallScore;

  const overallScoreCalc = calculatedAvg;

  // Star Rating based on overall score
  const starRatingCalc =
    overallScoreCalc >= 95 ? 5 : overallScoreCalc >= 85 ? 4 : overallScoreCalc >= 75 ? 3 : 2;

  // 2. Top Performing Areas & Improvement Priorities from top5Departments and low5Departments (excluding NA depts)
  const topPerformingAreas: SaudiAreaScoreItem[] =
    top5.length > 0
      ? top5
        .filter((d: any) => {
          const dName = String(d.department_name || d.name || "").toUpperCase();
          const dId = Number(d.id || d.department_id || 0);
          return !naDeptMapByName.has(dName) && (!dId || !naDeptMapById.has(dId));
        })
        .map((d: any) => ({
          name: String(d.department_name || d.name || "Department").toUpperCase(),
          score: `${Math.round(Number(d.performance ?? 100) * 10) / 10}%`,
        }))
      : fallback.topPerformingAreas;

  const improvementPriorities: SaudiAreaScoreItem[] =
    low5.length > 0
      ? low5
        .filter((d: any) => {
          const dName = String(d.department_name || d.name || "").toUpperCase();
          const dId = Number(d.id || d.department_id || 0);
          return !naDeptMapByName.has(dName) && (!dId || !naDeptMapById.has(dId));
        })
        .map((d: any) => ({
          name: String(d.department_name || d.name || "Department").toUpperCase(),
          score: `${Math.round(Number(d.performance ?? 50) * 10) / 10}%`,
        }))
      : fallback.improvementPriorities;

  // 3. Executive Summary
  const executiveSummary: ExecutiveSummarySectionData = {
    hotel: hotel.name || fallback.propertyName,
    date: audit.created_at
      ? new Date(audit.created_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
      : fallback.executiveSummary?.date || "12th Nov 2026",
    score: `${overallScoreCalc}%`,
    overallPerformance:
      perf.overall_performance ||
      fallback.executiveSummary?.overallPerformance ||
      "The hotel performed well overall across Saudi hospitality benchmarks.",
    strength:
      perf.strength ||
      fallback.executiveSummary?.strength ||
      "Staff exhibited outstanding attentiveness, warmth, and prompt service.",
    areasForImprovement:
      perf.areas_for_improvement ||
      fallback.executiveSummary?.areasForImprovement ||
      "Continue improving cultural storytelling and response times.",
    conclusion:
      perf.conclusion ||
      fallback.executiveSummary?.conclusion ||
      "The hotel demonstrates commendable alignment with Vision 2030 hospitality standards.",
    ranking: 1,
    consideredHotels: 1,
    yourHotelScore: overallScoreCalc,
    benchmarkAverageScore: 84.5,
  };

  // 4. Star Employees
  const starEmployees: StarEmployeeData[] =
    starEmpList.length > 0
      ? starEmpList.map((se: any) => ({
        name: se.name || "Employee",
        department: se.department || "Front Office",
        description: se.reason || se.description || "Demonstrated outstanding hospitality.",
      }))
      : fallback.starEmployees || [];

  // 5. Scenarios
  const scenarios: ScenarioItem[] =
    scenarioList.length > 0
      ? scenarioList.map((sc: any, idx: number) => ({
        id: sc.id || idx + 1,
        title: `Scenario ${idx + 1} :`,
        content: formatScenarioHtml(sc.scenario || sc.content || ""),
      }))
      : fallback.scenarios || [];

  // 6. Before / After images mapped by hotel_area_id
  const beforeAfterPhotosByArea = new Map<number, { before: string; after: string; comment: string }[]>();
  beforeAfterList.forEach((ba: any) => {
    const areaId = Number(ba.hotel_area_id || ba.hotel_area?.id || 0);
    if (!beforeAfterPhotosByArea.has(areaId)) beforeAfterPhotosByArea.set(areaId, []);
    beforeAfterPhotosByArea.get(areaId)!.push({
      before: resolveFileUrl(ba.before_file),
      after: resolveFileUrl(ba.after_file),
      comment: ba.comment || "",
    });
  });

  // 7. Questions & Brand Standards: Build from `report` or fallback `questions`
  const brandStandards: BrandStandardDepartmentGroup[] = (() => {
    const depMap = new Map<string, Map<string, BrandStandardQuestionItem[]>>();
    const areaSummariesMap = new Map<string, { label: string; text: string }[]>();
    const depNameToId = new Map<string, number>();

    // Seed depNameToId from KNOWN_DEPT_ID_MAP and deptIdToNameMap
    Object.entries(KNOWN_DEPT_ID_MAP).forEach(([id, name]) => {
      depNameToId.set(name.toUpperCase(), Number(id));
    });
    deptIdToNameMap?.forEach((name, id) => {
      if (name) depNameToId.set(name.toUpperCase(), Number(id));
    });

    if (rawReportsList.length > 0) {
      rawReportsList.forEach((rep: any, idx: number) => {
        const qObj = rep.question || {};
        const areaId = Number(qObj.hotel_area_id || rep.hotel_area_id || 0);
        const resolved = getAreaAndDept(areaId);

        const depName =
          qObj.department?.department_name ||
          qObj.hotelArea?.department?.department_name ||
          resolved.departmentName ||
          "";
        const areaName =
          qObj.hotelArea?.hotel_area_name ||
          qObj.hotel_area?.hotel_area_name ||
          resolved.areaName ||
          "";

        const depId = Number(
          qObj.department?.id ||
          qObj.department_id ||
          rep.department_id ||
          rep.department?.id ||
          0
        );
        if (depName && depId > 0) {
          depNameToId.set(depName.toUpperCase(), depId);
        }

        if (
          !depName || !areaName ||
          depName.toUpperCase() === "GENERAL" ||
          areaName.toUpperCase() === "GENERAL AREA"
        ) return;

        if (!depMap.has(depName)) depMap.set(depName, new Map());
        const areaMap = depMap.get(depName)!;
        if (!areaMap.has(areaName)) areaMap.set(areaName, []);

        const ratingVal = String(rep.ratings ?? "");
        const answerText = ratingVal === "1" ? "Yes" : ratingVal === "0" ? "No" : ratingVal === "3" ? "NA" : "Yes";
        const filesList: string[] = [];
        const mediaList: QuestionMediaAttachment[] = [];
        const rawFiles = Array.isArray(rep.files) && rep.files.length > 0
          ? rep.files
          : Array.isArray(rep.media) && rep.media.length > 0
          ? rep.media
          : [];

        rawFiles.forEach((f: any, fIdx: number) => {
          const raw = typeof f === "string" ? f : f?.file || f?.file_path || f?.path || f?.url || "";
          const resolvedUrl = resolveFileUrl(raw);
          if (resolvedUrl) {
            filesList.push(resolvedUrl);
            const type = getMediaType(raw, f?.file_type || f?.mime_type);
            const label = raw.split("/").pop() || `Attachment #${f?.id || fIdx + 1}`;
            mediaList.push({
              id: f?.id || `${fIdx}-${resolvedUrl}`,
              url: resolvedUrl,
              type,
              name: label,
            });
          }
        });

        areaMap.get(areaName)!.push({
          sNo: idx + 1,
          department: depName,
          areaOfAudit: areaName,
          standard: qObj.title || qObj.question || "Brand Standard Question",
          answer: answerText,
          comment: rep.reports || "-",
          score: ratingVal === "1" ? "1/1" : "0/1",
          attachments: filesList,
          media: mediaList,
        });

        if (rep.reports && rep.reports.trim().length > 0 && !areaSummariesMap.has(areaName)) {
          areaSummariesMap.set(areaName, [
            {
              label: "Auditor observations:",
              text: rep.reports,
            },
          ]);
        }
      });
    } else if (questionList.length > 0) {
      questionList.forEach((q: any, idx: number) => {
        const areaId = Number(q.hotel_area_id || q.hotelArea?.id || 0);
        const resolved = getAreaAndDept(areaId);

        const depName =
          q.department?.department_name ||
          q.hotelArea?.department?.department_name ||
          resolved.departmentName ||
          "";
        const areaName =
          q.hotelArea?.hotel_area_name ||
          q.hotel_area?.hotel_area_name ||
          resolved.areaName ||
          "";

        const depId = Number(
          q.department?.id ||
          q.department_id ||
          q.hotelArea?.department?.id ||
          0
        );
        if (depName && depId > 0) {
          depNameToId.set(depName.toUpperCase(), depId);
        }

        if (
          !depName || !areaName ||
          depName.toUpperCase() === "GENERAL" ||
          areaName.toUpperCase() === "GENERAL AREA"
        ) return;

        if (!depMap.has(depName)) depMap.set(depName, new Map());
        const areaMap = depMap.get(depName)!;
        if (!areaMap.has(areaName)) areaMap.set(areaName, []);

        areaMap.get(areaName)!.push({
          sNo: idx + 1,
          department: depName,
          areaOfAudit: areaName,
          standard: q.title || q.question || "Standard Audit Question",
          answer: "Yes",
          comment: "-",
          score: "1/1",
        });
      });
    }

    beforeAfterPhotosByArea.forEach((_photos, baAreaId) => {
      const resolved = getAreaAndDept(baAreaId);
      if (resolved.departmentName && resolved.departmentName !== "GENERAL") {
        if (!depMap.has(resolved.departmentName)) {
          depMap.set(resolved.departmentName, new Map());
        }
        const areaMap = depMap.get(resolved.departmentName)!;
        if (!areaMap.has(resolved.areaName)) {
          areaMap.set(resolved.areaName, []);
        }
      }
    });

    // Ensure all Not Applicable departments are added to depMap so they display in Brand Standards
    rawNaDepts.forEach((item: any) => {
      const dId = Number(item.department_id ?? item.department?.id ?? item.dept_id ?? item.id);
      const dName = String(
        item.department?.department_name ||
        item.department_name ||
        (dId > 0 && deptIdToNameMap?.get(dId)) ||
        (dId > 0 && KNOWN_DEPT_ID_MAP[dId]) ||
        ""
      ).trim().toUpperCase();
      if (dName && dName !== "GENERAL") {
        if (dId > 0) depNameToId.set(dName, dId);
        if (!depMap.has(dName)) {
          depMap.set(dName, new Map());
        }
      }
    });

    if (depMap.size === 0) return fallback.brandStandards || [];

    const result: BrandStandardDepartmentGroup[] = [];
    depMap.forEach((areas, depName) => {
      const depNameUpper = depName.toUpperCase();
      const depId = depNameToId.get(depNameUpper);
      const isNA =
        naDeptMapByName.has(depNameUpper) ||
        (depId !== undefined && naDeptMapById.has(depId));
      const naReason =
        (depId !== undefined && naDeptMapById.get(depId)) ||
        naDeptMapByName.get(depNameUpper) ||
        "This department is not applicable for this audit.";

      const areaGroups: BrandStandardAreaGroup[] = [];
      let depTotalQuestions = 0;
      let depEarnedQuestions = 0;

      areas.forEach((qItems, aName) => {
        depTotalQuestions += qItems.length;
        const earned = qItems.filter((q) => q.answer === "Yes").length;
        depEarnedQuestions += earned;
        const pct = qItems.length > 0 ? Math.round((earned / qItems.length) * 100) : 100;

        const matchedAreaEntry = Array.from(beforeAfterPhotosByArea.entries()).find(([aId]) => {
          const resolved = getAreaAndDept(aId);
          return resolved.areaName.toLowerCase() === aName.toLowerCase();
        });
        const areaPhotos = matchedAreaEntry ? matchedAreaEntry[1] : [];

        areaGroups.push({
          areaName: aName,
          areaScoreText: isNA
            ? "N/A"
            : qItems.length > 0
              ? `Total Score: ${earned} / ${qItems.length} (${pct}%)`
              : "Total Score: 0 / 0",
          beforeImages: areaPhotos.map((p) => p.before).filter(Boolean).slice(0, 2),
          afterImages: areaPhotos.map((p) => p.after).filter(Boolean).slice(0, 2),
          beforeAfterDescription: areaPhotos[0]?.comment || undefined,
          questions: isNA ? [] : qItems,
          summaries: isNA ? undefined : (areaSummariesMap.get(aName) || (qItems.length > 0 ? [
            {
              label: "Summary:",
              text: `Audit standards were verified across ${qItems.length} compliance checkpoints in ${aName}.`,
            },
          ] : undefined)),
        });
      });

      const depPct = depTotalQuestions > 0 ? Math.round((depEarnedQuestions / depTotalQuestions) * 100) : 100;
      result.push({
        departmentId: depId,
        departmentName: depName,
        departmentScoreText: isNA ? "N/A" : `Total Score: ${depEarnedQuestions} / ${depTotalQuestions} (${depPct}%)`,
        isNotApplicable: isNA,
        naReason: isNA ? naReason : undefined,
        areas: areaGroups,
      });
    });

    return result.filter(
      (dep) =>
        dep.departmentName &&
        dep.departmentName.toUpperCase() !== "GENERAL" &&
        (dep.isNotApplicable || dep.areas.length > 0)
    ).map((dep) => ({
      ...dep,
      areas: dep.areas.filter(
        (a) => a.areaName && a.areaName.toUpperCase() !== "GENERAL AREA"
      ),
    })).filter((dep) => dep.isNotApplicable || dep.areas.length > 0);
  })();

  // 8. Non-compliance counts
  const nonComplianceCounts: NonComplianceRow[] = (() => {
    if (brandStandards && brandStandards.length > 0) {
      return brandStandards.map((dep) => {
        if (dep.isNotApplicable) {
          return {
            department: dep.departmentName,
            isNotApplicable: true,
            departmentTotal: {
              previousAudit: "-",
              currentAudit: "N/A",
              change: "-",
            },
            areas: dep.areas.map((a) => ({
              areaName: a.areaName,
              previousAudit: "-",
              currentAudit: "N/A",
              change: "-",
            })),
          };
        }

        let depFails = 0;
        const areas = dep.areas.map((a) => {
          const fails = a.questions.filter((q) => q.answer === "No").length;
          depFails += fails;
          return {
            areaName: a.areaName,
            previousAudit: "-",
            currentAudit: fails,
            change: "-",
          };
        });

        return {
          department: dep.departmentName,
          isNotApplicable: false,
          departmentTotal: {
            previousAudit: "-",
            currentAudit: depFails,
            change: "-",
          },
          areas,
        };
      });
    }

    const combinedDeps = new Map<string, any>();
    [...top5, ...low5].forEach((d: any) => {
      const dName = String(d.department_name || d.name || "Department").toUpperCase();
      if (!combinedDeps.has(dName)) combinedDeps.set(dName, d);
    });

    if (combinedDeps.size > 0) {
      return Array.from(combinedDeps.values()).map((d: any) => {
        const dName = String(d.department_name || d.name || "Department").toUpperCase();
        const falseCount = Number(d.false_count ?? 0);
        return {
          department: dName,
          departmentTotal: {
            previousAudit: "-",
            currentAudit: falseCount,
            change: "-",
          },
          areas: [
            {
              areaName: dName,
              previousAudit: "-",
              currentAudit: falseCount,
              change: "-",
            },
          ],
        };
      });
    }

    return fallback.nonComplianceCounts || [];
  })();

  // 9. Department Score Breakdown
  const scoreBreakdowns: ScoreBreakdownRow[] = (() => {
    if (brandStandards && brandStandards.length > 0) {
      return brandStandards.map((dep) => {
        if (dep.isNotApplicable) {
          return {
            department: dep.departmentName,
            isNotApplicable: true,
            departmentScore: {
              previousAudit: "-",
              currentAudit: "N/A",
              change: "-",
            },
            areas: dep.areas.map((a) => ({
              areaName: a.areaName,
              previousAudit: "-",
              currentAudit: "N/A",
              change: "-",
            })),
          };
        }

        let depTotal = 0;
        let depEarned = 0;
        const areas = dep.areas.map((a) => {
          const qCount = a.questions.length;
          const earned = a.questions.filter((q) => q.answer === "Yes").length;
          depTotal += qCount;
          depEarned += earned;
          const scoreText =
            qCount > 0
              ? `${Math.round((earned / qCount) * 100)}% (${earned}/${qCount})`
              : "-";
          return {
            areaName: a.areaName,
            previousAudit: "-",
            currentAudit: scoreText,
            change: "-",
          };
        });

        const depScoreText =
          depTotal > 0
            ? `${Math.round((depEarned / depTotal) * 100)}% (${depEarned}/${depTotal})`
            : "100%";
        return {
          department: dep.departmentName,
          isNotApplicable: false,
          departmentScore: {
            previousAudit: "-",
            currentAudit: depScoreText,
            change: "-",
          },
          areas,
        };
      });
    }

    const combinedDeps = new Map<string, any>();
    [...top5, ...low5].forEach((d: any) => {
      const dName = String(d.department_name || d.name || "Department").toUpperCase();
      if (!combinedDeps.has(dName)) combinedDeps.set(dName, d);
    });

    if (combinedDeps.size > 0) {
      return Array.from(combinedDeps.values()).map((d: any) => {
        const dName = String(d.department_name || d.name || "Department").toUpperCase();
        const perfVal = Math.round(Number(d.performance ?? 100) * 10) / 10;
        const trues = Number(d.true_count ?? 0);
        const totalQ = trues + Number(d.false_count ?? 0);
        return {
          department: dName,
          departmentScore: {
            previousAudit: "-",
            currentAudit: `${perfVal}% (${trues}/${totalQ || trues || 1})`,
            change: "-",
          },
          areas: [
            {
              areaName: dName,
              previousAudit: "-",
              currentAudit: `${perfVal}% (${trues}/${totalQ || trues || 1})`,
              change: "-",
            },
          ],
        };
      });
    }

    return fallback.scoreBreakdowns || [];
  })();

  const formatDateSafe = (dtStr?: string) => {
    if (!dtStr) return "-";
    try {
      return new Date(dtStr).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dtStr;
    }
  };

  // Construct formatted hotel address
  const addressParts = [
    hotel.address,
    hotel.city,
    hotel.state,
    hotel.country,
  ]
    .filter(Boolean)
    .map((s) => String(s).trim())
    .filter(Boolean);

  const hotelAddress =
    addressParts.length > 0
      ? addressParts.join(", ")
      : (hotel.address || fallback.hotelAddress || "Anna Nagar, Chennai");

  // Resolve GM Name correctly
  const resolvedGmName =
    hotel.gm_name ||
    hotel.general_manager ||
    hotel.gm ||
    hotel.admin?.name ||
    hotel.user?.name ||
    hotel.owner?.name ||
    audit.gm_name ||
    audit.general_manager ||
    audit.gm ||
    audit.user?.name ||
    apiData.gm_name ||
    apiData.gm ||
    apiData.general_manager ||
    (fallback.gmName && fallback.gmName !== "Chennai, India" ? fallback.gmName : "Ali Alqarni");

  const resolvedAuditRound =
    audit.round ||
    audit.audit_round ||
    audit.round_no ||
    apiData.round ||
    apiData.audit_round ||
    fallback.auditRound ||
    "Round 1";

  return {
    propertyName: hotel.name || fallback.propertyName,
    checkInDate: formatDateSafe(audit.check_in_date) || fallback.checkInDate,
    checkOutDate: formatDateSafe(audit.check_out_date) || fallback.checkOutDate,
    auditId: `SMART-${audit.id || fallback.auditId}`,
    auditRound: String(resolvedAuditRound),
    hotelAddress,
    gmName: resolvedGmName,
    overallScore: overallScoreCalc,
    overallLabel: overallScoreCalc >= 80 ? "STRONG PERFORMANCE" : "MODERATE PERFORMANCE",
    starRating: starRatingCalc,
    benchmarkScore: fallback.benchmarkScore,
    vsPreviousDelta: fallback.vsPreviousDelta,
    dimensions,
    keyStrengths:
      perf.strength && perf.strength.length > 3
        ? [perf.strength]
        : fallback.keyStrengths,
    opportunities:
      perf.areas_for_improvement && perf.areas_for_improvement.length > 3
        ? [perf.areas_for_improvement]
        : fallback.opportunities,
    topPerformingAreas,
    improvementPriorities,
    rankings: fallback.rankings,
    executiveInsightParagraphs: fallback.executiveInsightParagraphs,
    executiveSummary,
    starEmployees,
    nonComplianceCounts,
    scoreBreakdowns,
    brandStandards,
    scenarios,
  };
}

function OverallScoreGauge({
  score,
  label,
  starRating,
}: {
  score: number;
  label: string;
  starRating: number;
}) {
  const clamped = Math.max(0, Math.min(100, score));
  const angleRad = Math.PI - (clamped / 100) * Math.PI;
  const cx = 110;
  const cy = 105;
  const r = 80;
  const markerX = cx + r * Math.cos(angleRad);
  const markerY = cy - r * Math.sin(angleRad);
  const needleInnerX = cx + (r - 14) * Math.cos(angleRad);
  const needleInnerY = cy - (r - 14) * Math.sin(angleRad);
  const needleOuterX = cx + (r + 12) * Math.cos(angleRad);
  const needleOuterY = cy - (r + 12) * Math.sin(angleRad);

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 220 130" className="w-full max-w-[230px] overflow-visible">
        <defs>
          <linearGradient id="saudiOverallArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="30%" stopColor="#f97316" />
            <stop offset="55%" stopColor="#eab308" />
            <stop offset="80%" stopColor="#84cc16" />
            <stop offset="100%" stopColor="#16a34a" />
          </linearGradient>
        </defs>

        <path
          d="M 30 105 A 80 80 0 0 1 190 105"
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="22"
          strokeLinecap="butt"
        />
        <path
          d="M 30 105 A 80 80 0 0 1 190 105"
          fill="none"
          stroke="url(#saudiOverallArcGrad)"
          strokeWidth="20"
          strokeLinecap="butt"
        />
        <path
          d="M 46 105 A 64 64 0 0 1 174 105"
          fill="none"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.5"
        />

        <text x="14" y="114" fill="#cbd5e1" fontSize="10" fontWeight="600" textAnchor="middle">
          0
        </text>
        <text x="41" y="42" fill="#cbd5e1" fontSize="10" fontWeight="600" textAnchor="middle">
          25
        </text>
        <text x="110" y="14" fill="#cbd5e1" fontSize="10" fontWeight="600" textAnchor="middle">
          50
        </text>
        <text x="179" y="42" fill="#cbd5e1" fontSize="10" fontWeight="600" textAnchor="middle">
          75
        </text>
        <text x="206" y="114" fill="#cbd5e1" fontSize="10" fontWeight="600" textAnchor="middle">
          100
        </text>

        <line
          x1={needleInnerX}
          y1={needleInnerY}
          x2={needleOuterX}
          y2={needleOuterY}
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx={markerX} cy={markerY} r="4.5" fill="#ffffff" stroke="#0a193d" strokeWidth="1.5" />

        <text x="110" y="94" fill="#ffffff" fontSize="36" fontWeight="800" textAnchor="middle">
          {clamped}
          <tspan fontSize="20" fontWeight="700">
            %
          </tspan>
        </text>
        <text
          x="110"
          y="114"
          fill="#ffffff"
          fontSize="9.5"
          fontWeight="700"
          letterSpacing="0.6"
          textAnchor="middle"
        >
          {label}
        </text>
      </svg>

      <div className="mt-1 flex items-center gap-1">
        {Array.from({ length: 5 }).map((_, idx) => {
          const filled = idx < starRating;
          return (
            <Star
              key={idx}
              className={`h-4 w-4 ${
                filled ? "fill-[#f59e0b] text-[#f59e0b]" : "text-[#f59e0b]"
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

function DimensionArcGauge({ score, color }: { score: number; color: string }) {
  const clamped = Math.max(0, Math.min(100, score));
  const r = 36;
  const circumference = 2 * Math.PI * r;
  const arcLength = circumference * (240 / 360);
  const filledLength = (clamped / 100) * arcLength;

  return (
    <div className="relative flex items-center justify-center my-1.5">
      <svg viewBox="0 0 100 84" className="w-24 h-20">
        <circle
          cx="50"
          cy="48"
          r={r}
          fill="none"
          stroke="#d1d5db"
          strokeWidth="10"
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="butt"
          transform="rotate(150 50 48)"
        />
        <circle
          cx="50"
          cy="48"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeDasharray={`${filledLength} ${circumference}`}
          strokeLinecap="butt"
          transform="rotate(150 50 48)"
        />
        <text x="50" y="53" textAnchor="middle" fill={color} fontSize="20" fontWeight="800">
          {clamped}
          <tspan fontSize="11" fontWeight="700">
            %
          </tspan>
        </text>
      </svg>
    </div>
  );
}

function DimensionIcon({ type, color }: { type: SaudiDimension["icon"]; color: string }) {
  return (
    <div
      className="h-9 w-9 rounded-full text-white flex items-center justify-center shrink-0 shadow-xs"
      style={{ backgroundColor: color }}
    >
      {type === "operational" && <Settings className="h-5 w-5" />}
      {type === "shi" && (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white" aria-hidden="true">
          <path d="M12 8.2c-.8-2.6-3.1-4.1-6.2-3.7 1.7.7 3 1.9 3.8 3.6-2-.6-4.1-.2-5.8 1.2 1.9-.2 3.7.3 5.1 1.4-1.3.4-2.4 1.3-3.1 2.5 1.3-.7 2.8-.9 4.2-.6-.2 2.4-.5 4.8-1 7.1h2.4c-.3-2.3-.3-4.7-.1-7.1 1.4-.3 2.9-.1 4.2.6-.7-1.2-1.8-2.1-3.1-2.5 1.4-1.1 3.2-1.6 5.1-1.4-1.7-1.4-3.8-1.8-5.8-1.2.8-1.7 2.1-2.9 3.8-3.6-3.1-.4-5.4 1.1-6.2 3.7z" />
          <path d="M6.5 20.5c3.5-1.1 7.5-1.1 11 0v1c-3.5-.9-7.5-.9-11 0v-1z" />
        </svg>
      )}
      {type === "ces" && (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white" aria-hidden="true">
          <path d="M12 3.2l.6 1.5h-1.2L12 3.2z" />
          <path d="M8.5 9.5a3.5 3.5 0 0 1 7 0H8.5z" />
          <path d="M4.5 7.5l.8-1.6.8 1.6v11H4.5v-11z" />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M7 10.2h10v8.3h2.2v1.3H4.8v-1.3H7v-8.3zm3.6 8.3v-3.1a1.4 1.4 0 0 1 2.8 0v3.1h-2.8zm-2-5.8h1.3v1.6H8.6v-1.6zm5.5 0h1.3v1.6h-1.3v-1.6z"
          />
        </svg>
      )}
      {type === "eei" && <Heart className="h-4.5 w-4.5 stroke-[2.2]" />}
    </div>
  );
}

function RankingIcon({ type, color }: { type: SaudiRankingItem["icon"]; color: string }) {
  const Icon = type === "city" ? MapPin : Building2;
  return <Icon className="h-6 w-6 shrink-0" style={{ color }} />;
}

const CommentCell: React.FC<{ comment?: string }> = ({ comment }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!comment || comment.trim() === "" || comment.trim() === "-") {
    return <span className="text-slate-400">-</span>;
  }

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        setIsExpanded((prev) => !prev);
      }}
      className="cursor-pointer select-none text-center py-0.5"
      title={isExpanded ? "Click to collapse" : "Click to view full comment"}
    >
      <div
        className={`${
          isExpanded ? "whitespace-pre-line" : "line-clamp-2"
        } text-center text-slate-700 leading-snug mx-auto max-w-[240px] transition-all`}
      >
        {comment}
      </div>
    </div>
  );
};

interface SaudiReportProps {
  data?: SaudiReportData;
  auditId?: number | string;
}

export const SaudiReport: React.FC<SaudiReportProps> = ({
  data: initialData,
  auditId: propAuditId,
}) => {
  const { auditId: routeAuditId } = useParams<{ auditId?: string }>();
  const [searchParams] = useSearchParams();
  const queryAuditId = searchParams.get("audit_id") || searchParams.get("id");

  const effectiveAuditId = propAuditId || routeAuditId || queryAuditId || "1";

  const [reportData, setReportData] = useState<SaudiReportData>(
    initialData || DEFAULT_SAUDI_REPORT_DATA
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [, setApiError] = useState<string | null>(null);
  const [attachmentModal, setAttachmentModal] = useState<{
    isOpen: boolean;
    items: QuestionMediaAttachment[];
    currentIndex: number;
    title?: string;
  } | null>(null);

  const openMediaModal = (items: QuestionMediaAttachment[], index: number = 0, title?: string) => {
    if (!items || items.length === 0) return;
    setAttachmentModal({
      isOpen: true,
      items,
      currentIndex: Math.max(0, Math.min(index, items.length - 1)),
      title,
    });
  };
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [isExportingFullPdf, setIsExportingFullPdf] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<string | null>(null);

  const TRANSPARENT_PLACEHOLDER =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAFFF5ErkJggg==";

  const handleDownloadSmartPdf = async () => {
    try {
      setIsExportingPdf(true);

      const targetEl = document.getElementById("top-card");
      if (!targetEl) {
        return;
      }

      // Render Section 1 (TOP SMART card) to high-res PNG via html-to-image
      const dataUrl = await toPng(targetEl, {
        cacheBust: false,
        backgroundColor: "#f1f5f9",
        pixelRatio: 2,
        skipFonts: true,
        imagePlaceholder: TRANSPARENT_PLACEHOLDER,
        filter: (node) => {
          if (node instanceof HTMLElement && node.classList?.contains("print-ignore")) {
            return false;
          }
          return true;
        },
      });

      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to load converted PNG"));
      });

      // Compact 1-page PDF: Page dimensions match the exact card aspect ratio with zero wasted margins
      const pdfWidth = 297; // mm (standard landscape width)
      const pdfHeight = (img.naturalHeight * pdfWidth) / img.naturalWidth;
      const orientation = pdfWidth >= pdfHeight ? "landscape" : "portrait";

      const pdf = new jsPDF({
        orientation,
        unit: "mm",
        format: [pdfWidth, pdfHeight],
      });

      pdf.addImage(dataUrl, "PNG", 0, 0, pdfWidth, pdfHeight, undefined, "FAST");

      const safeHotelName = (reportData.propertyName || "Hotel").replace(/[^a-zA-Z0-9_-]/g, "_");
      pdf.save(`SMART_Saudi_Performance_Report_${effectiveAuditId}_${safeHotelName}.pdf`);
    } catch (err: any) {
      console.error("PDF generation error:", err);
      alert("Error generating PDF: " + (err?.message || "Unknown error"));
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDownloadFullReportPdf = async () => {
    try {
      setIsExportingFullPdf(true);
      setExportProgress("Preparing...");

      const sectionConfigs: { id: string; name: string; bg: string }[] = [
        { id: "top-card", name: "SMART Overview", bg: "#f1f5f9" },
        { id: "executive-summary", name: "Executive Summary", bg: "#ffffff" },
        { id: "star-employee", name: "Star Employee", bg: "#ffffff" },
        { id: "non-compliance", name: "Non-Compliance", bg: "#ffffff" },
        { id: "score-breakdown", name: "Score Breakdown", bg: "#ffffff" },
        { id: "brand-standards", name: "Brand Standards", bg: "#ffffff" },
        { id: "scenarios", name: "Scenarios", bg: "#ffffff" },
        { id: "report-footer", name: "Legal Footer", bg: "#12396e" },
      ];

      // Collect all present, visible section elements
      const validSections: { el: HTMLElement; name: string; bg: string }[] = [];
      for (const config of sectionConfigs) {
        const el = document.getElementById(config.id);
        if (el && el.offsetHeight > 0) {
          validSections.push({ el, name: config.name, bg: config.bg });
        }
      }

      if (validSections.length === 0) {
        alert("No visible report sections found to export.");
        return;
      }

      let pdf: jsPDF | null = null;
      const pdfWidth = 297; // mm standard landscape width

      for (let i = 0; i < validSections.length; i++) {
        const { el, name, bg } = validSections[i];
        setExportProgress(`Capturing ${i + 1}/${validSections.length}: ${name}`);

        try {
          const dataUrl = await toPng(el, {
            cacheBust: false,
            backgroundColor: bg,
            pixelRatio: 2,
            skipFonts: true,
            imagePlaceholder: TRANSPARENT_PLACEHOLDER,
            filter: (node) => {
              if (node instanceof HTMLElement && node.classList?.contains("print-ignore")) {
                return false;
              }
              return true;
            },
          });

          const img = new Image();
          img.src = dataUrl;
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error(`Failed to load PNG for ${name}`));
          });

          const pdfHeight = (img.naturalHeight * pdfWidth) / img.naturalWidth;
          const orientation = pdfWidth >= pdfHeight ? "landscape" : "portrait";

          if (!pdf) {
            pdf = new jsPDF({
              orientation,
              unit: "mm",
              format: [pdfWidth, pdfHeight],
            });
            pdf.addImage(dataUrl, "PNG", 0, 0, pdfWidth, pdfHeight, undefined, "FAST");
          } else {
            pdf.addPage([pdfWidth, pdfHeight], orientation);
            pdf.addImage(dataUrl, "PNG", 0, 0, pdfWidth, pdfHeight, undefined, "FAST");
          }
        } catch (sectionErr) {
          console.warn(`Could not capture section "${name}", skipping to next:`, sectionErr);
        }
      }

      if (pdf) {
        setExportProgress("Saving PDF...");
        const safeHotelName = (reportData.propertyName || "Hotel").replace(/[^a-zA-Z0-9_-]/g, "_");
        pdf.save(`Complete_SMART_Saudi_Report_${effectiveAuditId}_${safeHotelName}.pdf`);
      } else {
        alert("Unable to generate PDF document.");
      }
    } catch (err: any) {
      console.error("Full Report PDF generation error:", err);
      alert("Error generating Full Report PDF: " + (err?.message || "Unknown error"));
    } finally {
      setIsExportingFullPdf(false);
      setExportProgress(null);
    }
  };

  useEffect(() => {
    if (!attachmentModal?.isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAttachmentModal(null);
      } else if (e.key === "ArrowLeft" && attachmentModal.items.length > 1) {
        setAttachmentModal((prev) =>
          prev
            ? {
                ...prev,
                currentIndex:
                  (prev.currentIndex - 1 + prev.items.length) %
                  prev.items.length,
              }
            : null
        );
      } else if (e.key === "ArrowRight" && attachmentModal.items.length > 1) {
        setAttachmentModal((prev) =>
          prev
            ? {
                ...prev,
                currentIndex: (prev.currentIndex + 1) % prev.items.length,
              }
            : null
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [attachmentModal]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setApiError(null);

    const cleanAuditId = String(effectiveAuditId).replace(/^smart-?/i, "").trim() || "1";

    auditReportService
      .showReport(cleanAuditId)
      .then(async (res: any) => {
        if (!isMounted) return;
        const payload = res?.data || res;

        let areaLookupMap: Map<number, { areaName: string; departmentName: string }> | undefined;
        let deptIdToName: Map<number, string> | undefined;
        try {
          const [areasRes, deptsRes] = await Promise.all([
            departmentService.getHotelAreas(),
            departmentService.getDepartments(),
          ]);
          const areasArr = Array.isArray(areasRes) ? areasRes : (areasRes?.data || []);
          const deptsArr = Array.isArray(deptsRes) ? deptsRes : (deptsRes?.data || []);

          deptIdToName = new Map<number, string>();
          deptsArr.forEach((d: any) => {
            deptIdToName!.set(Number(d.id), String(d.department_name || d.name || "").toUpperCase());
          });

          areaLookupMap = new Map();
          areasArr.forEach((area: any) => {
            const areaId = Number(area.id);
            const areaName = String(area.hotel_area_name || area.name || "").toUpperCase();
            const deptId = Number(area.department_id || area.department?.id || 0);
            const deptName =
              area.department?.department_name?.toUpperCase() ||
              area.department_name?.toUpperCase() ||
              deptIdToName!.get(deptId) ||
              "";
            if (areaId && areaName && deptName) {
              areaLookupMap!.set(areaId, { areaName, departmentName: deptName });
            }
          });
        } catch (e) {
          console.warn("Could not fetch hotel areas/departments for lookup:", e);
        }

        const mapped = mapShowReportToSaudiReportData(payload, DEFAULT_SAUDI_REPORT_DATA, areaLookupMap, deptIdToName);
        setReportData(mapped);
      })
      .catch((err: any) => {
        if (!isMounted) return;
        console.warn("Failed to fetch show_report API, using default/cached data:", err);
        setApiError(err?.message || "Could not load live audit report data. Showing default report.");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [effectiveAuditId]);

  const data = reportData;
  const metaItems = [
    { label: "Property Name:", value: data.propertyName, icon: Building2 },
    { label: "Check In Date:", value: data.checkInDate, icon: Calendar },
    { label: "Check Out Date:", value: data.checkOutDate, icon: CalendarCheck },
    {
      label: "Audit ID / Round:",
      value: data.auditRound ? `${data.auditId} (${data.auditRound})` : data.auditId,
      icon: ClipboardList,
    },
    { label: "Hotel Address:", value: data.hotelAddress, icon: MapPin },
    { label: "GM Name:", value: data.gmName, icon: User },
  ];

  const sectionAnchors = [
    { id: "top-card", label: "SMART™ Overview" },
    { id: "executive-summary", label: "Executive Summary" },
    { id: "star-employee", label: "Star Employee" },
    { id: "non-compliance", label: "Non-Compliance Counts" },
    { id: "score-breakdown", label: "Score Breakdown" },
    { id: "brand-standards", label: "Brand Standards" },
    { id: "scenarios", label: "Scenarios" },
  ];

  const handleScrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  return (
    <div className="w-full max-w-[1360px] mx-auto space-y-4 px-3 sm:px-4 pb-12 font-sans text-slate-900">
      {/* Print Stylesheet: ensures ONLY #top-card is printed in compact landscape with perfect alignment, no scrollbars */}
      <style>{`
        /* Hide all scrollbars in screen, canvas captures, and print */
        .no-scrollbar,
        .overflow-x-auto,
        [class*="overflow-x-auto"],
        .overflow-y-auto {
          scrollbar-width: none !important;
          -ms-overflow-style: none !important;
        }
        .no-scrollbar::-webkit-scrollbar,
        .overflow-x-auto::-webkit-scrollbar,
        [class*="overflow-x-auto"]::-webkit-scrollbar,
        .overflow-y-auto::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }

        @media print {
          @page {
            size: landscape;
            margin: 0 !important;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            background: #f1f5f9 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body > div,
          .w-full,
          [class*="max-w-"] {
            max-width: 100% !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          nav,
          .print-ignore,
          #executive-summary,
          #star-employee,
          #non-compliance,
          #score-breakdown,
          #brand-standards,
          #scenarios,
          footer,
          [role="dialog"] {
            display: none !important;
          }
          #top-card {
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            box-sizing: border-box !important;
            page-break-after: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      {/* Live API Loading or Status Indicator */}
      {loading && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2 text-xs text-blue-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-[#16367a]" />
            <span>Loading live Saudi audit report from server for Audit #{effectiveAuditId}...</span>
          </div>
        </div>
      )}

      {/* Quick Jump & Action Bar */}
      <nav
        aria-label="Report Sections"
        className="sticky top-1.5 z-40 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl px-3 py-2 shadow-sm flex items-center justify-between gap-3 overflow-x-auto print:hidden"
      >
        <div className="flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-[#0a193d] shrink-0 pl-1">
            Sections:
          </span>
          <div className="flex items-center gap-1 shrink-0 overflow-x-auto">
            {sectionAnchors.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleScrollToSection(s.id)}
                className="px-2.5 py-1 text-xs font-semibold rounded-md text-slate-600 hover:text-[#0a193d] hover:bg-slate-100 transition whitespace-nowrap cursor-pointer"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Download Full Report PDF (All Exact Sections) */}
        <button
          type="button"
          onClick={handleDownloadFullReportPdf}
          disabled={isExportingFullPdf}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-[#16367a] bg-[#16367a] hover:bg-[#0f2756] text-white transition shadow-xs cursor-pointer disabled:opacity-50 shrink-0"
          title="Download Complete Saudi Audit Report with all sections in their exact UI design as PDF"
        >
          {isExportingFullPdf ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
              <span>{exportProgress || "Generating Full PDF..."}</span>
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5 text-white stroke-[2.2]" />
              <span>Download Full Report PDF</span>
            </>
          )}
        </button>
      </nav>

      {/* ========================================================================= */}
      {/* 1. TOP CARD: SMART™ SAUDI OVERVIEW REPORT                                */}
      {/* ========================================================================= */}
      <section
        id="top-card"
          className="w-full bg-[#f1f5f9] border border-[#cbd5e1] rounded-2xl shadow-lg overflow-hidden font-sans text-slate-900"
        >
          {/* Top Title & Brand Banner */}
          <header className="bg-white px-5 py-3 border-b border-[#d8e0ec] flex flex-wrap items-center justify-between gap-4">
          <div className="shrink-0 min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="text-xl sm:text-2xl md:text-[28px] font-extrabold tracking-tight text-[#0a193d] uppercase leading-tight whitespace-nowrap shrink-0">
                SMART™ PROPERTY PERFORMANCE REPORT
              </h1>
              <button
                type="button"
                onClick={handleDownloadSmartPdf}
                disabled={isExportingPdf}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-slate-800 transition shadow-2xs cursor-pointer disabled:opacity-50 print-ignore shrink-0"
                title="Download TOP SMART™ Property Performance Report as PDF"
              >
                {isExportingPdf ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-600" />
                    <span>PDF...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5 text-slate-700 stroke-[2.2]" />
                    <span>PDF</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#15803d] mt-0.5">
              A Comprehensive View of Hospitality Excellence
            </p>
          </div>

          {/* Exact Hospitality Mystery Audit Professionals Logo - Pure Vector SVG */}
          <div className="flex items-center gap-2.5 shrink-0">
            <HospitalityBrandLogo className="h-10 sm:h-12 w-auto shrink-0" />
          </div>
        </header>

        {/* Metadata Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 px-5 py-3">
          {metaItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center gap-2.5 rounded-xl border border-[#cfd8e6] bg-white px-3 py-2 shadow-2xs"
              >
                <div className="h-8 w-8 rounded-full bg-[#0a193d] text-white flex items-center justify-center shrink-0">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium text-slate-600 leading-tight">
                    {item.label}
                  </p>
                  <p className="text-xs font-bold text-[#0f172a] truncate mt-0.5" title={String(item.value)}>
                    {item.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Overall Score + Four Dimensions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 px-5 pb-3.5 pt-1">
          {/* Overall SMART Score Card */}
          <div className="lg:col-span-4 rounded-2xl bg-gradient-to-br from-[#07163b] via-[#0b1f52] to-[#081942] text-white p-4 flex flex-col justify-between shadow-md">
            <h2 className="text-center text-xs sm:text-sm font-bold tracking-wider uppercase text-white">
              OVERALL SMART™ SCORE
            </h2>

            <div className="mt-2 grid grid-cols-1 sm:grid-cols-12 items-center gap-3">
              <div className="sm:col-span-7">
                <OverallScoreGauge
                  score={data.overallScore}
                  label={data.overallLabel}
                  starRating={data.starRating}
                />
              </div>

              <div className="sm:col-span-5 rounded-xl border border-white/25 bg-white/5 px-3 py-3 text-center flex flex-col justify-between h-full">
                <div>
                  <p className="text-[10.5px] text-slate-200 leading-tight">Benchmark</p>
                  <p className="text-xl font-extrabold text-white mt-0.5">
                    {data.benchmarkScore}%
                  </p>
                </div>

                <div className="border-t border-white/25 my-2.5" />

                <div>
                  <div className="flex items-center justify-center gap-1 text-xl font-extrabold text-white">
                    <span className="text-[#22c55e] text-sm">▲</span>
                    <span>{data.vsPreviousDelta}</span>
                  </div>
                  <p className="text-[10.5px] text-slate-200 leading-tight mt-0.5">
                    vs Previous Audit
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* The Four SMART Performance Dimensions */}
          <div className="lg:col-span-8 rounded-2xl border border-[#cfd8e6] bg-white px-3.5 pb-3.5 pt-2 shadow-xs relative mt-2 lg:mt-0">
            <div className="flex justify-center -mt-5 mb-2">
              <span className="inline-block rounded-full bg-[#0a193d] px-6 py-1 text-[10px] sm:text-[11px] font-bold tracking-wider text-white uppercase shadow-xs">
                THE FOUR SMART™ PERFORMANCE DIMENSIONS
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 pt-1">
              {data.dimensions.map((dim) => (
                <div
                  key={dim.key}
                  className="flex flex-col items-center text-center px-1.5 border-r last:border-r-0 border-slate-100 justify-between h-full"
                >
                  <div className="flex items-center gap-2 w-full justify-center min-h-[44px]">
                    <DimensionIcon type={dim.icon} color={dim.color} />
                    <h3
                      className="text-[10px] font-extrabold uppercase leading-tight text-left"
                      style={{ color: dim.color }}
                    >
                      {dim.title}
                    </h3>
                  </div>

                  <div className="my-1 flex items-center justify-center">
                    <DimensionArcGauge score={dim.score} color={dim.color} />
                  </div>

                  <div className="min-h-[28px] flex items-center justify-center w-full px-1">
                    <p
                      className="text-[10px] font-extrabold uppercase leading-tight text-center"
                      style={{ color: dim.color }}
                    >
                      {dim.statusLabel}
                    </p>
                  </div>

                  <div className="min-h-[44px] flex items-start justify-center w-full px-1 mt-1">
                    <p className="text-[10px] text-slate-600 leading-snug text-center">
                      {dim.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Middle Row: Hospitality Intelligence Insights (Left) + Top Performing Areas & Improvement Priorities (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 px-5 pb-3.5">
          {/* Left: Hospitality Intelligence Insights */}
          <div className="lg:col-span-6 rounded-2xl border border-[#cfd8e6] bg-white p-3.5 shadow-xs">
            <div className="flex items-center gap-2 mb-2.5">
              <div className="h-7 w-7 rounded-full bg-[#0a193d] text-white flex items-center justify-center shrink-0">
                <TrendingUp className="h-3.5 w-3.5" />
              </div>
              <h2 className="text-xs sm:text-sm font-bold text-[#0a193d] uppercase">
                HOSPITALITY INTELLIGENCE™ INSIGHTS
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <h3 className="text-[10px] font-extrabold text-[#15803d] uppercase text-center mb-1.5 tracking-wide">
                  KEY STRENGTHS
                </h3>
                <ul className="space-y-1">
                  {data.keyStrengths.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-1.5 rounded bg-[#f1f5f9] border border-[#e2e8f0] px-2.5 py-1 text-[11px] font-medium text-slate-800"
                    >
                      <ArrowUp className="h-3 w-3 text-[#15803d] shrink-0" />
                      <span className="truncate">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-[10px] font-extrabold text-[#dc2626] uppercase text-center mb-1.5 tracking-wide">
                  OPPORTUNITIES
                </h3>
                <ul className="space-y-1">
                  {data.opportunities.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-1.5 rounded bg-[#f1f5f9] border border-[#e2e8f0] px-2.5 py-1 text-[11px] font-medium text-slate-800"
                    >
                      <ArrowDown className="h-3 w-3 text-[#dc2626] shrink-0" />
                      <span className="truncate">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Right: Top Performing Areas & Improvement Priorities */}
          <div className="lg:col-span-6 rounded-2xl border border-[#cfd8e6] bg-white p-3.5 shadow-xs">
            <div className="flex items-center gap-2 mb-2.5">
              <div className="h-7 w-7 rounded-full bg-[#0a193d] text-white flex items-center justify-center shrink-0">
                <Trophy className="h-3.5 w-3.5" />
              </div>
              <h2 className="text-xs sm:text-sm font-bold text-[#0a193d] uppercase">
                TOP PERFORMING AREAS &amp; IMPROVEMENT PRIORITIES
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <h3 className="text-[10px] font-extrabold text-[#15803d] uppercase text-center mb-1.5 tracking-wide">
                  TOP PERFORMING AREAS
                </h3>
                <div className="rounded-lg border border-[#cfd8e6] overflow-hidden divide-y divide-slate-100">
                  {data.topPerformingAreas.map((area, idx) => (
                    <div
                      key={area.name}
                      className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] ${
                        idx % 2 === 0 ? "bg-[#f4f7fb]" : "bg-white"
                      }`}
                    >
                      <span className="font-semibold text-slate-800 text-[10px] sm:text-[10.5px] whitespace-nowrap leading-tight min-w-0">{area.name}</span>
                      <span className="font-bold text-[#15803d] shrink-0">{area.score}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-[10px] font-extrabold text-[#dc2626] uppercase text-center mb-1.5 tracking-wide">
                  IMPROVEMENT PRIORITIES
                </h3>
                <div className="rounded-lg border border-[#cfd8e6] overflow-hidden divide-y divide-slate-100">
                  {data.improvementPriorities.map((area, idx) => (
                    <div
                      key={area.name}
                      className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] ${
                        idx % 2 === 0 ? "bg-[#f4f7fb]" : "bg-white"
                      }`}
                    >
                      <span className="font-semibold text-slate-800 text-[10px] sm:text-[10.5px] whitespace-nowrap leading-tight min-w-0">{area.name}</span>
                      <span className="font-bold text-[#dc2626] shrink-0">{area.score}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Saudi Arabia Property Rankings (Left) + Executive Insight (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 px-5 pb-4">
          {/* Saudi Arabia Property Rankings */}
          <div className="lg:col-span-5 rounded-2xl border border-[#cfd8e6] bg-white p-3.5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center gap-2 mb-3 shrink-0">
              <div className="h-7 w-7 rounded-full bg-[#0a193d] text-white flex items-center justify-center shrink-0">
                <Trophy className="h-3.5 w-3.5" />
              </div>
              <h2 className="text-xs sm:text-sm font-bold text-[#0a193d] uppercase whitespace-nowrap">
                SAUDI ARABIA PROPERTY RANKINGS
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center my-auto py-1">
              {data.rankings.map((r) => (
                <div
                  key={r.label}
                  className="flex flex-col items-center px-1.5 py-1 border-r last:border-r-0 border-slate-100"
                >
                  <div className="flex items-center gap-1.5 justify-center">
                    <RankingIcon type={r.icon} color={r.color} />
                    <span className="text-[10.5px] font-semibold text-slate-700 leading-tight text-left">
                      {r.label}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1.5">Rank</span>
                  <span className="text-2xl font-extrabold leading-tight" style={{ color: r.color }}>
                    {r.rank}
                  </span>
                  <span className="text-[10px] text-slate-600 leading-tight mt-0.5">{r.total}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Executive Insight */}
          <div className="lg:col-span-7 rounded-2xl border border-[#cfd8e6] bg-white p-3.5 shadow-xs">
            <div className="flex items-center gap-2 pb-1.5 mb-2 border-b border-slate-100">
              <div className="h-7 w-7 rounded-full bg-[#0a193d] text-white flex items-center justify-center shrink-0">
                <Lightbulb className="h-3.5 w-3.5" />
              </div>
              <h2 className="text-xs sm:text-sm font-bold text-[#0a193d] uppercase">
                EXECUTIVE INSIGHT
              </h2>
            </div>
            <div className="space-y-1.5 text-[9.5px] sm:text-[10px] text-slate-700 leading-relaxed">
              {data.executiveInsightParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Footer Bar (Saudi Edition with subtle gold skyline accent) */}
        <footer className="bg-[#0a193d] text-white px-5 py-2.5 relative overflow-hidden flex flex-wrap items-center justify-between gap-3">
          <svg
            viewBox="0 0 600 40"
            className="pointer-events-none absolute right-24 bottom-0 h-8 w-auto opacity-30 fill-none stroke-[#d4af37]"
            strokeWidth="1.2"
            aria-hidden="true"
          >
            <path d="M0 39h55v-14h14v14h18V18l10-8 10 8v21h22v-24h16v24h20V10l8-6 8 6v29h24v-16h12v16h18V20h20v19h22V8l7 16v15h24v-12h15v12h30" />
          </svg>

          <div className="relative z-10 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-slate-200 shrink-0" />
            <div className="leading-tight">
              <p className="text-[10px] font-bold uppercase tracking-wider">PREPARED BY HMAP™</p>
              <p className="text-[9.5px] text-slate-300">Hospitality Mystery Audit Professionals</p>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-100">
            <Lock className="h-3.5 w-3.5 text-slate-200 shrink-0" />
            <span>CONFIDENTIAL &amp; PROPRIETARY</span>
          </div>

          <div className="relative z-10 text-right leading-tight">
            <p className="text-xs font-extrabold text-white">SMART Saudi Edition</p>
            <p className="text-[9.5px] text-slate-300">
              Elevating Hospitality Excellence in the Kingdom
            </p>
          </div>
        </footer>

        {/* Illustrative Sample Disclaimer */}
        <div className="bg-[#fefce8] border-t border-[#fde68a] px-4 py-1.5 text-center text-[10px] text-slate-700">
          <span className="font-bold text-slate-900">ILLUSTRATIVE SAMPLE ONLY:</span> Data, scores,
          positions and trends shown are for demonstration purposes only and do not represent actual
          HMAP client results.
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. SECTION: EXECUTIVE SUMMARY                                           */}
      {/* ========================================================================= */}
      {data.executiveSummary && (
        <section
          id="executive-summary"
          className="bg-white border border-[#cfd8e6] rounded-2xl shadow-sm p-6 space-y-6"
        >
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-xl font-bold text-[#1d4ed8]">
              Executive Summary
            </h2>
          </div>

          <div className="bg-[#f8fafc] border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Hotel</p>
              <p className="text-sm font-bold text-slate-900 capitalize mt-0.5">
                {data.executiveSummary.hotel}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Date</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">
                {data.executiveSummary.date}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Score</p>
              <p className="text-base font-extrabold text-[#15803d] mt-0.5">
                {data.executiveSummary.score}
              </p>
            </div>
          </div>

          {/* Overall Performance */}
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#1d4ed8]">Overall Performance</h3>
            <p className="text-xs text-slate-700 leading-relaxed break-words">
              {data.executiveSummary.overallPerformance}
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#1d4ed8]">Strength</h3>
            <p className="text-xs text-slate-700 leading-relaxed break-words">
              {data.executiveSummary.strength}
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#1d4ed8]">Areas For Improvement</h3>
            <p className="text-xs text-slate-700 leading-relaxed break-words">
              {data.executiveSummary.areasForImprovement}
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-[#1d4ed8]">Conclusion</h3>
            <p className="text-xs text-slate-700 leading-relaxed break-words">
              {data.executiveSummary.conclusion}
            </p>
          </div>

          {/* Benchmark Ranking Sub-section */}
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <h3 className="text-lg font-bold text-[#1d4ed8]">
              Saudi Benchmark Ranking
            </h3>

            <div className="flex flex-wrap items-center gap-12 text-xs">
              <div>
                <p className="font-semibold text-slate-600">Ranking</p>
                <p className="text-xl font-extrabold text-slate-900 mt-0.5">
                  {data.executiveSummary.ranking}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-600">Considered Hotels</p>
                <p className="text-xl font-extrabold text-slate-900 mt-0.5">
                  {data.executiveSummary.consideredHotels}
                </p>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 italic">
              Saudi Benchmark Ranking: This graph shows how your performance on this report ranks in comparison to the benchmark performance of premier Kingdom properties.
            </p>

            <div className="bg-[#f8fafc] border border-slate-200 rounded-xl p-4">
              <div className="h-36 flex items-end gap-10 pl-6 border-b border-l border-slate-300">
                <div className="flex flex-col items-center gap-1.5 w-20">
                  <span className="text-[11px] font-bold text-[#15803d]">
                    {data.executiveSummary.yourHotelScore}%
                  </span>
                  <div
                    className="w-14 rounded-t-md bg-[#2563eb]"
                    style={{ height: `${(data.executiveSummary.yourHotelScore / 100) * 110}px` }}
                  />
                  <span className="text-[10px] font-semibold text-slate-700 whitespace-nowrap">
                    Your Hotel
                  </span>
                </div>

                <div className="flex flex-col items-center gap-1.5 w-20">
                  <span className="text-[11px] font-bold text-slate-700">
                    {data.executiveSummary.benchmarkAverageScore}%
                  </span>
                  <div
                    className="w-14 rounded-t-md bg-[#f59e0b]"
                    style={{ height: `${(data.executiveSummary.benchmarkAverageScore / 100) * 110}px` }}
                  />
                  <span className="text-[10px] font-semibold text-slate-700 whitespace-nowrap">
                    Benchmark Average
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* 3. SECTION: STAR EMPLOYEE                                                */}
      {/* ========================================================================= */}
      {data.starEmployees && data.starEmployees.length > 0 && (
        <section
          id="star-employee"
          className="bg-white border border-[#cfd8e6] rounded-2xl shadow-sm p-6 space-y-4"
        >
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-xl font-bold text-[#1d4ed8]">Star Employee</h2>
          </div>

          <div className="space-y-4">
            {data.starEmployees.map((emp, idx) => (
              <div
                key={idx}
                className="bg-[#f8fafc] border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-500">Employee Name</p>
                  <p className="text-sm font-bold text-slate-900 capitalize mt-0.5">
                    {emp.name}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500">Department</p>
                  <p className="text-sm font-semibold text-slate-800 capitalize mt-0.5">
                    {emp.department}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500">Description</p>
                  <p className="text-xs text-slate-700 leading-relaxed mt-0.5 break-words">
                    {emp.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* 5. SECTION: DEPARTMENT BY DEPARTMENT SCORE BREAKDOWN                      */}
      {/* ========================================================================= */}
      {data.scoreBreakdowns && data.scoreBreakdowns.length > 0 && (
        <section
          id="score-breakdown"
          className="bg-white border border-[#cfd8e6] rounded-2xl shadow-sm p-6 space-y-4"
        >
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-xl font-bold text-[#1d4ed8]">
              Department by Department Score Breakdown
            </h2>
          </div>

          <div className="overflow-x-auto no-scrollbar rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#12396e] text-white">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Department / Area</th>
                  <th className="py-2.5 px-4 font-semibold text-center w-36">
                    Previous Audit
                  </th>
                  <th className="py-2.5 px-4 font-semibold text-center w-48">
                    Current Audit
                  </th>
                  <th className="py-2.5 px-4 font-semibold text-center w-36">
                    Change
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.scoreBreakdowns.map((dep) => (
                  <React.Fragment key={dep.department}>
                    <tr className="bg-[#f8fafc] font-bold text-slate-900">
                      <td className="py-2.5 px-4 uppercase tracking-wide">
                        <div className="flex items-center gap-2">
                          <span>{dep.department}</span>
                          {dep.isNotApplicable && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                              N/A
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-center text-slate-600">
                        {dep.departmentScore.previousAudit}
                      </td>
                      <td className={`py-2.5 px-4 text-center font-extrabold ${dep.isNotApplicable ? "text-amber-700" : "text-[#15803d]"}`}>
                        {dep.departmentScore.currentAudit}
                      </td>
                      <td className="py-2.5 px-4 text-center text-slate-600">
                        {dep.departmentScore.change}
                      </td>
                    </tr>

                    {dep.areas.map((area) => (
                      <tr key={area.areaName} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2 px-4 pl-8 text-slate-700 uppercase text-[11px] whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <span className="text-slate-400 font-mono">└</span>
                            <span>{area.areaName}</span>
                          </div>
                        </td>
                        <td className="py-2 px-4 text-center text-slate-500 text-[11px]">
                          {area.previousAudit}
                        </td>
                        <td className={`py-2 px-4 text-center font-bold text-[11px] ${dep.isNotApplicable ? "text-amber-700" : "text-slate-800"}`}>
                          {area.currentAudit}
                        </td>
                        <td className="py-2 px-4 text-center text-slate-500 text-[11px]">
                          {area.change}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* 6. SECTION: BRAND STANDARDS REPORT                                       */}
      {/* ========================================================================= */}
      {data.brandStandards && data.brandStandards.length > 0 && (
        <section
          id="brand-standards"
          className="bg-white border border-[#cfd8e6] rounded-2xl shadow-sm p-6 space-y-4"
        >
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-xl font-bold text-[#1d4ed8]">
              Brand Standards Report
            </h2>
          </div>

          <div className="overflow-x-auto no-scrollbar rounded-xl border border-slate-200 shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#12396e] text-white text-[11px]">
                <tr>
                  <th className="py-2.5 px-3 w-14 text-center">S No</th>
                  <th className="py-2.5 px-3 w-32">Department</th>
                  <th className="py-2.5 px-3 w-36">Area of Audit</th>
                  <th className="py-2.5 px-4 min-w-[700px]">Standard</th>
                  <th className="py-2.5 px-3 text-center w-20">Answer</th>
                  <th className="py-2.5 px-3 text-center w-48 sm:w-56">Comment</th>
                  <th className="py-2.5 px-3 text-center w-20">Score</th>
                  <th className="py-2.5 px-3 text-center w-24">Attachments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px]">
                {data.brandStandards.map((dep) => (
                  <React.Fragment key={dep.departmentName}>
                    {/* Department Level Bar */}
                    <tr className="bg-[#ef4444] text-white font-bold text-[11px] uppercase tracking-wider">
                      <td colSpan={8} className="py-2 px-3 sm:px-4">
                        <div className="flex items-center justify-between gap-4 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold tracking-wide whitespace-nowrap">
                              DEPARTMENT: {dep.departmentName}
                            </span>
                            {dep.isNotApplicable && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                NOT APPLICABLE
                              </span>
                            )}
                          </div>
                          <span className={`font-extrabold whitespace-nowrap text-right tracking-wide ${dep.isNotApplicable ? "text-amber-200" : ""}`}>
                            {dep.isNotApplicable ? "N/A" : dep.departmentScoreText}
                          </span>
                        </div>
                      </td>
                    </tr>

                    {/* If department is Not Applicable */}
                    {dep.isNotApplicable ? (
                      <tr className="bg-amber-50/50 border-b border-slate-200">
                        <td colSpan={8} className="py-4 px-4 sm:px-6">
                          <div className="p-4 bg-white border border-amber-200 rounded-xl shadow-2xs space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-2">
                                <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                                <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                                  Department Marked as Not Applicable
                                </span>
                              </div>
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                EXCLUDED FROM AUDIT SCORING
                              </span>
                            </div>
                            <p className="text-xs text-slate-700 leading-relaxed pl-4">
                              <span className="font-semibold text-slate-800">Reason / Comments: </span>
                              {dep.naReason || "This department is not applicable for this audit."}
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      /* Areas inside this Department */
                      dep.areas.map((area) => (
                      <React.Fragment key={`${dep.departmentName}-${area.areaName}`}>
                        {/* Area of Audit Level Orange Bar */}
                        <tr className="bg-[#f97316] text-white font-semibold text-[10.5px] uppercase tracking-wider">
                          <td colSpan={8} className="py-1.5 px-3 sm:px-4">
                            <div className="flex items-center justify-between gap-4">
                              <span className="font-bold tracking-wide whitespace-nowrap">
                                AREA OF AUDIT: {area.areaName}
                              </span>
                              <span className="font-bold whitespace-nowrap text-right tracking-wide">
                                {area.areaScoreText}
                              </span>
                            </div>
                          </td>
                        </tr>

                        {/* Before / After Images (if present) */}
                        {((area.beforeImages && area.beforeImages.length > 0) ||
                          (area.afterImages && area.afterImages.length > 0)) && (
                            <tr className="bg-white">
                              <td colSpan={8} className="py-4 px-6 space-y-3">
                                <h4 className="text-center text-xs font-bold text-slate-700">
                                  Before / After Images
                                </h4>

                                <div className="flex flex-wrap items-center justify-start gap-6 pl-4">
                                  {area.beforeImages?.map((img, i) => (
                                    <div key={`b-${i}`} className="text-center space-y-1">
                                      <span className="text-[10px] font-bold text-slate-500 uppercase block">
                                        Before
                                      </span>
                                      <img
                                        src={img}
                                        alt="Before Audit"
                                        className="h-28 w-40 object-cover rounded-lg border border-slate-200 shadow-xs cursor-pointer hover:opacity-90 transition"
                                        onError={(e) => handleMediaFallbackError(e, img)}
                                        onClick={() =>
                                          openMediaModal(
                                            [{ url: img, type: "image", name: `Before - ${area.areaName}` }],
                                            0,
                                            `Before - ${area.areaName}`
                                          )
                                        }
                                      />
                                    </div>
                                  ))}

                                  {area.afterImages?.map((img, i) => (
                                    <div key={`a-${i}`} className="text-center space-y-1">
                                      <span className="text-[10px] font-bold text-slate-500 uppercase block">
                                        After
                                      </span>
                                      <img
                                        src={img}
                                        alt="After Audit"
                                        className="h-28 w-40 object-cover rounded-lg border border-slate-200 shadow-xs cursor-pointer hover:opacity-90 transition"
                                        onError={(e) => handleMediaFallbackError(e, img)}
                                        onClick={() =>
                                          openMediaModal(
                                            [{ url: img, type: "image", name: `After - ${area.areaName}` }],
                                            0,
                                            `After - ${area.areaName}`
                                          )
                                        }
                                      />
                                    </div>
                                  ))}
                                </div>

                                {area.beforeAfterDescription && (
                                  <p className="text-[11px] text-slate-600 max-w-2xl pl-4">
                                    {area.beforeAfterDescription}
                                  </p>
                                )}
                              </td>
                            </tr>
                          )}

                        {/* Questions for this Area */}
                        {area.questions.length === 0 ? (
                          <tr>
                            <td
                              colSpan={8}
                              className="py-4 px-3 text-center text-slate-500 italic"
                            >
                              No questions found for this hotel area.
                            </td>
                          </tr>
                        ) : (
                          area.questions.map((q) => (
                            <tr key={q.sNo} className="hover:bg-slate-50/80 transition-colors">
                              <td className="py-2.5 px-3 text-center font-semibold text-slate-700 align-top">
                                {q.sNo}
                              </td>
                              <td className="py-2.5 px-3 font-medium text-slate-700 uppercase align-top">
                                {q.department}
                              </td>
                              <td className="py-2.5 px-3 font-medium text-slate-700 uppercase align-top">
                                {q.areaOfAudit}
                              </td>
                              <td className="py-2.5 px-4 text-slate-800 leading-snug align-top">
                                <div className="font-medium text-slate-800">{q.standard}</div>

                                {/* Compact Images, Videos and Audio on the bottom side of the Question - 8 per row */}
                                {q.media && q.media.length > 0 && (
                                  <div className="mt-2.5 grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2.5 pt-2 border-t border-slate-100 w-fit max-w-full">
                                    {q.media.map((item, mIdx) => {
                                      if (item.type === "video") {
                                        return (
                                          <div
                                            key={item.id || mIdx}
                                            onClick={() => openMediaModal(q.media!, mIdx, q.standard)}
                                            className="group relative h-20 w-20 rounded-lg bg-slate-900 overflow-hidden border border-slate-300 cursor-pointer shadow-2xs hover:shadow-md hover:border-[#16367a] transition shrink-0"
                                            title={`Play Video: ${item.name || "Video"}`}
                                          >
                                            <video
                                              src={item.url}
                                              className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition pointer-events-none"
                                              preload="metadata"
                                            />
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/10 transition">
                                              <span className="p-1.5 rounded-full bg-black/70 text-white shadow group-hover:scale-110 transition">
                                                <Play className="h-4 w-4 fill-white" />
                                              </span>
                                            </div>
                                            <span className="absolute bottom-1 right-1 bg-black/80 text-[8px] font-bold text-white px-1 py-0.5 rounded tracking-wide shadow-xs">
                                              VIDEO
                                            </span>
                                          </div>
                                        );
                                      }

                                      if (item.type === "audio") {
                                        return (
                                          <div
                                            key={item.id || mIdx}
                                            onClick={() => openMediaModal(q.media!, mIdx, q.standard)}
                                            className="group relative h-20 w-20 rounded-lg bg-indigo-50/90 hover:bg-indigo-100/90 border border-indigo-200 text-indigo-900 cursor-pointer shadow-2xs hover:shadow-md hover:border-indigo-400 transition flex flex-col items-center justify-center p-1.5 gap-1 shrink-0 text-center select-none"
                                            title="Listen to audio recording"
                                          >
                                            <div className="p-2 rounded-full bg-indigo-100 group-hover:bg-indigo-200 text-indigo-700 transition shadow-2xs">
                                              <Volume2 className="h-5 w-5" />
                                            </div>
                                            <span className="text-[10px] font-bold text-indigo-900 leading-tight">Audio</span>
                                            <span className="text-[8px] font-medium text-indigo-600 bg-white/90 px-1.5 py-0.2 rounded border border-indigo-100 shadow-2xs">
                                              Play
                                            </span>
                                          </div>
                                        );
                                      }

                                      // Image thumbnail
                                      return (
                                        <div
                                          key={item.id || mIdx}
                                          onClick={() => openMediaModal(q.media!, mIdx, q.standard)}
                                          className="group relative h-20 w-20 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 cursor-pointer shadow-2xs hover:shadow-md hover:border-[#16367a]/40 transition shrink-0"
                                          title={`View image: ${item.name || "Image"}`}
                                        >
                                          <img
                                            src={item.url}
                                            alt={item.name || "Attachment"}
                                            className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                                            onError={(e) => handleMediaFallbackError(e, item.url)}
                                          />
                                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition flex items-center justify-center">
                                            <span className="opacity-0 group-hover:opacity-100 p-1 rounded-full bg-white/90 text-slate-800 shadow transition">
                                              <Maximize2 className="h-3.5 w-3.5" />
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center align-top">
                                <span
                                  className={`inline-block min-w-[44px] text-center font-bold px-2.5 py-0.5 rounded text-xs text-white shadow-2xs ${
                                    q.answer.toLowerCase() === "yes"
                                      ? "bg-emerald-600"
                                      : q.answer.toLowerCase() === "no"
                                        ? "bg-red-600"
                                        : "bg-slate-400"
                                  }`}
                                >
                                  {q.answer}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-center text-slate-500 align-top">
                                <CommentCell comment={q.comment} />
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-slate-800 align-top">
                                {q.score}
                              </td>
                              <td className="py-2.5 px-3 text-center text-slate-400 align-top">
                                {q.media && q.media.length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => openMediaModal(q.media!, 0, q.standard)}
                                    className="text-blue-600 font-semibold hover:text-blue-800 hover:underline cursor-pointer transition inline-flex items-center gap-1"
                                    title="Click to view attachments"
                                  >
                                    {q.media.length} {q.media.length === 1 ? "file" : "files"}
                                  </button>
                                ) : q.attachments && q.attachments.length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openMediaModal(
                                        q.attachments!.map((u) => ({
                                          url: u,
                                          type: getMediaType(u),
                                          name: q.standard,
                                        })),
                                        0,
                                        q.standard
                                      )
                                    }
                                    className="text-blue-600 font-semibold hover:text-blue-800 hover:underline cursor-pointer transition inline-flex items-center gap-1"
                                    title="Click to view attachments"
                                  >
                                    {q.attachments.length} {q.attachments.length === 1 ? "file" : "files"}
                                  </button>
                                ) : (
                                  "-"
                                )}
                              </td>
                            </tr>
                          ))
                        )}

                        {/* Area Summaries (if any) */}
                        {area.summaries?.map((sum, sIdx) => (
                          <tr
                            key={sIdx}
                            className="bg-[#f0f6ff] border-t-2 border-blue-100 text-[11px]"
                          >
                            <td className="py-2.5 px-3 text-center font-semibold text-blue-900">
                              —
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-blue-900 uppercase">
                              {area.questions[0]?.department || dep.departmentName}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-blue-900 uppercase">
                              {area.areaName}
                            </td>
                            <td className="py-2.5 px-4 font-bold text-blue-950">
                              {sum.label}
                            </td>
                            <td
                              colSpan={4}
                              className="py-2.5 px-3 text-slate-700 leading-relaxed"
                            >
                              {sum.text}
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    )))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* 7. SECTION: SCENARIOS                                                     */}
      {/* ========================================================================= */}
      {data.scenarios && data.scenarios.length > 0 && (
        <section
          id="scenarios"
          className="bg-white border border-[#cfd8e6] rounded-2xl shadow-sm p-6 space-y-4"
        >
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-xl font-bold text-[#1d4ed8]">Scenario</h2>
          </div>

          <div className="space-y-3">
            {data.scenarios.map((sc) => (
              <div
                key={sc.id}
                className="bg-[#f8fafc] border border-slate-200 rounded-xl p-4 space-y-1.5"
              >
                <h3 className="text-xs font-bold text-[#1d4ed8]">
                  {sc.title}
                </h3>
                <div
                  className="prose prose-sm max-w-none text-xs text-slate-700 leading-relaxed break-words [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:font-bold [&_em]:italic [&_hr]:my-2 [&_hr]:border-gray-300 [&_hr]:border-dashed [&_blockquote]:border-l-2 [&_blockquote]:border-gray-300 [&_blockquote]:pl-2 [&_blockquote]:italic [&_h1]:text-sm [&_h1]:font-bold [&_h2]:text-xs [&_h2]:font-bold [&_mark]:px-0.5 [&_mark]:rounded-xs"
                  dangerouslySetInnerHTML={{ __html: formatScenarioHtml(sc.content) }}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bottom Legal / Confidentiality Footer */}
      <footer id="report-footer" className="bg-[#12396e] text-white rounded-2xl p-6 text-center space-y-2 shadow-md">
        <p className="text-xs font-semibold tracking-wide text-slate-200">
          Confidential property of Hospitality Mystery Audit Professional
        </p>
        <p className="text-[11px] text-slate-300 italic">
          Thank you for choosing Hospitality Mystery Audit Professional as your journey towards Excellence!
        </p>
      </footer>

      {/* Attachments Lightbox Modal */}
      {attachmentModal && attachmentModal.isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm p-2 sm:p-4 select-none animate-in fade-in duration-150"
          onClick={() => setAttachmentModal(null)}
        >
          <button
            type="button"
            onClick={() => setAttachmentModal(null)}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 text-white hover:text-gray-300 p-2.5 rounded-full bg-white/10 hover:bg-white/20 transition z-50 cursor-pointer shadow-lg backdrop-blur-sm"
            title="Close (Esc)"
          >
            <X className="h-7 w-7 sm:h-8 sm:w-8" />
          </button>

          {attachmentModal.items.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setAttachmentModal((prev) =>
                  prev
                    ? {
                        ...prev,
                        currentIndex:
                          (prev.currentIndex - 1 + prev.items.length) %
                          prev.items.length,
                      }
                    : null
                );
              }}
              className="absolute left-4 sm:left-6 text-white/80 hover:text-white p-2.5 rounded-full bg-black/40 hover:bg-black/60 transition z-50 cursor-pointer shadow-lg backdrop-blur-sm"
              title="Previous (Left Arrow)"
            >
              <ChevronLeft className="h-8 w-8 sm:h-10 sm:w-10" />
            </button>
          )}

          <div
            className="relative w-full h-full flex flex-col items-center justify-center p-2"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const currentItem = attachmentModal.items[attachmentModal.currentIndex];
              if (!currentItem) return null;

              if (currentItem.type === "video") {
                return (
                  <video
                    src={currentItem.url}
                    controls
                    autoPlay
                    className="max-h-[92vh] max-w-[96vw] w-auto h-auto rounded-md shadow-2xl bg-black"
                  />
                );
              }

              if (currentItem.type === "audio") {
                return (
                  <div className="bg-white rounded-xl p-6 shadow-2xl border border-slate-200 w-full max-w-md flex flex-col items-center gap-4">
                    <Volume2 className="h-12 w-12 text-[#16367a]" />
                    <p className="text-sm font-semibold text-slate-800 text-center truncate max-w-full">
                      {currentItem.name || "Audio Recording"}
                    </p>
                    <audio src={currentItem.url} controls autoPlay className="w-full" />
                  </div>
                );
              }

              return (
                <img
                  src={currentItem.url}
                  alt={currentItem.name || attachmentModal.title || "Audit Attachment"}
                  className="max-h-[92vh] max-w-[96vw] w-auto h-auto object-contain rounded-md shadow-2xl border border-white/10"
                  onError={(e) => handleMediaFallbackError(e, currentItem.url)}
                />
              );
            })()}

            {(attachmentModal.title || attachmentModal.items.length > 1) && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-1.5 rounded-full bg-black/70 backdrop-blur-md text-white/95 text-xs sm:text-sm font-medium border border-white/10 shadow-lg pointer-events-auto max-w-[90vw] z-50">
                {attachmentModal.title && (
                  <p className="truncate font-medium text-left">{attachmentModal.title}</p>
                )}
                {attachmentModal.items.length > 1 && (
                  <span className="shrink-0 bg-white/20 px-2.5 py-0.5 rounded-full text-xs font-semibold text-white">
                    {attachmentModal.currentIndex + 1} / {attachmentModal.items.length}
                  </span>
                )}
              </div>
            )}
          </div>

          {attachmentModal.items.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setAttachmentModal((prev) =>
                  prev
                    ? {
                        ...prev,
                        currentIndex:
                          (prev.currentIndex + 1) % prev.items.length,
                      }
                    : null
                );
              }}
              className="absolute right-4 sm:right-6 text-white/80 hover:text-white p-2.5 rounded-full bg-black/40 hover:bg-black/60 transition z-50 cursor-pointer shadow-lg backdrop-blur-sm"
              title="Next (Right Arrow)"
            >
              <ChevronRight className="h-8 w-8 sm:h-10 sm:w-10" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default SaudiReport;
