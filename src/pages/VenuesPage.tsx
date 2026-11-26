import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, X } from "lucide-react";
import VenueCard from "@/components/VenueCard";
import { MOCK_VENUES } from "@/data/mock-venues";
import type { VenueType } from "@/types";
import { cn } from "@/lib/utils";

const VENUE_TYPES: { value: VenueType; label: string }[] = [
  { value: "hotel", label: "Hotels" },
  { value: "restaurant", label: "Restaurants" },
  { value: "cafe", label: "Cafes" },
  { value: "bar", label: "Bars" },
  { value: "resort", label: "Resorts" },
  { value: "hostel", label: "Hostels" },
  { value: "bnb", label: "B and Bs" },
];

export default function VenuesPage() {
  const [query, setQuery] = useState("");
  const [activeTypes, setActiveTypes] = useState<Set<VenueType>>(new Set());

  const toggleType = (type: VenueType) => {
    setActiveTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const filtered = useMemo(() => {
    return MOCK_VENUES.filter((v) => {
      if (activeTypes.size > 0 && !activeTypes.has(v.type)) return false;
      if (query) {
        const q = query.toLowerCase();
        return (
          v.name.toLowerCase().includes(q) ||
          v.city.toLowerCase().includes(q) ||
          v.country.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [query, activeTypes]);

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-red-900">Browse Venues</h1>
            <p className="text-sm text-muted-foreground">
              {filtered.length} venue{filtered.length !== 1 ? "s" : ""} found
            </p>
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search venues, cities..."
              className="pl-9 pr-8"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Type filters */}
        <div className="mb-6 flex flex-wrap gap-2">
          {VENUE_TYPES.map(({ value, label }) => (
            <Button
              key={value}
              variant="outline"
              size="sm"
              className={cn(
                activeTypes.has(value) && "border-red-600 bg-red-50 text-red-900"
              )}
              onClick={() => toggleType(value)}
            >
              {label}
            </Button>
          ))}
          {activeTypes.size > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActiveTypes(new Set())}
            >
              Clear filters
            </Button>
          )}
        </div>

        {/* Venue grid */}
        {filtered.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((venue) => (
              <VenueCard key={venue.id} venue={venue} />
            ))}
          </div>
        ) : (
          <div className="py-20 text-center">
            <p className="text-lg font-medium text-muted-foreground">
              No venues match your search
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try adjusting your filters or search term.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
