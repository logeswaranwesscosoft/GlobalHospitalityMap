import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  Pencil,
  Phone,
  Save,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { authService } from "@/services/authService";
import { profileService, type UserProfile } from "@/services/profileService";

type ProfileTab = "info" | "edit" | "password";

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState<ProfileTab>("info");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [countryOrOrg, setCountryOrOrg] = useState("");
  const [roleLabel, setRoleLabel] = useState("Super Admin");
  const [createdAt, setCreatedAt] = useState<string | null>(null);

  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (
    message: string,
    type: "success" | "error" = "success"
  ) => {
    setToast({ message, type });
  };

  const applyUserToForm = (u: UserProfile | null) => {
    if (!u) return;
    setName(u.name || "");
    setEmail(u.email || "");
    setPhone(u.phone || u.phone_number || "");
    setCountryOrOrg(
      u.country || u.company_name || "Hospitality Mystery Audit Professionals"
    );
    if (u.created_at || u.createdAt) {
      setCreatedAt(u.created_at || u.createdAt);
    }

    const rawType = (u.user_type || u.role || "")
      .toString()
      .toLowerCase()
      .trim();
    if (rawType === "ho" || rawType.includes("hotel")) {
      setRoleLabel("Hotel Admin");
    } else if (rawType === "ad" || rawType.includes("admin")) {
      setRoleLabel("Super Admin");
    } else if (u.role) {
      setRoleLabel(String(u.role));
    }
  };

  useEffect(() => {
    const cached = profileService.getCachedUser() as UserProfile | null;
    applyUserToForm(cached);

    let active = true;
    profileService.getUser().then((liveUser) => {
      if (active && liveUser) {
        applyUserToForm(liveUser);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const extractErrorMessage = (err: any, fallback: string) =>
    err?.response?.data?.errors?.current_password?.[0] ||
    err?.response?.data?.errors?.new_password?.[0] ||
    err?.response?.data?.errors?.email?.[0] ||
    err?.response?.data?.errors?.name?.[0] ||
    err?.response?.data?.message ||
    err?.message ||
    fallback;

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingProfile) return;

    if (!name.trim()) {
      showToast("Full name is required.", "error");
      return;
    }

    setIsSavingProfile(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        phone_number: phone.trim(),
        country: countryOrOrg.trim(),
        company_name: countryOrOrg.trim(),
      };
      const res = await profileService.updateProfile(payload);

      const cached = profileService.getCachedUser() || {};
      const updatedUser = {
        ...cached,
        ...(res?.user || res?.data || {}),
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        phone_number: payload.phone_number,
        country: payload.country,
        company_name: payload.company_name,
      };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      localStorage.setItem("ghm-auth-user", JSON.stringify(updatedUser));

      setActiveTab("info");
      showToast(res?.message || "Profile updated successfully.", "success");
    } catch (err: any) {
      showToast(
        extractErrorMessage(err, "Failed to update profile. Please try again."),
        "error"
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUpdatingPassword) return;

    if (!currentPassword) {
      showToast("Please enter your current password.", "error");
      return;
    }
    if (newPassword.length < 8) {
      showToast("New password must be at least 8 characters.", "error");
      return;
    }
    if (newPassword === currentPassword) {
      showToast(
        "New password must be different from your current password.",
        "error"
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("New password and confirm password do not match.", "error");
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast(res?.message || "Password changed successfully.", "success");
    } catch (err: any) {
      showToast(
        extractErrorMessage(
          err,
          "Failed to change password. Please verify your current password."
        ),
        "error"
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const initial = (name || "A").trim().charAt(0).toUpperCase();
  const formattedCreatedDate = createdAt
    ? new Date(createdAt).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "July 11, 2026";

  return (
    <div className="min-h-screen bg-[#f5f7fb] py-6 px-4 sm:px-6 lg:px-8">
      {/* Floating Toast Notification */}
      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-lg px-4 py-3 text-xs font-medium text-white shadow-lg ${
            toast.type === "error" ? "bg-red-600" : "bg-emerald-600"
          }`}
        >
          {toast.type === "error" ? (
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Close notification"
            className="ml-1 text-white/80 hover:text-white transition"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="mx-auto max-w-5xl space-y-4">
        <h1 className="text-base sm:text-lg font-semibold text-gray-800">
          Profile Layout
        </h1>

        {/* Main Compact Tabbed Card */}
        <div className="rounded-xl border border-gray-200/80 bg-white shadow-xs overflow-hidden">
          {/* Top Summary Header */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 border-b border-gray-100">
            {/* Left Avatar + Name + Role */}
            <div className="md:col-span-6 flex items-center gap-5 md:border-r md:border-gray-100 md:pr-6">
              <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-full bg-[#eef3fd] text-2xl font-medium text-[#16367a]">
                {initial}
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-gray-900 truncate">
                  {name || "Super Admin"}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">{roleLabel}</p>
              </div>
            </div>

            {/* Right Contact Details */}
            <div className="md:col-span-6 flex flex-col justify-center space-y-2 text-xs text-gray-600">
              <p className="text-xs font-semibold text-gray-800 mb-0.5">
                Contact Details
              </p>
              <div className="flex items-center gap-2.5">
                <Mail className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <span className="truncate">{email || "Not provided"}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <span>{phone || "Not provided"}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Globe className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <span className="truncate">
                  {countryOrOrg || "Global Hospitality Map"}
                </span>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex items-center gap-6 border-b border-gray-100 px-6 text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab("info")}
              className={`inline-flex items-center gap-1.5 py-3 border-b-2 transition ${
                activeTab === "info"
                  ? "border-[#16367a] text-[#16367a] font-semibold"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              Profile info
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("edit")}
              className={`inline-flex items-center gap-1.5 py-3 border-b-2 transition ${
                activeTab === "edit"
                  ? "border-[#16367a] text-[#16367a] font-semibold"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Profile
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("password")}
              className={`inline-flex items-center gap-1.5 py-3 border-b-2 transition ${
                activeTab === "password"
                  ? "border-[#16367a] text-[#16367a] font-semibold"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              Change Password
            </button>
          </div>

          {/* Tab Body */}
          <div className="p-6">
            {activeTab === "info" && (
              <div className="text-xs leading-relaxed text-gray-600 space-y-1.5">
                <p>
                  This profile was created on{" "}
                  <strong className="font-semibold text-gray-800">
                    {formattedCreatedDate}
                  </strong>
                  . The user holds{" "}
                  <span className="font-medium text-[#16367a]">
                    {roleLabel}
                  </span>{" "}
                  privileges, granting access to designated system modules.
                </p>
                <p>
                  You can oversee hospitality audits, review action plans, and
                  manage platform operations securely.
                </p>
              </div>
            )}

            {activeTab === "edit" && (
              <form
                onSubmit={handleProfileSave}
                className="max-w-2xl space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="profile-name"
                      className="block text-[11px] font-semibold text-gray-600 mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter full name"
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none focus:ring-2 focus:ring-[#16367a]/15 transition"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-email"
                      className="block text-[11px] font-semibold text-gray-600 mb-1"
                    >
                      Email Address
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter email address"
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none focus:ring-2 focus:ring-[#16367a]/15 transition"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-phone"
                      className="block text-[11px] font-semibold text-gray-600 mb-1"
                    >
                      Phone Number
                    </label>
                    <input
                      id="profile-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Enter phone number"
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none focus:ring-2 focus:ring-[#16367a]/15 transition"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-country"
                      className="block text-[11px] font-semibold text-gray-600 mb-1"
                    >
                      Country / Organization
                    </label>
                    <input
                      id="profile-country"
                      type="text"
                      value={countryOrOrg}
                      onChange={(e) => setCountryOrOrg(e.target.value)}
                      placeholder="Country or organization"
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none focus:ring-2 focus:ring-[#16367a]/15 transition"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#10295e] transition disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {isSavingProfile ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            )}

            {activeTab === "password" && (
              <form
                onSubmit={handlePasswordChange}
                className="max-w-md space-y-3.5"
              >
                <div>
                  <label
                    htmlFor="current-password"
                    className="block text-[11px] font-semibold text-gray-600 mb-1"
                  >
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      id="current-password"
                      type={showCurrentPassword ? "text" : "password"}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="w-full rounded-lg border border-gray-200 bg-white pl-3 pr-9 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none focus:ring-2 focus:ring-[#16367a]/15 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword((prev) => !prev)}
                      aria-label={
                        showCurrentPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                    >
                      {showCurrentPassword ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="new-password"
                    className="block text-[11px] font-semibold text-gray-600 mb-1"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="new-password"
                      type={showNewPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      className="w-full rounded-lg border border-gray-200 bg-white pl-3 pr-9 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none focus:ring-2 focus:ring-[#16367a]/15 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={
                        showNewPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="confirm-password"
                    className="block text-[11px] font-semibold text-gray-600 mb-1"
                  >
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full rounded-lg border border-gray-200 bg-white pl-3 pr-9 py-2 text-xs text-gray-800 focus:border-[#16367a] focus:outline-none focus:ring-2 focus:ring-[#16367a]/15 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isUpdatingPassword}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#10295e] transition disabled:opacity-50"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {isUpdatingPassword ? "Updating..." : "Update Password"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
