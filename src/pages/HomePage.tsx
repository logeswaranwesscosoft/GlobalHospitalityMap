import { useState } from "react";
import { Link } from "react-router-dom";
import { Award, CheckCircle2, ChevronDown, Target, TrendingUp, Users } from "lucide-react";
import { authService } from "@/services/authService";
import hospitalityLogoColor from "@/assets/hospitality-logo-color.png";
import heroAuditor from "@/assets/hero-auditor.jpg";
import aboutExecutive from "@/assets/about-executive.jpg";
import aboutInspection from "@/assets/about-inspection.jpg";
import whyHmapImg from "@/assets/why-hmap.jpg";
import howWeDoItImg from "@/assets/how-we-do-it.jpg";

export default function HomePage() {
  const [servicesOpen, setServicesOpen] = useState(false);

  const isAuthenticated = authService.isAuthenticated();
  const currentUser = authService.getUser();
  const userType = (currentUser?.user_type || "").toString().toLowerCase().trim();
  const isLoggedIn = isAuthenticated || !!currentUser;
  const dashboardPath =
    userType === "ho" || userType.includes("hotel")
      ? "/hotel/dashboard"
      : "/admin/dashboard";

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3 sm:px-10">
          <Link to="/" className="flex items-center">
            <img
              src={hospitalityLogoColor}
              alt="Hospitality Mystery Audit Professionals"
              className="h-9 w-auto object-contain"
            />
          </Link>

          <nav className="flex items-center gap-6 sm:gap-8 text-sm font-medium text-slate-700">
            <div className="relative">
              <button
                type="button"
                onClick={() => setServicesOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 hover:text-[#1649e6] transition"
              >
                Services
                <ChevronDown className="h-4 w-4 text-slate-500" />
              </button>
              {servicesOpen && (
                <div
                  onMouseLeave={() => setServicesOpen(false)}
                  className="absolute right-0 mt-2 w-52 rounded-lg border border-gray-100 bg-white py-1.5 shadow-lg"
                >
                  <a
                    href="#about-us"
                    onClick={() => setServicesOpen(false)}
                    className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1649e6]"
                  >
                    Mystery Audits
                  </a>
                  <a
                    href="#experience"
                    onClick={() => setServicesOpen(false)}
                    className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1649e6]"
                  >
                    Operational Assessments
                  </a>
                  <Link
                    to="/map"
                    onClick={() => setServicesOpen(false)}
                    className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1649e6]"
                  >
                    Global Hospitality Map
                  </Link>
                </div>
              )}
            </div>

            <a
              href="#about-us"
              className="hidden sm:inline-block hover:text-[#1649e6] transition"
            >
              Departments
            </a>
            <a
              href="#experience"
              className="hidden sm:inline-block hover:text-[#1649e6] transition"
            >
              Our Global Team
            </a>
            {isLoggedIn ? (
              <Link
                to={dashboardPath}
                className="hidden sm:inline-block hover:text-[#1649e6] transition"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-block hover:text-[#1649e6] transition"
              >
                Login
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Section 1: Hero */}
      <section className="relative overflow-hidden bg-[#050b1d] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 20% 45%, rgba(22, 73, 230, 0.14) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(245, 185, 34, 0.08) 0%, transparent 45%)",
          }}
        />
        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-6 py-14 sm:px-10 lg:grid-cols-12 lg:gap-12 lg:py-20">
          <div className="lg:col-span-6">
            <h1 className="text-3xl font-extrabold uppercase leading-[1.14] tracking-tight text-[#f5b922] sm:text-4xl lg:text-[42px]">
              See Your Service
              <br />
              Through Your Guests&apos;
              <br />
              Eyes
            </h1>

            <p className="mt-5 text-base font-medium text-white">
              Because true excellence begins with their perspective.
            </p>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
              Professional mystery audit services tailored for luxury hotels,
              resorts, and hospitality businesses worldwide.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to={isLoggedIn ? dashboardPath : "/login"}
                className="rounded-md bg-[#1649e6] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#123bc0] transition"
              >
                Schedule Your Audit
              </Link>
              <a
                href="#about-us"
                className="rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 shadow-sm hover:bg-gray-100 transition"
              >
                Learn More
              </a>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-6 lg:justify-end">
            <img
              src={heroAuditor}
              alt="Hospitality mystery auditor reviewing guest experience"
              className="aspect-[3/4] w-full max-w-[390px] rounded-2xl object-cover shadow-2xl"
            />
          </div>
        </div>
      </section>

      {/* Section 2: About Us */}
      <section id="about-us" className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-6 sm:px-10">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold uppercase tracking-tight text-[#0f172a] sm:text-3xl">
              About Us
            </h2>
            <p className="mt-1.5 text-sm font-medium text-[#a67c2e]">
              Your trusted partner in hospitality excellence
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Stacked Images */}
            <div className="space-y-5 lg:col-span-5">
              <img
                src={aboutExecutive}
                alt="Hospitality executive reviewing audit insights"
                className="aspect-[16/10] w-full rounded-xl object-cover shadow-md"
              />
              <img
                src={aboutInspection}
                alt="Quality inspector checking luxury hotel room standards"
                className="aspect-[16/10] w-full rounded-xl object-cover shadow-md"
              />
            </div>

            {/* Right Info Blocks */}
            <div className="space-y-8 lg:col-span-7">
              <div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 bg-slate-50 text-slate-700">
                    <Users className="h-4 w-4" />
                  </span>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-[#0f172a]">
                    Who We Are
                  </h3>
                </div>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
                  <p>
                    Hospitality Mystery Audit Professionals (HMAP) helps
                    hospitality businesses understand their service through the
                    eyes of their guests.
                  </p>
                  <p>
                    Through professional mystery audits, operational
                    assessments, and Hospitality Intelligence&trade;, we evaluate
                    critical touchpoints across the guest journey to identify
                    strengths, uncover service and operational gaps, and provide
                    actionable insights for continuous improvement.
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 bg-slate-50 text-slate-700">
                    <TrendingUp className="h-4 w-4" />
                  </span>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-[#0f172a]">
                    How We Started
                  </h3>
                </div>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
                  <p>
                    HMAP was created with a clear purpose: to make mystery
                    auditing more relevant to real hotel operations.
                  </p>
                  <p>
                    Our approach combines hospitality experience, structured
                    evaluation, practical operational insight, and guest
                    perspective to help hotels transform audit findings into
                    meaningful improvements.
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 bg-slate-50 text-slate-700">
                    <Award className="h-4 w-4" />
                  </span>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-[#0f172a]">
                    Our Expertise
                  </h3>
                </div>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
                  <p>
                    Our expertise extends across the hospitality guest journey,
                    from reservations and arrival to accommodation, dining,
                    wellness, recreation, departure, and selected back-of-house
                    operations.
                  </p>
                  <p>
                    We focus not only on what happened, but also on why it
                    matters and where improvement is required.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Built On Real Hospitality Experience */}
      <section id="experience" className="bg-white pb-16 sm:pb-20">
        <div className="mx-auto max-w-6xl px-6 sm:px-10">
          <div className="rounded-2xl border border-blue-300/80 bg-gradient-to-b from-white to-slate-50/70 px-7 py-10 shadow-xs sm:px-14 sm:py-12">
            <div className="text-center">
              <h2 className="text-xl font-extrabold uppercase tracking-tight text-[#0f172a] sm:text-2xl">
                Built On Real Hospitality Experience
              </h2>
              <p className="mt-2 text-xs font-medium text-[#a67c2e] sm:text-sm">
                Grounded in operational expertise and guest-centric evaluation
              </p>
            </div>

            <div className="mt-7 space-y-4 text-sm leading-relaxed text-slate-600">
              <p>
                This foundation is complemented by first-hand exposure to
                professional mystery auditing, providing practical insight into
                how audit observations connect with operational standards,
                service delivery, and the guest experience.
              </p>
              <p>
                This combined perspective shapes how HMAP develops its
                assessments, evaluates service delivery, interprets findings,
                and identifies meaningful opportunities for improvement.
              </p>
              <p>
                Our methodology connects the guest perspective with operational
                standards, service behaviors, and management priorities,
                grounded in the realities of hotel operations.
              </p>
            </div>

            <div className="mt-8 rounded-xl border border-amber-200/80 bg-[#fcfaf5] px-6 py-5 text-center">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#a67c2e]">
                Core Principles
              </p>
              <p className="mt-1.5 text-sm font-bold text-[#0f172a] sm:text-base">
                Hospitality Experience. Mystery Audit Insight. Objective
                Assessment. Actionable Insight.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Beyond Mystery Auditing */}
      <section className="bg-white pb-16 sm:pb-20">
        <div className="mx-auto max-w-6xl px-6 sm:px-10">
          <div className="rounded-2xl border border-gray-100 bg-white px-7 py-10 shadow-lg sm:px-14 sm:py-12">
            <div className="text-center">
              <h2 className="text-xl font-extrabold uppercase tracking-tight text-[#0f172a] sm:text-2xl">
                Beyond Mystery Auditing
              </h2>
              <p className="mt-2 text-xs font-medium uppercase tracking-wider text-[#a67c2e] sm:text-sm">
                From Observation to Hospitality Intelligence&trade;
              </p>
            </div>

            <div className="mt-7 space-y-4 text-sm leading-relaxed text-slate-600">
              <p>HMAP goes beyond identifying whether a standard was met.</p>
              <p>
                Our approach is designed to transform observations across the
                guest journey into Hospitality Intelligence&trade;, helping
                hospitality leaders better understand service delivery,
                operational consistency, guest experience gaps, and areas
                requiring attention.
              </p>
              <p>
                Through HMAP&apos;s SMART&trade; framework, mystery auditing is
                connected with structured reviews, actionable insights, and
                development opportunities to support the journey from assessment
                to sustainable improvement.
              </p>
              <p>We don&apos;t simply identify what happened.</p>
              <p>
                We help you understand what it means, why it matters, and where
                improvement is required.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Why HMAP? */}
      <section className="bg-[#f4f6f9] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-6 sm:px-10">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold uppercase tracking-tight text-[#0f172a] sm:text-3xl">
              Why HMAP?
            </h2>
            <p className="mt-1.5 text-xs font-medium uppercase tracking-wider text-[#a67c2e] sm:text-sm">
              Built Around Hospitality. Designed for Improvement.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Portrait */}
            <div className="lg:col-span-5">
              <img
                src={whyHmapImg}
                alt="Senior hospitality audit consultant"
                className="aspect-[3/4] w-full rounded-2xl object-cover shadow-lg"
              />
            </div>

            {/* Right Principles & Checklist */}
            <div className="lg:col-span-7">
              <div className="flex items-start gap-3.5">
                <span className="mt-0.5 inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#1649e6] text-white shadow-sm">
                  <Award className="h-5 w-5" />
                </span>
                <p className="text-sm font-semibold leading-snug text-[#0f172a] sm:text-base">
                  HMAP&apos;s approach is built around a simple principle: An
                  audit should provide more than a score.
                </p>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                Our assessments are designed to provide hospitality leaders with
                objective observations and practical insights that can support
                better operational decisions.
              </p>

              <ul className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                  <span>
                    <strong className="font-semibold text-[#0f172a]">
                      Guest-Centered Perspective:
                    </strong>{" "}
                    Assess service from the perspective of the guest while
                    considering the operational standards behind the experience.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                  <span>
                    <strong className="font-semibold text-[#0f172a]">
                      Bespoke Assessment:
                    </strong>{" "}
                    Align evaluation criteria with applicable brand standards,
                    SOPs, service expectations, and property-specific
                    priorities.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                  <span>
                    <strong className="font-semibold text-[#0f172a]">
                      Operational Relevance:
                    </strong>{" "}
                    Focus on observations that have practical relevance to
                    service delivery and operational consistency.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                  <span>
                    <strong className="font-semibold text-[#0f172a]">
                      Hospitality Intelligence&trade;:
                    </strong>{" "}
                    Translate individual observations into structured insights
                    that help management understand patterns, priorities, and
                    improvement opportunities.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                  <span>
                    <strong className="font-semibold text-[#0f172a]">
                      Development Focus:
                    </strong>{" "}
                    Connect assessment findings with potential training,
                    coaching, and professional development priorities.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                  <span>
                    <strong className="font-semibold text-[#0f172a]">
                      Confidentiality &amp; Objectivity:
                    </strong>{" "}
                    Approach each assignment with discretion, professionalism,
                    independence, and respect for client information.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: How We Do It */}
      <section className="bg-[#f4f6f9] pb-16 sm:pb-20">
        <div className="mx-auto max-w-6xl px-6 sm:px-10">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <div className="flex items-center gap-3.5">
                <span className="inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#1649e6] text-white shadow-sm">
                  <Target className="h-5 w-5" />
                </span>
                <h2 className="text-lg font-extrabold uppercase tracking-tight text-[#0f172a] sm:text-xl">
                  How We Do It
                </h2>
              </div>

              <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-[#a67c2e]">
                Structured. Objective. Hospitality-Focused.
              </p>

              <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-600">
                <p>
                  HMAP mystery audits are designed to provide an objective
                  assessment of the guest journey while preserving the
                  authenticity of a normal hospitality experience.
                </p>
                <p>
                  Using agreed evaluation criteria, the assessment can consider
                  applicable brand standards, SOPs, service behaviors,
                  operational procedures, guest interactions, integrity
                  scenarios, and emotional touchpoints.
                </p>
                <p>
                  Observations are then structured and analyzed to highlight
                  areas of strength, service inconsistencies, operational gaps,
                  and improvement opportunities.
                </p>
                <p>
                  The objective is not simply to produce an audit score, but to
                  provide management with clear, relevant, and actionable
                  insight.
                </p>
              </div>
            </div>

            {/* Right Image */}
            <div className="lg:col-span-6">
              <img
                src={howWeDoItImg}
                alt="Hospitality server delivering attentive dining service"
                className="aspect-[4/3] w-full rounded-2xl object-cover shadow-lg"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
