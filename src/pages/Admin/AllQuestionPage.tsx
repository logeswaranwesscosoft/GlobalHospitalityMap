import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  Check,
  Search,
  HelpCircle,
  MapPin,
  Building2,
} from "lucide-react";
import {
  departmentService,
  type Department,
  type HotelArea,
  type QuestionItem,
} from "@/services/departmentService";
import { allHotelAdminService } from "@/services/allHotelAdminService";

function formatDisplayDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr || "-";
    const day = String(d.getDate()).padStart(2, "0");
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr || "-";
  }
}

export default function AllQuestionPage() {
  const [activeTab, setActiveTab] = useState<"questions" | "department" | "hotel_area">("questions");
  const [searchQuery, setSearchQuery] = useState("");
  const [deptSearch, setDeptSearch] = useState("");
  const [areaSearch, setAreaSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("ASC");
  const [currentPage, setCurrentPage] = useState(1);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [paginationMeta, setPaginationMeta] = useState({
    total: 0,
    perPage: 10,
    lastPage: 1,
    from: 0,
    to: 0,
  });
  const [questionsLoading, setQuestionsLoading] = useState(false);

  // Drawer state: null | "department" | "hotel_area" | "question"
  const [activeDrawer, setActiveDrawer] = useState<
    "department" | "hotel_area" | "question" | null
  >(null);

  // Department state
  const [departments, setDepartments] = useState<Department[]>([]);
  const [newDepartmentName, setNewDepartmentName] = useState("");
  const [deptLoading, setDeptLoading] = useState(false);
  const [deptListLoading, setDeptListLoading] = useState(false);
  const [deptAction, setDeptAction] = useState<{
    id: number | string;
    type: "update" | "delete";
  } | null>(null);
  const [deleteConfirmDept, setDeleteConfirmDept] = useState<Department | null>(null);

  // Hotel Area state
  const [hotelAreas, setHotelAreas] = useState<HotelArea[]>([]);
  const [newHotelAreaName, setNewHotelAreaName] = useState("");
  const [newHotelAreaDeptId, setNewHotelAreaDeptId] = useState<string | number>("");
  const [newHotelAreaBeforeAfter, setNewHotelAreaBeforeAfter] = useState<number>(0);
  const [areaLoading, setAreaLoading] = useState(false);
  const [areaListLoading, setAreaListLoading] = useState(false);
  const [areaAction, setAreaAction] = useState<{
    id: number | string;
    type: "update" | "delete";
  } | null>(null);
  const [deleteConfirmArea, setDeleteConfirmArea] = useState<HotelArea | null>(null);

  // Create Question state (Image 1)
  const [hotelOptions, setHotelOptions] = useState<Array<{ id: number; name: string }>>([]);
  const [newQuestionTitle, setNewQuestionTitle] = useState("");
  const [newQuestionEI, setNewQuestionEI] = useState<number>(0);
  const [newQuestionAreaId, setNewQuestionAreaId] = useState<string | number>("");
  const [newQuestionHotelId, setNewQuestionHotelId] = useState<string>("");
  const [newQuestionType, setNewQuestionType] = useState<number>(1);
  const [newQuestionSmartType, setNewQuestionSmartType] = useState<number>(0);
  const [questionSubmitting, setQuestionSubmitting] = useState(false);

  // Edit Question state (Image 2)
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editEI, setEditEI] = useState<number>(0);
  const [editSmartType, setEditSmartType] = useState<number>(0);
  const [editAreaId, setEditAreaId] = useState<string | number>("");
  const [editHotelId, setEditHotelId] = useState<string>("");
  const [editType, setEditType] = useState<number>(1);
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Delete Question state (Image 3)
  const [deleteConfirmQuestion, setDeleteConfirmQuestion] = useState<QuestionItem | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  // Toast feedback message
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const sortedDepartments = useMemo(
    () => [...departments].sort((a, b) => Number(a.id) - Number(b.id)),
    [departments]
  );

  const sortedHotelAreas = useMemo(
    () => [...hotelAreas].sort((a, b) => Number(a.id) - Number(b.id)),
    [hotelAreas]
  );

  // -------------------------------------------------------------
  // Data Loaders
  // -------------------------------------------------------------
  const loadDepartments = useCallback(async () => {
    setDeptListLoading(true);
    try {
      const res = await departmentService.getDepartments();
      const list: Department[] = Array.isArray(res) ? res : res?.data || res?.departments || [];
      setDepartments(list);
      const sorted = [...list].sort((a, b) => Number(a.id) - Number(b.id));
      if (sorted.length > 0) {
        setNewHotelAreaDeptId((prev) => {
          const exists = sorted.some((d) => String(d.id) === String(prev));
          return exists ? prev : sorted[0].id;
        });
      }
    } catch (err) {
      console.error("Failed to load departments from API:", err);
    } finally {
      setDeptListLoading(false);
    }
  }, []);

  const loadHotelAreas = useCallback(async () => {
    setAreaListLoading(true);
    try {
      const res = await departmentService.getHotelAreas();
      const list: HotelArea[] = Array.isArray(res) ? res : res?.data || res?.hotel_areas || [];
      const sorted = [...list]
        .map((a: any) => ({
          ...a,
          before_after:
            a.before_after !== undefined && a.before_after !== null
              ? Number(a.before_after)
              : 0,
        }))
        .sort((a, b) => Number(a.id) - Number(b.id));
      setHotelAreas(sorted);
      if (sorted.length > 0) {
        setNewQuestionAreaId((prev) => {
          const exists = sorted.some((a) => String(a.id) === String(prev));
          return exists ? prev : sorted[0].id;
        });
      }
    } catch (err) {
      console.error("Failed to load hotel areas from API:", err);
    } finally {
      setAreaListLoading(false);
    }
  }, []);

  const loadQuestions = useCallback(async () => {
    setQuestionsLoading(true);
    try {
      const res = await departmentService.listQuestions({
        page: currentPage,
        per_page: 10,
        search: searchQuery.trim(),
        sort_by: "created_at",
        sort_dir: sortOrder.toLowerCase() as "asc" | "desc",
      });

      const payload = res?.questions || res;
      const list = Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
            ? res
            : [];

      const mapped: QuestionItem[] = list.map((item: any) => ({
        id: item.id,
        question: item.title || item.question || `Question #${item.id}`,
        emotionalIntelligence:
          item.emotional_intelligence === 1 || item.emotional_intelligence === true,
        department:
          item.hotel_area?.department?.department_name ||
          item.department?.department_name ||
          "-",
        area: item.hotel_area?.hotel_area_name || item.area || "-",
        hotelAreaId: item.hotel_area_id || item.hotel_area?.id || undefined,
        hotelId: item.hotel_id ?? null,
        hotelName: item.hotel?.name || "-",
        typeOfQuestion: Number(item.type_of_question ?? 1),
        smartType: item.smart_type ?? 0,
        created: formatDisplayDate(item.created_at || "2026-07-11"),
      }));

      const total = Number(payload?.total ?? res?.total ?? mapped.length);
      const perPage = Number(payload?.per_page ?? res?.per_page ?? (mapped.length || 10));
      const lastPage = Number(
        payload?.last_page ??
          res?.last_page ??
          Math.max(1, Math.ceil(total / Math.max(1, perPage)))
      );
      const from =
        payload?.from != null
          ? Number(payload.from)
          : res?.from != null
            ? Number(res.from)
            : total === 0
              ? 0
              : (currentPage - 1) * perPage + 1;
      const to =
        payload?.to != null
          ? Number(payload.to)
          : res?.to != null
            ? Number(res.to)
            : Math.min(currentPage * perPage, total);

      setQuestions(mapped);
      setPaginationMeta({ total, perPage, lastPage, from, to });
    } catch (err) {
      console.warn("Failed to load live questions:", err);
    } finally {
      setQuestionsLoading(false);
    }
  }, [currentPage, searchQuery, sortOrder]);

  const loadHotelOptions = useCallback(async () => {
    try {
      const usersRes = await allHotelAdminService.getUsers({ per_page: 100 });
      const userList = Array.isArray(usersRes)
        ? usersRes
        : usersRes?.data || usersRes?.users?.data || usersRes?.users || [];
      const hotelsMap = new Map<number, string>();
      if (Array.isArray(userList)) {
        userList.forEach((u: any) => {
          if (Array.isArray(u.hotels)) {
            u.hotels.forEach((h: any) => {
              if (h?.id && h?.name && !hotelsMap.has(Number(h.id))) {
                hotelsMap.set(Number(h.id), String(h.name));
              }
            });
          }
        });
      }
      setHotelOptions(
        Array.from(hotelsMap.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([id, name]) => ({ id, name }))
      );
    } catch (err) {
      console.warn("Failed to load hotels:", err);
    }
  }, []);

  // Initial load: Only load questions for the table
  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  // -------------------------------------------------------------
  // Question Handlers (Image 1, 2, 3 - Real Backend APIs)
  // -------------------------------------------------------------
  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionTitle.trim()) {
      showFeedback("Please enter a question title.");
      return;
    }

    const areaId = newQuestionAreaId || hotelAreas[0]?.id;
    if (!areaId) {
      showFeedback("Please select a hotel area.");
      return;
    }

    setQuestionSubmitting(true);
    try {
      await departmentService.createQuestion({
        title: newQuestionTitle.trim(),
        hotel_area_id: Number(areaId),
        hotel_id: newQuestionHotelId ? Number(newQuestionHotelId) : null,
        emotional_intelligence: newQuestionEI,
        type_of_question: newQuestionType,
        smart_type: newQuestionSmartType,
      });

      setNewQuestionTitle("");
      setNewQuestionEI(0);
      setNewQuestionHotelId("");
      setNewQuestionType(1);
      setNewQuestionSmartType(0);
      setActiveDrawer(null);
      showFeedback("Question created successfully.");
      await loadQuestions();
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to create question on server.";
      showFeedback(errMsg);
    } finally {
      setQuestionSubmitting(false);
    }
  };

  const handleUpdateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;
    if (!editTitle.trim()) {
      showFeedback("Please enter a question title.");
      return;
    }

    const areaId = editAreaId || hotelAreas[0]?.id;
    if (!areaId) {
      showFeedback("Please select a hotel area.");
      return;
    }

    setEditSubmitting(true);
    try {
      await departmentService.updateQuestion(editingQuestion.id, {
        title: editTitle.trim(),
        hotel_area_id: Number(areaId),
        hotel_id: editHotelId ? Number(editHotelId) : null,
        emotional_intelligence: editEI,
        type_of_question: editType,
        smart_type: editSmartType,
      });

      setEditingQuestion(null);
      showFeedback("Question updated successfully.");
      await loadQuestions();
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to update question on server.";
      showFeedback(errMsg);
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleConfirmDeleteQuestion = async () => {
    if (!deleteConfirmQuestion) return;

    setDeleteSubmitting(true);
    try {
      await departmentService.deleteQuestion(deleteConfirmQuestion.id);
      setDeleteConfirmQuestion(null);
      showFeedback("Question deleted successfully.");
      await loadQuestions();
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to delete question on server.";
      showFeedback(errMsg);
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Department Handlers (Direct Backend API Integration)
  // -------------------------------------------------------------
  const handleAddDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newDepartmentName.trim();
    if (!trimmed) return;

    setDeptLoading(true);
    try {
      await departmentService.createDepartment(trimmed);
      setNewDepartmentName("");
      setActiveDrawer(null);
      showFeedback(`Department "${trimmed}" created successfully.`);
      await loadDepartments();
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to create department on server.";
      showFeedback(errMsg);
    } finally {
      setDeptLoading(false);
    }
  };

  const handleUpdateDepartment = async (id: number | string, name: string) => {
    if (!name.trim()) return;
    setDeptAction({ id, type: "update" });
    try {
      await departmentService.updateDepartment(id, name.trim());
      showFeedback(`Department updated successfully.`);
      await loadDepartments();
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to update department on server.";
      showFeedback(errMsg);
    } finally {
      setDeptAction(null);
    }
  };

  const handleDeleteDepartment = async (id: number | string) => {
    setDeptAction({ id, type: "delete" });
    try {
      await departmentService.deleteDepartment(id);
      showFeedback(`Department deleted successfully.`);
      setDeleteConfirmDept(null);
      await loadDepartments();
      await loadHotelAreas();
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to delete department on server.";
      showFeedback(errMsg);
    } finally {
      setDeptAction(null);
    }
  };

  // -------------------------------------------------------------
  // Hotel Area Handlers (Direct Backend API Integration)
  // -------------------------------------------------------------
  const handleAddHotelArea = async (e: React.FormEvent) => {
    e.preventDefault();
    const areaName = newHotelAreaName.trim();
    if (!areaName) return;

    if (departments.length === 0) {
      showFeedback("Please create or select a department first.");
      return;
    }

    const selectedDeptId = newHotelAreaDeptId || departments[0]?.id;
    if (!selectedDeptId) {
      showFeedback("Please select a valid department.");
      return;
    }

    setAreaLoading(true);

    try {
      await departmentService.createHotelArea(
        areaName,
        Number(selectedDeptId),
        newHotelAreaBeforeAfter
      );
      setNewHotelAreaName("");
      setNewHotelAreaBeforeAfter(0);
      setActiveDrawer(null);
      showFeedback(`Hotel area "${areaName}" created successfully.`);
      await loadHotelAreas();
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to create hotel area on server.";
      showFeedback(errMsg);
    } finally {
      setAreaLoading(false);
    }
  };

  const handleUpdateHotelArea = async (
    id: number | string,
    areaName: string,
    deptId: number | string,
    beforeAfter: number = 0
  ) => {
    if (!areaName.trim()) return;
    setAreaAction({ id, type: "update" });

    try {
      await departmentService.updateHotelArea(
        id,
        areaName.trim(),
        Number(deptId),
        Number(beforeAfter) || 0
      );
      showFeedback(`Hotel area updated successfully.`);
      await loadHotelAreas();
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to update hotel area on server.";
      showFeedback(errMsg);
    } finally {
      setAreaAction(null);
    }
  };

  const handleDeleteHotelArea = async (id: number | string) => {
    setAreaAction({ id, type: "delete" });
    try {
      await departmentService.deleteHotelArea(id);
      showFeedback(`Hotel area deleted successfully.`);
      setDeleteConfirmArea(null);
      await loadHotelAreas();
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to delete hotel area on server.";
      showFeedback(errMsg);
    } finally {
      setAreaAction(null);
    }
  };

  // Pagination derived directly from API response metadata
  const totalQuestions = paginationMeta.total;
  const totalPages = Math.max(1, paginationMeta.lastPage);
  const startItem = paginationMeta.from;
  const endItem = paginationMeta.to;

  return (
    <div className="relative flex flex-col justify-between h-full">
      {/* Toast Feedback Notification */}
      {feedback && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 bg-[#16367a] text-white text-xs px-4 py-2 rounded-lg shadow-lg animate-in fade-in slide-in-from-top-2">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200/90 shadow-2xs overflow-hidden flex flex-col">
        {/* Title & Action Buttons */}
        <div className="px-3 py-1 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Question List
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              View and manage all audit questions, areas, and departments
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
             <button
              type="button"
              onClick={async () => {
                await loadDepartments();
                setActiveDrawer("department");
              }}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-2xs hover:bg-gray-50 transition cursor-pointer"
            >
              Add Department
            </button>
             <button
              type="button"
              onClick={async () => {
                await loadDepartments();
                await loadHotelAreas();
                setActiveDrawer("hotel_area");
              }}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition shadow-2xs cursor-pointer"
            >
              Add Hotel Area
            </button>
            <button
              type="button"
              onClick={async () => {
                await Promise.all([loadHotelAreas(), loadHotelOptions()]);
                setActiveDrawer("question");
              }}
              className="rounded-lg bg-[#16367a] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#122b60] transition cursor-pointer"
            >
              Add New Question
            </button> 
          </div>
        </div>

        {/* Underline Tabs (Questions | Department | Hotel Area) */}
        <div className="px-3 border-b border-gray-200 flex items-center gap-6">
          <button
            type="button"
            onClick={() => setActiveTab("questions")}
            className={`py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === "questions"
                ? "border-[#16367a] text-[#16367a]"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            Questions
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("department");
              loadDepartments();
            }}
            className={`py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === "department"
                ? "border-[#16367a] text-[#16367a]"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            Department
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("hotel_area");
              loadDepartments();
              loadHotelAreas();
            }}
            className={`py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === "hotel_area"
                ? "border-[#16367a] text-[#16367a]"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            Hotel Area
          </button>
        </div>

        {activeTab === "questions" && (
          <>
            {/* Filters Row */}
        <div className="px-3 py-2 flex flex-wrap items-center gap-2 border-b border-gray-100">
          {/* Search Bar */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search questions..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-200 bg-white pl-8.5 pr-3 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 focus:outline-none transition"
            />
          </div>

          {/* ASC / DESC Dropdown */}
          <select
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value as "ASC" | "DESC");
              setCurrentPage(1);
            }}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:border-[#16367a] focus:outline-none cursor-pointer"
          >
            <option value="ASC">ASC</option>
            <option value="DESC">DESC</option>
          </select>
        </div>

        {/* Questions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead>
              <tr className="border-b border-gray-200 bg-white text-[10.5px] font-semibold uppercase tracking-wider text-gray-500">
                <th className="py-2.5 px-3 text-center w-14 whitespace-nowrap">Q.No</th>
                <th className="py-2.5 px-1">Question</th>
                <th
                  className="py-2.5 px-3 text-center whitespace-nowrap group relative"
                  title="Emotional Intelligence"
                >
                  <span className="inline-flex items-center justify-center gap-0.5 cursor-help">
                    EI
                  </span>
                  <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-20 hidden group-hover:inline-block rounded bg-slate-900 px-2 py-1 text-[10px] font-medium text-white shadow-md whitespace-nowrap normal-case">
                    Emotional Intelligence
                  </span>
                </th>
                <th className="py-2.5 px-3 text-start">Department</th>
                <th className="py-2.5 px-3 text-start">Area</th>
                <th className="py-2.5 px-3 text-start whitespace-nowrap">Smart Type</th>
                <th className="py-2.5 px-3 text-start">Hotel</th>
                <th className="py-2.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {questionsLoading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-gray-400">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#16367a]" />
                      <span>Loading questions from server...</span>
                    </div>
                  </td>
                </tr>
              ) : questions.length > 0 ? (
                questions.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-1 text-center text-gray-500 font-medium whitespace-nowrap">
                      {(startItem > 0 ? startItem : 1) + idx}
                    </td>

                    <td className="py-3 px-1 text-[13px] font-medium text-gray-900 max-w-md leading-snug">
                      {row.question}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold uppercase ${row.emotionalIntelligence
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-600"
                          }`}
                      >
                        {row.emotionalIntelligence ? "Yes" : "No"}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-start text-gray-700 font-medium whitespace-nowrap">
                      {row.department}
                    </td>

                    <td className="py-3 px-3 text-start font-medium text-gray-700 whitespace-nowrap">
                      {row.area}
                    </td>

                    <td className="py-3 px-3 text-start whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${Number(row.smartType) === 1
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-blue-50 text-[#16367a]"
                          }`}
                      >
                        {Number(row.smartType) === 1 ? "Saudi" : "Global"}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center text-gray-600 font-medium whitespace-nowrap">
                      {row.hotelName || "-"}
                    </td>

                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-3 text-[11.5px]">
                        <button
                          type="button"
                          onClick={async () => {
                            await Promise.all([loadHotelAreas(), loadHotelOptions()]);
                            setEditingQuestion(row);
                            setEditTitle(row.question);
                            setEditEI(row.emotionalIntelligence ? 1 : 0);
                            setEditType(Number(row.typeOfQuestion ?? 1));
                            setEditSmartType(Number(row.smartType ?? 0));
                            const matched = hotelAreas.find(
                              (a) => a.hotel_area_name.toLowerCase() === row.area.toLowerCase()
                            );
                            setEditAreaId(row.hotelAreaId || matched?.id || (hotelAreas[0]?.id ?? ""));
                            setEditHotelId(row.hotelId ? String(row.hotelId) : "");
                          }}
                          className="inline-flex items-center gap-1 font-medium text-[#16367a] hover:text-blue-700 hover:underline transition cursor-pointer"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmQuestion(row)}
                          className="inline-flex items-center gap-1 font-medium text-rose-600 hover:text-rose-700 hover:underline transition cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-gray-400">
                    No questions found matching your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer: Results count & Dynamic Pagination */}
        <div className="px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 border-t border-gray-100 bg-white">
          <div>
            Showing {startItem} to {endItem} of {totalQuestions} results
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 disabled:opacity-40 cursor-pointer transition"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Previous</span>
            </button>

            {Array.from({ length: Math.min(10, totalPages) }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setCurrentPage(num)}
                className={`h-7 min-w-[28px] px-2 rounded-lg text-xs font-medium transition cursor-pointer ${currentPage === num
                  ? "bg-[#16367a] text-white font-semibold shadow-2xs"
                  : "text-gray-700 hover:bg-gray-100 border border-transparent"
                  }`}
              >
                {num}
              </button>
            ))}

            {totalPages > 10 && (
              <>
                <span className="px-1 text-gray-400">...</span>
                <button
                  type="button"
                  onClick={() => setCurrentPage(totalPages - 1)}
                  className="h-7 min-w-[28px] px-2 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                  {totalPages - 1}
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(totalPages)}
                  className="h-7 min-w-[28px] px-2 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                  {totalPages}
                </button>
              </>
            )}

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 disabled:opacity-40 cursor-pointer transition"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
          </>
        )}

        {/* TAB 2: Department Page-Wise View */}
        {activeTab === "department" && (
          <>
            <div className="px-3 py-3 flex flex-wrap items-center gap-2 border-b border-gray-100">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search departments..."
                  value={deptSearch}
                  onChange={(e) => setDeptSearch(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white pl-8.5 pr-3 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 focus:outline-none transition"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead>
                  <tr className="border-b border-gray-200 bg-white text-[10.5px] font-semibold uppercase tracking-wider text-gray-500">
                    <th className="py-2.5 px-3 text-center w-14 whitespace-nowrap">No</th>
                    <th className="py-2.5 px-3">Department Name</th>
                    <th className="py-2.5 px-4 text-center w-48">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {deptListLoading && departments.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-10 text-center text-gray-400">
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin text-[#16367a]" />
                          <span>Loading departments...</span>
                        </div>
                      </td>
                    </tr>
                  ) : (() => {
                    const filteredDepts = departments.filter((d) =>
                      d.department_name.toLowerCase().includes(deptSearch.trim().toLowerCase())
                    );
                    if (filteredDepts.length === 0) {
                      return (
                        <tr>
                          <td colSpan={3} className="py-10 text-center text-gray-400">
                            No departments found.
                          </td>
                        </tr>
                      );
                    }
                    return filteredDepts.map((dept, idx) => (
                      <tr key={dept.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-3 text-center text-gray-500 font-medium">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            value={dept.department_name}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDepartments((prev) =>
                                prev.map((d) =>
                                  d.id === dept.id ? { ...d, department_name: val } : d
                                )
                              );
                            }}
                            className="w-full max-w-md rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs uppercase font-medium text-gray-800 focus:outline-none focus:border-[#16367a]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              disabled={deptAction?.id === dept.id}
                              onClick={() =>
                                handleUpdateDepartment(dept.id, dept.department_name)
                              }
                              className="rounded-lg border border-blue-800 bg-white px-3 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-50 transition disabled:opacity-50 cursor-pointer"
                            >
                              {deptAction?.id === dept.id && deptAction.type === "update"
                                ? "Updating..."
                                : "Update"}
                            </button>
                            <button
                              type="button"
                              disabled={deptAction?.id === dept.id}
                              onClick={() => setDeleteConfirmDept(dept)}
                              className="rounded-lg border border-rose-600 bg-white px-3 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 transition disabled:opacity-50 cursor-pointer"
                            >
                              {deptAction?.id === dept.id && deptAction.type === "delete"
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* TAB 3: Hotel Area Page-Wise View */}
        {activeTab === "hotel_area" && (
          <>
            <div className="px-3 py-3 flex flex-wrap items-center gap-2 border-b border-gray-100">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search hotel areas..."
                  value={areaSearch}
                  onChange={(e) => setAreaSearch(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white pl-8.5 pr-3 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 focus:outline-none transition"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead>
                  <tr className="border-b border-gray-200 bg-white text-[10.5px] font-semibold uppercase tracking-wider text-gray-500">
                    <th className="py-2.5 px-3 text-center w-14 whitespace-nowrap">No</th>
                    <th className="py-2.5 px-3">Hotel Area Name</th>
                    <th className="py-2.5 px-3">Department</th>
                    <th className="py-2.5 px-3 text-center w-36 whitespace-nowrap">Before &amp; After</th>
                    <th className="py-2.5 px-4 text-center w-48">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {areaListLoading && hotelAreas.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-gray-400">
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin text-[#16367a]" />
                          <span>Loading hotel areas...</span>
                        </div>
                      </td>
                    </tr>
                  ) : (() => {
                    const filteredAreas = hotelAreas.filter((a) =>
                      a.hotel_area_name.toLowerCase().includes(areaSearch.trim().toLowerCase())
                    );
                    if (filteredAreas.length === 0) {
                      return (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-gray-400">
                            No hotel areas found.
                          </td>
                        </tr>
                      );
                    }
                    return filteredAreas.map((area, idx) => (
                      <tr key={area.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-3 text-center text-gray-500 font-medium">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            value={area.hotel_area_name}
                            onChange={(e) => {
                              const val = e.target.value;
                              setHotelAreas((prev) =>
                                prev.map((a) =>
                                  a.id === area.id ? { ...a, hotel_area_name: val } : a
                                )
                              );
                            }}
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs uppercase font-medium text-gray-800 focus:outline-none focus:border-[#16367a]"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            value={area.department_id}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setHotelAreas((prev) =>
                                prev.map((a) =>
                                  a.id === area.id ? { ...a, department_id: val } : a
                                )
                              );
                            }}
                            className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:border-[#16367a] bg-white cursor-pointer"
                          >
                            {sortedDepartments.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.department_name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <select
                            value={area.before_after ?? 0}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setHotelAreas((prev) =>
                                prev.map((a) =>
                                  a.id === area.id ? { ...a, before_after: val } : a
                                )
                              );
                            }}
                            className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:border-[#16367a] bg-white cursor-pointer"
                          >
                            <option value={1}>Yes</option>
                            <option value={0}>No</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              disabled={areaAction?.id === area.id}
                              onClick={() =>
                                handleUpdateHotelArea(
                                  area.id,
                                  area.hotel_area_name,
                                  area.department_id,
                                  area.before_after ?? 0
                                )
                              }
                              className="rounded-lg border border-blue-800 bg-white px-3 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-50 transition disabled:opacity-50 cursor-pointer"
                            >
                              {areaAction?.id === area.id && areaAction.type === "update"
                                ? "Updating..."
                                : "Update"}
                            </button>
                            <button
                              type="button"
                              disabled={areaAction?.id === area.id}
                              onClick={() => setDeleteConfirmArea(area)}
                              className="rounded-lg border border-rose-600 bg-white px-3 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 transition disabled:opacity-50 cursor-pointer"
                            >
                              {areaAction?.id === area.id && areaAction.type === "delete"
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* ============================================================ */}
      {/* MODAL: Add Department (Centered Modal matching Image 6)      */}
      {/* ============================================================ */}
      {activeDrawer === "department" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setActiveDrawer(null)}
        >
          <div
            className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-5 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">Add Department</h2>
                  <p className="text-[11px] text-gray-500">
                    Create a new hotel audit department
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4">
              <form onSubmit={handleAddDepartment} className="space-y-2">
                <label className="block text-xs font-semibold text-gray-800">
                  New Department Name <span className="text-rose-500">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter department name..."
                    value={newDepartmentName}
                    onChange={(e) => setNewDepartmentName(e.target.value)}
                    className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 transition"
                  />
                  <button
                    type="submit"
                    disabled={deptLoading}
                    className="rounded-xl bg-[#16367a] px-5 py-2 text-xs font-semibold text-white hover:bg-[#122b60] transition disabled:opacity-50 cursor-pointer shadow-2xs"
                  >
                    {deptLoading ? "Adding..." : "Add"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: Add Hotel Area (Centered Modal matching Image 6)      */}
      {/* ============================================================ */}
      {activeDrawer === "hotel_area" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setActiveDrawer(null)}
        >
          <div
            className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-5 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">Add Hotel Area</h2>
                  <p className="text-[11px] text-gray-500">
                    Create a new hotel area and map it to a department
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 overflow-y-auto light-scrollbar flex-1">
              <form onSubmit={handleAddHotelArea} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                    Hotel Area Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter hotel area name..."
                    value={newHotelAreaName}
                    onChange={(e) => setNewHotelAreaName(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                      Hotel Department
                    </label>
                    <select
                      value={newHotelAreaDeptId || sortedDepartments[0]?.id || ""}
                      onChange={(e) => setNewHotelAreaDeptId(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-[#16367a] bg-white cursor-pointer"
                    >
                      {sortedDepartments.length === 0 ? (
                        <option value="">No departments available</option>
                      ) : (
                        sortedDepartments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.department_name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                      Before &amp; After
                    </label>
                    <select
                      value={newHotelAreaBeforeAfter}
                      onChange={(e) => setNewHotelAreaBeforeAfter(Number(e.target.value))}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-[#16367a] bg-white cursor-pointer"
                    >
                      <option value={1}>Yes</option>
                      <option value={0}>No</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={areaLoading || departments.length === 0}
                  className="w-full rounded-xl bg-[#16367a] py-2.5 text-xs font-semibold text-white hover:bg-[#122b60] transition disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {areaLoading ? "Adding..." : "Add Hotel Area"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: Add New Question (Centered Modal matching Image 6)    */}
      {/* ============================================================ */}
      {activeDrawer === "question" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setActiveDrawer(null)}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-2 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <HelpCircle className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">New Question</h2>
                  <p className="text-[11px] text-gray-500">
                    Add a new mystery audit question and assign its area &amp; type
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto light-scrollbar flex-1">
              <form onSubmit={handleAddQuestion} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                    Question Title <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Enter the audit question..."
                    value={newQuestionTitle}
                    onChange={(e) => setNewQuestionTitle(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 transition resize-y"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                      Emotional Intelligence <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-5 text-xs text-gray-700 py-1">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={newQuestionEI === 0}
                          onChange={() => setNewQuestionEI(0)}
                          className="h-3.5 w-3.5 rounded border-gray-300 accent-[#16367a] cursor-pointer"
                        />
                        <span>No</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={newQuestionEI === 1}
                          onChange={() => setNewQuestionEI(1)}
                          className="h-3.5 w-3.5 rounded border-gray-300 accent-[#16367a] cursor-pointer"
                        />
                        <span>Yes</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                      Smart Type <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-5 text-xs text-gray-700 py-1">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={newQuestionSmartType === 0}
                          onChange={() => setNewQuestionSmartType(0)}
                          className="h-3.5 w-3.5 rounded border-gray-300 accent-[#16367a] cursor-pointer"
                        />
                        <span>Global</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={newQuestionSmartType === 1}
                          onChange={() => setNewQuestionSmartType(1)}
                          className="h-3.5 w-3.5 rounded border-gray-300 accent-[#16367a] cursor-pointer"
                        />
                        <span>Saudi</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                      Hotel Area
                    </label>
                    <select
                      value={newQuestionAreaId || sortedHotelAreas[0]?.id || ""}
                      onChange={(e) => setNewQuestionAreaId(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-[#16367a] bg-white cursor-pointer"
                    >
                      {sortedHotelAreas.length === 0 ? (
                        <option value="">No hotel areas available</option>
                      ) : (
                        sortedHotelAreas.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.hotel_area_name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                      Hotel (Optional)
                    </label>
                    <select
                      value={newQuestionHotelId}
                      onChange={(e) => setNewQuestionHotelId(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-[#16367a] bg-white cursor-pointer"
                    >
                      <option value="">Select Hotel (optional)</option>
                      {hotelOptions.map((h) => (
                        <option key={h.id} value={String(h.id)}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                    Type of Question
                  </label>
                  <select
                    value={newQuestionType}
                    onChange={(e) => setNewQuestionType(Number(e.target.value))}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-[#16367a] bg-white cursor-pointer"
                  >
                    <option value={1}>Operational Excellence</option>
                    <option value={2}>SHI - Signature Hospitality Index</option>
                    <option value={3}>CES - Cultural Enrichment Score</option>
                    <option value={4}>EEI - Emotional Experience Index</option>
                  </select>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={questionSubmitting || hotelAreas.length === 0}
                    className="w-full rounded-xl bg-[#16367a] py-2.5 text-xs font-semibold text-white hover:bg-[#122b60] transition disabled:opacity-50 cursor-pointer shadow-sm"
                  >
                    {questionSubmitting ? "Adding..." : "Add Question"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: Edit Question (Centered Modal matching Image 6)       */}
      {/* ============================================================ */}
      {editingQuestion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setEditingQuestion(null)}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-2 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <Edit2 className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">Edit Question</h2>
                  <p className="text-[11px] text-gray-500">
                    Update the audit question details and classification
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateQuestion} className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Question Title <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 transition resize-y"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                    Emotional Intelligence
                  </label>
                  <div className="flex items-center gap-5 text-xs text-gray-700 py-1">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={editEI === 0}
                        onChange={() => setEditEI(0)}
                        className="h-3.5 w-3.5 rounded border-gray-300 accent-[#16367a] cursor-pointer"
                      />
                      <span>No</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={editEI === 1}
                        onChange={() => setEditEI(1)}
                        className="h-3.5 w-3.5 rounded border-gray-300 accent-[#16367a] cursor-pointer"
                      />
                      <span>Yes</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                    Smart Type
                  </label>
                  <div className="flex items-center gap-5 text-xs text-gray-700 py-1">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={editSmartType === 0}
                        onChange={() => setEditSmartType(0)}
                        className="h-3.5 w-3.5 rounded border-gray-300 accent-[#16367a] cursor-pointer"
                      />
                      <span>Global</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={editSmartType === 1}
                        onChange={() => setEditSmartType(1)}
                        className="h-3.5 w-3.5 rounded border-gray-300 accent-[#16367a] cursor-pointer"
                      />
                      <span>Saudi</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                    Hotel Area
                  </label>
                  <select
                    value={editAreaId || sortedHotelAreas[0]?.id || ""}
                    onChange={(e) => setEditAreaId(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-[#16367a] bg-white cursor-pointer"
                  >
                    {sortedHotelAreas.length === 0 ? (
                      <option value="">No hotel areas available</option>
                    ) : (
                      sortedHotelAreas.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.hotel_area_name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                    Hotel (Optional)
                  </label>
                  <select
                    value={editHotelId}
                    onChange={(e) => setEditHotelId(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-[#16367a] bg-white cursor-pointer"
                  >
                    <option value="">No Hotel</option>
                    {hotelOptions.map((h) => (
                      <option key={h.id} value={String(h.id)}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Type of Question
                </label>
                <select
                  value={editType}
                  onChange={(e) => setEditType(Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-[#16367a] bg-white cursor-pointer"
                >
                  <option value={1}>Operational Excellence</option>
                  <option value={2}>SHI - Signature Hospitality Index</option>
                  <option value={3}>CES - Cultural Enrichment Score</option>
                  <option value={4}>EEI - Emotional Experience Index</option>
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="w-full rounded-xl bg-[#16367a] py-2.5 text-xs font-semibold text-white hover:bg-[#122b60] transition disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {editSubmitting ? "Updating..." : "Update Question"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: Delete Confirmation Modal (Matching Image 3)        */}
      {/* ============================================================ */}
      {deleteConfirmQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 transition-opacity"
            onClick={() => setDeleteConfirmQuestion(null)}
          />
          <div className="relative w-full max-w-sm bg-white rounded-lg shadow-2xl p-6 text-center z-10 animate-in fade-in zoom-in-95 duration-150">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-red-500 mb-4">
              <X className="h-8 w-8 text-red-500 stroke-[2.5]" />
            </div>

            <h3 className="text-base font-bold text-gray-800 mb-1">Are you sure?</h3>
            <p className="text-xs text-gray-500 mb-6 leading-relaxed">
              Do you really want to delete these records?<br />
              This process cannot be undone.
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmQuestion(null)}
                className="rounded-md border border-gray-300 bg-white px-5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteSubmitting}
                onClick={handleConfirmDeleteQuestion}
                className="rounded-md bg-[#c62828] px-6 py-2 text-xs font-semibold text-white hover:bg-[#b71c1c] transition disabled:opacity-50 shadow-sm"
              >
                {deleteSubmitting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ============================================================ */}
      {/* MODAL 3: Delete Confirmation Modal (Area & Department)       */}
      {/* ============================================================ */}
      {(deleteConfirmArea || deleteConfirmDept) && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity"
            onClick={() => {
              if (!areaAction && !deptAction) {
                setDeleteConfirmArea(null);
                setDeleteConfirmDept(null);
              }
            }}
          />
          <div className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-gray-100 p-6 text-center z-10 animate-in fade-in zoom-in-95 duration-150">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 border border-rose-200 mb-3.5">
              <Trash2 className="h-5 w-5 text-rose-600" />
            </div>

            <h3 className="text-base font-bold text-gray-900 mb-1">Are you sure?</h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Do you really want to delete{" "}
              <span className="font-semibold text-gray-800">
                {deleteConfirmArea
                  ? deleteConfirmArea.hotel_area_name
                  : deleteConfirmDept?.department_name}
              </span>
              ?<br />
              This process cannot be undone.
            </p>

            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={Boolean(areaAction || deptAction)}
                onClick={() => {
                  setDeleteConfirmArea(null);
                  setDeleteConfirmDept(null);
                }}
                className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(areaAction || deptAction)}
                onClick={() => {
                  if (deleteConfirmArea) {
                    handleDeleteHotelArea(deleteConfirmArea.id);
                  } else if (deleteConfirmDept) {
                    handleDeleteDepartment(deleteConfirmDept.id);
                  }
                }}
                className="flex-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition disabled:opacity-50 shadow-sm cursor-pointer"
              >
                {areaAction?.type === "delete" || deptAction?.type === "delete"
                  ? "Deleting..."
                  : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
