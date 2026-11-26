import api from "@/lib/api";

export interface HotelUserItem {
  id: number;
  user_id?: number;
  hotel_id?: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  country?: string;
  state?: string;
  city?: string;
  role_name?: string;
  user_type?: string;
  add_by?: number;
  profile_photo_path?: string | null;
  profile_photo_url?: string;
  edit?: boolean | number;
  status?: string | number;
  active?: boolean | number;
  created_at?: string;
  updated_at?: string;
  hotel?: {
    id: number;
    name: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
  };
  hotels?: Array<{
    id: number;
    name: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
  }>;
}

export interface ListHotelUserParams {
  search?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc" | "ASC" | "DESC";
  per_page?: number;
  page?: number;
}

export interface ListAllReportParams {
  search?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc" | "ASC" | "DESC";
  per_page?: number;
  page?: number;
}

export interface AuditReportItem {
  id: number;
  audit_id?: number;
  hotel_id?: number;
  agent_id?: number;
  user_id?: number;
  qa_id?: number | string | null;
  status: number | string;
  check_in_date?: string;
  check_out_date?: string;
  checkin?: string;
  checkout?: string;
  active?: number;
  smart_type?: number;
  created_at?: string;
  updated_at?: string;
  hotel?: {
    id?: number;
    name: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    ratings?: any;
    status?: string | number;
  };
  agent?: {
    id?: number;
    name: string;
    email?: string;
    phone?: string;
  };
  user?: {
    id?: number;
    name: string;
    email?: string;
  };
  [key: string]: any;
}

export interface CreateHotelUserPayload {
  name: string;
  phone: string;
  address?: string;
  country: string;
  state: string;
  city: string;
  email: string;
  edit: boolean;
  hotel_id: number;
  [key: string]: any;
}

export interface AddUserToHotelPayload {
  user_id: number;
  hotel_id: number;
}

export interface RemoveUserFromHotelPayload {
  user_id: number;
  hotel_id: number;
}

export interface UpdateUserHotelPayload {
  id: number;
  name: string;
  address: string;
  country: string;
  state: string;
  city: string;
}

export interface ChangeRequestPayload {
  audit_id: number | string;
  change_request: string;
}

export interface ChangeRequestResponse {
  success?: boolean;
  message?: string;
  data?: any;
  [key: string]: any;
}

export const hotelService = {
  // curl -X 'GET' 'https://globalhospitalitymap.com/list_all_report?search=Chennai&sort_by=created_at&sort_dir=desc&per_page=10&page=1'
  // -H 'accept: */*'
  // -H 'X-CSRF-TOKEN: '
  listAllReport: async (params: ListAllReportParams = {}) => {
    const cleanParams: Record<string, any> = {};
    if (params.search) cleanParams.search = params.search;
    if (params.sort_by) cleanParams.sort_by = params.sort_by;
    if (params.sort_dir) cleanParams.sort_dir = params.sort_dir.toLowerCase();
    if (params.per_page) cleanParams.per_page = params.per_page;
    if (params.page) cleanParams.page = params.page;

    const res = await api.get("/list_all_report", {
      params: cleanParams,
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/list_all_hotel_user?search=John&sort_by=name&sort_dir=desc&per_page=10&page=1'
  listAllHotelUser: async (params: ListHotelUserParams = {}) => {
    const cleanParams: Record<string, any> = {};
    if (params.search) cleanParams.search = params.search;
    if (params.sort_by) cleanParams.sort_by = params.sort_by;
    if (params.sort_dir) cleanParams.sort_dir = params.sort_dir.toLowerCase();
    if (params.per_page) cleanParams.per_page = params.per_page;
    if (params.page) cleanParams.page = params.page;

    const res = await api.get("/list_all_hotel_user", {
      params: cleanParams,
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/add_user_to_hotel'
  // -H 'accept: */*' -H 'Content-Type: application/json' -H 'X-CSRF-TOKEN: '
  // Body: { "user_id": 5, "hotel_id": 10 }
  addUserToHotel: async (payload: AddUserToHotelPayload) => {
    const res = await api.post(
      "/add_user_to_hotel",
      {
        user_id: Number(payload.user_id),
        hotel_id: Number(payload.hotel_id),
      },
      {
        headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
      }
    );
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/remove_user_from_hotel'
  // -H 'accept: */*' -H 'Content-Type: application/json' -H 'X-CSRF-TOKEN: '
  // Body: { "user_id": 5, "hotel_id": 10 }
  removeUserFromHotel: async (payload: RemoveUserFromHotelPayload) => {
    const res = await api.post(
      "/remove_user_from_hotel",
      {
        user_id: Number(payload.user_id),
        hotel_id: Number(payload.hotel_id),
      },
      {
        headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
      }
    );
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/create_hotel_user'
  // Body: { name, phone, address, country, state, city, email, edit, hotel_id }
  createHotelUser: async (payload: CreateHotelUserPayload) => {
    const res = await api.post("/create_hotel_user", payload, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'DELETE' 'https://globalhospitalitymap.com/remove_hotel_user/{hotel_id}/{user_id}'
  removeHotelUser: async (hotelId: number | string, userId: number | string) => {
    const res = await api.get(`/remove_hotel_user/${hotelId}/${userId}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'PUT' 'https://globalhospitalitymap.com/user_hotel_update'
  // -H 'accept: */*' -H 'Content-Type: application/json' -H 'X-CSRF-TOKEN: '
  // Body: { "id": 10, "name": "Grand Hotel", "address": "MG Road", "country": "India", "state": "Tamil Nadu", "city": "Chennai" }
  userHotelUpdate: async (payload: UpdateUserHotelPayload) => {
    // Only send the exact 6 keys required by the API - no unwanted fields
    const cleanPayload: UpdateUserHotelPayload = {
      id: Number(payload.id),
      name: String(payload.name ?? "").trim(),
      address: String(payload.address ?? "").trim(),
      country: String(payload.country ?? "").trim(),
      state: String(payload.state ?? "").trim(),
      city: String(payload.city ?? "").trim(),
    };

    const res = await api.post("/user_hotel_update", cleanPayload, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/change_request'
  // -H 'accept: */*' -H 'Content-Type: application/json' -H 'X-CSRF-TOKEN: '
  // Body: { "audit_id": 10, "change_request": "Please review the housekeeping department rating. The submitted report contains incorrect information." }
  changeRequest: async (payload: ChangeRequestPayload): Promise<ChangeRequestResponse> => {
    const cleanPayload = {
      audit_id: Number(payload.audit_id),
      change_request: String(payload.change_request ?? "").trim(),
    };

    const res = await api.post("/change_request", cleanPayload, {
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-TOKEN": "",
        accept: "*/*",
      },
    });
    return res.data;
  },
};

export default hotelService;

