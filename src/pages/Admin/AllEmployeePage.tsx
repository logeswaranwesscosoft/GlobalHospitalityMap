import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Phone,
  MoreHorizontal,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  Check,
  Search,
  MapPin,
  Calendar,
  Shield,
  ShieldCheck,
} from "lucide-react";
import {
  allEmployeeService,
  type EmployeeAdmin,
  type CreateAdminPayload,
  type PrivilegeOption,
} from "@/services/allEmployeeService";

interface RoleWithPrivileges {
  id: number;
  name: string;
  privilegeIds: number[];
}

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

function formatCreatedDate(dateStr?: string): string {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function parsePrivilegeIds(raw: any): number[] {
  if (Array.isArray(raw)) {
    return raw
      .map((x: any) => (typeof x === "object" && x !== null ? Number(x.id ?? x.privilege_id ?? x.privilegeid) : Number(x)))
      .filter((x: number) => !isNaN(x) && x > 0);
  }
  if (typeof raw === "string") {
    return raw
      .split(",")
      .map((x) => Number(x.trim()))
      .filter((x) => !isNaN(x) && x > 0);
  }
  return [];
}

function parseRolesAndPrivileges(res: any): {
  roles: RoleWithPrivileges[];
  privileges: PrivilegeOption[] | null;
} {
  let data = res;
  if (typeof data === "string") {
    const trimmed = data.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        data = JSON.parse(trimmed);
      } catch {
        // Fall through to HTML parsing
      }
    }
  }

  // Handle HTML Blade view response (roles.index)
  if (typeof data === "string" && data.includes("<")) {
    const doc = new DOMParser().parseFromString(data, "text/html");
    const parsedRoles: RoleWithPrivileges[] = [];
    const parsedPrivilegesMap = new Map<number, string>();

    const forms = Array.from(doc.querySelectorAll("form"));
    forms.forEach((form) => {
      const action = form.getAttribute("action") || "";
      const roleNameInput = form.querySelector<HTMLInputElement>('input[name="role_name"]');
      if (!roleNameInput) return;

      // Skip the "Create Role" form; only extract existing roles that have an ID
      const idMatch = action.match(/\/(?:edit_role_privilege|update_role|roles?)\/(\d+)/i);
      const idInput = form.querySelector<HTMLInputElement>('input[name="id"], input[name="role_id"]');
      const roleId = idMatch
        ? Number(idMatch[1])
        : idInput?.value
          ? Number(idInput.value)
          : form.getAttribute("data-id")
            ? Number(form.getAttribute("data-id"))
            : NaN;

      const checkboxes = Array.from(
        form.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name*="privilege"]')
      );
      const checkedIds: number[] = [];

      checkboxes.forEach((cb) => {
        const pid = Number(cb.value);
        if (!isNaN(pid) && pid > 0) {
          if (cb.hasAttribute("checked") || cb.checked) {
            checkedIds.push(pid);
          }
          const labelText =
            cb.closest("label")?.textContent?.trim() ||
            (cb.id ? doc.querySelector(`label[for="${cb.id}"]`)?.textContent?.trim() : "") ||
            cb.nextSibling?.textContent?.trim() ||
            "";
          if (labelText && !parsedPrivilegesMap.has(pid)) {
            parsedPrivilegesMap.set(pid, labelText);
          }
        }
      });

      if (!isNaN(roleId) && roleId > 0) {
        parsedRoles.push({
          id: roleId,
          name: roleNameInput.getAttribute("value") ?? roleNameInput.value ?? `Role #${roleId}`,
          privilegeIds: checkedIds,
        });
      }
    });

    const privList =
      parsedPrivilegesMap.size > 0
        ? Array.from(parsedPrivilegesMap.entries()).map(([id, name]) => ({ id, name }))
        : null;

    return { roles: parsedRoles, privileges: privList };
  }

  // Handle JSON response
  const rawRoles = Array.isArray(data)
    ? data
    : data?.roles || data?.data?.roles || data?.data || data?.role_privileges || [];

  const parsedRoles: RoleWithPrivileges[] = Array.isArray(rawRoles)
    ? rawRoles.map((r: any) => {
      const pIds =
        r.privilegeid !== undefined
          ? parsePrivilegeIds(r.privilegeid)
          : r.privilege_ids !== undefined
            ? parsePrivilegeIds(r.privilege_ids)
            : Array.isArray(r.privileges)
              ? parsePrivilegeIds(r.privileges)
              : [];

      return {
        id: Number(r.id),
        name: r.role_name || r.name || `Role #${r.id}`,
        privilegeIds: pIds,
      };
    })
    : [];

  const rawPrivileges =
    data?.privileges || data?.data?.privileges || data?.all_privileges || null;
  const parsedPrivileges: PrivilegeOption[] | null = Array.isArray(rawPrivileges)
    ? rawPrivileges
      .map((p: any) => ({
        id: Number(p.id ?? p.privilege_id),
        name: String(p.name || p.privilege_name || p.title || `Privilege #${p.id}`),
      }))
      .filter((p: PrivilegeOption) => !isNaN(p.id) && p.id > 0)
    : null;

  return { roles: parsedRoles, privileges: parsedPrivileges };
}

