import { useState } from "react";
import { BookOpen, Plus, Edit2, Trash2, Search } from "lucide-react";

interface BlogPost {
  id: number;
  title: string;
  author: string;
  category: string;
  date: string;
  views: number;
}

const POSTS: BlogPost[] = [
  { id: 1, title: "10 Key Standards for Luxury Hotel Guest Experience in 2026", author: "Alex Rivera", category: "Hospitality Insights", date: "02/Jul/2026", views: 1420 },
  { id: 2, title: "How Mystery Auditing Elevates F&B Revenue and Satisfaction", author: "Logeswaran", category: "Audit Standards", date: "24/Jun/2026", views: 980 },
  { id: 3, title: "The Emotional Intelligence Metric in Front-Desk Guest Greetings", author: "Sarah Jenkins", category: "Staff Training", date: "15/May/2026", views: 2150 },
];

export default function BlogManagementPage() {
  const [search, setSearch] = useState("");

  const filtered = POSTS.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-base md:text-lg font-semibold text-gray-900 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#16367a]" />
            Blog Management
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">Publish editorial articles, industry news, and audit case studies</p>
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-md bg-[#16367a] px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#122b60] transition"
        >
          <Plus className="h-3.5 w-3.5" />
          Create New Article
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search articles..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-1.5 rounded-md border border-gray-300 text-xs focus:outline-none focus:border-[#16367a]"
        />
      </div>

      <div className="overflow-x-auto border border-gray-100 rounded-lg">
        <table className="w-full text-left text-xs text-gray-600">
          <thead className="bg-gray-50 text-[11px] font-bold uppercase text-gray-700">
            <tr>
              <th className="py-3 px-4">Article Title</th>
              <th className="py-3 px-4">Author</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Published</th>
              <th className="py-3 px-4 text-center">Views</th>
              <th className="py-3 px-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-gray-50/80">
                <td className="py-3 px-4 font-semibold text-gray-900 max-w-md">{item.title}</td>
                <td className="py-3 px-4 text-gray-600">{item.author}</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-medium">
                    {item.category}
                  </span>
                </td>
                <td className="py-3 px-4 text-gray-500">{item.date}</td>
                <td className="py-3 px-4 text-center font-mono">{item.views}</td>
                <td className="py-3 px-4 text-center">
                  <div className="flex items-center justify-center gap-3">
                    <button type="button" className="text-gray-500 hover:text-blue-600">
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" className="text-gray-500 hover:text-red-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

