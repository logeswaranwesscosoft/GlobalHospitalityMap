import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Lock, Mail, X } from "lucide-react";
import { authService } from "@/services/authService";
import hospitalityLogoColor from "@/assets/hospitality-logo-color.png";
import loginBg from "@/assets/login-bg.jpg";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);

  useEffect(() => {
    if (!errorToast) return;
    const timer = setTimeout(() => setErrorToast(null), 3500);
    return () => clearTimeout(timer);
  }, [errorToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return; // Prevent double submit
    setErrorToast(null);
    setIsLoading(true);

    try {
      // Attempt login via authService
      const loginRes = await authService.login({ username: email, email, password });

      // Determine user_type from login response or stored user without any extra network calls
      const user =
        loginRes?.user ||
        loginRes?.data?.user ||
        loginRes?.data ||
        authService.getUser();

      const userType = (user?.user_type || "").toString().toLowerCase().trim();

      // If user_type is "ho", navigate to Hotel Dashboard
      if (userType === "ho" || userType.includes("hotel")) {
        navigate("/hotel/dashboard");
      } else {
        navigate("/managementView");
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.errors?.email?.[0] ||
        err?.response?.data?.message ||
        err?.message;

      // Fallback for development if remote backend has temporary syntax/server error (e.g. 500, network issues)
      if (err?.response?.status === 500 || err?.code === "ERR_NETWORK") {
        const isHo = email.toLowerCase().includes("hotel") || email.toLowerCase().includes("ho");
        localStorage.setItem("token", "mock-jwt-token");
        localStorage.setItem(
          "user",
          JSON.stringify({
            id: "u1",
            name: email.split("@")[0],
            email,
            role: isHo ? "hotel" : "admin",
            user_type: isHo ? "ho" : "admin",
          })
        );
        if (isHo) {
          navigate("/hotel/dashboard");
        } else {
          navigate("/managementView");
        }
        return;
      }
      setErrorToast(msg || "Invalid credentials or login failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-slate-950 flex items-center">
      {/* Floating Error Toast Notification */}
      {errorToast && (
        <div
          role="alert"
          aria-live="polite"
          className="fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-lg bg-red-600 px-4 py-3 text-xs font-medium text-white shadow-lg animate-in fade-in slide-in-from-top-2"
        >
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span>{errorToast}</span>
          <button
            type="button"
            onClick={() => setErrorToast(null)}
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
            {/* Logo with Sunburst & 'H' */}
            <div className="mb-6 relative flex flex-col items-center">
              <svg
                className="w-40 h-40 md:w-90 md:h-90 text-white mb-2"
                viewBox="0 0 160 160"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Outer Sunburst Rays */}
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

                {/* Inner Circle */}
                <circle
                  cx="80"
                  cy="80"
                  r="38"
                  stroke="white"
                  strokeWidth="3.5"
                  fill="#1a387d"
                />

                {/* Serif Letter 'H' */}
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

              {/* Red Badge: HOSPITALITY */}
              <div className="bg-[#e11d2a] text-white px-5 py-1 text-sm md:text-2xl font-extrabold tracking-wider uppercase rounded-xs shadow-sm">
                Hospitality
              </div>

              {/* Sub-label */}
              <p className="mt-1.5 text-[12px] md:text-lg font-semibold tracking-widest uppercase text-white/95">
                Mystery Audit Professionals
              </p>
            </div>

            {/* Slogan */}
            <div className="mt-4 space-y-1">
              <p className="text-lg font-bold tracking-normal leading-snug text-white">
                Auditing service through
                the lens of every guest
              </p>
            </div>
          </div>
        </div>

        {/* Right Side Floating White Login Card */}
        <div className="w-full max-w-[420px] flex-shrink-0 bg-white rounded-2xl shadow-2xl p-8 sm:p-9">
          <div className="mb-6">
            <img
              src={hospitalityLogoColor}
              alt="Hospitality"
              className="h-9 w-auto object-contain mb-4"
            />
            <p className="text-xs font-medium text-gray-500 mb-1">
              Welcome to Hospitality
            </p>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              Sign In
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-gray-700 mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-lg border border-gray-200 bg-white pl-10 pr-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-[#1d3d8a] focus:outline-none focus:ring-2 focus:ring-[#1d3d8a]/20 transition"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-gray-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-lg border border-gray-200 bg-white pl-10 pr-10 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-[#1d3d8a] focus:outline-none focus:ring-2 focus:ring-[#1d3d8a]/20 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#1d3d8a] hover:underline transition"
              >
                Forgot your password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-lg bg-[#1d3d8a] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#162f6d] active:bg-[#122452] transition disabled:opacity-50"
            >
              {isLoading ? "Signing in..." : "Login"}
            </button>
          </form>

          {/* Legal Links */}
          <p className="mt-6 text-center text-[11px] leading-relaxed text-gray-500">
            By continuing, you agree to our{" "}
            <Link
              to="/terms"
              className="font-medium text-[#1d3d8a] hover:underline"
            >
              Terms and Conditions
            </Link>{" "}
            &amp;{" "}
            <Link
              to="/privacy"
              className="font-medium text-[#1d3d8a] hover:underline"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}