export default function AllEmployeePage() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<EmployeeAdmin[]>([]);
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [loading, setLoading] = useState(false);

  // Page tab state: "auditors" | "roles"
  const [activeTab, setActiveTab] = useState<"auditors" | "roles">("auditors");
  const [roleSearch, setRoleSearch] = useState("");

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [sortColumn, setSortColumn] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);

  // Modal state: null | "add" | "edit" (for employee)
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeAdmin | null>(null);

  // Form fields for employee
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formCountry, setFormCountry] = useState("India");
  const [formState, setFormState] = useState("Tamil Nadu");
  const [formCity, setFormCity] = useState("Chennai");
  const [formRoleId, setFormRoleId] = useState<number | string>("");

  // Active role & privilege options loaded dynamically from API
  const [roles, setRoles] = useState<Array<{ id: number; name: string }>>([]);
  const [privileges, setPrivileges] = useState<PrivilegeOption[]>([]);
  const [privilegesLoading, setPrivilegesLoading] = useState(false);

  // Role Modal State
  const [roleDrawer, setRoleDrawer] = useState<"add" | null>(null);
  const [deleteConfirmRole, setDeleteConfirmRole] = useState<RoleWithPrivileges | null>(null);

  // Add Role Form State
  const [newRoleName, setNewRoleName] = useState("");
  const [newRolePrivilegeIds, setNewRolePrivilegeIds] = useState<number[]>([]);
  const [creatingRole, setCreatingRole] = useState(false);

  // Edit Roles State (loaded dynamically via view_role_privilege API)
  const [rolesWithPrivileges, setRolesWithPrivileges] = useState<RoleWithPrivileges[]>([]);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [updatingRoleId, setUpdatingRoleId] = useState<number | null>(null);
  const [deletingRoleId, setDeletingRoleId] = useState<number | null>(null);

  // Three dots menu open ID
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  // Delete modal state
  const [deleteConfirmEmp, setDeleteConfirmEmp] = useState<EmployeeAdmin | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  // Feedback toast
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  // -------------------------------------------------------------
  // Data Loaders
  // -------------------------------------------------------------
  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await allEmployeeService.viewAdmin({
        search: searchQuery.trim(),
        sort_by: sortColumn,
        sort_dir: sortDir,
        per_page: 10,
        page: currentPage,
      });

      let list: EmployeeAdmin[] = [];
      let total = 0;

      if (Array.isArray(res)) {
        list = res;
        total = res.length;
      } else if (Array.isArray(res?.admins?.data)) {
        list = res.admins.data;
        total = res.admins.total ?? list.length;
      } else if (Array.isArray(res?.users?.data)) {
        list = res.users.data;
        total = res.users.total ?? list.length;
      } else if (Array.isArray(res?.data?.data)) {
        list = res.data.data;
        total = res.data.total ?? list.length;
      } else if (Array.isArray(res?.data)) {
        list = res.data;
        total = res.total ?? list.length;
      } else if (Array.isArray(res?.admins)) {
        list = res.admins;
        total = res.total ?? list.length;
      }

      setEmployees(list);
      setTotalEmployees(total);
    } catch (err: any) {
      console.warn("viewAdmin error:", err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, sortColumn, sortDir, currentPage]);

  const loadPrivileges = useCallback(async () => {
    setPrivilegesLoading(true);
    try {
      const res = await allEmployeeService.viewPrivilege();
      const rawList = Array.isArray(res)
        ? res
        : res?.privileges || res?.data?.privileges || res?.data || [];
      if (Array.isArray(rawList)) {
        const parsed: PrivilegeOption[] = rawList
          .map((p: any) => ({
            id: Number(p.id ?? p.privilege_id),
            name: String(
              p.privilege_name || p.name || p.title || `Privilege #${p.id}`
            ),
          }))
          .filter((p: PrivilegeOption) => !isNaN(p.id) && p.id > 0);
        setPrivileges(parsed);
      }
    } catch (err: any) {
      console.warn("viewPrivilege error:", err);
    } finally {
      setPrivilegesLoading(false);
    }
  }, []);

  const loadRoles = useCallback(async () => {
    setRolesLoading(true);
    try {
      const res = await allEmployeeService.viewRolePrivilege();
      const { roles: parsedRoles, privileges: parsedPrivileges } =
        parseRolesAndPrivileges(res);

      setRolesWithPrivileges(parsedRoles);
      setRoles(parsedRoles.map((r) => ({ id: r.id, name: r.name })));

      if (parsedPrivileges && parsedPrivileges.length > 0) {
        setPrivileges((prev) => (prev.length > 0 ? prev : parsedPrivileges));
      }

      if (parsedRoles.length > 0) {
        setFormRoleId((prev) => {
          const exists = parsedRoles.some((r) => String(r.id) === String(prev));
          return exists ? prev : parsedRoles[0].id;
        });
      }
    } catch (err: any) {
      console.warn("viewRolePrivilege error:", err);
    } finally {
      setRolesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  useEffect(() => {
    loadRoles();
    loadPrivileges();
  }, [loadRoles, loadPrivileges]);

  // -------------------------------------------------------------
  // Add / Edit Employee Handlers
  // -------------------------------------------------------------
  const openAddModal = () => {
    setEditingEmployee(null);
    setFormName("");
    setFormEmail("");
    setFormPhone("");
    setFormCountry("India");
    setFormState("Tamil Nadu");
    setFormCity("Chennai");
    setFormRoleId(roles[0]?.id ?? "");
    setModalMode("add");
  };

  const openEditModal = (emp: EmployeeAdmin) => {
    setEditingEmployee(emp);
    setFormName(emp.name || "");
    setFormEmail(emp.email || "");
    setFormPhone(emp.phone || "");
    setFormCountry(emp.country || "India");
    setFormState(emp.state || "Tamil Nadu");
    setFormCity(emp.city || "Chennai");
    setFormRoleId(emp.id_role ?? roles[0]?.id ?? "");
    setOpenMenuId(null);
    setModalMode("edit");
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim()) {
      showFeedback("Please enter Name and Email.");
      return;
    }
    if (!formRoleId) {
      showFeedback("Please select a valid Role.");
      return;
    }

    const payload: CreateAdminPayload = {
      name: formName.trim(),
      email: formEmail.trim(),
      phone: formPhone.trim() || "9876543210",
      address: `${formCity.trim()}, ${formState.trim()}`,
      country: formCountry.trim() || "India",
      state: formState.trim() || "Tamil Nadu",
      city: formCity.trim() || "Chennai",
      id_role: Number(formRoleId),
    };

    setSubmitting(true);
    try {
      if (modalMode === "edit" && editingEmployee) {
        await allEmployeeService.editAdmin(editingEmployee.id, payload);
        showFeedback(`Employee "${payload.name}" updated successfully.`);
      } else {
        await allEmployeeService.createAdmin(payload);
        showFeedback(`Employee "${payload.name}" created successfully.`);
      }
      setModalMode(null);
      await loadEmployees();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to save employee on server."));
    } finally {
      setSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Delete Employee Handler
  // -------------------------------------------------------------
  const handleConfirmDelete = async () => {
    if (!deleteConfirmEmp) return;
    setDeleteSubmitting(true);
    try {
      await allEmployeeService.deleteAdmin(deleteConfirmEmp.id);
      setDeleteConfirmEmp(null);
      showFeedback(`Employee deleted successfully.`);
      await loadEmployees();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to delete employee on server."));
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Role Privileges Handlers (Add, View, Edit, Delete)
  // -------------------------------------------------------------
  const openAddRoleDrawer = () => {
    setNewRoleName("");
    setNewRolePrivilegeIds([]);
    setRoleDrawer("add");
    if (privileges.length === 0) {
      loadPrivileges();
    }
  };

  const toggleNewRolePrivilege = (privilegeId: number) => {
    setNewRolePrivilegeIds((prev) =>
      prev.includes(privilegeId)
        ? prev.filter((id) => id !== privilegeId)
        : [...prev, privilegeId]
    );
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) {
      showFeedback("Please enter a Role Name.");
      return;
    }
    setCreatingRole(true);
    try {
      const res = await allEmployeeService.createRolePrivilege(
        newRoleName.trim(),
        newRolePrivilegeIds
      );
      showFeedback(res?.message || `Role "${newRoleName.trim()}" created successfully.`);
      setNewRoleName("");
      setNewRolePrivilegeIds([]);
      setRoleDrawer(null);
      await loadRoles();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to create role on server."));
    } finally {
      setCreatingRole(false);
    }
  };

  const toggleRolePrivilege = (roleId: number, privilegeId: number) => {
    setRolesWithPrivileges((prev) =>
      prev.map((r) => {
        if (r.id !== roleId) return r;
        const exists = r.privilegeIds.includes(privilegeId);
        return {
          ...r,
          privilegeIds: exists
            ? r.privilegeIds.filter((id) => id !== privilegeId)
            : [...r.privilegeIds, privilegeId],
        };
      })
    );
  };

  const handleRoleNameChange = (roleId: number, name: string) => {
    setRolesWithPrivileges((prev) =>
      prev.map((r) => (r.id === roleId ? { ...r, name } : r))
    );
  };

  const handleUpdateRole = async (role: RoleWithPrivileges) => {
    if (!role.name.trim()) {
      showFeedback("Role name cannot be empty.");
      return;
    }
    setUpdatingRoleId(role.id);
    try {
      const res = await allEmployeeService.editRolePrivilege(
        role.id,
        role.name.trim(),
        role.privilegeIds
      );
      showFeedback(res?.message || `Role "${role.name.trim()}" updated successfully.`);
      await loadRoles();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to update role on server."));
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleDeleteRole = async (roleId: number) => {
    setDeletingRoleId(roleId);
    try {
      const res = await allEmployeeService.deleteRolePrivilege(roleId);
      setDeleteConfirmRole(null);
      showFeedback(res?.message || "Role deleted successfully.");
      await loadRoles();
    } catch (err: any) {
      showFeedback(extractApiError(err, "Failed to delete role on server."));
    } finally {
      setDeletingRoleId(null);
    }
  };

  const filteredRoles = rolesWithPrivileges.filter((r) =>
    r.name.toLowerCase().includes(roleSearch.trim().toLowerCase())
  );

  // Pagination calculation
  const numPageSize = 10;
  const totalPages = Math.max(1, Math.ceil(totalEmployees / numPageSize));
  const startItem = totalEmployees === 0 ? 0 : (currentPage - 1) * numPageSize + 1;
  const endItem = Math.min(currentPage * numPageSize, totalEmployees);

  return (
    <div className="relative flex flex-col min-h-full shrink-0">
      {/* Toast Feedback */}
      {feedback && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 bg-[#16367a] text-white text-xs px-4 py-2.5 rounded-lg shadow-lg animate-in fade-in slide-in-from-top-2">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200/90 shadow-2xs flex flex-col flex-1">
        {/* Title & Action Buttons (Matching AllQuestionPage) */}
        <div className="px-3 py-2 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-gray-900">
              Hotel Auditors
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              View and manage hotel auditors, contact details, roles, and privileges
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openAddRoleDrawer}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition shadow-2xs cursor-pointer"
            >
              Add Roles
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="rounded-lg bg-[#16367a] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#122b60] transition cursor-pointer"
            >
              Add New Employee
            </button>
          </div>
        </div>

        {/* Underline Tabs (Hotel Auditors | Roles & Privileges) */}
        <div className="px-3 border-b border-gray-200 flex items-center gap-6">
          <button
            type="button"
            onClick={() => setActiveTab("auditors")}
            className={`py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === "auditors"
                ? "border-[#16367a] text-[#16367a]"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            Hotel Auditors
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("roles");
              loadRoles();
              if (privileges.length === 0) {
                loadPrivileges();
              }
            }}
            className={`py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === "roles"
                ? "border-[#16367a] text-[#16367a]"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            Roles &amp; Privileges
          </button>
        </div>

        {/* ============================================================ */}
        {/* TAB 1: Hotel Auditors                                        */}
        {/* ============================================================ */}
        {activeTab === "auditors" && (
          <>
            {/* Filters Row (Matching AllQuestionPage) */}
            <div className="px-3 py-3 flex flex-wrap items-center gap-2 border-b border-gray-100">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search auditors..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-gray-200 bg-white pl-8.5 pr-3 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 focus:outline-none transition"
            />
          </div>

          {/* Sort Column Dropdown */}
          <select
            value={sortColumn}
            onChange={(e) => {
              setSortColumn(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:border-[#16367a] focus:outline-none cursor-pointer"
          >
            <option value="name">Name</option>
            <option value="email">Email</option>
            <option value="country">Country</option>
            <option value="city">City</option>
            <option value="created_at">Created</option>
          </select>

          {/* Sort Direction Dropdown */}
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
                <span className="text-xs">Loading auditors from server...</span>
              </div>
            </div>
          ) : employees.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
              {employees.map((emp) => {
                const roleId = emp.id_role ?? (emp as any).role_id ?? emp.role?.id;
                const roleDisplay =
                  emp.role?.role_name ||
                  emp.role?.name ||
                  emp.role_name ||
                  roles.find((r) => r.id === Number(roleId))?.name ||
                  "Auditor";

                return (
                  <div
                    key={emp.id}
                    className="bg-white rounded-xl border border-gray-200/90 hover:border-[#16367a]/40 shadow-2xs hover:shadow-md transition-all p-3 relative flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Row: Avatar + Name + Role Badge + Three Dots */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="h-10 w-10 rounded-xl bg-white text-[#16367a] border-2 border-[#16367a] flex items-center justify-center text-sm font-bold uppercase shrink-0 shadow-2xs">
                            {emp.name.slice(0, 2) || "EM"}
                          </div>

                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-gray-900 leading-snug truncate">
                              {emp.name}
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full text-[10.5px] font-semibold text-[#16367a] capitalize">
                              <Shield className="h-2.5 w-2.5 shrink-0" />
                              <span>{roleDisplay}</span>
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

                          {/* Dropdown Menu */}
                          {openMenuId === emp.id && (
                            <div className="absolute right-0 top-8 z-20 w-32 bg-white rounded-xl shadow-lg border border-gray-200 py-1 text-xs animate-in fade-in zoom-in-95 duration-100">
                              <button
                                type="button"
                                onClick={() => openEditModal(emp)}
                                className="w-full px-3 py-1.5 text-left text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                              >
                                <Edit2 className="h-3.5 w-3.5 text-[#16367a]" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setDeleteConfirmEmp(emp);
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

                      {/* Body: Created date + location + contact details */}
                      <div className="mt-2.5 pt-2.5 border-t border-gray-100 text-xs text-gray-600 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                          <span className="text-gray-500">
                            Created {formatCreatedDate(emp.created_at)}
                          </span>
                        </div>

                        {(emp.city || emp.state || emp.country) && (
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 text-rose-500/80 shrink-0" />
                            <span className="text-gray-800 font-medium capitalize truncate">
                              {[emp.city, emp.state, emp.country].filter(Boolean).join(", ")}
                            </span>
                          </div>
                        )}

                        {emp.email && (
                          <div className="flex items-center gap-2">
                            <Mail className="h-3.5 w-3.5 text-[#16367a]/75 shrink-0" />
                            <span className="text-gray-800 truncate">{emp.email}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom: Phone Number + View Audit button on same row */}
                    <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                      {emp.phone ? (
                        <div className="flex items-center gap-1.5 text-xs text-gray-800 font-medium min-w-0">
                          <Phone className="h-3.5 w-3.5 text-emerald-600/80 shrink-0" />
                          <span className="truncate">{emp.phone}</span>
                        </div>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={() => navigate("../audits")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#16367a] hover:bg-[#122b60] px-3 py-1.5 text-[11px] font-semibold text-white shadow-2xs transition cursor-pointer shrink-0"
                      >
                        <span>View Audit</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center text-gray-400">
              <p className="text-xs">No auditors found matching your criteria.</p>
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
          </>
        )}

        {/* ============================================================ */}
        {/* TAB 2: Roles & Privileges                                    */}
        {/* ============================================================ */}
        {activeTab === "roles" && (
          <>
            {/* Search & Summary Row */}
            <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search roles..."
                  value={roleSearch}
                  onChange={(e) => setRoleSearch(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white pl-8.5 pr-3 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 focus:outline-none transition"
                />
              </div>
            </div>

            {/* Roles Table */}
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/60 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    <th className="py-2.5 px-4 w-14">No</th>
                    <th className="py-2.5 px-4 min-w-[180px]">Role Name</th>
                    <th className="py-2.5 px-4">Privileges</th>
                    <th className="py-2.5 px-4 text-right w-48">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {rolesLoading && rolesWithPrivileges.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-16 text-center text-gray-400">
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-5 w-5 animate-spin text-[#16367a]" />
                          <span>Loading roles from server...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredRoles.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-16 text-center text-gray-400">
                        <ShieldCheck className="h-7 w-7 mx-auto mb-2 text-gray-300" />
                        <span>No roles found.</span>
                      </td>
                    </tr>
                  ) : (
                    filteredRoles.map((role, idx) => (
                      <tr key={role.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-2.5 px-4 text-gray-500 font-medium">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="text"
                            value={role.name}
                            onChange={(e) =>
                              handleRoleNameChange(role.id, e.target.value)
                            }
                            className="w-full max-w-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                          />
                        </td>
                        <td className="py-2.5 px-4">
                          {privilegesLoading && privileges.length === 0 ? (
                            <div className="flex items-center gap-2 text-xs text-gray-400">
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#16367a]" />
                              <span>Loading privileges...</span>
                            </div>
                          ) : privileges.length === 0 ? (
                            <span className="text-xs text-gray-400">
                              No privileges available.
                            </span>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              {privileges.map((priv) => {
                                const isChecked = role.privilegeIds.includes(priv.id);
                                return (
                                  <label
                                    key={priv.id}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gray-200 bg-slate-50/50 hover:bg-blue-50/40 text-xs text-gray-700 cursor-pointer select-none transition"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() =>
                                        toggleRolePrivilege(role.id, priv.id)
                                      }
                                      className="h-3.5 w-3.5 rounded border-gray-300 accent-[#16367a] cursor-pointer"
                                    />
                                    <span>{priv.name}</span>
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={updatingRoleId === role.id}
                              onClick={() => handleUpdateRole(role)}
                              className="rounded-lg border border-blue-800 bg-white px-3 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-50 transition disabled:opacity-50 cursor-pointer"
                            >
                              {updatingRoleId === role.id ? "Updating..." : "Update"}
                            </button>
                            <button
                              type="button"
                              disabled={deletingRoleId === role.id}
                              onClick={() => setDeleteConfirmRole(role)}
                              className="rounded-lg border border-rose-600 bg-white px-3 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 transition disabled:opacity-50 cursor-pointer"
                            >
                              {deletingRoleId === role.id ? "Deleting..." : "Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* ============================================================ */}
      {/* MODAL 1: Add New Employee / Edit Employee (Matching Image 2) */}
      {/* ============================================================ */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 transition-opacity"
            onClick={() => setModalMode(null)}
          />

          <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl p-6 sm:p-8 z-10 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <h2 className="text-sm font-bold text-gray-900 mb-6">
              {modalMode === "edit" ? "Edit Employee" : "Add New Employee"}
            </h2>

            {/* Form in 2-column grid matching Image 2 */}
            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Name */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Name
                  </label>
                  <input
                    type="text"
                    placeholder="Name"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    e-mail
                  </label>
                  <input
                    type="email"
                    placeholder="example@gmail.com"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    placeholder="phone"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                {/* Country */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Country
                  </label>
                  <input
                    type="text"
                    placeholder="Country"
                    value={formCountry}
                    onChange={(e) => setFormCountry(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                {/* State */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    placeholder="State"
                    value={formState}
                    onChange={(e) => setFormState(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                {/* City */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    placeholder="City"
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a]"
                  />
                </div>

                {/* Role (Full width) */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Role
                  </label>
                  <select
                    value={formRoleId}
                    onChange={(e) => setFormRoleId(Number(e.target.value))}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-[#16367a] bg-white capitalize"
                  >
                    {roles.length === 0 ? (
                      <option value="">No roles available</option>
                    ) : (
                      roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              {/* Bottom Buttons matching Image 2 */}
              <div className="flex items-center justify-end gap-3 pt-6">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-md border border-gray-300 bg-white px-5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-[#16367a] px-6 py-2 text-xs font-semibold text-white hover:bg-[#122b60] transition disabled:opacity-50 shadow-sm"
                >
                  {submitting ? "Sending..." : "Send"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: Add Roles (Centered Modal matching AllQuestionPage)   */}
      {/* ============================================================ */}
      {roleDrawer === "add" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => setRoleDrawer(null)}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-10 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 pt-4 pb-3 border-b border-gray-100 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-blue-50 text-[#16367a] flex items-center justify-center shrink-0">
                  <Shield className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">Add Roles</h2>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Create a new role and assign screen privileges
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRoleDrawer(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form Content */}
            <form onSubmit={handleCreateRole} className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Role Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="Enter role name..."
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#16367a] focus:ring-2 focus:ring-[#16367a]/15 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Privileges
                </label>
                {privilegesLoading && privileges.length === 0 ? (
                  <div className="flex items-center gap-2 text-xs text-gray-400 py-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#16367a]" />
                    <span>Loading privileges...</span>
                  </div>
                ) : privileges.length === 0 ? (
                  <p className="text-xs text-gray-400 py-1">
                    No privileges available.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                    {privileges.map((priv) => {
                      const isChecked = newRolePrivilegeIds.includes(priv.id);
                      return (
                        <label
                          key={priv.id}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-slate-50/50 hover:bg-blue-50/40 text-xs text-gray-700 cursor-pointer select-none transition"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleNewRolePrivilege(priv.id)}
                            className="h-3.5 w-3.5 rounded border-gray-300 accent-[#16367a] cursor-pointer"
                          />
                          <span className="font-medium">{priv.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={creatingRole}
                  className="w-full rounded-xl bg-[#16367a] py-2.5 text-xs font-semibold text-white hover:bg-[#122b60] transition disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {creatingRole ? "Creating..." : "Create Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: Delete Role Confirmation                              */}
      {/* ============================================================ */}
      {deleteConfirmRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 transition-opacity"
            onClick={() => setDeleteConfirmRole(null)}
          />
          <div className="relative w-full max-w-sm bg-white rounded-xl shadow-2xl p-6 text-center z-10 animate-in fade-in zoom-in-95 duration-150">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-red-500 mb-4">
              <X className="h-8 w-8 text-red-500 stroke-[2.5]" />
            </div>

            <h3 className="text-base font-bold text-gray-800 mb-1">Are you sure?</h3>
            <p className="text-xs text-gray-500 mb-6 leading-relaxed">
              Do you really want to delete role{" "}
              <span className="font-semibold text-gray-700 capitalize">
                "{deleteConfirmRole.name}"
              </span>
              ?<br />
              This process cannot be undone.
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmRole(null)}
                className="rounded-md border border-gray-300 bg-white px-5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingRoleId === deleteConfirmRole.id}
                onClick={() => handleDeleteRole(deleteConfirmRole.id)}
                className="rounded-md bg-[#c62828] px-6 py-2 text-xs font-semibold text-white hover:bg-[#b71c1c] transition disabled:opacity-50 shadow-sm cursor-pointer"
              >
                {deletingRoleId === deleteConfirmRole.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: Delete Employee Confirmation                        */}
      {/* ============================================================ */}
      {deleteConfirmEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 transition-opacity"
            onClick={() => setDeleteConfirmEmp(null)}
          />
          <div className="relative w-full max-w-sm bg-white rounded-xl shadow-2xl p-6 text-center z-10 animate-in fade-in zoom-in-95 duration-150">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-red-500 mb-4">
              <X className="h-8 w-8 text-red-500 stroke-[2.5]" />
            </div>

            <h3 className="text-base font-bold text-gray-800 mb-1">Are you sure?</h3>
            <p className="text-xs text-gray-500 mb-6 leading-relaxed">
              Do you really want to delete this employee?<br />
              This process cannot be undone.
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmEmp(null)}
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
