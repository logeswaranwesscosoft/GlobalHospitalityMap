import React, { useState, useEffect, useCallback } from "react";
import {
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  Check,
  AlertCircle,
  Mail,
  Phone,
  ShieldCheck,
  Building,
  UserMinus,
  Search,
  MapPin,
  UserPlus,
} from "lucide-react";
import {
  hotelService,
  type HotelUserItem,
  type CreateHotelUserPayload,
} from "@/services/hotelService";
import {
  allHotelAdminService,
  type HotelItem,
} from "@/services/allHotelAdminService";

function extractApiError(err: any, fallback: string): string {
  const errors = err?.response?.data?.errors;
  if (errors && typeof errors === "object") {
    const firstKey = Object.keys(errors)[0];
    if (firstKey && Array.isArray(errors[firstKey]) && errors[firstKey][0]) {
      return String(errors[firstKey][0]);
    }
  }
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

// Maps an employee to their assigned hotels:
export const getHotelsForEmployee = (
  emp: HotelUserItem,
  hotelList: HotelItem[]
): HotelItem[] => {
  const result: HotelItem[] = [];

  // 1. Array of hotels on emp
  if (Array.isArray(emp.hotels) && emp.hotels.length > 0) {
    emp.hotels.forEach((h) => {
      const match = hotelList.find((item) => item.id === Number(h.id));
      if (match && !result.some((r) => r.id === match.id)) {
        result.push(match);
      } else if (!result.some((r) => r.id === h.id)) {
        result.push(h as HotelItem);
      }
    });
  }

  // 2. Direct hotel_id match
  if (emp.hotel_id) {
    const hid = Number(emp.hotel_id);
    const found = hotelList.find((h) => h.id === hid);
    if (found && !result.some((r) => r.id === found.id)) {
      result.push(found);
    }
  }

  // 3. Direct hotel.id match
  if (emp.hotel?.id) {
    const hid = Number(emp.hotel.id);
    const found = hotelList.find((h) => h.id === hid);
    if (found && !result.some((r) => r.id === found.id)) {
      result.push(found);
    }
  }

  // 4. Match emp.add_by to hotel.user_id / admin.id / id (e.g. Preveen add_by: 10 -> Prakash user_id: 10 -> Star Hotel id: 7)
  if (emp.add_by) {
    const addById = Number(emp.add_by);
    const matches = hotelList.filter(
      (h) =>
        Number(h.user_id) === addById ||
        Number(h.admin?.id) === addById ||
        Number(h.id) === addById
    );
    matches.forEach((m) => {
      if (!result.some((r) => r.id === m.id)) {
        result.push(m);
      }
    });
  }

  // 5. Fallback on hotel name
  if (result.length === 0 && emp.hotel?.name) {
    const hname = emp.hotel.name.toLowerCase();
    const found = hotelList.find((h) => h.name.toLowerCase() === hname);
    if (found && !result.some((r) => r.id === found.id)) {
      result.push(found);
    } else if (emp.hotel) {
      result.push(emp.hotel as HotelItem);
    }
  }

  return result;
};

export const getHotelForEmployee = (
  emp: HotelUserItem,
  hotelList: HotelItem[]
): HotelItem | undefined => {
  const all = getHotelsForEmployee(emp, hotelList);
  return all[0];
};

export const HotelEmployeePage: React.FC = () => {
  const [employees, setEmployees] = useState<HotelUserItem[]>([]);
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [loading, setLoading] = useState(false);

  // Available hotels for dropdown
  const [availableHotels, setAvailableHotels] = useState<HotelItem[]>([
    { id: 7, name: "Star Hotel", user_id: 10 },
    { id: 10, name: "Grand Hotel", user_id: 10 },
  ]);

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [sortColumn, setSortColumn] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);

  // Card dropdown menu
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  // Add Employee Modal (Matching screenshot)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addPhone, setAddPhone] = useState("");
  const [addAddress, setAddAddress] = useState("");
  const [addCountry, setAddCountry] = useState("");
  const [addState, setAddState] = useState("");
  const [addCity, setAddCity] = useState("");
  const [addHotelId, setAddHotelId] = useState<number>(7);
  const [addHotelAccess, setAddHotelAccess] = useState<"No" | "Yes">("No");
  const [addSubmitting, setAddSubmitting] = useState(false);

  // Assign Hotels to Employee Modal
  const [editingEmployee, setEditingEmployee] = useState<HotelUserItem | null>(null);
  const [selectedHotelIds, setSelectedHotelIds] = useState<number[]>([]);
  const [editHotelAccess, setEditHotelAccess] = useState<"No" | "Yes">("No");
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Remove Employee from Hotel Modal
  const [removeModalEmployee, setRemoveModalEmployee] = useState<HotelUserItem | null>(null);
  const [selectedRemoveHotelId, setSelectedRemoveHotelId] = useState<number | null>(null);
  const [removeSubmitting, setRemoveSubmitting] = useState(false);

  // Feedback toast
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  // Load available hotels for the dropdown lazily when modal opens
  const fetchAvailableHotels = useCallback(async () => {
    try {
      const res = await allHotelAdminService.listAllHotel({ per_page: 50 });
      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.hotels?.data)
        ? res.hotels.data
        : [];
      if (list.length > 0) {
        setAvailableHotels(list);
        if (list[0]?.id) {
          setAddHotelId(list[0].id);
        }
      }
    } catch (err) {
      console.warn("Could not load hotel options:", err);
    }
  }, []);

  // -------------------------------------------------------------
  // Data Loader (GET /list_all_hotel_user)
  // -------------------------------------------------------------
  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hotelService.listAllHotelUser({
        search: searchQuery.trim() || undefined,
        sort_by: sortColumn,
        sort_dir: sortDir,
        per_page: 10,
        page: currentPage,
      });

      let list: HotelUserItem[] = [];
      let total = 0;

      if (Array.isArray(res?.employee?.data)) {
        list = res.employee.data;
        total = Number(res.employee.total ?? list.length);
      } else if (Array.isArray(res?.employees?.data)) {
        list = res.employees.data;
        total = Number(res.employees.total ?? list.length);
      } else if (Array.isArray(res?.employee)) {
        list = res.employee;
        total = list.length;
      } else if (Array.isArray(res?.data)) {
        list = res.data;
        total = Number(res?.pagination?.total ?? res?.total ?? list.length);
      } else if (Array.isArray(res?.users?.data)) {
        list = res.users.data;
        total = Number(res.users.total ?? list.length);
      } else if (Array.isArray(res?.users)) {
        list = res.users;
        total = Number(res?.pagination?.total ?? res?.total ?? list.length);
      } else if (Array.isArray(res)) {
        list = res;
        total = res.length;
      }

      setEmployees(list);
      setTotalEmployees(total);
    } catch (err: any) {
      console.warn("list_all_hotel_user error:", err);
      setEmployees([]);
      setTotalEmployees(0);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, sortColumn, sortDir, currentPage]);

  useEffect(() => {
    loadEmployees();
    fetchAvailableHotels();
  }, [loadEmployees, fetchAvailableHotels]);

  // -------------------------------------------------------------
  // Add Employee Handlers (POST /create_hotel_user & POST /add_hotel_user)
  // -------------------------------------------------------------
  const openAddModal = () => {
    fetchAvailableHotels();
    setAddName("");
    setAddEmail("");
    setAddPhone("");
    setAddAddress("");
    setAddCountry("");
    setAddState("");
    setAddCity("");
    if (availableHotels.length > 0) {
      setAddHotelId(availableHotels[0].id);
    }
    setAddHotelAccess("No");
    setAddModalOpen(true);
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addName.trim() || !addEmail.trim()) {
      showFeedback("Please fill Name and Email.");
      return;
    }

    setAddSubmitting(true);
    try {
      const selectedHotel = availableHotels.find((h) => h.id === Number(addHotelId));
      const resolvedAddress = addAddress.trim() || addCity.trim() || "MG Road";
      const resolvedCountry = addCountry.trim() || "India";
      const resolvedState = addState.trim() || "Tamil Nadu";
      const resolvedCity = addCity.trim() || "Chennai";

      // Call create_hotel_user API
      const createPayload: CreateHotelUserPayload = {
        name: addName.trim(),
        phone: addPhone.trim(),
        address: resolvedAddress,
        country: resolvedCountry,
        state: resolvedState,
        city: resolvedCity,
        email: addEmail.trim(),
        edit: addHotelAccess === "Yes",
        hotel_id: Number(addHotelId),
      };

      const createdUserRes = await hotelService.createHotelUser(createPayload);

      const resolvedUserId =
        createdUserRes?.user?.id ||
        createdUserRes?.user_id ||
        createdUserRes?.data?.id ||
        createdUserRes?.id;

      // Assign Hotel via add_user_to_hotel API
      // curl -X 'POST' 'https://globalhospitalitymap.com/add_user_to_hotel' -d '{ "user_id": 5, "hotel_id": 10 }'
      if (resolvedUserId && addHotelId) {
        try {
          await hotelService.addUserToHotel({
            user_id: Number(resolvedUserId),
            hotel_id: Number(addHotelId),
          });
        } catch (assignErr: any) {
          console.warn("addUserToHotel API notice:", assignErr?.message || assignErr);
        }
      }

      // Add to local state
      const newEmp: HotelUserItem = {
        id: resolvedUserId ? Number(resolvedUserId) : Date.now(),
        user_id: resolvedUserId ? Number(resolvedUserId) : Date.now() % 10000,
        hotel_id: Number(addHotelId),
        name: addName.trim(),
        email: addEmail.trim(),
        phone: addPhone.trim(),
        country: resolvedCountry,
        state: resolvedState,
        city: resolvedCity,
        edit: addHotelAccess === "Yes",
        active: 1,
        hotel: selectedHotel ? { id: selectedHotel.id, name: selectedHotel.name } : undefined,
      };

      setEmployees((prev) => [newEmp, ...prev]);
      setTotalEmployees((prev) => prev + 1);
      showFeedback(`Employee "${addName.trim()}" added successfully.`);
      setAddModalOpen(false);
      await loadEmployees();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to add employee."));
    } finally {
      setAddSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Assign Hotel Handlers (POST /add_user_to_hotel)
  // curl -X 'POST' 'https://globalhospitalitymap.com/add_user_to_hotel' -d '{ "user_id": 5, "hotel_id": 10 }'
  // -------------------------------------------------------------
  const openEditModal = (emp: HotelUserItem) => {
    fetchAvailableHotels();
    setEditingEmployee(emp);
    const mappedList = getHotelsForEmployee(emp, availableHotels);
    const mappedIds = mappedList.map((h) => Number(h.id)).filter(Boolean);
    if (mappedIds.length > 0) {
      setSelectedHotelIds(mappedIds);
    } else if (availableHotels.length > 0) {
      setSelectedHotelIds([Number(availableHotels[0].id)]);
    } else {
      setSelectedHotelIds([7]);
    }
    setEditHotelAccess(emp.edit ? "Yes" : "No");
    setOpenMenuId(null);
  };

  const toggleHotelSelection = (hotelId: number) => {
    setSelectedHotelIds((prev) =>
      prev.includes(hotelId)
        ? prev.filter((id) => id !== hotelId)
        : [...prev, hotelId]
    );
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    if (selectedHotelIds.length === 0) {
      showFeedback("Please select at least one hotel to assign.");
      return;
    }

    setEditSubmitting(true);
    try {
      // ALWAYS call add_user_to_hotel API for each selected hotel:
      // curl -X 'POST' 'https://globalhospitalitymap.com/add_user_to_hotel' -d '{ "user_id": 5, "hotel_id": 10 }'
      await Promise.all(
        selectedHotelIds.map((hid) =>
          hotelService.addUserToHotel({
            user_id: Number(editingEmployee.id),
            hotel_id: Number(hid),
          })
        )
      );

      const assignedHotels = availableHotels.filter((h) =>
        selectedHotelIds.includes(Number(h.id))
      );

      setEmployees((prev) =>
        prev.map((item) =>
          item.id === editingEmployee.id
            ? {
                ...item,
                hotel_id: selectedHotelIds[0],
                hotels: assignedHotels,
                hotel: assignedHotels[0] || item.hotel,
                edit: editHotelAccess === "Yes",
              }
            : item
        )
      );

      const hotelNames = assignedHotels.map((h) => h.name).join(", ");
      showFeedback(
        `${assignedHotels.length} hotel(s) (${hotelNames}) assigned to ${editingEmployee.name} successfully.`
      );
      setEditingEmployee(null);
      await loadEmployees();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to assign hotel to employee."));
    } finally {
      setEditSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Remove Hotel Handlers (POST /remove_user_from_hotel)
  // curl -X 'POST' 'https://globalhospitalitymap.com/remove_user_from_hotel' -d '{ "user_id": 5, "hotel_id": 10 }'
  // -------------------------------------------------------------
  const openRemoveModal = (emp: HotelUserItem, defaultHotelId?: number) => {
    fetchAvailableHotels();
    setRemoveModalEmployee(emp);
    const assigned = getHotelsForEmployee(emp, availableHotels);
    if (defaultHotelId) {
      setSelectedRemoveHotelId(Number(defaultHotelId));
    } else if (assigned.length > 0) {
      setSelectedRemoveHotelId(Number(assigned[0].id));
    } else if (emp.hotel_id) {
      setSelectedRemoveHotelId(Number(emp.hotel_id));
    } else if (availableHotels.length > 0) {
      setSelectedRemoveHotelId(Number(availableHotels[0].id));
    } else {
      setSelectedRemoveHotelId(7);
    }
    setOpenMenuId(null);
  };

  const handleConfirmRemoveFromHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!removeModalEmployee || !selectedRemoveHotelId) return;

    setRemoveSubmitting(true);
    try {
      // curl -X 'POST' 'https://globalhospitalitymap.com/remove_user_from_hotel'
      // -d '{ "user_id": 5, "hotel_id": 10 }'
      await hotelService.removeUserFromHotel({
        user_id: Number(removeModalEmployee.id),
        hotel_id: Number(selectedRemoveHotelId),
      });

      const removedHotel = availableHotels.find((h) => h.id === Number(selectedRemoveHotelId));
      const hotelName = removedHotel?.name || `Hotel #${selectedRemoveHotelId}`;

      setEmployees((prev) =>
        prev.map((emp) => {
          if (emp.id === removeModalEmployee.id) {
            const currentList = getHotelsForEmployee(emp, availableHotels);
            const updatedHotels = currentList.filter(
              (h) => Number(h.id) !== Number(selectedRemoveHotelId)
            );
            return {
              ...emp,
              hotels: updatedHotels,
              hotel: updatedHotels[0] || undefined,
              hotel_id: updatedHotels[0]?.id || undefined,
            };
          }
          return emp;
        })
      );

      showFeedback(
        `Employee "${removeModalEmployee.name}" removed from ${hotelName} successfully.`
      );
      setRemoveModalEmployee(null);
      await loadEmployees();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to remove employee from hotel."));
    } finally {
      setRemoveSubmitting(false);
    }
  };

  // Pagination calculation
  const numPageSize = 10;
  const totalPages = Math.max(1, Math.ceil(totalEmployees / numPageSize));
  const startItem = totalEmployees === 0 ? 0 : (currentPage - 1) * numPageSize + 1;
  const endItem = Math.min(currentPage * numPageSize, totalEmployees);

  return (
    <div className="relative flex flex-col min-h-full shrink-0 font-sans">
      {/* Toast Feedback */}
      {feedback && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 bg-[#16367a] text-white text-xs px-4 py-2.5 rounded-lg shadow-lg animate-in fade-in slide-in-from-top-2">
          {feedback.includes("Failed") || feedback.includes("No") ? (
            <AlertCircle className="h-4 w-4 text-amber-300 shrink-0" />
          ) : (
            <Check className="h-4 w-4 text-emerald-400 shrink-0" />
          )}
          <span>{feedback}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200/90 shadow-2xs flex flex-col flex-1">
        {/* Title & Action Button (Matching AllHotelAdminPage & HotelListPage) */}
        <div className="px-3 py-2 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-gray-900">
              Hotel Employee
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              View and manage hotel employees, assigned properties, and access permissions
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#122b60] transition self-start lg:self-auto cursor-pointer"
          >
            <span>Add New Employee</span>
          </button>
        </div>

        {/* Filters Row (Matching AllHotelAdminPage & HotelListPage) */}
        <div className="px-3 py-2 flex flex-wrap items-center gap-2 border-b border-gray-100">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search employee..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-200 bg-white pl-8.5 pr-3 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 focus:outline-none transition"
            />
          </div>

          <select
            value={sortColumn}
            onChange={(e) => {
              setSortColumn(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:border-[#16367a] focus:outline-none cursor-pointer"
          >
            <option value="name">Name</option>
            <option value="created_at">Created At</option>
            <option value="email">Email</option>
            <option value="city">City</option>
            <option value="state">State</option>
            <option value="country">Country</option>
          </select>

          <select
            value={sortDir}
            onChange={(e) => {
              setSortDir(e.target.value as "asc" | "desc");
              setCurrentPage(1);
            }}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:border-[#16367a] focus:outline-none cursor-pointer"
          >
            <option value="asc">ASC</option>
            <option value="desc">DESC</option>
          </select>
        </div>

        {/* Employee Cards Grid */}
        <div className="p-2 bg-slate-50/40 flex-1">
          {loading ? (
            <div className="py-16 text-center text-gray-400">
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-[#16367a]" />
                <span className="text-xs">Loading employees from server...</span>
              </div>
            </div>
          ) : employees.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {employees.map((emp) => {
                const locationParts = [emp.city, emp.state, emp.country]
                  .filter(Boolean)
                  .map((s) => String(s).trim())
                  .filter(Boolean);
                const locationLine = locationParts.join(", ");

                const initials = emp.name
                  ? emp.name
                      .split(" ")
                      .filter(Boolean)
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()
                  : "HE";

                const assignedHotels = getHotelsForEmployee(emp, availableHotels);

                return (
                  <div
                    key={emp.id}
                    className="bg-white rounded-xl border border-gray-200/90 hover:border-[#16367a]/40 shadow-2xs hover:shadow-md transition-all p-3 relative flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Row: Avatar + Name + Three Dots */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative h-10 w-10 rounded-xl bg-white text-[#16367a] border-2 border-[#16367a] flex items-center justify-center text-xs font-bold uppercase shrink-0 overflow-hidden shadow-2xs">
                            <span>{initials}</span>
                           
                          </div>

                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-gray-900 leading-snug truncate capitalize">
                              {emp.name}
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full text-[10.5px] font-semibold text-[#16367a] truncate max-w-full capitalize">
                              <Building className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">
                                {assignedHotels.length > 0
                                  ? assignedHotels.map((h) => h.name).join(", ")
                                  : emp.hotel?.name || "Hotel Staff"}
                              </span>
                            </span>
                          </div>
                        </div>

                        {/* Three Dots Menu Button */}
                        <div className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId(openMenuId === emp.id ? null : emp.id)
                            }
                            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer"
                            title="Actions"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>

                          {openMenuId === emp.id && (
                            <div className="absolute right-0 top-8 z-20 w-44 bg-white rounded-xl shadow-lg border border-gray-200 py-1 text-xs animate-in fade-in zoom-in-95 duration-100 divide-y divide-gray-100">
                              <button
                                type="button"
                                onClick={() => openEditModal(emp)}
                                className="w-full px-3 py-1.5 text-left text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer font-medium"
                              >
                                <Building className="h-3.5 w-3.5 text-[#16367a]" />
                                <span>Assign Hotels</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openRemoveModal(emp)}
                                className="w-full px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer font-medium"
                              >
                                <UserMinus className="h-3.5 w-3.5 text-rose-500" />
                                <span>Remove from Hotel</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Contact, Access & Location Info */}
                      <div className="mt-2.5 pt-2.5 border-t border-gray-100 text-xs text-gray-600 space-y-1.5">
                        {emp.active !== undefined && emp.active !== null && (
                          <div className="flex items-center gap-2">
                            <ShieldCheck
                              className={`h-3.5 w-3.5 shrink-0 ${
                                Boolean(emp.active)
                                  ? "text-emerald-600"
                                  : "text-amber-500"
                              }`}
                            />
                            <span
                              className={`font-semibold truncate ${
                                Boolean(emp.active)
                                  ? "text-emerald-600"
                                  : "text-amber-600"
                              }`}
                            >
                              {Boolean(emp.active) ? "Active" : "Inactive"}
                            </span>
                          </div>
                        )}
                        {locationLine && (
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 text-rose-500/80 shrink-0" />
                            <span className="text-gray-800 font-medium capitalize truncate">
                              {locationLine}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <Mail className="h-3.5 w-3.5 text-[#16367a]/75 shrink-0" />
                          <span className="text-gray-800 truncate">{emp.email}</span>
                        </div>
                        {emp.phone && (
                          <div className="flex items-center gap-2">
                            <Phone className="h-3.5 w-3.5 text-emerald-600/80 shrink-0" />
                            <span className="text-gray-800 truncate">{emp.phone}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Action Bar (Matching HotelAuditListPage) */}
                    <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-end gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(emp)}
                        className="rounded-lg bg-[#16367a] hover:bg-[#122b60] px-2.5 py-1 text-[11px] font-medium text-white transition shadow-2xs whitespace-nowrap cursor-pointer"
                      >
                        Assign Hotel
                      </button>

                      <button
                        type="button"
                        onClick={() => openRemoveModal(emp)}
                        className="rounded-lg bg-rose-600 hover:bg-rose-700 px-2.5 py-1 text-[11px] font-medium text-white transition shadow-2xs whitespace-nowrap cursor-pointer"
                      >
                        Remove Hotel
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center text-gray-400">
              <p className="text-xs">No hotel employees found matching your search.</p>
            </div>
          )}
        </div>

        {/* Table Footer: Results count & Pagination */}
        {totalEmployees > 10 && (
          <div className="px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 border-t border-gray-100 bg-white">
            <div>
              Showing {startItem} to {endItem} of {totalEmployees} results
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

              {Array.from({ length: Math.min(10, totalPages) }, (_, i) => i + 1).map(
                (num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setCurrentPage(num)}
                    className={`h-7 min-w-[28px] px-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                      currentPage === num
                        ? "bg-[#16367a] text-white font-semibold shadow-2xs"
                        : "text-gray-700 hover:bg-gray-100 border border-transparent"
                    }`}
                  >
                    {num}
                  </button>
                )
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
        )}
      </div>

      {/* ============================================================ */}
      {/* MODAL 1: Add New Employee Modal (Compact Centered Modal)     */}
      {/* ============================================================ */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">
                    Add New Employee
                  </h2>
                  <p className="text-[11px] text-gray-500">
                    Create a hotel employee account and assign hotel access
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddEmployee} className="p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Name"
                    value={addName}
                    onChange={(e) => setAddName(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    E-mail <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="example@gmail.com"
                    value={addEmail}
                    onChange={(e) => setAddEmail(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    placeholder="Phone"
                    value={addPhone}
                    onChange={(e) => setAddPhone(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Country
                  </label>
                  <input
                    type="text"
                    placeholder="Country"
                    value={addCountry}
                    onChange={(e) => setAddCountry(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    placeholder="State"
                    value={addState}
                    onChange={(e) => setAddState(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    placeholder="City"
                    value={addCity}
                    onChange={(e) => setAddCity(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Hotel
                  </label>
                  <select
                    value={addHotelId}
                    onChange={(e) => setAddHotelId(Number(e.target.value))}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 focus:outline-none focus:border-[#16367a] bg-white capitalize"
                  >
                    {availableHotels.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Hotel Full Access
                  </label>
                  <select
                    value={addHotelAccess}
                    onChange={(e) => setAddHotelAccess(e.target.value as "No" | "Yes")}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 focus:outline-none focus:border-[#16367a] bg-white"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSubmitting}
                  className="rounded-lg bg-[#16367a] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#122b60] transition disabled:opacity-50 shadow-2xs cursor-pointer"
                >
                  {addSubmitting ? "Sending..." : "Send"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: Assign Hotels to Employee Modal (Compact Style)     */}
      {/* ============================================================ */}
      {editingEmployee && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setEditingEmployee(null)}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <Building className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">
                    Assign Hotels ({editingEmployee.name})
                  </h2>
                  <p className="text-[11px] text-gray-500">
                    Select one or more hotels and access level
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingEmployee(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateEmployee} className="p-4 space-y-3">
              {/* Multi-Hotel Selection List */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-semibold text-gray-700">
                    Select Hotels <span className="text-rose-500">*</span>{" "}
                    <span className="text-gray-400 font-normal">
                      ({selectedHotelIds.length} selected)
                    </span>
                  </label>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedHotelIds(availableHotels.map((h) => Number(h.id)))
                      }
                      className="text-[#16367a] hover:underline font-semibold cursor-pointer"
                    >
                      Select All
                    </button>
                    <span className="text-gray-300">|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedHotelIds([])}
                      className="text-gray-500 hover:text-gray-700 font-medium cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {availableHotels.length === 0 ? (
                  <div className="p-3 rounded-lg border border-dashed border-gray-200 text-center text-xs text-gray-400">
                    No hotels available.
                  </div>
                ) : (
                  <div className="max-h-44 overflow-y-auto light-scrollbar space-y-1.5 rounded-lg border border-gray-200 p-2 bg-slate-50/40">
                    {availableHotels.map((h) => {
                      const isSelected = selectedHotelIds.includes(Number(h.id));
                      const hotelLoc = [h.city, h.state].filter(Boolean).join(", ");
                      return (
                        <label
                          key={h.id}
                          className={`flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg cursor-pointer transition text-xs ${
                            isSelected
                              ? "bg-blue-50/80 border border-blue-200"
                              : "bg-white hover:bg-gray-50 border border-gray-200"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleHotelSelection(Number(h.id))}
                              className="h-3.5 w-3.5 rounded border-gray-300 accent-[#16367a] cursor-pointer shrink-0"
                            />
                            <span className="font-medium text-gray-800 truncate capitalize">
                              {h.name}
                            </span>
                          </div>
                          {hotelLoc && (
                            <span className="text-[11px] text-gray-500 truncate capitalize shrink-0">
                              {hotelLoc}
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Hotel Access Level */}
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Hotel Access Level
                </label>
                <select
                  value={editHotelAccess}
                  onChange={(e) => setEditHotelAccess(e.target.value as "No" | "Yes")}
                  className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 focus:outline-none focus:border-[#16367a] bg-white cursor-pointer"
                >
                  <option value="No">View Only Access</option>
                  <option value="Yes">Full Access</option>
                </select>
              </div>

              {/* Modal Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingEmployee(null)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting || selectedHotelIds.length === 0}
                  className="rounded-lg bg-[#16367a] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#122b60] transition disabled:opacity-50 shadow-2xs cursor-pointer flex items-center gap-1.5"
                >
                  {editSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {editSubmitting
                      ? "Assigning..."
                      : `Assign ${selectedHotelIds.length > 0 ? `${selectedHotelIds.length} ` : ""}${selectedHotelIds.length === 1 ? "Hotel" : "Hotels"}`}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 3: Remove Employee from Hotel Modal (Compact Style)    */}
      {/* ============================================================ */}
      {removeModalEmployee && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setRemoveModalEmployee(null)}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <UserMinus className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">
                    Remove Employee ({removeModalEmployee.name})
                  </h2>
                  <p className="text-[11px] text-gray-500">
                    Unlink this employee from an assigned hotel
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRemoveModalEmployee(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmRemoveFromHotel} className="p-4 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Select Hotel to Remove <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedRemoveHotelId ?? ""}
                  onChange={(e) => setSelectedRemoveHotelId(Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 focus:outline-none focus:border-rose-500 bg-white cursor-pointer capitalize"
                >
                  {(() => {
                    const assigned = getHotelsForEmployee(removeModalEmployee, availableHotels);
                    const hotelOptions = assigned.length > 0 ? assigned : availableHotels;
                    return hotelOptions.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} {h.city ? `(${h.city})` : ""}
                      </option>
                    ));
                  })()}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setRemoveModalEmployee(null)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={removeSubmitting || !selectedRemoveHotelId}
                  className="rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 transition disabled:opacity-50 shadow-2xs cursor-pointer flex items-center gap-1.5"
                >
                  {removeSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{removeSubmitting ? "Removing..." : "Remove from Hotel"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default HotelEmployeePage;
