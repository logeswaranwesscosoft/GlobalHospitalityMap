// ============================================================
// User Service — Authentication & user profile operations
// ============================================================

import type { User } from "@/types";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

/**
 * Get the currently authenticated user's profile.
 */
export async function getCurrentUser(): Promise<User> {
  const res = await fetch(`${API_BASE}/users/me`);
  if (!res.ok) throw new Error(`Failed to fetch user: ${res.statusText}`);
  return res.json();
}

/**
 * Update the current user's profile.
 */
export async function updateUserProfile(
  updates: Partial<Pick<User, "name" | "email" | "avatar">>
): Promise<User> {
  const res = await fetch(`${API_BASE}/users/me`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error(`Failed to update profile: ${res.statusText}`);
  return res.json();
}

/**
 * Add a venue to the user's favorites.
 */
export async function addFavoriteVenue(venueId: string): Promise<User> {
  const res = await fetch(`${API_BASE}/users/me/favorites`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ venueId }),
  });
  if (!res.ok) throw new Error(`Failed to add favorite: ${res.statusText}`);
  return res.json();
}

/**
 * Remove a venue from the user's favorites.
 */
export async function removeFavoriteVenue(venueId: string): Promise<User> {
  const res = await fetch(`${API_BASE}/users/me/favorites/${venueId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(`Failed to remove favorite: ${res.statusText}`);
  return res.json();
}

