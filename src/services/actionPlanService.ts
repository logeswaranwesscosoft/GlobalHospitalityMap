import api from "@/lib/api";

export interface ActionPlanItem {
  id?: number;
  report_id: number;
  responsible_person?: number | string | null;
  due_date?: string | null;
  action_plan: string;
  priority?: "Not Started" | "In Progress" | "On Hold" | "Completed" | "Overdue" | string;
  type?: "internal" | "external" | string;
  status?: "Not Started" | "In Progress" | "On Hold" | "Completed" | "Overdue" | string;
  comments?: string | null;
  department?: string | null;
  hotel_area?: string | null;
  evidence?: string | File | null;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface ActionPlanQuestionItem {
  id: number; // report ID or question ID
  report_id?: number;
  question_id?: number;
  hotel_id?: number;
  audit_id?: number;
  hotel_agents_id?: number;
  title?: string;
  question?: string | { id?: number; title?: string; question?: string; [key: string]: any };
  department_id?: number;
  department?: string | { id?: number; name?: string; department_name?: string };
  department_name?: string;
  hotel_area_id?: number;
  hotel_area?: string | { id?: number; name?: string; hotel_area_name?: string };
  hotel_area_name?: string;
  rating?: string | number | null;
  ratings?: string | number | null;
  score?: number | null;
  report?: string | null;
  reports?: string | null;
  comment?: string | null;
  comments?: string | null;
  media?: Array<{ id?: number; file?: string; file_path?: string; url?: string; name?: string }>;
  files?: Array<{ id?: number; file?: string; file_path?: string; url?: string; name?: string }>;
  report_media?: Array<{ id?: number; file?: string; file_path?: string; url?: string; name?: string }>;
  action_plan?: ActionPlanItem | string | null;
  action_plans?: ActionPlanItem[];
  [key: string]: any;
}

export interface CreateActionPlanItemPayload {
  report_id: number | string;
  responsible_person?: number | string | null;
  due_date?: string | null;
  action_plan: string;
  priority?: "Not Started" | "In Progress" | "On Hold" | "Completed" | "Overdue" | string;
  type?: "internal" | "external" | string;
  department?: string | null;
  hotel_area?: string | null;
  status?: string | null;
  comments?: string | null;
}

export interface CreateActionPlanPayload {
  hotel_id: number | string;
  audit_id: number | string;
  action_plans: CreateActionPlanItemPayload[];
}

export interface AutosaveActionPlanPayload {
  hotel_id: number | string;
  audit_id: number | string;
  report_id: number | string;
  field: string;
  value: any;
}

export interface UpdateActionPlanPayload {
  id: number | string;
  priority?: string;
  report_id?: number | string;
  hotel_id?: number | string;
  department?: string;
  action_plan: string;
  status?: string;
  comments?: string;
  evidence?: File | string | null;
  hotel_area?: string;
  due_date?: string;
  type?: string;
  responsible_person?: number | string;
}

export interface ActionPlanResponse {
  success?: boolean;
  message?: string;
  data?: any;
  [key: string]: any;
}

export const actionPlanService = {
  /**
   * curl -X 'GET' 'https://globalhospitalitymap.com/action_plan_question/{audit_id}'
   * Lists the questions requiring action plan for an audit
   */
  getActionPlanQuestions: async (auditId: number | string): Promise<any> => {
    const res = await api.get(`/action_plan_question/${auditId}`, {
      headers: {
        Accept: "*/*",
        "X-CSRF-TOKEN": "",
      },
    });
    return res.data;
  },

  /**
   * curl -X 'POST' 'https://globalhospitalitymap.com/create_action_plan'
   * Body: { hotel_id: 10, audit_id: 25, action_plans: [...] }
   */
  createActionPlan: async (payload: CreateActionPlanPayload): Promise<ActionPlanResponse> => {
    const cleanPayload = {
      hotel_id: Number(payload.hotel_id),
      audit_id: Number(payload.audit_id),
      action_plans: payload.action_plans.map((item) => {
        let respPerson: any = null;
        if (
          item.responsible_person !== undefined &&
          item.responsible_person !== null &&
          String(item.responsible_person).trim() !== ""
        ) {
          const trimmed = String(item.responsible_person).trim();
          respPerson = isNaN(Number(trimmed)) ? trimmed : Number(trimmed);
        }

        const cleanItem: Record<string, any> = {
          report_id: Number(item.report_id),
          responsible_person: respPerson,
          due_date: item.due_date || null,
          action_plan: String(item.action_plan || "").trim(),
          priority: item.priority || "Not Started",
          type: item.type || "internal",
        };
        if (item.department) cleanItem.department = String(item.department);
        if (item.hotel_area) cleanItem.hotel_area = String(item.hotel_area);
        if (item.status) cleanItem.status = String(item.status);
        if (item.comments) cleanItem.comments = String(item.comments);

        return cleanItem;
      }),
    };

    const res = await api.post("/create_action_plan", cleanPayload, {
      headers: {
        "Content-Type": "application/json",
        Accept: "*/*",
        "X-CSRF-TOKEN": "",
      },
    });
    return res.data;
  },

  /**
   * curl -X 'POST' 'https://globalhospitalitymap.com/autosave'
   * Body: { hotel_id: 10, audit_id: 25, report_id: 15, field: "action_plan", value: "..." }
   */
  autosaveActionPlan: async (payload: AutosaveActionPlanPayload): Promise<ActionPlanResponse> => {
    const cleanPayload = {
      hotel_id: Number(payload.hotel_id),
      audit_id: Number(payload.audit_id),
      report_id: Number(payload.report_id),
      field: payload.field,
      value: payload.value,
    };

    const res = await api.post("/autosave", cleanPayload, {
      headers: {
        "Content-Type": "application/json",
        Accept: "*/*",
        "X-CSRF-TOKEN": "",
      },
    });
    return res.data;
  },

  /**
   * curl -X 'POST' 'https://globalhospitalitymap.com/update_action_plan/{id}'
   * Multipart/form-data
   */
  updateActionPlan: async (
    id: number | string,
    payload: FormData | UpdateActionPlanPayload
  ): Promise<ActionPlanResponse> => {
    let formData: FormData;

    if (payload instanceof FormData) {
      formData = payload;
    } else {
      formData = new FormData();
      if (payload.priority !== undefined) formData.append("priority", payload.priority);
      if (payload.report_id !== undefined) formData.append("report_id", String(payload.report_id));
      if (payload.hotel_id !== undefined) formData.append("hotel_id", String(payload.hotel_id));
      if (payload.department !== undefined) formData.append("department", payload.department);
      if (payload.action_plan !== undefined) formData.append("action_plan", payload.action_plan);
      if (payload.status !== undefined) formData.append("status", payload.status);
      if (payload.comments !== undefined) formData.append("comments", payload.comments || "");
      if (payload.evidence instanceof File) {
        formData.append("evidence", payload.evidence);
      } else if (payload.evidence) {
        formData.append("evidence", String(payload.evidence));
      }
      if (payload.hotel_area !== undefined) formData.append("hotel_area", payload.hotel_area);
      if (payload.due_date !== undefined) formData.append("due_date", payload.due_date || "");
      if (payload.type !== undefined) formData.append("type", payload.type);
      if (payload.responsible_person !== undefined) {
        formData.append("responsible_person", String(payload.responsible_person));
      }
    }

    const res = await api.post(`/update_action_plan/${id}`, formData, {
      headers: {
        Accept: "*/*",
        "X-CSRF-TOKEN": "",
      },
    });
    return res.data;
  },

  /**
   * curl -X 'GET' 'https://globalhospitalitymap.com/delete_action_plan/{id}'
   */
  deleteActionPlan: async (id: number | string): Promise<ActionPlanResponse> => {
    const res = await api.get(`/delete_action_plan/${id}`, {
      headers: {
        Accept: "*/*",
        "X-CSRF-TOKEN": "",
      },
    });
    return res.data;
  },

  /**
   * curl -X 'GET' 'https://globalhospitalitymap.com/view_action_plan?search=Chennai&sort_by=created_at&sort_dir=desc&per_page=10&page=1'
   * Lists the action plans with search, sort, and pagination
   */
  getViewActionPlanList: async (params?: {
    search?: string;
    sort_by?: string;
    sort_dir?: "asc" | "desc" | "ASC" | "DESC" | string;
    per_page?: number;
    page?: number;
  }): Promise<any> => {
    const cleanParams: Record<string, any> = {};
    if (params?.search) cleanParams.search = params.search;
    if (params?.sort_by) cleanParams.sort_by = params.sort_by;
    if (params?.sort_dir) cleanParams.sort_dir = params.sort_dir.toLowerCase();
    if (params?.per_page) cleanParams.per_page = params.per_page;
    if (params?.page) cleanParams.page = params.page;

    const res = await api.get("/view_action_plan", {
      params: cleanParams,
      headers: {
        Accept: "*/*",
        "X-CSRF-TOKEN": "",
      },
    });
    return res.data;
  },

  /**
   * curl -X 'GET' 'https://globalhospitalitymap.com/view_action_plan_by_id/10?search=Housekeeping&status=pending&priority=In%20Progress&type=Internal&responsible_person=5&due_date_from=2026-11-01&due_date_to=2026-11-30&sort_by=due_date&sort_dir=asc&per_page=10'
   */
  viewActionPlanById: async (
    id: number | string,
    params?: {
      search?: string;
      status?: string;
      priority?: string;
      type?: string;
      responsible_person?: number | string;
      due_date_from?: string;
      due_date_to?: string;
      sort_by?: string;
      sort_dir?: "asc" | "desc" | "ASC" | "DESC" | string;
      per_page?: number;
      page?: number;
    }
  ): Promise<any> => {
    const cleanParams: Record<string, any> = {};
    if (params?.search) cleanParams.search = params.search;
    if (params?.status) cleanParams.status = params.status;
    if (params?.priority) cleanParams.priority = params.priority;
    if (params?.type) cleanParams.type = params.type;
    if (
      params?.responsible_person !== undefined &&
      params?.responsible_person !== null &&
      String(params?.responsible_person).trim() !== ""
    ) {
      cleanParams.responsible_person = params.responsible_person;
    }
    if (params?.due_date_from) cleanParams.due_date_from = params.due_date_from;
    if (params?.due_date_to) cleanParams.due_date_to = params.due_date_to;
    if (params?.sort_by) cleanParams.sort_by = params.sort_by;
    if (params?.sort_dir) cleanParams.sort_dir = params.sort_dir.toLowerCase();
    if (params?.per_page) cleanParams.per_page = params.per_page;
    if (params?.page) cleanParams.page = params.page;

    const res = await api.get(`/view_action_plan_by_id/${id}`, {
      params: cleanParams,
      headers: {
        Accept: "*/*",
        "X-CSRF-TOKEN": "",
      },
    });
    return res.data;
  },

  /**
   * curl -X 'GET' 'https://globalhospitalitymap.com/view_action_plan/{id}'
   */
  viewActionPlan: async (id: number | string): Promise<any> => {
    const res = await api.get(`/view_action_plan/${id}`, {
      headers: {
        Accept: "*/*",
        "X-CSRF-TOKEN": "",
      },
    });
    return res.data;
  },

  /**
   * curl -X 'POST' 'https://globalhospitalitymap.com/reporting_action_plan/{id}'
   * -H 'Content-Type: multipart/form-data'
   * -F 'status=done'
   * -F 'comments=Maintenance work completed successfully.'
   * -F 'evidence='
   */
  reportingActionPlan: async (
    id: number | string,
    payload: FormData | { status: string; comments?: string; evidence?: File | null }
  ): Promise<ActionPlanResponse> => {
    let formData: FormData;
    if (payload instanceof FormData) {
      formData = payload;
    } else {
      formData = new FormData();
      if (payload.status) formData.append("status", payload.status);
      if (payload.comments !== undefined) formData.append("comments", payload.comments || "");
      if (payload.evidence instanceof File) {
        formData.append("evidence", payload.evidence);
      }
    }

    const res = await api.post(`/reporting_action_plan/${id}`, formData, {
      headers: {
        Accept: "*/*",
        "X-CSRF-TOKEN": "",
      },
    });
    return res.data;
  },

  /**
   * curl -X 'GET' 'https://globalhospitalitymap.com/print_action_plan/{audit_id}'
   */
  getPrintActionPlan: async (auditId: number | string): Promise<any> => {
    const res = await api.get(`/print_action_plan/${auditId}`, {
      headers: {
        Accept: "*/*",
        "X-CSRF-TOKEN": "",
      },
    });
    return res.data;
  },
};

export default actionPlanService;
