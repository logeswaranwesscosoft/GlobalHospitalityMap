import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Award,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  ListChecks,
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

const PROPERTY_AUDIT_TREND = [
  { month: "Jun", compliance: 88, target: 90 },
  { month: "Jul", compliance: 91, target: 90 },
  { month: "Aug", compliance: 90, target: 92 },
  { month: "Sep", compliance: 94, target: 92 },
  { month: "Oct", compliance: 95, target: 94 },
  { month: "Nov", compliance: 97, target: 95 },
];

const DEPARTMENT_COMPLIANCE = [
  { department: "Front Office", score: 98 },
  { department: "Housekeeping", score: 96 },
  { department: "F&B Dining", score: 92 },
  { department: "Concierge", score: 99 },
  { department: "Engineering", score: 94 },
  { department: "Reservations", score: 97 },
];

export const HotelDashboardPage: React.FC = () => {
  const hotelsCount = 1;
  const auditsCount = 1;
  const actionPlanCount = 1;
  const activeUsersCount = 0;

  const hotelInfo = {
    name: "Taj",
    location: "India, Tamil Nadu",
  };

  const ratings = {
    yes: 102,
    no: 3,
    na: 0,
  };

  const totalRatings = ratings.yes + ratings.no + ratings.na || 1;
  const yesPct = ((ratings.yes / totalRatings) * 100).toFixed(1);

  const ratingDonutData = [
    { name: "Rating YES", value: ratings.yes, color: "#16367a" },
    { name: "Rating NO", value: ratings.no, color: "#c9982c" },
    { name: "Rating N/A", value: ratings.na, color: "#e2be69" },
  ];

  const stats = [
    {
      label: "Hotel List",
      value: String(hotelsCount),
      sub: `${hotelInfo.name} · ${hotelInfo.location}`,
      icon: Building2,
      to: "/hotel/hotels",
      linkText: "View Details",
      color: "text-[#16367a]",
      bg: "bg-blue-50",
    },
    {
      label: "Total Audits",
      value: String(auditsCount),
      sub: `${hotelInfo.name} · Latest cycle`,
      icon: ClipboardList,
      to: "/hotel/audits",
      linkText: "View Audits",
      color: "text-[#16367a]",
      bg: "bg-blue-50",
    },
    {
      label: "Action Plan",
      value: String(actionPlanCount),
      sub: "Corrective tasks tracked",
      icon: ListChecks,
      to: "/hotel/action-plan",
      linkText: "Open Plan",
      color: "text-[#9a721a]",
      bg: "bg-amber-50",
    },
    {
      label: "Audit Compliance",
      value: `${yesPct}%`,
      sub: `${ratings.yes} YES · ${ratings.no} NO · ${ratings.na} N/A`,
      icon: CheckCircle2,
      to: "/hotel/audits",
      linkText: "View Ratings",
      color: "text-[#16367a]",
      bg: "bg-blue-50",
    },
  ];

  return (
    <div className="space-y-4 pb-6 px-2">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-base md:text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#16367a]" />
            Hotel Audit Dashboard
          </h1>
          <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1.5">
            <span className="font-medium text-gray-700">{hotelInfo.name}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-0.5">
              <MapPin className="h-3 w-3 text-gray-400" />
              {hotelInfo.location}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/hotel/action-plan"
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 hover:border-[#16367a] hover:text-[#16367a] transition"
          >
            Action Plan
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/hotel/audits"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3.5 py-2 text-xs font-medium text-white shadow-xs hover:bg-[#10295e] transition"
          >
            View Audits
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Compact KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="px-3.5 py-3 rounded-xl border border-gray-100 bg-white shadow-xs hover:border-blue-100 transition flex flex-col justify-between"
            >
              <div>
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
              </div>
              <div className="mt-1.5 pt-1.5 border-t border-gray-50 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-gray-500 truncate flex items-center gap-1">
                  <TrendingUp className="h-3 w-3 text-[#c9982c] flex-shrink-0" />
                  <span className="truncate">{s.sub}</span>
                </span>
                <Link
                  to={s.to}
                  className="font-medium text-[#16367a] hover:underline whitespace-nowrap"
                >
                  {s.linkText} &rarr;
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Property Compliance Trend */}
        <div className="lg:col-span-8 rounded-xl border border-gray-100 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">
                Property Audit Compliance Trend
              </h2>
              <p className="text-xs text-gray-500">
                Monthly mystery audit score vs. hospitality benchmark
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-gray-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#16367a]" />
                Actual Score (%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#c9982c]" />
                Target (%)
              </span>
            </div>
          </div>

          <div className="h-[245px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={PROPERTY_AUDIT_TREND}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="hotelScoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16367a" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#16367a" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="hotelTargetGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c9982c" stopOpacity={0.16} />
                    <stop offset="95%" stopColor="#c9982c" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[75, 100]}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [`${value}%`]}
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="target"
                  name="Target"
                  stroke="#c9982c"
                  strokeWidth={2}
                  fill="url(#hotelTargetGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="compliance"
                  name="Compliance"
                  stroke="#16367a"
                  strokeWidth={2.5}
                  fill="url(#hotelScoreGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Total Reports Ratings Donut Card */}
        <div className="lg:col-span-4 rounded-xl border border-gray-100 bg-white p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">
                Total Reports Ratings
              </h2>
              <p className="text-xs text-gray-500">
                Breakdown across {totalRatings} audit checkpoints
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#16367a]">
              {yesPct}% YES
            </span>
          </div>

          <div className="relative h-[180px] w-full my-2 flex items-center justify-center">
            <div className="pointer-events-none absolute h-[142px] w-[142px] rounded-full border border-dashed border-slate-200/80" />
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ratingDonutData.filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={54}
                  outerRadius={72}
                  paddingAngle={4}
                  cornerRadius={8}
                  stroke="none"
                >
                  {ratingDonutData
                    .filter((d) => d.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [
                    `${value} items (${(
                      (Number(value) / totalRatings) *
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
                {totalRatings}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">
                Ratings
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-100">
            {ratingDonutData.map((item) => (
              <div
                key={item.name}
                className="rounded-lg bg-slate-50/80 px-2.5 py-2 border border-gray-100 text-center"
              >
                <div className="inline-flex items-center gap-1 text-[10px] font-medium text-gray-500">
                  <span
                    className="h-2 w-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name.replace("Rating ", "")}
                </div>
                <div className="text-xs font-bold text-gray-900 mt-0.5">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Row: Department Compliance + Hotel Users & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Department Compliance Bar Chart */}
        <div className="lg:col-span-5 rounded-xl border border-gray-100 bg-white p-4 sm:p-5 shadow-xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-1.5">
              <Award className="h-4 w-4 text-[#c9982c]" />
              Department Audit Scores
            </h2>
            <p className="text-xs text-gray-500">
              Performance (%) across property service areas
            </p>
          </div>

          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={DEPARTMENT_COMPLIANCE}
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
                  formatter={(value) => [`${value}%`, "Compliance"]}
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
                  barSize={15}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Summary Report & Hotel Users */}
        <div className="lg:col-span-7 rounded-xl border border-gray-100 bg-white p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#16367a]/10 text-[#16367a]">
                  <ClipboardCheck className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">
                    Summary Report &amp; Hotel Team
                  </h2>
                  <p className="text-xs text-gray-500">
                    Property metrics and active hotel portal members
                  </p>
                </div>
              </div>
              <Link
                to="/hotel/employees"
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#16367a] hover:bg-[#16367a] hover:text-white hover:border-[#16367a] transition"
              >
                Manage Team
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
              <div className="rounded-lg border border-gray-100 bg-slate-50/70 px-3 py-2">
                <span className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
                  Total Hotels
                </span>
                <div className="text-sm font-bold text-gray-900 mt-0.5">
                  {hotelsCount}
                </div>
              </div>
              <div className="rounded-lg border border-gray-100 bg-slate-50/70 px-3 py-2">
                <span className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
                  Total Audits
                </span>
                <div className="text-sm font-bold text-gray-900 mt-0.5">
                  {auditsCount}
                </div>
              </div>
              <div className="rounded-lg border border-gray-100 bg-slate-50/70 px-3 py-2">
                <span className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
                  Action Plan
                </span>
                <div className="text-sm font-bold text-gray-900 mt-0.5">
                  {actionPlanCount}
                </div>
              </div>
              <div className="rounded-lg border border-gray-100 bg-slate-50/70 px-3 py-2">
                <span className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
                  Active Users
                </span>
                <div className="text-sm font-bold text-gray-900 mt-0.5">
                  {activeUsersCount}
                </div>
              </div>
            </div>

            {/* Hotel User Table */}
            <div className="overflow-x-auto rounded-lg border border-gray-100">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-gray-100 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    <th className="py-2.5 pl-3.5 pr-3">Name</th>
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Phone</th>
                    <th className="py-2.5 pl-3 pr-3.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs bg-white">
                  <tr>
                    <td colSpan={4} className="py-8 text-center">
                      <div className="flex flex-col items-center justify-center gap-1.5 text-gray-400">
                        <Users className="h-5 w-5 text-gray-300" />
                        <span className="text-xs font-medium text-gray-500">
                          No active hotel users found
                        </span>
                        <span className="text-[11px] text-gray-400">
                          Team members added in Hotel Employe will appear here.
                        </span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HotelDashboardPage;
