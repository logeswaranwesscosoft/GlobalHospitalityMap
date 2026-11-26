import api from "@/lib/api";

export interface Department {
  id: number;
  department_name: string;
}

export interface HotelArea {
  id: number;
  hotel_area_name: string;
  department_id: number;
  department?: Department;
  department_name?: string;
  before_after?: number;
}

export interface QuestionItem {
  id: number;
  question: string;
  emotionalIntelligence: boolean;
  department: string;
  area: string;
  hotelAreaId?: number;
  hotelId?: number | null;
  hotelName?: string;
  typeOfQuestion?: number;
  smartType?: number | string;
  created: string;
}

export interface CreateQuestionPayload {
  title: string;
  hotel_area_id: number;
  hotel_id?: number | null;
  emotional_intelligence: number;
  type_of_question?: number;
  smart_type?: number;
  fields?: Array<{ label: string; type: string }>;
}

export interface UpdateQuestionPayload extends CreateQuestionPayload {}

export interface ListQuestionsParams {
  search?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc" | "ASC" | "DESC";
  per_page?: number;
  page?: number;
}

export interface GetDepartmentsQuestionParams {
  search?: string;
  active?: boolean | string;
  sort_by?: string;
  sort_dir?: "asc" | "desc" | "ASC" | "DESC";
  per_page?: number;
  page?: number;
  audit_id?: number | string;
}

