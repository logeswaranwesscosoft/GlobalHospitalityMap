import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail, X } from "lucide-react";
import { authService } from "@/services/authService";
import hospitalityLogoColor from "@/assets/hospitality-logo-color.png";
import loginBg from "@/assets/login-bg.jpg";

interface ForgotPasswordPageProps {
  initialStep?: "request" | "reset";
}

export default function ForgotPasswordPage({
  initialStep = "request",
}: ForgotPasswordPageProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const emailFromQuery = searchParams.get("email") || "";

  const [step, setStep] = useState<"request" | "reset">(
    initialStep === "reset" || emailFromQuery ? "reset" : "request"
  );
  const [email, setEmail] = useState(emailFromQuery);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  };

  const extractErrorMessage = (err: any, fallback: string) =>
    err?.response?.data?.errors?.email?.[0] ||
    err?.response?.data?.errors?.otp?.[0] ||
    err?.response?.data?.errors?.new_password?.[0] ||
    err?.response?.data?.message ||
    err?.message ||
    fallback;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setToast(null);
    setIsLoading(true);

    try {
      const res = await authService.forgotPasswordOtp({ email: email.trim() });
      showToast(
        res?.message || "OTP has been sent to your email address.",
        "success"
      );
      setStep("reset");
    } catch (err: any) {
      showToast(
        extractErrorMessage(err, "Failed to send OTP. Please try again."),
        "error"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (isResending || !email.trim()) return;
    setToast(null);
    setIsResending(true);

    try {
      const res = await authService.forgotPasswordOtp({ email: email.trim() });
      showToast(
        res?.message || "A new OTP has been sent to your email address.",
        "success"
      );
    } catch (err: any) {
      showToast(extractErrorMessage(err, "Failed to resend OTP."), "error");
    } finally {
      setIsResending(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setToast(null);

    if (!otp.trim()) {
      showToast("Please enter the verification code sent to your email.", "error");
      return;
    }
    if (newPassword.length < 8) {
      showToast("New password must be at least 8 characters.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Passwords do not match.", "error");
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.resetPassword({
        email: email.trim(),
        otp: otp.trim(),
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      showToast(
        res?.message || "Password reset successfully. Redirecting to login...",
        "success"
      );
      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err: any) {
      showToast(
        extractErrorMessage(
          err,
          "Failed to reset password. Please check your OTP and try again."
        ),
        "error"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-slate-950 flex items-center">
      {/* Floating Toast Notification */}
      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-lg px-4 py-3 text-xs font-medium text-white shadow-lg animate-in fade-in slide-in-from-top-2 ${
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
      {/* Full-bleed Background Image & Dark Overlay */}
      <img
        src={loginBg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-950/50 to-slate-950/40"
      />

      {/* Main Content Container */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 sm:px-10 lg:px-16 py-10 flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-12 min-h-screen">
        {/* Left Side Section: Centered Old Hospitality Logo & Content */}
        <div className="w-full lg:flex-1 flex flex-col items-center justify-center text-center text-white">
          <div className="flex flex-col items-center max-w-md">
            <div className="mb-6 relative flex flex-col items-center">
              <svg
                className="w-40 h-40 md:w-90 md:h-90 text-white mb-2"
                viewBox="0 0 160 160"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {Array.from({ length: 36 }).map((_, i) => {
                  const angle = (i * 360) / 36;
                  return (
                    <line
                      key={i}
                      x1="80"
                      y1="16"
                      x2="80"
                      y2={i % 2 === 0 ? "28" : "24"}
                      stroke="white"
                      strokeWidth={i % 2 === 0 ? "2.5" : "1.8"}
                      strokeLinecap="round"
                      transform={`rotate(${angle} 80 80)`}
                    />
                  );
                })}
                <circle
                  cx="80"
                  cy="80"
                  r="38"
                  stroke="white"
                  strokeWidth="3.5"
                  fill="#1a387d"
                />
                <text
                  x="80"
                  y="94"
                  textAnchor="middle"
                  fontSize="42"
                  fontFamily="Georgia, serif"
                  fontWeight="bold"
                  fill="white"
                >
                  H
                </text>
              </svg>

              <div className="bg-[#e11d2a] text-white px-5 py-1 text-sm md:text-2xl font-extrabold tracking-wider uppercase rounded-xs shadow-sm">
                Hospitality
              </div>

              <p className="mt-1.5 text-[12px] md:text-lg font-semibold tracking-widest uppercase text-white/95">
                Mystery Audit Professionals
              </p>
            </div>

            <div className="mt-4 space-y-1">
              <p className="text-lg font-bold tracking-normal leading-snug text-white">
                Auditing service through
                the lens of every guest
              </p>
            </div>
          </div>
        </div>

        {/* Right Side Floating White Card */}
        <div className="w-full max-w-[420px] flex-shrink-0 bg-white rounded-2xl shadow-2xl p-8 sm:p-9">
          <div className="mb-6">
            <img
              src={hospitalityLogoColor}
              alt="Hospitality"
              className="h-9 w-auto object-contain mb-4"
            />
            {step === "request" ? (
              <>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                  Forgot Password?
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-gray-500">
                  Enter your email and we&apos;ll send you an OTP to reset your
                  password.
                </p>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                  Reset Password
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-gray-500">
                  Enter the OTP sent to{" "}
                  <span className="font-medium text-gray-700">
                    {email || "your email"}
                  </span>{" "}
                  and choose a new password.
                </p>
              </>
            )}
          </div>

          {step === "request" ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full rounded-lg border border-gray-200 bg-white pl-10 pr-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-[#1d3d8a] focus:outline-none focus:ring-2 focus:ring-[#1d3d8a]/20 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-lg bg-[#1d3d8a] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#162f6d] active:bg-[#122452] transition disabled:opacity-50"
              >
                {isLoading ? "Sending OTP..." : "Send OTP"}
              </button>

              <div className="pt-2 text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-[#1d3d8a] transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Login
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              {!emailFromQuery && !email && (
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-gray-600 mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-[#1d3d8a] focus:outline-none focus:ring-2 focus:ring-[#1d3d8a]/20 transition"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="otp"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-gray-600 mb-1.5"
                >
                  Verification Code
                </label>
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-[#1d3d8a] focus:outline-none focus:ring-2 focus:ring-[#1d3d8a]/20 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="new-password"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-gray-600 mb-1.5"
                >
                  New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="new-password"
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars"
                    className="w-full rounded-lg border border-gray-200 bg-white pl-10 pr-10 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-[#1d3d8a] focus:outline-none focus:ring-2 focus:ring-[#1d3d8a]/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={
                      showNewPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-gray-600 mb-1.5"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-lg border border-gray-200 bg-white pl-10 pr-10 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-[#1d3d8a] focus:outline-none focus:ring-2 focus:ring-[#1d3d8a]/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-lg bg-[#1d3d8a] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#162f6d] active:bg-[#122452] transition disabled:opacity-50"
              >
                {isLoading ? "Resetting Password..." : "Reset Password"}
              </button>

              <div className="pt-2 text-center space-y-2">
                <p className="text-xs text-gray-500">
                  Didn&apos;t receive the code?
                </p>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={isResending}
                  className="text-xs font-semibold text-[#1d3d8a] hover:underline disabled:opacity-50 transition"
                >
                  {isResending ? "Resending..." : "Resend OTP"}
                </button>
                <div>
                  <Link
                    to="/login"
                    className="text-[11px] text-gray-500 hover:text-[#1d3d8a] hover:underline transition"
                  >
                    Cancel &amp; Return to Login
                  </Link>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
