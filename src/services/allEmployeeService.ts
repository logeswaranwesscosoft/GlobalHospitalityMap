import api from "@/lib/api";

export interface EmployeeAdmin {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  country?: string;
  state?: string;
  city?: string;
  id_role?: number;
  role?: {
    id: number;
    name?: string;
    role_name?: string;
  };
  role_name?: string;
  user_type?: string;
  active?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CreateAdminPayload {
  name: string;
  phone: string;
  address?: string;
  country: string;
  state: string;
  city: string;
  email: string;
  id_role: number;
}

export interface EditAdminPayload extends CreateAdminPayload {}

export interface ViewAdminParams {
  search?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc" | "ASC" | "DESC";
  per_page?: number;
  page?: number;
}

export interface RoleItem {
  id: number;
  role_name: string;
  privilegeid?: number[];
  privileges?: Array<{ id: number; name?: string; privilege_name?: string }>;
}

export interface PrivilegeOption {
  id: number;
  name: string;
}

export const allEmployeeService = {
  // curl -X 'GET' 'https://globalhospitalitymap.com/view_admin?search=...&sort_by=name&sort_dir=asc&per_page=10&page=1'
  // -H 'accept: */*'
  // -H 'X-CSRF-TOKEN: '
  viewAdmin: async (params: ViewAdminParams = {}) => {
    const res = await api.get("/view_admin", {
      params,
      headers: { "X-CSRF-TOKEN": "", accept: "application/json, */*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/create_admin'
  // Body: { name, phone, address, country, state, city, email, id_role }
  createAdmin: async (payload: CreateAdminPayload) => {
    const res = await api.post(
      "/create_admin",
      {
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        address: payload.address?.trim() || `${payload.city}, ${payload.state}`,
        country: payload.country.trim(),
        state: payload.state.trim(),
        city: payload.city.trim(),
        email: payload.email.trim(),
        id_role: Number(payload.id_role),
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/edit_admin/{id}'
  // Body: { name, phone, address, country, state, city, email, id_role }
  editAdmin: async (id: number | string, payload: EditAdminPayload) => {
    const res = await api.post(
      `/edit_admin/${id}`,
      {
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        address: payload.address?.trim() || `${payload.city}, ${payload.state}`,
        country: payload.country.trim(),
        state: payload.state.trim(),
        city: payload.city.trim(),
        email: payload.email.trim(),
        id_role: Number(payload.id_role),
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/delete_admin/{id}'
  // -H 'accept: */*'
  // -H 'X-CSRF-TOKEN: '
  deleteAdmin: async (id: number | string) => {
    const res = await api.get(`/delete_admin/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/view_privilege'
  // -H 'accept: */*'
  // -H 'X-CSRF-TOKEN: '
  viewPrivilege: async () => {
    const res = await api.get("/view_privilege", {
      headers: { "X-CSRF-TOKEN": "", accept: "application/json, */*" },
    });
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/view_role_privilege'
  // -H 'accept: text/html'
  // -H 'X-CSRF-TOKEN: '
  viewRolePrivilege: async () => {
    const res = await api.get("/view_role_privilege", {
      headers: { "X-CSRF-TOKEN": "", accept: "application/json, text/html, */*" },
    });
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/create_role_privilege'
  // Body: { role_name, privilegeid: [1, 2, ...] }
  createRolePrivilege: async (role_name: string, privilegeid: number[] = []) => {
    const res = await api.post(
      "/create_role_privilege",
      {
        role_name: role_name.trim(),
        privilegeid,
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'POST' 'https://globalhospitalitymap.com/edit_role_privilege/{id}'
  // Body: { role_name, privilegeid: [1, 2, ...] }
  editRolePrivilege: async (
    id: number | string,
    role_name: string,
    privilegeid: number[] = []
  ) => {
    const res = await api.post(
      `/edit_role_privilege/${id}`,
      {
        role_name: role_name.trim(),
        privilegeid,
      },
      { headers: { "X-CSRF-TOKEN": "", accept: "*/*" } }
    );
    return res.data;
  },

  // curl -X 'GET' 'https://globalhospitalitymap.com/delete_role_privilege/{id}'
  deleteRolePrivilege: async (id: number | string) => {
    const res = await api.get(`/delete_role_privilege/${id}`, {
      headers: { "X-CSRF-TOKEN": "", accept: "*/*" },
    });
    return res.data;
  },
};

export default allEmployeeService;
