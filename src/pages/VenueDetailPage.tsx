import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Star,
  MapPin,
  Globe,
  Phone,
  Mail,
  ExternalLink,
  Heart,
} from "lucide-react";
import { useParams, Link } from "react-router-dom";
import { MOCK_VENUES } from "@/data/mock-venues";

const PRICE_LABELS: Record<number, string> = {
  1: "Budget",
  2: "Moderate",
  3: "Mid-Range",
  4: "Upscale",
  5: "Luxury",
};

export default function VenueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const venue = MOCK_VENUES.find((v) => v.id === id);

  if (!venue) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h2 className="text-2xl font-bold">Venue not found</h2>
        <p className="mt-2 text-muted-foreground">
          The venue you're looking for doesn't exist.
        </p>
        <Button className="mt-4" render={<Link to="/venues" />}>
          Browse Venues
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-4xl">
        {/* Back button */}
        <Button variant="ghost" className="mb-4" render={<Link to="/venues" />}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Venues
        </Button>

        {/* Hero image */}
        {venue.imageUrl && (
          <div className="mb-6 h-64 overflow-hidden rounded-xl sm:h-80">
            <img
              src={venue.imageUrl}
              alt={venue.name}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        {/* Main info */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-3">
              <h1 className="text-3xl font-bold">{venue.name}</h1>
              <Badge variant="secondary" className="text-sm capitalize">
                {venue.type}
              </Badge>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <MapPin className="h-4 w-4" />
              {venue.address}, {venue.city}, {venue.country}
            </div>
          </div>

          <Button variant="outline" size="lg">
            <Heart className="mr-2 h-4 w-4" />
            Favorite
          </Button>
        </div>

        {/* Stats row */}
        <div className="mb-8 flex flex-wrap gap-6">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
            <span className="text-lg font-semibold">{venue.rating}</span>
            <span className="text-muted-foreground">/ 5</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-semibold">
              {"$".repeat(venue.priceLevel)}
            </span>
            <span className="text-muted-foreground">
              {PRICE_LABELS[venue.priceLevel]}
            </span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Description & amenities */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>About</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="leading-relaxed text-muted-foreground">
                  {venue.description}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Amenities</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {venue.amenities.map((a) => (
                    <Badge key={a} variant="outline">
                      {a}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Contact sidebar */}
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Contact</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {venue.phone && (
                <a
                  href={`tel:${venue.phone}`}
                  className="flex items-center gap-2 text-sm hover:underline"
                >
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  {venue.phone}
                </a>
              )}

              {venue.email && (
                <a
                  href={`mailto:${venue.email}`}
                  className="flex items-center gap-2 text-sm hover:underline"
                >
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  {venue.email}
                </a>
              )}

              {venue.website && (
                <a
                  href={venue.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm hover:underline"
                >
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  Visit Website
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}

              <Separator />

              <div>
                <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">
                  Coordinates
                </p>
                <p className="text-sm">
                  {venue.coordinates.lat.toFixed(4)},{" "}
                  {venue.coordinates.lng.toFixed(4)}
                </p>
              </div>

              <Button className="w-full" variant="outline" render={<Link to="/map" />}>
                <MapPin className="mr-2 h-4 w-4" />
                View on Map
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
