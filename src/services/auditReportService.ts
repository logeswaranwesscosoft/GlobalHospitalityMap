import api, { BASE_URL, getStoredToken } from "@/lib/api";

function toActiveParam(value: boolean | number | string): "1" | "0" {
  return value === true || value === 1 || value === "1" || value === "true" ? "1" : "0";
}

export interface ReportQuestionFile {
  id: number;
  file?: string;
  file_path?: string;
  path?: string;
  url?: string;
  name?: string;
  original_name?: string;
}

export interface ReportQuestionAnswer {
  id?: number;
  rating?: number | string | null;
  comment?: string | null;
  files?: ReportQuestionFile[];
  media?: ReportQuestionFile[];
  report_media?: ReportQuestionFile[];
}

export interface AuditReportQuestionItem {
  id: number;
  question_id?: number;
  title: string;
  question?: string;
  emotional_intelligence?: number | boolean;
  type_of_question?: number | string;
  smart_type?: number | string;
  department_id?: number;
  hotel_area_id?: number;
  department_name?: string;
  hotel_area_name?: string;
  department?: { id: number; name: string } | null;
  hotel_area?: { id: number; name: string } | null;
  // Answer fields returned by backend view endpoints (various shapes supported)
  rating?: number | string | null;
  comment?: string | null;
  report?: ReportQuestionAnswer | null;
  answer?: ReportQuestionAnswer | null;
  files?: ReportQuestionFile[];
  media?: ReportQuestionFile[];
  report_media?: ReportQuestionFile[];
  fields?: Array<{ label: string; type: string; value?: unknown }>;
}

