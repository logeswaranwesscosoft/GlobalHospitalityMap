import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  Building2,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  MapPin,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Timeframe = "6m" | "quarter" | "year";

const AUDIT_TREND_DATA: Record<
  Timeframe,
  Array<{ period: string; completed: number; scheduled: number; score: number }>
> = {
  "6m": [
    { period: "Jun", completed: 112, scheduled: 124, score: 84 },
    { period: "Jul", completed: 126, scheduled: 138, score: 86 },
    { period: "Aug", completed: 118, scheduled: 132, score: 85 },
    { period: "Sep", completed: 138, scheduled: 146, score: 88 },
    { period: "Oct", completed: 144, scheduled: 152, score: 89 },
    { period: "Nov", completed: 154, scheduled: 157, score: 91 },
  ],
  quarter: [
    { period: "Sep", completed: 138, scheduled: 146, score: 88 },
    { period: "Oct", completed: 144, scheduled: 152, score: 89 },
    { period: "Nov", completed: 154, scheduled: 157, score: 91 },
  ],
  year: [
    { period: "Q1", completed: 310, scheduled: 340, score: 82 },
    { period: "Q2", completed: 356, scheduled: 382, score: 85 },
    { period: "Q3", completed: 382, scheduled: 416, score: 87 },
    { period: "Q4", completed: 436, scheduled: 455, score: 90 },
  ],
};

const AUDIT_STATUS_DATA = [
  { name: "Completed", value: 792, color: "#16367a" },
  { name: "In Progress", value: 84, color: "#2d58b8" },
  { name: "Pending Review", value: 57, color: "#c9982c" },
  { name: "Action Plan Open", value: 36, color: "#e2be69" },
];

const DEPARTMENT_SCORES = [
  { department: "Front Office", score: 92 },
  { department: "Housekeeping", score: 89 },
  { department: "F&B Dining", score: 85 },
  { department: "Concierge", score: 94 },
  { department: "Spa & Wellness", score: 90 },
  { department: "Reservations", score: 87 },
];

const RECENT_AUDITS = [
  {
    id: "AUD-849",
    hotel: "Grand Horizon Palace",
    location: "Dubai, UAE",
    auditor: "Elena Rostova",
    score: 94,
    status: "Completed",
  },
  {
    id: "AUD-848",
    hotel: "Royal Palm Resort & Spa",
    location: "Riyadh, KSA",
    auditor: "Marcus Vance",
    score: 88,
    status: "Pending Review",
  },
  {
    id: "AUD-847",
    hotel: "The Aurelia Suites",
    location: "London, UK",
    auditor: "Claire Bennett",
    score: 91,
    status: "Completed",
  },
  {
    id: "AUD-846",
    hotel: "Emerald Bay Luxury Hotel",
    location: "Chennai, India",
    auditor: "Arjun Mehta",
    score: 82,
    status: "Action Plan",
  },
  {
    id: "AUD-845",
    hotel: "Crown Heritage Residences",
    location: "Singapore",
    auditor: "Sophia Lin",
    score: 90,
    status: "In Progress",
  },
];

const STATUS_BADGE_STYLES: Record<string, string> = {
  Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Pending Review": "bg-amber-50 text-amber-700 border-amber-200",
  "In Progress": "bg-blue-50 text-blue-700 border-blue-200",
  "Action Plan": "bg-rose-50 text-rose-700 border-rose-200",
};

