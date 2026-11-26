import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  MoreHorizontal,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  Check,
  Plus,
  AlertCircle,
  Search,
  MapPin,
  Mail,
  Phone,
  Building2,
} from "lucide-react";
import {
  allHotelAdminService,
  type HotelUser,
  type HotelItem,
  type HotelPayload,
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

const emptyHotel = (): HotelPayload => ({
  name: "",
  address: "",
  city: "",
  state: "",
  country: "",
});

export default function AllHotelAdminPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [users, setUsers] = useState<HotelUser[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [loading, setLoading] = useState(false);

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [sortColumn, setSortColumn] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);

  // Card dropdown menu
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  // Add Admin & Hotel Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addPhone, setAddPhone] = useState("");
  const [addCity, setAddCity] = useState("");
  const [addState, setAddState] = useState("");
  const [addCountry, setAddCountry] = useState("");
  const [addHotels, setAddHotels] = useState<HotelPayload[]>([emptyHotel()]);
  const [addSubmitting, setAddSubmitting] = useState(false);

  // Edit User Modal
  const [editingUser, setEditingUser] = useState<HotelUser | null>(null);
  const [editUserName, setEditUserName] = useState("");
  const [editUserEmail, setEditUserEmail] = useState("");
  const [editUserPhone, setEditUserPhone] = useState("");
  const [editUserCity, setEditUserCity] = useState("");
  const [editUserState, setEditUserState] = useState("");
  const [editUserCountry, setEditUserCountry] = useState("");
  const [editUserSubmitting, setEditUserSubmitting] = useState(false);

  // Add / Edit Hotel Modal
  const [hotelModalState, setHotelModalState] = useState<
    | { mode: "add"; user: HotelUser }
    | { mode: "edit"; hotel: HotelItem }
    | null
  >(null);
  const [hotelName, setHotelName] = useState("");
  const [hotelAddress, setHotelAddress] = useState("");
  const [hotelCity, setHotelCity] = useState("");
  const [hotelState, setHotelState] = useState("");
  const [hotelCountry, setHotelCountry] = useState("");
  const [hotelSubmitting, setHotelSubmitting] = useState(false);

  // Delete Confirmation Modal (User or Hotel)
  const [deleteTarget, setDeleteTarget] = useState<
    | { type: "user"; item: HotelUser }
    | { type: "hotel"; item: HotelItem }
    | null
  >(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  // Feedback toast
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const auditBasePath = location.pathname.startsWith("/admin")
    ? "/admin/audits"
    : "/managementView/audits";

  const handleViewHotelAudit = (hotel: HotelItem) => {
    // Hotel status > 1 (e.g. "2" in progress, "3" completed) means audit has been created
    const hasAudit = Number(hotel.status) > 1;
    if (hasAudit) {
      navigate(
        `${auditBasePath}?search=${encodeURIComponent(hotel.name)}&hotel_id=${hotel.id}`
      );
    } else {
      showFeedback(`There is No Audit Found for ${hotel.name}.`);
    }
  };

  const handleUserCardViewAudit = (hotels?: HotelItem[]) => {
    if (!hotels || hotels.length === 0) {
      showFeedback("There is No Audit Found.");
      return;
    }
    const hotelsWithAudit = hotels.filter((h) => Number(h.status) > 1);
    if (hotelsWithAudit.length > 0) {
      const primary = hotelsWithAudit[0];
      navigate(
        `${auditBasePath}?search=${encodeURIComponent(primary.name)}&hotel_id=${primary.id}`
      );
    } else {
      showFeedback("There is No Audit Found.");
    }
  };

  // -------------------------------------------------------------
  // Data Loader (GET /get_users)
  // -------------------------------------------------------------
  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await allHotelAdminService.getUsers({
        search: searchQuery.trim() || undefined,
        sort_by: sortColumn,
        sort_dir: sortDir,
        per_page: 10,
        page: currentPage,
      });

      let list: HotelUser[] = [];
      let total = 0;

      if (Array.isArray(res)) {
        list = res;
        total = res.length;
      } else if (Array.isArray(res?.data)) {
        list = res.data;
        total = res?.pagination?.total ?? res?.total ?? list.length;
      } else if (Array.isArray(res?.users?.data)) {
        list = res.users.data;
        total = res.users.total ?? list.length;
      } else if (Array.isArray(res?.users)) {
        list = res.users;
        total = res?.pagination?.total ?? res?.total ?? list.length;
      }

      setUsers(list);
      setTotalUsers(total);
    } catch (err: any) {
      console.warn("getUsers error:", err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, sortColumn, sortDir, currentPage]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // -------------------------------------------------------------
  // Add Admin & Hotel Handlers (POST /storeUserWithHotel)
  // -------------------------------------------------------------
  const openAddAdminModal = () => {
    setAddName("");
    setAddEmail("");
    setAddPhone("");
    setAddCity("");
    setAddState("");
    setAddCountry("");
    setAddHotels([emptyHotel()]);
    setAddModalOpen(true);
  };

  const handleAddHotelRow = () => {
    setAddHotels((prev) => [...prev, emptyHotel()]);
  };

  const handleRemoveHotelRow = (index: number) => {
    setAddHotels((prev) => prev.filter((_, i) => i !== index));
  };

  const handleHotelRowChange = (
    index: number,
    field: keyof HotelPayload,
    value: string
  ) => {
    setAddHotels((prev) =>
      prev.map((h, i) => (i === index ? { ...h, [field]: value } : h))
    );
  };

  const handleStoreUserWithHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addName.trim() || !addEmail.trim() || !addPhone.trim()) {
      showFeedback("Please fill Name, Email, and Phone.");
      return;
    }
    if (!addCity.trim() || !addState.trim() || !addCountry.trim()) {
      showFeedback("Please fill City, State, and Country.");
      return;
    }

    const validHotels = addHotels.filter(
      (h) => h.name.trim() && h.address.trim()
    );
    if (validHotels.length === 0) {
      showFeedback("Please enter at least one Hotel with Name and Address.");
      return;
    }

    setAddSubmitting(true);
    try {
      const res = await allHotelAdminService.storeUserWithHotel({
        name: addName.trim(),
        email: addEmail.trim(),
        phone: addPhone.trim(),
        country: addCountry.trim(),
        state: addState.trim(),
        city: addCity.trim(),
        hotels: addHotels.map((h) => ({
          name: h.name.trim(),
          address: h.address.trim(),
          country: h.country.trim() || addCountry.trim(),
          state: h.state.trim() || addState.trim(),
          city: h.city.trim() || addCity.trim(),
        })),
      });
      showFeedback(
        res?.message || `User "${addName.trim()}" and hotels saved successfully.`
      );
      setAddModalOpen(false);
      await loadUsers();
    } catch (err: any) {
      showFeedback(
        extractApiError(err, "Failed to save user and hotels on server.")
      );
    } finally {
      setAddSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Edit User Handlers (POST /updateUser/{id})
  // -------------------------------------------------------------
  const openEditUserModal = (user: HotelUser) => {
    setEditingUser(user);
    setEditUserName(user.name || "");
    setEditUserEmail(user.email || "");
    setEditUserPhone(user.phone || "");
    setEditUserCity(user.city || "");
    setEditUserState(user.state || "");
    setEditUserCountry(user.country || "");
    setOpenMenuId(null);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!editUserName.trim() || !editUserEmail.trim()) {
      showFeedback("Please enter Name and Email.");
      return;
    }

    setEditUserSubmitting(true);
    try {
      const res = await allHotelAdminService.updateUser(editingUser.id, {
        name: editUserName.trim(),
        phone: editUserPhone.trim(),
        email: editUserEmail.trim(),
        country: editUserCountry.trim(),
        state: editUserState.trim(),
        city: editUserCity.trim(),
      });
      showFeedback(
        res?.message || `User "${editUserName.trim()}" updated successfully.`
      );
      setEditingUser(null);
      await loadUsers();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to update user on server."));
    } finally {
      setEditUserSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Add / Edit Hotel Handlers (addHotelToUser / updateHotel)
  // -------------------------------------------------------------
  const openAddHotelModal = (user: HotelUser) => {
    setHotelName("");
    setHotelAddress("");
    setHotelCity(user.city || "");
    setHotelState(user.state || "");
    setHotelCountry(user.country || "");
    setHotelModalState({ mode: "add", user });
  };

  const _openEditHotelModal = (hotel: HotelItem) => {
    void _openEditHotelModal;
    setHotelName(hotel.name || "");
    setHotelAddress(hotel.address || "");
    setHotelCity(hotel.city || "");
    setHotelState(hotel.state || "");
    setHotelCountry(hotel.country || "");
    setHotelModalState({ mode: "edit", hotel });
  };

  const handleSaveHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotelModalState) return;
    if (!hotelName.trim() || !hotelAddress.trim()) {
      showFeedback("Please enter Hotel Name and Address.");
      return;
    }

    const payload: HotelPayload = {
      name: hotelName.trim(),
      address: hotelAddress.trim(),
      country: hotelCountry.trim(),
      state: hotelState.trim(),
      city: hotelCity.trim(),
    };

    setHotelSubmitting(true);
    try {
      if (hotelModalState.mode === "add") {
        const res = await allHotelAdminService.addHotelToUser(
          hotelModalState.user.id,
          payload
        );
        showFeedback(res?.message || `Hotel added to ${hotelModalState.user.name}.`);
      } else {
        const res = await allHotelAdminService.updateHotel(
          hotelModalState.hotel.id,
          payload
        );
        showFeedback(res?.message || `Hotel updated successfully.`);
      }
      setHotelModalState(null);
      await loadUsers();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to save hotel on server."));
    } finally {
      setHotelSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Delete Handler (deleteUser / deleteHotel)
  // -------------------------------------------------------------
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteSubmitting(true);
    try {
      if (deleteTarget.type === "user") {
        const res = await allHotelAdminService.deleteUser(deleteTarget.item.id);
        showFeedback(res?.message || "User deleted successfully.");
      } else {
        const res = await allHotelAdminService.deleteHotel(deleteTarget.item.id);
        showFeedback(res?.message || "Hotel deleted successfully.");
      }
      setDeleteTarget(null);
      await loadUsers();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to delete on server."));
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // Pagination calculation
  const numPageSize = 10;
  const totalPages = Math.max(1, Math.ceil(totalUsers / numPageSize));
  const startItem = totalUsers === 0 ? 0 : (currentPage - 1) * numPageSize + 1;
  const endItem = Math.min(currentPage * numPageSize, totalUsers);

  return (
    <div className="relative flex flex-col min-h-full shrink-0">
      {/* Toast Feedback */}
      {feedback && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 bg-[#16367a] text-white text-xs px-4 py-2.5 rounded-lg shadow-lg animate-in fade-in slide-in-from-top-2">
          {feedback.includes("No Audit") ? (
            <AlertCircle className="h-4 w-4 text-amber-300 shrink-0" />
          ) : (
            <Check className="h-4 w-4 text-emerald-400 shrink-0" />
          )}
          <span>{feedback}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200/90 shadow-2xs flex flex-col flex-1">
        {/* Title & Action Button (Matching AllEmployeePage & AllQuestionPage) */}
        <div className="px-3 py-2 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-gray-900">
              All Hotel Admin
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              View and manage hotel admins, assigned hotels, and audit status
            </p>
          </div>

          <button
            type="button"
            onClick={openAddAdminModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#122b60] transition self-start lg:self-auto cursor-pointer"
          >
            <span>Add Admin &amp; Hotel</span>
          </button>
        </div>

        {/* Filters Row (Matching AllEmployeePage & AllQuestionPage) */}
        <div className="px-3 pb-3.5 flex flex-wrap items-center gap-2 border-b border-gray-100">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search hotel admins..."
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
            <option value="created_at">Created</option>
            <option value="email">Email</option>
            <option value="country">Country</option>
            <option value="state">State</option>
            <option value="city">City</option>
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

        {/* Hotel Admin Cards Grid */}
        <div className="p-2 bg-slate-50/40 flex-1">
          {loading ? (
            <div className="py-16 text-center text-gray-400">
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-[#16367a]" />
                <span className="text-xs">Loading hotel admins from server...</span>
              </div>
            </div>
          ) : users.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
              {users.map((user) => {
                const userHotels = Array.isArray(user.hotels) ? user.hotels : [];
                const locationLine = [user.city, user.state, user.country]
                  .filter(Boolean)
                  .map((s) => String(s))
                  .join(", ");

                return (
                  <div
                    key={user.id}
                    className="bg-white rounded-xl border border-gray-200 hover:border-[#16367a]/40 shadow-2xs hover:shadow-md transition-all p-3 relative flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Row: Avatar + Name + Hotel Count + Three Dots */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-10 w-10 rounded-xl bg-white text-[#16367a] border-2 border-[#16367a] flex items-center justify-center text-xs font-bold uppercase shrink-0 shadow-2xs">
                            {user.name?.slice(0, 2) || "HA"}
                          </div>

                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-gray-900 leading-snug truncate">
                              {user.name}
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full text-[10.5px] font-semibold text-[#16367a]">
                              <Building2 className="h-2.5 w-2.5 shrink-0" />
                              <span>
                                Hotel Admin · {userHotels.length}{" "}
                                {userHotels.length === 1 ? "Hotel" : "Hotels"}
                              </span>
                            </span>
                          </div>
                        </div>

                        {/* Three Dots Menu Button */}
                        <div className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId(openMenuId === user.id ? null : user.id)
                            }
                            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer"
                            title="Actions"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>

                          {openMenuId === user.id && (
                            <div className="absolute right-0 top-8 z-20 w-32 bg-white rounded-xl shadow-lg border border-gray-200 py-1 text-xs animate-in fade-in zoom-in-95 duration-100">
                              <button
                                type="button"
                                onClick={() => openEditUserModal(user)}
                                className="w-full px-3 py-1.5 text-left text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                              >
                                <Edit2 className="h-3.5 w-3.5 text-[#16367a]" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setDeleteTarget({ type: "user", item: user });
                                }}
                                className="w-full px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Body: Location & Contact (Left) + Hotels (Right) */}
                      <div className="mt-2.5 pt-2.5 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-gray-600">
                        {/* Left: Location & Contact */}
                        <div className="space-y-1.5 min-w-0">
                          {locationLine && (
                            <div className="flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5 text-rose-500/80 shrink-0" />
                              <span className="text-gray-800 font-medium capitalize truncate">
                                {locationLine}
                              </span>
                            </div>
                          )}

                          {user.email && (
                            <div className="flex items-center gap-2">
                              <Mail className="h-3.5 w-3.5 text-[#16367a]/75 shrink-0" />
                              <span className="text-gray-800 truncate">{user.email}</span>
                            </div>
                          )}

                          {user.phone && (
                            <div className="flex items-center gap-2">
                              <Phone className="h-3.5 w-3.5 text-emerald-600/80 shrink-0" />
                              <span className="text-gray-800 truncate">{user.phone}</span>
                            </div>
                          )}
                        </div>

                        {/* Right: Assigned Hotels List */}
                        <div className="min-w-0">
                          {userHotels.length > 0 ? (
                            <div className="space-y-1">
                              {userHotels.map((hotel) => {
                                const hasAudit = Number(hotel.status) > 1; 
                                return (
                                  <div
                                    key={hotel.id}
                                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50/80 border border-gray-100 px-2 py-1"
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <button
                                        type="button"
                                        onClick={() => handleViewHotelAudit(hotel)}
                                        className={`truncate font-semibold text-[11px] text-left transition cursor-pointer ${
                                          hasAudit
                                            ? "text-[#16367a] hover:underline"
                                            : "text-gray-800 hover:text-[#16367a] hover:underline"
                                        }`}
                                        title={
                                          hasAudit
                                            ? `View Audit for ${hotel.name}`
                                            : `There is No Audit Found for ${hotel.name}`
                                        }
                                      >
                                        {hotel.name}
                                      </button>
                                      {hasAudit ? (
                                        <span className="inline-flex items-center px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded shrink-0">
                                          Audit Created
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center px-1.5 py-0.5 text-[9.5px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded shrink-0">
                                          No Audit
                                        </span>
                                      )}
                                    </div>
                                   
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-[11px] text-gray-400">
                              No hotels assigned.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Bottom Buttons: New Add Hotel + View Audit */}
                    <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openAddHotelModal(user)}
                        className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-gray-700 hover:bg-gray-50 transition shadow-2xs cursor-pointer"
                      >
                        New Add Hotel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUserCardViewAudit(userHotels)}
                        className="rounded-lg bg-[#16367a] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#122b60] transition shadow-2xs cursor-pointer"
                      >
                        View Audit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center text-gray-400">
              <p className="text-xs">No hotel admins found matching your criteria.</p>
            </div>
          )}
        </div>

        {/* Table Footer: Results count & Pagination */}
        {totalUsers > 10 && (
          <div className="px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 border-t border-gray-100 bg-white">
            <div>
              Showing {startItem} to {endItem} of {totalUsers} results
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
      {/* MODAL 1: Add Admin & Hotel (Compact Centered Modal)          */}
      {/* ============================================================ */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">
                    Add Admin &amp; Hotel
                  </h2>
                  <p className="text-[11px] text-gray-500">
                    Create a hotel admin account and assign properties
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

            {/* Modal Body */}
            <form
              onSubmit={handleStoreUserWithHotel}
              className="p-4 overflow-y-auto light-scrollbar flex-1 space-y-3"
            >
              {/* User Fields in compact 2-column grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    GM Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Name"
                    value={addName}
                    onChange={(e) => setAddName(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    GM E-mail <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    placeholder="Email"
                    value={addEmail}
                    onChange={(e) => setAddEmail(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    GM Phone <span className="text-rose-500">*</span>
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
                    City <span className="text-rose-500">*</span>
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
                    State <span className="text-rose-500">*</span>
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
                    Country <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Country"
                    value={addCountry}
                    onChange={(e) => setAddCountry(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>
              </div>

              {/* Compact Hotels Section */}
              <div className="border-t border-gray-100 pt-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-gray-800">
                    Hotels ({addHotels.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddHotelRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-700 transition cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Another Hotel</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {addHotels.map((hotel, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-gray-200/80 bg-slate-50/50 p-3 space-y-2"
                    >
                      {addHotels.length > 1 && (
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-gray-500">
                            Hotel #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveHotelRow(idx)}
                            className="text-[11px] text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                            Hotel Name <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Hotel Name"
                            value={hotel.name}
                            onChange={(e) =>
                              handleHotelRowChange(idx, "name", e.target.value)
                            }
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                            Hotel Address <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Hotel Address"
                            value={hotel.address}
                            onChange={(e) =>
                              handleHotelRowChange(idx, "address", e.target.value)
                            }
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                            City
                          </label>
                          <input
                            type="text"
                            placeholder="City"
                            value={hotel.city}
                            onChange={(e) =>
                              handleHotelRowChange(idx, "city", e.target.value)
                            }
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                            State
                          </label>
                          <input
                            type="text"
                            placeholder="State"
                            value={hotel.state}
                            onChange={(e) =>
                              handleHotelRowChange(idx, "state", e.target.value)
                            }
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                            Country
                          </label>
                          <input
                            type="text"
                            placeholder="Country"
                            value={hotel.country}
                            onChange={(e) =>
                              handleHotelRowChange(idx, "country", e.target.value)
                            }
                            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Buttons */}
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
                  {addSubmitting ? "Saving..." : "Save User and Hotels"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: Edit User (POST /updateUser/{id})                   */}
      {/* ============================================================ */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setEditingUser(null)}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <Edit2 className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">
                    Edit Hotel Admin
                  </h2>
                  <p className="text-[11px] text-gray-500">
                    Update hotel admin profile and location details
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateUser} className="p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Name"
                    value={editUserName}
                    onChange={(e) => setEditUserName(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    E-mail <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    placeholder="Email"
                    value={editUserEmail}
                    onChange={(e) => setEditUserEmail(e.target.value)}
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
                    value={editUserPhone}
                    onChange={(e) => setEditUserPhone(e.target.value)}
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
                    value={editUserCity}
                    onChange={(e) => setEditUserCity(e.target.value)}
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
                    value={editUserState}
                    onChange={(e) => setEditUserState(e.target.value)}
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
                    value={editUserCountry}
                    onChange={(e) => setEditUserCountry(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editUserSubmitting}
                  className="rounded-lg bg-[#16367a] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#122b60] transition disabled:opacity-50 shadow-2xs cursor-pointer"
                >
                  {editUserSubmitting ? "Updating..." : "Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 3: Add Hotel to User / Edit Hotel                      */}
      {/* ============================================================ */}
      {hotelModalState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setHotelModalState(null)}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">
                    {hotelModalState.mode === "add"
                      ? `Add Hotel (${hotelModalState.user.name})`
                      : "Edit Hotel"}
                  </h2>
                  <p className="text-[11px] text-gray-500">
                    {hotelModalState.mode === "add"
                      ? "Assign a new hotel property to this admin"
                      : "Update hotel property and location details"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHotelModalState(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveHotel} className="p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Hotel Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Hotel Name"
                    value={hotelName}
                    onChange={(e) => setHotelName(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Hotel Address"
                    value={hotelAddress}
                    onChange={(e) => setHotelAddress(e.target.value)}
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
                    value={hotelCity}
                    onChange={(e) => setHotelCity(e.target.value)}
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
                    value={hotelState}
                    onChange={(e) => setHotelState(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Country
                  </label>
                  <input
                    type="text"
                    placeholder="Country"
                    value={hotelCountry}
                    onChange={(e) => setHotelCountry(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setHotelModalState(null)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={hotelSubmitting}
                  className="rounded-lg bg-[#16367a] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#122b60] transition disabled:opacity-50 shadow-2xs cursor-pointer"
                >
                  {hotelSubmitting
                    ? "Saving..."
                    : hotelModalState.mode === "add"
                      ? "Add Hotel"
                      : "Update Hotel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 4: Delete Confirmation (User or Hotel)                 */}
      {/* ============================================================ */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 transition-opacity"
            onClick={() => setDeleteTarget(null)}
          />
          <div className="relative w-full max-w-sm bg-white rounded-xl shadow-2xl p-6 text-center z-10 animate-in fade-in zoom-in-95 duration-150">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-red-500 mb-4">
              <X className="h-8 w-8 text-red-500 stroke-[2.5]" />
            </div>

            <h3 className="text-base font-bold text-gray-800 mb-1">
              Are you sure?
            </h3>
            <p className="text-xs text-gray-500 mb-6 leading-relaxed">
              Do you really want to delete this{" "}
              {deleteTarget.type === "user" ? "hotel admin" : "hotel"}?<br />
              This process cannot be undone.
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-md border border-gray-300 bg-white px-5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteSubmitting}
                onClick={handleConfirmDelete}
                className="rounded-md bg-[#c62828] px-6 py-2 text-xs font-semibold text-white hover:bg-[#b71c1c] transition disabled:opacity-50 shadow-sm"
              >
                {deleteSubmitting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