export const departmentService = {
  // curl -X 'GET' 'https://globalhospitalitymap.com/get_departments'
  // -H 'accept: */*'
  // -H 'X-CSRF-TOKEN: '
  getDepartments: async () => {
    const res = await api.get("/get_departments", {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/get_departments_question/7'
  // -H 'accept: */*'
  // -H 'X-CSRF-TOKEN: '
  // -H 'audit_id: 7'
  getDepartmentsQuestion: async (
    params?: GetDepartmentsQuestionParams,
    auditId?: number | string
  ) => {
    const cleanParams: Record<string, any> = {};
    if (params) {
      if (params.search) cleanParams.search = params.search;
      if (params.active !== undefined) {
        cleanParams.active = params.active === true ? 1 : params.active === false ? 0 : params.active;
      }
      if (params.sort_by) cleanParams.sort_by = params.sort_by;
      if (params.sort_dir) cleanParams.sort_dir = params.sort_dir;
      if (params.per_page) cleanParams.per_page = params.per_page;
      if (params.page) cleanParams.page = params.page;
    }

    let effectiveAuditId = auditId ?? params?.audit_id;
    if (
      (effectiveAuditId === undefined || effectiveAuditId === null || effectiveAuditId === "") &&
      typeof window !== "undefined" &&
      window.location?.search
    ) {
      const urlAuditId = new URLSearchParams(window.location.search).get("audit_id");
      if (urlAuditId) effectiveAuditId = urlAuditId;
    }

    const headers: Record<string, string> = {
      "X-CSRF-TOKEN": "",
      accept: "*/*",
    };
    if (effectiveAuditId !== undefined && effectiveAuditId !== null && effectiveAuditId !== "") {
      headers["audit_id"] = String(effectiveAuditId);
      headers["audit-id"] = String(effectiveAuditId);
      headers["Audit-Id"] = String(effectiveAuditId);
      headers["X-Audit-Id"] = String(effectiveAuditId);
    }

    const url = effectiveAuditId
      ? `/get_departments_question/${effectiveAuditId}`
      : "/get_departments_question";

    try {
      const res = await api.get(url, {
        params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
        headers,
      });
      return res.data;
    } catch (err: any) {
      if (err?.response?.status === 404 && effectiveAuditId) {
        const fallbackRes = await api.get("/get_departments_question", {
          params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
          headers,
        });
        return fallbackRes.data;
      }
      throw err;
    }
  },

  /**
   * curl -X 'POST' 'https://globalhospitalitymap.com/create_departments'
   * Body: { "department_name": "..." }
   */
  createDepartment: async (department_name: string) => {
    const res = await api.post(
      "/create_departments",
      { department_name: department_name.trim() },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  /**
   * curl -X 'POST' 'https://globalhospitalitymap.com/update_department/{id}'
   * Body: { "department_name": "..." }
   */
  updateDepartment: async (id: number | string, department_name: string) => {
    const res = await api.post(
      `/update_department/${id}`,
      { department_name: department_name.trim() },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  /**
   * curl -X 'GET' 'https://globalhospitalitymap.com/delete_department/{id}'
   */
  deleteDepartment: async (id: number | string) => {
    const res = await api.get(`/delete_department/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/get_hotel_areas'
  // -H 'accept: */*'
  // -H 'X-CSRF-TOKEN: '
  getHotelAreas: async () => {
    const res = await api.get("/get_hotel_areas", {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/get_hotel_areas_question/7'
  // -H 'accept: */*'
  // -H 'X-CSRF-TOKEN: '
  // -H 'audit_id: 7'
  getHotelAreasQuestion: async (auditId?: number | string | { audit_id?: number | string }) => {
    let effectiveAuditId =
      typeof auditId === "object" && auditId !== null
        ? auditId.audit_id
        : auditId;

    if (
      (effectiveAuditId === undefined || effectiveAuditId === null || effectiveAuditId === "") &&
      typeof window !== "undefined" &&
      window.location?.search
    ) {
      const urlAuditId = new URLSearchParams(window.location.search).get("audit_id");
      if (urlAuditId) effectiveAuditId = urlAuditId;
    }

    const headers: Record<string, string> = {
      "X-CSRF-TOKEN": "",
      accept: "*/*",
    };
    if (effectiveAuditId !== undefined && effectiveAuditId !== null && effectiveAuditId !== "") {
      headers["audit_id"] = String(effectiveAuditId);
      headers["audit-id"] = String(effectiveAuditId);
      headers["Audit-Id"] = String(effectiveAuditId);
      headers["X-Audit-Id"] = String(effectiveAuditId);
    }

    const url = effectiveAuditId
      ? `/get_hotel_areas_question/${effectiveAuditId}`
      : "/get_hotel_areas_question";

    try {
      const res = await api.get(url, {
        headers,
      });
      return res.data;
    } catch (err: any) {
      if (err?.response?.status === 404 && effectiveAuditId) {
        const fallbackRes = await api.get("/get_hotel_areas_question", {
          headers,
        });
        return fallbackRes.data;
      }
      throw err;
    }
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/create_hotel_area'
  // Body: { "hotel_area_name": "...", "department_id": ..., "before_after": ... }
  createHotelArea: async (
    hotel_area_name: string,
    department_id: number | string,
    before_after: number = 0
  ) => {
    const res = await api.post(
      "/create_hotel_area",
      {
        hotel_area_name: hotel_area_name.trim(),
        department_id: Number(department_id),
        before_after: Number(before_after) || 0,
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/update_hotel_area/{id}'
  // Body: { "hotel_area_name": "...", "department_id": ..., "before_after": ... }
  updateHotelArea: async (
    id: number | string,
    hotel_area_name: string,
    department_id: number | string,
    before_after: number = 0
  ) => {
    const res = await api.post(
      `/update_hotel_area/${id}`,
      {
        hotel_area_name: hotel_area_name.trim(),
        department_id: Number(department_id),
        before_after: Number(before_after) || 0,
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  /**
   * curl -X 'GET' 'https://globalhospitalitymap.com/delete_hotel_area/{id}'
   */
  deleteHotelArea: async (id: number | string) => {
    const res = await api.get(`/delete_hotel_area/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  /**
   * curl -X 'POST' 'https://globalhospitalitymap.com/create_question'
   */
  createQuestion: async (payload: CreateQuestionPayload) => {
    const res = await api.post(
      "/create_question",
      {
        title: payload.title.trim(),
        hotel_area_id: Number(payload.hotel_area_id),
        hotel_id: payload.hotel_id ? Number(payload.hotel_id) : null,
        emotional_intelligence: Number(payload.emotional_intelligence) || 0,
        type_of_question: payload.type_of_question ?? 1,
        smart_type: payload.smart_type ?? 0,
        fields: payload.fields && payload.fields.length > 0 ? payload.fields : [
          { label: "Rating", type: "number" },
          { label: "Comments", type: "text" },
        ],
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  /**
   * curl -X 'POST' 'https://globalhospitalitymap.com/update_question/{id}'
   */
  updateQuestion: async (id: number | string, payload: UpdateQuestionPayload) => {
    const res = await api.post(
      `/update_question/${id}`,
      {
        title: payload.title.trim(),
        hotel_area_id: Number(payload.hotel_area_id),
        hotel_id: payload.hotel_id ? Number(payload.hotel_id) : null,
        emotional_intelligence: Number(payload.emotional_intelligence) || 0,
        type_of_question: payload.type_of_question ?? 1,
        smart_type: payload.smart_type ?? 0,
        fields: payload.fields && payload.fields.length > 0 ? payload.fields : [
          { label: "Rating", type: "number" },
          { label: "Comments", type: "text" },
        ],
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  /**
   * curl -X 'GET' 'https://globalhospitalitymap.com/delete_question/{id}'
   */
  deleteQuestion: async (id: number | string) => {
    const res = await api.get(`/delete_question/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  /**
   * curl -X 'POST' 'https://globalhospitalitymap.com/backend/api/list_question'
   */
  listQuestions: async (params: ListQuestionsParams = {}) => {
    const res = await api.post("/list_question", params, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },
};

export default departmentService;
