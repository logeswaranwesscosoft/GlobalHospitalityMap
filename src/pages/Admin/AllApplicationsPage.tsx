import { useState } from "react";
import { FileCheck, Check, X, Search } from "lucide-react";

interface Application {
  id: number;
  applicant: string;
  email: string;
  city: string;
  experience: string;
  appliedDate: string;
  status: "Pending" | "Approved" | "Rejected";
}

const APPLICATIONS: Application[] = [
  { id: 1, applicant: "Julian Thorne", email: "j.thorne@example.com", city: "London, UK", experience: "8 yrs Hotel Management", appliedDate: "09/Jul/2026", status: "Pending" },
  { id: 2, applicant: "Clara Rossi", email: "c.rossi@example.com", city: "Milan, Italy", experience: "5 yrs Sommelier & F&B", appliedDate: "06/Jul/2026", status: "Approved" },
  { id: 3, applicant: "Akira Tanaka", email: "a.tanaka@example.com", city: "Kyoto, Japan", experience: "4 yrs Concierge Specialist", appliedDate: "02/Jul/2026", status: "Pending" },
];

export default function AllApplicationsPage() {
  const [search, setSearch] = useState("");
  const [apps, setApps] = useState<Application[]>(APPLICATIONS);

  const handleAction = (id: number, status: "Approved" | "Rejected") => {
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  };

  const filtered = apps.filter((a) =>
    a.applicant.toLowerCase().includes(search.toLowerCase()) ||
    a.city.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-base md:text-lg font-semibold text-gray-900 flex items-center gap-2">
            <FileCheck className="h-5 w-5 text-[#16367a]" />
            All Applications
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">Review candidates applying to join as Mystery Audit Professionals</p>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search candidates or cities..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-1.5 rounded-md border border-gray-300 text-xs focus:outline-none focus:border-[#16367a]"
        />
      </div>

      <div className="overflow-x-auto border border-gray-100 rounded-lg">
        <table className="w-full text-left text-xs text-gray-600">
          <thead className="bg-gray-50 text-[11px] font-bold uppercase text-gray-700">
            <tr>
              <th className="py-3 px-4">Applicant</th>
              <th className="py-3 px-4">Location</th>
              <th className="py-3 px-4">Hospitality Experience</th>
              <th className="py-3 px-4">Applied Date</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-center">Decide</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-gray-50/80">
                <td className="py-3 px-4">
                  <div className="font-semibold text-gray-900">{item.applicant}</div>
                  <div className="text-[11px] text-gray-500">{item.email}</div>
                </td>
                <td className="py-3 px-4 text-gray-600">{item.city}</td>
                <td className="py-3 px-4 font-medium text-gray-800">{item.experience}</td>
                <td className="py-3 px-4 text-gray-500">{item.appliedDate}</td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                      item.status === "Approved"
                        ? "bg-emerald-50 text-emerald-700"
                        : item.status === "Rejected"
                        ? "bg-red-50 text-red-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {item.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-center">
                  {item.status === "Pending" ? (
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAction(item.id, "Approved")}
                        className="p-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        title="Approve"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction(item.id, "Rejected")}
                        className="p-1 rounded bg-red-50 text-red-700 hover:bg-red-100"
                        title="Reject"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-gray-400 text-[11px]">Completed</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

