import { api } from "@/lib/api";
import type { AuthUser } from "@/types/auth";

export interface UserProfile extends AuthUser {
  id?: string | number;
  name?: string;
  email?: string;
  role?: string;
  phone?: string;
  avatar?: string;
  profile_photo_url?: string;
  [key: string]: any;
}

export const profileService = {
  /**
   * Fetch authenticated user details from /user (via baseURL /backend/api)
   */
  getProfile: async (): Promise<UserProfile> => {
    const response = await api.get<UserProfile>("/user");
    return response.data;
  },

  /**
   * Helper that fetches live user profile, caches it, and handles unauthenticated state gracefully
   */
  getUser: async (): Promise<UserProfile | null> => {
    try {
      const response = await api.get<UserProfile>("/user");
      const data = response.data;

      if (data && typeof data === "object") {
        localStorage.setItem("user", JSON.stringify(data));
        localStorage.setItem("ghm-auth-user", JSON.stringify(data));
        return data;
      }
      return profileService.getCachedUser() as UserProfile | null;
    } catch {
      return profileService.getCachedUser() as UserProfile | null;
    }
  },

  /**
   * Update profile endpoint
   */
  updateProfile: async (data: Partial<UserProfile> | FormData) => {
    const isFormData = data instanceof FormData;
    const response = await api.post("/update_profile", data, {
      headers: isFormData ? { "Content-Type": "multipart/form-data" } : {},
    });
    return response.data;
  },

  /**
   * Get cached user profile from localStorage without waiting for network call
   */
  getCachedUser: (): AuthUser | null => {
    try {
      const raw = localStorage.getItem("user") || localStorage.getItem("ghm-auth-user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  /**
   * Clear local profile cache
   */
  clearProfile: (): void => {
    localStorage.removeItem("user");
    localStorage.removeItem("ghm-auth-user");
  },
};

export default profileService;
