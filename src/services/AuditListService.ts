import api from "@/lib/api";

export interface AuditHotel {
  id: number;
  name: string;
  address?: string;
  country?: string;
  state?: string;
  city?: string;
  status?: number;
}

export interface AuditAgent {
  id: number;
  name: string;
  email?: string;
  phone?: string;
}

export interface AuditItem {
  id: number;
  user_id?: number;
  agent_id: number;
  hotel_id: number;
  check_in_date?: string;
  check_out_date?: string;
  smart_type?: number;
  status?: number | string;
  qa_id?: number | string | null;
  active?: number;
  hotel?: AuditHotel | null;
  agent?: AuditAgent | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateAuditPayload {
  hotel_id: number;
  agent_id: number;
  checkin: string;
  checkout: string;
  smart_type?: number;
}

export interface UpdateAuditPayload {
  hotel_id: number;
  agent_id: number;
  check_in_date: string;
  check_out_date: string;
  smart_type?: number;
}

export interface ViewAuditParams {
  search?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc" | "ASC" | "DESC";
  per_page?: number;
  page?: number;
}

export const AuditListService = {
  // curl -X 'GET' 'https://globalhospitalitymap.com/view_audit?search=...&sort_by=created_at&sort_dir=desc&per_page=10&page=1'
  // -H 'accept: */*'
  // -H 'X-CSRF-TOKEN: '
  viewAudit: async (params: ViewAuditParams = {}) => {
    const cleanParams: Record<string, any> = {};
    if (params.search) cleanParams.search = params.search;
    if (params.sort_by) cleanParams.sort_by = params.sort_by;
    if (params.sort_dir) cleanParams.sort_dir = params.sort_dir.toLowerCase();
    if (params.per_page) cleanParams.per_page = params.per_page;
    if (params.page) cleanParams.page = params.page;

    const res = await api.get("/view_audit", {
      params: cleanParams,
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/createAudit'
  // Body: { hotel_id, agent_id, checkin, checkout }
  createAudit: async (payload: CreateAuditPayload) => {
    const res = await api.post(
      "/createAudit",
      {
        hotel_id: Number(payload.hotel_id),
        agent_id: Number(payload.agent_id),
        checkin: payload.checkin,
        checkout: payload.checkout,
        smart_type: Number(payload.smart_type ?? 0),
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/updateAudit/{id}'
  // Body: { hotel_id, agent_id, check_in_date, check_out_date, smart_type }
  updateAudit: async (id: number | string, payload: UpdateAuditPayload) => {
    const res = await api.post(
      `/updateAudit/${id}`,
      {
        hotel_id: Number(payload.hotel_id),
        agent_id: Number(payload.agent_id),
        check_in_date: payload.check_in_date,
        check_out_date: payload.check_out_date,
        smart_type: payload.smart_type !== undefined ? Number(payload.smart_type) : 0,
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/deleteAudit/{id}'
  // -H 'accept: */*'
  // -H 'X-CSRF-TOKEN: '
  deleteAudit: async (id: number | string) => {
    const res = await api.get(`/deleteAudit/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },
};

export * from "./auditReportService";


export default AuditListService;

