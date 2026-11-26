import { Archive, Calendar, MapPin, Eye } from "lucide-react";

interface MyAuditItem {
  id: string;
  hotel: string;
  location: string;
  dates: string;
  status: "Completed" | "In Progress" | "Draft";
}

const MY_AUDITS: MyAuditItem[] = [
  { id: "MY-AUD-101", hotel: "The Grand Palace Hotel", location: "Paris, France", dates: "01/Jul - 04/Jul/2026", status: "Completed" },
  { id: "MY-AUD-102", hotel: "Santorini Caldera View Suites", location: "Santorini, Greece", dates: "12/Jul - 15/Jul/2026", status: "In Progress" },
];

export default function MyAuditPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-base md:text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Archive className="h-5 w-5 text-[#16367a]" />
          My Audit
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">Assignments and inspection sheets assigned directly to you</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {MY_AUDITS.map((item) => (
          <div key={item.id} className="p-4 border border-gray-100 rounded-xl bg-white shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-gray-500">{item.id}</span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                  item.status === "Completed"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-blue-50 text-blue-700"
                }`}
              >
                {item.status}
              </span>
            </div>

            <h3 className="text-base font-bold text-gray-900">{item.hotel}</h3>

            <div className="space-y-1 text-xs text-gray-500">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-gray-400" />
                {item.location}
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                {item.dates}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                className="w-full rounded-md border border-gray-200 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-1.5 transition"
              >
                <Eye className="h-3.5 w-3.5" />
                Open Audit Questionnaire
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

