import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, MapPin } from "lucide-react";
import type { HospitalityVenue } from "@/types";

const PRICE_LABELS: Record<number, string> = {
  1: "$",
  2: "$$",
  3: "$$$",
  4: "$$$$",
  5: "$$$$$",
};

interface VenueCardProps {
  venue: HospitalityVenue;
}

export default function VenueCard({ venue }: VenueCardProps) {
  return (
    <Link to={`/venues/${venue.id}`} className="group block">
      <Card className="overflow-hidden transition-shadow hover:shadow-lg">
        {/* Image */}
        {venue.imageUrl && (
          <div className="h-44 overflow-hidden">
            <img
              src={venue.imageUrl}
              alt={venue.name}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        )}

        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base leading-tight">
              {venue.name}
            </CardTitle>
            <Badge variant="secondary" className="shrink-0 text-xs capitalize">
              {venue.type}
            </Badge>
          </div>

          {/* Location */}
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />
            {venue.city}, {venue.country}
          </div>
        </CardHeader>

        <CardContent>
          <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">
            {venue.description}
          </p>

          {/* Rating and Price */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              <span className="text-sm font-medium">{venue.rating}</span>
            </div>
            <span className="text-sm font-medium text-muted-foreground">
              {PRICE_LABELS[venue.priceLevel]}
            </span>
          </div>

          {/* Amenities preview */}
          {venue.amenities.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {venue.amenities.slice(0, 3).map((a) => (
                <Badge key={a} variant="outline" className="text-xs">
                  {a}
                </Badge>
              ))}
              {venue.amenities.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{venue.amenities.length - 3}
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}

