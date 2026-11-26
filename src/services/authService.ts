import { api, setStoredToken, removeStoredToken, getStoredToken } from "@/lib/api";
import type {
  LoginCredentials,
  RegisterData,
  RegisterOtpData,
  ForgotPasswordData,
  ResetPasswordData,
  ChangePasswordData,
  AuthUser,
} from "@/types/auth";

const FORGOT_PASSWORD_HEADERS = {
  Accept: "*/*",
  "Content-Type": "application/json",
  "X-CSRF-TOKEN": "",
};

export const authService = {
  login: async (credentials: LoginCredentials) => {
    const response = await api.post("/login", credentials);
    const data = response.data;

    // Persist token from response
    const token =
      data?.token ||
      data?.access_token ||
      data?.data?.token;

    if (token) {
      setStoredToken(token);
    }

    // Persist user from response
    const user: AuthUser | undefined =
      data?.user ||
      data?.data?.user;

    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("ghm-auth-user", JSON.stringify(user));
    }

    return data;
  },

  googleLogin: async (data: { token: string }) => {
    const response = await api.post("/google-login", data);
    return response.data;
  },

  register: async (data: RegisterData) => {
    const response = await api.post("/register", data);
    return response.data;
  },

  registerOtp: async (data: RegisterOtpData) => {
    const formData = new FormData();

    // Append simple fields
    Object.entries(data).forEach(([key, value]) => {
      if (key === "documents" || key === "file") return;
      if (value !== undefined && value !== null) {
        formData.append(key, value as string);
      }
    });

    if (data.file) {
      formData.append("file", data.file);
    }

    const response = await api.post("/register_otp", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  forgotPasswordOtp: async (data: ForgotPasswordData) => {
    const response = await api.post("/forgotPassword_otp", data, {
      headers: FORGOT_PASSWORD_HEADERS,
    });
    return response.data;
  },

  forgotPassword: async (data: ForgotPasswordData) => {
    const response = await api.post("/forgotPassword_otp", data, {
      headers: FORGOT_PASSWORD_HEADERS,
    });
    return response.data;
  },

  resetPassword: async (data: ResetPasswordData) => {
    const response = await api.post("/forgotPassword", data, {
      headers: FORGOT_PASSWORD_HEADERS,
    });
    return response.data;
  },

  changePassword: async (data: ChangePasswordData) => {
    const response = await api.post("/change_password", data);
    return response.data;
  },

  logout: async () => {
    try {
      const response = await api.post("/logout");
      return response.data;
    } finally {
      removeStoredToken();
      localStorage.removeItem("user");
      localStorage.removeItem("ghm-auth-user");
    }
  },

  // State helpers
  isAuthenticated: (): boolean => {
    return !!getStoredToken();
  },

  getToken: (): string | null => {
    return getStoredToken();
  },

  getUser: (): AuthUser | null => {
    try {
      const raw = localStorage.getItem("user") || localStorage.getItem("ghm-auth-user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
};

export default authService;
