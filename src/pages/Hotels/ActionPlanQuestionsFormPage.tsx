import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardList,
  Save,
  Check,
  AlertCircle,
  Loader2,
  Building,
  Calendar,
} from "lucide-react";
import {
  actionPlanService,
  type ActionPlanQuestionItem,
  type ActionPlanItem,
} from "@/services/actionPlanService";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

export type ActionPlanStatus =
  | "Not Started"
  | "In Progress"
  | "On Hold"
  | "Completed"
  | "Overdue";

interface DraftPlanState {
  id?: number;
  report_id: number;
  action_plan: string;
  responsible_person: string;
  due_date: string;
  priority: "Not Started" | "In Progress" | "On Hold" | "Completed" | "Overdue";
  type: "internal" | "external";
  status: ActionPlanStatus;
  comments: string;
  evidenceFile?: File | null;
  evidenceUrl?: string | null;
  isDirty?: boolean;
  isSaving?: boolean;
  savedSuccessfully?: boolean;
}

function normalizeStatus(val?: string): ActionPlanStatus {
  if (!val) return "Not Started";
  const s = String(val).trim().toLowerCase();
  if (s === "in progress" || s === "in_progress") return "In Progress";
  if (s === "on hold" || s === "on_hold") return "On Hold";
  if (s === "completed" || s === "done" || s === "complete") return "Completed";
  if (s === "overdue" || s === "over due" || s === "over_due") return "Overdue";
  if (s === "not started" || s === "not_started" || s === "pending") return "Not Started";
  if (val === "Not Started" || val === "In Progress" || val === "On Hold" || val === "Completed" || val === "Overdue") {
    return val as ActionPlanStatus;
  }
  return "Not Started";
}

function normalizePriority(
  val?: string
): "Not Started" | "In Progress" | "On Hold" | "Completed" | "Overdue" {
  if (!val) return "Not Started";
  const s = String(val).trim().toLowerCase();
  if (s === "in progress" || s === "in_progress") return "In Progress";
  if (s === "on hold" || s === "on_hold") return "On Hold";
  if (s === "completed" || s === "completted") return "Completed";
  if (s === "overdue" || s === "over due" || s === "over_due" || s === "high") return "Overdue";
  if (s === "not started" || s === "not_started" || s === "low") return "Not Started";
  if (s === "medium" || s === "med") return "In Progress";
  return "Not Started";
}

export const ActionPlanQuestionsFormPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const routeParams = useParams<{ auditId?: string }>();
  const [searchParams] = useSearchParams();

  // Resolved Audit ID and Hotel ID
  const rawAuditId =
    routeParams.auditId ||
    searchParams.get("audit_id") ||
    searchParams.get("id") ||
    (location.state as any)?.audit_id ||
    (location.state as any)?.audit?.audit_id ||
    (location.state as any)?.audit?.id;

  const auditId = rawAuditId ? Number(rawAuditId) : null;
  const auditState = (location.state as any)?.audit;

  const [hotelId, setHotelId] = useState<number>(() => {
    return (
      Number(searchParams.get("hotel_id")) ||
      Number(auditState?.hotel_id) ||
      Number(auditState?.hotel?.id) ||
      0
    );
  });

  // Data states
  const [questions, setQuestions] = useState<ActionPlanQuestionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Form drafts state keyed by report_id
  const [drafts, setDrafts] = useState<Record<number, DraftPlanState>>({});
  const [submittingAll, setSubmittingAll] = useState<boolean>(false);

  // Feedback Toast
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Debounce timer for autosave
  const autosaveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // ---------------------------------------------------------------------------
  // Helper: Extract safe title from question item
  // ---------------------------------------------------------------------------
  const getQuestionTitle = useCallback((q: any, idx?: number): string => {
    if (!q) return idx !== undefined ? `Question #${idx + 1}` : "Question";
    if (typeof q.question === "string" && q.question.trim()) return q.question.trim();
    if (q.question && typeof q.question === "object") {
      if (typeof q.question.title === "string" && q.question.title.trim()) return q.question.title.trim();
      if (typeof q.question.question === "string" && q.question.question.trim()) return q.question.question.trim();
      if (typeof q.question.name === "string" && q.question.name.trim()) return q.question.name.trim();
    }
    if (typeof q.title === "string" && q.title.trim()) return q.title.trim();
    if (typeof q.question_title === "string" && q.question_title.trim()) return q.question_title.trim();
    if (q.question_id) return `Question #${q.question_id}`;
    return idx !== undefined ? `Question #${idx + 1}` : "Question";
  }, []);

  // ---------------------------------------------------------------------------
  // Helper: Extract safe rating string and check if negative
  // ---------------------------------------------------------------------------
  const getRatingDisplay = useCallback((q: any): string => {
    const r = q?.ratings ?? q?.rating ?? q?.score;
    if (r === null || r === undefined) return "No";
    const str = String(r).trim();
    if (str === "0") return "No (0)";
    if (str === "1") return "Yes (1)";
    return str || "No";
  }, []);

  const isRatingNegative = useCallback((q: any): boolean => {
    const r = q?.ratings ?? q?.rating ?? q?.score;
    if (r === null || r === undefined) return true;
    const str = String(r).trim().toLowerCase();
    return str === "0" || str === "no" || str === "false" || str === "failed" || str === "fail";
  }, []);

  // ---------------------------------------------------------------------------
  // Helper: Extract Department & Hotel Area Names safely
  // ---------------------------------------------------------------------------
  const getAreaAndDepartment = useCallback((q: any): { deptName: string; areaName: string } => {
    let deptName =
      typeof q?.department === "string"
        ? q.department
        : q?.department?.department_name || q?.department?.name || q?.department_name || "";

    let areaName =
      typeof q?.hotel_area === "string"
        ? q.hotel_area
        : q?.hotel_area?.hotel_area_name || q?.hotel_area?.name || q?.hotel_area_name || "";

    if (!deptName && q?.question?.department) {
      deptName =
        typeof q.question.department === "string"
          ? q.question.department
          : q.question.department?.department_name || q.question.department?.name || "";
    }
    if (!areaName && q?.question?.hotel_area) {
      areaName =
        typeof q.question.hotel_area === "string"
          ? q.question.hotel_area
          : q.question.hotel_area?.hotel_area_name || q.question.hotel_area?.name || "";
    }

    const areaId = q?.hotel_area_id ?? q?.question?.hotel_area_id;

    return {
      deptName: deptName.trim() || "General",
      areaName: areaName.trim() || (areaId ? `Area #${areaId}` : ""),
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Load Questions from GET /action_plan_question/{audit_id}
  // ---------------------------------------------------------------------------
  const loadQuestions = useCallback(async () => {
    if (!auditId) {
      setError("Audit ID is missing. Please select an audit from the Hotel Audit List.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await actionPlanService.getActionPlanQuestions(auditId);

      let items: ActionPlanQuestionItem[] = [];
      if (Array.isArray(res)) {
        items = res;
      } else if (Array.isArray(res?.data)) {
        items = res.data;
      } else if (Array.isArray(res?.questions)) {
        items = res.questions;
      } else if (Array.isArray(res?.reports)) {
        items = res.reports;
      } else if (Array.isArray(res?.action_plan_questions)) {
        items = res.action_plan_questions;
      } else if (Array.isArray(res?.data?.data)) {
        items = res.data.data;
      }

      setQuestions(items);

      // Fetch existing saved action plans for this audit using view_action_plan_by_id/{auditId}
      let savedPlans: any[] = [];
      try {
        const apRes = await actionPlanService.viewActionPlanById(auditId, { per_page: 50 });
        if (Array.isArray(apRes?.action_plan?.data)) {
          savedPlans = apRes.action_plan.data;
        } else if (Array.isArray(apRes?.action_plans?.data)) {
          savedPlans = apRes.action_plans.data;
        } else if (Array.isArray(apRes?.data?.data)) {
          savedPlans = apRes.data.data;
        } else if (Array.isArray(apRes?.data)) {
          savedPlans = apRes.data;
        } else if (Array.isArray(apRes?.action_plan)) {
          savedPlans = apRes.action_plan;
        } else if (Array.isArray(apRes?.action_plans)) {
          savedPlans = apRes.action_plans;
        } else if (Array.isArray(apRes)) {
          savedPlans = apRes;
        }
      } catch (e) {
        console.warn("Could not fetch view_action_plan_by_id in form:", e);
      }

      // Check navigation state for passed action plan
      const navPlan =
        (location.state as any)?.action_plan ||
        (location.state as any)?.audit?.action_plan;

      // Extract resolved Hotel ID from items if available
      const foundHotelId =
        items.find((it: any) => it.hotel_id)?.hotel_id ||
        savedPlans.find((sp: any) => sp.hotel_id)?.hotel_id;
      if (foundHotelId) {
        setHotelId(Number(foundHotelId));
      }

      // Populate drafts state
      const initialDrafts: Record<number, DraftPlanState> = {};
      items.forEach((q, idx) => {
        const reportKey = Number(q.report_id && Number(q.report_id) > 0 ? q.report_id : (q.id ?? 0));
        const { deptName, areaName } = getAreaAndDepartment(q);
        const qTitle = getQuestionTitle(q, idx);

        // Match existing plan:
        // 1. Directly in q (if backend embeds it)
        let existingPlan: any =
          q.action_plan && typeof q.action_plan === "object"
            ? (q.action_plan as ActionPlanItem)
            : Array.isArray(q.action_plans) && q.action_plans.length > 0
            ? q.action_plans[0]
            : null;

        // 2. From savedPlans returned by view_action_plan
        if (!existingPlan && savedPlans.length > 0) {
          // Direct match by reportKey
          let match = savedPlans.find(
            (sp: any) => Number(sp.report_id) > 0 && Number(sp.report_id) === reportKey
          );

          // Match by question_id
          const rawQId = q.question_id || (typeof q.question === "object" ? q.question?.id : undefined);
          if (!match && rawQId) {
            const qId = Number(rawQId);
            match = savedPlans.find(
              (sp: any) =>
                Number(sp.question_id) === qId ||
                (typeof sp.question === "object" && Number(sp.question?.id) === qId)
            );
          }

          // Match by question title
          if (!match && qTitle && !qTitle.startsWith("Question #")) {
            const cleanTitle = qTitle.toLowerCase().trim();
            match = savedPlans.find((sp: any) => {
              const spTitle = String(sp.question_title || sp.question || "").toLowerCase().trim();
              return spTitle && spTitle === cleanTitle;
            });
          }

          // Match by department and hotel area
          if (!match && deptName && areaName) {
            match = savedPlans.find((sp: any) => {
              const sameAudit = Number(sp.audit_id) === Number(auditId);
              const sameDept =
                String(sp.department || "").trim().toLowerCase() === deptName.toLowerCase();
              const sameArea =
                String(sp.hotel_area || "").trim().toLowerCase() === areaName.toLowerCase();
              return sameAudit && sameDept && sameArea;
            });
          }

          // Fallback: if only 1 item and 1 plan
          if (!match && items.length === 1) {
            match = savedPlans.find((sp: any) => Number(sp.audit_id) === Number(auditId));
          }

          if (match) {
            existingPlan = match;
          }
        }

        // 3. From navigation state
        if (!existingPlan && navPlan) {
          if (
            (Number(navPlan.report_id) > 0 && Number(navPlan.report_id) === reportKey) ||
            (Number(navPlan.audit_id) === Number(auditId) && items.length === 1)
          ) {
            existingPlan = navPlan;
          }
        }

        const planId = existingPlan?.id
          ? Number(existingPlan.id)
          : typeof q.action_plan_id === "number"
          ? q.action_plan_id
          : undefined;

        initialDrafts[reportKey] = {
          id: planId,
          report_id: reportKey,
          action_plan:
            existingPlan?.action_plan ||
            (typeof q.action_plan === "string" ? q.action_plan : ""),
          responsible_person: existingPlan?.responsible_person
            ? String(existingPlan.responsible_person)
            : "",
          due_date: existingPlan?.due_date
            ? String(existingPlan.due_date).slice(0, 10)
            : "",
          priority: normalizePriority(existingPlan?.priority),
          type: (existingPlan?.type?.toLowerCase() as any) || "internal",
          status: normalizeStatus(existingPlan?.status),
          comments: existingPlan?.comments || "",
          evidenceUrl:
            typeof existingPlan?.evidence === "string" ? existingPlan.evidence : null,
          evidenceFile: null,
          isDirty: false,
          isSaving: false,
          savedSuccessfully: Boolean(planId || existingPlan?.action_plan),
        };
      });

      setDrafts((prev) => {
        const merged: Record<number, DraftPlanState> = { ...initialDrafts };
        Object.keys(prev).forEach((keyStr) => {
          const k = Number(keyStr);
          if (merged[k] && prev[k]) {
            merged[k] = {
              ...merged[k],
              action_plan: prev[k].isDirty
                ? prev[k].action_plan
                : (merged[k].action_plan || prev[k].action_plan),
              responsible_person: prev[k].isDirty
                ? prev[k].responsible_person
                : (merged[k].responsible_person || prev[k].responsible_person),
              due_date: prev[k].isDirty
                ? prev[k].due_date
                : (merged[k].due_date || prev[k].due_date),
              priority: prev[k].isDirty
                ? prev[k].priority
                : (merged[k].priority || prev[k].priority),
              type: prev[k].isDirty ? prev[k].type : (merged[k].type || prev[k].type),
              status: prev[k].isDirty ? prev[k].status : (merged[k].status || prev[k].status),
              id: merged[k].id || prev[k].id,
              savedSuccessfully: merged[k].savedSuccessfully || prev[k].savedSuccessfully,
              isDirty: prev[k].isDirty,
              isSaving: false,
            };
          } else if (!merged[k] && prev[k]) {
            merged[k] = prev[k];
          }
        });
        return merged;
      });
    } catch (err: any) {
      console.error("action_plan_question error:", err);
      const errMsg = extractApiError(
        err,
        "Failed to load action plan questions. Please check your network connection."
      );
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  }, [auditId]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  // ---------------------------------------------------------------------------
  // Autosave Handler (POST /autosave)
  // ---------------------------------------------------------------------------
  const triggerAutosave = useCallback(
    (reportId: number, field: string, value: any, itemHotelId?: number) => {
      if (!auditId) return;
      const effectiveHotelId = itemHotelId || hotelId || 0;

      const timerKey = `${reportId}::${field}`;
      if (autosaveTimers.current[timerKey]) {
        clearTimeout(autosaveTimers.current[timerKey]);
      }

      autosaveTimers.current[timerKey] = setTimeout(async () => {
        try {
          await actionPlanService.autosaveActionPlan({
            hotel_id: effectiveHotelId,
            audit_id: auditId,
            report_id: reportId,
            field,
            value,
          });
        } catch (err) {
          console.warn("Autosave error:", err);
        }
      }, 700);
    },
    [auditId, hotelId]
  );

  // Field change handler that updates draft and triggers autosave
  const handleFieldChange = (
    reportId: number,
    field: keyof DraftPlanState,
    value: any,
    itemHotelId?: number
  ) => {
    const finalValue = field === "priority" ? normalizePriority(value) : value;

    setDrafts((prev) => {
      const current = prev[reportId] || {
        report_id: reportId,
        action_plan: "",
        responsible_person: "",
        due_date: "",
        priority: "Not Started",
        type: "internal",
        status: "Not Started",
        comments: "",
      };
      return {
        ...prev,
        [reportId]: {
          ...current,
          [field]: finalValue,
          isDirty: true,
          savedSuccessfully: false,
        },
      };
    });

    // Trigger autosave API for specific core fields
    if (
      field === "action_plan" ||
      field === "responsible_person" ||
      field === "due_date" ||
      field === "priority" ||
      field === "type"
    ) {
      triggerAutosave(reportId, field, finalValue, itemHotelId);
    }
  };

  // ---------------------------------------------------------------------------
  // Save / Update Single Action Plan (POST /update_action_plan/{id} or /create_action_plan)
  // ---------------------------------------------------------------------------
  const handleSaveSingleActionPlan = async (reportId: number, q: ActionPlanQuestionItem) => {
    if (!auditId) return;
    const draft = drafts[reportId];
    if (!draft || !draft.action_plan.trim()) {
      showFeedback("error", "Please enter an action plan description before saving.");
      return;
    }

    setDrafts((prev) => ({
      ...prev,
      [reportId]: { ...prev[reportId], isSaving: true },
    }));

    try {
      const { deptName, areaName } = getAreaAndDepartment(q);
      const effectiveHotelId = Number(q.hotel_id || hotelId || 0);
      const targetReportId = Number(
        draft.report_id ||
        (q.report_id && Number(q.report_id) > 0 ? q.report_id : null) ||
        (q.id && Number(q.id) > 0 ? q.id : null) ||
        reportId
      );

      // If already has an ID, use update_action_plan/{id}
      if (draft.id) {
        const formData = new FormData();
        formData.append("priority", normalizePriority(draft.priority));
        // report_id must be the audit_id (not the question-submission id)
        formData.append("report_id", String(auditId));
        formData.append("hotel_id", String(effectiveHotelId));
        formData.append("department", deptName);
        formData.append("action_plan", draft.action_plan.trim());
        formData.append("status", draft.status);
        formData.append("comments", draft.comments || "");
        formData.append("hotel_area", areaName);
        if (draft.due_date) formData.append("due_date", draft.due_date);
        formData.append("type", draft.type);
        if (draft.responsible_person) {
          formData.append("responsible_person", String(draft.responsible_person).trim());
        }
        if (draft.evidenceFile) {
          formData.append("evidence", draft.evidenceFile);
        }

        const res = await actionPlanService.updateActionPlan(draft.id, formData);
        showFeedback("success", res?.message || "Action plan updated successfully.");
        setDrafts((prev) => ({
          ...prev,
          [reportId]: {
            ...prev[reportId],
            isSaving: false,
            isDirty: false,
            savedSuccessfully: true,
          },
        }));
        await loadQuestions();
      } else {
        // Create action plan
        // To prevent backend sync/overwrite from deleting other questions' action plans for this audit,
        // include all questions that currently have an action plan entered
        const currentItem: any = {
          report_id: targetReportId,
          responsible_person: draft.responsible_person?.trim()
            ? isNaN(Number(draft.responsible_person))
              ? draft.responsible_person.trim()
              : Number(draft.responsible_person)
            : null,
          due_date: draft.due_date || null,
          action_plan: draft.action_plan.trim(),
          priority: normalizePriority(draft.priority),
          type: draft.type,
          department: deptName,
          hotel_area: areaName,
          status: draft.status || "Not Started",
          comments: draft.comments || "",
        };

        const otherItems = Object.entries(drafts)
          .filter(
            ([rId, d]) =>
              Number(rId) !== reportId &&
              Boolean(d.action_plan && d.action_plan.trim().length > 0)
          )
          .map(([rId, d]) => {
            const matchedQ = questions.find(
              (item) => Number(item.report_id ?? item.id) === Number(rId)
            );
            const { deptName: dDept, areaName: dArea } = matchedQ
              ? getAreaAndDepartment(matchedQ)
              : { deptName: "", areaName: "" };
            return {
              report_id: Number(d.report_id || rId),
              responsible_person: d.responsible_person?.trim()
                ? isNaN(Number(d.responsible_person))
                  ? d.responsible_person.trim()
                  : Number(d.responsible_person)
                : null,
              due_date: d.due_date || null,
              action_plan: d.action_plan.trim(),
              priority: normalizePriority(d.priority),
              type: d.type,
              department: dDept,
              hotel_area: dArea,
              status: d.status || "Not Started",
              comments: d.comments || "",
            };
          });

        const allActionPlans = [currentItem, ...otherItems];

        let res: any;
        try {
          res = await actionPlanService.createActionPlan({
            hotel_id: effectiveHotelId,
            audit_id: auditId,
            action_plans: allActionPlans,
          });
        } catch (createErr: any) {
          const errStr = extractApiError(createErr, "");
          if (
            errStr.toLowerCase().includes("report id is invalid") ||
            errStr.toLowerCase().includes("report_id")
          ) {
            // Fallback: send report_id as auditId if the question report id is rejected
            res = await actionPlanService.createActionPlan({
              hotel_id: effectiveHotelId,
              audit_id: auditId,
              action_plans: allActionPlans.map((p) => ({ ...p, report_id: Number(auditId) })),
            });
          } else {
            throw createErr;
          }
        }

        // Match created ID for current question
        let createdId: number | undefined;
        if (Array.isArray(res?.data)) {
          const matchPlan = res.data.find(
            (p: any) =>
              Number(p.report_id) === targetReportId ||
              p.action_plan === draft.action_plan.trim()
          );
          createdId = matchPlan?.id || res.data[0]?.id;
        } else if (Array.isArray(res?.action_plans)) {
          const matchPlan = res.action_plans.find(
            (p: any) =>
              Number(p.report_id) === targetReportId ||
              p.action_plan === draft.action_plan.trim()
          );
          createdId = matchPlan?.id || res.action_plans[0]?.id;
        } else if (res?.data?.id) {
          createdId = res.data.id;
        } else if (res?.id) {
          createdId = res.id;
        }

        showFeedback("success", res?.message || "Action plan created successfully.");
        setDrafts((prev) => ({
          ...prev,
          [reportId]: {
            ...prev[reportId],
            id: createdId ? Number(createdId) : prev[reportId]?.id,
            isSaving: false,
            isDirty: false,
            savedSuccessfully: true,
          },
        }));
        await loadQuestions();
      }
    } catch (err: any) {
      console.error("Save single action plan error:", err);
      showFeedback("error", extractApiError(err, "Failed to save action plan."));
      setDrafts((prev) => ({
        ...prev,
        [reportId]: { ...prev[reportId], isSaving: false },
      }));
    }
  };

  // ---------------------------------------------------------------------------
  // Submit All Action Plans (Bulk POST /create_action_plan)
  // ---------------------------------------------------------------------------
  const handleSubmitAllActionPlans = async () => {
    if (!auditId) return;

    // Collect all valid plans that have an action_plan entered
    const validPlans = Object.values(drafts).filter((d) => d.action_plan.trim().length > 0);

    if (validPlans.length === 0) {
      showFeedback("error", "Please write at least one action plan before submitting.");
      return;
    }

    setSubmittingAll(true);
    try {
      const effectiveHotelId =
        questions.find((q: any) => q.hotel_id)?.hotel_id || hotelId || 0;

      const plansToUpdate = validPlans.filter((d) => Boolean(d.id));
      const plansToCreate = validPlans.filter((d) => !d.id);

      // 1. Update existing action plans via update_action_plan/{id}
      for (const d of plansToUpdate) {
        const qMatch = questions.find((q) => Number(q.report_id ?? q.id) === Number(d.report_id));
        const { deptName, areaName } = qMatch ? getAreaAndDepartment(qMatch) : { deptName: "", areaName: "" };

        const formData = new FormData();
        formData.append("priority", normalizePriority(d.priority));
        // report_id must be the audit_id (not the question-submission id)
        formData.append("report_id", String(auditId));
        formData.append("hotel_id", String(effectiveHotelId));
        formData.append("department", deptName);
        formData.append("action_plan", d.action_plan.trim());
        formData.append("status", d.status);
        formData.append("comments", d.comments || "");
        formData.append("hotel_area", areaName);
        if (d.due_date) formData.append("due_date", d.due_date);
        formData.append("type", d.type);
        if (d.responsible_person) {
          formData.append("responsible_person", String(d.responsible_person).trim());
        }
        if (d.evidenceFile) {
          formData.append("evidence", d.evidenceFile);
        }

        await actionPlanService.updateActionPlan(d.id!, formData);
      }

      // 2. Create new action plans via create_action_plan
      if (plansToCreate.length > 0) {
        // Send all valid plans so previously saved plans are preserved
        const payloadItems = validPlans.map((d) => {
          const matchedQ = questions.find((item) => Number(item.report_id ?? item.id) === Number(d.report_id));
          const { deptName: dDept, areaName: dArea } = matchedQ
            ? getAreaAndDepartment(matchedQ)
            : { deptName: "", areaName: "" };
          return {
            report_id: Number(d.report_id),
            responsible_person: d.responsible_person?.trim()
              ? isNaN(Number(d.responsible_person))
                ? d.responsible_person.trim()
                : Number(d.responsible_person)
              : null,
            due_date: d.due_date || null,
            action_plan: d.action_plan.trim(),
            priority: normalizePriority(d.priority),
            type: d.type,
            department: dDept,
            hotel_area: dArea,
            status: d.status || "Not Started",
            comments: d.comments || "",
          };
        });

        try {
          await actionPlanService.createActionPlan({
            hotel_id: effectiveHotelId,
            audit_id: auditId,
            action_plans: payloadItems,
          });
        } catch (createErr: any) {
          const errStr = extractApiError(createErr, "");
          if (
            errStr.toLowerCase().includes("report id is invalid") ||
            errStr.toLowerCase().includes("report_id")
          ) {
            await actionPlanService.createActionPlan({
              hotel_id: effectiveHotelId,
              audit_id: auditId,
              action_plans: payloadItems.map((p) => ({ ...p, report_id: Number(auditId) })),
            });
          } else {
            throw createErr;
          }
        }
      }

      showFeedback("success", "All action plans saved successfully!");
      await loadQuestions();
    } catch (err: any) {
      console.error("create_action_plan bulk error:", err);
      showFeedback("error", extractApiError(err, "Failed to submit action plans."));
    } finally {
      setSubmittingAll(false);
    }
  };

  // Counts summary
  const totalCount = questions.length;
  const plansFilledCount = Object.values(drafts).filter((d) => Boolean(d.action_plan.trim())).length;

  // Helper labels
  const hotelDisplayName =
    auditState?.hotel?.name ||
    auditState?.hotel_name ||
    (hotelId ? `Hotel #${hotelId}` : "Hotel");

  return (
    <div className="space-y-4 pb-16">
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={`fixed top-20 right-6 z-50 flex items-center gap-2 text-white text-xs px-3.5 py-2 rounded-xl shadow-xl animate-in fade-in slide-in-from-top-2 duration-200 ${
            feedback.type === "success" ? "bg-emerald-600" : "bg-red-600"
          }`}
        >
          {feedback.type === "success" ? (
            <Check className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white px-2 py-1 rounded-xl border border-gray-200/90 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition cursor-pointer shrink-0"
            title="Go back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-bold text-gray-900 flex items-center gap-1.5">
                Action Plan Questions Form
              </h1>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5 flex-wrap">
              <span className="flex items-center gap-1 font-medium text-gray-700">
                <Building className="h-3 w-3 text-gray-400" />
                {hotelDisplayName}
              </span>
              {(auditState?.check_in_date || auditState?.check_out_date) && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-gray-400" />
                    {auditState?.check_in_date || "—"} to {auditState?.check_out_date || "—"}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Header Controls: Action Plan List link, Autosave status, Reload, Submit All */}
        <div className="flex items-center gap-2 flex-wrap">
         
          <button
            type="button"
            onClick={handleSubmitAllActionPlans}
            disabled={submittingAll || loading || plansFilledCount === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#16367a] hover:bg-[#112a60] rounded-lg shadow-2xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {submittingAll ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving All...</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>Save All ({plansFilledCount}/{totalCount})</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <button
            onClick={loadQuestions}
            className="px-2.5 py-1 text-xs font-semibold bg-red-100 hover:bg-red-200 text-red-800 rounded-md transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="bg-white rounded-xl p-4 border border-gray-100 shadow-2xs space-y-3 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="h-3.5 bg-gray-200 rounded w-1/4" />
                <div className="h-3.5 bg-gray-100 rounded w-16" />
              </div>
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-14 bg-gray-100 rounded-lg" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && questions.length === 0 ? (
        <div className="bg-white rounded-xl p-8 text-center border border-gray-200/90 shadow-2xs">
          <ClipboardList className="h-8 w-8 text-gray-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-gray-700">No Action Plan Questions Found</p>
          <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
            No questions requiring action plans were returned for this audit.
          </p>
        </div>
      ) : (
        !loading && (
          <div className="space-y-3.5">
            {questions.map((q, idx) => {
              const reportId = Number(q.report_id ?? q.id);
              const draft = drafts[reportId] || {
                report_id: reportId,
                action_plan: "",
                responsible_person: "",
                due_date: "",
                priority: "Not Started",
                type: "internal",
                status: "Not Started",
                comments: "",
              };

              const questionTitle = getQuestionTitle(q, idx);
              const ratingDisplay = getRatingDisplay(q);
              const isNegative = isRatingNegative(q);

              return (
                <div
                  key={reportId}
                  id={`action-plan-card-${reportId}`}
                  className="bg-white rounded-xl border border-gray-200 shadow-2xs hover:shadow-xs transition overflow-hidden"
                >
                  {/* Compact Professional Question Header */}
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-gray-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[12px] font-bold px-2 py-0.5 rounded bg-red-700/80 text-white">
                        Q.{idx + 1}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-gray-700">
                        {questionTitle}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-center">
                      <span className="text-[11px] text-gray-500 font-medium">Auditor Rating:</span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                          isNegative
                            ? "bg-red-50 text-red-700 border-red-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {ratingDisplay}
                      </span>
                    </div>
                  </div>

                  {/* Form Body - Compact Action Plan Details, Responsible Person, Due Date, Priority, Action Type, and Save Button all in SAME ROW */}
                  <div className="p-2.5 sm:p-3 bg-white">
                    <div className="flex flex-col lg:flex-row lg:items-end gap-2">
                      {/* Action Plan Details */}
                      <div className="flex-1 min-w-0 lg:min-w-[160px]">
                        <label className="flex items-center justify-between text-[10px] font-semibold text-gray-600 mb-0.5">
                          <span>
                            Action Plan Details <span className="text-red-500">*</span>
                          </span>
                          {draft.savedSuccessfully && (
                            <span className="inline-flex items-center gap-1 text-[9.5px] text-emerald-600 font-medium">
                              <Check className="h-2.5 w-2.5" /> Saved
                            </span>
                          )}
                          {draft.isDirty && (
                            <span className="text-[9.5px] text-amber-600 font-medium">
                              Unsaved edits
                            </span>
                          )}
                        </label>
                        <Input
                          type="text"
                          value={draft.action_plan}
                          onChange={(e) =>
                            handleFieldChange(reportId, "action_plan", e.target.value, q.hotel_id)
                          }
                          placeholder="Describe corrective action plan..."
                          className="h-8 bg-white border-gray-200 text-[11px] text-gray-800 placeholder:text-[10px] placeholder:text-gray-400 focus-visible:border-[#16367a] focus-visible:ring-1 focus-visible:ring-[#16367a]/20 shadow-none px-2.5"
                        />
                      </div>

                      {/* Responsible Person */}
                      <div className="w-full sm:w-auto lg:w-32 shrink-0">
                        <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                          Responsible Person
                        </label>
                        <Input
                          type="text"
                          value={draft.responsible_person}
                          onChange={(e) =>
                            handleFieldChange(reportId, "responsible_person", e.target.value, q.hotel_id)
                          }
                          placeholder="Person name..."
                          autoComplete="off"
                          className="h-8 bg-white border-gray-200 text-[10px] text-gray-800 placeholder:text-[12px] placeholder:text-gray-400 focus-visible:border-[#16367a] focus-visible:ring-1 focus-visible:ring-[#16367a]/20 shadow-none px-2"
                        />
                      </div>

                      {/* Due Date */}
                      <div className="w-full sm:w-auto lg:w-28 shrink-0">
                        <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                          Due Date
                        </label>
                        <Input
                          type="date"
                          value={draft.due_date}
                          onChange={(e) =>
                            handleFieldChange(reportId, "due_date", e.target.value, q.hotel_id)
                          }
                          className="h-8 bg-white border-gray-200 text-[11px] text-gray-800 focus-visible:border-[#16367a] focus-visible:ring-1 focus-visible:ring-[#16367a]/20 cursor-pointer shadow-none px-1.5"
                        />
                      </div>

                      {/* Priority */}
                      <div className="w-full sm:w-auto lg:w-28 shrink-0">
                        <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                          Priority
                        </label>
                        <Select
                          value={draft.priority}
                          onValueChange={(val) => {
                            if (val) {
                              handleFieldChange(
                                reportId,
                                "priority",
                                val as DraftPlanState["priority"],
                                q.hotel_id
                              );
                            }
                          }}
                        >
                          <SelectTrigger className="w-full h-8 bg-white border-gray-200 text-[11px] px-2 focus:border-[#16367a] focus:ring-1 focus:ring-[#16367a]/20 font-medium [&_svg]:size-3">
                            <SelectValue placeholder="Priority">
                              {(val: string | null) => val || "Priority"}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent alignItemWithTrigger={false} className="bg-white border border-gray-200 shadow-md rounded-lg z-50">
                            <SelectItem value="Not Started" className="text-[11px] py-1 cursor-pointer">
                              Not Started
                            </SelectItem>
                            <SelectItem value="In Progress" className="text-[11px] py-1 cursor-pointer">
                              In Progress
                            </SelectItem>
                            <SelectItem value="On Hold" className="text-[11px] py-1 cursor-pointer">
                              On Hold
                            </SelectItem>
                            <SelectItem value="Completed" className="text-[11px] py-1 cursor-pointer">
                              Completed
                            </SelectItem>
                            <SelectItem value="Overdue" className="text-[11px] py-1 cursor-pointer">
                              Overdue
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Action Type */}
                      <div className="w-full sm:w-auto lg:w-32 shrink-0">
                        <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">
                          Action Type
                        </label>
                        <Select
                          value={draft.type}
                          onValueChange={(val) => {
                            if (val) {
                              handleFieldChange(
                                reportId,
                                "type",
                                val as DraftPlanState["type"],
                                q.hotel_id
                              );
                            }
                          }}
                        >
                          <SelectTrigger className="w-full h-8 bg-white border-gray-200 text-[11px] px-2 focus:border-[#16367a] focus:ring-1 focus:ring-[#16367a]/20 [&_svg]:size-3">
                            <SelectValue placeholder="Action Type">
                              {(val: string | null) =>
                                val === "external" ? "External Vendor" : "Internal Action"
                              }
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent alignItemWithTrigger={false} className="bg-white border border-gray-200 shadow-md rounded-lg z-50">
                            <SelectItem value="internal" className="text-[11px] py-1 cursor-pointer">
                              Internal Action
                            </SelectItem>
                            <SelectItem value="external" className="text-[11px] py-1 cursor-pointer">
                              External Vendor
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Save / Update Action Plan Button in Same Row */}
                      <div className="w-full sm:w-auto shrink-0 flex items-end">
                        <button
                          type="button"
                          onClick={() => handleSaveSingleActionPlan(reportId, q)}
                          disabled={draft.isSaving || !draft.action_plan.trim()}
                          className="w-full sm:w-auto h-8 inline-flex items-center justify-center gap-1 px-3 text-[11px] font-semibold text-white bg-[#16367a] hover:bg-[#112a60] rounded-lg shadow-2xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          {draft.isSaving ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin" />
                              <span>Saving...</span>
                            </>
                          ) : draft.id ? (
                            <>
                              <span>Update</span>
                            </>
                          ) : (
                            <>
                              <span>Save</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
};

export default ActionPlanQuestionsFormPage;