export default function DashboardPage() {
  const [timeframe, setTimeframe] = useState<Timeframe>("6m");

  const stats = [
    {
      label: "Total Audits",
      value: "849",
      trend: "+12.4% vs last period",
      icon: ClipboardList,
      color: "text-[#16367a]",
      bg: "bg-blue-50",
    },
    {
      label: "Active Mystery Auditors",
      value: "142",
      trend: "Across 18 countries",
      icon: Users,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "Completed Audits",
      value: "792",
      trend: "93.3% completion rate",
      icon: CheckCircle2,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
    },
    {
      label: "Pending Reviews",
      value: "57",
      trend: "Avg. guest score 88.6%",
      icon: AlertCircle,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ];

  const totalStatusCount = AUDIT_STATUS_DATA.reduce(
    (sum, item) => sum + item.value,
    0
  );

  return (
    <div className="space-y-4 pb-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-base md:text-lg font-semibold text-gray-900 flex items-center gap-2">
            <LayoutDashboard className="h-5 w-5 text-[#16367a]" />
            Hospitality Audit Dashboard
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Global Hospitality Mystery Audit Intelligence &amp; Compliance Overview
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 text-xs">
            {(
              [
                { id: "6m", label: "6 Months" },
                { id: "quarter", label: "Quarter" },
                { id: "year", label: "Annual" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTimeframe(opt.id)}
                className={`rounded-md px-3 py-1.5 font-medium transition ${
                  timeframe === opt.id
                    ? "bg-[#16367a] text-white shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Link
            to="/admin/audits"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3.5 py-2 text-xs font-medium text-white shadow-xs hover:bg-[#10295e] transition"
          >
            View All Audits
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="px-3.5 py-3 rounded-xl border border-gray-100 bg-white shadow-xs hover:border-blue-100 transition"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-500">
                  {s.label}
                </span>
                <div className={`p-1.5 rounded-lg ${s.bg}`}>
                  <Icon className={`h-3.5 w-3.5 ${s.color}`} />
                </div>
              </div>
              <div className="text-xl font-bold text-gray-900 mt-1 leading-tight">
                {s.value}
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-gray-500 flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-emerald-600" />
                {s.trend}
              </p>
            </div>
          );
        })}
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Monthly Audit Volume & Score Trend */}
        <div className="lg:col-span-8 rounded-xl border border-gray-100 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">
                Audit Completion &amp; Guest Experience Trend
              </h2>
              <p className="text-xs text-gray-500">
                Scheduled vs. completed mystery audits across luxury properties
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-gray-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#16367a]" />
                Completed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#c9982c]" />
                Scheduled
              </span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={AUDIT_TREND_DATA[timeframe]}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16367a" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#16367a" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="scheduledGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c9982c" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#c9982c" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="period"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="scheduled"
                  name="Scheduled Audits"
                  stroke="#c9982c"
                  strokeWidth={2}
                  fill="url(#scheduledGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed Audits"
                  stroke="#16367a"
                  strokeWidth={2.5}
                  fill="url(#completedGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Modern Rounded-Cap Donut Audit Lifecycle Card */}
        <div className="lg:col-span-4 rounded-xl border border-gray-100 bg-white p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">
                Audit Lifecycle Pipeline
              </h2>
              <p className="text-xs text-gray-500">
                Stage-wise status across {totalStatusCount} evaluations
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#16367a]">
              {Math.round(
                ((AUDIT_STATUS_DATA[0]?.value || 0) / totalStatusCount) * 100
              )}
              % Done
            </span>
          </div>

          <div className="relative h-[185px] w-full my-2 flex items-center justify-center">
            <div className="pointer-events-none absolute h-[146px] w-[146px] rounded-full border border-dashed border-slate-200/80" />
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={AUDIT_STATUS_DATA}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={56}
                  outerRadius={74}
                  paddingAngle={5}
                  cornerRadius={8}
                  stroke="none"
                >
                  {AUDIT_STATUS_DATA.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [
                    `${value} audits (${(
                      (Number(value) / totalStatusCount) *
                      100
                    ).toFixed(1)}%)`,
                    name,
                  ]}
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold tracking-tight text-gray-900">
                {totalStatusCount}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">
                Audits
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
            {AUDIT_STATUS_DATA.map((item) => {
              const pct = ((item.value / totalStatusCount) * 100).toFixed(0);
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-lg bg-slate-50/80 px-2.5 py-2 border border-gray-100"
                >
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-700 truncate">
                    <span
                      className="h-2 w-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="text-[11px] font-bold text-gray-900 ml-1">
                    {item.value}
                    <span className="text-[10px] font-normal text-gray-400 ml-0.5">
                      ({pct}%)
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Secondary Row: Department Compliance + Recent Hospitality Audits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Department Performance Chart */}
        <div className="lg:col-span-5 rounded-xl border border-gray-100 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-1.5">
                <Award className="h-4 w-4 text-[#c9982c]" />
                Department Audit Scores
              </h2>
              <p className="text-xs text-gray-500">
                Average compliance (%) by hospitality touchpoint
              </p>
            </div>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={DEPARTMENT_SCORES}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="department"
                  width={96}
                  tick={{ fontSize: 11, fill: "#334155" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [`${value}%`, "Compliance Score"]}
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="score"
                  fill="#16367a"
                  radius={[0, 6, 6, 0]}
                  barSize={16}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Hospitality Audits Table */}
        <div className="lg:col-span-7 rounded-xl border border-gray-100 bg-white p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#16367a]/10 text-[#16367a]">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-gray-900">
                  Recent Hospitality Audits
                </h2>
                <p className="text-xs text-gray-500">
                  Latest mystery audit submissions across partner properties
                </p>
              </div>
            </div>
            <Link
              to="/admin/audits"
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#16367a] hover:bg-[#16367a] hover:text-white hover:border-[#16367a] transition"
            >
              View All
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto rounded-lg border border-gray-100">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-gray-100 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  <th className="py-2.5 pl-3.5 pr-3">Property</th>
                  <th className="py-2.5 px-3">Auditor</th>
                  <th className="py-2.5 px-3">Compliance</th>
                  <th className="py-2.5 pl-3 pr-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs bg-white">
                {RECENT_AUDITS.map((audit) => {
                  const initials = audit.auditor
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  const hotelInitial = audit.hotel.charAt(0).toUpperCase();
                  const scoreColor =
                    audit.score >= 90
                      ? "#16367a"
                      : audit.score >= 85
                        ? "#2d58b8"
                        : "#c9982c";

                  return (
                    <tr
                      key={audit.id}
                      className="hover:bg-slate-50/80 transition"
                    >
                      <td className="py-2.5 pl-3.5 pr-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[#16367a]/10 text-xs font-bold text-[#16367a]">
                            {hotelInitial}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-gray-900 truncate">
                              {audit.hotel}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-gray-500">
                              <span className="font-medium text-[#16367a]/80">
                                {audit.id}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5 truncate">
                                <MapPin className="h-3 w-3 text-gray-400" />
                                {audit.location}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-amber-50 border border-amber-200/80 text-[10px] font-semibold text-[#9a721a]">
                            {initials}
                          </span>
                          <span className="font-medium text-gray-700 whitespace-nowrap">
                            {audit.auditor}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-14 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${audit.score}%`,
                                backgroundColor: scoreColor,
                              }}
                            />
                          </div>
                          <span className="font-bold text-gray-900 tabular-nums">
                            {audit.score}%
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 pl-3 pr-3.5 text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                            STATUS_BADGE_STYLES[audit.status] ||
                            "bg-gray-50 text-gray-700 border-gray-200"
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {audit.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
