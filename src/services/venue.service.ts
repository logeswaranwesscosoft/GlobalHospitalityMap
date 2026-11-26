// ============================================================
// Venue Service — CRUD operations for hospitality venues
// ============================================================

import type {
  HospitalityVenue,
  VenueFilters,
  PaginatedResponse,
} from "@/types";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/**
 * Fetch a paginated, filterable list of venues.
 */
export async function getVenues(
  filters: VenueFilters = {},
  page = 1,
  pageSize = 20
): Promise<PaginatedResponse<HospitalityVenue>> {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  if (filters.type) params.set("type", filters.type);
  if (filters.city) params.set("city", filters.city);
  if (filters.country) params.set("country", filters.country);
  if (filters.minRating) params.set("minRating", String(filters.minRating));
  if (filters.maxPrice) params.set("maxPrice", String(filters.maxPrice));
  if (filters.searchQuery) params.set("q", filters.searchQuery);
  if (filters.amenities?.length)
    params.set("amenities", filters.amenities.join(","));

  const res = await fetch(`${API_BASE}/venues?${params}`);
  if (!res.ok) throw new Error(`Failed to fetch venues: ${res.statusText}`);
  return res.json();
}

/**
 * Fetch a single venue by ID.
 */
export async function getVenueById(
  id: string
): Promise<HospitalityVenue> {
  const res = await fetch(`${API_BASE}/venues/${id}`);
  if (!res.ok) throw new Error(`Venue not found: ${res.statusText}`);
  return res.json();
}

/**
 * Create a new venue.
 */
export async function createVenue(
  venue: Omit<HospitalityVenue, "id" | "createdAt" | "updatedAt">
): Promise<HospitalityVenue> {
  const res = await fetch(`${API_BASE}/venues`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(venue),
  });
  if (!res.ok) throw new Error(`Failed to create venue: ${res.statusText}`);
  return res.json();
}

/**
 * Update an existing venue.
 */
export async function updateVenue(
  id: string,
  updates: Partial<HospitalityVenue>
): Promise<HospitalityVenue> {
  const res = await fetch(`${API_BASE}/venues/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error(`Failed to update venue: ${res.statusText}`);
  return res.json();
}

/**
 * Delete a venue.
 */
export async function deleteVenue(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/venues/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(`Failed to delete venue: ${res.statusText}`);
}

