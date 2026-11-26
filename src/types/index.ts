// ============================================================
// Global Hospitality Map - Type Definitions
// ============================================================

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface HospitalityVenue {
  id: string;
  name: string;
  type: VenueType;
  description: string;
  address: string;
  city: string;
  country: string;
  coordinates: Coordinates;
  rating: number;
  priceLevel: PriceLevel;
  amenities: string[];
  imageUrl?: string;
  website?: string;
  phone?: string;
  email?: string;
  createdAt: string;
  updatedAt: string;
}

export type VenueType =
  | "hotel"
  | "restaurant"
  | "cafe"
  | "bar"
  | "resort"
  | "hostel"
  | "bnb";

export type PriceLevel = 1 | 2 | 3 | 4 | 5;

export interface VenueFilters {
  type?: VenueType;
  city?: string;
  country?: string;
  minRating?: number;
  maxPrice?: PriceLevel;
  amenities?: string[];
  searchQuery?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: "admin" | "user";
  favoriteVenues: string[];
  createdAt: string;
}

export interface AppSettings {
  theme: "light" | "dark" | "system";
  mapStyle: "standard" | "satellite" | "terrain";
  defaultZoom: number;
  defaultCenter: Coordinates;
  language: string;
}

export * from "./auth";


