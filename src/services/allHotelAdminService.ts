import api from "@/lib/api";

export interface HotelItem {
  id: number;
  name: string;
  address?: string;
  country?: string;
  state?: string;
  city?: string;
  status?: string | number;
  active?: boolean | number;
  user_id?: number;
  add_by?: number;
  admin?: {
    id: number;
    name: string;
    email?: string;
    phone?: string;
    country?: string;
    state?: string;
    city?: string;
    user_type?: string;
    profile_photo_url?: string;
  };
  created_at?: string;
  updated_at?: string;
}

export interface HotelUser {
  id: number;
  name: string;
  email: string;
  phone?: string;
  country?: string;
  state?: string;
  city?: string;
  active?: boolean | number;
  created_at?: string;
  updated_at?: string;
  hotels?: HotelItem[];
}

export interface HotelPayload {
  name: string;
  address: string;
  country: string;
  state: string;
  city: string;
}

export interface StoreUserWithHotelPayload {
  name: string;
  email: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  hotels: HotelPayload[];
}

export interface UpdateUserPayload {
  name: string;
  phone: string;
  email: string;
  country: string;
  state: string;
  city: string;
}

export interface GetUsersParams {
  search?: string;
  active?: boolean;
  country?: string;
  state?: string;
  city?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc" | "ASC" | "DESC";
  per_page?: number;
  page?: number;
}

export interface ListAllHotelParams {
  search?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc" | "ASC" | "DESC";
  per_page?: number;
  page?: number;
}

export const allHotelAdminService = {
  // curl -X 'GET' 'https://globalhospitalitymap.com/get_users?sort_by=created_at&sort_dir=desc&per_page=10&page=1'
  // -H 'accept: */*'
  // -H 'X-CSRF-TOKEN: '
  getUsers: async (params: GetUsersParams = {}) => {
    const cleanParams: Record<string, any> = {};
    if (params.search) cleanParams.search = params.search;
    if (params.active !== undefined) cleanParams.active = params.active;
    if (params.country) cleanParams.country = params.country;
    if (params.state) cleanParams.state = params.state;
    if (params.city) cleanParams.city = params.city;
    if (params.sort_by) cleanParams.sort_by = params.sort_by;
    if (params.sort_dir) cleanParams.sort_dir = params.sort_dir.toLowerCase();
    if (params.per_page) cleanParams.per_page = params.per_page;
    if (params.page) cleanParams.page = params.page;

    const res = await api.get("/get_users", {
      params: cleanParams,
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/list_all_hotel?search=Chennai&sort_by=name&sort_dir=desc&per_page=10&page=1'
  // -H 'accept: */*'
  // -H 'X-CSRF-TOKEN: '
  listAllHotel: async (params: ListAllHotelParams = {}) => {
    const cleanParams: Record<string, any> = {};
    if (params.search) cleanParams.search = params.search;
    if (params.sort_by) cleanParams.sort_by = params.sort_by;
    if (params.sort_dir) cleanParams.sort_dir = params.sort_dir.toLowerCase();
    if (params.per_page) cleanParams.per_page = params.per_page;
    if (params.page) cleanParams.page = params.page;

    const res = await api.get("/list_all_hotel", {
      params: cleanParams,
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/storeUserWithHotel'
  // Body: { name, email, phone, country, state, city, hotels: [{ name, address, country, state, city }] }
  storeUserWithHotel: async (payload: StoreUserWithHotelPayload) => {
    const res = await api.post(
      "/storeUserWithHotel",
      {
        name: payload.name.trim(),
        email: payload.email.trim(),
        phone: payload.phone.trim(),
        country: payload.country.trim(),
        state: payload.state.trim(),
        city: payload.city.trim(),
        hotels: payload.hotels.map((h) => ({
          name: h.name.trim(),
          address: h.address.trim(),
          country: h.country.trim(),
          state: h.state.trim(),
          city: h.city.trim(),
        })),
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/updateUser/{id}'
  // Body: { name, phone, email, country, state, city }
  updateUser: async (id: number | string, payload: UpdateUserPayload) => {
    const res = await api.post(
      `/updateUser/${id}`,
      {
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        email: payload.email.trim(),
        country: payload.country.trim(),
        state: payload.state.trim(),
        city: payload.city.trim(),
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/deleteUser/{id}'
  deleteUser: async (id: number | string) => {
    const res = await api.get(`/deleteUser/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/addHotelToUser/{userId}'
  // Body: { name, address, country, state, city }
  addHotelToUser: async (userId: number | string, payload: HotelPayload) => {
    const res = await api.post(
      `/addHotelToUser/${userId}`,
      {
        name: payload.name.trim(),
        address: payload.address.trim(),
        country: payload.country.trim(),
        state: payload.state.trim(),
        city: payload.city.trim(),
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/updateHotel/{hotelId}'
  // Body: { name, address, country, state, city }
  updateHotel: async (hotelId: number | string, payload: HotelPayload) => {
    const res = await api.post(
      `/updateHotel/${hotelId}`,
      {
        name: payload.name.trim(),
        address: payload.address.trim(),
        country: payload.country.trim(),
        state: payload.state.trim(),
        city: payload.city.trim(),
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/deleteHotel/{hotelId}'
  deleteHotel: async (hotelId: number | string) => {
    const res = await api.get(`/deleteHotel/${hotelId}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },
};

export default allHotelAdminService;