export interface BeforeAfterItem {
  id: number;
  audit_id?: number;
  hotel_area_id?: number;
  hotel_area_name?: string;
  hotel_area?: { id: number; name: string } | null;
  area?: { id: number; name: string } | null;
  before_file?: string;
  after_file?: string;
  before_image?: string;
  after_image?: string;
  before_image_url?: string;
  after_image_url?: string;
  comment?: string | null;
  active?: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ScenarioItem {
  id: number;
  audit_id: number;
  scenario: string;
  active?: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export interface StarEmployeeItem {
  id: number;
  audit_id: number;
  name: string;
  reason: string;
  department?: string | null;
  active?: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AuditPaymentFile {
  id: number;
  file?: string;
  file_path?: string;
  path?: string;
  url?: string;
  name?: string;
}

export interface AuditPaymentItem {
  id: number;
  audit_id: number;
  total_amount: number | string;
  comments?: string | null;
  files?: AuditPaymentFile[];
  images?: AuditPaymentFile[];
  payment_files?: AuditPaymentFile[];
  media?: AuditPaymentFile[];
  active?: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AuditSummaryMediaItem {
  id: number;
  file?: string;
  file_path?: string;
  path?: string;
  url?: string;
  file_to?: string;
  type?: string;
  file_type?: string;
  name?: string;
  [key: string]: unknown;
}

export interface AuditSummaryItem {
  id: number;
  audit_id: number;
  department_id: number;
  hotel_area_id: number;
  hotel_id: number;
  associate?: string | null;
  date?: string | null;
  time?: string | null;
  summary?: string | null;
  outstanding_service?: string | null;
  other_critical_observations?: string | null;
  department?: { id: number; name: string } | null;
  hotel_area?: { id: number; name: string } | null;
  hotel?: { id: number; name: string } | null;
  media?: AuditSummaryMediaItem[];
  files?: AuditSummaryMediaItem[];
  created_at?: string;
}

export interface ExecutiveReportDataPayload {
  hotel_id: number;
  audit_id: number;
  overall_performance: string;
  strength: string;
  areas_for_improvement: string;
  conclusion: string;
  critical_issue?: string | null;
}

export interface DepartmentNotApplicableItem {
  id: number;
  audit_id: number;
  department_id: number;
  hotel_id?: number;
  comments: string;
  created_at?: string;
  updated_at?: string;
  department?: { id: number; name?: string; department_name?: string } | null;
}

export const auditReportService = {
  // ---------------------------------------------------------------------------
  // 1. Brand Standard Report Questions & Answers
  // ---------------------------------------------------------------------------

  // curl -X 'GET' 'https://globalhospitalitymap.com/audit_report_question_view_by_department/{hotel_id}/{audit_id}/{department_id}'
  viewQuestionsByDepartment: async (
    hotelId: number | string,
    auditId: number | string,
    departmentId: number | string
  ) => {
    const res = await api.get(
      `/audit_report_question_view_by_department/${hotelId}/${auditId}/${departmentId}`,
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/audit_report_question_view_by_hotel_area/{hotel_id}/{audit_id}/{hotel_area_id}'
  viewQuestionsByHotelArea: async (
    hotelId: number | string,
    auditId: number | string,
    hotelAreaId: number | string
  ) => {
    const res = await api.get(
      `/audit_report_question_view_by_hotel_area/${hotelId}/${auditId}/${hotelAreaId}`,
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/answer_audit_report_question/{hotel_id}/{audit_id}/{question_id}'
  answerQuestion: async (
    hotelId: number | string,
    auditId: number | string,
    questionId: number | string,
    payload: {
      rating: 0 | 1 | 3;
      comment?: string;
      files?: File[];
      deletefile?: number[];
    }
  ) => {
    const formData = new FormData();
    formData.append("rating", String(payload.rating));
    if (payload.comment !== undefined && payload.comment !== null) {
      formData.append("comment", payload.comment);
    }
    if (payload.files && payload.files.length > 0) {
      payload.files.forEach((file) => {
        formData.append("file[]", file);
      });
    }
    if (payload.deletefile && payload.deletefile.length > 0) {
      payload.deletefile.forEach((fileId) => {
        formData.append("deletefile[]", String(fileId));
      });
    }
    const res = await api.post(
      `/answer_audit_report_question/${hotelId}/${auditId}/${questionId}`,
      formData,
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // ---------------------------------------------------------------------------
  // 2. Executive Summary / Main Report Data
  // ---------------------------------------------------------------------------

  // curl -X 'GET' 'https://globalhospitalitymap.com/get_report_data/{audit_id}'
  getReportData: async (
    auditId: number | string,
    params?: { search?: string; active?: boolean | 0 | 1 }
  ) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.active !== undefined) query.set("active", toActiveParam(params.active));
    const qs = query.toString();
    const res = await api.get(`/get_report_data/${auditId}${qs ? `?${qs}` : ""}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/store_report_data'
  storeReportData: async (payload: ExecutiveReportDataPayload) => {
    const res = await api.post(
      "/store_report_data",
      {
        hotel_id: Number(payload.hotel_id),
        audit_id: Number(payload.audit_id),
        overall_performance: payload.overall_performance,
        strength: payload.strength,
        areas_for_improvement: payload.areas_for_improvement,
        conclusion: payload.conclusion,
        critical_issue: payload.critical_issue || null,
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // ---------------------------------------------------------------------------
  // 3. Before and After Hotel Area
  // ---------------------------------------------------------------------------

  // curl -X 'GET' 'https://globalhospitalitymap.com/get_before_after/{audit_id}'
  getBeforeAfter: async (
    auditId: number | string,
    params?: {
      search?: string;
      sort_by?: string;
      sort_dir?: string;
      hotel_area_id?: number;
      active?: boolean | 0 | 1;
      per_page?: number;
      page?: number;
    }
  ) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    query.set("sort_by", params?.sort_by || "created_at");
    query.set("sort_dir", params?.sort_dir || "desc");
    if (params?.hotel_area_id) query.set("hotel_area_id", String(params.hotel_area_id));
    if (params?.active !== undefined) query.set("active", toActiveParam(params.active));
    query.set("per_page", String(params?.per_page ?? 50));
    query.set("page", String(params?.page ?? 1));

    const res = await api.get(`/get_before_after/${auditId}?${query.toString()}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/create_before_after'
  createBeforeAfter: async (payload: {
    audit_id: number | string;
    hotel_area_id: number | string;
    before_image: File;
    after_image: File;
    comment?: string;
  }) => {
    const formData = new FormData();
    formData.append("audit_id", String(payload.audit_id));
    formData.append("before_image[]", payload.before_image);
    formData.append("after_image[]", payload.after_image);
    formData.append("hotel_area_id[]", String(payload.hotel_area_id));
    formData.append("comment[]", payload.comment || "");

    const res = await api.post("/create_before_after", formData, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/edit_before_after'
  editBeforeAfter: async (payload: {
    id: number | string;
    hotel_area_id?: number | string;
    before_image?: File | null;
    after_image?: File | null;
    comment?: string;
  }) => {
    const formData = new FormData();
    formData.append("id", String(payload.id));
    if (payload.before_image) formData.append("before_image", payload.before_image);
    if (payload.after_image) formData.append("after_image", payload.after_image);
    if (payload.comment !== undefined) formData.append("comment", payload.comment);
    if (payload.hotel_area_id) formData.append("hotel_area_id", String(payload.hotel_area_id));

    const res = await api.post("/edit_before_after", formData, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/delete_before_after/{id}'
  deleteBeforeAfter: async (id: number | string) => {
    const res = await api.get(`/delete_before_after/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // ---------------------------------------------------------------------------
  // 4. Department / Area Summaries
  // ---------------------------------------------------------------------------

  // curl -X 'POST' 'https://globalhospitalitymap.com/add_summary' or 'https://globalhospitalitymap.com/addAuditSummary'
  addSummary: async (payload: {
    audit_id: number | string;
    department_id: number | string;
    hotel_area_id: number | string;
    hotel_id: number | string;
    associate?: string;
    date?: string;
    time?: string;
    summary?: string;
    outstanding_service?: string;
    other_critical_observations?: string;
    summary_files?: File[];
    outstanding_service_files?: File[];
    other_critical_observations_files?: File[];
  }) => {
    const formData = new FormData();
    formData.append("audit_id", String(payload.audit_id));
    formData.append("department_id", String(payload.department_id));
    formData.append("hotel_area_id", String(payload.hotel_area_id));
    formData.append("hotel_id", String(payload.hotel_id));
    if (payload.associate !== undefined && payload.associate !== null) {
      formData.append("associate", payload.associate);
    }
    if (payload.date !== undefined && payload.date !== null) {
      formData.append("date", payload.date);
    }
    if (payload.time !== undefined && payload.time !== null) {
      formData.append("time", payload.time);
    }
    if (payload.summary !== undefined) formData.append("summary", payload.summary);
    if (payload.outstanding_service !== undefined) {
      formData.append("outstanding_service", payload.outstanding_service);
    }
    if (payload.other_critical_observations !== undefined) {
      formData.append("other_critical_observations", payload.other_critical_observations);
    }
    payload.summary_files?.forEach((f) => formData.append("summary_file[]", f));
    payload.outstanding_service_files?.forEach((f) =>
      formData.append("outstanding_service_file[]", f)
    );
    payload.other_critical_observations_files?.forEach((f) =>
      formData.append("other_critical_observations_file[]", f)
    );

    try {
      const res = await api.post("/add_summary", formData, {
        headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
      });
      return res.data;
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number } };
      if (axiosErr?.response?.status === 404) {
        const res = await api.post("/addAuditSummary", formData, {
          headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
        });
        return res.data;
      }
      throw err;
    }
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/delete_summary_file?id={id}'
  deleteSummaryFile: async (id: number | string) => {
    const res = await api.get(`/delete_summary_file?id=${encodeURIComponent(String(id))}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/get_summary/{audit_id}/{department_id}/{hotel_area_id}/{hotel_id}'
  getSummary: async (
    auditId: number | string,
    departmentId: number | string,
    hotelAreaId: number | string,
    hotelId: number | string,
    params?: {
      search?: string;
      file_to?: string;
      sort_by?: string;
      sort_dir?: string;
      per_page?: number;
      page?: number;
    }
  ) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.file_to) query.set("file_to", params.file_to);
    query.set("sort_by", params?.sort_by || "created_at");
    query.set("sort_dir", params?.sort_dir || "desc");
    query.set("per_page", String(params?.per_page ?? 20));
    query.set("page", String(params?.page ?? 1));

    const res = await api.get(
      `/get_summary/${auditId}/${departmentId}/${hotelAreaId}/${hotelId}?${query.toString()}`,
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/get_audit_summary/{audit_id}'
  getAuditSummary: async (
    auditId: number | string,
    params?: {
      search?: string;
      department_id?: number;
      hotel_area_id?: number;
      hotel_id?: number;
      active?: boolean | 0 | 1;
      sort_by?: string;
      sort_dir?: string;
      per_page?: number;
      page?: number;
    }
  ) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.department_id) query.set("department_id", String(params.department_id));
    if (params?.hotel_area_id) query.set("hotel_area_id", String(params.hotel_area_id));
    if (params?.hotel_id) query.set("hotel_id", String(params.hotel_id));
    if (params?.active !== undefined) query.set("active", toActiveParam(params.active));
    query.set("sort_by", params?.sort_by || "created_at");
    query.set("sort_dir", params?.sort_dir || "desc");
    query.set("per_page", String(params?.per_page ?? 20));
    query.set("page", String(params?.page ?? 1));

    const res = await api.get(`/get_audit_summary/${auditId}?${query.toString()}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // ---------------------------------------------------------------------------
  // 5. Audit Scenarios
  // ---------------------------------------------------------------------------

  // curl -X 'GET' 'https://globalhospitalitymap.com/get_scenarios/{audit_id}'
  getScenarios: async (
    auditId: number | string,
    params?: {
      search?: string;
      active?: boolean | 0 | 1;
      sort_by?: string;
      sort_dir?: string;
      per_page?: number;
      page?: number;
    }
  ) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    query.set("active", params?.active !== undefined ? toActiveParam(params.active) : "1");
    query.set("sort_by", params?.sort_by || "created_at");
    query.set("sort_dir", params?.sort_dir || "desc");
    query.set("per_page", String(params?.per_page ?? 50));
    query.set("page", String(params?.page ?? 1));

    const res = await api.get(`/get_scenarios/${auditId}?${query.toString()}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/add_scenario'
  addScenario: async (payload: { audit_id: number | string; scenario: string[] }) => {
    const res = await api.post(
      "/add_scenario",
      {
        audit_id: Number(payload.audit_id),
        scenario: payload.scenario,
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/edit_scenario/{id}'
  editScenario: async (
    id: number | string,
    payload: { id: number | string; audit_id: number | string; scenario: string[] }
  ) => {
    const res = await api.post(
      `/edit_scenario/${id}`,
      {
        id: Number(payload.id),
        audit_id: Number(payload.audit_id),
        scenario: payload.scenario,
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/delete_scenario/{id}'
  deleteScenario: async (id: number | string) => {
    const res = await api.get(`/delete_scenario/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // ---------------------------------------------------------------------------
  // 6. Star Employees
  // ---------------------------------------------------------------------------

  // curl -X 'GET' 'https://globalhospitalitymap.com/get_star_employees/{audit_id}'
  getStarEmployees: async (
    auditId: number | string,
    params?: {
      search?: string;
      department?: string;
      active?: boolean | 0 | 1;
      sort_by?: string;
      sort_dir?: string;
      per_page?: number;
      page?: number;
    }
  ) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.department) query.set("department", params.department);
    if (params?.active !== undefined) query.set("active", toActiveParam(params.active));
    query.set("sort_by", params?.sort_by || "created_at");
    query.set("sort_dir", params?.sort_dir || "desc");
    query.set("per_page", String(params?.per_page ?? 50));
    query.set("page", String(params?.page ?? 1));

    const res = await api.get(`/get_star_employees/${auditId}?${query.toString()}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/star_employe/{id}'
  getStarEmployeeById: async (id: number | string) => {
    const res = await api.get(`/star_employe/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/add_star_employee'
  addStarEmployee: async (payload: {
    name: string;
    audit_id: number | string;
    reason: string;
    department?: string;
  }) => {
    const res = await api.post(
      "/add_star_employee",
      {
        name: payload.name,
        audit_id: Number(payload.audit_id),
        reason: payload.reason,
        department: payload.department || null,
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/edit_star_employee'
  editStarEmployee: async (payload: {
    id: number | string;
    name: string;
    audit_id: number | string;
    reason: string;
    department?: string;
  }) => {
    const res = await api.post(
      "/edit_star_employee",
      {
        id: Number(payload.id),
        name: payload.name,
        audit_id: Number(payload.audit_id),
        reason: payload.reason,
        department: payload.department || null,
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/delete_star_employee/{id}'
  deleteStarEmployee: async (id: number | string) => {
    const res = await api.get(`/delete_star_employee/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // ---------------------------------------------------------------------------
  // 7. Auditor Expenses / Payments
  // ---------------------------------------------------------------------------

  // curl -X 'GET' 'https://globalhospitalitymap.com/get_payments/{audit_id}'
  getPayments: async (
    auditId: number | string,
    params?: {
      search?: string;
      active?: boolean | 0 | 1;
      sort_by?: string;
      sort_dir?: string;
      per_page?: number;
      page?: number;
    }
  ) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.active !== undefined) query.set("active", toActiveParam(params.active));
    query.set("sort_by", params?.sort_by || "created_at");
    query.set("sort_dir", params?.sort_dir || "desc");
    query.set("per_page", String(params?.per_page ?? 50));
    query.set("page", String(params?.page ?? 1));

    const res = await api.get(`/get_payments/${auditId}?${query.toString()}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/get_payment/{id}'
  getPaymentById: async (id: number | string) => {
    const res = await api.get(`/get_payment/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/add_payment'
  addPayment: async (payload: {
    audit_id: number | string;
    newRows: Array<{ comments: string; total_amount: number | string; files?: File[] }>;
    existingRows: Array<{
      id: number | string;
      comments: string;
      total_amount: number | string;
      files?: File[];
    }>;
  }) => {
    const formData = new FormData();
    formData.append("audit_id", String(payload.audit_id));

    payload.newRows.forEach((row, index) => {
      formData.append(`comments[${index}]`, row.comments || "");
      formData.append(`total_amount[${index}]`, String(Number(row.total_amount) || 0));
      if (row.files && row.files.length > 0) {
        // Primary file per Swagger & Laravel add_payment indexing
        formData.append(`file[${index}]`, row.files[0]);
      }
    });

    payload.existingRows.forEach((row) => {
      formData.append("existing_ids[]", String(row.id));
      formData.append(`existing_comments[${row.id}]`, row.comments || "");
      formData.append(`existing_total_amount[${row.id}]`, String(Number(row.total_amount) || 0));
      row.files?.forEach((f) => {
        formData.append(`existing_file[${row.id}][]`, f);
      });
    });

    const res = await api.post("/add_payment", formData, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'PATCH' 'https://globalhospitalitymap.com/update_payment/{id}'
  updatePayment: async (
    id: number | string,
    payload: {
      comments?: string;
      total_amount?: number | string;
      files?: File[];
      audit_id?: number | string;
    }
  ) => {
    const hasFiles = payload.files && payload.files.length > 0;
    const totalAmount =
      payload.total_amount !== undefined
        ? Math.round(Number(payload.total_amount) || 0)
        : 0;

    // Strategy 1: Laravel standard method spoofing (POST with _method=PATCH)
    // PHP's SAPI only parses multipart/form-data natively on POST requests.
    // Laravel inspects _method / X-HTTP-Method-Override to route to the PATCH handler.
    const formData = new FormData();
    formData.append("_method", "PATCH");
    if (payload.comments !== undefined) {
      formData.append("comments", payload.comments ?? "");
    }
    formData.append("total_amount", String(totalAmount));
    if (payload.audit_id !== undefined) {
      formData.append("audit_id", String(payload.audit_id));
    }
    payload.files?.forEach((f) => formData.append("files[]", f));

    try {
      const res = await api.post(`/update_payment/${id}`, formData, {
        headers: {
          "X-HTTP-Method-Override": "PATCH",
          "X-CSRF-TOKEN": "",
          accept: "*/*",
        },
      });
      return res.data;
    } catch (err: any) {
      const status = err?.response?.status;

      // Strategy 2: If no files attached, send pure application/json directly to PATCH route
      // Laravel natively parses JSON body on PATCH routes directly from php://input
      if (!hasFiles && (status === 422 || status === 405)) {
        try {
          const jsonBody: Record<string, unknown> = {
            total_amount: totalAmount,
          };
          if (payload.comments !== undefined) {
            jsonBody.comments = payload.comments ?? "";
          }
          if (payload.audit_id !== undefined) {
            jsonBody.audit_id = Number(payload.audit_id) || payload.audit_id;
          }

          const patchRes = await api.patch(`/update_payment/${id}`, jsonBody, {
            headers: {
              "Content-Type": "application/json",
              "X-CSRF-TOKEN": "",
              accept: "*/*",
            },
          });
          return patchRes.data;
        } catch (patchErr) {
          void patchErr;
        }
      }

      // Strategy 3: Reliable fallback to /add_payment with existing_ids[] if audit_id is available
      if (payload.audit_id && (status === 422 || status === 405)) {
        try {
          const fallbackRes = await auditReportService.addPayment({
            audit_id: payload.audit_id,
            newRows: [],
            existingRows: [
              {
                id,
                comments: payload.comments ?? "",
                total_amount: totalAmount,
                files: payload.files,
              },
            ],
          });
          return fallbackRes;
        } catch (fallbackErr) {
          void fallbackErr;
        }
      }

      throw err;
    }
  },

  // curl -X 'DELETE' 'https://globalhospitalitymap.com/delete_payment/{id}'
  deletePayment: async (id: number | string) => {
    const res = await api.delete(`/delete_payment/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/report_done/{audit_id}'
  // Note: Laravel's report_done returns 302 Found (my_audit on success, back() on failure).
  // Use fetch with redirect: "manual" so the browser does NOT follow the 302 redirect to audit_report_form.
  reportDone: async (auditId: number | string) => {
    const token = getStoredToken();
    const baseUrl = BASE_URL.replace(/\/+$/, "");
    const res = await fetch(`${baseUrl}/report_done/${auditId}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "X-CSRF-TOKEN": "",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      redirect: "manual",
    });

    if (res.type === "opaqueredirect" || res.status === 302) {
      return { redirected: true, status: 302 };
    }

    const contentType = res.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await res.json().catch(() => null)
      : await res.text().catch(() => null);

    if (!res.ok) {
      const msg =
        (typeof data === "object" && data && (data.message || data.error)) ||
        `Request failed with status ${res.status}`;
      const error = new Error(String(msg)) as Error & {
        response?: { status: number; data: unknown };
      };
      error.response = { status: res.status, data };
      throw error;
    }

    if (typeof data === "object" && data !== null) {
      return { redirected: false, ...data };
    }

    return { redirected: false, success: true, data };
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/show_report/{audit_id}'
  showReport: async (auditId: number | string) => {
    const res = await api.get(`/show_report/${auditId}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // ---------------------------------------------------------------------------
  // Department Not Applicable
  // ---------------------------------------------------------------------------

  // curl -X 'POST' 'https://globalhospitalitymap.com/create_department_notapplicable'
  createDepartmentNotApplicable: async (payload: {
    audit_id: number | string;
    department_id: number | string;
    hotel_id: number | string;
    comments: string;
  }) => {
    const res = await api.post(
      "/create_department_notapplicable",
      {
        audit_id: Number(payload.audit_id),
        department_id: Number(payload.department_id),
        hotel_id: Number(payload.hotel_id),
        comments: payload.comments,
      },
      {
        headers: { "X-CSRF-TOKEN": "", accept: "*/*", "Content-Type": "application/json" },
      }
    );
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/update_department_notapplicable'
  updateDepartmentNotApplicable: async (payload: {
    id: number | string;
    audit_id: number | string;
    department_id: number | string;
    hotel_id: number | string;
    comments: string;
  }) => {
    const res = await api.post(
      "/update_department_notapplicable",
      {
        id: Number(payload.id),
        audit_id: Number(payload.audit_id),
        department_id: Number(payload.department_id),
        hotel_id: Number(payload.hotel_id),
        comments: payload.comments,
      },
      {
        headers: { "X-CSRF-TOKEN": "", accept: "*/*", "Content-Type": "application/json" },
      }
    );
    return res.data;
  },

  // curl -X 'DELETE' 'https://globalhospitalitymap.com/delete_department_notapplicable'
  deleteDepartmentNotApplicable: async (payload: {
    id: number | string;
    audit_id: number | string;
    department_id: number | string;
    hotel_id: number | string;
  }) => {
    const res = await api.delete("/delete_department_notapplicable", {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*", "Content-Type": "application/json" },
      data: {
        id: Number(payload.id),
        audit_id: Number(payload.audit_id),
        department_id: Number(payload.department_id),
        hotel_id: Number(payload.hotel_id),
      },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/view_department_notapplicable/{audit_id}'
  viewDepartmentNotApplicable: async (auditId: number | string) => {
    const res = await api.get(`/view_department_notapplicable/${auditId}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },
};

