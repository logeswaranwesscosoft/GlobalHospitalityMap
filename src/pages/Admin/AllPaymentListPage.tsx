import { useState } from "react";
import { CreditCard, Download, Search } from "lucide-react";

interface Payment {
  id: string;
  client: string;
  amount: string;
  date: string;
  method: string;
  status: "Paid" | "Pending" | "Refunded";
}

const PAYMENTS: Payment[] = [
  { id: "INV-8901", client: "The Grand Palace Hotel Paris", amount: "€2,450.00", date: "08/Jul/2026", method: "Wire Transfer", status: "Paid" },
  { id: "INV-8902", client: "Sakura Hospitality Group", amount: "$3,100.00", date: "05/Jul/2026", method: "Credit Card", status: "Paid" },
  { id: "INV-8903", client: "Santorini Sunset Luxury Suites", amount: "€1,850.00", date: "01/Jul/2026", method: "Credit Card", status: "Pending" },
];

export default function AllPaymentListPage() {
  const [search, setSearch] = useState("");

  const filtered = PAYMENTS.filter(
    (p) =>
      p.client.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-base md:text-lg font-semibold text-gray-900 flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-[#16367a]" />
            All Payment List
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">Audit contract billing, invoices, and transaction logs</p>
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-md bg-[#16367a] px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#122b60] transition"
        >
          <Download className="h-3.5 w-3.5" />
          Download Statement
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search by invoice or client..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-1.5 rounded-md border border-gray-300 text-xs focus:outline-none focus:border-[#16367a]"
        />
      </div>

      <div className="overflow-x-auto border border-gray-100 rounded-lg">
        <table className="w-full text-left text-xs text-gray-600">
          <thead className="bg-gray-50 text-[11px] font-bold uppercase text-gray-700">
            <tr>
              <th className="py-3 px-4">Invoice #</th>
              <th className="py-3 px-4">Client / Hotel</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Method</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-gray-50/80">
                <td className="py-3 px-4 font-mono font-semibold text-gray-900">{item.id}</td>
                <td className="py-3 px-4 font-medium text-gray-800">{item.client}</td>
                <td className="py-3 px-4 font-bold text-gray-900">{item.amount}</td>
                <td className="py-3 px-4 text-gray-600">{item.method}</td>
                <td className="py-3 px-4 text-gray-500">{item.date}</td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                      item.status === "Paid"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {item.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

